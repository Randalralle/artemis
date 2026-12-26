"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path");
const { create } = require("../server");
const KEY = "test-schluessel-0123456789";

async function world(reply) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "artemis-test-")), seen = [];
    const fetcher = async (url, o) => { const body = o.body && JSON.parse(o.body); seen.push({ url, body, key: o.headers["x-goog-api-key"] }); const r = await reply(url, body, seen.length); return new Response(JSON.stringify(r.raw || { candidates: [{ content: { parts: [{ text: JSON.stringify(r) }] } }] }), { status: r.status || 200 }); };
    const a = create({ dir, fetcher });
    await new Promise((r) => a.server.listen(0, "127.0.0.1", r));
    const base = `http://127.0.0.1:${a.server.address().port}`, w = { a, dir, seen, base, cookie: "" };
    w.req = async (p, body, head) => {
        const res = await fetch(base + "/api/" + p, { method: body ? "POST" : "GET", headers: Object.assign({ cookie: w.cookie }, body ? { "content-type": "application/json" } : {}, head), body: body && JSON.stringify(body) });
        const set = res.headers.get("set-cookie"); if (set) { w.cookie = set.split(";")[0]; w.set = set; }
        return { status: res.status, data: await res.json(), res };
    };
    w.setup = async () => { assert.equal((await w.req("setup", { code: a.auth.code, password: "ein langes passwort" })).status, 200); await w.req("settings", { apiKey: KEY }); };
    w.end = () => { a.server.closeAllConnections(); a.server.close(); fs.rmSync(dir, { recursive: true }); };
    return w;
}

test("Anmeldung schützt alles", async () => {
    const w = await world(() => ({ antwort: "x" }));
    for (const p of ["state", "memories", "soul", "settings", "backup", "models"]) assert.equal((await w.req(p)).status, 401, p);
    assert.equal((await w.req("setup", { code: "00000000", password: "ein langes passwort" })).status, 403);
    assert.equal((await w.req("setup", { code: w.a.auth.code, password: "kurz" })).status, 400);
    await w.setup();
    assert.match(w.set, /HttpOnly; SameSite=Strict/);
    assert.equal(fs.existsSync(path.join(w.dir, "einrichtungscode.txt")), false);
    assert.equal((await w.req("setup", { code: "1", password: "ein anderes passwort" })).status, 409);
    const old = w.cookie;
    assert.equal((await w.req("password", { old: "ein langes passwort", password: "noch ein passwort" })).status, 200);
    const now = w.cookie; w.cookie = old; assert.equal((await w.req("state")).status, 401);
    w.cookie = now; await w.req("logout", {}); w.cookie = now; assert.equal((await w.req("state")).status, 401);
    const many = await Promise.all(Array.from({ length: 12 }, () => w.req("login", { password: "falsch" })));
    assert.equal(many.filter((x) => x.status === 403).length, 8);
    assert.equal((await w.req("login", { password: "noch ein passwort" })).status, 429);
    w.end();
});

test("Schlüssel bleibt geheim, Dateien sind privat", async () => {
    const w = await world(() => ({ status: 400, raw: { error: { message: "API key not valid" } } }));
    await w.setup();
    const r = await w.req("chat", { text: "Hallo" });
    assert.equal(r.status, 502);
    assert.equal(w.seen.length, 1);
    assert.equal(w.seen[0].key, KEY); assert.ok(!w.seen[0].url.includes(KEY));
    for (const p of ["state", "settings", "soul", "backup"]) assert.ok(!JSON.stringify((await w.req(p)).data).includes(KEY), p);
    for (const f of fs.readdirSync(w.dir)) assert.equal(fs.statSync(path.join(w.dir, f)).mode & 0o77, 0, f);
    assert.equal((await fetch(w.base + "/../server.js")).status, 404);
    assert.equal((await fetch(w.base + "/%2e%2e/server.js")).status, 404);
    assert.equal((await w.req("chat", { text: "x" }, { "content-type": "text/plain" })).status, 415);
    assert.equal((await w.req("chat", { text: "x".repeat(300000) }).catch(() => ({ status: 413 }))).status, 413);
    w.end();
});

test("Gespräch: merken, berichtigen, vergessen, Laune, Neustart", async () => {
    let next; const w = await world(() => next);
    await w.setup();
    next = { antwort: "Schön!", merken: [{ text: "Der Nutzer trinkt morgens Tee" }, { text: "Das Passwort ist 1234" }], laune: 3, laune_grund: "nettes Gespräch" };
    let s = (await w.req("chat", { text: "Morgens trinke ich Tee", zone: "Europe/Berlin" })).data;
    assert.deepEqual(s.messages.map((m) => m.who), ["du", "es"]); assert.deepEqual(s.messages[1].learned, ["Der Nutzer trinkt morgens Tee"]); assert.equal(s.mood.score, 81);
    const id = w.a.soul.memories[0].id;
    next = { antwort: "Oh, Kaffee.", merken: [{ text: "Der Nutzer trinkt morgens Kaffee", statt: id }], vergessen: [id] };
    await w.req("chat", { text: "Nein, Kaffee" });
    assert.match(w.seen.at(-1).body.system_instruction.parts[0].text, /trinkt morgens Tee/);
    assert.deepEqual(w.a.soul.memories.map((m) => m.text), ["Der Nutzer trinkt morgens Kaffee"]);
    const again = create({ dir: w.dir });
    assert.equal(again.chat.log.length, 4); assert.equal(again.soul.memories.length, 1);
    next = { antwort: "Vergessen.", vergessen: [id] };
    s = (await w.req("chat", { text: "Vergiss das bitte" })).data;
    assert.equal(s.messages.at(-1).forgot, 1); assert.equal(w.a.soul.memories.length, 0);
    w.end();
});

test("Fehler: Ausweichmodell, Wiederholen, gleichzeitige Anfragen, Löschen währenddessen", async () => {
    let mode = "404", free; const w = await world((url, b, n) => mode === "404" && n === 1 ? { status: 404, raw: { error: {} } } : mode === "voll" ? { status: 429, raw: { error: {} } } : mode === "warten" ? new Promise((r) => { free = () => r({ antwort: "spät" }); }) : { antwort: "da" });
    await w.setup();
    assert.equal((await w.req("chat", { text: "eins" })).data.messages.at(-1).text, "da");
    mode = "voll"; const f = await w.req("chat", { text: "zwei" }); assert.match(f.data.error, /Limit/);
    assert.match((await w.req("state")).data.messages.at(-1).error, /Limit/);
    mode = "ok"; assert.equal((await w.req("retry", {})).data.messages.length, 4);
    assert.equal((await w.req("retry", {})).status, 400);
    mode = "warten"; const p = w.req("chat", { text: "drei" }); while (!free) await new Promise((r) => setTimeout(r, 5));
    assert.equal((await w.req("chat", { text: "vier" })).status, 409);
    await w.req("chat/clear", {}); free(); assert.equal((await p).data.messages.length, 0);
    w.end();
});

test("Anfrage bleibt klein, Laune beruhigt sich, defekte Datei bleibt erhalten", async () => {
    const w = await world(() => ({ antwort: "ok" }));
    await w.setup();
    for (let i = 0; i < 520; i++) w.a.soul.remember(`Merksatz${i} über das Thema${i} ${"wort ".repeat(30)}`);
    assert.equal(w.a.soul.memories.length, 500);
    w.a.soul.memories.length = 499;
    assert.ok(w.a.soul.remember("Der Nutzer trinkt sonntags mit Freunden gerne Tee")); w.a.soul.memories.shift();
    assert.ok(w.a.soul.remember("Der Nutzer trinkt sonntags mit Freunden gerne Bier")); assert.equal(w.a.soul.remember("der Nutzer trinkt sonntags gerne Bier mit Freunden."), null);
    const p = w.a.soul.prompt("Was war mit Merksatz7 und Thema7?", "heute"); assert.ok(p.length < 12000, String(p.length));
    for (let i = 0; i < 40; i++) w.a.chat.log.push({ id: "a" + i, who: i % 3 ? "es" : "du", text: "z".repeat(900) });
    await w.req("chat", { text: "Hallo" });
    const c = w.seen.at(-1).body.contents; assert.equal(c[0].role, "user"); assert.equal(c.at(-1).role, "user"); assert.ok(c.every((x, i) => !i || x.role !== c[i - 1].role)); assert.ok(JSON.stringify(c).length < 16000);
    w.a.soul.soul.mood = { score: 95, why: "x", at: new Date(Date.now() - 86400000).toISOString() }; assert.equal(w.a.soul.mood().score, 85);
    fs.writeFileSync(path.join(w.dir, "seele.json"), "{kaputt");
    assert.equal(create({ dir: w.dir }).soul.soul.name, "Artemis"); assert.ok(fs.readdirSync(w.dir).some((f) => /seele\.json\.defekt/.test(f)));
    w.end();
});
