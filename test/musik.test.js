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
test("Suche: freier Server, sonst Gemini mit Prüfung", async (t) => {
    let up = true; const ids = { CvFH_6DNRCY: 1, abcdefghijk: 0 };
    t.mock.method(globalThis, "fetch", async (u) => { if (u.includes("oembed")) return new Response("", { status: ids[/v%3D([\w-]{11})/.exec(u)[1]] ? 200 : 404 }); if (!up) return new Response("x", { status: 500 });
        return Response.json({ items: u.includes("playlists") ? [{ url: "/playlist?list=PL1234567890ab", name: "Best of", uploaderName: "Y" }] : [{ url: "/watch?v=aaaaaaaaaaa", title: "10 Stunden", duration: 36000 }, { url: "/watch?v=bbbbbbbbbbb", title: "Kurz", isShort: true }, { url: "/watch?v=ccccccccccc", title: "Hometown", uploaderName: "French 79 - Topic", duration: 318 }, { url: "/channel/x", name: "Kanal" }] }); });
    const none = async () => { throw new Error("nicht fragen"); }, l = await songs(none, "French79"); assert.deepEqual(l.map((x) => x.titel), ["Hometown", "10 Stunden"]); assert.equal(l[0].wer, "French 79"); assert.equal((await songs(none, "French79 mix"))[0].titel, "10 Stunden"); assert.equal((await songs(none, "x", "liste"))[0].list, "PL1234567890ab");
    up = false; const g = await songs(async () => ({ text: "1. **Clair** | Debussy | https://youtu.be/CvFH_6DNRCY\n2. Erfunden | X | https://youtu.be/abcdefghijk" }), "D"); assert.deepEqual(g.map((x) => [x.titel, x.wer]), [["Clair", "Debussy"]]);
    await assert.rejects(songs(none, "D"), /nicht erreichbar/); await assert.rejects(songs(async () => ({ text: "Nichts." }), "D"), /nichts gefunden/);
    assert.deepEqual(stored({ herz: "x", listen: [null, { titel: "a" }] }), { herz: [], listen: [{ titel: "a" }], zuletzt: [] });
});
test("Stimme: Regieangaben nur für Gemini, Reserve bei Limit", async (t) => {
    assert.equal(plain("[warmly] Hallo! [laughs softly] Na ja."), "Hallo! Na ja."); assert.equal(plain("Quelle [1]"), "Quelle [1]"); assert.ok(pieces("[sighs] Ach.").length);
    const sent = [], calls = []; globalThis.WebSocket = class { constructor(u) { sent.push(u); setTimeout(() => this.onopen()); } send(m) { m = JSON.parse(m); sent.push(m); setTimeout(() => (m.setup ? this.onmessage({ data: new Blob(['{"setupComplete":{}}']) }) : (this.onmessage({ data: JSON.stringify({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: "AAAA" } }] } } }) }), this.onmessage({ data: '{"serverContent":{"turnComplete":true}}' })))); } close() {} };
    t.mock.method(globalThis, "fetch", async (u) => { calls.push(u); return u.includes("pageSize") ? Response.json({ models: [{ name: "models/gemini-9-flash-tts" }, { name: "models/gemini-9-live-translate", supportedGenerationMethods: ["bidiGenerateContent"] }, { name: "models/gemini-8-live", supportedGenerationMethods: ["bidiGenerateContent"] }, { name: "models/gemini-10-live", supportedGenerationMethods: ["bidiGenerateContent"] }] }) : Response.json({}, { status: 429 }); });
    const a = await say({ apiKey: "k" }, "[warmly] Hallo du.", "Leda"); assert.equal(a.raw.length, 3); assert.equal(sent[1].setup.model, "models/gemini-10-live"); assert.equal(sent[1].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, "Leda"); assert.ok(!/warmly/.test(sent[2].realtimeInput.text));
    const n = calls.length; await say({ apiKey: "k" }, "Noch mal", "Leda"); assert.equal(calls.length, n);
});
test("Ton: Dateikopf und Rauschen am Ende weg, Wortende bleibt", async () => {
    const { sound } = await import("../js/voice.js"), R = 24000;
    const tone = (s) => Array.from({ length: s * R }, (_, i) => Math.sin(i / 20) * 0.4), hiss = (s) => Array.from({ length: s * R }, () => Math.random() * 0.4 - 0.2), still = (s) => Array(s * R).fill(0);
    const raw = (l) => { let s = ""; for (const x of l) { const v = Math.round(x * 32767) & 65535; s += String.fromCharCode(v & 255, v >> 8); } return s; }, len = (l) => sound(raw(l), R).f.length / R;
    assert.ok(len([...tone(1), ...still(0.3), ...hiss(0.2)]) < 1.2); assert.ok(len([...tone(1), ...hiss(0.8)]) < 1.2); assert.ok(len([...tone(1), ...hiss(0.2)]) >= 1.19);
    const le = (n, b) => Array.from({ length: b }, (_, i) => String.fromCharCode((n >> (8 * i)) & 255)).join(""), d = raw(tone(0.5));
    const a = sound("RIFF" + le(0, 4) + "WAVEfmt " + le(16, 4) + le(1, 2) + le(1, 2) + le(16000, 4) + le(32000, 4) + le(2, 2) + le(16, 2) + "data" + le(d.length, 4) + d + "LIST" + "x".repeat(500), R);
    assert.equal(a.rate, 16000); assert.ok(a.f.length <= d.length / 2); assert.equal(sound("", R).f.length, 0);
});
test("Doppelt getippt: nie zwei Ansagen gleichzeitig", async () => {
    const { Voice } = await import("../js/voice.js"); globalThis.window = globalThis.window || {};
    const v = new Voice(() => {}); let now = 0, most = 0; const said = []; v.out = {};
    v.play = (s) => new Promise((ok) => { most = Math.max(most, ++now); said.push(s); const t = setTimeout(end, 30); function end() { clearTimeout(t); now--; v.halt = null; ok(); } v.halt = end; });
    const get = async (x) => x, a = v.speak("Eins.", {}, get); await new Promise((ok) => setTimeout(ok, 5)); const b = v.speak("Zwei.", {}, get), c = v.speak("Drei.", {}, get);
    await Promise.all([a, b, c]); assert.equal(most, 1); assert.deepEqual(said, ["Eins.", "Drei."]); assert.equal(v.state, ""); assert.equal(v.stop, null);
});
test("Stimme: Gemini bekommt nur den deutschen Text", async (t) => {
    const { say: s } = await import("../js/gemini.js?neu"), sent = [];
    t.mock.method(globalThis, "fetch", async (u, o) => { if (u.includes("pageSize")) return Response.json({ models: [{ name: "models/gemini-9-flash-tts" }] }); const b = JSON.parse(o.body); sent.push(b); return b.generationConfig.speechConfig.languageCode ? Response.json({ error: { message: "languageCode" } }, { status: 400 }) : Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/L16;rate=24000", data: "AAAA" } }] } }] }); });
    await s({ apiKey: "k" }, "[warmly] Hallo, ich bin Artemis.", "Leda"); assert.equal(sent.length, 2); assert.equal(sent[0].generationConfig.speechConfig.languageCode, "de-DE"); for (const b of sent) assert.deepEqual(b.contents, [{ role: "user", parts: [{ text: "Hallo, ich bin Artemis." }] }]);
    await s({ apiKey: "k" }, "Noch mal.", "Leda"); assert.equal(sent.length, 3);
});
test("Minimiert: Lied wird wieder angestoßen und wach gehalten, nach eigener Pause nicht", async (t) => {
    const { Player } = await import("../js/player.js"); t.mock.timers.enable({ apis: ["setTimeout"] }); globalThis.document = { hidden: true };
    const make = (o) => { const sent = []; return Object.assign(Object.create(Player.prototype), { queue: [{ art: "lied" }], pos: 0, halted: 0, log: [], playing: false, send: (x) => sent.push(x), sent, still: { paused: true, async play() { this.paused = false; }, pause() { this.paused = true; } } }, o); };
    const a = make({ halted: Date.now() }); a.away(); assert.equal(a.still.paused, false); t.mock.timers.tick(16000); assert.equal(a.sent.length, 10); assert.equal(a.still.paused, true); assert.match(a.log[0], /stand schon/);
    const l = make({ playing: true }); l.away(); t.mock.timers.tick(16000); assert.equal(l.sent.length, 0); assert.equal(l.still.paused, true);
    for (const o of [{ asked: true }, { halted: 0 }, { hushed: 1 }, { queue: [{ art: "radio" }] }]) { const b = make({ halted: Date.now(), ...o }); b.away(); t.mock.timers.tick(16000); assert.equal(b.sent.length, 0); }
    const c = make({ halted: Date.now() }); c.away(); t.mock.timers.tick(200); document.hidden = false; c.back(); t.mock.timers.tick(16000); assert.equal(c.sent.length, 3); delete globalThis.document;
});
