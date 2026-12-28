import test from "node:test";
import assert from "node:assert/strict";
import { LANDS, SITE, checked, hits, matches, read, why } from "../js/rueckruf.js";
import { normalize as norm } from "../js/data.js";
const now = Date.parse("2026-12-28T12:00:00Z"), item = (t, x = {}) => `<item><title>${t}</title><link>${x.u || SITE + t.replace(/\W/g, "_")}.html</link><pubDate>${x.am || "Mon, 28 Dec 2026 00:00:00 +0100"}</pubDate><description><![CDATA[<img src="https://x.de/a.jpg" /><br/><b>Bildquelle</b> © Firma<br/><b>Chargennummer / Los-Kennzeichnung:</b> L1<br/><b>Grund der Meldung:</b>   Fremdkörper<br/><b>Haltbarkeit:</b> MHD: ${x.bis || "31.03.2028"}<br/><b>Hersteller / Inverkehrbringer:</b> X &amp; Y GmbH<br/><b>Produktbezeichnung/ -beschreibung:</b> ${x.was || t}<br/><b>Betroffene Bundesländer nach derzeitigem Stand:</b>   ${x.land || "Sachsen-Anhalt, Hessen"}<br/>]]></description></item>`;
let nr = 0; const normalize = (d) => norm(Object.fromEntries(Object.entries(d).map(([k, l]) => [k, Array.isArray(l) ? l.map((x) => ({ id: `t${++nr}`, at: "2026-12-01T00:00:00.000Z", ...x })) : l])));
const rec = (t, was = "") => ({ t, was });
test("Feed lesen: Felder, Bundesländer, Altes und Fremdes fällt weg", () => {
    const l = read(`<rss>${item("Backfisch St&#228;bchen")}${item("Alt", { am: "Thu, 21 Jun 2018 11:54:00 +0200" })}${item("Fremd", { u: "https://boese.example/x" })}</rss>`, now); assert.equal(l.length, 1);
    assert.deepEqual({ ...l[0], id: 0, u: 0 }, { id: 0, u: 0, t: "Backfisch Stäbchen", am: "2026-12-28", was: "Backfisch St&#228;bchen", grund: "Fremdkörper", charge: "L1", bis: "MHD: 31.03.2028", wer: "X & Y GmbH", land: ["Hessen", "Sachsen-Anhalt"] }); assert.ok(!l[0].land.includes("Sachsen"));
    assert.deepEqual(checked({ at: "2026-12-28T10:00:00Z", l }).l, l); assert.deepEqual(checked({ at: "x", l: [null, 3, { t: "a" }, { ...l[0], u: "javascript:1" }] }), { at: "", l: [] }); assert.deepEqual(checked(null), { at: "", l: [] }); assert.equal(LANDS.length, 16);
});
test("Namen vergleichen", () => {
    for (const [a, b] of [["Backfischstäbchen", "ja! Backfisch Stäbchen 405 Gramm"], ["Himbeeren TK", "GUT&GÜNSTIG Himbeeren tiefgefroren, 500 Gramm"], ["Kartoffeln", "Parmentine Speisekartoffeln rot,1,5 Kilogramm"], ["Bio Pinienkerne", "dmBio Pinienkerne, 60 Gramm"], ["Milch", "Frische Vollmilch 3,5 %"]]) assert.ok(matches(a, rec(b)), `${a} ${b}`);
    for (const [a, b] of [["Sahne", "Konfekt mit Erdbeer-Sahne-Geschmack"], ["Wein", "Braten vom Schwein"], ["Wein", "Hausschwein"], ["Reis", "Preis"], ["Marmelade", "Marmeladentopf Kupfer"], ["Butter", "Kägi Butterbiscuits"], ["Eis", "Rote Vita Reis"], ["Rapunzel Pinienkerne", "dennree Pinienkerne"], ["500 g", "Mehl, 500 g"], ["", "Mehl"]]) assert.ok(!matches(a, rec(b)), `${a} ${b}`);
});
test("Betroffen: Vorrat, Kassenzettel, Bundesland, Erledigtes und längst Abgelaufenes", () => {
    const l = read(`<rss>${item("Himbeeren")}${item("Leberwurst fein", { bis: "01.09.2026", am: "Tue, 01 Sep 2026 00:00:00 +0200" })}</rss>`, now), d = normalize({ vorrat: [{ text: "Himbeeren" }, { text: "Leberwurst" }], belege: [] }), n = (o) => hits(l, d, o, now).length;
    assert.equal(n(), 1); assert.equal(n({ land: "Sachsen" }), 0); assert.equal(n({ land: "Hessen" }), 1); assert.equal(n({ weg: [l[0].id] }), 0);
    const bon = (am) => hits(l, normalize({ belege: [{ text: "Rewe", am, summe: 3, posten: [{ n: "Himbeeren", preis: 3 }] }] }), {}, now); assert.equal(bon("2026-12-20").length, 1); assert.equal(bon("2026-06-01").length, 0); assert.match(why(bon("2026-12-20")[0], (x) => x), /Kassenzettel von Rewe \(2026-12-20\) steht „Himbeeren“/);
});
test("Firmen-Check wird sauber gespeichert", () => {
    const s = normalize({ stellen: [{ text: "Lagerist", check: { am: "2026-12-28", gefunden: true, ueber: "Logistik", gut: ["a", 3, ""], quellen: [{ t: "k", u: "https://x.de" }, { u: "javascript:1" }, null] } }, { text: "Ohne", check: "x" }] }).stellen; assert.deepEqual(s[0].check, { am: "2026-12-28", gefunden: true, ueber: "Logistik", gut: ["a"], kritisch: [], vorsicht: "", bezug: [], fragen: [], quellen: [{ t: "k", u: "https://x.de" }] }); assert.ok(!("check" in s[1])); assert.deepEqual(normalize({ stellen: s }).stellen, normalize({ stellen: normalize({ stellen: s }).stellen }).stellen);
});
