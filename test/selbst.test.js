import test from "node:test";
import assert from "node:assert";
import { normalize, merge } from "../js/data.js";
import { Soul } from "../js/soul.js";
import { Chat } from "../js/chat.js";
import { Mind } from "../js/mind.js";
import { Will, will } from "../js/will.js";
import { Transit, span } from "../js/tools.js";
import { fit, datei, passt } from "../js/eye.js";
import { pack, unpack } from "../js/safe.js";
const world = (replies) => { const state = { data: normalize(null) }, soul = new Soul(state), seen = [], did = []; const save = async () => { state.data = merge(state.data, normalize(structuredClone(state.data))); }, ask = async (s, c, f) => { seen.push(structuredClone({ s, c, f })); return replies[seen.length - 1]; }; const chat = new Chat(state, soul, ask, save); chat.tools = { design: "blau", changed() {}, look: async (...a) => { did.push(a); return a[0] === "sehen" ? { text: "Kamera", pic: { data: "QUJD" } } : { text: "Ergebnis" }; }, act: async (...a) => { did.push(a); return "Getan"; } }; return { state, soul, chat, seen, did, ask, save }; };
test("Mehrere Schritte: nachsehen, handeln, antworten, nie endlos", async () => {
    let w = world([{ antwort: "a", aktion: "verbindung", aktion_text: "hier", aktion_ziel: "Leipzig", aktion_zeit: "ab 2026-01-31T08:00" }, { antwort: "b", aktion: "musik", aktion_text: "Jazz", weiter: true }, { antwort: "Fertig.", aktion: "keine" }]); await w.chat.send("Bring mich nach Leipzig");
    assert.deepEqual(w.did, [["verbindung", "hier", "Leipzig", "ab 2026-01-31T08:00"], ["musik", "Jazz"]]); assert.equal(w.chat.log.at(-1).text, "Fertig."); assert.equal(w.chat.log.at(-1).tat, "Getan"); assert.match(w.seen[2].c.at(-1).parts.at(-1).text, /ERLEDIGT: musik/);
    const same = { antwort: "x", aktion: "suche", aktion_text: "y" }; w = world([same, same, { antwort: "Schluss" }]); await w.chat.send("?"); assert.equal(w.did.length, 1); assert.equal(w.chat.log.at(-1).text, "Schluss"); assert.ok(!w.seen[2].f.properties.aktion);
    w = world([1, 2, 3, 4].map((i) => ({ antwort: "r" + i, aktion: "suche", aktion_text: "s" + i }))); await w.chat.send("?"); assert.equal(w.seen.length, 4); assert.equal(w.did.length, 3);
});
test("Ein PDF geht mit, gemerkt werden nur Name und Beschreibung", async () => {
    const w = world([{ antwort: "Das ist eine Rechnung.", bild: "Eine Rechnung über 20 Euro." }, { antwort: "20 Euro." }]); await w.chat.send("Was ist das?", [{ data: "JVBERi0=", pdf: "Rechnung.pdf" }]);
    assert.deepEqual(w.seen[0].c.at(-1).parts[1], { inlineData: { mimeType: "application/pdf", data: "JVBERi0=", name: "Rechnung.pdf" } }); assert.equal(w.chat.log[0].pdf, "Rechnung.pdf"); assert.ok(!w.chat.log[0].foto); assert.equal(w.chat.log[0].bild, "Eine Rechnung über 20 Euro."); assert.ok(!JSON.stringify(w.state.data).includes("JVBERi0"));
    w.chat.pics.clear(); assert.match(w.chat.contents()[0].parts[0].text, /Dazu PDF „Rechnung\.pdf“: Eine Rechnung/);
    const f = (name, type, text) => new File([text], name, { type }); await assert.rejects(datei(f("a.pdf", "application/pdf", "Hallo")), /kein lesbares PDF/); await assert.rejects(datei(f("b.pdf", "", new Uint8Array(10_000_001))), /zu groß/); assert.throws(() => passt([{ data: "a".repeat(2e7) }]), /zu groß/);
});
test("Sehen: Foto geht mit, Beschreibung bleibt, das Bild nicht", async () => {
    const w = world([{ antwort: "Ein Hund!", bild: "Ein brauner Hund im Gras." }, { antwort: "Braun." }]); await w.chat.send("", [{ data: "QUJD" }]);
    assert.deepEqual(w.seen[0].c.at(-1).parts[1], { inlineData: { mimeType: "image/jpeg", data: "QUJD" } }); assert.ok(w.seen[0].f.properties.bild); assert.ok(!w.seen[0].f.properties.aktion.enum.includes("sehen")); assert.equal(w.chat.log[0].text, "Schau mal."); assert.equal(w.chat.log[0].bild, "Ein brauner Hund im Gras."); assert.ok(!JSON.stringify(w.state.data).includes("QUJD"));
    await w.chat.send("Welche Farbe?"); assert.ok(w.seen[1].c.at(-1).parts.some((p) => p.inlineData)); w.chat.pics.clear(); assert.match(w.chat.contents()[0].parts[0].text, /Dazu ein Foto: Ein brauner Hund/);
    const k = world([{ antwort: "a", aktion: "sehen" }, { antwort: "Ein Tisch.", bild: "Ein Tisch." }]); await k.chat.send("Schau dich um"); assert.ok(k.seen[1].c.at(-1).parts.some((p) => p.inlineData)); assert.equal(k.chat.log.at(-1).bild, "Ein Tisch.");
    assert.deepEqual(fit(4000, 3000), [1024, 768]); assert.deepEqual(fit(300, 200), [300, 200]);
});
test("Eigener Antrieb: Rechte, Grenzen, Schweigen", async () => {
    const w = world([{ antwort: "Guten Morgen!" }, { antwort: "-", aktion: "keine" }, { antwort: "", aktion: "design", aktion_text: "blau" }]); let local = {}, free = true; const done = [];
    const u = new Will({ chat: w.chat, get: () => local, set: async (p) => { local = { ...local, ...p }; }, free: () => free, playing: () => false, done: (m) => done.push(m) });
    assert.ok(!u.skills().includes("sehen") && u.skills().includes("radio")); free = false; assert.equal(await u.greet(), null); free = true;
    const m = await u.greet(); assert.equal(m.selbst, true); assert.equal(w.chat.log.at(-1).selbst, true); assert.match(w.seen[0].c.at(-1).parts.at(-1).text, /EIGENER ANTRIEB/); assert.equal(local.eigenHeute.n, 1);
    assert.equal(await u.follow("x", "y"), null); assert.equal(w.seen.length, 1); u.last = local.eigenHeute.at = 0; assert.equal(await u.follow("x", "y"), null); assert.equal(w.chat.log.length, 1); u.last = local.eigenHeute.at = 0; assert.equal((await u.follow("x", "y")).text, "Getan"); assert.equal(done.length, 2);
    assert.equal(u.greet(), null); local.eigenHeute.n = 8; u.last = local.eigenHeute.at = 0; assert.equal(u.ready(), false); local = { eigen: { an: false } }; assert.equal(u.ready(), false); local = { eigen: { nachsehen: false, musik: false, aussehen: false, kamera: true } }; assert.deepEqual(u.skills(), ["zeigen", "sehen"]);
    assert.equal(will({ kamera: "ja" }).kamera, false); assert.deepEqual(unpack(pack({ eigen: { musik: false }, ort: false }, null), {}).teil, { eigen: will({ musik: false }), ort: false });
});
test("Ein Gedanke kann einen Wunsch wecken, ein eingepflanzter nicht", async () => {
    const w = world([{ gedanke: "Es ist still.", tun: "Musik anmachen" }, { gedanke: "Mitgegeben.", tun: "x" }]), m = new Mind(w.state, w.soul, w.ask, w.save, () => true), got = []; m.free = () => true; m.follow = async (...a) => got.push(a);
    await m.think({}); await m.think({ seed: "Was denkst du?" }); assert.deepEqual(got, [["Es ist still.", "Musik anmachen"]]); assert.ok(!w.seen[1].f.properties.tun);
});
test("Später ergänzte Beschreibung überlebt das Zusammenführen", () => {
    const e = { id: "a", at: "2026-01-02T00:00:00.000Z", who: "du", text: "x", foto: 1 }, a = normalize({ gespraech: [e] }), b = normalize({ gespraech: [{ ...e, bild: "Hund" }] }); for (const m of [merge(a, b), merge(b, a)]) assert.equal(m.gespraech[0].bild, "Hund");
});
test("Der schnellste Weg: Bahn, Auto und Rad im Vergleich", async (t) => {
    const at = (m) => new Date(Date.now() + m * 60000).toISOString(), urls = [], it = (a, b, c) => ({ duration: (b - a) * 60, startTime: at(a), endTime: at(b), transfers: 0, legs: [{ mode: "RAIL", displayName: "ICE 1", startTime: at(a), endTime: at(b), cancelled: c, from: { name: "A" }, to: { name: "B" } }] });
    let bad = false; t.mock.method(globalThis, "fetch", async (u) => { urls.push(u); return u.includes("geocode") ? Response.json([{ type: "PLACE", id: "p", name: "Leipzig", lat: 51.34, lon: 12.37, areas: [] }]) : u.includes("directModes") ? Response.json({ direct: [{ duration: 7200, legs: [{ mode: "CAR", distance: 184267 }] }] }) : bad ? new Response("", { status: 500 }) : Response.json({ itineraries: [it(5, 60, true), it(10, 110)] }); });
    const tr = new Transit(async () => ({ lat: 52.52, lon: 13.41 }), () => null), w = await tr.plan("hier", "Leipzig"); assert.equal(w.bahn[1].best, true); assert.equal(w.bahn[0].best, false); assert.deepEqual(w.direkt[0], { art: "Auto", min: 120, km: 184.3, best: false }); assert.match(Transit.way(w), /Auto: 2 Std\., 184,3 km, ohne Stau[^]*Am schnellsten: Bus und Bahn/); assert.ok(!urls.at(-1).includes("BIKE"));
    bad = true; assert.equal((await tr.plan("", "Leipzig")).direkt[0].best, true); await tr.plan("", "Leipzig", "an 2099-01-31T08:00"); assert.match(urls.at(-1), /arriveBy=true/); await assert.rejects(tr.plan("", " "), /Wohin/); assert.equal(span(105), "1 Std. 45 Min.");
});
