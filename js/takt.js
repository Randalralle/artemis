// Den Ton von YouTube gibt der Browser keiner Webseite heraus. Deshalb erkennt Artemis das Lied und holt sich dessen gemessene Schläge:
// MusicBrainz kennt die Aufnahme, AcousticBrainz jeden Schlag darin. Fehlt ein Lied dort, misst es das Tempo an der kurzen Hörprobe von Apple.
import { proben } from "./hoerprobe.js";
import { beatAnalyser, HOP, loudest } from "./gehoer.js";
const MB = "https://musicbrainz.org/ws/2/recording", AB = "https://acousticbrainz.org/api/v1", NEAR = 4;
const lim = (x) => Math.max(0, Math.min(1, x)), wait = (ms) => new Promise((r) => setTimeout(r, ms)), plain = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
// Aus „Wer - Lied (Official Video) [HD]“ wird { wer, titel }
export function parts(titel, wer) {
    let t = String(titel || "").replace(/[([{][^)\]}]*\b(official|offiziell\w*|video\w*|audio|lyrics?|visuali[sz]er|hd|hq|4k|remaster\w*|clip|songtext|mv|feat\.?|ft\.?|explicit|full)\b[^)\]}]*[)\]}]/gi, " ").replace(/\s[|•].*$/, "").replace(/\b(official (music )?(video|audio)|offizielles (musik)?video|lyric video|with lyrics)\b/gi, " ").replace(/\s(feat|ft|featuring)\.?\s.*$/i, " "), w = String(wer || "").replace(/ - Topic$/i, "").replace(/\s*(VEVO|Official|Offiziell|TV|Channel)$/i, "").replace(/([a-zäöü])([A-Z])/g, (m, a, b) => (/VEVO$/i.test(wer || "") ? `${a} ${b}` : m));
    const cut = /^(.+?)\s+[-–—]\s+(.+)$/.exec(t.trim()); if (cut) { if (plain(cut[2]) === plain(w)) t = cut[1]; else { w = cut[1]; t = cut[2]; } }
    const tidy = (x) => x.replace(/["“”„]/g, "").replace(/\s+/g, " ").replace(/^[\s\-–:]+|[\s\-–:]+$/g, "").trim(); return { wer: tidy(w).replace(/\s*(,|&| x | feat).*$/i, ""), titel: tidy(t) };
}
// Wie wild ein Lied ist und wie sehr es zum Nicken einlädt, geschätzt aus den Messwerten
export const nature = (r, loud = 0.7) => { const w = 14 + 44 * lim((r.onset_rate - 2) / 3.4) + 16 * lim((loud - 0.35) / 0.5) + 22 * lim((r.bpm - 80) / 60); return { w: Math.round(w), g: Math.round(100 * lim((r.danceability - 1.05) / 0.45) * (w > 85 ? 0.5 : 1)) }; };
export class Takt {
    constructor(get = (u, o) => fetch(u, o), decode = null) { Object.assign(this, { get, decode, songs: new Map() }); }
    // Was über das Lied bekannt ist, oder null, solange es sucht oder nichts gefunden hat
    of(titel, wer, long) {
        const key = `${plain(wer)}|${plain(titel)}|${Math.round(long)}`, e = this.songs.get(key); if (e) return e.data; if (this.busy || !titel || !(long > 20)) return null;
        const n = { data: null }; this.songs.set(key, n); if (this.songs.size > 40) this.songs.delete(this.songs.keys().next().value);
        this.busy = true; this.last = this.find(titel, wer, long).then((d) => { n.data = d; }).catch((e) => { console.warn("Zu diesem Lied habe ich gerade keinen Takt gefunden.", e.message); setTimeout(() => this.songs.delete(key), this.pause || 30000); }).finally(() => { this.busy = false; }); return null;
    }
    async json(u) {
        for (let i = 0; i < 4; i++) { const r = await this.get(u, { referrerPolicy: "no-referrer", credentials: "omit", signal: AbortSignal.timeout(15000) }); if (r.ok) return r.json(); if (r.status !== 503 && r.status !== 429) throw new Error("Status " + r.status); await wait((this.pause || 1500) * 2 ** i); }
        throw new Error("überlastet");
    }
    async find(titel, wer, long) {
        const p = parts(titel, wer); let lost = null, d = await this.known(p, long).catch((e) => { lost = e; return null; }); if (!d) d = await this.sample(p).catch((e) => { lost = lost || e; return null; });
        // War nur gerade niemand erreichbar, versucht es das Lied später noch einmal
        if (!d && lost) throw lost; return d;
    }
    async known(p, long) {
        const q = (x) => `"${x.replace(/[\\"]/g, " ")}"`, ask = async (t, w) => ((await this.json(`${MB}?${new URLSearchParams({ query: `recording:${q(t)}${w ? ` AND artist:${q(w)}` : ""}`, fmt: "json", limit: "50" })}`)).recordings || []);
        if (!p.titel || !p.wer) return null; let l = await ask(p.titel, p.wer);
        // Manche schreiben erst das Lied und dann, von wem es ist
        if (!l.length) { await wait(this.pause || 1100); l = await ask(p.wer, p.titel); }
        // Zuerst, was genauso lang ist wie das, was gerade läuft
        const far = (x) => (x.length ? Math.abs(x.length / 1000 - long) : 30), ids = l.sort((a, b) => far(a) - far(b)).slice(0, 25).map((x) => x.id).filter((x) => /^[0-9a-f-]{36}$/.test(x)); if (!ids.length) return null;
        const all = await this.json(`${AB}/low-level?recording_ids=${ids.join(";")}&features=rhythm.bpm;metadata.audio_properties.length;lowlevel.average_loudness;rhythm.danceability;rhythm.onset_rate`), hits = Object.entries(all).filter(([k, x]) => ids.includes(k) && x && x["0"] && x["0"].rhythm && x["0"].rhythm.bpm > 30).map(([k, x]) => ({ id: k, far: Math.abs(x["0"].metadata.audio_properties.length - long), r: x["0"].rhythm, loud: (x["0"].lowlevel || {}).average_loudness })).sort((a, b) => a.far - b.far); if (!hits.length) return null;
        const h = hits[0], base = { ...nature(h.r, h.loud), p: 60 / h.r.bpm, beats: null }; if (h.far > NEAR) return base;
        const full = await this.json(`${AB}/${h.id}/low-level`).catch(() => null), b = full && full.rhythm && full.rhythm.beats_position; return Array.isArray(b) && b.length > 16 && b.every((x, i) => Number.isFinite(x) && (!i || x > b[i - 1])) ? { ...base, beats: b } : base;
    }
    // Eine halbe Minute Hörprobe reicht für Tempo und Wucht, nur nicht für die genaue Stelle im Lied
    async sample(p) {
        if (!this.decode) return null; const r = (await proben({ term: `${p.wer} ${p.titel}`, limit: 10 }, (u) => this.get(u, { referrerPolicy: "no-referrer", credentials: "omit", signal: AbortSignal.timeout(15000) }))).results, a = plain(p.wer), t = plain(p.titel), hit = r.find((x) => /^https:\/\/[\w.-]+\.apple\.com\//.test(x.previewUrl || "") && plain(x.artistName).includes(a) && (plain(x.trackName).includes(t) || t.includes(plain(x.trackName)))); if (!hit) return null;
        const f = await this.get(hit.previewUrl, { referrerPolicy: "no-referrer", credentials: "omit", signal: AbortSignal.timeout(20000) }); if (!f.ok) return null; const x = await this.decode(await f.arrayBuffer()), ear = beatAnalyser(() => false, loudest(x)), w = [], g = []; let last = null;
        for (let i = 0; i + HOP <= x.length; i += HOP) { const m = ear(x.subarray(i, i + HOP)); if (m.loud) { w.push(m.w); g.push(m.g); if (m.p) last = m; } if (i % (HOP * 60) === 0) await wait(0); }
        const mid = (l) => l.reduce((n, y) => n + y, 0) / Math.max(1, l.length); return last && last.q > 14 ? { w: Math.round(mid(w)), g: Math.round(mid(g)), p: last.p, beats: null } : null;
    }
}
// Wo im Takt das Lied an der Stelle s ist: { n Schlag, at 0 bis 1, len Sekunden je Schlag }
export function place(d, s) {
    const b = d.beats; if (!b) return { n: Math.floor(s / d.p), at: (((s / d.p) % 1) + 1) % 1, len: d.p };
    if (s < b[0] || s >= b.at(-1)) { const o = s < b[0] ? b[0] : b.at(-1), x = (s - o) / d.p; return { n: (s < b[0] ? 0 : b.length - 1) + Math.floor(x), at: ((x % 1) + 1) % 1, len: d.p }; }
    let i = 0, j = b.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (b[m] <= s) i = m; else j = m; }
    const u = Math.max(0, i - 4), v = Math.min(b.length - 1, i + 4); return { n: i, at: (s - b[i]) / (b[i + 1] - b[i]), len: (b[v] - b[u]) / (v - u) };
}
