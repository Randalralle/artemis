import test from "node:test";
import assert from "node:assert";
import { normalize, merge } from "../js/data.js";
import * as L from "../js/lied.js";
import { Bezug, askRule } from "../js/bezug.js";
import { occasions, scenes } from "../js/life.js";
const DAY = 86400000;
const world = (o = {}) => { const w = { d: normalize({}), t: Date.now(), s: null, saved: 0 }; w.lied = new L.Lied({ d: () => w.d, song: () => w.s, save: () => { w.saved++; }, motifs: async () => [["see", "See"], ["mond", "Mond"]], clock: () => w.t, ...o }); w.play = (key, titel, wer, x = {}) => { w.s = key ? { key, titel, wer, radio: false, playing: true, sicher: true, ...x } : null; w.lied.tick(); }; return w; };

test("Namen: dasselbe Lied trotz Zusätzen", () => {
    assert.equal(L.keyOf("Rammstein - Sonne (Official Video)", "Rammstein"), L.keyOf("Sonne", "Rammstein")); assert.equal(L.keyOf("Кукушка", ""), "кукушка");
    assert.deepEqual(L.nameOf("Nena - 99 Luftballons [Official Video]", ""), { titel: "99 Luftballons", wer: "Nena" }); assert.deepEqual(L.nameOf("Rammstein - Sonne (Official Video)", "Rammstein Official"), { titel: "Sonne", wer: "Rammstein" });
    for (const [t, y] of [["Was meinst du zu diesem Lied?", true], ["Gefällt dir der Song?", true], ["Mach das Lied aus", false], ["Das Lied ist mir zu laut", false], ["Spiel ein anderes Lied, das du magst", false], ["Wie wird das Wetter?", false]]) assert.equal(L.about(t), y, t);
});
test("Tagebuch: ab einer Minute, ohne Pausen, einmal je Lied", () => {
    const w = world(); w.play("a", "Sonne", "Rammstein"); w.t += 50000; w.s.playing = false; w.lied.tick(); w.t += 600000; w.s.playing = true; w.lied.tick(); w.t += 5000; w.play("b", "Mond", "X"); assert.equal(w.d.gehoert.length, 0);
    w.t += 70000; w.lied.tick(); w.lied.write(); assert.equal(w.d.gehoert.length, 1); w.t += 100000; w.play("", ""); assert.deepEqual(w.d.gehoert.map((x) => [x.text, x.wer, x.sek]), [["Mond", "X", 170]]);
    w.d.denken.hoeren = false; w.play("c", "Drei", "Y"); w.t += 200000; w.play("", ""); assert.equal(w.d.gehoert.length, 1);
    const n = normalize(JSON.parse(JSON.stringify(w.d))); assert.deepEqual(n.gehoert, w.d.gehoert); assert.equal(merge(n, n).gehoert.length, 1);
});
test("Gewohnheiten erst, wenn sie sich zeigen", () => {
    const d = normalize({}), add = (n, wer, klang) => { const t = new Date(Date.now() - n * DAY); t.setHours(19, 30, 0, 0); d.gehoert.push({ id: "g" + d.gehoert.length, at: t.toISOString(), text: "Lied " + (n % 3), wer, sek: 240, klang }); };
    for (let i = 1; i <= 3; i++) add(i, "Enya", "sanft"); assert.deepEqual(L.habits(d).saetze, []);
    for (let i = 4; i <= 9; i++) add(i, "Enya", "sanft"); const s = L.habits(d).saetze; assert.equal(s[0], "Am Abend läuft bei uns meistens ruhige Musik."); assert.ok(s.some((x) => /Am häufigsten höre ich hier Enya, 9-mal/.test(x)) && s.some((x) => /lief schon 3-mal/.test(x)));
    assert.ok(scenes(d, () => 999).some((x) => x.titel === "Unsere Musik")); d.denken.hoeren = false; assert.ok(!scenes(d, () => 999).some((x) => x.titel === "Unsere Musik"));
});
test("Lied im Gespräch: gemeint ist das beim Ansprechen, gemerkt wird, was gesagt wurde", async () => {
    const w = world(); w.play("a", "Sonne", "Rammstein"); w.lied.hold(); w.t += 20000; w.play("b", "Mond", "X"); let r = await w.lied.rule(); assert.match(r.text, /LIEF, ALS DEIN MENSCH DICH ANSPRACH.*„Sonne“ von Rammstein/); assert.ok(r.P.lied_moment);
    assert.equal(w.lied.seed("dieses Lied"), "das Lied „Sonne“ von Rammstein"); assert.equal(w.lied.seed("das Meer"), "");
    const said = "Das liebe ich, es erinnert mich an den Sommer am See mit Oma", o = w.lied.take({ lied_mag: "gefällt", lied_text: "Erinnert ihn an den Sommer am See mit Oma", lied_moment: "Sommer am See", lied_zeichen: "see" }, said);
    assert.match(o.tat, /gefällt dir.*Als Moment/); assert.equal(w.d.lieder[0].mag, true); const m = w.d.momente[0]; assert.deepEqual([m.titel, m.bild, m.lied.key], ["Sommer am See", "see", "sonne"]); assert.deepEqual(normalize(JSON.parse(JSON.stringify(w.d))).momente[0].lied, m.lied);
    // Erfundenes zählt nicht, dann gilt der Wortlaut
    w.lied.kept = null; w.lied.hold(); await w.lied.rule(); w.lied.take({ lied_mag: "nichts gesagt", lied_text: "Er tanzte in Paris", lied_moment: "" }, "Klingt traurig, finde ich"); assert.equal(w.d.lieder[1].text, "Klingt traurig, finde ich"); assert.ok(!("mag" in w.d.lieder[1]));
    assert.equal(w.lied.take({}, "Wie wird das Wetter?"), null); assert.match(w.lied.lines().join("\n"), /mag: „Sonne“ von Rammstein/);
});
test("Eben zu Ende, Radio und gar keine Musik", async () => {
    const w = world(); assert.deepEqual(await w.lied.rule(), { P: {}, text: "" }); w.play("a", "Sonne", "R"); w.play("", ""); assert.match((await w.lied.rule()).text, /IST EBEN ZU ENDE/);
    w.lied.kept = null; w.t += 200000; assert.equal((await w.lied.rule()).text, ""); w.play("u", "Antenne", "Pop, Rock", { radio: true }); const r = await w.lied.rule(); assert.match(r.text, /„Antenne“ \(Radio/); assert.ok(!r.P.lied_moment);
});
test("Unser Lied: erkannt, einmal am Tag gezählt, auf Wunsch gezeigt", (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] }); const w = world(); w.d.momente.push({ id: "m", at: "2026-01-01T10:00:00.000Z", war: "2026-01-01T10:00:00.000Z", titel: "Sommer am See", text: "x", anlass: "", zurueck: 0, bild: "see", lied: { key: "sonne", titel: "Sonne", wer: "R" } });
    w.play("a", "Sonne (Official Video)", "R"); assert.equal(w.d.momente[0].zurueck, 1); t.mock.timers.tick(3600); assert.deepEqual(w.lied.ours, { text: "", bild: "see" }); t.mock.timers.tick(16100); assert.equal(w.lied.ours, null);
    w.play("b", "Mond", "X"); w.d.denken.zeigen = true; w.play("a", "Sonne", "R"); assert.equal(w.d.momente[0].zurueck, 1); t.mock.timers.tick(3600); assert.equal(w.lied.ours.text, "Sommer am See");
    w.d.denken.liedzeigen = false; w.play("b", "Mond", "X"); assert.equal(w.lied.ours, null); w.play("a", "Sonne", "R"); t.mock.timers.tick(5000); assert.equal(w.lied.ours, null);
    // Ein Lied-Moment verhindert keinen anderen
    w.d.momente[0].at = new Date().toISOString(); w.d.gespraech.push({ id: "g", at: new Date().toISOString(), who: "du", text: "Heute war ein richtig schöner Tag" }); assert.equal(occasions(w.d).length, 1);
});
test("Klang färbt: nur Gehörtes zählt, zwanzig Minuten nach", () => {
    const w = world(), feed = (v, real = true) => { for (let i = 0; i < 60; i++) { w.t += 300; w.lied.hear({ real, w: v, g: 50, p: 0.5, q: 60 }); } }; w.play("a", "A", "R"); feed(20, false); assert.equal(w.lied.tone(), ""); feed(20); assert.equal(w.lied.tone(), "sanft");
    assert.match(L.soundText(w.lied.sound), /etwa 120 Schläge.*ruhig und sanft.*Mitnicken/); w.play("b", "B", "R"); feed(80); assert.equal(w.lied.tone(), "treibend"); assert.match(w.lied.thinking(), /Hier läuft gerade treibende/); w.play("", ""); w.t += 1100000; assert.equal(w.lied.tone(), "treibend"); w.t += 200000; assert.equal(w.lied.tone(), "");
    for (let i = 0; i < 40; i++) assert.ok(["wellen", "kreise"].includes(L.lean("sanft", ["wellen", "kreise"])[0])); assert.deepEqual(L.lean("sanft", ["kreise"]), ["kreise"]);
});
test("Weitere Lieder: jedes einmal, ohne Cover und Alben, Live zuletzt", () => {
    const x = (titel, wer, dauer = 200) => ({ art: "lied", id: titel, titel, wer, dauer }), hit = x("Rammstein - Sonne (Official Video)", "Rammstein"), a = L.artist(hit, "Sonne von Rammstein"); assert.deepEqual(a, { wer: "Rammstein", kern: "sonne" });
    const l = L.others([x("Rammstein - Sonne (Lyrics)", "Fan"), x("Rammstein - Engel (Live)", "Rammstein"), x("Rammstein - Engel", "Rammstein"), x("Rammstein - Amerika Cover", "Y"), x("Rammstein Full Album", "Y", 4000), x("Deutschland", "Rammstein"), x("Anderer - Lied", "Z")], a.wer, [a.kern]); assert.deepEqual(l.map((y) => y.titel), ["Rammstein - Engel", "Deutschland"]);
    assert.equal(L.artist(x("Peaceful Piano", "Relax Kanal"), "ruhige Klaviermusik").wer, ""); assert.deepEqual(L.fill([], [hit, x("Rammstein - Sonne (HD)", "F"), x("Rammstein - Ohne dich", "R")], "Rammstein", "sonne").map((y) => y.titel), ["Rammstein - Ohne dich"]);
});
test("Letzte Playlist: Wunsch verstehen", () => {
    for (const [t, v] of [["Spiel die letzte Playlist", false], ["die letzte Playlist von vorne", true], ["Playlist von gestern Abend", false], ["letzte Playlist von Eminem", null], ["Playlist mit Rock", null], ["Debussy", null]]) assert.deepEqual(L.lastWish(t), v === null ? null : { vorn: v }, t);
});
test("Rückfrage bei Musik: Gelesenes zählt zehn Minuten, das Bild dahinter nicht", () => {
    let t = 0, on = false; const b = new Bezug(() => "", () => t, () => on); b.show("start", { art: "gedanke", id: "1", text: "Warum ist Stille schön?", bild: "mond" }); on = true; b.show("start", null); t = 400000; assert.deepEqual(b.now(), { art: "gedanke", id: "1", text: "Warum ist Stille schön?", bild: "" }); t = 700000; assert.equal(b.now(), null);
    assert.match(askRule(normalize({}), { art: "gedanke", id: "1", text: "Hm" }, undefined, true).text, /meint er die Musik und nicht das hier/);
});
test("Player: Playlist wird gemerkt und geht dort weiter", async () => {
    const { Player } = await import("../js/player.js"), { Music, stored } = await import("../js/music.js"); let m = stored(null); const p = Object.assign(Object.create(Player.prototype), { queue: [], pos: 0, load() {}, started() {}, draw() {}, cfg: () => m, keep: (x) => { m = { ...m, ...x }; } }), song = (i) => ({ art: "lied", id: i, titel: i.toUpperCase(), wer: "W" });
    p.start([song("a"), song("b"), song("c")], 1, "Lieblinge"); p.keepList(); p.start([song("x"), song("y")], 0, "Zuletzt"); p.keepList(); assert.deepEqual(m.letzte.map((x) => [x.titel, x.pos]), [["Zuletzt", 0], ["Lieblinge", 1]]);
    const t = Object.assign(Object.create(Music.prototype), { player: p, cfg: () => m }); assert.match(t.again(false), /Lieblinge$/); assert.deepEqual([p.pos, p.now.id], [1, "b"]); p.keepList(); assert.equal(m.letzte[0].titel, "Lieblinge"); assert.match(t.again(true), /Lieblinge, von vorne/); assert.equal(p.pos, 0);
    p.start([song("q"), song("r")]); p.follow("falsch", [song("s")], "N"); assert.equal(p.queue.length, 2); p.follow(p.run, [song("s"), song("t")], "Lieder von W"); assert.deepEqual(p.queue.map((x) => x.id), ["q", "s", "t"]);
    m = stored(null); p.stop = () => {}; assert.throws(() => { p.queue = []; t.again(false); }, /noch keine Playlist/);
});
