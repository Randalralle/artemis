// Das Gehör für Musik, wie auf dem Spiegel: hört aus dem Ton Tempo, Schläge, Wucht und Sprache heraus.
// Hört Tempo und Schlag heraus, aus allen Tonlagen zugleich: Bei Drum and Bass brummt der Bass durch, den Rhythmus machen Snare und Becken.
// Misst alle 10 ms, wo etwas neu einsetzt, und sucht zweimal je Sekunde, in welchem Abstand sich das Muster der letzten 8 Sekunden wiederholt.
// Ergebnis: p = Sekunden je Schlag (0 = noch unbekannt), h = Stelle im Schlag (0 bis 1), q = wie deutlich
function taktGehoer() {
    const N = 512, H = 160, L = 800, ring = new Float32Array(N), re = new Float32Array(N), im = new Float32Array(N), win = new Float32Array(N), cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), rev = new Uint16Array(N), edges = [1, 4, 8, 16, 32, 64, 128, 256];
    for (let i = 0; i < N; i++) { win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < 9; b++) if (i & (1 << b)) r |= 256 >> b; rev[i] = r; }
    for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = Math.sin(2 * Math.PI * i / N); }
    const neu = new Float32Array(L), laut = new Float32Array(L); let vor = [], n = 0, max = 1e-3, P = 0, ph = 0, q = 0;
    const schritt = () => {
        for (let i = 0; i < N; i++) { re[rev[i]] = ring[i] * win[i]; im[i] = 0; }
        for (let half = 1; half < N; half <<= 1) for (let st = N / (2 * half), i = 0; i < N; i += 2 * half) for (let j = 0; j < half; j++) {
            const c = cos[j * st], s = sin[j * st], k = i + j + half, a = re[k] * c + im[k] * s, d = im[k] * c - re[k] * s;
            re[k] = re[i + j] - a; im[k] = im[i + j] - d; re[i + j] += a; im[i + j] += d;
        }
        const g = []; for (let b = 0; b < 7; b++) { let p = 0; for (let i = edges[b]; i < edges[b + 1]; i++) p += re[i] * re[i] + im[i] * im[i]; g.push(Math.sqrt(p)); }
        max = Math.max(...g, max * 0.9995);
        const l = g.map(x => Math.log(x / max + 0.01)); vor.push([g, l]); if (vor.length > 3) vor.shift();
        // Was setzt neu ein? Einmal jede Tonlage gleich gewichtet (für das Tempo), einmal nach Lautstärke (für die Stelle des Schlags)
        let a = 0, b = 0; for (let k = 0; k < 7; k++) { a += Math.max(0, l[k] - vor[0][1][k]); b += Math.max(0, g[k] - vor[0][0][k]) / max; }
        neu.copyWithin(0, 1); neu[L - 1] = a; laut.copyWithin(0, 1); laut[L - 1] = b;
        n++; if (P) ph += 1 / P; if (n % 50 === 0 && n >= 200) tempo();
    };
    const tempo = () => {
        const M = Math.min(n, L), o = L - M, e = new Float32Array(M), K = Math.min(305, M - 60), ac = new Float32Array(K + 2);
        let sum = 0, mean = 0, v = 1e-6;
        for (let i = 0; i < M; i++) { sum += neu[o + i] - (i >= 40 ? neu[o + i - 40] : 0); e[i] = Math.max(0, neu[o + i] - sum / Math.min(i + 1, 40)); mean += e[i] / M; }
        const d = e.map(x => x - mean); for (const x of d) v += x * x;
        for (let k = 20; k <= K; k++) { let s = 0; for (let i = k; i < M; i++) s += d[i] * d[i - k]; ac[k] = s / v * M / (M - k); }
        const A = x => { const i = Math.floor(x), f = x - i; return i + 1 > K ? 0 : ac[i] * (1 - f) + ac[i + 1] * f; };
        // Welcher Abstand (80 bis 200 Schläge je Minute) kehrt auch nach zwei, drei und vier Schlägen wieder?
        let best = -9, bp = 50, bq = 0;
        for (let p = 30; p <= 75; p += 0.25) {
            let s = 0, g = 0;
            for (const [k, w] of [[1, 1], [2, 1], [3, 0.5], [4, 1], [0.5, 0.3]]) { const x = k * p; if (x + 1 > K || x < 20) continue; s += w * (k > 1 ? Math.max(A(x - 0.7), A(x), A(x + 0.7)) : A(x)); g += w; }
            s /= g; const wert = (s + 0.05) * Math.exp(-0.5 * Math.pow(Math.log2(p / 50) / 0.8, 2)) * (P && Math.abs(p / P - 1) < 0.03 ? 1.25 : 1);
            if (wert > best) { best = wert; bp = p; bq = s; }
        }
        q = q ? q + (bq - q) * 0.4 : bq;
        // An welcher Stelle sitzen die Schläge?
        const B = Math.round(bp), h = new Float32Array(B), jetzt = ph % 1; let hb = -1, hp = 0;
        for (let i = 0; i < M; i++) { const alt = M - 1 - i, x = ((-alt / bp) % 1 + 1) % 1; h[Math.min(B - 1, Math.floor(x * B))] += (0.4 * e[i] + laut[o + i]) * Math.exp(-alt / 350); }
        for (let x = 0; x < B; x++) { let s = 0; for (let j = -3; j <= 3; j++) s += h[(x + j + B) % B] * Math.exp(-j * j / 4); if (P) s *= 1 + 0.3 * Math.cos(2 * Math.PI * (1 - (x + 0.5) / B - jetzt)); if (s > hb) { hb = s; hp = x; } }
        const soll = 1 - (hp + 0.5) / B;
        if (!P || Math.abs(bp / P - 1) > 0.05) ph = soll; else { let x = soll - jetzt; x -= Math.round(x); ph += x * (Math.abs(x) < 0.12 ? 0.5 : 1); }
        P = bp;
    };
    return (x) => {
        if (!x) { vor = []; n = 0; max = 1e-3; P = ph = q = 0; neu.fill(0); laut.fill(0); return null; }
        for (let i = 0; i + H <= x.length; i += H) { ring.copyWithin(0, H); ring.set(x.subarray(i, i + H), N - H); schritt(); }
        return { p: P / 100, h: ((ph % 1) + 1) % 1, q };
    };
}

export const RATE = 16000, HOP = 800;
// Die lauteste Stelle eines ganzen Lieds in Dezibel, geglättet wie beim Zuhören
export function loudest(x) { let l = -60, top = -60; for (let i = 0; i + HOP <= x.length; i += HOP) { let s = 0; for (let j = i; j < i + HOP; j++) s += x[j] * x[j]; const L = 20 * Math.log10(Math.sqrt(s / HOP) + 1e-6); l += (L - l) * (L > l ? 0.35 : 0.12); top = Math.max(top, l); } return top; }
// radio() sagt, ob gerade ein Radiosender läuft: Nur dort wird auf Sprache geachtet. Danach nimmt es je 800 Werte (50 ms) entgegen.
// top sagt, wie laut das Lied an seiner lautesten Stelle wird, falls das schon bekannt ist: Dann gilt ein leiser Anfang nicht als wild.
export function beatAnalyser(radio, top = -60) {
    const N = 1024, HOP = 800, ring = new Float32Array(N), re = new Float32Array(N), im = new Float32Array(N), win = new Float32Array(N), cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), rev = new Uint16Array(N), edges = [2];
    for (let i = 0; i < N; i++) { win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < 10; b++) if (i & (1 << b)) r |= 512 >> b; rev[i] = r; }
    for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = Math.sin(2 * Math.PI * i / N); }
    for (let k = 1; k <= 24; k++) edges.push(Math.max(edges[k - 1] + 1, Math.round(2 * Math.pow(240, k / 24))));
    const peak = new Float32Array(24).fill(-60); let bassPeak = -60, avg = 0, since = 99;
    // Wucht: Wie sehr geht die Musik gerade ab? Hängt nicht davon ab, wie laut die Musik gestellt ist
    const w = { n: 0, laut: 0, lautMax: -60, tief: [], tiefMax: -60, vor: 0, druck: 0, menge: 1e-9, hoch: 0, anteil: 0, still: 0 };
    // Redet da jemand? Bei Sprache wechseln Zischlaute und Vokale ständig, es gibt kleine Pausen, kaum tiefen Bass und keinen gleichmäßigen Rhythmus.
    // Angesehen werden die letzten fünf Sekunden, gewichtet nach echten Aufnahmen. Im Zweifel ist es Musik: Gesang darf nicht als Moderation gelten.
    // Ergebnis: 0 Musik, 1 vielleicht Sprache, 2 sicher Sprache. Nur beim Radio, in einem Lied wird nicht moderiert
    const sp = { l: [], vor: null, p: 0, z: 0, n: 0, an: false, seit: 0 };
    const sprache = (rms, g) => {
        if (!radio || !radio()) { sp.l = []; sp.vor = null; sp.p = sp.seit = 0; sp.an = false; return 0; }
        const s = g[0] + g[1] + g[2] + g[3] + 1e-6, l = sp.l, log = g.map(x => Math.log(x + 1e-3));
        l.push([rms, Math.log(rms + 1e-4), Math.log((g[3] + 1e-4) / (g[1] + 1e-4)), Math.log((g[2] + 1e-4) / (g[1] + 1e-4)), g[0] / s, g[1] / s, log[0], sp.vor ? log.reduce((a, x, i) => a + Math.max(0, x - sp.vor[i]), 0) : 0]);
        sp.vor = log; if (l.length > 100) l.shift();
        if (l.length < 60) return 0;
        if (++sp.n % 4 === 0) {
            const N = l.length, mittel = i => l.reduce((a, x) => a + x[i], 0) / N, streu = i => { const m = mittel(i); return Math.sqrt(l.reduce((a, x) => a + (x[i] - m) * (x[i] - m), 0) / N); }, halb = mittel(0) / 2, m7 = mittel(7), e = l.map(x => x[7] - m7), v = e.reduce((a, x) => a + x * x, 0) + 1e-6, ac = [];
            // Rhythmus: Wiederholt sich das Muster nach 0,25 bis 2 Sekunden, und nach der doppelten Zeit noch einmal?
            for (let k = 5; k <= 40; k++) { let a = 0; for (let i = k; i < N; i++) a += e[i] * e[i - k]; ac[k] = a / v * N / (N - k); }
            let r1 = -1, r2 = -1; for (let k = 5; k <= 40; k++) { r1 = Math.max(r1, ac[k]); if (k < 21) r2 = Math.max(r2, Math.min(ac[k], ac[2 * k])); }
            sp.z = 5.24 * l.filter(x => x[0] < halb).length / N + 2.36 * Math.min(1.5, streu(1)) + 4.4 * Math.min(2, streu(2)) + 1.95 * Math.min(1.6, streu(3)) - 7.83 * mittel(4) - 3.28 * mittel(5) - 1.43 * Math.min(2, streu(6)) - 4.77 * r1 - 8.72 * r2 - 1.66;
        }
        sp.p += (1 / (1 + Math.exp(-sp.z)) - sp.p) / 20;
        sp.seit = sp.p > 0.96 ? sp.seit + 1 : 0;
        const neu = sp.an ? sp.p > 0.7 : sp.seit > 50;
        if (sp.an && !neu) w.n = 0;   // Jetzt kommt Musik: neu einschätzen
        sp.an = neu;
        return neu ? 2 : sp.p > 0.75 ? 1 : 0;
    };
    const gehoer = taktGehoer(); let schub = 0, zuvor = 0;
    const wucht = (rms, g) => {
        const lim = x => Math.max(0, Math.min(1, x)), L = 20 * Math.log10(rms + 1e-6);
        // Nach einer Stille oder einem großen Sprung ist es ein neues Lied: neu einschätzen
        if (w.still > 8 || !w.n) { w.n = 0; w.lautMax = w.tiefMax = -60; w.tief = []; w.vor = g[0]; } else if (L > w.lautMax + 5) w.n = Math.min(w.n, 25);
        w.still = 0;
        const k = Math.max(1 / 120, 1 / Math.max(6, ++w.n)), summe = g[0] + g[1] + g[2] + g[3] + 1e-9;
        // Dieser Moment, verglichen mit den lautesten Stellen des Lieds: So fallen ruhige Teile und der Einsatz danach auf
        w.laut += (L - w.laut) * (w.n < 2 ? 1 : L > w.laut ? 0.35 : 0.12); w.lautMax = Math.max(top, w.laut, w.lautMax - 0.01);
        w.tief.push(20 * Math.log10(g[0] + 1e-6)); if (w.tief.length > 13) w.tief.shift();
        const tief = Math.max(...w.tief); w.tiefMax = Math.max(tief, w.tiefMax - 0.01);
        const jetzt = 0.5 * lim(1 + (w.laut - w.lautMax) / 16) + 0.5 * lim(1 + (tief - w.tiefMax) / 18);
        // Das Lied insgesamt: harte Schläge, scharfe Höhen, viel Bass
        w.druck += (Math.max(0, g[0] - w.vor) - w.druck) * k; w.menge += (g[0] - w.menge) * k; w.vor = g[0]; w.hoch += (g[3] / summe - w.hoch) * k; w.anteil += (g[0] * g[0] / (g[0] * g[0] + g[1] * g[1] + g[2] * g[2] + g[3] * g[3] + 1e-9) - w.anteil) * k;
        const lied = lim(0.45 * lim((w.hoch - 0.08) / 0.14) + 0.4 * lim((w.druck / w.menge - 0.11) / 0.16) + 0.35 * lim(w.anteil / 0.5) + 0.5 * schub * lim(w.anteil / 0.4));
        // Groove: runder, tiefer Beat ohne scharfe Höhen, dazu nickt man eher mit dem Kopf
        w.groove = Math.round(100 * lim((w.anteil - 0.22) / 0.14) * lim((0.24 - w.hoch) / 0.07) * lim((w.druck / w.menge - 0.12) / 0.07));
        return Math.round(100 * lim(Math.pow(jetzt, 1.3) * (0.25 + 0.85 * lied)));
    };
    return (buf) => {
        ring.copyWithin(0, HOP);
        let sum = 0;
        for (let i = 0; i < HOP; i++) { const x = buf[i]; ring[N - HOP + i] = x; sum += x * x; }
        if (Math.sqrt(sum / HOP) < 0.0003 && ++w.still) { if (w.still > 12) { gehoer(null); schub = 0; sp.l = []; sp.vor = null; sp.p = sp.seit = 0; sp.an = false; } else if (sp.l.length) sprache(0, [0, 0, 0, 0]); return { v: new Array(24).fill(0), b: 0, s: 0, r: sp.an ? 1 : 0, loud: false }; }
        for (let i = 0; i < N; i++) { re[rev[i]] = ring[i] * win[i]; im[i] = 0; }
        for (let half = 1; half < N; half <<= 1) for (let step = N / (2 * half), i = 0; i < N; i += 2 * half) for (let j = 0; j < half; j++) {
            const c = cos[j * step], s = sin[j * step], q = i + j + half, a = re[q] * c + im[q] * s, d = im[q] * c - re[q] * s;
            re[q] = re[i + j] - a; im[q] = im[i + j] - d; re[i + j] += a; im[i + j] += d;
        }
        const power = (a, b) => { let p = 0; for (let i = a; i < b; i++) p += re[i] * re[i] + im[i] * im[i]; return p; };
        const db = p => 10 * Math.log10(p / 65536 + 1e-12);
        // Jede Tonhöhe misst sich an ihrem eigenen letzten Höchstwert: so tanzen auch leise Lieder und Höhen mit
        const all = []; for (let k = 0; k < 24; k++) all.push(db(power(edges[k], edges[k + 1])));
        const top = Math.max(...all), v = all.map((x, k) => { peak[k] = Math.max(x, peak[k] - 0.12, top - 40); return Math.round(100 * Math.max(0, Math.min(1, 1 + (x - peak[k]) / 22))); });
        const e = power(2, 10), bd = db(e); bassPeak = Math.max(bd, bassPeak - 0.12, top - 30);
        const hit = since > 4 && e > avg * 1.7 && bd > bassPeak - 9; since = hit ? 0 : since + 1; avg += (e - avg) * 0.12;
        const takt = gehoer(ring.subarray(N - HOP)), bpm = takt.p ? 60 / takt.p : 0;
        // Drum and Bass und Ähnliches: ein ganz deutliches, treibendes Muster. Dann geht es ab, auch wenn der Dauerbass die einzelnen Schläge verdeckt
        schub += (Math.max(0, Math.min(1, (takt.q - 0.52) / 0.14)) - schub) * 0.05;
        const flott = takt.q > 0.4 && ((bpm > 77 && bpm < 93) || bpm > 154), zahl = Math.floor(takt.h * (flott && bpm < 93 ? 2 : 1));
        const schlag = takt.q > 0.35 && since > 3 && (zahl !== zuvor || takt.h < 0.05 / (takt.p || 1)); zuvor = zahl;
        if (schlag) since = 0;
        const teile = [power(2, 10), power(10, 40), power(40, 130), power(130, 480)].map(Math.sqrt), rms = Math.sqrt(sum / HOP), red = sprache(rms, teile);
        return { v, b: Math.round(100 * Math.max(0, Math.min(1, 1 + (bd - bassPeak) / 22))), s: hit || schlag ? 1 : 0, w: red === 1 ? Math.min(45, wucht(rms, teile)) : wucht(rms, teile), g: red ? 0 : Math.round(w.groove * (flott ? 1 - schub : 1)), p: red > 1 ? 0 : +takt.p.toFixed(4), h: +takt.h.toFixed(3), q: Math.round(100 * takt.q), r: red > 1 ? 1 : 0, loud: true };
    };
}
