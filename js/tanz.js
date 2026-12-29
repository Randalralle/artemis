// Tanzen im Musikkreis, wie auf dem Spiegel. Jede Messung stellt die innere Uhr nach: So landet das Auge auf dem Schlag, statt ihm hinterherzulaufen.
const T = 2 * Math.PI, cos = Math.cos, sin = Math.sin, up = (x, k) => Math.pow(0.5 + 0.5 * cos(x * T), k), side = (n) => (n % 2 ? 1 : -1);
// Die Schritte: b = Schläge seit Beginn, A = Platz im Kreis, h = letzter Schlag (klingt ab), d = seine Seite.
// Ergebnis: x, y (in Kugelradien), Drehung, Breite, Höhe, Blick
const nod = (x) => up(x, 1.6) + 0.22 * Math.pow(0.5 - 0.5 * cos(x * T), 4);
export const STEPS = {
    // sanft
    wiegen: (b, A) => { const c = cos(b * 1.5708); return [A * 0.8 * c, A * 0.2 * (c * c - 0.5), 0.13 * c, 1, 1, 0.55 * c, 0.05]; },
    schweben: (b, A) => { const w = b * 0.7854; return [A * 0.7 * sin(w), -A * 0.45 * cos(w), 0.08 * sin(w), 1, 1, 0.6 * sin(w), -0.35 * cos(w)]; },
    // mittel
    schunkeln: (b, A) => { const c = cos(b * 3.1416); return [A * 0.9 * c, A * 0.35 * (c * c - 0.5), 0.17 * c, 1, 1, 0.5 * c, 0.1]; },
    nicken: (b, A) => { const s = up(b, 1.5); return [0, A * (0.6 * s - 0.25), 0.07 * cos(b * 1.5708), 1, 1 - 0.05 * s, 0.25 * sin(b * 0.7854), 0.85 * s - 0.3]; },
    wippen: (b, A) => { const s = up(b, 2), c = cos(b * 1.5708); return [A * 0.35 * c, A * (0.8 * s - 0.4), 0, 1 + 0.06 * s, 1 - 0.08 * s, 0.35 * c, 0.35 * s]; },
    // schöner Beat: lässig mit dem Kopf nicken. Der Blick geht etwas voraus, weil das Auge ihm nachgleitet
    kopfnicken: (b, A) => { const s = nod(b), q = sin(b * 0.3927); return [A * 0.3 * q, A * (0.95 * s - 0.4), 0.11 * q + 0.03 * cos(b * 3.1416), 1 + 0.04 * s, 1 - 0.07 * s, 0.35 * q, 1.5 * nod(b + 0.14) - 0.55]; },
    doppelnicken: (b, A) => { const f = b % 4, two = f > 2.5 && f < 3.5, s = up(two ? b * 2 : b, 1.6) * (two ? 0.7 : 1), d = side(Math.floor(b / 4)), k = sin(f * 0.7854); return [d * A * 0.35 * k, A * (0.95 * s - 0.4), d * 0.14 * k, 1 + 0.04 * s, 1 - 0.07 * s, d * 0.4 * k, 1.4 * s - 0.5]; },
    // stark
    stampfen: (b, A) => { const s = up(b, 2.5), d = side(Math.floor(b + 0.5)); return [d * A * 0.65 * s, A * (0.95 * s - 0.4), d * 0.2 * s, 1 + 0.12 * s, 1 - 0.14 * s, d * 0.35 * s, 0.5 * s]; },
    huepfen: (b, A) => { const p = b - Math.floor(b), q = up(b, 5), c = cos(b * 1.5708); return [A * 0.35 * c, A * (0.85 - 6.6 * p * (1 - p)) + 0.08 * q, 0, 1 + 0.12 * q, 1 - 0.16 * q, 0.3 * c, 0.4 * q - 0.3]; },
    // Vollgas
    bangen: (b, A) => { const s = up(b, 1.4); return [0, A * (1.7 * s - 0.8), 0.12 * cos(b * 3.1416), 1.04 + 0.12 * s, 1.04 - 0.2 * s, 0, 1.5 * s - 0.6]; },
    pogo: (b, A) => { const n = Math.floor(b), d = side(n), l = sin((b - n) * 3.1416), q = up(b, 4); return [d * A * 0.6 * l, A * (0.9 - 1.9 * l) + 0.1 * q, d * 0.3 * l, 1.03 + 0.17 * q, 1.03 - 0.21 * q, d * 0.4 * l, 0.6 * q - 0.4]; },
    toben: (b, A) => { const s = up(b, 1.5), r = sin(b * 12.5664); return [A * 0.75 * r, A * (1.1 * s - 0.5), 0.17 * r, 1.03 + 0.12 * s, 1.03 - 0.13 * s, 0.3 * r, 0.4 * s]; },
    // Der Einsatz: Es geht los
    ausbruch: (b, A) => { let k = Math.min(1, b / 2); const e = Math.exp(-b * 1.6), s = up(b, 2); k = k * k * (3 - 2 * k); return [0, -A * 0.7 * sin(k * 3.1416) + (b > 2 ? A * (s - 0.4) : 0), k < 1 ? k * T : 0, 1 + 0.3 * e + 0.08 * s, 1 + 0.3 * e - 0.08 * s, 0, 0]; },
    // Kein gleichmäßiger Takt: jeden einzelnen Schlag mitgehen
    zucken: (b, A, h, d) => [d * A * 0.55 * h, A * (1.1 * h - 0.3), d * 0.16 * h, 1 + 0.14 * h, 1 - 0.14 * h, d * 0.3 * h, 0.8 * h - 0.2]
};
export const LEVELS = [["wiegen", "schweben"], ["schunkeln", "nicken", "wippen"], ["stampfen", "huepfen", "bangen"], ["bangen", "pogo", "toben", "stampfen"]];
const HIGH = [0.34, 0.58, 0.78], round = (x) => x - Math.round(x / T) * T, soft = (w) => w * w * (3 - 2 * w), any = (l) => l[Math.floor(Math.random() * l.length)];

export class Tanz {
    constructor() { Object.assign(this, { per: 0.5, ph: 0, fix: 0, art: "", from: 0, till: 0, before: "", level: 0, hit: 0, side: 1, strong: 0, begin: 0, groove: 0, t: 0, takt: -9, sound: -9, id: null, n: null, pose: null, looks: false }); }
    // Eine Messung: Tempo und Schlag stellen die Uhr, die Wucht sagt, wie wild es wird
    hear(m) {
        if (m.id === this.id) return; this.id = m.id; const t = this.t;
        if (this.n !== null && m.n !== this.n) { this.hit = 1; this.side = -this.side; } this.n = m.n;
        if (m.real !== this.real) { this.real = m.real; this.power = undefined; this.sure = false; this.talks = false; this.sound = -9; }
        if (!m.loud) return; const w = m.w / 100, dt = Math.min(0.3, Math.max(0, t - this.sound));
        // Nach einer Pause oder nach dem Reden neu hinhören. Geht es los, ist es sofort dabei. Wird es ruhiger, kommt es langsam herunter.
        if (t - this.sound > 1.2 || (this.talks && !m.r) || this.power === undefined) this.power = w;
        this.talks = Boolean(m.r); this.sound = t; this.groove += (m.g / 100 - this.groove) * (1 - Math.exp(-dt / 1.5)); this.power += (w - this.power) * (1 - Math.exp(-dt / (w > this.power ? 0.18 : 0.8)));
        if (!m.p) return; this.takt = t; this.sure = m.q > (this.sure ? 9 : 14); if (!this.sure) return;
        // Sehr schnelle Musik: Es tanzt auf jeden zweiten Schlag. late sagt, wie alt die Messung schon ist.
        const i = m.p < 0.36 ? 2 : 1, e = this.ph + this.fix - (m.h + m.late / m.p) / i; this.per = m.p * i; this.fix -= (e - Math.round(e * i) / i) * 0.2;
    }
    // Wo es im Tanz gerade ist. Wie wild, bestimmt die Musik: 0 sanft, 1 mittel, 2 stark, 3 Vollgas. Ohne Musik steht es und schaut sich um.
    step(dt, m, plays, room) {
        this.t += dt; if (plays) this.hear(m); const t = this.t, there = t - this.sound < 0.9;
        if (!plays || !there || this.talks) return this.rest(dt, plays && there && this.talks);
        this.looks = false; const W = this.power, firm = t - this.takt < 3 && this.sure, was = Math.floor(this.ph), first = !this.art; let l = this.level, i = this.fix * Math.min(1, dt * 7);
        this.fix -= i; this.ph = Math.max(0, this.ph + dt / this.per + i); this.hit *= Math.exp(-dt * 6.5);
        // Welche Stufe? Kleine Schwankungen ändern nichts
        while (l < 3 && W > HIGH[l] + 0.03) l++; while (l > 0 && W < HIGH[l - 1] - 0.05) l--;
        const wild = l > 1 && !firm;
        if (first || ((Math.floor(this.ph) > was || !firm) && l !== this.level) || wild !== this.wild || this.ph >= this.till) this.next(l, wild, first);
        // Bei Vollgas darf es kurz über den Kreis hinaus
        const A = Math.max(0.05, Math.min(0.68, room + [0, 0, 0.1, 0.28][this.level])), go = (k, from, times) => STEPS[k](Math.max(0, this.ph - from) * times, A, this.hit, this.side), w = Math.min(1, (this.ph - this.change) / (this.level > 1 ? 0.35 : 1)); let x = go(this.art, this.from, this.times);
        if (this.before && w < 1) { const old = go(this.before, this.oldFrom, this.oldTimes), s = soft(Math.max(0, w)); old[2] = round(old[2]); x = x.map((v, k) => old[k] + (v - old[k]) * s); }
        // Auch innerhalb einer Stufe: leiser heißt kleiner
        this.strong += (Math.min(1, 0.5 + W * 0.65) - this.strong) * (1 - Math.exp(-dt * 3)); this.begin = Math.min(1, this.begin + dt * 2.5); i = this.strong * this.begin;
        return (this.pose = x.map((v, k) => (k === 2 && Math.abs(v) > 0.5 ? v : k === 3 || k === 4 ? 1 + (v - 1) * i : v * i)));
    }
    next(l, wild, first) {
        const groove = this.groove > (this.nods ? 0.35 : 0.5) && (l < 3 || this.per > (this.nods ? 0.48 : 0.51)), off = !first && !wild && l === 3 && this.level < 2; let list = wild ? ["zucken"] : LEVELS[l];
        // Schöner Beat: Kopfnicken. Schneller Beat mit Vollgas bleibt Toben, bei gemütlichem Vollgas mischt sich Stampfen dazu
        this.nods = l > 0 && !wild && groove; if (this.nods) list = l > 2 ? ["kopfnicken", "doppelnicken", "stampfen"] : ["kopfnicken", "doppelnicken"]; if (off) list = ["ausbruch"];
        const art = any(list.length > 1 ? list.filter((x) => x !== this.art) : list);
        // Ist das Tempo flott, nickt es auf jeden zweiten Schlag, das wirkt lässiger
        if (art !== this.art) { this.before = first ? "" : this.art; this.oldFrom = this.from; this.oldTimes = this.times || 1; this.art = art; this.times = /nicken$/.test(art) && art !== "nicken" && this.per < 0.5 ? 0.5 : 1; this.from = first ? this.ph : Math.floor(this.ph); this.change = this.ph; }
        this.level = l; this.wild = wild; this.till = Math.floor(this.ph) + (off ? 4 : l < 2 ? 16 : 8);
    }
    // Zwischen zwei Liedern steht es ruhig da. Wird im Radio gesprochen, hört es zu und nickt ab und zu.
    rest(dt, talk) {
        this.looks = true; this.art = ""; this.begin = 0; const p = this.pose, w = Math.exp(-dt * 5), t = this.t;
        if (p) { p[2] = round(p[2]); for (let i = 0; i < 5; i++) { const base = i > 2 ? 1 : 0; p[i] = (p[i] - base) * w + base; } if (Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2]) + Math.abs(p[4] - 1) < 0.004) this.pose = null; }
        if (!talk) { this.nodAt = 0; return this.pose; } if (!this.nodAt) this.nodAt = t + 4 + Math.random() * 4; const n = t - this.nodAt; if (n < 0) return this.pose; if (n > 1.1) { this.nodAt = t + 6 + Math.random() * 8; return this.pose; }
        const o = this.pose || [0, 0, 0, 1, 1, 0, 0]; return [o[0], o[1] + 0.12 * Math.sin((n / 1.1) * T) ** 2, o[2], o[3], o[4], 0, 0];
    }
}
// Was das Auge beim Tanzen tut: Der Blick geht mit, alle acht Schläge ein Zwinkern, bei Vollgas leuchtet die Pupille
export function lively(z, m) {
    if (z.looks || !z.pose) return; m.blickZiel = [z.pose[5] || 0, z.pose[6] || 0]; m.naechsterBlick = m.uhr + 0.4; const i = Math.floor(z.ph / 8); if (i !== z.wink) { if (z.wink !== undefined && z.level < 3) m.blinz = 0.3; z.wink = i; } if (z.level > 2) m.pegelZiel = Math.max(m.pegelZiel, 0.45 + 0.5 * z.hit);
}
// Der Platz im Ring: Zum Tanzen braucht es etwas Luft
export const spot = (i, dance) => { const k = i * (dance ? 0.84 : 1); return { k, room: 0.84 / k - 1 }; };
export const mindOf = (z, plays) => (z.looks && plays ? "neugierig" : !plays || z.level < 1 ? "ruhig" : "froh");
