// Musik vom Raspberry Pi: holt den Ton eines YouTube-Lieds und schickt ihn an Artemis. Braucht nur Node, yt-dlp und möglichst ffmpeg.
// Lauscht nur auf dem Pi selbst. Nach außen führt allein der Tailscale-Zugang, und ohne den geheimen Schlüssel gibt es nichts.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto"), { execFile, spawn } = require("child_process");
const VERSION = 1, DIR = process.env.ARTEMIS_MUSIK || path.join(process.env.HOME, ".artemis-musik"), LAGER = path.join(DIR, "lieder"), PORT = Number(process.env.PORT) || 8787, PLATZ = 400e6, ORIGIN = "https://randalralle.github.io";
fs.mkdirSync(LAGER, { recursive: true, mode: 0o700 });
for (const f of fs.readdirSync(LAGER)) if (!/^v_[\w-]{11}\.m4a$/.test(f)) fs.rmSync(path.join(LAGER, f), { force: true });
const hash = (t) => crypto.createHash("sha256").update(String(t)).digest(), KEY = hash(fs.readFileSync(path.join(DIR, "schluessel"), "utf8").trim());
const run = (cmd, args, ms) => new Promise((ok, no) => execFile(cmd, args, { timeout: ms, killSignal: "SIGKILL", maxBuffer: 8e6 }, (e, out, err) => (e ? no(new Error(String(err || e.message).trim().split("\n").pop().slice(0, 300))) : ok(out))));
const log = (t) => console.log(new Date().toISOString().slice(0, 19), t);

// ---- yt-dlp: am liebsten die eigene, immer frische Kopie
const OWN = path.join(DIR, "yt-dlp"), own = fs.existsSync(OWN), YT = own ? OWN : "yt-dlp";
let extra = null, updated = 0;
async function yt(args, ms) {
    if (!extra) extra = (await run(YT, ["--help"], 60000).catch(() => "")).includes("--js-runtimes") ? ["--js-runtimes", "node:" + process.execPath] : [];
    return run(YT, ["--ignore-config", "--no-warnings", "--no-progress", "--retries", "3", ...extra, ...args], ms);
}
async function update() { if (!own || Date.now() - updated < 6 * 3600e3) return false; updated = Date.now(); try { await run(YT, ["-U"], 180000); extra = null; return true; } catch (e) { log("Aktualisieren: " + e.message); return false; } }

// ---- Lieder holen, höchstens zwei gleichzeitig
const open = new Map(), bad = new Map(), wait = []; let busy = 0;
const slot = () => new Promise((ok) => { if (busy < 2) { busy++; ok(); } else wait.push(ok); }), free = () => { const n = wait.shift(); if (n) n(); else busy--; };
const file = (id) => path.join(LAGER, `v_${id}.m4a`);
async function load(id) {
    const tmp = fs.mkdtempSync(path.join(LAGER, "neu-")), out = path.join(tmp, "fertig.m4a");
    try {
        const get = () => yt(["--no-playlist", "--no-part", "--fixup", "never", "--match-filter", "!is_live & duration <? 7200", "--max-filesize", "150M", "-f", "bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio/best[height<=360]", "-o", path.join(tmp, "roh.%(ext)s"), "https://www.youtube.com/watch?v=" + id], 100000);
        try { await get(); } catch (e) { if (/unavailable|private|not available|removed/i.test(e.message) || !(await update())) throw e; await get(); }
        const raw = fs.readdirSync(tmp).find((f) => f.startsWith("roh.")); if (!raw) throw new Error("zu lang oder live");
        // Neu verpacken, sonst zeigt das iPhone die doppelte Länge. Nur wenn nötig wird umgerechnet.
        const src = path.join(tmp, raw), m4a = /\.(m4a|mp4)$/.test(raw), tail = ["-vn", "-movflags", "+faststart", "-f", "mp4", out];
        try { await run("ffmpeg", ["-loglevel", "error", "-y", "-i", src, "-c:a", ...(m4a ? ["copy"] : ["aac", "-b:a", "160k"]), ...tail], 200000); } catch (e) { if (!m4a) throw e; fs.renameSync(src, out); }
        fs.renameSync(out, file(id)); tidy(id); return file(id);
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
function song(id) {
    if (fs.existsSync(file(id))) { const t = new Date(); fs.utimesSync(file(id), t, t); return Promise.resolve(file(id)); }
    if (bad.has(id) && Date.now() - bad.get(id) < 300000) return Promise.reject(new Error("Dieses Lied ging gerade schon nicht."));
    if (!open.has(id)) open.set(id, (async () => { await slot(); try { const f = await load(id); bad.delete(id); log("geholt " + id); return f; } catch (e) { bad.set(id, Date.now()); log(`${id}: ${e.message}`); throw e; } finally { free(); open.delete(id); } })());
    return open.get(id);
}
// Die ältesten Lieder gehen, wenn der Platz voll ist
function tidy(keep) {
    const all = fs.readdirSync(LAGER).filter((f) => f.endsWith(".m4a")).map((f) => ({ f, ...(({ size, mtimeMs }) => ({ size, mtimeMs }))(fs.statSync(path.join(LAGER, f))) })).sort((a, b) => a.mtimeMs - b.mtimeMs);
    let sum = all.reduce((n, x) => n + x.size, 0); for (const x of all) { if (sum < PLATZ) break; if (x.f !== `v_${keep}.m4a`) { fs.rmSync(path.join(LAGER, x.f), { force: true }); sum -= x.size; } }
}
async function list(target, end) {
    const out = await yt(["--flat-playlist", "--playlist-end", String(end), "--print", "%(.{id,title,uploader,channel,duration})j", target], 60000);
    return out.split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return {}; } }).filter((x) => /^[\w-]{11}$/.test(x.id || "") && x.title && !/^\[(private|deleted)/i.test(x.title)).map((x) => ({ id: x.id, titel: String(x.title).slice(0, 100), wer: String(x.uploader || x.channel || "").replace(/ - Topic$/, "").slice(0, 80), dauer: Number(x.duration) || 0 }));
}

// ---- Antworten
function send(req, res, f) {
    const size = fs.statSync(f).size, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ""), head = { "content-type": "audio/mp4", "accept-ranges": "bytes", "cache-control": "private, max-age=3600" };
    let a = 0, b = size - 1;
    if (m && (m[1] || m[2])) {
        if (m[1]) { a = Number(m[1]); if (m[2]) b = Math.min(b, Number(m[2])); } else a = Math.max(0, size - Number(m[2]));
        if (a > b) { res.writeHead(416, { "content-range": `bytes */${size}` }); return res.end(); }
        res.writeHead(206, { ...head, "content-range": `bytes ${a}-${b}/${size}`, "content-length": b - a + 1 });
    } else res.writeHead(200, { ...head, "content-length": size });
    if (req.method === "HEAD") return res.end();
    const s = fs.createReadStream(f, { start: a, end: b }); s.on("error", () => res.destroy()); res.on("close", () => s.destroy()); s.pipe(res);
}
const json = (res, code, x) => { res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }); res.end(JSON.stringify(x)); };
const server = http.createServer(async (req, res) => {
    res.setHeader("access-control-allow-origin", ORIGIN); res.setHeader("vary", "origin"); res.setHeader("x-content-type-options", "nosniff"); res.setHeader("referrer-policy", "no-referrer");
    try {
        if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-methods": "GET, HEAD" }); return res.end(); }
        if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { fehler: "nur lesen" });
        const u = new URL(req.url, "http://pi"), [, was, id = ""] = u.pathname.split("/");
        if (!crypto.timingSafeEqual(hash(u.searchParams.get("k") || ""), KEY)) { await new Promise((ok) => setTimeout(ok, 500)); return json(res, 403, { fehler: "Der Schlüssel passt nicht." }); }
        if (was === "hallo") return json(res, 200, { ok: true, version: VERSION });
        if (was === "ton" && /^[\w-]{11}$/.test(id)) return send(req, res, await song(id));
        if (was === "bereit" && /^[\w-]{11}$/.test(id)) { song(id).catch(() => {}); return json(res, 200, { ok: true }); }
        if (was === "liste" && /^[\w-]{10,64}$/.test(id)) { const v = u.searchParams.get("v") || ""; return json(res, 200, { lieder: await list(/^RD/.test(id) && /^[\w-]{11}$/.test(v) ? `https://www.youtube.com/watch?v=${v}&list=${id}` : `https://www.youtube.com/playlist?list=${id}`, /^RD/.test(id) ? 25 : 100) }); }
        json(res, 404, { fehler: "Das gibt es hier nicht." });
    } catch (e) { if (res.headersSent) res.destroy(); else json(res, 502, { fehler: String(e.message).slice(0, 300) }); }
});
server.requestTimeout = 30000; server.listen(PORT, "127.0.0.1", () => log("bereit auf " + PORT));
server.on("error", (e) => { log(e.message); process.exit(1); });

// ---- Tailscale läuft als normales Programm mit, ohne Administratorrechte
const TS = path.join(DIR, "tailscaled"); let child = null, ending = false;
function tunnel() { child = spawn(TS, ["--tun=userspace-networking", "--port=0", "--statedir=" + path.join(DIR, "zugang"), "--socket=" + path.join(DIR, "zugang.sock")], { stdio: "ignore" }); child.on("error", (e) => log(e.message)); child.on("close", () => { if (!ending) setTimeout(tunnel, 5000); }); }
if (fs.existsSync(TS)) tunnel();
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => { ending = true; if (child) child.kill(); process.exit(0); });
setTimeout(update, 60000); setInterval(update, 24 * 3600e3);
