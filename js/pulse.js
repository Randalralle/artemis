// Das Musikbild: eine Form rund um den Kreis, die mit der Musik schlägt. Was zu hören ist, sagt das Gehör (ohr.js).
// Kann es ein Lied nicht hören, bewegt sich das Bild zu einem erfundenen Takt, der zu jedem Lied ein anderer ist.
const SHARP = 1.5;
export const PULSE = {
    kraft: { sanft: "Sanft", normal: "Normal", stark: "Stark", extrem: "Extrem" }, dicke: { fein: "Fein", normal: "Normal", kraeftig: "Kräftig" }, farbart: { bunt: "Bunt", eine: "Eine Farbe", verlauf: "Verlauf", laut: "Nach Lautstärke" },
    drehen: { aus: "Aus", langsam: "Langsam", ruck: "Ruck beim Schlag" }, rand: { linien: "Linien", wellen: "Gefüllte Wellen", balken: "Balken", stadt: "Neonstadt", aus: "Nichts" },
    gehoer: { lied: "Ja", aus: "Nein, eigener Takt" }
};
export const RINGS = { strahlen: "Strahlen", spitzen: "Spitzen", perlen: "Perlen", bluete: "Blüte", welle: "Fließende Welle", boegen: "Bögen", staub: "Sternenstaub", sonne: "Sonnenkranz", hochhaus: "Neonstadt", bloecke: "Blockring", bruch: "Bruchwelle" };
export const EVERY = [[0, "Nur mit neuem Lied"], [30, "30 Sek."], [60, "1 Min."], [180, "3 Min."], [300, "5 Min."]];
export const SETS = { neon: ["Neon", "#FF2D95", "#B026FF", "#2D7DFF", "#00F5D4"], feuer: ["Feuer", "#FF3B1F", "#FF7A00", "#FFB300", "#FFE066"], ozean: ["Ozean", "#00E5FF", "#1E90FF", "#3D5AFE", "#1DE9B6"], wald: ["Wald", "#A3E635", "#22C55E", "#0EA47A", "#FDE047"], sonne: ["Sonnenuntergang", "#FF5E7E", "#FF9A56", "#9B5DE5", "#FFD166"], eis: ["Eis", "#E0F7FF", "#9BE1FF", "#5AB8FF", "#C9D6FF"], gold: ["Gold", "#FFD700", "#FFB627", "#C98A1B", "#FFF1B8"], regenbogen: ["Regenbogen", "#FF3B5C", "#FFD23F", "#2FD66F", "#3D8BFF"] };
export const four = (x) => (Array.isArray(x) && x.length === 4 && x.every((f) => /^#[0-9a-f]{6}$/i.test(f)) ? x.map((f) => f.toUpperCase()) : []);
export function pulseCfg(o) {
    const c = o && typeof o === "object" ? o : {}, has = (k, or) => (typeof c[k] === "string" && Object.hasOwn(PULSE[k], c[k]) ? c[k] : or);
    // formen: leer heißt alle im Wechsel
    return { formen: Array.isArray(c.formen) ? Object.keys(RINGS).filter((k) => c.formen.includes(k)) : ["spitzen"], wechsel: EVERY.some((x) => x[0] === c.wechsel) ? c.wechsel : 60, kraft: has("kraft", "stark"), dicke: has("dicke", "normal"), farbart: has("farbart", "bunt"), farben: four(c.farben), drehen: has("drehen", "ruck"), ringe: c.ringe !== false, rand: has("rand", "linien"), gehoer: has("gehoer", "lied") };
}
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h ^ (h >>> 15)) >>> 0; };
// Der erfundene Takt: 24 Werte von Bass bis Höhen und der Schlag, je nach Lied 84 bis 132 Schläge in der Minute
export function beat(song, s) {
    const h = hash(song), len = 60 / (84 + (h % 49)); return shape(Math.floor(s / len), (s % len) / len, len, s, h);
}
// Zeichnet einen bekannten Schlag nach: n zählt die Schläge, at ist die Stelle darin
export function shape(n, at, len, s, h) {
    const kick = Math.exp(-at * 3.2) * (n % 4 ? 0.85 : 1), high = Math.exp(-((at + 0.5) % 1) * 4.5);
    return { n, len, at, bass: kick, v: Array.from({ length: 24 }, (_, k) => Math.max(0.04, Math.min(1, (k < 7 ? kick * (1 - k * 0.06) : k > 15 ? high * 0.7 : 0.3 + 0.25 * Math.sin(s * 3 + k + (h % 7))) * (0.8 + 0.2 * Math.sin(s * 5 + k * 2.3))))) };
}

// Ein stehendes Bild für die Auswahl
export function paintRing(canvas, form, colors) { canvas.width = canvas.height = 208; circle(canvas.getContext("2d"), { sharp: 0.4, form, farbe: colors, ringe: [], phase: 0, bass: 0.8, ist: beat("Vorschau", 0.02).v.map((x) => x * 0.95) }, { ...pulseCfg(null), dicke: "kraeftig", ringe: false }, 24, 0.02); }

export class Pulse {
    // ring und low sind Zeichenflächen (low darf fehlen), get() liefert { cfg, colors, song, on, hear }. still() heißt: Bewegung ist abgeschaltet.
    constructor(ring, low, get, still) { Object.assign(this, { ring, low, get, still, t: { ist: Array(24).fill(0.12), ringe: [], phase: 0, bass: 0 }, at: 0, beat: -1, job: 0 }); ring.width = ring.height = 520 * SHARP; }
    start() { if (!this.job) this.job = requestAnimationFrame((z) => this.frame(z)); }
    stop() { cancelAnimationFrame(this.job); this.job = 0; }
    // Zufällig: mit jedem Lied eine andere Form, auf Wunsch auch während des Lieds
    pick(m, song) {
        const t = this.t, all = m.formen.length ? m.formen : Object.keys(RINGS), now = Date.now();
        if (!all.includes(t.form) || (all.length > 1 && (t.song !== song || (m.wechsel && now - t.formAt >= m.wechsel * 1000)))) { const l = all.filter((x) => x !== t.form), p = l.length ? l : all; t.form = p[Math.floor(Math.random() * p.length)]; t.formAt = now; }
        t.song = song;
    }
    frame(z) {
        this.job = 0; if (!this.ring.isConnected) return;
        const { cfg: m, colors, song, on, hear } = this.get(), quiet = this.still(), again = () => { if (on && !quiet && !document.hidden) this.start(); };
        // Nicht zu sehen oder zu früh: nur warten, etwa 30 Bilder je Sekunde reichen
        if ((z - this.at < 30 && z > this.at) || !this.ring.offsetParent) return again();
        const dt = Math.max(0, Math.min(0.2, (z - this.at) / 1000)), t = this.t, s = z / 1000; this.at = z; this.pick(m, song);
        const key = JSON.stringify([colors, m.farbart]); if (this.key !== key) { this.key = key; t.farbe = m.farbart === "eine" ? Array(4).fill(colors[0]) : colors; t.verlauf = t.stufen = null; }
        const b = on && !quiet && hear ? hear(z) : beat(song, s), up = 1 - Math.exp(-dt * 38), down = 1 - Math.exp(-dt * 9), to = (x, y) => x + (y - x) * (quiet ? 1 : y > x ? up : down), rest = !on || quiet;
        if (!rest && b.n !== this.beat) { this.beat = b.n; if (m.ringe && t.ringe.length < 3) t.ringe.push(0); if (m.drehen === "ruck") t.stoss = t.seite = -(t.seite || 1); }
        t.ist = t.ist.map((x, k) => to(x, rest ? 0.2 + 0.1 * Math.sin(k * 0.9) : b.v[k])); t.bass = to(t.bass, rest ? 0.2 : b.bass);
        circle(this.ring.getContext("2d"), t, m, 48, dt);
        const l = this.low; if (l) { if (l.clientWidth && l.width !== l.clientWidth) { l.width = l.clientWidth; l.height = l.clientHeight; } below(l.getContext("2d"), t, m, l.width, l.height, true, dt); }
        again();
    }
    // Einmal neu malen, etwa nach einer Einstellung oder beim Anhalten
    once() { this.at = 0; this.start(); }
}

// Zeichnet die Form rund um den Kreis. Bass unten, Höhen oben, links und rechts gespiegelt. Gleiche Farben landen in einem gemeinsamen Pfad.
function circle(g, t, m, n, dt) {
    var form = t.form, T = 2 * Math.PI, k, j, F = t.farbe, stufe = { sanft: 0, normal: 1, stark: 2, extrem: 3 }[m.kraft];
    var dick = { fein: 0.6, normal: 1, kraeftig: 1.5 }[m.dicke], puls = [0, 0, 5, 9][stufe] * t.bass, R = 160 + puls, L = [36, 60, 80, 90][stufe] - puls * 0.5, hoch = [1.15, 1, 0.9, 0.75][stufe];
    var at = function(w) { var x = Math.abs(((w / T) % 1 + 1) % 1 - 0.5) * 46, i = Math.floor(x), a = t.ist[i] || 0; return Math.pow(a + ((t.ist[Math.min(23, i + 1)] || 0) - a) * (x - i), hoch); };
    var X = function(r, w) { return Math.sin(w) * r; }, Y = function(r, w) { return -Math.cos(w) * r; };
    if (!t.verlauf) { t.verlauf = g.createConicGradient(-T / 4, 0, 0); [0, 1, 2, 3, 0].forEach(function(f, i) { t.verlauf.addColorStop(i / 4, F[f]); }); }
    if (!t.stufen) t.stufen = [0, 1, 2, 3, 4, 5].map(function(s) { return "rgb(" + [1, 3, 5].map(function(i) { var a = parseInt(F[2].slice(i, i + 2), 16), b = parseInt(F[0].slice(i, i + 2), 16); return Math.round(a + (b - a) * s / 5); }).join() + ")"; });
    var farbe = function(w, v) { return m.farbart === "verlauf" ? t.verlauf : m.farbart === "laut" ? t.stufen[Math.max(0, Math.min(5, Math.round(v * 5)))] : F[Math.floor(((w / T) % 1) * 8 + 0.001) % 4]; };
    // anzahl Stellen ringsum, nach Farbe gebündelt: tun(Winkel, Ausschlag) legt den Pfad, ende() malt ihn
    var rund = function(anzahl, tun, ende) {
        var topf = new Map();
        for (var q = 0; q < anzahl; q++) { var w = q / anzahl * T, v = at(w), f = farbe(w, v); if (!topf.has(f)) topf.set(f, []); topf.get(f).push([w, v]); }
        topf.forEach(function(liste, f) { g.fillStyle = g.strokeStyle = f; g.beginPath(); liste.forEach(function(e) { tun(e[0], e[1]); }); ende(); });
    };
    t.stoss = (t.stoss || 0) * Math.exp(-dt * 7); t.dreh = m.drehen === "langsam" ? ((t.dreh || 0) + dt * 0.12) % T : m.drehen === "ruck" ? t.stoss * 0.13 : 0;
    const sharp = t.sharp || SHARP; g.setTransform(sharp, 0, 0, sharp, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, 520, 520); g.translate(260, 260); g.rotate(t.dreh); g.lineCap = "round"; g.lineJoin = "round";
    var fuellen = function() { g.fill(); }, strich = function() { g.stroke(); };
    if (form === "strahlen") {
        g.lineWidth = 6 * dick;
        rund(n, function(w, v) { g.moveTo(X(R, w), Y(R, w)); g.lineTo(X(R + 4 + L * v, w), Y(R + 4 + L * v, w)); }, strich);
    } else if (form === "spitzen") {
        var b = Math.min(0.92, 0.62 * dick) * Math.PI / n;
        rund(n, function(w, v) { g.moveTo(X(R - 2, w - b), Y(R - 2, w - b)); g.lineTo(X(R + 6 + L * v, w), Y(R + 6 + L * v, w)); g.lineTo(X(R - 2, w + b), Y(R - 2, w + b)); g.closePath(); }, fuellen);
    } else if (form === "perlen") {
        var pr = Math.min(3.8 * dick, n > 24 ? 5 : 7), ab = pr * 2 + 3.5;
        for (j = 0; j < Math.ceil((L + 6) / ab); j++) {
            g.globalAlpha = 1 - 0.65 * j * ab / (L + 6);
            rund(n, function(w, v) { if (j && j * ab > L * v) return; var r = R + 4 + j * ab, x = X(r, w), y = Y(r, w); g.moveTo(x + pr, y); g.arc(x, y, pr, 0, T); }, fuellen);
        }
    } else if (form === "bluete") {
        g.lineWidth = 2.4 * dick;
        rund(24, function(w, v) { var l = 12 + (L - 6) * v; g.moveTo(X(R, w), Y(R, w)); g.quadraticCurveTo(X(R + l * 0.55, w - 0.15), Y(R + l * 0.55, w - 0.15), X(R + l, w), Y(R + l, w)); g.quadraticCurveTo(X(R + l * 0.55, w + 0.15), Y(R + l * 0.55, w + 0.15), X(R, w), Y(R, w)); }, function() { g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; g.stroke(); });
    } else if (form === "sonne") {
        var br = 0.085 * Math.min(1.35, 0.4 + 0.6 * dick);
        rund(24, function(w, v) { var l = 9 + (L - 4) * v; g.moveTo(X(R, w - br), Y(R, w - br)); g.quadraticCurveTo(X(R + l * 0.5, w - 0.02), Y(R + l * 0.5, w - 0.02), X(R + l, w + 0.12), Y(R + l, w + 0.12)); g.quadraticCurveTo(X(R + l * 0.45, w + 0.13), Y(R + l * 0.45, w + 0.13), X(R, w + br), Y(R, w + br)); g.closePath(); }, fuellen);
    } else if (form === "welle") {
        var punkte = n > 24 ? 192 : 120, kurve = function(s) { g.beginPath(); for (var q = 0; q < punkte; q++) { var w = q / punkte * T, r = R + 5 + L * s * at(w) * (0.72 + 0.28 * Math.cos(w * 24)); if (q) g.lineTo(X(r, w), Y(r, w)); else g.moveTo(X(r, w), Y(r, w)); } g.closePath(); };
        g.fillStyle = g.strokeStyle = m.farbart === "laut" ? t.stufen[Math.max(0, Math.min(5, Math.round(t.bass * 5)))] : m.farbart === "eine" ? F[0] : t.verlauf;
        [[1, 0.22], [0.6, 0.32]].forEach(function(s) { kurve(s[0]); g.moveTo(R, 0); g.arc(0, 0, R, 0, T); g.globalAlpha = s[1]; g.fill("evenodd"); });
        g.globalAlpha = 1; g.lineWidth = 3 * dick; kurve(1); g.stroke();
    } else if (form === "boegen") {
        g.lineWidth = Math.min(7 * dick, L / 6 * 0.8);
        for (j = 0; j < 6; j++) {
            var e = Math.pow(((t.ist[j * 4] || 0) + (t.ist[j * 4 + 2] || 0)) / 2, hoch), hw = 0.05 + e * 1.42, r = R + 5 + j * L / 6;
            g.strokeStyle = m.farbart === "verlauf" ? t.verlauf : m.farbart === "laut" ? t.stufen[Math.round(e * 5)] : F[j % 4]; g.globalAlpha = 1 - j * 0.09;
            g.beginPath(); g.moveTo(Math.cos(-hw) * r, Math.sin(-hw) * r); g.arc(0, 0, r, -hw, hw); g.moveTo(Math.cos(Math.PI - hw) * r, Math.sin(Math.PI - hw) * r); g.arc(0, 0, r, Math.PI - hw, Math.PI + hw); g.stroke();
        }
    } else if (form === "hochhaus") {
        // Neonstadt rund um den Kreis: Häuser wachsen mit der Musik, die Fenster in einem einzigen Pfad
        var hz = n > 24 ? 32 : 24, hb = Math.min(R * Math.PI / hz * 0.92, 11 * dick + 4), fenster = [], haus = function(w, r1, r2, b1, b2) { var s = Math.sin(w), c = Math.cos(w), q = function(r, b) { return [s * r + c * b, -c * r + s * b]; }; return [q(r1, b1), q(r2, b1), q(r2, b2), q(r1, b2)]; };
        var eck = function(e) { g.moveTo(e[0][0], e[0][1]); g.lineTo(e[1][0], e[1][1]); g.lineTo(e[2][0], e[2][1]); g.lineTo(e[3][0], e[3][1]); g.closePath(); };
        g.lineJoin = "miter"; g.lineWidth = 2.2 * dick;
        rund(hz, function(w, v) { var i = Math.round(w / T * hz), l = 10 + (L - 4) * v * (0.7 + 0.3 * (i * 7 % 5) / 4); eck(haus(w, R - 2, R + l, -hb, hb)); for (j = 0; 9 + j * 9 < l; j++) for (var s = -1; s < 2; s += 2) if ((i * 5 + j * 3 + s) % 4) fenster.push(haus(w, R + 3 + j * 9, R + 7 + j * 9, s * hb * 0.45 - 1.6, s * hb * 0.45 + 1.6)); }, function() { g.globalAlpha = 0.2; g.fill(); g.globalAlpha = 1; g.stroke(); });
        g.fillStyle = F[3]; g.beginPath(); fenster.forEach(eck); g.fill();
    } else if (form === "bloecke") {
        var bg = (L + 10) / 6, bw = 0.36 * T / n;
        for (j = 0; j < 6; j++) {
            g.fillStyle = m.farbart === "verlauf" ? t.verlauf : m.farbart === "laut" ? t.stufen[j] : F[j < 2 ? 2 : j < 4 ? 1 : 0]; g.beginPath();
            for (k = 0; k < n; k++) { var wk = k / n * T; if (j && at(wk) * 6.3 <= j) continue; var ri = R + 2 + j * bg, ra = ri + bg * 0.72; g.moveTo(X(ri, wk - bw), Y(ri, wk - bw)); g.lineTo(X(ra, wk - bw), Y(ra, wk - bw)); g.lineTo(X(ra, wk + bw), Y(ra, wk + bw)); g.lineTo(X(ri, wk + bw), Y(ri, wk + bw)); g.closePath(); }
            g.fill();
        }
    } else if (form === "bruch") {
        var bz = n > 24 ? 72 : 48; g.lineJoin = "miter"; g.lineWidth = 3 * dick; var weit = 3 + 4 * t.bass;
        // Dreimal derselbe Strich, zwei davon versetzt.
        [[-weit, F[2], 0.8], [weit, F[0], 0.8], [0, "#F5F5F4", 1]].forEach(function(s) { g.save(); g.setTransform(sharp, 0, 0, sharp, (260 + s[0]) * sharp, 260 * sharp); g.rotate(t.dreh); g.globalAlpha = s[2]; g.strokeStyle = s[1]; g.beginPath(); for (var q = 0; q <= bz; q++) { var w = q / bz * T, r = R + 5 + L * at(w) * (q % 2 ? 1 : 0.3); if (q) g.lineTo(X(r, w), Y(r, w)); else g.moveTo(X(r, w), Y(r, w)); if (q < bz) g.lineTo(X(r, w + T / bz), Y(r, w + T / bz)); } g.stroke(); g.restore(); });
    } else if (form === "welle") {
        var punkte = n > 24 ? 192 : 120, kurve = function(s) { g.beginPath(); for (var q = 0; q < punkte; q++) { var w = q / punkte * T, r = R + 5 + L * s * at(w) * (0.72 + 0.28 * Math.cos(w * 24)); if (q) g.lineTo(X(r, w), Y(r, w)); else g.moveTo(X(r, w), Y(r, w)); } g.closePath(); };
        g.fillStyle = g.strokeStyle = m.farbart === "laut" ? t.stufen[Math.max(0, Math.min(5, Math.round(t.bass * 5)))] : m.farbart === "eine" ? F[0] : t.verlauf;
        [[1, 0.22], [0.6, 0.32]].forEach(function(s) { kurve(s[0]); g.moveTo(R, 0); g.arc(0, 0, R, 0, T); g.globalAlpha = s[1]; g.fill("evenodd"); });
        g.globalAlpha = 1; g.lineWidth = 3 * dick; kurve(1); g.stroke();
    } else if (form === "boegen") {
        g.lineWidth = Math.min(7 * dick, L / 6 * 0.8);
        for (j = 0; j < 6; j++) {
            var e = Math.pow(((t.ist[j * 4] || 0) + (t.ist[j * 4 + 2] || 0)) / 2, hoch), hw = 0.05 + e * 1.42, r = R + 5 + j * L / 6;
            g.strokeStyle = m.farbart === "verlauf" ? t.verlauf : m.farbart === "laut" ? t.stufen[Math.round(e * 5)] : F[j % 4]; g.globalAlpha = 1 - j * 0.09;
            g.beginPath(); g.moveTo(Math.cos(-hw) * r, Math.sin(-hw) * r); g.arc(0, 0, r, -hw, hw); g.moveTo(Math.cos(Math.PI - hw) * r, Math.sin(Math.PI - hw) * r); g.arc(0, 0, r, Math.PI - hw, Math.PI + hw); g.stroke();
        }
    } else {
        // Sternenstaub: feste Teilchen, die langsam nach außen wandern; der Ausschlag bestimmt, wie weit
        if (!t.staub) t.staub = Array.from({ length: 320 }, function() { return [Math.random() * T, Math.random(), 2 + Math.random() * 2.4]; });
        t.weg = ((t.weg || 0) + dt * 0.22) % 1;
        var gruppen = new Map(), zahl = n > 24 ? 320 : 180;
        for (k = 0; k < zahl; k++) {
            var s = t.staub[k], v = at(s[0]), q = (s[1] + t.weg) % 1, f = farbe(s[0], v), hell = 2 - Math.floor(q * 2.99), topf = gruppen.get(f) || [[], [], []];
            gruppen.set(f, topf); topf[hell].push([s[0], R + 2 + q * q * L * 0.3 + q * L * 0.7 * (0.12 + 0.88 * v), s[2] * dick]);
        }
        gruppen.forEach(function(topf, f) { g.fillStyle = f; topf.forEach(function(liste, h) { g.globalAlpha = [0.35, 0.65, 1][h]; g.beginPath(); liste.forEach(function(p) { var x = X(p[1], p[0]), y = Y(p[1], p[0]); g.moveTo(x + p[2], y); g.arc(x, y, p[2], 0, T); }); g.fill(); }); });
    }
    g.lineWidth = 2 * dick; g.strokeStyle = F[2];
    t.ringe = m.ringe ? t.ringe.map(function(r) { return r + dt / 0.9; }).filter(function(r) { return r < 1; }) : [];
    t.ringe.forEach(function(r) { g.globalAlpha = 0.6 * (1 - r); g.beginPath(); g.arc(0, 0, 165 + 90 * r, 0, T); g.stroke(); }); g.globalAlpha = 1;
}
// Unten: Bass, Mitten und Höhen als Linien oder gefüllte Wellen, oder alle Tonhöhen als Balken
function below(h, t, m, W, H, viel, dt) {
    var k, x, dick = { fein: 0.6, normal: 1, kraeftig: 1.6 }[m.dicke], kraft = { sanft: 0.6, normal: 0.8, stark: 1, extrem: 1 }[m.kraft];
    h.globalAlpha = 1; h.clearRect(0, 0, W, H);
    if (m.rand === "aus" || !W) return;
    var farbe = function(i, v) { return m.farbart === "laut" ? t.stufen[Math.max(0, Math.min(5, Math.round(v * 5)))] : t.farbe[i % 4]; };
    if (m.rand === "balken") {
        var zahl = viel ? 48 : 24, breit = W / zahl, topf = new Map();
        for (k = 0; k < zahl; k++) { var v = t.ist[Math.min(23, Math.floor(Math.abs(k + 0.5 - zahl / 2) * 48 / zahl))] || 0, f = farbe(Math.floor(k / zahl * 8), v); if (!topf.has(f)) topf.set(f, []); topf.get(f).push([k, v]); }
        h.globalAlpha = 0.85;
        topf.forEach(function(liste, f) { h.fillStyle = f; h.beginPath(); liste.forEach(function(e) { var b = breit * Math.min(0.85, 0.55 * dick), y = 4 + H * 0.62 * e[1] * kraft; h.rect(e[0] * breit + (breit - b) / 2, H - y, b, y); }); h.fill(); });
        h.globalAlpha = 1; return;
    }
    if (m.rand === "stadt") {
        var hn = viel ? 32 : 20, hw = W / hn, reihen = new Map(), licht = [], boden = H - 3;
        for (k = 0; k < hn; k++) { var hv = t.ist[Math.min(23, Math.floor(Math.abs(k + 0.5 - hn / 2) * 48 / hn))] || 0, hf = farbe(k, hv); if (!reihen.has(hf)) reihen.set(hf, []); reihen.get(hf).push([k * hw + hw * 0.1, 10 + H * 0.5 * hv * kraft * (0.7 + 0.3 * (k * 7 % 5) / 4), k]); }
        h.lineWidth = 2.2 * dick;
        reihen.forEach(function(liste, f) { h.fillStyle = h.strokeStyle = f; h.beginPath(); liste.forEach(function(e) { var b = hw * 0.8, y = boden - e[1]; h.moveTo(e[0], boden); h.lineTo(e[0], y + 6); h.lineTo(e[0] + b * 0.28, y); h.lineTo(e[0] + b, y); h.lineTo(e[0] + b, boden); for (var q = 0; 14 + q * 13 < e[1]; q++) for (var s = 0; s < 2; s++) if ((e[2] * 5 + q * 3 + s * 7) % 4) licht.push([e[0] + b * (0.24 + s * 0.34), boden - 12 - q * 13, b * 0.18]); }); h.globalAlpha = 0.14; h.fill(); h.globalAlpha = 0.95; h.stroke(); });
        h.fillStyle = t.farbe[3]; h.beginPath(); licht.forEach(function(e) { h.rect(e[0], e[1], e[2], 5); }); h.fill();
        h.fillStyle = t.farbe[2]; h.fillRect(0, boden, W, 3); h.globalAlpha = 1; return;
    }
    var mittel = function(a, b) { var s = 0; for (var q = a; q < b; q++) s += t.ist[q] || 0; return s / (b - a); }, stark = [t.bass, mittel(8, 16), mittel(16, 24)], voll = m.rand === "wellen";
    t.phase += dt * (0.8 + 2.2 * t.bass); h.lineWidth = 3 * dick;
    for (k = 0; k < (viel ? 3 : 2); k++) {
        h.fillStyle = h.strokeStyle = farbe(k, stark[k]); h.globalAlpha = 0.85 - k * 0.2; h.beginPath();
        var hoch = H * 0.47 * (0.06 + 0.94 * stark[k] * kraft), wellen = 2 + k * 1.5, schritt = Math.max(8, W / 90);
        for (x = 0; x <= W + schritt; x += schritt) { var u = x / W, y = H * (voll ? 0.55 : 0.5) + hoch * Math.sin(u * wellen * 6.2832 - t.phase * (2 + k)) * (0.65 + 0.35 * Math.sin(u * 9 + t.phase + k * 2)); if (x) h.lineTo(x, y); else h.moveTo(x, y); }
        if (voll) { h.lineTo(W + schritt, H); h.lineTo(0, H); h.closePath(); h.globalAlpha = 0.4 - k * 0.07; h.fill(); } else h.stroke();
    }
    h.globalAlpha = 1;
}
