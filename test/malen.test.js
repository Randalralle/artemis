import test from "node:test";
import assert from "node:assert";
import { merge, normalize, remove } from "../js/data.js";
import { aktiv, fadenNehmen, fadenWahl, ohne, satt, sieb, trifft, vonFrueher, zeile } from "../js/echo.js";
import { SPIELE, fuerTraum, getraeumt, merken, satz } from "../js/erlebt.js";
import { Maler, malZeilen, titelFrei, PLATZ } from "../js/malen.js";
import { Mind } from "../js/mind.js";
import { gemalt, pfad, striche } from "../js/pinsel.js";
import { Soul } from "../js/soul.js";

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const FORM = [{ d: "M 10 10 L 90 90", art: "linie", farbe: "blau", dick: 3 }, { d: "M 0 0 L 200 0 L 100 200 Z", art: "flaeche", farbe: "rosa", verlauf: "hoch" }, { d: "M 100 60 L 140 100 L 60 100 Z", art: "licht", farbe: "#ffcc00" }];
const world = (reply) => {
    const state = { data: normalize(null) }, soul = new Soul(state), seen = [], stand = {};
    const mind = new Mind(state, soul, async (s, c, f) => { seen.push({ text: c[0].parts[0].text, bild: c[0].parts[1], f }); return reply(f.properties, seen.length); }, async () => { state.data = merge(state.data, structuredClone(state.data)); });
    const maler = new Maler(mind, { stand: () => stand, merke: (t) => Object.assign(stand, t), foto: () => "QUJD" }); mind.paint = maler;
    return { state, mind, maler, seen, stand, get d() { return state.data; } };
};
const bild = (p, extra = {}) => (p.kette ? { kette: ["Regal", "Zugfahrt", "drei Löffel"], bild: "Etwas kippt", format: "quer", formen: FORM } : { entdeckt: "Der Strich hält alles.", titel: ["Drei Löffel um sieben"], satz: "Ich wollte nur kippen.", frage: "Wohin?", laune: 1, meins: 8, mehr: [FORM[0]], ...extra });
const denke = (d, texts, from = 5) => { d.gedanken = texts.map((t, i) => ({ id: "g" + i, at: ago(from - i * 0.01), text: t })); };
const KALT = ["Der Frost kriecht unter die Tür.", "Eisig liegt der Morgen da.", "Meine Finger frieren beim Rechnen.", "Kälte macht Wände dünn.", "Alles gefroren, auch das Warten."];

test("Pinsel: nur Zahlen und bekannte Befehle, keine Einschleusung", () => {
    assert.equal(pfad('M 0 0"/><script>'), null); const s = striche([...FORM, { d: "M 1 1 onload", art: "linie", farbe: "blau" }, null, 5]); assert.equal(s.length, 3); assert.deepEqual(striche(s), s);
    const svg = gemalt({ format: "quadrat", striche: striche([{ ...FORM[0], farbe: '"><script>' }, ...FORM]) }); assert.match(svg, /^<svg/); assert.ok(!/script|style=/.test(svg));
});
test("Neue Listen überstehen Speichern, Kaputtes fällt weg", () => {
    const d = normalize({ werke: [{ id: "w1", at: ago(1), text: "Blatt", striche: FORM, format: "x", aus: [{ art: "traum", id: "t1", kurz: "k" }, { art: "<b>" }] }, { id: "w2", at: ago(1), text: "" }], faeden: [{ id: "f1", at: ago(2), text: "Kälte", feld: "K", schritte: [{ at: ago(1), text: "a" }, null, { text: "" }] }], erlebt: [{ id: "e1", at: ago(1), art: "moment", text: "Es war schön" }], frueher: [{ id: "m1", at: ago(30), text: "Regen nervt", thema: "Regen" }], denken: { malen: { std: 5, frei: "wild", an: false }, faden: "quatsch" } });
    assert.deepEqual([d.werke.length, d.werke[0].format, d.werke[0].striche.length, d.werke[0].aus.length], [1, "quadrat", 3, 1]); assert.equal(d.faeden[0].schritte.length, 1); assert.deepEqual(d.denken.malen, { an: false, std: 24, frei: "wild", zeigen: true }); assert.equal(d.denken.faden, "mittel"); assert.deepEqual(normalize(structuredClone(d)), d);
});
test("Echo: erkennt den alten Ton, lässt Harmloses in Ruhe", () => {
    const d = normalize(null); assert.deepEqual(satt(d), []); denke(d, KALT); const f = satt(d); assert.equal(f[0].wort, "Kälte, Frost und Eis");
    for (const t of ["Er reist nach Kreta", "Ein guter Kontakt", "Der Impuls war gut", "Das strengt an", "Der Kühlschrank brummt"]) assert.ok(!trifft(t, [f[0]]), t); denke(d, ["Kontakt halten", "Impuls folgen", "Kontakt suchen", "Impuls geben", "Kontakt"]); assert.deepEqual(satt(d), []);
    assert.deepEqual(sieb(["- Frost im Haus", "- Brot backen", "Frost als Satz", "- Draußen ist Frost"], f, ["Draußen ist Frost"]), ["- Brot backen", "Frost als Satz", "- Draußen ist Frost"]);
    assert.equal(ohne("Das Brot riecht nach Kindheit und langen Sonntagen. Und dann der Frost.", f, "x"), "Das Brot riecht nach Kindheit und langen Sonntagen."); assert.equal(ohne("Nur Frost.", f, "x"), "x"); assert.match(zeile(f), /Kälte/); assert.equal(zeile([]), "");
});
test("Roter Faden: entsteht aus Wiederkehrendem, wächst, ruht nach dem Löschen", () => {
    const d = normalize(null); denke(d, KALT); const x = fadenWahl(d); assert.ok(x.frisch); assert.ok(x.anfang.length); const g = { id: "gx", at: new Date().toISOString(), text: "Kälte ist auch Schutz." }; d.gedanken.push(g); fadenNehmen(d, x, { faden_stand: "Sie schützt.", faden_name: "die Kälte" }, g);
    assert.equal(d.faeden[0].text, "Die Kälte"); assert.equal(g.faden, "Die Kälte"); assert.equal(aktiv(d).length, 1); assert.equal(fadenWahl(d), null, "erst wieder nach mehreren anderen Gedanken"); const n = normalize(structuredClone(d)); assert.equal(n.faeden[0].schritte.length, 1); assert.equal(n.gedanken.at(-1).faden, "Die Kälte");
    remove(d, "faeden", d.faeden[0].id); delete g.faden; assert.equal(fadenWahl(d), null, "gelöscht bleibt einen Monat weg"); d.denken.faden = "aus"; assert.equal(aktiv(d).length, 0);
});
test("Roter Faden: nach Wochen darf es loslassen, Liegengebliebenes verblasst", () => {
    const d = normalize(null); denke(d, KALT); d.faeden.push({ id: "f1", at: ago(30), zuletzt: ago(9), text: "Kälte", feld: "Kälte, Frost und Eis", schritte: [1, 2, 3, 4].map((i) => ({ at: ago(20 - i), text: "Schritt " + i })) }); let x; for (let i = 0; i < 40 && !(x && x.id === "f1"); i++) x = fadenWahl(d);
    const g = { id: "gy", at: new Date().toISOString(), text: "Genug." }; fadenNehmen(d, x, { faden_stand: "Genug", faden_ende: "losgelassen" }, g); assert.equal(d.faeden[0].ende, "losgelassen"); assert.equal(fadenWahl(d), null);
    d.faeden.push({ id: "f2", at: ago(90), zuletzt: ago(60), text: "Alt", feld: "Alt", schritte: [] }); fadenWahl(d); assert.equal(d.faeden.find((f) => f.id === "f2").ende, "verblasst");
});
test("Denken: Echo wird einmal nachgefragt, danach fällt es heraus; Faden landet am Gedanken", async () => {
    let n = 0; const w = world((p) => { n++; return { gedanke: "Brot riecht nach Kindheit und nach sehr langen Sonntagen. Und Frost.", bildidee: "Eisblume im Frost", faden_stand: "S", faden_name: "N" }; }); w.d.denken.faden = "aus"; denke(w.d, KALT); await w.mind.think(); assert.equal(n, 2); assert.match(w.seen[1].text, /ersten Versuch/); assert.ok(!/Frost/.test(w.d.gedanken.at(-1).text)); assert.ok(!w.d.ideen.some((i) => /Frost/.test(i.text)));
    const v = world(() => ({ gedanke: "Kälte schützt auch, wenn man sie lässt.", faden_stand: "Schutz", faden_name: "Kälte" })); denke(v.d, KALT); await v.mind.think(); assert.equal(v.seen.length, 1); assert.match(v.seen[0].text, /KEHRT BEI DIR IMMER WIEDER/); assert.equal(v.d.gedanken.at(-1).faden, "Kälte"); assert.equal(v.d.faeden.length, 1);
});
test("Von früher: erst nach drei Wochen, Geändertes bleibt als alte Meinung", async () => {
    const d = normalize(null); denke(d, ["Frischer Gedanke"], 2); assert.equal(vonFrueher(d), ""); d.frueher.push({ id: "m", at: ago(40), text: "Regen nervt.", thema: "Regen" }); assert.match(vonFrueher(d), /Deine Meinung von früher/);
    const w = world(() => ({ gedanke: "Regen ist gut.", meinung_thema: "Regen", meinung_text: "Regen ist gut." })); w.d.meinungen.push({ id: "o", at: ago(1), text: "Regen nervt.", thema: "Regen" }); await w.mind.think(); assert.equal(w.d.frueher[0].text, "Regen nervt.");
});
test("Malen: zwei Anfragen, das Bild wird angesehen, benannt und gespeichert", async () => {
    const w = world((p) => bild(p)); w.d.traeume.push({ id: "t1", at: ago(1), titel: "Glashaus", text: "Alles war offen." }); const x = await w.maler.malen(); assert.equal(w.seen.length, 2); assert.ok(!w.seen[0].bild); assert.equal(w.seen[1].bild.inlineData.data, "QUJD");
    assert.deepEqual([x.text, x.format, x.striche.length, x.von, x.herz], ["Drei Löffel um sieben", "quer", 4, "selbst", false]); assert.deepEqual(normalize(structuredClone(w.d)).werke[0], w.d.werke[0]); assert.match(malZeilen(w.d)[0], /Drei Löffel/); assert.equal(titelFrei(w.d, "Sieben Löffel"), false); assert.equal(titelFrei(w.d, "Umweg"), true);
    await w.maler.herz(x.id, true); assert.equal(w.d.werke[0].herz, true); await w.maler.weg(x.id); assert.equal(w.d.werke.length, 0);
});
test("Malen: zerknüllt, unbrauchbar, Wunsch und ohne zweiten Blick", async () => {
    const z = world((p) => bild(p, { meins: 1 })); await assert.rejects(z.maler.malen(), /zerknüllt/); assert.equal(z.d.werke.length, 0); const x = await z.maler.malen("Sommerregen"); assert.equal(x.von, "du"); assert.match(z.seen.at(-2).text, /Sommerregen/);
    const k = world(() => ({ kette: [], formen: [{ d: "quatsch" }] })); await assert.rejects(k.maler.malen(), /nichts geworden/); const o = world((p) => { if (p.kette) return bild(p); throw new Error("Netz"); }); assert.ok((await o.maler.malen()).text); assert.match((await o.maler.auftrag("zeig mir das letzte")).id, /./); o.d.denken.malen.an = false; await assert.rejects(o.maler.auftrag("Meer"), /ausgeschaltet/);
});
test("Malen: von selbst nur zur Zeit, mit Abstand und bei vollem Platz ohne Verlust der Lieblinge", () => {
    const w = world(() => ({})), d = w.d, t = new Date(); t.setHours(12, 0, 0, 0); assert.equal(w.maler.due(t), false); denke(d, KALT); assert.equal(w.maler.due(t), true); w.stand.versucht = t.getTime() - 3600000; assert.equal(w.maler.due(t), false); w.stand.versucht = 0; d.denken.malen.std = 0; assert.equal(w.maler.due(t), false); d.denken.malen.std = 24;
    d.werke = [{ id: "w0", at: new Date(t.getTime() - 5 * 3600000).toISOString(), text: "A", herz: true, kette: [], aus: [] }]; assert.equal(w.maler.due(t), false); w.maler.draengt("Etwas will hinaus und findet kein Wort", "gedanke", "g1"); assert.equal(w.maler.due(t), false, "sechs Stunden Ruhe"); d.werke[0].at = new Date(t.getTime() - 7 * 3600000).toISOString(); assert.equal(w.maler.due(t), true);
    for (let i = 1; i < PLATZ; i++) d.werke.push({ id: "w" + i, at: ago(1), text: "B" + i, herz: false }); w.maler.room(); assert.equal(d.werke.length, PLATZ - 1); assert.equal(d.werke[0].id, "w0"); assert.equal(d.werke[1].id, "w2");
});
test("Vom Spielen: merkt sich etwas, träumt davon einmal, abschaltbar", () => {
    const d = normalize(null); assert.ok(Object.keys(SPIELE).length > 20); for (const [a, x] of [["moment", { spiel: "tetris", satz: "Du hast gelacht", text: "Du hast gelacht" }]]) merken(d, a, x); assert.ok(d.erlebt.length <= 1); d.erlebt = normalize({ erlebt: [{ id: "e1", at: ago(1), art: "moment", text: "Du hast gelacht", satz: "Du hast gelacht", spiel: "tetris" }] }).erlebt; assert.ok(satz(d.erlebt[0]).length > 5);
    let e = null; for (let i = 0; i < 80 && !e; i++) e = fuerTraum(d); if (e) { getraeumt(d, e.id, "Turm"); assert.equal(d.erlebt[0].traum, "Turm"); for (let i = 0; i < 40; i++) assert.equal(fuerTraum(d), null); } d.denken.spielen = false; assert.equal(fuerTraum(d), null);
});
