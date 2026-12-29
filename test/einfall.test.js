import test from "node:test";
import assert from "node:assert/strict";
import { Bremse, Einfall, pickPlay, PLAYS } from "../js/einfall.js";
import { eyeCfg, shaped } from "../js/auge.js";
globalThis.document ||= { createElement: () => ({}) };
const thing = () => { const k = new Set(); return { kids: 0, style: {}, dataset: {}, set className(v) { k.clear(); if (v) k.add(v); }, get className() { return [...k].join(" "); }, classList: { add: (x) => k.add(x), toggle: (x, on) => (on ? k.add(x) : k.delete(x)) }, replaceChildren(...l) { this.kids = l.length; }, querySelectorAll: () => [], querySelector: () => ({}) }; };
test("Jeder Einfall läuft zu Ende, bleibt im Rahmen und räumt auf", () => {
    const W = 390, B = 700, R = 90;
    for (const art of Object.keys(PLAYS)) for (const side of [-1, 1]) for (const [x, y] of [[195, 160], [195, 600]]) for (const moves of [true, false]) {
        if (!moves && PLAYS[art][1]) continue; const glad = [], eye = { m: { zu: 0, zuQ: 0, blinz: 0, uhr: 0, naechsterBlinz: 0, blickZiel: [0, 0] }, pos: { x, y, r: R }, vx: 0, vy: 0, hop: 0, feel: (m) => glad.push(m) }, d = thing(), e = new Einfall(eye, d, art); e.side = side; let n = 0;
        while (!e.over && n++ < 2000) {
            const Z = e.step(1 / 60, { x, y, r: R }, W, B, moves), p = eye.pos; eye.m.uhr += 1 / 60; for (const v of [Z.x, Z.y, Z.r, p.x, p.y, ...eye.m.blickZiel, eye.m.zu, ...(e.shape || [])]) assert.ok(Number.isFinite(v), `${art} ${v}`);
            if (!e.path) { eye.vx += ((Z.x - p.x) * Z.far - eye.vx * Z.calm) / 60; eye.vy += ((Z.y - p.y) * Z.far - eye.vy * Z.calm) / 60; p.x += eye.vx / 60; p.y += eye.vy / 60; }
            assert.ok(p.y > -R * 1.2 && p.y < B + R * 0.4, `${art} y ${p.y}`); if (art !== "verstecken") assert.ok(p.x > 0 && p.x < W, `${art} x ${p.x}`); assert.ok(eye.m.zu >= 0 && eye.m.zu <= 1);
        }
        assert.ok(e.over && e.t < 16, art); e.end(); assert.deepEqual([eye.m.zu, d.style.opacity, d.className, d.kids, d.dataset.art], [0, "0", "", 0, undefined]); if (art === "kullern") assert.ok(Math.abs(e.shape[0] / (Math.PI * 2) - Math.round(e.shape[0] / (Math.PI * 2))) < 0.02, "steht wieder gerade");
    }
});
test("Auswahl: erst alle, dann von vorn, passend zu Laune, Zeit und Einstellung", () => {
    const c = eyeCfg({}), all = Object.keys(PLAYS), l = all.map(() => pickPlay(c, "ruhig")); assert.deepEqual([...l].sort(), [...all].sort()); assert.notEqual(pickPlay(c, "ruhig"), l.at(-1));
    assert.equal(pickPlay(c, "schlaf"), ""); for (let i = 0; i < 20; i++) { assert.ok(["einnicken", "niesen"].includes(pickPlay(c, "muede"))); assert.equal(pickPlay({ ...c, spiel: "aus" }, "froh"), "funke"); assert.equal(PLAYS[pickPlay({ ...c, tempo: "aus" }, "froh")][1], 0); assert.ok(PLAYS[pickPlay(c, "froh", 7)][0] <= 7); } assert.equal(pickPlay({ ...c, spiel: "aus", funke: false }, "froh"), "");
    assert.deepEqual([c.spiel, eyeCfg({ groesse: 40 }).groesse], ["normal", 40]); assert.equal(shaped(null, 1), "scale(1.0000,1.0000)");
});
test("Notbremse: einfacher zeichnen, später wieder schön, beim Rückfall doppelt so lange warten", () => {
    const b = new Bremse(); let t = 1e6; const run = (ms, n) => { let hit = false; for (let i = 0; i < n; i++) hit = b.add(ms, false, (t += 33)) || hit; return hit; };
    assert.equal(run(5, 100), false); assert.ok(run(24, 100)); assert.equal(b.level(false), 1); assert.ok(run(10, 700)); assert.equal(b.level(false), 0); run(24, 100); assert.equal(b.level(false), 1); assert.equal(b.pause, 40); assert.equal(b.level(true), 2);
});
