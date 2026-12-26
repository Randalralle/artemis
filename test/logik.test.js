import test from "node:test";
import assert from "node:assert";
import { normalize, merge, same } from "../js/data.js";
import { Soul } from "../js/soul.js";
import { Chat } from "../js/chat.js";
import * as drive from "../js/drive.js";

const world = (reply) => { const state = { data: normalize(null) }, soul = new Soul(state), seen = []; const chat = new Chat(state, soul, async (s, c) => { seen.push({ s, c }); return reply(seen.length); }, async () => { state.data = merge(state.data, structuredClone(state.data)); }); return { state, soul, chat, seen }; };

test("Zusammenführen: nichts geht verloren, Gelöschtes bleibt gelöscht, Reihenfolge egal", () => {
    const a = world(), b = world();
    a.soul.remember("Tee am Morgen ist gut"); b.soul.remember("Im Sommer ans Meer");
    let m = merge(a.state.data, b.state.data); assert.equal(m.erinnerungen.length, 2); assert.ok(same(m, merge(b.state.data, a.state.data))); assert.ok(same(m, merge(m, m)));
    a.state.data = m; a.soul.forget([m.erinnerungen[0].id]);
    assert.equal(merge(m, a.state.data).erinnerungen.length, 1); assert.equal(merge(a.state.data, m).erinnerungen.length, 1);
    b.soul.update({ ...b.soul.soul, ...b.soul.soul.worldConcept, name: "Luna" });
    assert.equal(merge(a.state.data, b.state.data).seele.name, "Luna");
    assert.ok(same(normalize(JSON.parse(JSON.stringify(m))), m));
});

test("Fremde Daten richten nichts an", () => {
    for (const x of [null, 5, "x", [], { seele: 1, erinnerungen: {}, gespraech: [null, 3, { id: "<b>", text: "x" }, { id: "a", text: 7 }], weg: [1] }]) assert.equal(normalize(x).gespraech.length, 0);
    const d = normalize(JSON.parse('{"weg":{"__proto__":"2030-01-01"},"seele":{"name":"","mood":{"score":"9"}}}')); assert.equal(d.seele.name, "Artemis"); assert.equal(d.seele.mood.score, 75);
    const pi = normalize({ version: 1, seele: { name: "Artemis", whatAmI: "Ein KI-Wesen mit Gedächtnis, das auf einem kleinen Computer zu Hause wohnt und über eine Webseite spricht." }, erinnerungen: [{ id: "ab12", at: "2026-12-26T10:00:00.000Z", text: "Mag Tee" }], gespraech: [{ id: "c1", at: "2026-12-26T10:00:00.000Z", who: "du", text: "Hallo", error: "x" }] });
    assert.match(pi.seele.whatAmI, /Handy/); assert.equal(pi.erinnerungen.length, 1); assert.equal(pi.gespraech[0].error, undefined);
});

test("Gespräch: merken, berichtigen, vergessen, Laune, Fehler, Löschen währenddessen", async () => {
    let next; const w = world(() => { if (next instanceof Error) throw next; return next; });
    next = { antwort: "Schön!", merken: [{ text: "Der Nutzer trinkt morgens Tee" }, { text: "Das Passwort ist 1234" }], laune: 3, laune_grund: "nett" };
    await w.chat.send("Morgens Tee"); assert.deepEqual(w.chat.log.map((m) => m.who), ["du", "es"]); assert.deepEqual(w.chat.log[1].learned, ["Der Nutzer trinkt morgens Tee"]); assert.equal(w.soul.mood().score, 81);
    const id = w.soul.memories[0].id;
    next = { antwort: "Kaffee.", merken: [{ text: "Der Nutzer trinkt morgens Kaffee", statt: id }], vergessen: [id] };
    await w.chat.send("Nein, Kaffee"); assert.deepEqual(w.soul.memories.map((m) => m.text), ["Der Nutzer trinkt morgens Kaffee"]);
    next = { antwort: "Weg.", vergessen: [id] }; await w.chat.send("Vergiss das bitte"); assert.equal(w.soul.memories.length, 0); assert.equal(w.chat.log.at(-1).forgot, 1);
    next = Object.assign(new Error("Limit"), { friendly: true }); await w.chat.send("Noch da?"); assert.equal(w.chat.error.text, "Limit"); assert.equal(w.chat.log.length, 7);
    next = { antwort: "Ja." }; await w.chat.answer(); assert.equal(w.chat.error, null); assert.equal(w.chat.log.length, 8);
    let free; next = new Promise((r) => { free = r; }); const p = w.chat.send("spät"); await new Promise((r) => setTimeout(r, 10)); await assert.rejects(w.chat.send("zwei")); await w.chat.clear(); free({ antwort: "zu spät" }); await p; assert.equal(w.chat.log.length, 0);
    next = { antwort: "Neu" }; await w.chat.send("Neu"); assert.equal(w.chat.log.length, 2);
});

test("Anfrage bleibt klein und beginnt mit dem Menschen", async () => {
    const w = world(() => ({ antwort: "ok" }));
    for (let i = 0; i < 520; i++) w.soul.remember(`Merksatz${i} über das Thema${i} ${"wort ".repeat(30)}`);
    assert.equal(w.soul.memories.length, 500);
    for (let i = 0; i < 40; i++) w.chat.log.push({ id: "a" + i, at: w.chat.now(), who: i % 3 ? "es" : "du", text: "z".repeat(900) });
    await w.chat.send("Hallo"); const { s, c } = w.seen[0];
    assert.ok(s.length < 12000, s.length); assert.equal(c[0].role, "user"); assert.ok(c.every((x, i) => !i || x.role !== c[i - 1].role)); assert.ok(JSON.stringify(c).length < 16000);
});

test("Google-Rückkehr wird geprüft", () => {
    const ok = "#state=s&access_token=t&expires_in=3600&scope=https://www.googleapis.com/auth/drive.file";
    assert.equal(drive.readReturn(ok, "s").token, "t"); assert.equal(drive.readReturn(ok, "x").error, "state"); assert.equal(drive.readReturn(ok, undefined).error, "state");
    assert.equal(drive.readReturn("#state=s&access_token=t&scope=openid", "s").error, "scope"); assert.equal(drive.readReturn("#state=s&error=access_denied", "s").error, "access_denied"); assert.equal(drive.readReturn("#x", "s"), null);
});
