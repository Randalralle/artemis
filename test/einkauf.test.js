import test from "node:test";
import assert from "node:assert";
import { merge, normalize } from "../js/data.js";
import { add, buy, edit, key, settings, store, today } from "../js/areas.js";
import { amount, answer, book, compare, costs, due, early, empty, fill, finish, fits, habits, learned, note, offers, others, plan, reopen, shop, sorted, unsorted } from "../js/einkauf.js";
import { cooked, decide, place, planned, takes, undo } from "../js/kochen.js";
import { forecast, still, stock } from "../js/haushalt.js";
const leer = () => normalize(null), P = (n, preis = 1, menge = "", more = {}) => ({ n, preis, menge, ...more }), bon = (d, tag, posten, text = "Rewe") => add(d, "belege", { text, am: today(tag), summe: posten.reduce((s, p) => s + p.preis, 0), posten });
const one = (d, n) => habits(d).find((h) => key(h.n) === key(n)), auf = (d) => d.einkauf.map((e) => e.text);
test("Mengen werden vergleichbar", () => {
    for (const [t, n, u] of [["2 x 500 g", 1, "kg"], ["1,5 l", 1.5, "l"], ["750ml", 0.75, "l"], ["3", 3, "st"], ["3 Stück", 3, "st"], ["", 1, "st"], ["0 g", 1, "st"], ["6 Gläser", 6, "st"]]) { const a = amount(t); assert.ok(Math.abs(a.n - n) < 1e-9 && a.u === u, `${t}: ${JSON.stringify(a)}`); }
    assert.ok(fits("Cherry Tomaten", "Tomate") && fits("Milch 3,5 %", "Milch") && fits("2 l Milch", "Milch")); assert.ok(!fits("Buttermilch", "Milch") && !fits("Milchreis", "Milch") && !fits("500 g", "Milch")); assert.equal(shop("REWE Markt GmbH"), shop("Rewe"));
});
test("Der Rhythmus kennt Vorrat, Menge und Ausreißer", () => {
    const d = leer(); for (const t of [-34, -27, -20, -13, -6]) bon(d, t, [P("Milch", 1.2, "1 l")]); let h = one(d, "Milch"); assert.deepEqual([h.alle, h.rest, h.faellig, h.menge], [7, 1, true, "1 l"]);
    // Der alte Fehler: Was vom Bon in den Vorrat kam, wurde nie wieder vorgeschlagen
    store(d, [{ text: "Milch", am: today(-6) }]); assert.equal(due(d).length, 1); edit(d, "vorrat", d.vorrat[0].id, { am: today() }); assert.equal(due(d).length, 0);
    const e = leer(); for (const t of [-28, -21, -14]) bon(e, t, [P("Kaffee", 5, "500 g")]); bon(e, -7, [P("Kaffee", 10, "2 x 500 g")]); assert.ok(one(e, "Kaffee").rest >= 6); assert.equal(due(e).length, 0);
    const u = leer(); for (const t of [-70, -63, -56, -49, -7]) bon(u, t, [P("Käse")]); assert.equal(one(u, "Käse").alle, 7); assert.deepEqual(habits(leer()), []);
    const v = leer(); bon(v, -7, [P("Milch", 1.29, "1 l")]); bon(v, 0, [P("Milch", 2.58, "2 l")]); assert.deepEqual([one(v, "Milch").preis, one(v, "Milch").vorher], [2.58, 2.58]);
});
test("Der Zettel füllt sich von selbst, aber nie doppelt oder zu früh", () => {
    const d = leer(); for (const t of [-21, -14, -7]) bon(d, t, [P("Milch"), P("Butter")]); for (const t of [-14, -7]) bon(d, t, [P("Reis")]); buy(d, [{ text: "Butter" }]);
    assert.equal(fill(d), 1); assert.deepEqual(auf(d), ["Butter", "Milch"]); assert.equal(d.einkauf[1].von, "artemis"); assert.equal(fill(d), 0); assert.deepEqual(due(d).map((h) => h.n), ["Reis"]); assert.equal(plan(d, 7), 1);
    // Zwei Geräte ergänzen dasselbe: nach dem Abgleich bleibt eins
    const e = leer(); for (const t of [-21, -14, -7]) bon(e, t, [P("Milch")]); const a = normalize(structuredClone(e)), b = normalize(structuredClone(e)); fill(a); fill(b); const m = merge(normalize(a), normalize(b)); assert.equal(m.einkauf.length, 2); fill(m); assert.equal(m.einkauf.length, 1);
    bon(m, 0, [P("Milch")]); fill(m); assert.equal(m.einkauf.length, 0); const alt = leer(); for (const t of [-170, -163, -156]) bon(alt, t, [P("Babybrei")]); assert.equal(fill(alt), 0);
});
test("Zu früh, zu spät, nie wieder: der Rhythmus passt sich an", () => {
    const d = leer(); for (const t of [-28, -18, -8]) bon(d, t, [P("Honig")]); fill(d); early(d, d.einkauf[0].id); assert.equal(d.einkauf.length, 0); assert.equal(fill(d), 0); assert.ok(one(d, "Honig").gelernt === 1 && one(d, "Honig").reicht > 10);
    buy(d, [{ text: "Salz" }]); early(d, d.einkauf[0].id); assert.equal(d.bedarf.length, 1);
    const e = leer(); for (const t of [-22, -12, -2]) bon(e, t, [P("Eier", 2, "10")]); store(e, [{ text: "Eier", am: today(-2) }]); const vor = one(e, "Eier").reicht; empty(e, e.vorrat[0].id); assert.deepEqual([e.vorrat.length, e.einkauf[0].text, e.einkauf[0].menge], [0, "Eier", "10"]); assert.ok(one(e, "Eier").reicht < vor);
    book(e, { text: "Rewe", am: today(), summe: 2, posten: [P("Eier", 2, "10")] }); assert.equal(one(e, "Eier").gelernt, 0);
    note(e, "Eier", { takt: 30 }); assert.equal(one(e, "Eier").alle, 30); note(e, "Eier", { takt: -1 }); assert.ok(one(e, "Eier").nie); assert.equal(e.bedarf.length, 1); assert.equal(normalize(structuredClone(e)).bedarf[0].takt, -1); note(e, "Eier", { takt: 0 }); assert.ok(!one(e, "Eier").nie);
    e.bedarf.length = 0; e.weg = { [d.bedarf[0].id]: new Date(Date.now() + 5000).toISOString() }; note(e, "Honig", { takt: 3 }); assert.equal(merge(normalize(e), normalize(e)).bedarf.length, 1);
});
test("Erst eingekauft, dann der Bon: Zettel und Bezahltes werden verglichen", () => {
    const d = leer(); buy(d, [{ text: "Milch" }, { text: "Brot" }, { text: "Tomaten" }, { text: "Mehl" }]); for (const e of d.einkauf.slice(0, 3)) edit(d, "einkauf", e.id, { ab: true }); assert.equal(finish(leer()), null);
    const t = finish(d); assert.deepEqual(auf(d), ["Mehl"]); assert.equal(t.posten.length, 4); assert.equal(d.vorrat.length, 3); assert.equal(compare(d, t).bon, false);
    const r = book(d, { text: "Kaufland", am: today(), summe: 9, posten: [P("Milch 3,5 %", 1.1, "", { art: "Milch" }), P("Cherry Tomaten", 2), P("Schokolade", 1.5), P("Weizenmehl 405", 0.8, "", { zettel: "Mehl" }), P("Pfand", 0.25)] }), c = compare(d, r.trip);
    assert.equal(r.trip.id, t.id); assert.deepEqual(c.passt, ["Milch", "Tomaten"]); assert.deepEqual(c.fehlt, ["Brot"]); assert.deepEqual(c.doch, ["Mehl"]); assert.deepEqual(c.offen, []); assert.deepEqual([c.dazu.map((p) => p.n), c.dazuSumme, c.laden], [["Schokolade"], 1.5, "Kaufland"]); assert.equal(d.einkauf.length, 0);
    answer(d, t.id, "Brot", false); assert.deepEqual(auf(d), ["Brot"]); assert.ok(!d.vorrat.some((v) => v.text === "Brot")); assert.deepEqual(compare(d, d.einkaeufe[0]).fehlt, []); assert.equal(learned(d).mal, 1);
    assert.deepEqual(d, normalize(structuredClone(d))); assert.deepEqual(merge(normalize(d), leer()).einkaeufe, d.einkaeufe);
});
test("Nur der Bon, zweiter Laden, fremder Tag", () => {
    const d = leer(); buy(d, [{ text: "Milch" }, { text: "Seife" }, { text: "Kerzen" }]); edit(d, "einkauf", d.einkauf[0].id, { ab: true }); edit(d, "einkauf", d.einkauf[1].id, { ab: true });
    const a = book(d, { text: "Aldi", am: today(), summe: 1, posten: [P("Milch")] }); assert.deepEqual(auf(d), ["Kerzen"]); assert.deepEqual(compare(d, a.trip).fehlt, ["Seife"]);
    const b = book(d, { text: "dm", am: today(), summe: 1, posten: [P("Seife")] }); assert.equal(b.trip.id, a.trip.id); assert.deepEqual(compare(d, b.trip).fehlt, []); assert.equal(compare(d, b.trip).laden, "Aldi und dm"); assert.equal(d.einkaeufe.length, 1);
    assert.equal(book(d, { text: "Lidl", am: today(-20), summe: 1, posten: [P("Nudeln")] }).trip, null); assert.deepEqual(auf(d), ["Kerzen"]);
    // Ohne Bon zählt Abgehaktes trotzdem, mit Bon wird nichts doppelt gezählt
    const e = leer(); for (const t of [-14, -7]) { buy(e, [{ text: "Brot" }]); edit(e, "einkauf", e.einkauf[0].id, { ab: true }); finish(e, today(t)); } assert.equal(one(e, "Brot").mal, 2); book(e, { text: "Rewe", am: today(-7), summe: 1, posten: [P("Brot")] }); assert.equal(one(e, "Brot").mal, 2);
});
test("Ein Haushalt über zehn Wochen: die Vorschläge treffen", () => {
    const d = leer(), brauch = { Milch: 4, Brot: 5, Kaffee: 14, Zahnpasta: 28 }, stand = Object.fromEntries(Object.keys(brauch).map((k) => [k, 0])); let vorschlag = 0, recht = 0, vergessen = 0;
    for (let t = -70; t <= 0; t++) { const da = []; for (const k in brauch) if (--stand[k] <= 0) da.push(k); if (t > -35) for (const h of due(d, 0, today(t))) { vorschlag++; if (stand[h.n] <= brauch[h.n] * 0.35) recht++; } if (t > -35) vergessen += da.filter((k) => !due(d, 1, today(t)).some((h) => h.n === k)).length; if (da.length) { bon(d, t, da.map((k) => P(k))); for (const k of da) stand[k] = brauch[k]; } }
    assert.ok(vorschlag > 5 && recht / vorschlag > 0.9, `${recht} von ${vorschlag}`); assert.equal(vergessen, 0);
});
test("Preise: eigener Vergleich je Menge, nichts Erfundenes aus dem Netz", () => {
    const d = leer(); bon(d, -20, [P("Kaffee", 4, "500 g"), P("Milch", 0.99, "1 l")], "Lidl"); bon(d, -3, [P("Kaffee", 13, "1 kg"), P("Milch", 1.29, "1 l")], "REWE Markt"); bon(d, -300, [P("Milch", 0.1, "1 l")], "Netto"); buy(d, [{ text: "Milch", menge: "2 l" }, { text: "Kaffee" }, { text: "Lampe" }]);
    const c = costs(d, d.einkauf); assert.deepEqual([c.bekannt, c.summe], [2, 15.58]); assert.deepEqual(c.tipps.map((x) => [x.n, x.best.laden, x.spart]), [["Kaffee", "Lidl", 5], ["Milch", "Lidl", 0.6]]);
    const O = (o) => ({ artikel: "Kaffee", name: "Kaffee Crema", menge: "500 g", laden: "Aldi", preis: 3.99, bis: "", ...o }), text = "Kaffee Crema 500 g nur 3,99 € bei Aldi, Milch 13.99, Lampe 5 €";
    const l = offers(d, [O(), O({ preis: 2.99 }), O({ artikel: "Tee" }), O({ bis: "2020-01-01" }), O({ laden: "" }), O({ artikel: "Milch", menge: "1 l", preis: 3.99 }), O({ artikel: "Lampe", menge: "", preis: 5 }), null], d.einkauf, text); assert.deepEqual(l.map((x) => [x.artikel, x.spart, x.sicher]), [["Kaffee", 2.51, true], ["Lampe", 0, false], ["Milch", -2.7, true]]);
});
test("Alte Bons ordnen und Schalter", () => {
    const d = leer(); bon(d, -14, [P("H-Milch")]); bon(d, -7, [P("Weidemilch")]); assert.equal(habits(d).length, 0); assert.equal(sorted(d, [{ name: "H-Milch", art: "Milch" }, { name: "Weidemilch", art: "Milch" }, { name: "Quatsch", art: "x" }]), 2); assert.equal(one(d, "Milch").mal, 2); assert.equal(unsorted(d).length, 0); assert.equal(d.belege[0].posten[0].n, "H-Milch");
    assert.equal(settings(null, []).alltag.zettel, true); assert.equal(settings({ alltag: { zettel: false } }, []).alltag.zettel, false);
});
test("Zu früh auf „Eingekauft“ getippt: alles liegt wieder im Wagen", () => {
    const d = leer(); store(d, [{ text: "Mehl", menge: "1 kg", am: today(-9) }]); buy(d, [{ text: "Milch", menge: "1 l" }, { text: "Mehl" }, { text: "Brot" }]); for (const e of d.einkauf.slice(0, 2)) edit(d, "einkauf", e.id, { ab: true }); const t = finish(d); reopen(d, t.id);
    assert.deepEqual(d.einkauf.map((e) => [e.text, e.ab]).sort(), [["Brot", false], ["Mehl", true], ["Milch", true]]); assert.deepEqual(d.vorrat.map((v) => v.text), ["Mehl"]); assert.equal(d.einkaeufe.length, 0);
    const u = finish(d); book(d, { text: "Rewe", am: today(), summe: 1, posten: [P("Milch")] }); reopen(d, u.id); assert.equal(d.einkaeufe.length, 1);
});
test("Was nicht vorgeschlagen wird, steht mit Grund daneben", () => {
    const d = leer(); for (const t of [-21, -14, -7]) bon(d, t, [P("Milch")]); for (const t of [-22, -12, -2]) bon(d, t, [P("Honig")]); bon(d, -5, [P("Kerzen"), P("Pfand")]); for (const t of [-12, -6]) bon(d, t, [P("Chips")]); note(d, "Chips", { takt: -1 }); fill(d);
    const l = Object.fromEntries(others(d).map((x) => [x.n, x.grund])); assert.deepEqual(Object.keys(l).sort(), ["Chips", "Honig", "Kerzen"]); assert.match(l.Honig, /reicht noch etwa 8/); assert.match(l.Kerzen, /erst einmal/); assert.match(l.Chips, /keine Vorschläge/); buy(d, [{ text: "Kerzen" }]); fill(d); assert.equal(others(d).length, 2); assert.ok(auf(d).includes("Kerzen"));
});
test("Kochen: Zutaten gehen vom Vorrat ab und kommen auf Wunsch zurück", () => {
    const d = leer(); store(d, [{ text: "Reis", menge: "1 kg" }, { text: "Eier", menge: "10 Stück" }, { text: "Milch", menge: "1 l" }, { text: "Zwiebeln" }, { text: "Butter", menge: "250 g" }, { text: "Käse", menge: "100 g" }]); buy(d, [{ text: "Paprika" }]); const vor = structuredClone(d.vorrat.map((v) => [v.text, v.menge]).sort());
    const g = { text: "Reispfanne", minuten: 20, portionen: "2", schritte: ["Kochen."], zutaten: [["Reis", "300 g"], ["Eier", "4"], ["Milch", "1000 ml"], ["Zwiebeln", "1"], ["Butter", "1 EL"], ["Käse", "200 g"], ["Paprika", "2"], ["Sojasoße", "50 ml"]].map(([n, menge]) => ({ n, menge })) };
    const l = takes(d, g.zutaten); assert.deepEqual(l.map((x) => [x.n, x.rest, x.leer, x.knapp]), [["Reis", "700 g", false, false], ["Eier", "6 Stück", false, false], ["Milch", "", true, false], ["Zwiebeln", "", true, false], ["Butter", "250 g", false, false], ["Käse", "", true, true]]); assert.deepEqual([place(d, g.zutaten[6]), place(d, g.zutaten[7])], ["zettel", "fehlt"]);
    const m = decide(d, g, l); assert.deepEqual(d.vorrat.map((v) => `${v.text} ${v.menge}`).sort(), ["Butter 250 g", "Eier 6 Stück", "Reis 700 g"]); assert.deepEqual(auf(d), ["Paprika", "Sojasoße", "Käse"]); assert.equal(planned(d).length, 1); assert.deepEqual(d, normalize(structuredClone(d)));
    // Erst nach dem Einkauf Gekochtes geht beim Kochen ab, schon Abgezogenes nicht noch einmal
    store(d, [{ text: "Paprika", menge: "3" }]); const n = takes(d, d.menues[0].zutaten); assert.deepEqual(n.map((x) => [x.n, x.rest]), [["Paprika", "1"]]); const e = normalize(structuredClone(d)); cooked(e, m.id, n); assert.equal(e.vorrat.find((v) => v.text === "Paprika").menge, "1"); assert.equal(planned(e).length, 0); assert.equal(takes(e, e.menues[0].zutaten).length, 0);
    // Das andere Gerät war früher dran, nicht in derselben Millisekunde
    for (const t = Date.now(); Date.now() < t + 4;); undo(d, m.id); assert.deepEqual(d.vorrat.map((v) => [v.text, v.menge]).filter((v) => v[0] !== "Paprika").sort(), vor); assert.equal(d.menues.length, 0); assert.equal(merge(normalize(d), e).menues.length, 0);
    const f = leer(); decide(f, g, takes(f, g.zutaten), false); assert.deepEqual([f.vorrat.length, f.einkauf.length, f.menues.length], [0, 0, 1]);
    const z = leer(); store(z, [{ text: "Reis", menge: "1 kg" }]); assert.equal(takes(z, [{ n: "Reis", menge: "300 g" }, { n: "Reis", menge: "200 g" }])[0].rest, "500 g");
});
test("Überblick: was da ist, was zu Ende geht und wann eingekauft werden muss", () => {
    const d = leer(); for (const t of [-21, -14, -7]) bon(d, t, [P("Milch")]); for (const t of [-22, -12, -2]) bon(d, t, [P("Honig")]); for (const t of [-13, -8, -3]) bon(d, t, [P("Brot")]); store(d, [{ text: "Reis", menge: "1 kg", am: today() }, { text: "Salat", am: today(-20) }]);
    const s = Object.fromEntries(stock(d).map((x) => [x.n, x])); assert.ok(["frage", "leer"].includes(s.Milch.art)); assert.equal(s.Honig.art, "da"); assert.equal(s.Brot.art, "bald"); assert.equal(s.Reis.art, "da"); assert.equal(s.Reis.sicher, false); assert.equal(s.Salat.art, "frage");
    const f = forecast(d); assert.deepEqual(f.tage.map(([t, l]) => [t, l.map((x) => x.n)]), [[today(), ["Milch"]], [today(2), ["Brot"]], [today(8), ["Honig"]]]); assert.deepEqual(f.woche.l.map((x) => x.text ?? x.n).length, 2);
    // Geschätztes steht nie in der Prognose, „nicht vorschlagen“ auch nicht
    note(d, "Honig", { takt: -1 }); assert.equal(forecast(d).tage.length, 2);
    still(d, s.Salat.id); assert.notEqual(stock(d).find((x) => x.n === "Salat").art, "frage"); const m = stock(d).find((x) => x.n === "Milch"); if (m.id) { still(d, m.id); assert.notEqual(stock(d).find((x) => x.n === "Milch").art, "frage"); assert.equal(d.bedarf.find((x) => x.text === "Milch").frueh, 1); }
    assert.deepEqual([stock(leer()).length, forecast(leer()).tage.length], [0, 0]); assert.deepEqual(normalize(structuredClone(d)), d);
});
