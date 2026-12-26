import test from "node:test";
import assert from "node:assert";
import { normalize, merge } from "../js/data.js";
import { Soul } from "../js/soul.js";
import { Chat } from "../js/chat.js";
import { Transit, radio } from "../js/tools.js";
import { search, say, askJson } from "../js/gemini.js";

const world = (replies) => { const state = { data: normalize(null) }, soul = new Soul(state), seen = []; const chat = new Chat(state, soul, async (s, c, f) => { seen.push({ s, c, f }); return replies[seen.length - 1]; }, async () => { state.data = merge(state.data, structuredClone(state.data)); }); chat.tools = { design: "blau", changed() {}, look: async (...a) => { chat.asked = a; return { text: "14:05 S3 nach Halle", quellen: [{ t: "Quelle", u: "https://x.de" }, { t: "Böse", u: "javascript:1" }] }; }, act: async (k, t) => { if (t === "weg") throw Object.assign(new Error("Geht nicht."), { friendly: true }); return `Musik: ${t}`; } }; return { state, soul, chat, seen }; };

test("Nachsehen: erst holen, dann antworten, Quellen bleiben", async () => {
    const w = world([{ antwort: "Moment", aktion: "abfahrten", aktion_text: "Markt", merken: [{ text: "Der Nutzer fährt oft mit der Bahn" }] }, { antwort: "Um 14:05." }]); await w.chat.send("Wann fährt die Bahn?");
    assert.deepEqual(w.chat.asked, ["abfahrten", "Markt", ""]); assert.equal(w.chat.log.at(-1).text, "Um 14:05."); assert.deepEqual(normalize(w.state.data).gespraech.at(-1).quellen, [{ t: "Quelle", u: "https://x.de" }]);
    assert.match(w.seen[1].c.at(-1).parts.at(-1).text, /ERGEBNIS[^]*S3 nach Halle/); assert.ok(!w.seen[1].f.properties.aktion); assert.match(w.seen[0].s, /FÄHIGKEITEN/); assert.ok(!/FÄHIGKEITEN/.test(w.seen[1].s)); assert.equal(w.soul.memories.length, 1); assert.equal(w.chat.doing, "");
});
test("Nachsehen scheitert ehrlich, Musik und unbekannte Aktionen", async () => {
    let w = world([{ antwort: "x", aktion: "suche" }, { antwort: "Ging nicht." }]); w.chat.tools.look = async () => { throw Object.assign(new Error("Kein Netz."), { friendly: true }); }; await w.chat.send("Such"); assert.match(w.seen[1].c.at(-1).parts.at(-1).text, /nicht geklappt: Kein Netz/); assert.equal(w.chat.error, null);
    w = world([{ antwort: "Gern", aktion: "musik", aktion_text: "Debussy" }, { antwort: "Hm", aktion: "musik", aktion_text: "weg" }, { antwort: "Ja", aktion: "loeschen" }]); for (const x of ["a", "b", "c"]) await w.chat.send(x);
    assert.deepEqual(w.chat.log.filter((m) => m.who === "es").map((m) => m.tat), ["Musik: Debussy", "Geht nicht.", undefined]); assert.equal(w.seen.length, 3);
});
test("Zufriedenheit: Verlauf mit Gründen", () => { const w = world([]); w.soul.feel(3, "Lob"); w.soul.feel(-1, ""); assert.equal(w.state.data.launen.length, 1); assert.deepEqual([w.state.data.launen[0].text, w.state.data.launen[0].wert], ["Lob", 81]); assert.match(w.soul.prompt("", ""), /Zufriedenheit 79 von 100/); });
test("Fahrplan: Echtzeit, Ausfall, doppelte, Verbindung", async (t) => {
    const at = (m) => new Date(Date.now() + m * 60000).toISOString(), st = (o) => ({ mode: "TRAM", displayName: "Tram 4 (12)", headsign: "Gohlis", realTime: true, ...o, place: { departure: at(9), scheduledDeparture: at(5), track: "Gl. 3", ...o.place } });
    t.mock.method(globalThis, "fetch", async (u) => Response.json(u.includes("stoptimes") ? { stopTimes: [st({}), st({}), st({ headsign: "Weg", cancelled: true }), st({ headsign: "Vorbei", place: { departure: at(-5) } }), st({ headsign: "Plan", realTime: false })] } : u.includes("plan?") ? { itineraries: [{ duration: 1500, startTime: at(1), endTime: at(26), transfers: 1, legs: [{ mode: "WALK", startTime: at(1), endTime: at(3), from: {}, to: {} }, { mode: "RAIL", displayName: "S3", startTime: at(3), scheduledStartTime: at(1), realTime: true, endTime: at(20), from: { name: "Markt" }, to: { name: "Halle" } }] }] } : [{ type: "STOP", id: "a", name: "Markt", lat: 1, lon: 2, areas: [{ name: "Leipzig", default: true }] }]));
    const tr = new Transit(async () => ({ lat: 1, lon: 2 }), () => null), d = await tr.departures(""); assert.equal(d.list.length, 3); const s = Transit.text(d); assert.match(s, /Tram 4 nach Gohlis, Gleis 3, 4 Min\. später/); assert.match(s, /Weg.*fällt aus/); assert.match(s, /Plan.*laut Fahrplan/);
    assert.match(await tr.route("hier", "Halle"), /25 Min\., 1 Umstiege: S3 ab Markt .*\(2 Min\. später\) bis Halle/);
});
test("Gemini: Suche mit Quellen, Stimme, Ausweichen", async (t) => {
    const calls = []; let bad = 1;
    t.mock.method(globalThis, "fetch", async (u, o) => { const b = o.body && JSON.parse(o.body); calls.push([u, b]); if (u.includes("pageSize")) return Response.json({ models: ["gemini-9-pro-tts", "gemini-9-flash-tts", "gemini-9"].map((n) => ({ name: "models/" + n })) }); if (bad-- > 0) return Response.json({}, { status: 429 });
        return Response.json({ candidates: [b.tools ? { content: { parts: [{ text: "Neu" }] }, groundingMetadata: { webSearchQueries: ["a b"], groundingChunks: [{ web: { uri: "https://q", title: "q.de" } }, { web: { uri: "https://q2", title: "q.de" } }] } } : b.generationConfig.responseModalities ? { content: { parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data: "AAAA" } }] } } : { content: { parts: [{ text: "{\"a\":1}" }] } }] }); });
    const r = await search({ apiKey: "k" }, "x"); assert.deepEqual(r.quellen.map((q) => q.t), ["q.de", "Google: a b"]); assert.equal(calls.length, 2);
    assert.deepEqual(await say({ apiKey: "k" }, "Hallo", "Leda", "warm"), { raw: atob("AAAA"), rate: 24000 }); assert.match(calls.at(-1)[0], /gemini-9-flash-tts/); assert.equal(calls.at(-1)[1].generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, "Leda"); assert.deepEqual(await askJson({ apiKey: "k" }, "", [], {}), { a: 1 });
});
test("Radio: weicht auf Richtung aus, nur https", async (t) => { const u = []; t.mock.method(globalThis, "fetch", async (x) => { u.push(x); return Response.json(x.includes("tag=") ? [{ name: "A", tags: "jazz,soul", url_resolved: "https://a" }, { name: "B", url_resolved: "http://b" }] : []); }); const l = await radio("Jazz"); assert.equal(l.length, 1); assert.equal(l[0].wer, "jazz, soul"); assert.equal(u.length, 3); });
