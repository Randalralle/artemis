import test from "node:test";
import assert from "node:assert";
import { FONTS, OLD, PRESETS, SYMBOLS } from "../js/look.js";
import { BACKS, CLOCKS, COLORS } from "../js/home.js";
import { KINDS, MOTIFS, choices, motif, moving, named, occasion } from "../js/motifs.js";
import { PATTERNS, fitting } from "../js/patterns.js";
import { kinds, seconds, stageCfg } from "../js/stage.js";
const cfg = (o) => ({ passend: true, mix: {}, ohne: [], ...o });
test("Alle Motive zeichnen sauber und ohne style", () => { for (const id in MOTIFS) { const s = motif(id); assert.ok(s.length > 300 && !/NaN|undefined|style=/.test(s), id); assert.ok(KINDS[MOTIFS[id].art], id); for (const s of [motif(id), moving(id, "zeichnen"), moving(id, "wende")]) assert.ok(!/[\u0001\u0002]|NaN|undefined|style=/.test(s), id); } assert.equal(motif("toString"), ""); });
test("Vorlagen nutzen nur, was es gibt", () => { for (const k in PRESETS) { const { set: x, kinds } = PRESETS[k]; assert.ok(FONTS[x.schrift] && SYMBOLS[x.zeichen] && BACKS[x.grund] && CLOCKS[x.uhr] && COLORS[x.farbe] && kinds.every((a) => KINDS[a]), k); } for (const k in OLD) assert.ok(SYMBOLS[OLD[k]]); });
test("Motive passen zum Anlass", () => {
    const xmas = occasion(new Date(2026, 11, 24, 20), { code: 73 }, true), summer = occasion(new Date(2026, 6, 10, 12), { code: 0 }, false);
    assert.ok(xmas.weihnacht && xmas.dunkel && xmas.schnee && !summer.dunkel && summer.klar);
    assert.ok(occasion(new Date(2026, 3, 5, 12)).ostern && !occasion(new Date(2026, 3, 8, 12)).ostern);
    const a = choices(cfg(), xmas), b = choices(cfg(), summer); assert.ok(a.includes("tannenbaum") && !b.includes("tannenbaum") && b.includes("sonne") && !a.includes("sonne"));
});
test("Auswahl und Häufigkeit", () => {
    const x = occasion(new Date(2026, 6, 10, 12)), off = Object.fromEntries(Object.keys(KINDS).filter((k) => k !== "feste").map((k) => [k, 0]));
    assert.ok(choices(cfg({ mix: off }), x).every((id) => MOTIFS[id].art === "feste") && choices(cfg({ mix: off }), x).length);
    assert.ok(!choices(cfg({ ohne: ["eule"], passend: false }), x).includes("eule")); assert.equal(choices(cfg({ mix: { ...off, feste: 0 } }), x).length, 0);
    const n = (m) => choices(cfg({ passend: false, mix: { tiere: m } }), x).filter((id) => id === "wal").length; assert.ok(n(1) < n(2) && n(2) < n(3));
});
test("Motive beim Namen nennen", () => { assert.equal(named("symbol Eule"), "eule"); assert.equal(named("Zeig die Blume des Lebens"), "blumeleben"); assert.equal(named("Midgardschlange!"), "midgardschlange"); assert.equal(named("uhr"), ""); });
test("Seelenbild: Einstellungen, Reihenfolge und Dauer", () => {
    const c = stageCfg({ uhr: 7, muster: ["regen", "quatsch", "wellen"], farben: "constructor", uhrMuster: "sterne" }); assert.deepEqual([c.uhr, c.muster, c.farben, c.uhrMuster], [0, ["wellen", "regen"], "rand", "sterne"]); assert.equal(stageCfg(null).wechsel, 60);
    assert.deepEqual(kinds(stageCfg({ uhr: -1, wachsen: false, gedanken: false }), {}), ["uhr"]); assert.ok(!kinds(stageCfg({ uhr: 5 }), { gedanke: true, zeichen: true }).includes("uhr"));
    assert.equal(seconds(stageCfg({ uhr: 2, uhrSek: 600 }), "uhr"), 100); assert.equal(seconds(stageCfg({ gedankeSek: 20 }), "gedanke"), 20);
});
test("Muster passen zum Wetter", () => { assert.ok(fitting({ schnee: true }).includes("schnee") && fitting({ regen: true }).includes("regen") && !fitting({}).includes("regen") && fitting({ gut: true }).includes("glut")); for (const x of [{}, { schnee: true }, { regen: true }]) assert.ok(fitting(x, true).every((k) => PATTERNS[k])); });
