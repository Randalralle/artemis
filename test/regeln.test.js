import test from "node:test"; import assert from "node:assert/strict";
import { Regeln, einfach, lesen, sonne, wannText, wetterGilt } from "../js/regeln.js"; import { merge, normalize } from "../js/data.js";
const now = { date: "2026-12-30", minutes: 600 }, l = (t, g) => lesen(t, g, false, now), T = (t, g) => { const a = l(t, g); return a ? a.vorbei ? "vorbei" : wannText(a, now) : null; };
test("Uhrzeiten, Tage und einmalige Zeitpunkte werden verstanden", () => {
    for (const [t, x] of [["jeden Abend um halb acht", "jeden Tag um 19:30 Uhr"], ["werktags um 7", "Montag bis Freitag um 07:00 Uhr"], ["jeden Morgen um 7:15", "jeden Tag um 07:15 Uhr"], ["am Wochenende um viertel nach neun", "am Wochenende um 09:15 Uhr"], ["morgen um 8 Uhr", "einmal morgen um 08:00 Uhr"], ["heute Abend um acht", "einmal heute um 20:00 Uhr"], ["in zehn Minuten", "einmal heute um 10:10 Uhr"], ["Montagabend um 6", "jeden Montag um 18:00 Uhr"], ["am 24. Dezember um 18 Uhr", "einmal am 24. Dezember 2027 um 18:00 Uhr"], ["heute um 9 Uhr", "vorbei"], ["um Mitternacht", "jeden Tag um 00:00 Uhr"]]) assert.equal(T(t), x, t);
    assert.equal(T("um 20 Uhr", "Spiel um 20 Uhr Jazz"), "einmal heute um 20:00 Uhr"); assert.equal(T("um 20 Uhr", "Spiel jeden Tag um 20 Uhr Jazz"), "jeden Tag um 20:00 Uhr");
});
test("Sonne und Wetter lösen aus, Gesagtes nicht", () => {
    for (const [t, x] of [["es dunkel wird", "jeden Tag 20 Minuten nach Sonnenuntergang"], ["eine halbe Stunde vor Sonnenaufgang", "jeden Tag 30 Minuten vor Sonnenaufgang"], ["es draußen regnet", "sobald es regnet"], ["es kälter als minus 5 Grad ist", "sobald es draußen kälter als -5 Grad ist"], ["es aufhört zu schneien", "sobald es nicht mehr schneit"], ["ich nach Hause komme", null], ["ich gute Nacht sage", null], ["morgen regnet es", null], ["jemand traurig ist", null]]) assert.equal(T(t), x, t);
    assert.ok(Math.abs(sonne("2026-06-21", "unter", { lat: 52.5, lon: 13.4 }) + new Date("2026-06-21T12:00").getTimezoneOffset() - (19 * 60 + 33)) < 4); assert.equal(sonne("2026-06-21", "auf", { lat: 80, lon: 10 }), null);
    assert.equal(wetterGilt({ art: "kalt", grad: 5 }, { temperature_2m: 5.5 }, true), true); assert.equal(wetterGilt({ art: "kalt", grad: 5 }, { temperature_2m: 5.5 }, false), false); assert.equal(wetterGilt({ art: "regen" }, null), null);
});
test("Einfaches geht ohne KI", () => {
    assert.deepEqual(einfach("spiel ruhige Musik"), [["musik", "ruhige Musik"]]); assert.deepEqual(einfach("Musik aus und zeig das Wetter"), [["musik_aus", ""], ["zeigen", "wetter"]]); assert.equal(einfach("sag mir, was heute ansteht"), null); assert.equal(einfach("spiel ein Quiz"), null);
});
const bau = (x = {}) => { const s = {}, taten = [], state = { data: normalize({}) }; return { s, taten, state, r: new Regeln(state, { ort: () => ({ lat: 52.5, lon: 13.4 }), stand: () => s, merke: async () => {}, save: async () => {}, act: async (k, t) => { taten.push(k + ":" + t); return k; }, own: async (w) => { taten.push(w); return { text: "ja" }; }, frei: () => true, notiz: (t) => taten.push("n:" + t), wetter: async () => ({ temperature_2m: 3, rain: x.regen ? 1 : 0, weather_code: x.regen ? 61 : 1 }), wartet: 1 }) }; };
const ruhe = () => new Promise((ok) => setTimeout(ok, 20)), um = (h, m, t = 30) => new Date(2026, 11, t, h, m);
test("Löst einmal am Tag zur rechten Zeit aus", async () => {
    const b = bau(), r = b.r.add("jeden Abend um acht", "spiel Jazz"); r.at = "2026-12-01T00:00:00.000Z";
    for (const d of [um(19, 59), um(20, 0), um(20, 1), um(20, 9)]) await b.r.tick(d); await ruhe(); assert.deepEqual(b.taten.filter((x) => !x.startsWith("n:")), ["musik:Jazz"]);
    await b.r.tick(um(20, 2, 31)); await ruhe(); assert.equal(b.taten.filter((x) => x === "musik:Jazz").length, 2);
    b.r.toggle(r); await b.r.tick(new Date(2027, 0, 1, 20, 0)); await ruhe(); assert.equal(b.taten.filter((x) => x === "musik:Jazz").length, 2);
});
test("Einmaliges verschwindet danach, Verpasstes wird gemeldet", async () => {
    const b = bau(); b.state.data.regeln = [{ id: "aa", at: "2026-12-01T00:00:00.000Z", text: "spiel Jazz", wenn: "um 9", an: true, auto: { art: "zeit", um: 540, datum: "2026-12-30", einmal: true } }, { id: "bb", at: "2026-12-01T00:00:00.000Z", text: "Musik aus", wenn: "um 8", an: true, auto: { art: "zeit", um: 480, datum: "2026-12-30", einmal: true } }];
    await b.r.tick(um(9, 1)); await ruhe(); assert.equal(b.r.list.length, 0); assert.ok(b.taten.includes("musik:Jazz")); assert.ok(b.taten.some((x) => /verpasst/.test(x))); assert.ok(!b.taten.includes("musik_aus:"));
});
test("Wetter zählt erst beim Wechsel und höchstens alle drei Stunden", async () => {
    const x = {}, b = bau(x), r = b.r.add("es regnet", "erzähl etwas Schönes über Regen"), t = async (d) => { b.r.luft = null; await b.r.tick(d); await ruhe(); };
    await t(um(8, 0)); x.regen = true; await t(um(8, 10)); assert.equal(b.taten.filter((y) => /beigebracht/.test(y)).length, 1); x.regen = false; await t(um(8, 30)); x.regen = true; await t(um(9, 0)); assert.equal(b.taten.length, 1); assert.ok(r.auto);
});
test("Beigebrachtes übersteht Abgleich und Prüfung, steht im Gespräch und lässt sich finden", () => {
    const b = bau(), r = b.r.add("Wenn ich gute Nacht sage", "wünsch mir süße Träume"); assert.equal(r.auto, undefined); assert.equal(r.wenn, "ich gute Nacht sage"); b.r.add("es dunkel wird", "spiel Klavier");
    const d = merge(normalize({}), normalize(JSON.parse(JSON.stringify(b.state.data)))); assert.equal(d.regeln.length, 2); assert.equal(d.regeln.find((q) => q.auto).auto.plus, 20);
    assert.match(b.r.lines().join("\n"), /Wenn ich gute Nacht sage: wünsch/); assert.equal(b.r.find("gute Nacht"), r); assert.throws(() => b.r.add("x", "y"), /beides/); assert.equal(b.r.add("es dunkel wird", "spiel Klavier"), b.r.list.at(-1));
});
