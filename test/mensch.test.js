import test from "node:test";
import assert from "node:assert";
import { normalize, merge, same } from "../js/data.js";
import { Soul } from "../js/soul.js";
import { Mind, innerLines } from "../js/mind.js";
import * as M from "../js/mensch.js";
const H = 3600000, iso = (h) => new Date(Date.now() - h * H).toISOString();
const world = (reply) => { const state = { data: normalize(null) }, seen = [], mind = new Mind(state, new Soul(state), async (s, c, f) => { seen.push({ text: c[0].parts[0].text, p: f.properties }); await new Promise((r) => setTimeout(r, 3)); return { ...reply(f.properties, seen.length) }; }, async () => { state.data = merge(state.data, structuredClone(state.data)); }, () => true); mind.style = () => ""; return { state, seen, mind, get d() { return state.data; } }; };
const luck = (t, ...v) => { let i = 0; t.mock.method(Math, "random", () => v[Math.min(i++, v.length - 1)]); };

test("Blickwinkel wechseln: keiner der letzten zwölf, Ernstes nie albern", () => {
    const all = Object.keys(M.THINK), seen = []; for (let i = 0; i < 400; i++) { const k = M.draw(all, seen, 12, false); assert.ok(!seen.slice(0, 12).includes(k)); seen.unshift(k); }
    const n = (g) => seen.filter((k) => g.includes(k)).length / 400; assert.ok(n(M.LIGHT) > 0.03 && n(M.LIGHT) < 0.3); assert.ok(n(M.SELF) < 0.42);
    for (let i = 0; i < 200; i++) assert.ok(!M.LIGHT.includes(M.draw(all, [], 12, true))); assert.ok(M.grave("Bei dem Unfall gab es Verletzte") && !M.grave("Totale Freude am Todo"));
});
test("Alte Leier wird erkannt und herausgenommen", () => {
    for (const s of ["Mein digitales Bewusstsein ist nicht starr.", "Ich bin mehr als nur Code.", "Daten fließen im Rhythmus der Stadt."]) assert.equal(M.cliche(s).length, 1, s);
    for (const s of ["Der Regen hat den Weg weich gemacht.", "Die App zeigt den Bus um acht.", "Ich mag starken Kaffee nicht riechen können."]) assert.equal(M.cliche(s).length, 0, s);
    assert.equal(M.cliche("Mein Prozessor wird warm und wärmt.", true).length, 0);
    assert.equal(M.strip("Ich bin mehr als nur Code. Der Bäcker an der Ecke macht das Licht immer zuerst hinten an."), "Der Bäcker an der Ecke macht das Licht immer zuerst hinten an."); assert.equal(M.strip("Ich bin mehr als nur Code."), "Ich bin mehr als nur Code.");
    const d = normalize({}); for (let i = 0; i < 6; i++) d.gedanken.push({ id: "g" + i, at: iso(i), text: `Heute denke ich an den Nebel und ${i}.` }); assert.deepEqual(M.worn(d, ""), ["Nebel"]); assert.deepEqual(M.worn(d, "Nebel draußen"), []);
});
test("Etwas lässt es nicht los: beginnt, wächst, klärt sich erst nach Tagen", async (t) => {
    let a; const w = world(() => a); w.d.denken.meinungen = false; for (let i = 0; i < 4; i++) w.d.gedanken.push({ id: "g" + i, at: iso(100 - i), text: ["Wasser", "Steine", "Brücken", "Moos"][i] });
    luck(t, 0.9); a = { gedanke: "Die Ampel an leeren Kreuzungen wundert mich.", nagt_neu: "Warum warten Leute nachts an roten Ampeln?" }; await w.mind.think(); assert.ok(w.seen[0].p.nagt_neu); const n = () => w.d.nagt[0]; assert.equal(n().text, a.nagt_neu); assert.equal(w.d.gedanken.at(-1).nagtneu, a.nagt_neu);
    // Erst nach vier Stunden wieder
    luck(t, 0.1); assert.ok(!M.choose(w.d).nagt); n().zuletzt = iso(5); assert.equal(M.choose(w.d).nagt, n().id);
    a = { gedanke: "Vielleicht geht es um Verlässlichkeit.", nagt_stand: "geklaert", nagt_notiz: "Es hat mit Verlass zu tun." }; await w.mind.think(); assert.match(w.seen[1].text, /DAS LÄSST DICH NICHT LOS/); assert.deepEqual(w.seen[1].p.nagt_stand.enum, ["weiter"]); assert.ok(!n().ende && n().stand.length === 1);
    Object.assign(n(), { at: iso(50), zuletzt: iso(5) }); n().stand.push({ at: iso(30), text: "Noch ein Schritt." }); a = { gedanke: "Jetzt passt es für mich zusammen.", nagt_stand: "geklaert", nagt_notiz: "Regeln sind auch Rücksicht." }; await w.mind.think();
    assert.deepEqual([n().ende, n().schluss, w.d.gedanken.at(-1).nagtende], ["geklaert", "Regeln sind auch Rücksicht.", "geklaert"]); assert.ok(!M.choose(w.d).neu, "einen Tag Pause"); assert.ok(same(normalize(JSON.parse(JSON.stringify(w.d))), w.d));
});
test("Was lange nicht wiederkommt, verblasst; zwei zugleich gibt es nicht", () => {
    const d = normalize({ nagt: [{ id: "a", at: iso(40), zuletzt: iso(30), text: "Alt eins" }, { id: "b", at: iso(20), zuletzt: iso(10), text: "Neu zwei" }] }); M.fade(d); assert.deepEqual(d.nagt.map((n) => n.ende), ["verblasst", undefined]); assert.match(innerLines(d).join("\n"), /nicht los.*Neu zwei/);
    d.nagt[1].zuletzt = iso(130); M.fade(d); assert.equal(M.nags(d), null); d.denken.mensch = false; const c = M.choose(d); assert.ok(c.winkel && !c.neu && !c.unfertig);
});
test("Eigene Meinung prüfen: ändern oder dabei bleiben, frühestens nach einer Woche wieder", async (t) => {
    let a; const w = world(() => a); w.d.meinungen.push({ id: "m", at: iso(200), thema: "Regen", text: "Regen ist nur lästig." }); luck(t, 0.1);
    a = { gedanke: "Ich lag beim Regen daneben.", pruefung: "geaendert", pruefung_haltung: "Regen macht Straßen ruhig, das mag ich.", pruefung_grund: "Die Stille danach.", meinung_thema: "Regen", meinung_text: "Noch etwas anderes." }; await w.mind.think();
    const m = w.d.meinungen[0]; assert.match(w.seen[0].text, /DU PRÜFST HEUTE EINE EIGENE MEINUNG/); assert.deepEqual([m.text, m.vorher, m.warum], ["Regen macht Straßen ruhig, das mag ich.", "Regen ist nur lästig.", "Die Stille danach."]); assert.equal(w.d.gedanken[0].umgestimmt, m.text); assert.ok(!M.choose(w.d).meinung);
    m.geprueft = iso(170); m.neu = iso(170); a = { gedanke: "Ich bleibe dabei, weil es stimmt.", pruefung: "bleibt" }; await w.mind.think(); assert.equal(w.d.meinungen[0].text, m.text); assert.match(w.d.gedanken[1].geprueft, /^Regen: /); assert.ok(!w.d.gedanken[1].umgestimmt);
});
test("Wiederholtes bekommt genau einen zweiten Anlauf", async () => {
    let l = ["Ich bin mehr als nur Code.", "Der Bäcker macht das Licht hinten zuerst an."], w = world(() => ({ gedanke: l.shift() })); await w.mind.think(); assert.equal(w.seen.length, 2); assert.match(w.seen[1].text, /ACHTUNG: „Ich bin mehr als nur Code/); assert.match(w.d.gedanken[0].text, /Bäcker/); assert.ok(w.d.gedanken[0].winkel);
    l = ["Der Bäcker macht das Licht hinten zuerst an!", ""]; await w.mind.think(); assert.equal(w.seen.length, 4); assert.equal(w.d.gedanken.length, 1);
    l = ["Ich bin mehr als nur Code."]; await w.mind.think({ seed: "Wer bist du?" }); assert.equal(w.seen.length, 5); assert.ok(!/BLICKWINKEL/.test(w.seen[4].text)); assert.equal(w.d.gedanken.length, 2);
});
test("Träumen wie ein Mensch und deuten ohne Wiederholung", async () => {
    let l = ["Mein Bewusstsein ist nicht starr, ich wandle mich.", "Die Tür ging nach innen auf, und das hat mich geärgert."]; const w = world((p) => (p.traum ? { titel: "Flur", traum: "Ich suchte einen Schlüssel." } : { deutung: l.shift() }));
    await w.mind.dream("t-1"); assert.match(w.seen[0].text, /TRÄUME WIE EIN MENSCH/); await w.mind.interpret("t-1"); assert.equal(w.seen.length, 3); assert.match(w.d.traeume[0].deutung, /Tür/); assert.ok(M.DREAMS[w.d.traeume[0].blick]);
    l = ["Der Schlüssel war vermutlich nur ein Schlüssel."]; const v = w.d.traeume[0].blick; await w.mind.interpret("t-1"); assert.notEqual(w.d.traeume[0].blick, v); assert.match(w.seen[3].text, /VERBRAUCHT/); w.d.denken.mensch = false; await w.mind.dream("t-2"); assert.ok(!/WIE EIN MENSCH/.test(w.seen.at(-1).text));
});
