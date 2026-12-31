import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { neuesSpiel } from "../js/spiele/kern.js"; import { ganze } from "../js/ganzelieder.js"; import { schema, gemeint } from "../js/spiele/start.js"; import { taktHoeren, taktRiff, taktTrennen } from "../js/spiele/hoeren.js"; import { flipperWelt, taktStueck } from "../js/spiele/welten.js";
const bau = (o = {}) => { let stand; const log = { laune: 75, fragen: [], still: [], erlebt: [], punkte: [], gesagt: [] }; const k = neuesSpiel({ geladen: () => stand, sichern: (s) => { stand = s; }, heute: () => "2026-12-30", STAGE_MOTIFS: Object.fromEntries(["katze", "eule", "rakete", "blatt", "berge", "lotus", "fisch", "haus", "mondnacht", "planet", "feder", "fuchs", "wal", "hase", "schwan", "segelboot"].map((x) => [x, { name: x }])), stageMotif: (x) => `<svg data-x="${x}"></svg>`, mirrorColors: () => ({}), augenArt: () => "beides", lebenListen: () => ({ eigene: [], gehoert: [] }), erlebtAn: () => true, erlebtMerken: (art, was) => log.erlebt.push([art, was]), geschmackPunkt: (...a) => log.punkte.push(a), geschmackLieb: () => o.lieb || [], thinkScore: () => log.laune, thinkSetScore: (d) => { log.laune += d; return d; }, fragen: async (r, t) => { schema(t); log.fragen.push(t); return o.antwort(t); }, foto: () => ({ img: "x".repeat(600) }), apple: async () => ({ results: o.lieder || [] }), klang: async (u, lang) => { (log.klang = log.klang || []).push([u, lang]); return new ArrayBuffer(5000); }, ganze: async (x) => (o.ganze ? o.ganze(x) : []), musikStill: (x) => log.still.push(x), sagen: (t) => { log.gesagt.push(t); }, schweig: () => { log.stumm = true; }, spielDenkMs: 0 }); return { k, log, stand: () => stand, f: (was, wer = "ich") => k.handleSpielRequest({ wer, ...was }) }; };
const kurz = (n = 15) => new Promise((ok) => setTimeout(ok, n));
test("Alle Spiele öffnen und schließen sich", async () => {
    const b = bau({ antwort: () => { throw new Error("aus"); } });
    for (const a of ["malen", "ttt", "vier", "flipper", "jagd", "wer", "luege", "abenteuer", "lied", "takt", "bloecke", "schlange", "memory", "folge", "schiffe", "malenalle", "foto", "sudoku", "kreuz", "suche", "rechnen", "zahlen", "ssp", "tetris", "mond", "invasion", "pong", "strasse", "zwei"]) { const j = await b.f({ action: "start", spiel: a }); assert.equal(j.spiel.art, a); structuredClone(j); await b.f({ action: "zu" }); assert.equal((await b.f({})).spiel, null, a); }
});
test("Tic-Tac-Toe gegen Artemis endet und wirkt auf die Laune", async () => {
    const b = bau(); let j = await b.f({ action: "start", spiel: "ttt" }); for (let i = 0; i < 40 && !j.spiel.fertig; i++) { if (j.spiel.dran === 1) { const l = j.spiel.feld.map((x, n) => (x ? -1 : n)).filter((n) => n >= 0); j = await b.f({ action: "zug", zug: String(l[0]) }); } await kurz(); j = await b.f({}); }
    assert.ok(j.spiel.fertig); assert.equal(j.sie + j.ihr + j.remis, 1); assert.equal(b.stand().sie + b.stand().ihr + b.stand().remis, 1); if (!j.remis) assert.notEqual(b.log.laune, 75); b.k.spielZu();
});
test("Zu zweit an einem Gerät spielt Artemis nicht mit", async () => {
    const b = bau(); await b.f({ action: "start", spiel: "ttt" }); b.k._spielNamen = { ich: "Mira", zwei: "Leo" }; b.k.spielRein(b.k._spiel, "zwei"); const g = b.k._spiel; assert.ok(g.duell); let n = 0;
    while (!g.fertig && n < 9) { const wer = g.dran === b.k.spielPerson(g, "zwei").seite ? "zwei" : "ich", frei = g.feld.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0); await b.f({ action: "zug", zug: String(frei[0]) }, wer); n++; }
    assert.ok(g.fertig); assert.match(g.fertig.titel || "Unentschieden", /Mira|Leo|Unent/); assert.ok(b.log.laune >= 75); assert.equal(b.stand().sie, 0); b.k.spielZu();
});
test("Jede Frage an die KI hat ein vollständiges Schema", async () => {
    const t = fs.readFileSync(new URL("../js/spiele/kern.js", import.meta.url), "utf8"); let n = 0;
    for (const m of t.matchAll(/JSON: \{"[^\n]{0,400}/g)) { const muster = m[0].slice(0, (m[0].search(/\}['`]/) + 1) || 400); schema(muster.replace(/\$\{[^}]*\}/g, "")); n++; } assert.ok(n >= 9, String(n)); assert.throws(() => schema('JSON: {"fremd": 1}'), /fremd/);
});
test("Lügendetektor, Abenteuer und Wer bin ich reden mit der KI", async () => {
    const b = bau({ antwort: (t) => (/aussagen/.test(t) ? { aussagen: ["Ich habe schon einmal geträumt.", "Ich mag Regen sehr gern.", "Ich war auf dem Mond."], luege: 3, erklaerung: "Ich war nie dort." } : /wahl/.test(t) ? { text: "Du stehst vor einem alten Leuchtturm am Meer.", wahl: ["Hineingehen", "Weitergehen", "Rufen"], bild: "leuchtturm" } : { antwort: "ja", satz: "Stimmt genau.", erraten: false, text: "Ist es ein Tier?", rat: false }) });
    let j = await b.f({ action: "start", spiel: "abenteuer" }); await b.f({ action: "zug", zug: Object.keys(b.k.SPIEL_THEMEN)[0] }); await kurz(60); j = await b.f({}); assert.match(j.spiel.v.text || JSON.stringify(j.spiel), /Leuchtturm/); assert.ok(b.log.fragen.length >= 1); b.k.spielZu();
});
test("Lied erraten und Takt-Tipper pausieren die Musik und nehmen Ausschnitte", async () => {
    const lieder = [{ trackName: "Sonne", artistName: "Rammstein", previewUrl: "https://audio-ssl.itunes.apple.com/a.m4a", collectionName: "Mutter" }], b = bau({ lieder });
    await b.f({ action: "start", spiel: "takt" }); await b.f({ action: "zug", zug: "wunsch", wunsch: "Rammstein Sonne" }); await kurz(40); const j = await b.f({}); assert.equal(j.spiel.v.phase, "spielt"); assert.equal(j.spiel.v.lieder[0].t, "Sonne"); assert.equal(b.k._spiel.toene[0].byteLength, 5000); assert.deepEqual(b.log.still, [true]); b.k.spielZu(); assert.deepEqual(b.log.still, [true, false]);
});
test("Takt-Tipper: ganze Lieder freier Künstler, auf Wunsch bekannte Bands", async () => {
    const x = { t: "Langes Lied", a: "Freie Band", s: 200, url: "https://api.audius.co/v1/tracks/abc/stream" }, wege = [], b = bau({ ganze: (s) => { wege.push(s); return [x]; } }); let j = await b.f({ action: "start", spiel: "takt" }); assert.equal(j.taktGanz, true); assert.ok(j.spiel.v.richtungen.some((r) => r[0] === "dubstep") && !j.spiel.v.richtungen.some((r) => r[0] === "grunge"));
    await b.f({ action: "zug", zug: "rock" }); await kurz(40); j = await b.f({}); assert.deepEqual(wege, [{ richtung: "Rock" }]); assert.equal(j.spiel.v.phase, "spielt"); assert.equal(j.spiel.v.kurz, false); assert.equal(j.spiel.v.lieder[0].t, "Langes Lied"); assert.deepEqual(b.log.klang, [[x.url, true]]); b.k.spielZu();
    await b.f({ action: "set", taktGanz: false }); j = await b.f({ action: "start", spiel: "takt" }); assert.equal(j.taktGanz, false); assert.ok(j.spiel.v.richtungen.some((r) => r[0] === "grunge")); b.k.spielZu();
    const c = bau(); await c.f({ action: "start", spiel: "takt" }); await c.f({ action: "zug", zug: "alles" }); await kurz(40); assert.ok((await c.f({})).spiel.fertig); c.k.spielZu();
});
test("Freie Lieder: nur ganze, hörbare und beim Wunsch nur passende", async () => {
    const T = (id, title, o = {}) => ({ id, title, user: { name: "Freie Band" }, duration: 200, genre: "Rock", is_streamable: true, ...o }), hol = async () => ({ ok: true, json: async () => ({ data: [T("aaa1", "Sonne"), T("aaa2", "Kurz", { duration: 40 }), T("aaa3", "Mein DJ Set"), T("aaa4", "Gesperrt", { access: { stream: false } }), T("aaa5", "Mond"), null] }) });
    assert.deepEqual((await ganze({ richtung: "Rock" }, hol)).map((x) => x.t), ["Sonne", "Mond"]); assert.deepEqual((await ganze({ wunsch: "freie band mond" }, hol)).map((x) => x.t), ["Mond"]); assert.deepEqual(await ganze({ wunsch: "Rammstein Sonne" }, hol), []); await assert.rejects(ganze({ richtung: "Pop" }, async () => ({ ok: false, status: 500 })));
});
test("Takt aus Musik hören, Flipper rechnet, Namen werden verstanden", () => {
    const r = 11025, x = new Float32Array(r * 12); for (let s = 0.5; s < 11.5; s += 0.5) for (let i = 0; i < 1500; i++) x[Math.floor(s * r) + i] += Math.sin(i * 0.16) * Math.exp(-i / 400) * 0.8;
    for (const i of ["bass", "gitarre", "schlagzeug"]) { const h = taktHoeren(x, new Float32Array(x.length), r, "amateur", i); assert.ok(h.noten.length >= 8, `${i} ${h.noten.length}`); } assert.ok(taktStueck("noob", () => 0.4).noten.length > 20);
    const f = flipperWelt(() => 0.5); for (let i = 0; i < 600; i++) f.schritt && f.schritt(1 / 120); assert.ok(Number.isFinite(f.punkte));
    for (const [t, k] of [["Montagsmaler", "malen"], ["Montagsmaler für alle", "malenalle"], ["Artemis malt", "malen"], ["Tetris", "tetris"], ["Pac-Man", "mond"], ["Space Invaders", "invasion"], ["Frogger", "strasse"], ["2048", "zwei"], ["Pong", "pong"], ["Schere Stein Papier", "ssp"], ["Vier gewinnt", "vier"], ["", ""], ["Kreuzworträtsel", "kreuz"], ["Wortsuche", "suche"], ["Tic-Tac-Toe", "ttt"], ["Lügendetektor", "luege"]]) assert.equal(gemeint(t), k, t);
});
test("Im Spiel steckt nichts mehr vom Spiegel und nichts, was ältere iPhones nicht verstehen", () => {
    for (const f of ["kern", "seite", "teile", "welten", "hoeren", "start"]) { const t = fs.readFileSync(new URL(`../js/spiele/${f}.js`, import.meta.url), "utf8"); assert.ok(!/\(\?<[!=]/.test(t), f); assert.ok(!/MMM-|\/MMM|localStorage|WLAN|QR-Code|Magic Mirror/.test(t), f); }
});
test("Montagsmaler: Artemis und du malt abwechselnd, das nächste Bild entsteht im Voraus", async () => {
    const formen = [["M20 20 L180 20 L180 180 Z", "blau"], ["M40 40 L90 90", "rosa"], ["M100 100 L150 150", "gelb"], ["M30 150 L60 170", "weiss"]].map(([d, farbe]) => ({ d, farbe, art: "linie", dick: 4 }));
    const b = bau({ antwort: (t) => (/Was zeigt/.test(t) ? { woerter: ["Nichts"], satz: "" } : { plan: "x", wort: "Hase mit Hut", formen, falsch: ["Ball", "Kuh", "Tor", "Rad", "Zug"], note: 9, satz: "" }) });
    await b.f({ action: "start", spiel: "malen" }); await b.f({ action: "zug", zug: "leicht" }); await kurz(60); let j = await b.f({}); assert.equal(j.spiel.art, "raten"); assert.equal(j.spiel.v.phase, "malen"); assert.equal(j.spiel.v.max, 6); assert.equal((await b.f({ action: "bilder" })).svgs.length, 1);
    await b.f({ action: "zug", zug: b.k._spiel.wort[0] }); j = await b.f({}); assert.equal(j.spiel.v.phase, "pause"); assert.deepEqual(j.spiel.stand, [2, 1]);
    const n = b.log.fragen.length; await b.f({ action: "zug", zug: "weiter" }); await kurz(60); j = await b.f({}); assert.equal(j.spiel.art, "malen"); assert.ok(j.spiel.wort); assert.ok(b.log.fragen.length > n); assert.equal(b.k.spielState().kunst.length, 1); b.k.spielZu();
});
test("Abenteuer: viele Orte, und mit Stimme wartet die Auswahl, bis zu Ende gelesen ist", async () => {
    const b = bau({ antwort: () => ({ text: "Du stehst vor einem Leuchtturm.", wahl: ["Hinein", "Rufen", "Weiter"], bild: "" }) }); assert.ok(Object.keys(b.k.SPIEL_THEMEN).length >= 20);
    let fertig; b.k.sagen = () => new Promise((ok) => { fertig = ok; }); await b.f({ action: "set", stimme: true }); await b.f({ action: "start", spiel: "abenteuer" }); await b.f({ action: "zug", zug: "piraten" }); await kurz(60); let j = await b.f({}); assert.equal(j.spiel.v.liest, true); fertig(); await kurz(); j = await b.f({}); assert.equal(j.spiel.v.liest, false); await b.f({ action: "zug", zug: "0", nr: j.spiel.v.nr }); await kurz(60); b.log.stumm = false; await b.f({ action: "set", stimme: false }); assert.ok(b.log.stumm); b.k.spielZu();
});
test("Schiffe selbst stellen, nur wo es passt", async () => {
    const b = bau(); await b.f({ action: "start", spiel: "schiffe" }); const g = b.k._spiel, f = structuredClone(b.k._spiel.flotte[0] || g.flotte[1]); assert.equal(b.k.flotteStellen(f, 0, 63, true), false); assert.equal(b.k.flotteStellen(f, 0, 999, true), false);
    let ging = 0; for (let n = 0; n < 64; n++) for (const q of [true, false]) if (b.k.flotteStellen(f, 1, n, q)) ging++; assert.ok(ging > 0); b.k.spielZu();
});
test("Takt: Instrument aus der Musik lösen und Artemis’ eigenes Stück", () => {
    const o = taktRiff("amateur", "gitarre", 8000, 0.3); assert.ok(o.noten.length > 40); assert.ok(o.rl.some((v) => Math.abs(v) > 0.05)); assert.ok(o.sl.some((v) => Math.abs(v) > 0.05)); assert.ok(o.sl.every(Number.isFinite));
    const L = 32 * 1024, R = 8 * 1024, l = Float32Array.from({ length: L + 2 * R }, (_, i) => Math.sin(i * 0.05) * 0.4); for (const i of ["bass", "gitarre", "schlagzeug"]) { const t = taktTrennen(l, l, 44100, i, false, R, L); assert.equal(t.rl.length, L, i); assert.ok(t.rl.every(Number.isFinite), i); }
});
