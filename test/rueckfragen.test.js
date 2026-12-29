import test from "node:test";
import assert from "node:assert/strict";
import { asked, askRule, askTake, Bezug, openLines } from "../js/bezug.js";
import { lifeLines, scenes } from "../js/life.js";
import { normalize } from "../js/data.js";
import { stageCfg, stays } from "../js/stage.js";

const at = new Date().toISOString(), world = () => normalize({ version: 3, fragen: [{ id: "f1", at, text: "Was bleibt von einem Gespräch, wenn es vorbei ist?", stand: "offen", spuren: [] }], neugier: [{ id: "n1", at, text: "Warum singen Vögel am frühen Morgen?", stichwort: "Vogelgesang" }], gedanken: [], gespraech: [] });
test("Ein Bild bleibt, bis man es in Ruhe sehen konnte", () => {
    const c = { ...stageCfg({}), wechsel: 90, gedankeSek: 60, uhr: 5, uhrSek: 20 }; assert.equal(stays(c, "zeichen"), 90000); assert.equal(stays(c, "zeichen", 70000), 70000); assert.equal(stays(c, "zeichen", 1000), 45000); assert.equal(stays({ ...c, wechsel: 20 }, "zeichen", 1000), 20000);
    assert.equal(stays(c, "gedanke", 1000), 60000); assert.equal(stays(c, "spruch", -5000), 60000); assert.equal(stays(c, "uhr"), 20000);
});
test("Gemeint ist, was zu sehen ist oder eben noch war", () => {
    let t = 0, pic = ""; const b = new Bezug(() => pic, () => t); assert.equal(b.now(), null); pic = "eule"; assert.equal(b.now().art, "bild"); b.show("start", { art: "gedanke", id: "g1", text: "Eins" }); assert.deepEqual([b.now().id, b.now().bild], ["g1", "eule"]);
    b.show("voll", { art: "offen", id: "n1", text: "Zwei?" }); assert.equal(b.now().id, "n1"); b.show("voll", null); t = 60000; assert.equal(b.now().id, "n1"); t = 91000; assert.equal(b.now().id, "g1");
    b.hold(); b.show("start", { art: "gedanke", id: "g2", text: "Drei" }); assert.equal(b.get().id, "g1"); t += 299000; assert.equal(b.get().id, "g1"); t += 301000; assert.equal(b.get().id, "g2");
    assert.equal(b.seed("diese Frage"), "Drei"); assert.equal(b.seed("darüber"), "Drei"); assert.equal(b.seed(""), "Drei"); assert.equal(b.seed("Warum ist der Himmel blau?"), "Warum ist der Himmel blau?"); assert.equal(b.seed("die Frage nach dem Sinn"), "die Frage nach dem Sinn");
    pic = "mond"; b.show("start", null); b.drop(); t += 1; assert.equal(b.now().id, "g2");
});
test("Deine Ansicht landet bei der richtigen Frage", () => {
    const d = world(), n = { art: "offen", id: "n1", text: "Warum singen Vögel am frühen Morgen?" }; assert.equal(asked(d, n).art, "offen"); assert.equal(asked(d, { art: "leben", id: "frage", text: "Was bleibt von einem Gespräch, wenn es vorbei ist? Eine Spur." }).art, "gross");
    const r = askRule(d, n); assert.ok(r.P.ansicht && !r.P.bild_mag && /singen Vögel/.test(r.text)); assert.deepEqual(askRule(d, null), { P: {}, text: "" });
    let o = askTake(d, n, { ansicht: "Sie verteidigen ihr Revier.", ansicht_klar: false }, "Ich glaube, sie verteidigen damit ihr Revier"); assert.equal(o.zu, n.text); assert.equal(d.neugier[0].meinung, "Sie verteidigen ihr Revier."); assert.equal(d.neugier[0].antwort, undefined); assert.match(openLines(d)[0], /Mensch meint dazu: Sie verteidigen/); assert.match(lifeLines(d).join(" "), /verteidigen ihr Revier/);
    // Erfundene Worte zählen nicht, dann gilt der Wortlaut
    askTake(d, n, { ansicht: "Quantenphysik erklärt solche Phänomene vollständig", ansicht_klar: true }, "Weil es dann ruhig ist"); assert.match(d.neugier[0].meinung, /Revier\. Weil es dann ruhig ist/); assert.equal(d.neugier[0].von, "du");
    assert.equal(askTake(d, n, { ansicht: "" }, "Wie wird das Wetter?"), null); const f = { art: "frage", id: "f1", text: d.fragen[0].text }; askTake(d, f, { ansicht: "Das Gefühl bleibt." }, "Das Gefühl bleibt."); assert.equal(d.fragen[0].spuren[0].von, "du"); assert.equal(d.fragen[0].stand, "offen");
    const again = normalize(JSON.parse(JSON.stringify(d))); assert.equal(again.neugier[0].meinung, d.neugier[0].meinung); assert.equal(again.neugier[0].von, "du"); assert.equal(again.fragen[0].spuren[0].von, "du"); assert.equal(again.fragen[0].meinung, "Das Gefühl bleibt.");
    // Auf dem Seelenbild steht die Frage, nie deine Ansicht
    assert.ok(!scenes(d, () => 99).some((s) => /Gefühl bleibt|Revier/.test(s.text)));
});
test("Eine Frage mitten im Gedanken wird zur offenen Frage, Symbole prägen den Geschmack", () => {
    const d = world(), g = { art: "gedanke", id: "g9", text: "Heute war es still. Kann Stille eigentlich laut werden?", bild: "eule" }; assert.equal(asked(d, g).art, "neu"); assert.equal(asked(d, { ...g, privat: true }), null);
    const o = askTake(d, g, { ansicht: "Ja, nachts schon.", bild_mag: "gefällt" }, "Ja, nachts schon. Die Eule ist schön", () => "Eule"); assert.match(o.tat, /Eule: gefällt dir · Deine Ansicht/); assert.equal(d.neugier[1].text, "Kann Stille eigentlich laut werden?"); assert.equal(d.geschmack[0].text, "eule");
    const s = scenes(d, () => 99).find((x) => x.titel === "Ich frage mich"); assert.equal(s.bezug.art, "offen"); assert.match(s.auch, /^q-n/);
});
