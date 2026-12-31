import test from "node:test";
import assert from "node:assert";
import { Brains, access, choice, fits, toSchema } from "../js/brains.js";
import { Chat } from "../js/chat.js";
import { Soul } from "../js/soul.js";
import { merge, normalize } from "../js/data.js";
import { pack, unpack } from "../js/safe.js";
const CK = "sk-ant-api03-" + "a".repeat(40), GK = "sk-proj-" + "b".repeat(40), KEY = "beispiel-schluessel-0123456789";
const S = { type: "OBJECT", properties: { antwort: { type: "STRING" }, aktion: { type: "STRING", enum: ["keine", "suche"] }, merken: { type: "ARRAY", items: { type: "OBJECT", properties: { text: { type: "STRING" }, statt: { type: "STRING" } }, required: ["text"] } } }, required: ["antwort"] };
const make = (l) => { let local = l; const b = new Brains({ get: () => local, set: async (x) => { local = { ...local, ...x }; }, changed: () => {} }); return b; };
const net = (f) => { const seen = []; globalThis.fetch = async (url, o) => { const body = o.body && JSON.parse(o.body); seen.push({ url, body, head: o.headers }); const [d, status = 200] = f(url, body); return new Response(JSON.stringify(d), { status }); }; return seen; };
const says = (url, t) => (url.includes("anthropic") ? { stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text: JSON.stringify(t) }] } : url.includes("openai") ? { status: "completed", output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text: JSON.stringify(t) }] }] } : { candidates: [{ content: { parts: [{ text: JSON.stringify(t) }] } }] });
test("Schlüssel gehören zur richtigen KI", () => {
    assert.ok(fits("claude", CK) && fits("gpt", GK) && fits("gemini", KEY)); assert.ok(!fits("gpt", CK) && !fits("claude", GK) && !fits("gemini", GK) && !fits("claude", "sk-ant-admin01-" + "a".repeat(40)));
    assert.deepEqual(access({ claude: { key: CK, model: "<b>" }, gpt: { key: "x" } }), { claude: { key: CK, model: "claude-opus-5-6" } }); assert.deepEqual(choice({ wer: "constructor" }), { wer: "gemini", denkt: "gemini", ersatz: false });
});
test("Antwortform wird übersetzt", () => {
    const a = toSchema(S), g = toSchema(S, true); assert.deepEqual(a.required, ["antwort"]); assert.equal(a.additionalProperties, false); assert.equal(a.properties.merken.items.additionalProperties, false);
    assert.deepEqual(g.required, ["antwort", "aktion", "merken"]); assert.deepEqual(g.properties.aktion, { type: ["string", "null"], enum: ["keine", "suche", null] }); assert.deepEqual(g.properties.merken.type, ["array", "null"]); assert.equal(S.properties.aktion.enum.length, 2);
});
test("Claude und ChatGPT bekommen Text, Verlauf und Bild in ihrem Format", async () => {
    const talk = [{ role: "user", parts: [{ text: "a" }] }, { role: "model", parts: [{ text: "b" }] }, { role: "user", parts: [{ text: "c" }, { inlineData: { mimeType: "image/jpeg", data: "QQ==" } }] }], b = make({ kis: { claude: { key: CK, model: "claude-opus-5-6" }, gpt: { key: GK, model: "gpt-6.1-terra" } } }), seen = net((u) => [says(u, { antwort: "ja", aktion: null, merken: null })]);
    assert.deepEqual(await b.one("claude", "sys", talk, S), { antwort: "ja" }); assert.deepEqual(await b.one("gpt", "sys", talk, S), { antwort: "ja" });
    const [c, g] = seen; assert.equal(c.head["x-api-key"], CK); assert.deepEqual(c.body.messages.map((m) => m.role), ["user", "assistant", "user"]); assert.equal(c.body.messages[2].content[1].source.data, "QQ=="); assert.ok(!("temperature" in c.body));
    assert.equal(g.head.authorization, "Bearer " + GK); assert.equal(g.body.store, false); assert.equal(g.body.input[1].content, "b"); assert.equal(g.body.input[2].content[1].image_url, "data:image/jpeg;base64,QQ=="); assert.equal(b.state("claude").art, "gut");
});
test("Ein PDF bekommt jede KI in ihrem Format", async () => {
    const talk = [{ role: "user", parts: [{ inlineData: { mimeType: "application/pdf", data: "JVBERi0=", name: "Brief.pdf" } }, { text: "c" }] }], b = make({ apiKey: KEY, kis: { claude: { key: CK }, gpt: { key: GK } } }), seen = net((u) => [says(u, { antwort: "ja" })]);
    for (const k of ["claude", "gpt", "gemini"]) await b.one(k, "sys", talk, S); const [c, g, m] = seen;
    assert.deepEqual(c.body.messages[0].content[0], { type: "document", source: { type: "base64", media_type: "application/pdf", data: "JVBERi0=" } });
    assert.deepEqual(g.body.input[0].content[0], { type: "input_file", filename: "Brief.pdf", file_data: "data:application/pdf;base64,JVBERi0=" });
    assert.deepEqual(m.body.contents[0].parts[0], { inlineData: { mimeType: "application/pdf", data: "JVBERi0=" } });
});
test("Der Zustand zeigt, was nicht stimmt", async () => {
    const T = [{ role: "user", parts: [{ text: "a" }] }];
    for (const [d, st, art] of [[{ error: { type: "authentication_error" } }, 401, "schluessel"], [{ error: { type: "billing_error" } }, 402, "guthaben"], [{ error: { type: "rate_limit_error" } }, 429, "limit"], [{ error: {} }, 404, "modell"]]) { const b = make({ kis: { claude: { key: CK } } }); net(() => [d, st]); await assert.rejects(b.one("claude", "", T, S), { friendly: true }); assert.equal(b.state("claude").art, art); }
    const g = make({ kis: { gpt: { key: GK } } }); net(() => [{ error: { code: "insufficient_quota" } }, 429]); await assert.rejects(g.one("gpt", "", T, S)); assert.equal(g.state("gpt").art, "guthaben");
    globalThis.fetch = async () => { throw new TypeError("x"); }; await assert.rejects(g.one("gpt", "", T, S)); assert.equal(g.state("gpt").art, "guthaben");
});
test("Ersatz springt nur ein, wenn es erlaubt ist", async () => {
    const T = [{ role: "user", parts: [{ text: "a" }] }], kis = { claude: { key: CK }, gpt: { key: GK } }, f = (u) => (u.includes("anthropic") ? [{ error: {} }, 429] : [says(u, { antwort: "x" })]);
    net(f); await assert.rejects(make({ kis, ki: { wer: "claude" } }).ask("", T, S)); const ctx = {}; await make({ kis, ki: { wer: "claude", ersatz: true } }).ask("", T, S, ctx); assert.equal(ctx.ki, "gpt");
    assert.equal(make({ kis }).lead, "claude"); assert.equal(make({ apiKey: KEY, kis, ki: { wer: "claude" } }).thinker, "gemini");
});
test("Alle zusammen: jede antwortet, daraus wird eine Antwort", async () => {
    const state = { data: normalize(null) }, soul = new Soul(state), names = { gemini: "Gemini", claude: "Claude", gpt: "ChatGPT" }, seen = [];
    const chat = new Chat(state, soul, async (s, c, f, x) => { seen.push(c); x.ki = "gemini"; return seen.length === 1 ? { antwort: "eins", merken: [{ text: "Mag Tee" }] } : { antwort: "gemeinsam" }; }, async () => { state.data = merge(state.data, normalize(structuredClone(state.data))); });
    chat.tools = { changed() {}, design: "", names, others: () => ["claude", "gpt"], askOne: async (k) => { if (k === "gpt") throw new Error("aus"); return { antwort: "zwei" }; }, label: (k, rat) => (rat ? rat.map((r) => r.ki).join("+") : names[k]) };
    await chat.send("Hallo"); const m = chat.log.at(-1); assert.equal(m.text, "gemeinsam"); assert.equal(m.ki, "Gemini+Claude"); assert.deepEqual(m.rat, [{ ki: "Gemini", text: "eins" }, { ki: "Claude", text: "zwei" }]); assert.match(seen[1].at(-1).parts.at(-1).text, /\[Claude\]\nzwei/); assert.equal(state.data.erinnerungen[0].text, "Mag Tee");
});
test("Schlüssel ziehen mit um, aber nie ins Gedächtnis", () => {
    const l = { kis: { claude: { key: CK, model: "claude-opus-5-6" } }, ki: { wer: "alle" } }, x = pack(l, normalize(null)); assert.deepEqual(unpack(x, {}).teil.kis, l.kis); assert.equal(unpack(x, {}).teil.ki.wer, "alle"); assert.ok(!JSON.stringify(normalize({ ...l, gespraech: [] })).includes("sk-ant")); assert.ok(!("kis" in unpack({ kis: { claude: { key: "x" } } }, {}).teil));
});
