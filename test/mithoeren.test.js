import test from "node:test";
import assert from "node:assert/strict";
import { frame, frames } from "../js/strom.js";
import { nature, parts, place, Takt } from "../js/takt.js";
import { Ohr } from "../js/ohr.js";

const mp3 = (n) => { const b = new Uint8Array(417 + (n ? 1 : 0)).fill(n); b.set([255, 0xfb, 0x90 | (n ? 2 : 0), 0]); return b; }, cat = (...l) => Uint8Array.from(l.flatMap((x) => [...x]));
test("Radio: Pakete von MP3 und AAC werden erkannt, Bruchstücke warten", () => {
    const f = frame(cat(mp3(0), mp3(0)), 0); assert.equal(f.size, 417); assert.ok(Math.abs(f.sec - 1152 / 44100) < 1e-9); assert.equal(frame(mp3(1), 0).size, 418);
    const all = cat([1, 2, 255, 250, 9], mp3(0), mp3(1), mp3(0), mp3(0)), [a, left] = frames(all.slice(0, 900)); assert.equal(a.length, 2); const [b] = frames(cat(left, all.slice(900), mp3(0))); assert.equal(a.length + b.length, 4);
    const aac = new Uint8Array(200); aac.set([255, 0xf1, 0x50, 0x80, 200 >> 3, (200 & 7) << 5, 0]); const g = frame(aac, 0); assert.equal(g.size, 200); assert.equal(g.art, "aac"); assert.ok(Math.abs(g.sec - 1024 / 44100) < 1e-9);
    assert.equal(frames(new Uint8Array(5000).fill(7))[0].length, 0); assert.equal(frame(Uint8Array.from([255, 0xfb, 0xf0, 0, 0, 0, 0]), 0), null);
});
test("YouTube: Aus dem Titel wird Lied und Name", () => {
    assert.deepEqual(parts("Coldplay - Yellow (Official Video)", "Coldplay"), { wer: "Coldplay", titel: "Yellow" }); assert.deepEqual(parts("Africa", "TOTO - Topic"), { wer: "TOTO", titel: "Africa" });
    assert.deepEqual(parts("Atemlos durch die Nacht [Offizielles Musikvideo] | HD", "Helene Fischer"), { wer: "Helene Fischer", titel: "Atemlos durch die Nacht" }); assert.deepEqual(parts("Levitating - Dua Lipa", "Dua Lipa"), { wer: "Dua Lipa", titel: "Levitating" }); assert.equal(parts("Smells Like Teen Spirit", "NirvanaVEVO").wer, "Nirvana"); assert.equal(parts("X - Lied feat. Y", "Z").titel, "Lied");
    assert.equal(parts("Haus am See (Live)", "Peter Fox").titel, "Haus am See (Live)"); assert.deepEqual(parts("", ""), { wer: "", titel: "" });
});
test("YouTube: Die genau passende Aufnahme liefert die Schläge", async () => {
    const id = (n) => `0000000${n}-1111-2222-3333-444444444444`, beats = Array.from({ length: 300 }, (_, i) => 0.4 + i * 0.6 + (i % 2) * 0.01), low = (l, bpm) => ({ 0: { metadata: { audio_properties: { length: l } }, rhythm: { bpm, danceability: 1.4, onset_rate: 5 }, lowlevel: { average_loudness: 0.9 } } }), asked = [];
    const get = async (u) => { asked.push(u); const o = u.includes("musicbrainz") ? { recordings: [{ id: id(1), length: 250000 }, { id: id(2), length: 200500 }, { id: "kaputt" }] } : u.includes("recording_ids") ? { [id(1)]: low(250, 90), [id(2)]: low(201, 100) } : { rhythm: { beats_position: beats } }; return { ok: true, json: async () => o }; };
    const t = new Takt(get); t.pause = 1; assert.equal(t.of("Wer - Lied", "Wer", 200), null); await t.last; const d = t.of("Wer - Lied", "Wer", 200); assert.ok(asked.at(-1).includes(id(2))); assert.equal(d.beats.length, 300); assert.ok(d.w > 60 && d.g > 50); assert.equal(asked.length, 3); t.of("Wer - Lied", "Wer", 200); assert.equal(asked.length, 3);
    const o = place(d, 0.4 + 6 + 0.3); assert.equal(o.n, 10); assert.ok(Math.abs(o.at - 0.5) < 0.03 && Math.abs(o.len - 0.6) < 0.01); assert.equal(place(d, 0.1).n, -1); assert.ok(place(d, 500).n > 300);
    const far = new Takt(get); await assert.doesNotReject(far.known({ titel: "Lied", wer: "Wer" }, 150).then((x) => { assert.equal(x.beats, null); assert.ok(Math.abs(x.p - 0.6) < 0.01); }));
    // Nicht erreichbar: später noch einmal
    const off = new Takt(async () => { throw new Error("netz"); }); off.pause = 1; const w = console.warn; console.warn = () => {}; off.of("A", "B", 100); await off.last; await new Promise((r) => setTimeout(r, 10)); console.warn = w; assert.equal(off.songs.size, 0);
    assert.ok(nature({ onset_rate: 2, bpm: 70, danceability: 1 }, 0.3).w < 20 && nature({ onset_rate: 5.5, bpm: 150, danceability: 1 }, 0.95).w > 90);
});
test("YouTube: Das Auge folgt der Stelle im Lied, ohne Treffer gilt der eigene Takt", () => {
    const p = { now: { art: "lied" }, playing: true, time: 10, length: 200, title: { titel: "L", wer: "W" } }, o = new Ohr({ player: p, cfg: () => "lied" }); o.takt = { of: () => ({ w: 60, g: 0, p: 0.5, beats: null }) };
    o.read(1000); const a = o.read(1000), b = o.read(1250); assert.equal(a.real, true); assert.ok(Math.abs(a.h) < 1e-6 && Math.abs(b.h - 0.5) < 1e-6); p.time = 60.25; assert.ok(Math.abs(o.read(1260).h - 0.5) < 1e-6);
    o.takt = { of: () => null }; assert.equal(o.read(1300).real, false); o.cfg = () => "aus"; assert.equal(o.read(1400).real, false); p.playing = false; assert.equal(o.read(1500).real, false);
});
test("Radio: Ein großer Vorrat wird der Reihe nach gehört, nichts fällt weg", async () => {
    const all = cat(...Array.from({ length: 1700 }, () => mp3(0))), old = globalThis.fetch; let n = 0; globalThis.fetch = async () => new Response(all);
    const s = new (await import("../js/strom.js")).Strom("https://x.example/a", async () => { n++; return new Float32Array(40000).fill(0.5); }, 0); globalThis.fetch = old;
    await new Promise((r) => setTimeout(r, 200)); assert.ok(s.hops.length > 600 && s.hops.length < 650, String(s.hops.length)); assert.equal(s.first, 0); assert.equal(s.take(100).length, 100); assert.equal(s.first, 100); assert.equal(s.take(50).length, 0); assert.equal(s.hops[0].length, 800);
    s.take(1e9); await new Promise((r) => setTimeout(r, 500)); s.take(1e9); await s.job; assert.equal(s.over, true); assert.equal(s.bad, false); s.close();
});
