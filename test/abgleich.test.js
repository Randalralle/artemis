import test from "node:test";
import assert from "node:assert";
import { normalize } from "../js/data.js";
import { add, settings, store, today } from "../js/areas.js";
import { habits, plus } from "../js/einkauf.js";
import { stock } from "../js/haushalt.js";
import { entsorgt, faellig, leer, muell, sage, uebernehmen, unsicher, vergleich } from "../js/abgleich.js";
const T = today(), neu = (...l) => { const d = normalize(null); store(d, l.map(([text, menge = "", alt = 0, bis = ""]) => ({ text, menge, bis, am: plus(T, -alt) }))); return d; }, da = (d) => d.vorrat.map((v) => v.text).sort(), auf = (d) => d.einkauf.map((e) => e.text).sort(), id = (d, n) => d.vorrat.find((v) => v.text === n).id;
test("Schrankfoto: Gesehenes bestätigt, Neues dazu, Fehlendes nur gefragt", () => {
    const d = neu(["Milch"], ["Butter"], ["Nudeln"], ["Käse", "", 30]), r = vergleich(d, { ort: "kuehlschrank", sachen: [{ name: "Frische Milch", menge: "1 l", fast_leer: true }, { name: "Käse", menge: "", fast_leer: false }, { name: "Senf", menge: "" }, { name: "" }, null], hinweis: "" });
    assert.deepEqual([r.da.map((x) => x.n), r.neu.map((x) => x.text), r.fehlt.map((x) => x.n)], [["Milch", "Käse"], ["Senf"], ["Butter"]], "Nudeln gehören nicht in den Kühlschrank"); assert.equal(stock(d).find((x) => x.n === "Käse").art, "frage");
    uebernehmen(d, r); assert.deepEqual(da(d), ["Butter", "Käse", "Milch", "Nudeln", "Senf"], "offen gelassen heißt unverändert"); assert.deepEqual(auf(d), ["Milch"]); assert.notEqual(stock(d).find((x) => x.n === "Käse").art, "frage");
    const e = normalize(structuredClone(d)); assert.deepEqual(e.vorrat.find((v) => v.text === "Senf").ort, "kuehlschrank"); assert.equal(e.vorrat.find((v) => v.text === "Senf").ok, T);
    const s = vergleich(d, { ort: "kuehlschrank", sachen: [] }); assert.ok(s.fehlt.some((x) => x.n === "Senf"), "merkt sich den Platz"); s.fehlt.find((x) => x.n === "Butter").wahl = "leer"; s.fehlt.find((x) => x.n === "Senf").wahl = "da"; uebernehmen(d, s); assert.ok(!da(d).includes("Butter") && auf(d).includes("Butter")); assert.ok(!vergleich(d, { ort: "kuehlschrank" }).fehlt.some((x) => x.n === "Senf"), "steht woanders");
    assert.equal(vergleich(d, { ort: "quatsch" }).fehlt.length, 0);
});
test("Leere Packungen: Teilmenge bleibt, Unbekanntes auf den Zettel, auch ohne Nachkauf", () => {
    const d = neu(["Joghurt", "6"], ["Mehl", "1 kg"]), a = { packungen: [{ name: "Joghurt", anzahl: 2 }, { name: "Joghurt", anzahl: 1 }, { name: "Mehl", anzahl: 1 }, { name: "Chips", anzahl: 1 }] }, r = muell(d, a); assert.deepEqual(r.l.map((x) => [x.n, x.rest]), [["Joghurt", "3"], ["Mehl", ""], ["Chips", ""]]);
    assert.equal(entsorgt(d, r), 3); assert.equal(d.vorrat.find((v) => v.text === "Joghurt").menge, "3"); assert.deepEqual([da(d), auf(d)], [["Joghurt"], ["Chips", "Mehl"]]);
    const e = neu(["Mehl"]), q = muell(e, { packungen: [{ name: "Mehl", anzahl: 1 }] }); q.zettel = false; entsorgt(e, q); assert.deepEqual([da(e), auf(e)], [[], []]); leer(e, "gibtsnicht");
});
test("Im Gespräch: leer, fast leer, doch da, und alles andere wie bisher", () => {
    const d = neu(["Milch"], ["Butter"], ["Reis", "", 60]); assert.match(sage(d, "leer: die Milch und Eier"), /^Leer, steht auf dem Einkaufszettel: Milch, Eier$/); assert.deepEqual([da(d), auf(d)], [["Butter", "Reis"], ["Eier", "Milch"]]);
    sage(d, "fast leer: Butter"); assert.ok(da(d).includes("Butter") && auf(d).includes("Butter")); sage(d, "da: Reis, Honig"); assert.ok(da(d).includes("Honig")); assert.notEqual(stock(d).find((x) => x.n === "Reis").art, "frage"); sage(d, "einkauf: Brot"); assert.ok(auf(d).includes("Brot")); assert.throws(() => sage(d, "Unsinn"));
    const h = normalize(null); for (const t of [20, 10]) add(h, "belege", { text: "Rewe", am: plus(T, -t), summe: 1, posten: [{ n: "Vollmilch Milch", preis: 1, menge: "2 l" }] }); assert.equal(habits(h).length, 1); sage(h, "leer: Milch"); assert.equal(h.einkauf[0].menge, "2 l");
});
test("Der kurze Check: nur Unsicheres, nicht zweimal, abstellbar", () => {
    const d = neu(["Milch", "", 20], ["Nudeln", "", 1], ["Reis", "", 25], ["Senf", "", 1, plus(T, -2)]), c = settings({}, []).alltag; assert.equal(c.check, 7); assert.deepEqual(unsicher(d).map((x) => x.n).sort(), ["Milch", "Reis", "Senf"]); assert.equal(faellig(d, c), true); assert.equal(faellig(d, { ...c, check: 0 }), false); assert.equal(faellig(d, { ...c, geprueft: plus(T, -6) }), false); assert.equal(faellig(d, { ...c, geprueft: plus(T, -7) }), true);
    sage(d, "da: Milch, Reis, Senf"); assert.equal(unsicher(d).length, 0); assert.equal(faellig(d, c), false); assert.equal(id(d, "Milch").length > 3, true); assert.deepEqual(settings({ alltag: { check: 3, geprueft: "x" } }, []).alltag.check, 7);
});
