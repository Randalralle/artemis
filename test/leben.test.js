import test from "node:test";
import assert from "node:assert";
import { LIFE, merge, normalize, remove } from "../js/data.js";
import { Soul } from "../js/soul.js";
import { Mind } from "../js/mind.js";
import { Chat } from "../js/chat.js";
import * as life from "../js/life.js";
import { chosen, choicePrompt, choiceTake, OPEN, readFree, told, valid } from "../js/choice.js";
import { kinds, showable, stageCfg } from "../js/stage.js";
import { beat, pulseCfg, RINGS } from "../js/pulse.js";
import { CLOCKS, clockSvg, words } from "../js/clocks.js";
import { STILE } from "../js/styles.js";
import { FORMS, FULL, generations, growWorld } from "../js/grow.js";
import { enters, MOTIFS, motif, moving } from "../js/motifs.js";
import { lookup } from "../js/wiki.js";
const D = 86400000, ago = (n) => new Date(Date.now() - n * D).toISOString(), ok = (x) => !/NaN|undefined|Infinity|style=|[\u0001\u0002]/.test(x) && x.includes("<svg");
const world = (reply) => {
    const state = { data: normalize({ denken: { gestalt: "baum" } }) }, soul = new Soul(state), seen = [];
    const mind = new Mind(state, soul, async (s, c, f) => { seen.push({ text: c[0].parts[0].text, p: f.properties }); return reply(f.properties, seen.length); }, async () => { state.data = merge(state.data, structuredClone(state.data)); }, () => true);
    mind.motifs = async () => [["eule", "Eule"], ["leuchtturm", "Leuchtturm"]]; return { state, soul, mind, seen, get d() { return state.data; } };
};
const old = (n, days = 1) => Array.from({ length: n }, (_, i) => ({ id: "alt" + i, at: ago(days), text: `Alter Gedanke ${i}` }));

test("Zeichenstile, Uhren und Generationen ergeben sauberes Bild", () => {
    for (const s in STILE) { for (const id of ["lotus", "galaxie", "windrose", "eule"].filter((x) => MOTIFS[x])) assert.ok(ok(motif(id, s)) && ok(moving(id, enters(s)[0], s)), id + s); for (const u in CLOCKS) assert.ok(ok(clockSvg(u, [0, 59, 59], true, s, true, 0.74)) && ok(clockSvg(u, [23, 0, 0], false, s, false)), u + s); }
    const l = Array.from({ length: FULL * 2 + 5 }, (_, i) => ({ id: "t" + i, at: new Date(1e12 + i * D).toISOString(), tiefe: 1 })), g = generations(l, [{ stand: "geschafft", at: new Date(1e12 + 3 * D).toISOString() }]);
    assert.deepEqual(g.map((x) => [x.items.length, x.won]), [[60, 1], [60, 0], [5, 0]]); assert.equal(generations([], []).length, 1);
    for (const f in FORMS) for (const s of ["klassisch", "gold", "neon"]) assert.ok(ok(growWorld(f, g, s)) && ok(growWorld(f, generations([], []), s)), f + s);
    assert.deepEqual(words(14, 30), ["halb", "drei"]); assert.equal(words(0, 0)[1], "Uhr"); assert.equal(motif("gibtsnicht", "gold"), "");
});
test("Musikbild: fester Takt je Lied, geprüfte Einstellungen", () => {
    const a = beat("Lied", 3.2); assert.deepEqual(a, beat("Lied", 3.2)); assert.notDeepEqual(a.v, beat("Anderes", 3.2).v); assert.ok(a.v.length === 24 && a.v.every((x) => x > 0 && x <= 1));
    const c = pulseCfg({ formen: ["perlen", "x"], wechsel: 7, kraft: "constructor", farben: ["#ff0000", "rot", "#000000", "#000000"] }); assert.deepEqual([c.formen, c.wechsel, c.kraft, c.farben], [["perlen"], 60, "stark", []]);
    assert.ok(kinds(stageCfg(null), { musik: true }).includes("musik")); assert.ok(!kinds(stageCfg({ musikbild: false }), { musik: true }).includes("musik"));
});
test("Artemis entscheidet: Prüfung, Menge, Grund und höchstens drei Änderungen", () => {
    const c = Object.assign(stageCfg({ frei: ["stile", "farben", "uhr", "musikFarben", "kraft", "bewegung", "quatsch"] })); Object.assign(c, readFree(c)); assert.equal(c.frei.length, 6);
    const w = {}, L = [], P = {}; choicePrompt(c, w, L, P); assert.deepEqual(P.wahl.items.properties.was.enum, c.frei); assert.match(L.join("\n"), /Noch nicht entschieden/);
    choiceTake(c, w, [{ was: "stile", wert: "Gold; quatsch", warum: "Es glänzt" }, { was: "farben", wert: "aus", warum: "" }, { was: "uhr", wert: "10", warum: "Ruhe" }, { was: "musikFarben", wert: "#ff0000;#00ff00;#0000ff;#ffffff", warum: "" }, { was: "drehen", wert: "aus", warum: "" }, null], ago(0));
    assert.ok(w.stile.wert.startsWith("gold") && w.stile.wert.split(";").length === 6); assert.ok(!w.farben && !w.drehen);
    const o = chosen(c, normalize({ wahl: w }).wahl); assert.equal(o.uhr, 10); assert.equal(o.stile.length, 6); assert.equal(o.musik.farben[0], "#FF0000"); assert.equal(c.musik.farben.length, 0); assert.match(told(c, w, "stile"), /Blattgold.*Es glänzt/);
    choiceTake(c, w, [["uhr", "5"], ["bewegung", "sanft"], ["kraft", "sanft"], ["farben", "voll"]].map(([was, wert]) => ({ was, wert, warum: "" })), ago(0)); assert.deepEqual([w.uhr.wert, w.bewegung.wert, w.kraft.wert, w.farben.wert], ["5", "sanft", "sanft", "voll"]);
    choiceTake(c, w, [["uhr", "30"], ["bewegung", "wild"], ["kraft", "extrem"], ["farben", "zart"]].map(([was, wert]) => ({ was, wert, warum: "" })), ago(0)); assert.equal(w.farben.wert, "voll");
    for (const k in OPEN) assert.equal(valid(k, "<b>;__proto__"), ""); assert.deepEqual(chosen({ ...c, frei: [] }, w).uhr, 0);
});
test("Gedanke mit Zeichen, großer Frage, Vermutung, Moment, Neugier und Wahl", async () => {
    let next; const w = world(() => next); w.d.gedanken.push(...old(9)); w.d.gespraech.push({ id: "g1", at: ago(0.1), who: "du", text: "Heute haben wir zusammen den Leuchtturm bestiegen" }, { id: "g2", at: ago(0.09), who: "es", text: "Wie schön!" }); w.mind.open = () => ({ frei: ["bewegung"], menge: {} });
    next = { gedanke: "Ein Turm wacht.", laune: 1, laune_grund: "schön", zeichen: "Leuchtturm", zeichen_sinn: "Halt im Dunkeln", ich_zeichen: "eule", ich_zeichen_grund: "Ich bin wach.", grosse_frage: "Was bleibt von einem Tag?", grosse_frage_grund: "Zeit", vermutung: "Morgen wird es regnen.", vermutung_tage: 2, vermutung_thema: "Wetter", vermutung_sicher: 99, moment_ref: "M1", moment_titel: "Der Leuchtturm", moment_text: "Wir haben zusammen den Leuchtturm bestiegen.", neugier_frage: "Wie funktioniert ein Leuchtturm?", neugier_stichwort: "Leuchtturm", wahl: [{ was: "bewegung", wert: "sanft", warum: "Ruhe" }] };
    const g = await w.mind.think(), d = w.d; assert.deepEqual([g.bild, g.sinn], ["leuchtturm", "Halt im Dunkeln"]); assert.equal(d.zeichen[0].zahl, 1); assert.equal(life.own(d).bild, "eule"); assert.equal(d.fragen[0].stand, "offen"); assert.deepEqual([d.vermutungen[0].sicher, d.vermutungen[0].stand], [95, "offen"]); assert.equal(d.momente[0].titel, "Der Leuchtturm"); assert.equal(d.neugier.length, 1); assert.equal(d.wahl.bewegung.wert, "sanft"); assert.equal(d.geschmack.find((x) => x.text === "leuchtturm").art, "symbole");
    // Am selben Tag weder ein zweiter Moment noch eine zweite Vermutung noch ein neues eigenes Zeichen
    next = { gedanke: "Noch einer.", spur: "Vielleicht bleibt das Gefühl zurück.", zeichen: "leuchtturm", zeichen_gewachsen: "Halt und Heimkehr", ich_zeichen: "leuchtturm", ich_zeichen_grund: "x", vermutung: "Es schneit morgen bestimmt." }; await w.mind.think();
    const p = w.seen.at(-1).p; assert.ok(!p.moment_ref && !p.vermutung && !p.ich_zeichen && p.spur); assert.equal(w.d.fragen[0].spuren.length, 1); assert.equal(w.d.zeichen[0].text, "Halt und Heimkehr"); assert.equal(w.d.ichzeichen.length, 1); assert.equal(w.d.vermutungen.length, 1);
    const lines = life.lifeLines(w.d, "Leuchtturm").join("\n"); assert.match(lines, /Was bleibt von einem Tag/); assert.match(lines, /Der Leuchtturm/); assert.match(w.soul.prompt("Leuchtturm", "jetzt"), /spruch_text/);
    for (const k of LIFE) w.d.denken[k] = false; w.d.denken.frage = false; assert.deepEqual(life.lifeLines(w.d), []); assert.deepEqual(life.scenes(w.d, () => 99), []);
    remove(w.d, "fragen", w.d.fragen[0].id); assert.equal(merge(w.d, structuredClone(w.d)).fragen.length, 0);
});
test("Zurückdenken bleibt privat und landet nirgends sonst", async (t) => {
    t.mock.method(Math, "random", () => 0.1); let next; const w = world(() => next); w.d.gedanken.push(...old(3)); w.d.momente.push({ id: "m1", at: ago(10), war: ago(10), titel: "Der See", text: "Wir sahen den See.", anlass: "Ausflug zum See", zurueck: 0 });
    next = { gedanke: "Der See glänzt noch.", laune: 1, laune_grund: "Der See", lernen_thema: "See", lernen_text: "privat", neugier_frage: "Wo ist der See?" }; const g = await w.mind.think();
    assert.ok(g.privat && g.moment === "Der See"); assert.equal(w.d.momente[0].zurueck, 1); assert.deepEqual([w.d.gelernt.length, w.d.neugier.length], [0, 0]); assert.ok(!w.d.launen.some((x) => /See/.test(x.text))); assert.ok(!showable(w.d).some((x) => x.id === g.id)); w.d.denken.zeigen = true; assert.ok(showable(w.d).some((x) => x.id === g.id));
    assert.deepEqual(Object.keys(w.seen[0].p), ["gedanke", "laune", "laune_grund"]);
});
test("Vermutung: ohne Belege kein Urteil, mit Belegen schon, vergessen wird unklar", async () => {
    let next = { gedanke: "Mal sehen.", pruef_ergebnis: "richtig", pruef_text: "Es regnete." }; const w = world(() => next), day = (n) => life.dayOf(Date.now() - n * D), g = (o) => ({ id: "v1", at: ago(4), text: "Es regnet bald.", thema: "Wetter", sicher: 70, bis: day(1), stand: "offen", versuche: 0, ...o });
    w.d.vermutungen.push(g()); await w.mind.think(); assert.equal(w.d.vermutungen[0].stand, "unklar");
    const x = world(() => next); life.logWeather(x.d, { text: "Regen", grad: 7 }); x.d.wetterlog[0].text = day(2); x.d.vermutungen.push(g()); await x.mind.think(); assert.equal(x.d.vermutungen[0].stand, "richtig"); assert.deepEqual(life.hits(x.d), { Wetter: [1, 1] }); assert.match(x.seen[0].text, /Regen, 7 bis 7 Grad/);
    const y = world(() => next); y.d.vermutungen.push(g({ bis: day(20) })); assert.equal(life.dueGuess(y.d), null); assert.equal(y.d.vermutungen[0].stand, "unklar");
});
test("Tagesform: einmal am Tag, nie zweimal still, weniger Gedanken", () => {
    const d = normalize(null); assert.ok(life.wake(d, 50, "Regen")); assert.ok(!life.wake(d, 90, "klar")); for (let i = 0; i < 60; i++) { d.tagesform = { tag: "2020-01-01", form: "still", warum: "", at: ago(9) }; life.wake(d, 40, "Nebel"); assert.notEqual(d.tagesform.form, "still"); }
    const key = life.today().replace(/-/g, ""), slots = Array.from({ length: 10 }, (_, i) => ({ id: `g-${key}-10-${i}` })); d.tagesform = { tag: life.today(), form: "still", warum: "", at: ago(0) }; assert.equal(life.calm(d, slots).length, 4); assert.equal(life.calm(d, slots.slice(0, 1)).length, 1); d.tagesform.form = "wach"; assert.equal(life.calm(d, slots).length, 10);
});
test("Sprüche: Regeln, wörtliches Zitat, falsche Namen, Löschen", () => {
    const d = normalize(null); life.addSaying(d, "„Der Weg entsteht beim Gehen.“"); assert.equal(d.sprueche[0].text, "Der Weg entsteht beim Gehen."); assert.throws(() => life.addSaying(d, "der weg entsteht beim gehen"), /schon/); assert.throws(() => life.addSaying(d, "kurz"), /kurz/); assert.throws(() => life.addSaying(d, "x".repeat(261)), /lang/);
    const say = (a, said, wants) => life.takeSaying(d, a, said, wants, "Artemis"), a = { antwort: "Gern.", merken: [{ text: "x" }], spruch_text: "Stille Wasser tragen weit", spruch_von: "Goethe", spruch_gebeten: true };
    assert.equal(say(a, ["Merk dir den Spruch: Stille Wasser tragen weit"]), "Spruch gemerkt"); assert.equal(d.sprueche[1].von, "du"); assert.deepEqual(a.merken, []); assert.match(say({ antwort: "", spruch_text: "Völlig anderer Wortlaut hier", spruch_gebeten: true }, ["Merk dir den Spruch"]), /nicht sicher/);
    const auto = (t) => say({ antwort: t, spruch_text: t, spruch_von: "es" }, ["Erzähl"]); auto("Jeder Morgen beginnt irgendwo dunkel"); auto("Wellen kennen keine geraden Linien"); assert.equal(auto("Berge warten länger als Menschen"), ""); assert.equal(d.sprueche.length, 4);
    assert.equal(say({ antwort: "Weg.", spruch_weg: `[${d.sprueche[0].id}]` }, ["x"], false), ""); assert.equal(say({ antwort: "Weg.", spruch_weg: `[${d.sprueche[0].id}]` }, ["Lösch den"], true), "Spruch gelöscht"); assert.equal(d.sprueche.length, 3);
    const e = d.sprueche[0]; life.addSaying(d, "Ganz neuer Wortlaut", "Laotse", { edit: e.id }); assert.equal(life.sayingBy(d.sprueche[0], "Artemis"), "Laotse");
});
test("Spruch im Gespräch", async () => {
    const w = world(() => ({})), chat = new Chat(w.state, w.soul, async (s, c, f) => { assert.ok(f.properties.spruch_text); return { antwort: "Notiert.", spruch_text: "Wer fragt, der führt weiter", spruch_von: "du", spruch_gebeten: true }; }, async () => {});
    await chat.send("Notier dir den Spruch: Wer fragt, der führt weiter"); assert.equal(chat.error, null); assert.equal(w.d.sprueche.length, 1); assert.equal(w.d.gespraech.at(-1).tat, "Spruch gemerkt");
});
test("Monatsrückblick: fällig, ohne Privates, nicht doppelt", async () => {
    const m = life.monthBefore(life.monthOf()), t = new Date(`${m}-12T12:00:00`).toISOString(), w = world((p) => (p.rueckblick ? { rueckblick: "Ich habe in diesem Monat viel über Stille gedacht und sehe sie heute anders als früher.", kurz: "Stille war mein Thema. Wir standen gemeinsam am Leuchtturm im Sturm.", wandel: "Früher war Stille leer, heute ist sie voll.", zeichen: "eule" } : p.traum ? { titel: "T", traum: "Ein Traum." } : { gedanke: "x" + Math.random() }));
    assert.equal(life.reviewDue(w.d), ""); w.d.gedanken.push(...Array.from({ length: 6 }, (_, i) => ({ id: "x" + i, at: t, text: "Gedanke über Stille " + i }))); w.d.momente.push({ id: "q", at: t, war: t, titel: "Leuchtturm im Sturm", text: "Gemeinsam am Leuchtturm.", anlass: "Leuchtturm im Sturm", zurueck: 0 }); assert.equal(life.reviewDue(w.d), m);
    const r = await w.mind.review(m); assert.equal(r.kurz, "Stille war mein Thema."); assert.equal(w.d.monate[0].bild, "eule"); assert.equal(life.reviewDue(w.d), ""); assert.ok(life.scenes(w.d, () => 99).some((s) => s.key === "monat" && /Stille/.test(s.text)));
});
test("Geschmack wächst, verblasst und sättigt sich", () => {
    const d = normalize(null); life.point(d, "stile", "gold", 2, "warm"); assert.equal(life.likes(d, "stile").length, 0); life.point(d, "stile", "gold", 2); assert.equal(life.likes(d, "stile")[0].warum, "warm"); d.geschmack[0].neu = ago(40); assert.equal(life.likes(d, "stile").length, 0);
    Object.assign(d.geschmack[0], { neu: ago(0), punkte: 9, seit: ago(60) }); life.point(d, "stile", "gold", 1); assert.ok(d.geschmack[0].satt && !d.geschmack[0].seit); life.point(d, "musik", "Lied", -2); assert.equal(d.geschmack.length, 1);
});
test("Eigene Frage nachschlagen, Traumstil selbst wählen", async (t) => {
    let next; const w = world(() => next); t.mock.method(Math, "random", () => 0.4); w.d.neugier.push({ id: "n1", at: ago(1), text: "Wie hoch sind Leuchttürme?", stichwort: "Leuchtturm", versuche: 0 }); w.mind.lookup = async (q, k) => (assert.equal(k, "Leuchtturm"), { text: "Aus dem Artikel: 30 Meter", quellen: [{ t: "Wikipedia: Leuchtturm", u: "https://de.wikipedia.org/wiki/L" }] });
    next = { gedanke: "Dreißig Meter Licht.", nach_antwort: "Oft 30 Meter." }; const g = await w.mind.think(); assert.equal(g.frage, "Wie hoch sind Leuchttürme?"); assert.deepEqual([w.d.neugier[0].antwort, w.d.neugier[0].quelle], ["Oft 30 Meter.", "Wikipedia: Leuchtturm"]); assert.match(w.seen[0].text, /30 Meter/);
    w.d.denken.traumart = "seele"; next = { titel: "Uhr", traum: "Eine Uhr schmolz.", art: "verrueckt", art_warum: "Mir war danach." }; await w.mind.dream("t-1"); assert.deepEqual([w.d.traeume[0].art, w.d.traeume[0].artwarum], ["verrueckt", "Mir war danach."]);
});
test("Wikipedia: Stichwort zuerst, passende Absätze, nichts gefunden", async (t) => {
    const urls = [], lang = "Ein Leuchtturm ist ein Turm, der als Signalgeber für die Schifffahrt dient und nachts leuchtet."; t.mock.method(globalThis, "fetch", async (u) => { urls.push(u); return Response.json(/Leer/.test(u) ? {} : { query: { pages: { 1: { title: "Leuchtturm", extract: `${lang}\n== Bau ==\nDie Höhe der Leuchttürme beträgt häufig dreißig Meter, manchmal aber auch deutlich mehr als das.` } } } }); });
    const r = await lookup("Wie hoch ist die Höhe?", "Leuchtturm", 0); assert.match(r.text, /dreißig Meter/); assert.equal(r.quellen[0].u, "https://de.wikipedia.org/wiki/Leuchtturm"); assert.equal(urls.length, 1); assert.equal(await lookup("", "Leer", 0), null);
});
test("Beschädigte Daten richten nichts an", () => {
    const d = normalize({ momente: [{ id: "a", text: "x", war: "quatsch" }, null], fragen: [{ id: "b", text: "y", spuren: "z", stand: "x" }], vermutungen: [{ id: "c", text: "z", sicher: "viel" }], wahl: { stile: "gold", uhr: { wert: "5", at: "x" }, "<b>": { wert: "1" } }, tagesform: { form: "böse" }, monate: [{ id: "m", text: "t", monat: "2026-99" }], zeichen: [{ id: "z", text: "t", bild: "<svg>" }], denken: { traumart: "x", frage: "ja" } });
    assert.deepEqual(Object.keys(d.wahl), ["uhr"]); assert.equal(d.fragen[0].stand, "offen"); assert.equal(d.zeichen[0].bild, undefined); assert.equal(d.denken.traumart, "neutral"); assert.equal(d.tagesform.tag, ""); assert.deepEqual(normalize(structuredClone(d)), d); assert.deepEqual(merge(d, d), merge(d, structuredClone(d)));
    life.lifeLines(d); life.scenes(d, () => 99); life.language(d);
});
