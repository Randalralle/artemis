import test from "node:test";
import assert from "node:assert/strict";
import { beatAnalyser, HOP, loudest, RATE } from "../js/gehoer.js";
import { Ohr, thin } from "../js/ohr.js";
import { LEVELS, mindOf, spot, STEPS, Tanz } from "../js/tanz.js";
import { beat, pulseCfg } from "../js/pulse.js";
import { eyeCfg } from "../js/auge.js";

let seed = 1; const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
// Bass auf jedem Schlag, Snare auf jedem zweiten, Becken dazwischen
const song = (bpm, sec, vol = () => 1) => Float32Array.from({ length: sec * RATE }, (_, i) => { const t = i / RATE, p = 60 / bpm, b = t / p, f = (b % 1) * p, off = ((b + 0.5) % 1) * p; return vol(t) * (0.6 * Math.sin(2 * Math.PI * 50 * f) * Math.exp(-f * 9) + (Math.floor(b) % 2 ? 0.3 * noise() * Math.exp(-f * 22) : 0) + 0.12 * noise() * Math.exp(-off * 50) + 0.05 * Math.sin(2 * Math.PI * 220 * t)); });
const listen = (ear, x) => { const l = []; for (let i = 0; i + HOP <= x.length; i += HOP) l.push(ear(x.subarray(i, i + HOP))); return l; };

test("Das Gehör findet Tempo, Schlag und Stille", () => {
    for (const bpm of [90, 100, 120, 128, 140]) {
        const l = listen(beatAnalyser(() => false), song(bpm, 16)), m = l.at(-1); assert.ok(Math.abs(60 / m.p - bpm) < 2, `${bpm}: ${60 / m.p}`); assert.ok(m.q > 40);
        const off = l.slice(-60).map((y, i) => { const d = ((l.length - 60 + i + 1) * HOP) / RATE / y.p - y.h; return Math.abs(d - Math.round(d)) * y.p; }).sort((a, b) => a - b)[30]; assert.ok(off < 0.07, `${bpm}: Schlag ${off}`);
    }
    const s = listen(beatAnalyser(() => false), new Float32Array(RATE * 3)); assert.ok(s.every((m) => !m.loud && !m.s));
});
test("Leise Stellen sind ruhiger als laute", () => { const l = listen(beatAnalyser(() => false), song(120, 30, (t) => (t > 12 && t < 20 ? 0.12 : 1))), avg = (a, b) => l.slice(a * 20, b * 20).reduce((s, m) => s + m.w, 0) / ((b - a) * 20); assert.ok(avg(8, 12) > avg(15, 20) + 25); assert.ok(avg(22, 30) > avg(15, 20) + 25);
    // Ein leiser Anfang ist nur dann erkennbar, wenn das ganze Lied bekannt ist
    const x = song(120, 14, (t) => (t < 8 ? 0.1 : 1)), start = (top) => listen(beatAnalyser(() => false, top), x).slice(100, 150).reduce((s, m) => s + m.w, 0) / 50; assert.ok(start(loudest(x)) < start() - 25); });
test("Nur im Radio gilt Gerede als Gerede", () => {
    // Silben unterschiedlicher Länge mit Pausen, mal Stimme, mal Zischen
    seed = 7; const x = new Float32Array(RATE * 20); let i = 0; while (i < x.length) { const len = Math.floor((0.06 + Math.abs(noise()) * 0.2) * RATE), kind = Math.abs(noise()), f = 130 + 60 * noise(); for (let j = 0; j < len && i < x.length; j++, i++) { const env = Math.sin((Math.PI * j) / len); x[i] = kind < 0.55 ? env * 0.3 * [1, 2, 3, 4, 5].reduce((s, k) => s + Math.sin((2 * Math.PI * f * k * j) / RATE) / k, 0) : kind < 0.75 ? env * 0.12 * (noise() - noise()) : 0; } }
    assert.ok(listen(beatAnalyser(() => true), x).some((m) => m.r === 1)); assert.ok(listen(beatAnalyser(() => false), x).every((m) => m.r === 0)); assert.ok(listen(beatAnalyser(() => true), song(120, 20)).every((m) => m.r === 0));
});
test("Alle Schritte bleiben im Rahmen", () => { for (const [k, f] of Object.entries(STEPS)) for (let b = 0; b < 20; b += 0.07) { const x = f(b, 0.68, 0.8, 1); assert.equal(x.length, 7, k); assert.ok(x.every(Number.isFinite), k); assert.ok(Math.hypot(x[0], x[1]) < 1.3 && x[3] > 0.7 && x[3] < 1.4 && x[4] > 0.7 && x[4] < 1.4, k); } assert.ok(LEVELS.flat().every((k) => STEPS[k])); });
const run = (z, sec, m, plays = true, t0 = 0) => { const l = []; for (let i = 0; i < sec * 60; i++) { const t = t0 + i / 60; l.push([z.step(1 / 60, m(t, i), plays, 0.4), z.level, z.ph, z.art]); } return l; };
const made = (w, per = 0.5, x = {}) => (t, i) => ({ id: t, n: Math.floor(t / per), w, g: 0, p: per, h: (t / per) % 1, q: 50, r: 0, late: 0, loud: true, real: true, ...x });
test("Je wilder die Musik, desto wilder der Tanz, und er landet auf dem Schlag", () => {
    const amount = (w) => { const z = new Tanz(), l = run(z, 20, made(w)); return [z.level, l.slice(300).reduce((s, x) => s + Math.abs(x[0][1]) + Math.abs(x[0][0]), 0), z]; }, a = [20, 45, 68, 95].map(amount);
    assert.deepEqual(a.map((x) => x[0]), [0, 1, 2, 3]); assert.ok(a[3][1] > a[0][1] * 1.4);
    for (const [, , z] of a) { const d = z.ph - 20 / 0.5; assert.ok(Math.abs(d - Math.round(d)) < 0.12, String(d)); }
    const z = new Tanz(); run(z, 6, made(20)); assert.ok(run(z, 3, made(95), true, 6).some((x) => x[3] === "ausbruch"));
    assert.equal(run(new Tanz(), 5, made(80, 0.5, { p: 0, q: 0 })).at(-1)[3], "zucken"); assert.match(run(new Tanz(), 12, made(50, 0.6, { g: 100 })).at(-1)[3], /kopfnicken|doppelnicken/);
    const quick = new Tanz(); run(quick, 5, made(90, 0.3)); assert.equal(quick.per, 0.6);
});
test("Ohne Ton, bei Gerede und in der Pause steht es und schaut", () => {
    for (const [x, plays] of [[{ loud: false }, true], [{ r: 1 }, true], [{}, false]]) { const z = new Tanz(); run(z, 4, made(90)); const l = run(z, 5, made(90, 0.5, x), plays, 4); assert.ok(z.looks); assert.ok(l.slice(-60).every((q) => !q[0] || Math.abs(q[0][0]) < 0.02)); assert.equal(mindOf(z, plays), plays ? "neugierig" : "ruhig"); run(z, 3, made(90), true, 9); assert.ok(!z.looks); }
});
test("Freie Lieder liest das Ohr mit, sonst gilt der eigene Takt", () => {
    const player = { now: { art: "frei", url: "x" }, playing: true, title: { titel: "Lied" }, audio: { currentTime: 0 } }; let mode = "lied"; const o = new Ohr({ player, cfg: () => mode, free: () => true, toast() {} });
    assert.equal(o.read(1000).real, false); o.song = { url: "x", pcm: song(120, 30), at: -1e9, stop: new AbortController() }; let m;
    for (const from of [0, 20]) { for (let t = from; t < from + 9; t += 1 / 60) { player.audio.currentTime = t; m = o.read(t * 1000); } assert.ok(m.real && Math.abs(m.p - 0.5) < 0.01); const d = player.audio.currentTime / 0.5 - m.h - m.late / m.p; assert.ok(Math.abs(d - Math.round(d)) < 0.15, String(d)); }
    mode = "aus"; assert.equal(o.read(1).real, false); mode = "lied"; player.now = { art: "lied", id: "y" }; m = o.read(5000); assert.equal(m.real, false); assert.ok(m.w < 50 && m.h >= 0 && m.h < 1);
});
test("Verkleinern, Platz und Einstellungen", () => {
    let rest = [], n = 0; for (let i = 0; i < 10; i++) { const [x, r] = thin(new Float32Array(4410).fill(0.5), 44100, rest); rest = r; n += x.length; assert.ok(x.every((y) => Math.abs(y - 0.5) < 1e-6)); } assert.ok(Math.abs(n - RATE) < 20);
    const s = spot(0.9, true); assert.ok(s.k < 0.8 && s.room > 0 && spot(0.9, false).k === 0.9); assert.equal(eyeCfg({}).tanz, true); assert.equal(eyeCfg({ tanz: false }).tanz, false); assert.equal(pulseCfg({}).gehoer, "lied"); assert.equal(pulseCfg({ gehoer: "x" }).gehoer, "lied"); const b = beat("a", 12.3); assert.ok(b.at >= 0 && b.at < 1 && b.len > 0.4);
});
