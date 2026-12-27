import test from "node:test";
import assert from "node:assert";
import { match, plain } from "../js/find.js";
import { inStyle } from "../js/look.js";
import { STILE } from "../js/styles.js";
test("Suche verzeiht Schreibweisen und ordnet nach Güte", () => {
    const x = (name, wo, bild) => ({ name, wo, bild, a: plain(name), b: plain(`${name} ${wo}`) }), l = [x("Blattgold", "Symbole → Zeichenstil", true), x("Zeichenstil", "Symbole"), x("Größe der Uhr", "Design"), x("Neon", "Symbole → Zeichenstil", true)];
    assert.deepEqual(match(l, "zeichenstiel").map((y) => y.name), ["Zeichenstil", "Blattgold", "Neon"]); assert.equal(match(l, "GROESE").length, 0); assert.equal(match(l, "grose")[0].name, "Größe der Uhr"); assert.equal(match(l, "blatgold")[0].name, "Blattgold"); assert.deepEqual(match(l, " !? "), []);
});
test("Kleines Zeichen in jedem Stil ohne doppelte oder verbotene Angaben", () => {
    const raw = '<g class="gz-herz"><path transform="translate(11 11) scale(1.25)" d="M0 0L9 9" fill="currentColor"/></g><path class="gz-lauf" d="M1 1L5 5" fill="none" stroke="currentColor" stroke-width="2.5" pathLength="100" stroke-dasharray="42 100"/><g><text transform="translate(3.1 4.2) scale(0.1)" font-size="200" fill="currentColor">A</text></g>';
    for (const s in STILE) { const h = inStyle(raw, s); assert.ok(!/NaN|undefined| style=|\/ /.test(h), s); for (const t of h.match(/<[a-z][^>]*>/gi)) { const n = [...t.matchAll(/ ([\w-]+)="/g)].map((m) => m[1]); assert.equal(new Set(n).size, n.length, s + t); } if (s !== "klassisch") assert.ok(h.includes("rz-a") && h.includes("rz-b")); for (const [, id] of h.matchAll(/url\(#(\w+)\)/g)) assert.ok(h.includes(`id="${id}"`), s + id); }
    assert.equal(inStyle("x", "__proto__"), '<g class="gz lebt">x</g>');
});
