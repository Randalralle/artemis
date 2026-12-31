import test from "node:test";
import assert from "node:assert";
import { normalize } from "../js/data.js";
import { add, setProfile, settings, today } from "../js/areas.js";
import { nachschlagen, worte, zeitraum } from "../js/nachschlagen.js";
import { proben } from "../js/hoerprobe.js";
const P = (n, preis, menge = "") => ({ n, preis, menge });
const bau = () => { const d = normalize(null); for (const [text, am, posten] of [["Kaufland", "2026-10-30", [P("Butter", 1.99), P("Milch", 1.09)]], ["Kaufland Markt", "2026-11-05", [P("Deutsche Markenbutter Butter", 2.29), P("Brot", 3), P("Pfand", 0.25)]], ["Lidl", "2026-11-20", [P("Butter", 3.98, "2 Stück")]]]) add(d, "belege", { text, am, posten, summe: posten.reduce((s, p) => s + p.preis, 0) }); return d; }, C = (o = {}) => settings(o, []);
test("Zeiträume und Suchwörter", () => {
    assert.deepEqual(zeitraum("2026-11"), { von: "2026-11-01", bis: "2026-11-30" }); assert.deepEqual(zeitraum("2026-11-01 bis 2026-11-15"), { von: "2026-11-01", bis: "2026-11-15" }); assert.deepEqual(zeitraum("2026"), { von: "2026-01-01", bis: "2026-12-31" }); assert.equal(zeitraum("seit 2026-02").bis, "9999-12-31"); assert.equal(zeitraum("gestern"), null); assert.equal(zeitraum("2026-12-01 bis 2026-11-01").von, "2026-11-01"); assert.deepEqual(worte("Ausgaben bei Kaufland für Brot"), ["Kaufland", "Brot"]);
});
test("Kassenzettel: Summen rechnet das Gerät", () => {
    const d = bau(), c = C(), n = (a, b) => nachschlagen(d, c, a, b).replace(/\u00a0/g, " "); assert.match(n("bons: Kaufland", "2026-11"), /Bei Kaufland vom 1\.11\.2026 bis 30\.11\.2026: ein Einkauf, zusammen 5,54 €/); assert.match(n("bons", ""), /3 Einkäufe, zusammen 12,60 €/); assert.match(n("ausgaben: Lidl"), /zusammen 3,98 €/);
    const b = n("bons: Butter"); assert.match(b, /3 Mal gekauft, zusammen 8,26 €/); assert.match(b, /1,99 € je Stück/); assert.ok(b.indexOf("20.11.2026 Lidl") < b.lastIndexOf("30.10.2026")); assert.match(n("bons: Butter Kaufland"), /2 Mal gekauft, zusammen 4,28 €/); assert.match(n("bons: Kaviar"), /auf keinem Kassenzettel/); assert.match(n("bons", "2025"), /Kein Kassenzettel/); assert.match(nachschlagen(normalize(null), c, "bons"), /noch keine/);
});
test("Gesperrtes bleibt gesperrt, auch bei der Suche überall", () => {
    const d = bau(); add(d, "tagebuch", { text: "Geheimer Kummer", wert: 2 }); add(d, "werte", { text: "Gewicht", wert: 80, einheit: "kg" }); add(d, "werte", { text: "Gewicht", wert: 82, einheit: "kg" });
    for (const x of ["tagebuch: Kummer", "alles: Kummer", "werte: Gewicht", "alles: Gewicht"]) assert.ok(!/Geheimer|80|82/.test(nachschlagen(d, C(), x)), x); assert.match(nachschlagen(d, C(), "tagebuch"), /Gesperrt/); assert.match(nachschlagen(d, C(), "alles: Kummer"), /nicht freigegeben: .*Seele/);
    const auf = C({ seele: { wissen: true }, gesund: { wissen: true } }); assert.match(nachschlagen(d, auf, "tagebuch: Kummer"), /Geheimer Kummer/); assert.match(nachschlagen(d, auf, "gewicht"), /Durchschnitt 81 kg, niedrigster 80 kg, höchster 82 kg/); assert.match(nachschlagen(d, C({ alltag: { wissen: false } }), "bons: Kaufland"), /Gesperrt/); add(d, "sitzung", { text: "Vertrauliches Gespräch" }); assert.ok(!/Vertraulich/.test(nachschlagen(d, auf, "alles: Vertrauliches")));
});
test("Rezepte, Bewerbungen und die Suche überall", () => {
    const d = bau(); setProfile(d, "job", { name: "Mira Muster", kontakt: "Musterweg 1, 01234 Ort" }); add(d, "menues", { text: "Lasagne", zutaten: [{ n: "Butter", menge: "50 g" }], schritte: ["Schichten."], am: today() }); add(d, "stellen", { text: "Lagerist", firma: "Nordlager", brief: "Guten Tag, Mira Muster, Musterweg 1" });
    assert.match(nachschlagen(d, C(), "gerichte: Lasagne"), /50 g Butter.*Schichten/s); const s = nachschlagen(d, C(), "bewerbungen: Nordlager"); assert.match(s, /Guten Tag/); assert.ok(!/Muster/.test(s)); const a = nachschlagen(d, C(), "alles: Butter"); assert.match(a, /BONS/); assert.match(nachschlagen(d, C(), "alles: Lasagne"), /GERICHTE/); assert.match(nachschlagen(d, C(), "alles"), /Nenne einen Bereich/); assert.match(nachschlagen(d, C(), "Lasagne"), /GERICHTE/);
    for (const x of ["", ":", "vorrat", "einkauf", "aufgaben", "ausfluege", "erinnerungen", "gespraech", "gedanken", "musik", "treffer", "plaene"]) assert.ok(nachschlagen(d, C(), x).length > 10, x);
});
test("Hörproben: bekannte Bands ohne Suche, sonst nie auf dem Weg, den das iPhone umleitet", async () => {
    const weg = [], L = (t, a = "Rammstein") => ({ trackName: t, artistName: a, previewUrl: "https://audio-ssl.itunes.apple.com/x.m4a" }), hol = (geht) => async (u) => { weg.push(u); if (!geht(u)) throw new TypeError("Load failed"); return { ok: true, json: async () => ({ results: [{ artistName: "Rammstein" }, L("Sonne"), L("Du hast"), L("Sonne (Live)")] }) }; };
    assert.equal((await proben({ term: "Rammstein", attribute: "artistTerm", limit: 40 }, hol((u) => u.includes("lookup")))).results.length, 3); assert.equal((await proben({ term: "Rammstein Du hast" }, hol(() => false))).results[0].trackName, "Du hast"); assert.equal((await proben({ term: "Sonne von Rammstein" }, hol(() => false))).results[0].trackName, "Sonne"); assert.equal(weg.length, 1, "gemerkt");
    await proben({ term: "Unbekannte Kapelle" }, hol((u) => u.includes("/de/search"))); await assert.rejects(proben({ term: "Noch eine" }, hol(() => false))); assert.ok(weg.length > 3 && weg.every((u) => !u.includes("media=music")));
});
