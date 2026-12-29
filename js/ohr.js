// Womit Artemis Musik hört. Freie Musik liest es aus der Datei mit, alles andere nur auf Wunsch über das Mikrofon.
// YouTube und Radio darf eine Webseite nicht mithören. Ohne Mikrofon gilt dort ein eigener Takt, zu jedem Lied ein anderer.
import { beatAnalyser, HOP, loudest, RATE } from "./gehoer.js";
import { beat } from "./pulse.js";

const FEED = 130, LONG = 720, BIG = 20e6;
// Verringert auf 16 000 Werte je Sekunde. Gemittelt wird über die ganze Lücke, damit hohe Töne nicht falsch auftauchen.
export function thin(x, rate, rest) {
    const all = rest && rest.length ? Float32Array.from([...rest, ...x]) : x, k = rate / RATE, n = Math.floor(all.length / k), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = Math.floor(i * k), b = Math.max(a + 1, Math.floor((i + 1) * k)); let s = 0; for (let j = a; j < b; j++) s += all[j]; out[i] = s / (b - a); }
    return [out, all.slice(Math.floor(n * k))];
}

export class Ohr {
    // tools: { player, cfg() Gehör: "aus", "lied" oder "mikro", free() Mikrofon frei?, toast }
    constructor(tools) { Object.assign(this, tools, { got: null, n: 0, id: 0, used: 0, song: null, mic: null, no: false }); if (typeof setInterval === "function" && typeof document !== "undefined") { setInterval(() => this.watch(), 500); document.addEventListener("visibilitychange", () => { if (document.hidden) this.shut(); }); } }
    fresh(top) { this.ear = beatAnalyser(() => Boolean(this.player.now) && this.player.now.art === "radio", top); this.got = null; this.heardAt = 0; }
    take(x, now) { const r = this.ear(x); if (r.s) this.n++; this.id++; if (r.loud) this.heardAt = now; this.got = { ...r, real: true, late: 0.05, id: this.id, n: this.n, v: r.v.map((y) => y / 100), bass: r.b / 100 }; }
    // Was ist gerade zu hören? Wer das Musikbild oder das Auge zeichnet, fragt hier nach.
    read(z = performance.now()) {
        const p = this.player, n = p.now; if (!n || !p.playing) return this.made(z, "");
        this.used = z; const real = this.cfg() === "aus" ? false : n.art === "frei" ? this.file(n, z) : this.mic && this.mic.ready && this.room(z);
        return real && this.got ? this.got : this.made(z, p.title ? p.title.titel : "");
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
        if (long > LONG || (navigator.connection && navigator.connection.saveData)) return;
        try {
            const r = await fetch(url, { signal: stop.signal, referrerPolicy: "no-referrer" }); if (!r.ok || Number(r.headers.get("content-length")) > BIG) { stop.abort(); return; }
            const b = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await r.arrayBuffer()); if (this.song !== s) return;
            const x = b.getChannelData(0); if (b.numberOfChannels > 1) { const y = b.getChannelData(1); for (let i = 0; i < x.length; i++) x[i] = (x[i] + y[i]) / 2; }
            s.top = loudest(x); s.at = -1e9; s.pcm = x;
        } catch (e) { if (e.name !== "AbortError") console.warn("Dieses Lied kann ich nicht mithören.", e.message); }
    }

    // Über das Mikrofon: nur auf Wunsch, nur solange Musik läuft und das Bild zu sehen ist. Der Ton bleibt im Gerät und wird sofort vergessen.
    watch() {
        const p = this.player, n = p.now, want = this.cfg() === "mikro" && !this.no && n && n.art !== "frei" && !document.hidden && this.free() && performance.now() - this.used < 2500;
        if (this.song && (!n || n.url !== this.song.url)) { this.song.stop.abort(); this.song = null; }
        // Hält das Gerät die Musik an, weil das Mikrofon aufgeht, ist Musik wichtiger
        if (this.mic && !p.playing && !p.asked && performance.now() - this.mic.since < 3500 && this.free()) { this.no = true; this.shut(); p.toggle(true); this.toast("Dein Gerät hält die Musik an, sobald ich mithöre. Ich lasse das Mikrofon deshalb aus."); return; }
        if (want && p.playing && !this.mic) this.open(); else if (!want && this.mic) this.shut();
    }
    async open() {
        const m = (this.mic = { since: performance.now(), ready: false, rest: null, left: [] }), way = (t) => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) { /* kennt nicht jeder Browser */ } };
        m.close = () => { m.closed = true; if (m.stream) m.stream.getTracks().forEach((t) => t.stop()); if (m.ctx) m.ctx.close().catch(() => {}); way("auto"); };
        try {
            if (!navigator.mediaDevices) throw new Error("kein Mikrofon");
            way("play-and-record"); m.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (m.closed) return m.close();
            m.since = performance.now(); m.ctx = new AudioContext(); m.ctx.resume().catch(() => {}); m.an = m.ctx.createAnalyser(); m.an.fftSize = 16384; m.ctx.createMediaStreamSource(m.stream).connect(m.an); m.buf = new Float32Array(16384); m.time = m.ctx.currentTime; this.fresh(); m.ready = true;
        } catch (e) { m.close(); if (this.mic === m) this.mic = null; if (!m.closedByUs) { this.no = true; this.toast("Ich darf das Mikrofon nicht benutzen. Ich tanze zu meinem eigenen Takt."); } }
    }
    room(z) {
        const m = this.mic, t = m.ctx.currentTime, rate = m.ctx.sampleRate, n = Math.min(m.buf.length, Math.round((t - m.time) * rate));
        if (n > rate / 100) {
            m.time = t; m.an.getFloatTimeDomainData(m.buf); const [x, left] = thin(m.buf.subarray(m.buf.length - n), rate, m.left); m.left = left; const all = new Float32Array((m.rest ? m.rest.length : 0) + x.length); if (m.rest) all.set(m.rest); all.set(x, all.length - x.length); let i = 0;
            for (; i + HOP <= all.length; i += HOP) { const y = all.subarray(i, i + HOP), loud = Math.sqrt(y.reduce((a, b) => a + b * b, 0) / HOP); this.take(loud < 0.0012 ? new Float32Array(HOP) : y, z); } m.rest = all.slice(i);
        }
        // Hört es nichts, etwa weil Kopfhörer dran sind, gilt der eigene Takt
        return z - this.heardAt < 6000;
    }
    // Gibt das Mikrofon frei, zum Beispiel zum Sprechen
    shut() { if (this.mic) { this.mic.closedByUs = true; this.mic.close(); this.mic = null; } }
}
