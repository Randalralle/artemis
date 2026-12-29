// Das Auge auf der Startseite: Symbol, Uhrzeit und Musikring entstehen aus seinen Linien und werden wieder zum Auge, wie auf dem Spiegel.
import { motor, linesOf, aim, KIND, hex, TIRED, shaped } from "./auge.js";
import { lively, mindOf, spot, Tanz } from "./tanz.js";
import { Bremse, CHANCE, Einfall, PACE, pickPlay, PLAYS } from "./einfall.js";

// Zieht die Umrisse einer Fläche nach (alpha 0 bis 255, w mal h). Gibt geschlossene Linienzüge [[x, y], …] zurück.
const EDGES = { 1: ["LB"], 2: ["BR"], 3: ["LR"], 4: ["RT"], 5: ["RT", "LB"], 6: ["BT"], 7: ["LT"], 8: ["TL"], 9: ["TB"], 10: ["TL", "BR"], 11: ["TR"], 12: ["RL"], 13: ["RB"], 14: ["BL"] };
export function outline(alpha, w, h) {
    const next = new Map(), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : alpha[y * w + x]), W = w + 2, cut = (a, b) => (127.5 - a) / (b - a);
    const key = { T: (x, y) => ((y + 1) * W + x + 1) * 2, B: (x, y) => ((y + 2) * W + x + 1) * 2, L: (x, y) => ((y + 1) * W + x + 1) * 2 + 1, R: (x, y) => ((y + 1) * W + x + 2) * 2 + 1 };
    for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) for (const e of EDGES[(at(x, y) > 127 ? 8 : 0) + (at(x + 1, y) > 127 ? 4 : 0) + (at(x + 1, y + 1) > 127 ? 2 : 0) + (at(x, y + 1) > 127 ? 1 : 0)] || []) next.set(key[e[0]](x, y), key[e[1]](x, y));
    const spot = (k) => { const c = k >> 1, x = (c % W) - 1, y = Math.floor(c / W) - 1; return k & 1 ? [x, y + cut(at(x, y), at(x, y + 1))] : [x + cut(at(x, y), at(x + 1, y)), y]; }, out = [];
    while (next.size) { const start = next.keys().next().value, l = [spot(start)]; let k = start; while (next.has(k)) { const n = next.get(k); next.delete(k); k = n; l.push(spot(k)); } out.push(l); }
    return out;
}
// Verteilt die Punkte des Auges gleichmäßig auf Linienzüge. Das dritte Feld sagt: Hier setzt der Stift neu an.
export function spread(lines, goal, all = 1296) {
    const long = lines.map((l) => l.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0)), use = lines.map((l, i) => [l, long[i]]).filter((x) => x[1] > 3).sort((a, b) => b[1] - a[1]).slice(0, 60), sum = use.reduce((s, x) => s + x[1], 0), out = []; if (!sum) return null;
    for (const [l, len] of use) { const n = Math.max(4, Math.floor((len / sum) * (all - 240))); let i = 1, gone = 0, step = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]); for (let j = 0; j < n && out.length < all; j++) { const want = (len * j) / (n - 1); while (gone + step < want && i < l.length - 1) { gone += step; i++; step = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); } const t = step ? Math.min(1, (want - gone) / step) : 0; out.push([(l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t - goal.x) / goal.r, (l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t - goal.y) / goal.r, !j]); } }
    while (out.length < all) out.push([out.at(-1)[0], out.at(-1)[1], false]); return out;
}
const words = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
// Die Umrisse einer Zeile Text, so wie sie gerade auf der Seite steht
function textLines(e, goal) {
    try {
        const r = words(e), s = getComputedStyle(e), k = 2, c = document.createElement("canvas"), w = (c.width = Math.ceil(r.width * k) + 8), h = (c.height = Math.ceil(r.height * k) + 8), g = c.getContext("2d", { willReadFrequently: true });
        g.font = `${s.fontWeight} ${parseFloat(s.fontSize) * k}px ${s.fontFamily}`; const m = g.measureText(e.textContent), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent; g.fillText(e.textContent, 4, 4 + (r.height * k - up - down) / 2 + up);
        const d = g.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
        return spread(outline(a, w, h).map((l) => l.map((p) => [r.left + (p[0] + 0.5 - 4) / k, r.top + (p[1] + 0.5 - 4) / k])), goal);
    } catch (x) { console.error(x); return null; }
}

export class Blick {
    // tools: { $, el, get() { c, colors, base, doing, rest }, still(), symbols() Symbole erlaubt?, wish() gewünschtes Symbol oder "", fresh() wählt das nächste, paint(box), playing(), hear(z) was zu hören ist }
    constructor(tools) { Object.assign(this, tools, { phase: "weg", busy: false, times: [], run: 0, next: 0, last: "bild", greeted: 0, on: false, piece: null, playAt: 0, demo: "", hop: 0, dance: new Tanz(), brake: new Bremse() }); setInterval(() => this.tick(), 500); }
    get sign() { return this.$("homeSign"); }
    get home() { return this.$("home"); }
    // Hat das Auge gerade den Platz des Symbols?
    get active() { const { modus } = this.get().c; return modus !== "aus" && (modus === "immer" || !this.still()) && this.phase !== "fertig"; }
    // Abwechselnd: Auge, Uhrzeit, Auge, Bild. Immer nur eins davon, groß in der Mitte.
    get swap() { const { modus, start } = this.get().c; return this.active && modus === "zwischen" && start === "wechsel" && !this.home.classList.contains("musik"); }
    dress() { const l = this.home.classList; l.toggle("wechsel", this.swap); l.toggle("zeit", this.phase === "uhr"); l.toggle("nurring", this.phase === "ring" && this.get().c.modus === "zwischen" && this.get().c.start === "wechsel"); this.sign.classList.toggle("zu", this.active && this.phase !== "bild"); }
    get seen() { return !this.home.hidden && !document.hidden && !this.get().rest; }
    after(s, fn) { const r = this.run; this.times.push(setTimeout(() => { if (this.run === r) fn(); }, s * 1000)); }
    halt() { this.drop(); this.playAt = 0; this.run++; this.times.forEach(clearTimeout); this.times = []; this.busy = false; this.home.classList.remove("ohneuhr", "geburt"); this.sign.classList.remove("starr"); if (this.m) { this.m.form = null; this.m.morph = this.m.morphZiel = this.m.zu = 0; } }
    reset(phase = "weg") { this.halt(); this.phase = phase; this.off(); this.home.classList.remove("augring"); }
    off() { this.on = false; if (this.sheet) this.sheet.style.opacity = "0"; }
    drop() { if (this.piece) { this.piece.end(); this.piece = null; } }
    feel(mind, s) { this.glad = performance.now() + s * 1000; }
    // So lange bleibt es Auge. Manchmal fällt ihm dabei etwas ein.
    rest(s) { const c = this.get().c, [a, b] = PACE[c.spiel]; this.wait(s); this.playAt = c.modus === "immer" ? Date.now() + (a + Math.random() * b) * 1000 : Math.random() < (CHANCE[c.spiel] || (c.funke ? 0.35 : 0)) ? Date.now() + 2000 : 0; }
    play(art) { this.playAt = 0; if (!art) return; this.drop(); this.piece = new Einfall(this, this.thing, art); this.next = Math.max(this.next, Date.now() + (PLAYS[art][0] + 2) * 1000); }
    // Aus den Einstellungen zum Vorführen ausgesucht. Gibt zurück, was fehlt, sonst "".
    show(art) {
        if (this.get().c.modus === "aus") return "Schalte zuerst das Auge ein."; if (this.still()) return "Bewegungen sind gerade ausgeschaltet."; if (this.playing()) return "Dafür muss die Musik aus sein.";
        if (this.phase === "fertig") this.phase = "weg"; this.demo = art; return "";
    }
    wait(s) { this.next = Date.now() + s * 1000; }

    // Schaut zweimal in der Sekunde nach, was dran ist
    tick() {
        if (this.home.hidden) { if (this.busy || this.phase === "ring") this.reset(); return; }
        const x = this.get(), c = x.c, song = this.home.classList.contains("musik"), mode = c.modus, frozen = this.still(), kind = [mode, c.start, c.zeigt].join();
        if (this.kind !== kind) { if (this.kind) { this.reset(); this.greeted = 0; } this.kind = kind; } this.dress();
        if (mode === "aus" || (frozen && (song || mode !== "immer"))) { if (this.phase !== "weg") this.reset(); return; }
        if (!this.seen) return; if (this.on) this.draw();
        if (song) { this.demo = ""; if (c.musik) { if (this.phase !== "ring") this.toRing(); } else if (this.phase !== "weg") this.reset(); return; }
        if (this.phase === "ring") { this.halt(); this.home.classList.remove("augring"); this.phase = "auge"; this.at = "zeichen"; this.place = null; this.rest(c.sekunden); return; }
        if (this.busy || this.phase === "fertig") return;
        if (this.phase === "weg") return this.start(mode, frozen); if (frozen) return this.freeze();
        if (this.piece) { if (/hoert|spricht/.test(x.doing) || this.wish()) this.drop(); else return; }
        if (this.demo) { if (this.phase !== "auge") return this.toEye(); this.play(this.demo); this.demo = ""; return; }
        const wish = this.wish(), now = Date.now(), ripe = now > this.next && !x.doing;
        if (this.phase === "auge" && !wish && !x.doing && this.playAt && now > this.playAt) { this.play(pickPlay(c, x.base)); if (this.piece) return; }
        if (this.phase === "auge") { if (wish) this.toPicture(true); else if (mode !== "immer" && ripe) { if (mode === "zwischen" && (!this.symbols() || (!this.poke && c.zeigt !== "bilder" && this.last === "bild"))) { if (this.swap) this.toClock(); else this.greet(); } else if (this.symbols()) this.toPicture(); else this.reset("fertig"); } }
        else if (wish ? this.phase === "uhr" || wish !== this.shown : mode === "immer" || (mode === "zwischen" && (/hoert|spricht/.test(x.doing) || now > this.next))) this.toEye();
    }
    start(mode, frozen) {
        const c = this.get().c; this.phase = "auge"; this.sign.classList.add("zu"); this.come("zeichen", true); if (frozen) return this.freeze();
        // Beim Öffnen entsteht zuerst die Uhrzeit
        this.m.zuQ = 1; this.m.zu = 0; const hello = mode !== "immer" && !this.demo && Date.now() - this.greeted > 600000; if (mode === "begegnung" || hello) this.wait(hello && mode !== "begegnung" ? 1.5 : 7); else this.rest(c.sekunden); if (hello) { this.greeted = Date.now(); this.last = "bild"; if (mode === "begegnung" || (!this.swap && c.zeigt !== "bilder")) this.greet(true); }
    }
    freeze() { const s = JSON.stringify([this.get(), this.sign.offsetWidth]); if (s === this.froze && this.sheet.style.opacity === "1") return; this.froze = s; this.on = false; this.place = null; this.where(); this.pos = { ...this.place }; this.size(this.pos.r); this.put(); this.look(); this.m.stim = this.get().base; for (let i = 0; i < 12; i++) this.m.bild(0.3); this.sheet.style.opacity = "1"; }

    // Es schließt sich, seine Linien werden zu lines(goal), dann übernimmt show()
    become(goal, lines, show) {
        const m = this.m; this.busy = true; m.zu = 1;
        this.after(0.95, () => { const p = goal(); m.form = lines(p); if (m.form) { this.goal = this.local(p); this.at = "ziel"; m.morphZiel = 1; } else show(); });
        this.after(2.2, show); this.after(2.8, () => { this.sheet.style.opacity = "0"; }); this.after(3.5, () => { this.off(); this.halt(); this.wait(this.get().c.halten); });
    }
    toClock() { const e = this.$("homeTime"); this.last = "uhr"; this.become(() => this.around(words(e)), (p) => textLines(e, p), () => { this.phase = "uhr"; this.dress(); }); }
    // Die Uhrzeit entsteht an ihrem Platz und bleibt stehen, das Auge kehrt an seinen zurück
    greet(first) {
        this.last = "uhr"; const m = this.m, time = this.$("homeTime"); this.busy = true; this.home.classList.add("ohneuhr"); this.come("uhr", first); const t = first ? 0.8 : 1.7;
        this.after(t, () => { m.zu = 1; });
        this.after(t + 0.85, () => { this.goal = this.around(words(time)); m.form = textLines(time, this.goal); this.goal = this.local(this.goal); this.at = "ziel"; m.morphZiel = m.form ? 1 : 0; });
        this.after(t + 2.15, () => this.home.classList.remove("ohneuhr")); this.after(t + 2.6, () => { this.sheet.style.opacity = "0"; });
        this.after(t + 3.4, () => { m.form = null; m.morph = m.morphZiel = 0; m.zuQ = 1; m.zu = 0; this.come("zeichen", true); this.busy = false; const c = this.get().c; if (c.modus === "begegnung") this.wait(5); else this.rest(c.sekunden); });
    }
    toPicture(wish) {
        const s = this.sign; this.poke = false; if (!wish) this.fresh(); if (!this.paint(s)) { this.wait(4); return; }
        // Es hält still, bis die Linien es nachgezeichnet haben, sonst passt beides nicht aufeinander
        const up = s.querySelector(".gm-auf"); if (up) up.className = "gm-auf"; s.classList.add("starr"); this.shown = s.dataset.motif; this.last = "bild";
        this.become(() => aim(s.firstElementChild), (p) => linesOf(s, p), () => this.open());
    }
    open() { this.phase = "bild"; this.dress(); this.after(0.6, () => this.sign.classList.remove("starr")); }
    toEye() {
        const s = this.sign; s.classList.add("starr"); const time = this.phase === "uhr" ? this.$("homeTime") : null, p = time ? this.around(words(time)) : aim(s.firstElementChild || s); this.busy = true; this.phase = "auge"; this.come("zeichen", true); const m = this.m; m.form = time ? textLines(time, p) : linesOf(s, p); this.goal = this.local(p); this.at = "ziel"; this.pos = null; m.morph = m.morphZiel = m.form ? 1 : 0; m.zu = m.zuQ = 1;
        this.after(0.3, () => this.dress()); this.after(0.5, () => { m.morphZiel = 0; }); this.after(1.8, () => { m.form = null; m.morph = 0; m.zu = 0; this.at = "zeichen"; this.busy = false; this.rest(this.get().c.sekunden); });
    }
    // Die Scheibe wächst aus dem Auge, es bleibt in ihrer Mitte
    toRing() { this.halt(); this.phase = "ring"; const fresh = !this.on; this.home.classList.add("augring", "geburt"); this.come("ring", fresh); this.after(1.8, () => this.home.classList.remove("geburt")); }
    tap() {
        if (!this.active) return false; if (this.busy || this.still()) return true;
        if (this.phase === "bild") { this.next = 0; this.toEye(); this.after(2.6, () => { this.next = 0; this.poke = true; }); return true; }
        this.drop(); const m = this.m; this.glad = performance.now() + 4000; m.blinz = 0.3; m.pegelZiel = 0.6; m.blickZiel = [0, 0]; m.naechsterBlick = m.uhr + 2; if (this.get().c.modus !== "immer" && this.symbols()) { this.next = Date.now() + 1200; this.poke = true; } return true;
    }

    // Wo es hingehört, gemessen in der Startseite, damit es mitscrollt
    local(p) { const b = this.box.getBoundingClientRect(); return { x: p.x - b.left, y: p.y - b.top, r: p.r }; }
    around(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.max(r.width, r.height) / 2 / 1.32 }; }
    where() {
        const c = this.get().c; if (this.at === "ziel") { this.place = this.goal; return; }
        if (this.at === "uhr") { this.place = this.local(this.around(words(this.$("homeTime")))); return; }
        const e = this.at === "ring" ? this.$("musicDisc") : this.sign, w = e.offsetWidth, r = e.getBoundingClientRect(), { k, room } = spot(Math.min(0.86, (0.72 * c.groesse) / 100), c.tanz); this.room = room; if (w) this.place = this.local({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: this.at === "ring" ? w * 0.5 * k : (w / 2) * (this.swap ? Math.min(1.12, (0.8 * c.groesse) / 100) : 1) });
    }
    come(at, jump) {
        if (!this.sheet) { this.box = this.el("div"); this.box.id = "homeEye"; this.box.setAttribute("aria-hidden", "true"); this.sheet = this.el("canvas"); this.thing = this.el("div"); this.thing.id = "homeThing"; this.box.append(this.sheet, this.thing); this.home.append(this.box); this.m = motor(this.sheet); this.base = 0; }
        this.at = at; this.place = null; if (jump) this.pos = null; this.sheet.style.opacity = "1"; this.on = true; this.draw();
    }
    look() { const x = this.get(); this.m.technik = KIND[x.c.art]; this.m.stufe = this.brake.level(x.c.spar); this.m.farben = x.colors.map(hex); return x; }
    size(r) {
        if (this.base && r < this.base * 1.05 && r > this.base * 0.7) return; this.base = r; const css = Math.round(r * 3), px = Math.min([640, 440, 320][this.brake.level(this.get().c.spar)], Math.round(css * (devicePixelRatio || 1)));
        Object.assign(this.sheet.style, { width: `${css}px`, height: `${css}px`, margin: `${-css / 2}px 0 0 ${-css / 2}px` }); if (this.sheet.width !== px) { this.sheet.width = this.sheet.height = px; this.drawn = 0; }
    }
    put(y = 0, x = null) { const p = this.pos; this.sheet.style.transform = `translate3d(${(p.x + (x ? x[0] * p.r : 0)).toFixed(2)}px,${(p.y + (x ? x[1] * p.r : y)).toFixed(2)}px,0) ${shaped(x ? { shape: x.slice(2, 5) } : this.piece, p.r / this.base)}`; }
    draw() { if (this.looping) return; this.looping = true; this.step = this.drawn = 0; const f = (z) => { if (!this.on || !this.seen) { this.looping = false; return; } this.frame(z); requestAnimationFrame(f); }; requestAnimationFrame(f); }
    feeling(x, z) {
        const t = Date.now(); if (this.busy) return "denkt"; if (this.piece) return this.piece.mood; if (x.doing) return { hoert: "neugierig", denkt: "denkt" }[x.doing] || (x.base === "beleidigt" ? x.base : "froh"); if (this.at === "ring" && x.c.tanz) return mindOf(this.dance, this.playing()); if (this.at === "ring" || z < this.glad) return "froh"; if (TIRED.test(x.base)) return x.base;
        if (!(t < this.turnAt)) { const l = x.base === "froh" ? ["froh", "neugierig", "ruhig"] : ["ruhig", "ruhig", "neugierig", "denkt"]; this.turnAt = t + 6000 + Math.random() * 7000; this.own = l[Math.floor(Math.random() * l.length)]; } return this.own;
    }
    frame(z) {
        const m = this.m, dt = this.step ? Math.max(0, Math.min(0.2, (z - this.step) / 1000)) : 0.02; this.step = z; if (!this.place || this.at === "ziel" || z - this.saw > 250) { const was = this.place; this.saw = z; this.where();
            // Rutscht nur die Seite, rutscht es ohne Verzug mit
            if (was && this.pos && this.at !== "ziel" && this.place) { this.pos.x += this.place.x - was.x; this.pos.y += this.place.y - was.y; } } let Z = this.place; if (!Z) return;
        if (!this.pos) { this.pos = { ...Z }; this.vx = this.vy = 0; } if (this.piece && (this.piece.over || this.at !== "zeichen")) { this.drop(); if (this.get().c.modus === "immer") this.rest(0); }
        const s = this.piece, c = this.get().c; let far = 16, calm = 7; if (s) { Z = s.step(dt, Z, this.box.clientWidth, this.box.clientHeight, c.tempo !== "aus"); far = Z.far; calm = Z.calm; } m.eile = Boolean(s);
        const p = this.pos, n = s && s.path ? 0 : Math.ceil(dt / 0.02), d = dt / (n || 1);
        for (let i = 0; i < n; i++) { this.vx += ((Z.x - p.x) * far - this.vx * calm) * d; this.vy += ((Z.y - p.y) * far - this.vy * calm) * d; p.x += this.vx * d; p.y += this.vy * d; } p.r += (Z.r - p.r) * (1 - Math.exp(-dt * 4));
        // Fertig verwandelt liegt es genau auf dem Bild
        if (this.at === "ziel" && m.morph > 0.4) { const i = (m.morph - 0.4) / 0.6; p.x += (Z.x - p.x) * i; p.y += (Z.y - p.y) * i; p.r += (Z.r - p.r) * i; }
        this.size(Math.max(p.r, Z.r)); this.hop = Math.max(0, this.hop - dt); const ring = this.at === "ring" && c.tanz, dance = ring ? this.dance.step(dt, this.hear(z), this.playing(), this.room) : null; this.put(this.at === "ziel" || (s && s.path) ? 0 : (c.tempo === "aus" ? 0 : Math.sin(z / 1300) * p.r * 0.03) - (this.hop ? Math.abs(Math.sin(this.hop * 7)) * Math.min(1, this.hop) * 0.3 * p.r : 0), dance);
        if (this.drawn && z - this.drawn < m.pause() - 6) return; const gap = this.drawn ? Math.min(0.4, (z - this.drawn) / 1000) : 0.05; this.drawn = z || 1; const x = this.look();
        m.stim = this.feeling(x, z); m.musik = this.at === "ring" && this.playing(); if (x.doing === "spricht" || m.musik) m.pegelZiel = Math.max(m.pegelZiel, 0.12 + 0.5 * Math.abs(Math.sin(z / 97) * Math.sin(z / 233))); m.wx = this.vx / p.r; m.wy = this.vy / p.r; if (ring) lively(this.dance, m);
        const start = performance.now(); m.bild(gap); if (this.brake.add(performance.now() - start, c.spar)) this.base = 0;
    }
}
