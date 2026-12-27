import test from "node:test";
import assert from "node:assert";
import { normalize } from "../js/data.js";
import { Soul } from "../js/soul.js";
import { Mind } from "../js/mind.js";
import { Chat } from "../js/chat.js";
import { Will } from "../js/will.js";
import { askJson } from "../js/gemini.js";
import { Brains } from "../js/brains.js";
const cfg = { apiKey: "x" }, one = { type: "OBJECT", properties: { ok: { type: "STRING" } } }, good = () => Response.json({ candidates: [{ content: { parts: [{ text: '{"ok":"ja"}' }] } }] }), hang = (o) => new Promise((_, no) => o.signal.addEventListener("abort", () => no(new DOMException("weg", "AbortError"))));

test("Du gehst vor: Eigenes wird abgebrochen, deine Frage kommt durch", async () => {
    const state = { data: normalize({}) }, soul = new Soul(state), seen = []; let own; const free = new Promise((r) => { own = r; });
    const chat = new Chat(state, soul, async (s, c, f, x) => { seen.push(x); if (x.denkt) { await free; return { antwort: "Zu spät." }; } return { antwort: "Hallo!" }; }, async () => {}); let told = 0;
    chat.tools = { first: () => { told++; }, changed() {}, design: "", label: () => "" }; const w = chat.own("Test", ["zeigen"]); await Promise.resolve(); assert.ok(chat.alone && !chat.busy);
    await chat.send("Bist du da?"); assert.equal(chat.error, null); assert.deepEqual(chat.log.map((m) => m.text), ["Bist du da?", "Hallo!"]); assert.ok(seen[0].signal.aborted && seen[0].einzeln && !seen[1].signal && told);
    own(); assert.equal(await w, null); assert.equal(chat.log.length, 2); assert.ok(!chat.busy && !chat.alone);
});
test("Unterbrochene Gedanken sind kein Fehler und kosten keine lange Pause", async () => {
    const state = { data: normalize({}) }, held = [], mind = new Mind(state, new Soul(state), async () => { assert.ok(mind.auto); throw Object.assign(new Error("x"), { friendly: true, abbruch: true }); }, async () => {}, () => true); mind.held = (t) => held.push(t);
    state.data.stand = new Date(Date.now() - 86000000).toISOString(); state.data.denken.at = state.data.stand; await mind.tick(); assert.equal(mind.error, ""); assert.ok(mind.quiet - Date.now() < 70000); assert.equal(held.length, 0); assert.equal(mind.auto, false);
});
test("Gemini: abbrechen, nur ein Modell, Tageslimit benannt", async (t) => {
    let job; const urls = []; t.mock.method(globalThis, "fetch", (u, o) => { urls.push(u); return job(o); });
    job = hang; const c = new AbortController(), p = askJson(cfg, "s", [], one, { signal: c.signal }); c.abort(); await assert.rejects(p, (e) => e.abbruch && e.status === 0); assert.equal(urls.length, 1);
    const limit = (k) => async () => Response.json({ error: { message: "Quota exceeded", details: [{ violations: [{ quotaId: k }] }] } }, { status: 429 });
    urls.length = 0; job = limit("GenerateRequestsPerDayPerProjectPerModel-FreeTier"); await assert.rejects(askJson(cfg, "s", [], one, { einzeln: true }), (e) => /Tageslimit/.test(e.message) && e.grund === "Quota exceeded"); assert.equal(urls.length, 1);
    urls.length = 0; job = limit("GenerateRequestsPerMinutePerProjectPerModel"); await assert.rejects(askJson(cfg, "s", [], one), /eine Minute/); assert.equal(urls.length, 3);
});
test("Gemini: Zu verschachtelte Vorgabe geht als Text", async (t) => {
    const b = []; t.mock.method(globalThis, "fetch", async (u, o) => { const x = JSON.parse(o.body); b.push(x); return x.generationConfig.responseSchema ? Response.json({ error: { message: "too many states for serving" } }, { status: 400 }) : good(); });
    assert.deepEqual(await askJson(cfg, "s", [], one, { einzeln: true }), { ok: "ja" }); assert.equal(b.length, 2); assert.match(b[1].system_instruction.parts[0].text, /"ok"/);
});
test("Abbruch gilt für jede KI und verfälscht den Stand nicht", async (t) => {
    t.mock.method(globalThis, "fetch", (u, o) => new Promise(() => {})); let l = { kis: { claude: { key: "sk-ant-" + "a".repeat(30) } } }; const br = new Brains({ get: () => l, set: async (x) => { l = { ...l, ...x }; }, changed() {} }), c = new AbortController(), p = br.ask("s", [{ role: "user", parts: [{ text: "x" }] }], one, { denkt: true, signal: c.signal }); c.abort(); await assert.rejects(p, (e) => e.abbruch); assert.equal(l.kiStand, undefined);
});
test("Melden beim Öffnen höchstens alle drei Stunden, auch nach Neustart", async () => {
    let l = {}, n = 0; const make = () => new Will({ chat: { log: [], own: async () => { n++; return null; } }, get: () => l, set: async (x) => { l = { ...l, ...x }; }, free: () => true, playing: () => false, done() {} });
    await make().greet(); await make().greet(); assert.equal(n, 1); l.eigenHeute.at -= 4 * 3600000; await make().greet(); assert.equal(n, 2);
});
