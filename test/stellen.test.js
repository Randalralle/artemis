import test from "node:test";
import assert from "node:assert";
import { arbeitnow, mark, newKey, order, packed, parsed, seal, search, sift, terms, unseal } from "../js/stellen.js";
import { normalize } from "../js/data.js";
import { add } from "../js/areas.js";
import { file, isDue, judge, rated, unrated } from "../js/agenten.js";
import { pack, unpack } from "../js/safe.js";
const now = new Date().toISOString().slice(0, 10), A = { id: "a", was: "Lagerist, Koch", wo: "Leipzig", km: 30, zeit: "egal", leih: false, nicht: "" }, job = (t, o) => ({ von: "Adzuna", t, wer: "B", ort: "Leipzig", preis: "", info: "", am: now, u: "https://a.de/" + encodeURIComponent(t), ...o });
test("Auftrag: verschlüsselt, ohne Persönliches, erkennt Änderungen", async () => {
    const key = newKey(), o = order({ key }, [{ ...A, extra: "Schwerbehinderung", text: "Mein" }]); assert.ok(!/Schwerbeh|Mein/.test(JSON.stringify(o))); assert.deepEqual(parsed(packed(o)), o); assert.notEqual(o.stand, order({ key }, [{ ...A, km: 10 }]).stand); assert.equal(o.stand, order({ key: newKey() }, [A]).stand); assert.deepEqual(terms(A), ["Lagerist", "Koch"]);
    const s = await seal({ x: "Köln" }, key); assert.ok(!JSON.stringify(s).includes("Köln")); assert.deepEqual(await unseal(s, key), { x: "Köln" }); await assert.rejects(unseal(s, newKey()));
    assert.deepEqual(unpack(JSON.parse(JSON.stringify(pack({ fern: { key, ada: { id: "abcd1234", key: "k".repeat(32) }, at: "x" } }, normalize(null)))), {}).teil.fern, { key, kopiert: "", ada: { id: "abcd1234", key: "k".repeat(32) } });
});
test("Portale: Arbeitsagentur und Adzuna, ein Ausfall stört nicht", async () => {
    const seen = [], get = async (u, h) => { seen.push([new URL(u), h]); if (u.includes("adzuna")) throw new Error("Status 401"); return { maxErgebnisse: 2, ergebnisliste: [{ stellenangebotsart: "ARBEIT", stellenangebotsTitel: "Lagerist (m/w/d)", firma: "B GmbH", referenznummer: "1-2-S", datumErsteVeroeffentlichung: now, verguetungsangabe: "STUNDENLOHN", gehaltsspanneVon: 16.5, gehaltsspanneBis: 18, arbeitszeitVollzeit: true, entfernung: 7, stellenlokationen: [{ adresse: { plz: "04349", ort: "Leipzig" } }] }, { stellenangebotsart: "AUSBILDUNG", stellenangebotsTitel: "Azubi", firma: "B", referenznummer: "3" }] }; };
    const r = await search({ ada: { id: "i", key: "k" }, l: [A] }, get, [{ title: "Lagerist", company_name: "B GmbH", location: "Leipzig", url: "https://www.arbeitnow.com/1", created_at: Date.now() / 1000 }]), [t, ...rest] = r.l[0].treffer; assert.equal(rest.length, 0); assert.equal(t.von, "Arbeitsagentur, Arbeitnow"); assert.equal(t.preis, "16,50 bis 18 Euro je Stunde"); assert.equal(t.ort, "04349 Leipzig"); assert.match(t.u, /jobdetail\/1-2-S$/);
    assert.equal(seen[0][0].searchParams.get("zeitarbeit"), "false"); assert.equal(seen[0][1]["X-API-Key"], "jobboerse-jobsuche"); assert.equal(r.portale.Adzuna.fehler, "Status 401"); assert.equal(r.portale.Arbeitsagentur.ok, 2);
});
test("Aussieben: Ausschluss, Zeitarbeit, Minijob, Altes, böse Adressen", () => {
    const l = [job("Lagerist"), job("Lagerist Nachtschicht"), job("Fahrer", { wer: "Randstad Deutschland" }), job("Packer", { wer: "Avento Personal - NL Leipzig" }), job("Alt", { am: "2020-01-01" }), job("Böse", { u: "javascript:1" }), job("Personalreferent", { wer: "Stadt Leipzig" })]; assert.deepEqual(sift({ ...A, nicht: "Nacht" }, [l]).map((x) => x.t), ["Lagerist", "Personalreferent"]); assert.equal(sift({ ...A, leih: true }, [l]).length, 5);
    assert.deepEqual(sift({ ...A, zeit: "mini" }, [[job("Kasse Minijob"), job("Kasse"), job("Hilfe", { mini: true })]]).map((x) => x.t), ["Kasse Minijob", "Hilfe"]);
    const n = arbeitnow({ wo: "80331 München" }, "Projektmanagerin", [{ title: "Projektmanager:in", location: "Munich, Bavaria", url: "https://x.de/1234", created_at: 1 }, { title: "Projektmanager", location: "Berlin" }, { title: "Koch", location: "München" }]); assert.equal(n.length, 1); assert.equal(mark({ t: "A (w/m/d)", wer: "B" }), mark({ t: "A", wer: "B" }));
});
test("Ergebnis übernehmen und bewerten", () => {
    const d = normalize(null), a = add(d, "agenten", { text: "J", art: "job", was: "Lagerist", takt: "github", an: true }), l = sift({ ...A, leih: true }, [[job("Eins", { km: 3 }), job("Zwei"), job("Drei")]]); assert.ok(!isDue(a)); assert.equal(file(d, a.id, { l, satz: "x" }, "2026-12-28T04:00:00.000Z"), 3); assert.equal(d.agenten[0].zuletzt, "2026-12-28T04:00:00.000Z"); const u = unrated(d.agenten[0]); assert.equal(u.length, 3); assert.equal(u[0].km, 3); assert.match(judge(a, u), /\[3\] Drei/);
    rated(d, a.id, u, { urteile: [{ nr: 2, note: 90, satz: "Passt gut." }, { nr: 1, note: 20, satz: "Zu weit." }, { nr: 9, note: 1 }, null] }); assert.deepEqual(d.agenten[0].treffer.map((t) => [t.t, t.note]), [["Zwei", 90], ["Drei", 50], ["Eins", 20]]); assert.equal(unrated(d.agenten[0]).length, 0); assert.deepEqual(normalize(d), normalize(normalize(d)));
});
