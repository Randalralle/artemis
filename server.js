"use strict";
const http = require("http"), fs = require("fs"), os = require("os"), path = require("path");
const { Store } = require("./src/store"), { Auth, fail } = require("./src/auth"), { Gemini, DEFAULT_MODEL } = require("./src/gemini"), { Soul } = require("./src/soul"), { Chat } = require("./src/chat");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const PUBLIC = path.join(__dirname, "public"), COOKIE = "artemis";

function create({ dir, fetcher } = {}) {
    // Die Daten liegen außerhalb des Projektordners, damit sie nie versehentlich auf GitHub landen
    const store = new Store(dir || process.env.ARTEMIS_DATA || path.join(os.homedir(), ".artemis")), auth = new Auth(store);
    const config = store.load("einstellungen", () => ({ apiKey: "", model: DEFAULT_MODEL }));
    const gemini = new Gemini(() => ({ apiKey: config.apiKey || process.env.GEMINI_API_KEY || "", model: config.model }), fetcher), soul = new Soul(store), chat = new Chat(store, soul, gemini);
    const files = new Map(fs.readdirSync(PUBLIC).map((f) => ["/" + f, { body: fs.readFileSync(path.join(PUBLIC, f)), type: TYPES[path.extname(f)] }]).filter((x) => x[1].type));
    files.set("/", files.get("/index.html"));

    const state = (limit) => Object.assign({ name: soul.soul.name, mood: soul.mood(), hasKey: Boolean(config.apiKey || process.env.GEMINI_API_KEY) }, chat.view(Math.max(20, Math.min(3000, Number(limit) || 60))));
    const api = {
        "GET /api/state": (c) => state(c.query.get("limit")),
        "POST /api/chat": async (c) => { await chat.send(c.body.text, c.body.zone); return state(c.body.limit); },
        "POST /api/retry": async (c) => { await chat.answer(c.body.zone); return state(c.body.limit); },
        "POST /api/chat/clear": () => { chat.clear(); return state(); },
        "GET /api/memories": () => ({ memories: soul.memories.slice().reverse() }),
        "POST /api/memories": (c) => { if (!soul.remember(c.body.text)) throw fail(400, "Das geht so nicht. Vielleicht ist es schon bekannt, zu kurz oder enthält etwas Geheimes wie ein Passwort."); return { memories: soul.memories.slice().reverse() }; },
        "POST /api/memories/forget": (c) => { soul.forget([String(c.body.id)]); return { memories: soul.memories.slice().reverse() }; },
        "GET /api/soul": () => soul.view(),
        "POST /api/soul": (c) => { soul.update(c.body); return soul.view(); },
        "GET /api/settings": () => ({ hasKey: Boolean(config.apiKey), keyFromEnv: !config.apiKey && Boolean(process.env.GEMINI_API_KEY), model: config.model, version: require("./package.json").version }),
        "POST /api/settings": (c) => {
            if (typeof c.body.apiKey === "string") { const k = c.body.apiKey.trim(); if (k && !/^[\w.\-]{20,200}$/.test(k)) throw fail(400, "Das sieht nicht wie ein Gemini-Schlüssel aus."); config.apiKey = k; }
            if (typeof c.body.model === "string") { if (!/^gemini-[\w.\-]{1,80}$/.test(c.body.model)) throw fail(400, "Unbekanntes Modell."); config.model = c.body.model; }
            store.save("einstellungen");
            return api["GET /api/settings"]();
        },
        "GET /api/models": async () => ({ models: await gemini.models() }),
        "POST /api/password": async (c) => { c.session = await auth.change(c.ip, c.body.old, c.body.password); return { ok: true }; },
        "POST /api/logout": (c) => { auth.close(c.token); c.session = { token: "", maxAge: 0 }; return { ok: true }; },
        "GET /api/backup": (c) => { c.download = `artemis-sicherung-${new Date().toISOString().slice(0, 10)}.json`; return { version: 1, at: new Date().toISOString(), seele: soul.soul, erinnerungen: soul.memories, gespraech: chat.log }; }
    };
    const open = {
        "GET /api/hello": (c) => ({ ready: auth.ready(), in: auth.valid(c.token), name: auth.valid(c.token) ? soul.soul.name : "" }),
        "POST /api/setup": async (c) => { c.session = await auth.setup(c.ip, c.body.code, c.body.password); return { ok: true }; },
        "POST /api/login": async (c) => { c.session = await auth.login(c.ip, c.body.password); return { ok: true }; }
    };

    const server = http.createServer(async (req, res) => {
        res.setHeader("content-security-policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
        res.setHeader("x-content-type-options", "nosniff"); res.setHeader("referrer-policy", "no-referrer"); res.setHeader("cache-control", "no-store");
        const send = (status, data) => { res.writeHead(status, { "content-type": "application/json; charset=utf-8" }); res.end(JSON.stringify(data)); };
        try {
            const url = new URL(req.url, "http://x"), name = `${req.method} ${url.pathname}`;
            if (!url.pathname.startsWith("/api/")) {
                const f = req.method === "GET" || req.method === "HEAD" ? files.get(url.pathname) : null;
                if (!f) { res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }); return res.end("Nicht gefunden"); }
                res.writeHead(200, { "content-type": f.type, "cache-control": "no-cache" });
                return res.end(req.method === "HEAD" ? undefined : f.body);
            }
            const token = (/(?:^|;\s*)artemis=([0-9a-f]{64})/.exec(req.headers.cookie || "") || [])[1] || "";
            // Nur ein Zugang auf demselben Gerät (z. B. Tailscale) darf sagen, von wem die Anfrage kommt und ob sie verschlüsselt ist
            const near = /^(?:::1|(?:::ffff:)?127\.)/.test(req.socket.remoteAddress || ""), ip = (near && String(req.headers["x-forwarded-for"] || "").split(",").pop().trim()) || req.socket.remoteAddress;
            const c = { token, ip, query: url.searchParams, body: {} }, route = open[name] || api[name];
            if (!route) throw fail(404, "Das gibt es hier nicht.");
            if (!open[name] && !auth.valid(token)) throw fail(401, "Bitte melde dich an.");
            if (req.method === "POST") {
                // Fremde Webseiten können kein JSON schicken, ohne vorher zu fragen
                if (!/^application\/json\b/.test(req.headers["content-type"] || "")) throw fail(415, "Nur JSON wird angenommen.");
                c.body = await read(req);
            }
            const data = await route(c);
            if (c.session) res.setHeader("set-cookie", `${COOKIE}=${c.session.token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${c.session.maxAge}${near && req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""}`);
            if (c.download) res.setHeader("content-disposition", `attachment; filename="${c.download}"`);
            send(200, data);
        } catch (e) {
            if (!e.status) console.error("[Server]", e);
            if (!res.headersSent) send(e.status || 500, { error: e.status ? e.message : "Da ist etwas schiefgegangen." });
        }
    });
    return { server, auth, soul, chat, store };
}

function read(req) {
    return new Promise((resolve, reject) => {
        const parts = [];
        let size = 0;
        req.on("data", (d) => { size += d.length; if (size > 200000) { reject(fail(413, "Das ist zu groß.")); req.destroy(); } else parts.push(d); });
        req.on("error", () => reject(fail(400, "Die Verbindung ist abgebrochen.")));
        req.on("end", () => {
            try { const v = JSON.parse(Buffer.concat(parts).toString("utf8") || "{}"); if (!v || typeof v !== "object" || Array.isArray(v)) throw 0; resolve(v); } catch (e) { reject(fail(400, "Die Anfrage war unvollständig.")); }
        });
    });
}

if (require.main === module) {
    const port = Number(process.env.PORT) || 8090, { server, auth } = create();
    server.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `Port ${port} ist schon belegt. Starte mit PORT=8091 node server.js` : e.message); process.exit(1); });
    server.listen(port, () => {
        const ips = Object.values(os.networkInterfaces()).flat().filter((a) => a && a.family === "IPv4" && !a.internal).map((a) => a.address);
        console.log(`Artemis ist wach: ${ips.map((a) => `http://${a}:${port}`).join("  ") || `http://localhost:${port}`}`);
        if (!auth.ready()) console.log(`Einrichtungscode: ${auth.code}`);
    });
    for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { server.close(); process.exit(0); });
}

module.exports = { create };
