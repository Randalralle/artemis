import test from "node:test";
import assert from "node:assert";
import { link, songs } from "../js/tools.js";
import { stored } from "../js/music.js";
import { plain, pieces } from "../js/voice.js";
import { say } from "../js/gemini.js";
test("YouTube-Links", () => {
    assert.equal(link("https://youtu.be/CvFH_6DNRCY?si=x").id, "CvFH_6DNRCY"); assert.equal(link("https://music.youtube.com/watch?v=CvFH_6DNRCY").art, "lied"); const l = link("https://www.youtube.com/watch?v=CvFH_6DNRCY&list=PL1234567890ab"); assert.deepEqual([l.art, l.list, l.id], ["liste", "PL1234567890ab", "CvFH_6DNRCY"]);
    for (const x of ["", "Debussy", "https://youtu.be/kurz", "https://böse.de/?v=CvFH_6DNRCY"]) assert.equal(link(x), null);
});
test("Suche ohne Anmeldung: Zeilen, doppelte, Quellen, nichts gefunden", async () => {
    const ask = (text, quellen = []) => async () => ({ text, quellen });
    const l = await songs(ask("Hier:\n1. **Clair de Lune** | Claude Debussy | https://www.youtube.com/watch?v=CvFH_6DNRCY\n- Arabesque | Debussy | [https://youtu.be/abcdefghijk](x)\n- Doppelt | X | https://youtu.be/CvFH_6DNRCY\n- Ohne | Adresse", [{ t: "La Mer - YouTube", u: "https://www.youtube.com/watch?v=LaMer123456" }, { t: "x", u: "https://x.de" }]), "Debussy");
    assert.deepEqual(l.map((x) => [x.id, x.titel, x.wer]), [["CvFH_6DNRCY", "Clair de Lune", "Claude Debussy"], ["abcdefghijk", "Arabesque", "Debussy"], ["LaMer123456", "La Mer", ""]]);
    await assert.rejects(songs(ask("Nichts gefunden."), "x"), /nichts gefunden/); assert.equal((await songs(ask("A | B | https://www.youtube.com/playlist?list=PL1234567890ab\nC | D | https://youtu.be/CvFH_6DNRCY"), "Jazz", "liste")).length, 1);
    assert.deepEqual(stored({ herz: "x", listen: [null, { titel: "a" }] }), { herz: [], listen: [{ titel: "a" }], zuletzt: [] });
});
test("Stimme: Regieangaben nur für Gemini, Reserve bei Limit", async (t) => {
    assert.equal(plain("[warmly] Hallo! [laughs softly] Na ja."), "Hallo! Na ja."); assert.equal(plain("Quelle [1]"), "Quelle [1]"); assert.ok(pieces("[sighs] Ach.").length);
    const sent = [], calls = []; globalThis.WebSocket = class { constructor(u) { sent.push(u); setTimeout(() => this.onopen()); } send(m) { m = JSON.parse(m); sent.push(m); setTimeout(() => (m.setup ? this.onmessage({ data: new Blob(['{"setupComplete":{}}']) }) : (this.onmessage({ data: JSON.stringify({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: "AAAA" } }] } } }) }), this.onmessage({ data: '{"serverContent":{"turnComplete":true}}' })))); } close() {} };
    t.mock.method(globalThis, "fetch", async (u) => { calls.push(u); return u.includes("pageSize") ? Response.json({ models: [{ name: "models/gemini-9-flash-tts" }, { name: "models/gemini-9-live-translate", supportedGenerationMethods: ["bidiGenerateContent"] }, { name: "models/gemini-8-live", supportedGenerationMethods: ["bidiGenerateContent"] }, { name: "models/gemini-10-live", supportedGenerationMethods: ["bidiGenerateContent"] }] }) : Response.json({}, { status: 429 }); });
    const a = await say({ apiKey: "k" }, "[warmly] Hallo du.", "Leda", "warm"); assert.equal(a.raw.length, 3); assert.equal(sent[1].setup.model, "models/gemini-10-live"); assert.equal(sent[1].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, "Leda"); assert.ok(!/warmly/.test(sent[2].realtimeInput.text));
    const n = calls.length; await say({ apiKey: "k" }, "Noch mal", "Leda", "warm"); assert.equal(calls.length, n);
});
