// Womit Artemis Musik hört, immer im Browser, nie über das Mikrofon: Freie Musik und Radio liest es aus dem Strom selbst mit.
// Bei YouTube erkennt es das Lied und kennt dann dessen Schläge (takt.js). Bleibt etwas unbekannt, gilt ein eigener Takt, zu jedem Lied ein anderer.
import { beatAnalyser, HOP, loudest, RATE } from "./gehoer.js";
import { beat, shape } from "./pulse.js";
import { Strom } from "./strom.js";
import { place, Takt } from "./takt.js";

const FEED = 130, LONG = 720, BIG = 20e6, thrifty = () => Boolean(navigator.connection && navigator.connection.saveData);
// Verwandelt eine Tondatei in 16 000 Werte je Sekunde, beide Seiten zusammen
let room = null;
export async function decode(data) { room = room || new OfflineAudioContext(1, 1, RATE); const b = await room.decodeAudioData(data), x = b.getChannelData(0); if (b.numberOfChannels > 1) { const y = b.getChannelData(1); for (let i = 0; i < x.length; i++) x[i] = (x[i] + y[i]) / 2; } return x; }

export class Ohr {
    // tools: { player, cfg() Gehör: "aus" oder "lied" }
    constructor(tools) {
        Object.assign(this, tools, { got: null, n: 0, id: 0, used: 0, song: null, air: null, deaf: new Set(), tries: 0, clock: { t: -1, z: 0, s: 0 }, takt: new Takt(undefined, decode) });
        // Wann der Sender zu spielen begann, daran richtet sich das Mitlesen aus
        if (this.player.audio && this.player.audio.addEventListener) this.player.audio.addEventListener("loadstart", () => { this.born = performance.now(); this.tries = 0; this.shut(); });
        if (typeof setInterval === "function" && typeof document !== "undefined") { setInterval(() => this.watch(), 500); document.addEventListener("visibilitychange", () => { if (document.hidden) this.shut(); }); }
    }
    fresh(top) { this.ear = beatAnalyser(() => Boolean(this.player.now) && this.player.now.art === "radio", top); this.got = null; this.heardAt = 0; }
    take(x, now) { const r = this.ear(x); if (r.s) this.n++; this.id++; if (r.loud) this.heardAt = now; this.got = { ...r, real: true, late: 0.05, id: this.id, n: this.n, v: r.v.map((y) => y / 100), bass: r.b / 100 }; }
    // Was ist gerade zu hören? Wer das Musikbild oder das Auge zeichnet, fragt hier nach.
    read(z = performance.now()) {
        const p = this.player, n = p.now; if (!n || !p.playing) return this.made(z, "");
        this.used = z; if (this.cfg() !== "aus") { if ((n.art === "frei" ? this.file(n, z) : n.art === "radio" && this.radio(n, z)) && this.got) return this.got; if (n.art === "lied" || n.art === "liste") { const x = this.tube(z); if (x) return x; } }
        return this.made(z, p.title ? p.title.titel : "");
    }
    // Der erfundene Takt: sanft bis mittel, denn wie wild das Lied wirklich ist, weiß es nicht
    made(z, song) { const s = z / 1000, b = beat(song, s); return { real: false, late: 0, id: z, n: b.n, v: b.v, bass: b.bass, s: 0, w: 32 + 14 * Math.sin(s / 9), g: 0, p: b.len, h: b.at, q: 50, r: 0, loud: true }; }

    // Freie Musik: Die Datei wird ein zweites Mal geholt und still mitgelesen. Am Abspielen ändert sich dadurch nichts.
    file(n, z) {
        const a = this.player.audio, s = this.song;
        if (!s || s.url !== n.url) { if (a.currentTime > 2) this.load(n.url, a.duration); return false; }
        if (!s.pcm) return false;
        const goal = Math.floor((a.currentTime * RATE) / HOP); let k = goal - s.at;
        // Gesprungen: Die sechs Sekunden davor nachholen, dann kennt es den Takt gleich wieder
        if (k > FEED || k < -2) { this.fresh(s.top); s.at = Math.max(0, goal - FEED + 10); k = goal - s.at; }
        for (; k > 0; k--, s.at++) { const x = s.pcm.subarray(s.at * HOP, (s.at + 1) * HOP); if (x.length === HOP) this.take(x, z); }
        if (this.got) this.got.late = a.currentTime - (s.at * HOP) / RATE + 0.02;
        return true;
    }
    async load(url, long) {
        if (this.song) this.song.stop.abort(); const stop = new AbortController(), s = (this.song = { url, stop, pcm: null, at: -1e9 });
        if (long > LONG || thrifty()) return;
        try {
            const r = await fetch(url, { signal: stop.signal, referrerPolicy: "no-referrer" }); if (!r.ok || Number(r.headers.get("content-length")) > BIG) { stop.abort(); return; }
            const x = await decode(await r.arrayBuffer()); if (this.song !== s) return;
            s.top = loudest(x); s.at = -1e9; s.pcm = x;
        } catch (e) { if (e.name !== "AbortError") console.warn("Dieses Lied kann ich nicht mithören.", e.message); }
    }

    // Radio: Der Strom kommt ein zweites Mal, aber nur, solange das Musikbild zu sehen ist
    radio(n, z) {
        const a = this.player.audio; let s = this.air; if (this.deaf.has(n.url) || thrifty()) return false;
        if (s && s.url !== n.url) { this.shut(); s = null; }
        if (s && s.over && !s.hops.length) { if (s.bad || ++this.tries > 3) this.deaf.add(n.url); this.shut(); this.retry = z + 4000; return false; }
        if (!s) { if (z < (this.retry || 0) || !(a.currentTime > 0)) return false; this.fresh(); this.air = new Strom(n.url, decode); return false; }
        // Beide Verbindungen bekommen vom Sender denselben Vorlauf. Der Abstand der Starts sagt, welche Stelle gerade zu hören ist.
        const pos = a.currentTime - (s.at - (this.born || s.at)) / 1000, goal = Math.floor((pos * RATE) / HOP), l = s.take(goal); for (const x of l) this.take(x, z); if (l.length) this.tries = 0;
        if (this.got) this.got.late = Math.max(0, pos - (s.first * HOP) / RATE) + 0.02; return Boolean(this.got) && this.got.late < 1.5;
    }

    // YouTube: Die Stelle im Lied kommt vom Player, ein paarmal je Sekunde. Dazwischen läuft die Uhr weiter.
    tube(z) {
        const p = this.player, t = p.title, c = this.clock, d = p.time > 1 && t ? this.takt.of(t.titel, t.wer, p.length) : null;
        c.s += Math.min(0.5, (z - c.z) / 1000); c.z = z; if (p.time !== c.t) { const e = p.time - c.s; c.s += Math.abs(e) > 0.4 ? e : e * 0.15; c.t = p.time; c.seen = z; } if (!d || z - c.seen > 8000) return null;
        const o = place(d, c.s), v = shape(o.n, o.at, o.len, c.s, 3), soft = d.beats && (o.n < 8 || o.n > d.beats.length - 6) ? 0.7 : 1; if (o.n !== this.hit) { this.hit = o.n; this.n++; }
        // Wie laut eine einzelne Stelle ist, weiß es hier nicht. Alle 16 Schläge wird es deshalb nur etwas ruhiger oder wilder.
        return { real: true, late: 0, id: z, n: this.n, v: v.v, bass: v.bass, s: 0, w: Math.max(0, Math.min(100, (d.w + 9 * Math.sin(Math.floor(o.n / 16) * 2.4)) * soft)), g: d.g, p: o.len, h: o.at, q: 60, r: 0, loud: true };
    }

    // Räumt auf, sobald nichts mehr zu sehen oder zu hören ist
    watch() { const p = this.player, n = p.now; if (this.song && (!n || n.url !== this.song.url)) { this.song.stop.abort(); this.song = null; } if (this.air && (!n || n.url !== this.air.url || !p.playing || performance.now() - this.used > 2500)) this.shut(); }
    shut() { if (this.air) { this.air.close(); this.air = null; this.got = null; } }
}
