import test from "node:test";
import assert from "node:assert/strict";
import { merge, normalize, same } from "../js/data.js";
import { add, buy, drop, edit, store } from "../js/areas.js";
import { note } from "../js/einkauf.js";
import { LISTS, absorb, before, exchange, invite, outbox, pickUrl, readInvite, readPick, restore, welcome } from "../js/gemeinsam.js";
const leer = () => normalize(null), namen = (d) => d.einkauf.map((e) => `${e.text}${e.ab ? "*" : ""}`).sort(), json = (x) => JSON.parse(JSON.stringify(x));
// Zwei Handys, eine Datei
function datei() { let f = null; return { get f() { return f; }, set f(x) { f = x; }, sync(d) { const n = absorb(d, f), o = outbox(n, f); f = json(o); return n; } }; }
test("Zwei Handys führen denselben Haushalt, Privates bleibt draußen", () => {
    let a = leer(), b = leer(); const f = datei(); buy(a, [{ text: "Milch" }, { text: "Brot" }]); add(a, "tagebuch", { text: "Geheim" }); add(a, "todos", { text: "Geschenk kaufen" }); store(a, [{ text: "Reis", menge: "1 kg" }]); note(a, "Milch", { frueh: 1 }); const priv = add(a, "todos", { text: "Alt" }); drop(a, "todos", priv.id);
    a = f.sync(a); assert.deepEqual(Object.keys(f.f).sort(), ["art", "version", "weg", ...LISTS].sort()); assert.ok(!/Geheim|Geschenk/.test(JSON.stringify(f.f))); assert.deepEqual(f.f.weg, {});
    b = f.sync(b); assert.deepEqual(namen(b), ["Brot", "Milch"]); assert.equal(b.vorrat[0].menge, "1 kg"); assert.equal(b.tagebuch.length, 0); assert.equal(b.bedarf.length, 1);
    edit(b, "einkauf", b.einkauf.find((e) => e.text === "Milch").id, { ab: true }); drop(b, "einkauf", b.einkauf.find((e) => e.text === "Brot").id); buy(b, [{ text: "Tee" }]); b = f.sync(b); a = f.sync(a); assert.deepEqual(namen(a), ["Milch*", "Tee"]); assert.equal(Object.keys(f.f.weg).length, 1); assert.equal(a.tagebuch.length, 1);
    b = f.sync(b); assert.ok(LISTS.every((k) => same(a[k], b[k]))); const vor = json(f.f); a = f.sync(a); assert.deepEqual(f.f, vor);
});
test("Gleichzeitig geschrieben: nichts geht verloren, nichts steht doppelt", () => {
    let a = leer(), b = leer(); const f = datei(); buy(a, [{ text: "Milch" }]); buy(b, [{ text: "Milch" }, { text: "Eier" }]); edit(b, "einkauf", b.einkauf[0].id, { ab: true }); store(a, [{ text: "Mehl", am: "2026-01-01" }]); store(b, [{ text: "Mehl", am: "2026-02-01" }]);
    a = f.sync(a); b = f.sync(b); a = f.sync(a); b = f.sync(b); assert.deepEqual(namen(a), ["Eier", "Milch*"]); assert.deepEqual(namen(b), namen(a)); assert.deepEqual(a.vorrat.map((v) => v.am), ["2026-02-01"]);
    // b überschreibt mit altem Stand, was a gerade schrieb: a stellt es beim nächsten Mal wieder her
    const alt = json(f.f); drop(a, "einkauf", a.einkauf.find((e) => e.text === "Eier").id); buy(a, [{ text: "Salz" }]); a = f.sync(a); f.f = alt; a = f.sync(a); b = f.sync(b); assert.deepEqual(namen(b), ["Milch*", "Salz"]);
});
test("Eine fremde Datei kann Privates weder löschen noch einschleusen", () => {
    const d = leer(), t = add(d, "tagebuch", { text: "Meins" }), m = add(d, "todos", { text: "Auch" }); d.gespraech.push({ id: "g1", at: new Date().toISOString(), who: "du", text: "Hallo" }); const spaet = "2099-01-01T00:00:00.000Z";
    const n = absorb(d, { art: "haushalt", weg: { [t.id]: spaet, [m.id]: spaet, g1: spaet }, tagebuch: [{ id: "x", at: spaet, text: "Fremd" }], seele: { name: "Böse", at: spaet }, geleert: spaet, einkauf: [{ id: "e", at: spaet, text: "Tee" }, "Quatsch", null] });
    assert.deepEqual([n.tagebuch.length, n.todos.length, n.gespraech.length, n.einkauf.length], [1, 1, 1, 1]); assert.equal(n.seele.name, d.seele.name); assert.ok(same(absorb(d, null), d)); assert.ok(same(absorb(d, { einkauf: [{ id: "e", at: spaet, text: "Tee" }] }), d)); assert.ok(same(merge(n, d), n));
});
test("Einladung und Googles Dateiauswahl", () => {
    const c = "123-abc.apps.googleusercontent.com", i = "1AbCdEfGhIjK_-x", u = invite("https://a.b/artemis/", i, c); assert.deepEqual(readInvite(`Komm dazu:\n${u}\nBis gleich`), { id: i, client: c }); assert.equal(readInvite("https://a.b/#haushalt=kurz.x"), null); assert.equal(readInvite(""), null);
    const q = new URL(pickUrl(c, "https://a.b/", "st", i, "ich@x.de", "token")).searchParams; assert.deepEqual([q.get("scope"), q.get("trigger_onepick"), q.get("file_ids"), q.get("prompt"), q.get("response_type")], ["https://www.googleapis.com/auth/drive.file", "true", i, "consent", "token"]); assert.equal(new URL(pickUrl(c, "https://a.b/", "st", i, "", "code")).searchParams.get("response_type"), "code");
    assert.deepEqual(readPick("?state=st&code=x&picked_file_ids=a1,b2", "", "st").ids, ["a1", "b2"]); assert.equal(readPick("", "#state=st&access_token=T&picked_file_ids=a1", "st").token, "T"); assert.equal(readPick("?state=falsch&code=x", "", "st"), null); assert.equal(readPick("?state=&code=x", "", ""), null); assert.equal(readPick("?state=st&error=access_denied", "", "st").error, "access_denied");
});
test("Abgleich lädt und schreibt nur, wenn sich etwas geändert hat, und überschreibt nichts Beschädigtes", async () => {
    const old = globalThis.fetch, log = []; let inhalt = "", nr = 1; globalThis.fetch = async (u, o = {}) => { const m = o.method || "GET"; log.push(m + (/alt=media/.test(u) ? " Inhalt" : "")); if (m === "PATCH") { inhalt = o.body; nr++; } return new Response(/alt=media/.test(u) ? inhalt : JSON.stringify({ md5Checksum: "m" + nr })); };
    try {
        let d = leer(); buy(d, [{ text: "Milch" }]); const g = { token: "t" }, adopt = async (raw) => { d = absorb(d, raw); return outbox(d, raw); }; const md5 = await exchange(g, { id: "f", md5: "" }, true, adopt); assert.equal(md5, "m2"); assert.deepEqual(log.splice(0), ["GET", "GET Inhalt", "PATCH"]);
        await exchange(g, { id: "f", md5 }, false, adopt); assert.deepEqual(log.splice(0), ["GET"]); await exchange(g, { id: "f", md5 }, true, adopt); assert.deepEqual(log.splice(0), ["GET", "GET Inhalt"]);
        inhalt = "kaputt"; await assert.rejects(exchange(g, { id: "f", md5 }, true, adopt), /beschädigt/); assert.ok(!log.includes("PATCH")); globalThis.fetch = async () => new Response("{}", { status: 404 }); await assert.rejects(exchange(g, { id: "f", md5 }, true, adopt), /nicht erreichbar/);
    } finally { globalThis.fetch = old; }
});
test("Verlassen mit dem eigenen Stand, und später wieder dazu, ohne etwas zu löschen", () => {
    let a = leer(), b = leer(); const f = datei(); buy(a, [{ text: "Milch" }, { text: "Brot" }]); buy(b, [{ text: "Tee" }, { text: "Seife" }]); add(b, "tagebuch", { text: "Meins" }); a = f.sync(a); const old = before(b); b = f.sync(b); drop(b, "einkauf", b.einkauf.find((e) => e.text === "Seife").id); b = f.sync(b); assert.deepEqual(namen(b), ["Brot", "Milch", "Tee"]);
    restore(b, old); assert.deepEqual(namen(b), ["Seife", "Tee"]); assert.equal(b.tagebuch.length, 1); b = normalize(json(b)); assert.deepEqual(namen(merge(b, b)), ["Seife", "Tee"]);
    b = absorb(b, welcome(b, f.f)); f.f = json(outbox(b, f.f)); a = f.sync(a); for (const n of ["Brot", "Milch", "Tee"]) { assert.ok(namen(b).includes(n), n); assert.ok(namen(a).includes(n), n); } assert.equal(welcome(b, null), null);
});
