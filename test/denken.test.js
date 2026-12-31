import test from "node:test";
import assert from "node:assert";
import { LIFE, normalize, merge, same, remove, STYLES } from "../js/data.js";
import { Soul } from "../js/soul.js";
import { Mind, slots, innerLines } from "../js/mind.js";
import { FORMS, growSvg } from "../js/grow.js";

const world = (reply, may = () => true) => {
    const state = { data: normalize(null) }, soul = new Soul(state), seen = [];
    const mind = new Mind(state, soul, async (s, c, f) => { const text = c[0].parts[0].text; seen.push({ s, text, f }); await null; return reply(f.properties, seen.length); }, async () => { state.data = merge(state.data, structuredClone(state.data)); }, may);
    return { state, soul, mind, seen, get d() { return state.data; } };
};
const at = (t, day) => { const d = new Date(2026, 5, day, ...t.split(":").map(Number)); return d.getTime(); };
const any = (p, n) => (p.traum ? { titel: "Glas", traum: "Ich schwamm durch Uhren." } : { gedanke: ["Wasser vergisst nichts.", "Steine warten lange.", "Brücken summen leise.", "Moos mag Schatten.", "Zugvögel rechnen gut.", "Teig braucht Ruhe."][n % 6] + " " + n });

test("Termine: gleich auf jedem Gerät, in der Zeitspanne, auch über Mitternacht", () => {
    const c = { ...normalize(null).denken, proTag: 48 }, day = new Date(2026, 5, 10, 15), s = slots(c, day);
    assert.equal(s.length, 48); assert.deepEqual(s, slots(c, new Date(2026, 5, 10, 3))); assert.equal(new Set(s.map((x) => x.id)).size, 48);
    s.forEach((x, i) => { assert.ok(x.at >= at("9:00", 10) && x.at <= at("21:00", 10)); assert.ok(!i || x.at > s[i - 1].at); });
    const n = slots({ ...c, von: "22:00", bis: "02:00", proTag: 5 }, day); assert.ok(n[0].at >= at("22:00", 10) && n[4].at <= at("2:00", 11));
});

test("Denken: beginnt ab jetzt, holt begrenzt nach, denkt nichts doppelt", async (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: at("8:00", 10) });
    const w = world(any); w.d.denken.proTag = 12;
    await w.mind.tick(); assert.deepEqual([w.d.traeume.length, w.d.gedanken.length], [1, 0]);
    t.mock.timers.setTime(at("20:59", 10)); await w.mind.tick(); assert.equal(w.d.gedanken.length, 1); await w.mind.tick(); await w.mind.tick(); assert.equal(w.d.gedanken.length, 3);
    await w.mind.tick(); assert.equal(w.d.gedanken.length, 3); assert.equal(w.seen.length, 4);
    const twin = world(any); twin.state.data = structuredClone(w.d); await twin.mind.tick(); assert.equal(twin.seen.length, 0);
    remove(w.d, "traeume", w.d.traeume[0].id); await w.mind.tick(); assert.equal(w.d.traeume.length, 0);
    w.d.denken.an = false; t.mock.timers.setTime(at("12:00", 12)); await w.mind.tick(); assert.equal(w.seen.length, 4); assert.equal(w.mind.next(), 0);
    w.d.denken.an = true; assert.ok(w.mind.next() > Date.now());
});

test("Fehler: Pause statt Dauerfeuer, Nachgeholtes geht nicht verloren", async (t) => {
    t.mock.timers.enable({ apis: ["Date"], now: at("8:00", 10) });
    let bad = false; const w = world((p, n) => { if (bad) throw Object.assign(new Error("Limit"), { friendly: true }); return any(p, n); });
    await w.mind.tick(); bad = true; t.mock.timers.setTime(at("13:00", 10)); const due = w.mind.due().length; assert.ok(due);
    await w.mind.tick(); await w.mind.tick(); assert.equal(w.seen.length, 2); assert.equal(w.mind.error, "Limit"); assert.equal(w.mind.busy, "");
    bad = false; t.mock.timers.setTime(at("13:31", 10)); for (let i = 0; i < due; i++) await w.mind.tick(); assert.ok(w.d.gedanken.length >= due); assert.equal(w.mind.error, "");
});

test("Lernen, Meinung, Vorhaben, Gestalt und Laune entwickeln sich", async () => {
    let next; const w = world(() => next);
    next = { gedanke: "Pilze sind Netze.", lernen_thema: "Pilze", lernen_text: "Sie leben in Netzen.", meinung_thema: "Regen", meinung_text: "Schön.", vorhaben_neu: "Stille verstehen", laune: 99, laune_grund: "froh" };
    const before = w.soul.mood().score; await w.mind.think();
    assert.deepEqual([w.d.gelernt.length, w.d.meinungen.length, w.d.vorhaben.length], [1, 1, 1]); assert.equal(w.soul.mood().score, before + 4);
    next = { gedanke: "Mehr davon.", lernen_thema: "pilze ", lernen_text: "Netze, die teilen.", vorhaben_id: `[${w.d.vorhaben[0].id}]`, vorhaben_stand: "geschafft", vorhaben_notiz: "Klar", gestalt: "galaxie", gestalt_grund: "Weite" };
    await w.mind.think({ seed: "Was denkst du über Pilze?" });
    assert.equal(w.d.gelernt.length, 1); assert.equal(w.d.gelernt[0].tiefe, 2); assert.equal(w.d.gelernt[0].text, "Netze, die teilen."); assert.equal(w.d.vorhaben[0].stand, "geschafft");
    assert.equal(w.d.gestalt.name, "galaxie"); assert.equal(w.mind.form(), "galaxie"); assert.equal(w.d.gedanken[1].zu, "Was denkst du über Pilze?"); assert.match(w.seen[1].text, /Was denkst du über Pilze/);
    assert.equal(await w.mind.think(), null); assert.equal(w.d.gedanken.length, 2);
    Object.assign(w.d.denken, { lernen: false, meinungen: false, vorhaben: false, gestalt: "baum" }, Object.fromEntries(LIFE.map((k) => [k, false]))); next = { gedanke: "Still.", lernen_thema: "X", lernen_text: "Y", meinung_thema: "X", meinung_text: "Y", vorhaben_neu: "Z" }; await w.mind.think();
    assert.deepEqual(Object.keys(w.seen.at(-1).f.properties), ["gedanke", "laune", "laune_grund", "bildidee", "malidee"]); assert.deepEqual([w.d.gelernt.length, w.d.meinungen.length, w.d.vorhaben.length], [1, 1, 1]);
    next = { gedanke: "" }; await assert.rejects(w.mind.think(), /Antwort war leer/);
    assert.match(innerLines(w.d).join("\n"), /Pilze/); assert.match(w.soul.prompt.toString(), /innerLines/);
    for (const s of STYLES) { w.d.denken.denkart = s; assert.equal(typeof w.mind.style(), "string"); }
});

test("Traum deuten nimmt die Sicht des Menschen mit", async () => {
    const w = world((p) => (p.traum ? { titel: "Glas", traum: "Uhren" } : { deutung: "Zeit vergeht." })); await w.mind.dream("t-1"); w.d.traeume[0].sicht = "Es geht um Geduld"; await w.mind.interpret("t-1");
    assert.equal(w.d.traeume[0].deutung, "Zeit vergeht."); assert.match(w.seen[1].text, /Geduld/);
});

test("Innenleben abgleichen: neuere Fassung gewinnt, Gelöschtes bleibt weg, Reihenfolge egal", () => {
    const a = normalize({ gelernt: [{ id: "x1", at: "2026-01-01T00:00:00Z", thema: "Pilze", text: "alt", tiefe: 1 }], gedanken: [{ id: "g1", at: "2026-01-01T00:00:00Z", text: "A" }] }), b = structuredClone(a);
    Object.assign(b.gelernt[0], { text: "neu", tiefe: 2, neu: "2026-02-01T00:00:00.000Z" }); b.denken.proTag = 48; b.denken.at = "2026-02-01T00:00:00.000Z"; remove(a, "gedanken", "g1");
    const m = merge(a, b); assert.ok(same(m, merge(b, a))); assert.ok(same(m, merge(m, m))); assert.equal(m.gelernt[0].text, "neu"); assert.equal(m.gedanken.length, 0); assert.equal(m.denken.proTag, 48); assert.ok(same(normalize(JSON.parse(JSON.stringify(m))), m));
    const bad = normalize({ denken: { proTag: 9999, von: "25:99", denkart: "x", gestalt: "<b>" }, gestalt: { name: "zufall" }, gelernt: [{ id: "a", text: "y", at: "x", tiefe: 1e9 }], traeume: 5 });
    assert.deepEqual([bad.denken.proTag, bad.denken.von, bad.denken.denkart, bad.denken.gestalt, bad.gestalt.name], [48, "09:00", "normal", "selbst", "baum"]);
});

test("Alle Grafiken zeichnen gültige Zahlen", () => { for (const f of Object.keys(FORMS)) for (const n of [0, 1, 7, 60, 150]) { const s = growSvg(f, Array.from({ length: n }, (_, i) => ({ id: "k" + i, depth: 1 + (i % 20) })), 5); assert.ok(!/NaN|undefined|Infinity/.test(s), f + n); assert.match(s, /w-/); } });
