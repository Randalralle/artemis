// Liest einen Radiosender still mit: Der Strom kommt in kleinen Paketen an und wird sekundenweise in Töne verwandelt.
// Kennt MP3 und AAC, so senden fast alle. Erlaubt ein Sender das Mitlesen nicht, bleibt es beim eigenen Takt.
import { HOP, RATE } from "./gehoer.js";
const V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160], MP3 = [44100, 48000, 32000], AAC = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
// Ein Paket an der Stelle i: { size, sec, art } oder null
export function frame(b, i) {
    if (i + 7 > b.length || b[i] !== 255 || (b[i + 1] & 0xe0) !== 0xe0) return null; const x = b[i + 1], y = b[i + 2];
    if ((x & 0xf6) === 0xf0) { const sr = AAC[(y >> 2) & 15], size = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); return sr && size > 7 ? { size, sec: (1024 * ((b[i + 6] & 3) + 1)) / sr, art: "aac" } : null; }
    const v = (x >> 3) & 3, sr = MP3[(y >> 2) & 3], kbit = (v === 3 ? V1 : V2)[y >> 4]; if (v === 1 || ((x >> 1) & 3) !== 1 || !sr || !kbit) return null;
    const rate = v === 3 ? sr : v === 2 ? sr / 2 : sr / 4; return { size: Math.floor(((v === 3 ? 144 : 72) * kbit * 1000) / rate) + ((y >> 1) & 1), sec: (v === 3 ? 1152 : 576) / rate, art: "mp3" };
}
// Zerlegt, was da ist, in ganze Pakete. Mitten im Strom zählt eine Stelle erst, wenn auch das nächste Paket passt.
export function frames(b) {
    const out = []; let i = 0, sure = false;
    while (i + 7 <= b.length) { const f = frame(b, i); if (!f) { i++; sure = false; continue; } if (i + f.size + 7 > b.length) break; const n = frame(b, i + f.size); if (!sure && (!n || n.art !== f.art)) { i++; continue; } sure = true; out.push({ ...f, data: b.subarray(i, i + f.size) }); i += f.size; }
    return [out, b.slice(i)];
}
const join = (l) => { const out = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { out.set(x, i); i += x.length; } return out; }, PRE = 10;

export class Strom {
    // decode(bytes) liefert Töne mit 16 000 Werten je Sekunde. at: wann die Verbindung begann.
    constructor(url, decode, at = performance.now()) { Object.assign(this, { url, decode, at, hops: [], first: 0, sec: 0, done: 0, left: new Float32Array(0), bad: false, over: false, stop: new AbortController() }); this.job = this.run(); }
    async run() {
        let any = false;
        try {
            const r = await fetch(this.url, { signal: this.stop.signal, referrerPolicy: "no-referrer", credentials: "omit", cache: "no-store" }); if (!r.ok || !r.body) throw new Error("Status " + r.status);
            const read = r.body.getReader(); let rest = new Uint8Array(0), wait = [], old = [], none = 0;
            for (;;) {
                const { value, done } = await read.read(); if (done) break;
                const [l, left] = frames(join([rest, value])); rest = left; wait.push(...l); if (!any && !l.length && (none += value.length) > 60000) throw new Error("unbekanntes Format");
                while (wait.reduce((n, x) => n + x.sec, 0) >= 1) { let n = 0, s = 0; while (s < 1) s += wait[n++].sec; const part = wait.splice(0, n); await this.put(old, part, s); any = true;
                    // Mehr als eine halbe Minute im Voraus braucht es nie, dann liest es erst später weiter
                    while (this.hops.length > 600 && !this.stop.signal.aborted) await new Promise((r) => setTimeout(r, 300));
                    old = [...old, ...part].slice(-PRE); }
            }
            this.over = true;
        } catch (e) { if (e.name !== "AbortError") { this.over = true; this.bad = !any; if (!any) console.warn("Diesen Sender kann ich nicht mithören.", e.message); } }
        finally { this.stop.abort(); }
    }
    // Die Pakete davor laufen mit an, damit der Anfang sauber klingt. Gezählt wird nur das Neue.
    async put(old, part, s) {
        const x = await this.decode(join([...old, ...part].map((f) => f.data)).buffer), was = Math.round(this.sec * RATE); this.sec += s; const want = Math.round(this.sec * RATE) - was, y = new Float32Array(want), t = x.subarray(Math.max(0, x.length - want)); y.set(t, want - t.length);
        const all = new Float32Array(this.left.length + want); all.set(this.left); all.set(y, this.left.length); let i = 0; for (; i + HOP <= all.length; i += HOP) this.hops.push(all.slice(i, i + HOP)); this.left = all.slice(i);
    }
    // Alles bis zur Stelle goal herausgeben
    take(goal) { const n = Math.max(0, Math.min(this.hops.length, goal - this.first)), l = this.hops.splice(0, n); this.first += n; return l; }
    close() { this.stop.abort(); this.hops = []; }
}
