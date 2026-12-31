import test from "node:test";
import assert from "node:assert";
import { writeFileSync } from "node:fs";
import { merge, normalize } from "../js/data.js";
import { AREAS } from "../js/data.js";
import { FIELDS, NAMES, add, buy, crisis, drop, edit, group, key, lines, months, open, portals, setProfile, settings, split, store, system, tell, today } from "../js/areas.js";
import { due, habits } from "../js/einkauf.js";
import { pdf, width, wrap } from "../js/pdf.js";
const leer = () => normalize(null);
test("Listen: aufteilen, nichts doppelt, wieder öffnen", () => {
    assert.deepEqual(split("2 l Milch, Brot und 500 g Mehl"), [{ text: "Milch", menge: "2 l" }, { text: "Brot", menge: "" }, { text: "Mehl", menge: "500 g" }]); assert.equal(split("1,5 l Saft")[0].menge, "1,5 l"); assert.equal(key("Tomaten"), key("tomate"));
    const d = leer(); assert.equal(buy(d, split("Milch, Tomaten")).length, 2); assert.equal(buy(d, split("milch, Tomate")).length, 0); edit(d, "einkauf", d.einkauf[0].id, { ab: true }); assert.deepEqual(buy(d, split("Milch")), ["Milch"]); assert.equal(d.einkauf[0].ab, false);
    store(d, [{ text: "Eier", menge: "6" }, { text: "Ei", menge: "" }]); assert.equal(d.vorrat[0].menge, "6"); assert.equal(group("Milch"), "Kühlregal"); assert.equal(group("Milchreis"), "Vorrat und Sonstiges");
});
test("Kaufgewohnheiten und Ausgaben aus Kassenzetteln", () => {
    const d = leer(); for (const n of [-21, -14, -7]) add(d, "belege", { text: "Rewe", am: today(n), summe: 10.1, posten: [{ n: "Milch", preis: 1.09 + n / 100, menge: "" }, ...(n === -7 ? [{ n: "Lampe", preis: 9, menge: "" }] : [])] });
    const [h, ...rest] = habits(d); assert.equal(rest.length, 0); assert.deepEqual([h.n, h.mal, h.alle, h.seit, h.faellig], ["Milch", 3, 7, 7, true]); assert.equal(due(d).length, 1); store(d, [{ text: "Milch" }]); assert.equal(due(d).length, 0);
    assert.equal(months([{ am: "2026-11-02", summe: 0.1 }, { am: "2026-11-03", summe: 0.2 }, { am: "", summe: 5 }])[0][1], 0.3);
});
test("Zusammenführen: neuester Stand gewinnt, Gelöschtes bleibt weg, Profile bleiben einzeln", () => {
    const a = leer(), t = add(a, "todos", { text: "Zahnarzt", am: today(-1), fertig: false }); setProfile(a, "job", { name: "A" }); let b = normalize(structuredClone(a)); edit(b, "todos", t.id, { fertig: true }); b.profile[0] = { ...b.profile[0], at: new Date(Date.now() + 5).toISOString(), felder: { name: "B" } };
    const m = merge(normalize(a), normalize(b)); assert.deepEqual(m, merge(normalize(b), normalize(a))); assert.equal(m.todos[0].fertig, true); assert.equal(m.profile.length, 1); assert.equal(m.profile[0].felder.name, "B"); assert.equal(open(m).length, 0);
    drop(m, "todos", t.id); assert.equal(merge(m, normalize(a)).todos.length, 0); assert.deepEqual(normalize(m), normalize(normalize(m)));
});
test("Fremde Daten richten nichts an", () => {
    const n = normalize({ todos: [{ id: "a", text: "x", am: "2026-99-99" }], belege: [{ id: "b", text: "L", summe: "abc", posten: [null, { n: "" }, { n: "Ei", preis: 1e9 }] }], ausfluege: [{ id: "c", text: "x", url: "javascript:alert(1)" }], profile: [{ id: "job", text: "job", felder: { name: 3, "<b>": "x", ort: "L" } }], stellen: [{ id: "d", text: "S", stand: "quatsch" }] });
    assert.equal(n.todos[0].am, ""); assert.equal(n.belege[0].summe, 0); assert.equal(n.belege[0].posten[0].preis, 9999); assert.equal(n.ausfluege[0].url, ""); assert.deepEqual(n.profile[0].felder, { ort: "L" }); assert.equal(n.stellen[0].stand, "gemerkt"); assert.deepEqual(Object.keys(NAMES), AREAS); for (const k of AREAS) for (const f of FIELDS[k]) assert.match(f[0], /^[a-z]+$/);
});
test("Privates bleibt privat", () => {
    const d = leer(), cfg = settings(null, ["gemini"]); setProfile(d, "seele", { thema: "Trauer" }); setProfile(d, "job", { name: "Erika Beispiel", kontakt: "0123", ziel: "Lager" }); add(d, "tagebuch", { text: "Geheim", wert: 2 }); add(d, "werte", { text: "Gewicht", wert: 80, einheit: "kg", am: today() });
    const t = lines(d, cfg).join("\n"); assert.ok(t.includes("Lager")); for (const w of ["Trauer", "Erika", "0123", "Geheim", "Gewicht"]) assert.ok(!t.includes(w), w); assert.ok(lines(d, settings({ gesund: { wissen: true } }, [])).join().includes("80 kg")); assert.equal(settings({ job: { ki: "claude" } }, ["gemini"]).job.ki, "");
    setProfile(d, "alltag", { meidet: "Nüsse" }); assert.ok(system(d, "gesund", "A", cfg).includes("Nüsse")); assert.deepEqual(lines(leer(), cfg), []);
});
test("Krise wird auch ohne KI erkannt", () => { for (const t of ["Ich will nicht mehr leben", "ich denke an Suizid"]) assert.ok(crisis(t)); assert.ok(!crisis("Heute war ein schöner Tag im Leben")); });
test("Suchlinks sind sicher zusammengesetzt", () => { for (const [, u] of portals("Lager & Büro", "Köln", 30)) assert.ok(new URL(u).protocol === "https:" && !u.includes("Lager & ")); assert.ok(portals("a", "b", 30)[0][1].includes("umkreis=50")); });
test("PDF: Umlaute, Umbruch, mehrere Seiten", () => {
    for (const l of wrap("Sehr geehrte Damen und Herren, ".repeat(9), 11, 455)) assert.ok(width(l, 11) <= 455); assert.ok(wrap("x".repeat(400), 11, 455).length > 1);
    const b = pdf("Bewerbung", "# Müller & Söhne\n\n" + "Grüße (ß) „Zitat“ – 5 € \\ ok\n".repeat(90)), t = new TextDecoder().decode(b); assert.equal(b.length, t.length); assert.match(t, /\/Count 3/); assert.equal(t.slice(Number(/startxref\n(\d+)/.exec(t)[1])).slice(0, 4), "xref"); if (process.env.PDF) writeFileSync(process.env.PDF, b);
});
test("Eintragen aus dem Gespräch", () => {
    const d = leer(); assert.match(tell(d, "einkauf: Milch, 2 Brot"), /Milch, Brot/); assert.match(tell(d, "Einkauf: Milch"), /schon/); assert.match(tell(d, "aufgabe: Zahnarzt anrufen | 2031-01-31"), /Zahnarzt/); assert.equal(d.todos[0].am, "2031-01-31");
    assert.match(tell(d, "erledigt: zahnarzt"), /Erledigt/); assert.match(tell(d, "erledigt: Milch"), /Abgehakt/); assert.match(tell(d, "wert: Gewicht 81,5"), /81,5 kg/); for (const t of ["wert: Alter 3", "quatsch", "erledigt: nichts da"]) assert.throws(() => tell(d, t));
});
test("Neue Einträge sind sofort vollständig", () => { const d = leer(); for (const [l, o] of [["stellen", {}], ["werte", { wert: 1 }], ["ausfluege", {}], ["belege", {}], ["tagebuch", { wert: 9 }], ["plaene", {}]]) add(d, l, { text: "x", ...o }); edit(d, "stellen", d.stellen[0].id, { stand: "beworben" }); assert.deepEqual(d, normalize(structuredClone(d))); assert.equal(d.stellen[0].brief, ""); });
