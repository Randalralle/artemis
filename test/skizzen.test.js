import test from "node:test";
import assert from "node:assert/strict";
import { merge, normalize, picture, remove, revive } from "../js/data.js";
import { answerRule, answerTake, experience, level, note, Skizzen } from "../js/skizzen.js";
import { bauer } from "../js/bau.js";
import { LOOKS, unlook, wear } from "../js/looks.js";
import { choices, MOTIFS, moving, setOwn } from "../js/motifs.js";
import { STILE } from "../js/styles.js";
import { CLOCKS } from "../js/clocks.js";
import { PATTERNS } from "../js/patterns.js";
import { PULSE, RINGS } from "../js/pulse.js";
import { eyeCfg, gaze } from "../js/auge.js";
import { outline, spread } from "../js/blick.js";
import { chosen, readFree } from "../js/choice.js";
import { stageCfg } from "../js/stage.js";
const A = [{ form: "blatt", n: 7, abstand: 16, groesse: 46, breite: 20, farbe: "tuerkis" }, { form: "ring", groesse: 14, farbe: "gelb" }], B = [{ form: "stern", groesse: 60, farbe: "gelb" }, { form: "linie", punkte: [[-70, 60], [0, 40], [70, 60]], farbe: "blau" }], names = (_, n) => n;
const world = (answer) => {
    const d = normalize(null), felt = [], seen = []; let tried = 0;
    const mind = { d, busy: "", error: "", soul: { mood: () => ({ score: 60, label: "ruhig" }), feel: (n, w) => felt.push([n, w]) }, who: () => "Du", work: (w, j) => j(), save: async () => {}, changed: () => {}, ask: async (s, c, f) => { seen.push({ text: c[0].parts[0].text, pic: c[0].parts.length > 1, f }); return answer(f.properties, c[0].parts[0].text); } };
    return { d, felt, seen, s: new Skizzen(mind, { tried: () => tried, mark: () => { tried = Date.now(); }, sheet: () => "", photo: () => "abc" }) };
};
const draw = (teile, more = {}) => (p) => (p.name ? { name: "See", why: "Ich halte still.", wirkung: "Ich werde ruhiger.", laune: 1, kategorie: "träume", teile: JSON.stringify(teile), bewegung: { art: "atmen", tempo: "ruhig", auftritt: "fallen" }, ...more } : { note: 8, lehre: "Große Formen wirken stärker.", teile: "", baustein: { name: "Kranz", teile: [1, 2] } });

test("Ein Symbol entsteht, wird angesehen, benotet und prägt", async () => {
    const w = world(draw(A)), e = await w.s.invent("einen <b>See</b>"); assert.equal(w.seen.length, 2); assert.ok(w.seen[1].pic); assert.match(w.seen[0].text, /einen b See/); assert.ok(picture(e.id));
    assert.deepEqual([e.name, e.art, e.kat, e.note, e.bewegung.art], ["See", "wunsch", "Träume", 8, "atmen"]); assert.equal(w.d.lehren.length, 1); assert.equal(w.d.bausteine.length, 1); assert.deepEqual(w.felt[0][0], 1); assert.equal(w.d.noten.at(-1).note, 8);
    await assert.rejects(w.s.invent("noch einen"), /zu ähnlich/); const n = normalize(JSON.parse(JSON.stringify(w.d))); assert.deepEqual(n.eigene, w.d.eigene); assert.deepEqual(n.noten, w.d.noten);
    await w.s.love(e.id); await w.s.love(e.id); assert.ok(!w.d.noten.some((x) => x.id.startsWith("herz-"))); await w.s.guard(e.id); assert.throws(() => w.s.grow(e.id), /geschützt/);
});
test("Schlechte und unbrauchbare Entwürfe fallen weg", async () => {
    let w = world((p) => (p.name ? draw(A)(p) : { note: 2, lehre: "" })); w.d.denken.erfinden.frei = 0; await assert.rejects(w.s.invent(), /verworfen/); assert.equal(w.d.eigene.length, 0); await w.s.invent("Wunsch"); assert.equal(w.d.eigene.length, 1);
    w = world(draw([], { teile: "kein Plan" })); await assert.rejects(w.s.invent("x"), /nicht zu gebrauchen/);
    w = world(draw(A)); w.d.denken.erfinden.platz = 30; for (let i = 0; i < 30; i++) w.d.eigene.push({ id: "eigen_aaaaaaaa" + (10 + i), at: "2026-01-01T00:00:00.000Z", name: "N" + i, text: "", teile: B, stufen: [{ teile: B }], traeume: [], herz: i !== 5, schutz: false, note: 5 }); await w.s.invent("neu"); assert.equal(w.d.eigene.length, 30); assert.ok(!w.d.eigene.some((e) => e.name === "N5"));
    await assert.rejects(async () => { w.d.eigene.forEach((e) => { e.herz = true; }); await w.s.invent("neu"); }, /voll/);
});
test("Weiterentwickeln, Aufträge und der richtige Zeitpunkt", async () => {
    const more = [...A, { form: "punkt", n: 5, abstand: 70, groesse: 4 }], w = world((p, t) => (/Schritt weiter/.test(t) ? { note: 7, lehre: "", teile: JSON.stringify(more), why: "Jetzt mit Rand gezeichnet.", bewegung: { art: "schweben", tempo: "mittel", auftritt: "wehen" } } : draw(A)(p)));
    const [e, t] = await w.s.order("neu: See"); assert.match(t, /Neues Symbol/); await w.s.order("weiter: See | mehr Halt"); const x = w.s.find(e.id); assert.equal(x.stufen.length, 2); assert.equal(x.stufen[1].wunsch, "mehr Halt"); assert.equal(x.bewegung.art, "schweben");
    await w.s.order("mag: See"); assert.ok(w.s.find(e.id).herz); await w.s.order("mag nicht"); assert.ok(!w.s.find(e.id).herz); await assert.rejects(w.s.order("weiter: Gibtsnicht"), /gibt es nicht/);
    const at = new Date(2030, 0, 5, 12); assert.equal(w.s.due(at), false); for (let i = 0; i < 3; i++) w.d.gedanken.push({ id: "g" + i, at: at.toISOString(), text: "x" }); assert.equal(w.s.due(at), true); assert.equal(w.s.due(new Date(2030, 0, 5, 3)), false); w.d.denken.erfinden.std = 0; assert.equal(w.s.due(at), false); w.d.denken.erfinden.std = 1; w.d.gespraech.push({ who: "du", at: at.toISOString(), text: "x" }); assert.equal(w.s.due(at), false);
});
test("Können und Erfahrung ergeben sich aus den Noten", () => {
    const d = normalize(null); assert.equal(level(d).nr, 0); for (let i = 0; i < 200; i++) d.noten.push({ id: "n" + i, at: "x", paare: ["blatt+ring"], note: 9, punkte: 1 }); assert.match(level(d).name, /Meisterschaft, \d+\. Grad/); assert.deepEqual(experience(d).gut[0].paar, ["blatt", "ring"]); assert.equal(experience(d).schlecht.length, 0);
});
test("Bilder im Gespräch und Bildideen", () => {
    const d = normalize(null), i = "eigen_0123456789abcdef"; d.eigene.push({ id: i, at: "2026-01-01T00:00:00.000Z", name: "See", text: "Stille" }); assert.match(answerRule(d, names).text, /0123456789abcdef = See/); assert.equal(answerTake(d, { zeichen: i, bildidee: "Eine Brücke aus lauter Pausen" }, names), i); assert.equal(answerTake(d, { zeichen: "eigen_ffffffffffff" }, names), ""); assert.equal(d.ideen.length, 1); assert.equal(note(d, "Eine Brücke aus lauter Pausen", "traum"), false);
    d.denken.erfinden.an = false; assert.deepEqual(answerRule(d, names), { P: {}, text: "" }); assert.equal(note(d, "Etwas ganz anderes Schönes", "traum"), false); assert.ok(normalize({ gespraech: [{ id: "a1", at: "2026-01-01T00:00:00Z", who: "es", text: "x", zeichen: i }] }).gespraech[0].zeichen);
});
test("Zurückspielen holt Gelöschtes und lässt Neues", () => {
    const d = normalize({ gedanken: [{ id: "g1", at: "2026-01-01T00:00:00Z", text: "alt" }], erinnerungen: [{ id: "e1", at: "2026-01-01T00:00:00Z", text: "Tee" }], gespraech: [{ id: "c1", at: "2026-01-01T00:00:00Z", who: "du", text: "Hallo" }] }), old = structuredClone(d);
    remove(d, "gedanken", "g1"); remove(d, "erinnerungen", "e1"); d.gespraech = []; d.geleert = "2026-02-01T00:00:00.000Z"; d.gedanken.push({ id: "g2", at: "2026-03-01T00:00:00.000Z", text: "neu" }); const other = structuredClone(d);
    revive(d, old); const m = merge(d, other); assert.deepEqual(m.gedanken.map((g) => g.id).sort(), ["g1", "g2"]); assert.equal(m.erinnerungen.length, 1); assert.equal(m.gespraech.length, 1); assert.deepEqual(merge(other, d), m);
});
test("Looks kennen nur, was es gibt, und lassen sich zurücknehmen", () => {
    for (const k in LOOKS) { const l = LOOKS[k], has = (o, t) => t.split(" ").filter(Boolean).forEach((x) => assert.ok(Object.hasOwn(o, x), `${k}: ${x}`)); has(STILE, l.stil); has(MOTIFS, `${l.zeigt} ${l.dazu}`); has(CLOCKS, l.uhren); has(RINGS, l.formen); has(PULSE.rand, l.rand); has(PATTERNS, l.muster); assert.equal(l.farben.length, 5); assert.equal(l.musik.length, 4); }
    const o = { zeichenStil: "gold", farbe: "rosa", palette: null, motive: { mix: { eigen: 3 }, ohne: ["eule"], passend: true }, seele: { ...stageCfg({}), frei: ["uhr", "stile"] }, fertig: null }, a = wear(o, "cyber", MOTIFS); assert.equal(a.zeichenStil, "cyber"); assert.deepEqual(a.seele.frei, ["uhr"]); assert.deepEqual(unlook(a), o); assert.deepEqual(unlook(wear(a, "zen", MOTIFS)), o); assert.equal(unlook({ ...a, farbe: "#123456" }).farbe, "#123456");
});
test("Eigene Symbole in der Sammlung: Bewegung und fester Anteil", () => {
    const id = "eigen_0123456789ab", e = { id, at: "a", name: "See", teile: bauer(null).bauPlan(A), bewegung: { art: "atmen", tempo: "ruhig", auftritt: "fallen" } }; assert.ok(setOwn([e], [])); assert.ok(!setOwn([e], [])); assert.match(moving(id, "zeichnen"), /gm-e-atmen gm-t-ruhig.*gm-tropfen/);
    const c = choices({ mix: {}, ohne: [], passend: false }, {}), n = c.filter((x) => x === id).length; assert.ok(n / c.length > 0.03 && n / c.length < 0.1); assert.ok(!choices({ mix: { eigen: 0 }, ohne: [] }, {}).includes(id)); setOwn([], []); assert.equal(MOTIFS[id], undefined); assert.equal(moving(id, "zeichnen"), "");
});
test("Das Auge: Einstellungen, Blick und eigene Wahl", () => {
    assert.equal(eyeCfg({ modus: "x", groesse: 7 }).modus, "aus"); assert.equal(eyeCfg({ groesse: 125 }).groesse, 125); assert.equal(gaze(80, new Date(2026, 0, 1, 12)), "froh"); assert.equal(gaze(20, new Date(2026, 0, 1, 12)), "beleidigt"); assert.equal(gaze(50, new Date(2026, 0, 1, 2)), "schlaf");
    const c = stageCfg({ frei: ["augeModus", "augeGroesse"] }); Object.assign(c, readFree(c)); assert.equal(chosen(c, {}).auge.modus, "zwischen"); const o = chosen(c, { augeModus: { wert: "begegnung" }, augeGroesse: { wert: "125" } }); assert.deepEqual([o.auge.modus, o.auge.groesse], ["begegnung", 125]);
});
test("Umrisse der Uhrzeit: jede Fläche ein geschlossener Zug, gleichmäßig verteilt", () => {
    const w = 40, h = 20, a = new Uint8Array(w * h), box = (x0, y0, x1, y1, v) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) a[y * w + x] = v; }; box(2, 2, 16, 18, 255); box(6, 6, 12, 14, 0); box(24, 0, 40, 20, 255);
    const l = outline(a, w, h); assert.equal(l.length, 3); for (const z of l) assert.deepEqual(z[0], z.at(-1)); assert.ok(l.flat().every((p) => p[0] >= -1 && p[0] <= w && p[1] >= -1 && p[1] <= h));
    const s = spread(l, { x: 20, y: 10, r: 16 }); assert.equal(s.length, 1296); assert.equal(s.filter((p) => p[2]).length, 3); assert.ok(s.every((p) => Math.abs(p[0]) < 1.48 && Math.abs(p[1]) < 1.48)); assert.equal(spread([], { x: 0, y: 0, r: 1 }), null); assert.equal(outline(new Uint8Array(4), 2, 2).length, 0);
});
test("Auge auf der Startseite: Vorgaben und unbekannte Werte", () => { const o = eyeCfg({ start: "x", zeigt: "uhr", halten: 7 }); assert.deepEqual([o.start, o.zeigt, o.halten], ["wechsel", "uhr", 20]); assert.deepEqual([eyeCfg({ start: "fest" }).start, eyeCfg({ halten: 300 }).halten], ["fest", 300]); });
test("Aus „Immer“ von früher wird „Bilder entstehen aus dem Auge“, neu gewählt bleibt es", () => { assert.equal(eyeCfg({ modus: "immer" }).modus, "zwischen"); assert.equal(eyeCfg({ ...eyeCfg({ modus: "immer" }), modus: "immer" }).modus, "immer"); });
