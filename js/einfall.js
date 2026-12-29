// Kleine Einfälle des Auges: Ab und zu macht es von selbst etwas. Startseite und Seelenbild benutzen sie gemeinsam.
// Je Einfall: Dauer in Sekunden, ob es dafür umherschweben muss, Name
export const PLAYS = {
    funke: [8, 0, "Funken fangen"], verstecken: [10, 1, "Verstecken"], nah: [6, 1, "Ans Glas kommen"], ball: [8, 1, "Hüpfen wie ein Ball"], kullern: [8.5, 1, "Kullern"], niesen: [4.6, 0, "Niesen"],
    blase: [9, 0, "Seifenblase"], falter: [14, 0, "Schmetterling"], schnuppe: [6.5, 0, "Sternschnuppe"], einnicken: [9.5, 0, "Einnicken"]
};
export const CHANCE = { aus: 0, selten: 0.2, normal: 0.45, oft: 0.85 }, PACE = { aus: [45, 90], selten: [240, 240], normal: [60, 90], oft: [20, 35] };
// Der gezeichnete Schmetterling: ein Flügel, einmal gespiegelt, und der Körper
const WING = '<svg viewBox="0 0 100 200" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 92C14 50 48 24 78 34C94 40 86 78 64 94C46 106 18 106 5 100Z" fill="var(--p-blau)" stroke="none" opacity="0.28"/><path d="M5 92C14 50 48 24 78 34C94 40 86 78 64 94C46 106 18 106 5 100Z" fill="none" stroke="var(--p-blau)" stroke-width="3.8"/><path d="M5 104C30 104 62 112 66 132C68 152 48 166 34 158C18 148 8 126 5 112Z" fill="var(--p-flieder)" stroke="none" opacity="0.28"/><path d="M5 104C30 104 62 112 66 132C68 152 48 166 34 158C18 148 8 126 5 112Z" fill="none" stroke="var(--p-flieder)" stroke-width="3.8"/><path d="M8 94C26 70 46 52 70 46M8 97C30 84 50 74 74 68M9 100C28 97 44 93 60 88M8 107C26 114 42 126 54 140M7 110C16 124 26 138 34 148" fill="none" stroke="var(--p-blau)" stroke-width="2.3" opacity="0.75"/><path d="M47 62a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" fill="none" stroke="var(--p-gelb)" stroke-width="2.9"/><path d="M52 62a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" fill="var(--p-gelb)" stroke="none" opacity="1"/><path d="M73.6 46a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0M75.8 58a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0M72 72a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" fill="#F5F5F4" stroke="none" opacity="0.9"/><path d="M43.5 134a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0M33 146a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" fill="var(--p-rosa)" stroke="none" opacity="1"/><path d="M2 74C6 58 16 48 26 46" fill="none" stroke="#F5F5F4" stroke-width="2.9"/><path d="M24.4 45a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0" fill="#F5F5F4" stroke="none" opacity="1"/></svg>', BODY = '<svg viewBox="0 0 200 200" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M100 74C105 80 105 96 103 112C102 128 101 138 100 142C99 138 98 128 97 112C95 96 95 80 100 74Z" fill="#F5F5F4" stroke="none" opacity="0.4"/><path d="M100 74C105 80 105 96 103 112C102 128 101 138 100 142C99 138 98 128 97 112C95 96 95 80 100 74Z" fill="none" stroke="#F5F5F4" stroke-width="2.9"/></svg>';
let pot = [];
// Welcher kommt dran? Erst wenn alle dran waren, geht es von vorn los. time = so viele Sekunden sind höchstens Zeit
export function pickPlay(c, mood, time = 99) {
    if (/schlaf|beleidigt/.test(mood)) return "";
    const all = Object.keys(PLAYS).filter((k) => (k === "funke" ? c.funke : c.spiel !== "aus") && PLAYS[k][0] <= time && !(PLAYS[k][1] && c.tempo === "aus") && (mood !== "muede" || k === "einnicken" || k === "niesen")); if (!all.length) return "";
    let free = all.filter((k) => !pot.includes(k)); if (!free.length) { const last = pot.at(-1); pot = pot.filter((k) => !all.includes(k)); free = all.filter((k) => k !== last || all.length === 1); }
    const k = free[Math.floor(Math.random() * free.length)]; pot.push(k); return k;
}

const soft = (z) => { const k = Math.max(0, Math.min(1, z)); return k * k * (3 - 2 * k); }, TURN = Math.PI * 2;
export class Einfall {
    // eye: { m Zeichner, pos { x, y, r }, vx, vy, hop, feel(Stimmung, Sekunden) }, thing: das kleine Ding daneben
    constructor(eye, thing, art) { Object.assign(this, { eye, thing, art, t: 0, long: PLAYS[art][0], side: Math.random() < 0.5 ? -1 : 1, z: Math.random() * 6, did: {}, mood: "neugierig", shape: null, path: null, spot: null }); thing.className = ""; thing.replaceChildren(); thing.style.opacity = "0"; thing.dataset.art = art; }
    get over() { return this.t >= this.long; }
    // Aufräumen: Auge auf, nichts verdreht, nichts liegen gelassen
    end() { this.eye.m.zu = 0; this.thing.style.opacity = "0"; this.thing.className = ""; this.thing.replaceChildren(); delete this.thing.dataset.art; }
    once(at, fn) { if (this.t >= at && !this.did[at]) { this.did[at] = true; fn(); } }
    ramp(a, b) { return soft((this.t - a) / (b - a)); }
    glad(s, hop) { this.eye.feel("froh", s); if (hop) this.eye.hop = Math.max(this.eye.hop || 0, hop); }
    see(x, y) { const m = this.eye.m, l = Math.max(1, Math.hypot(x, y)); m.blickZiel = [x / l, y / l]; m.naechsterBlick = m.uhr + 0.4; }
    at(x, y, r) { const p = this.eye.pos; this.see((x - p.x) / r / 1.4, (y - p.y) / r / 1.4); }
    put(x, y, r, turn = 0) { const s = this.thing.style; s.opacity = "1"; s.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${turn.toFixed(1)}deg) scale(${(r / 50).toFixed(3)})`; }
    make(name, n = 0, last = "") { this.thing.className = name; this.thing.replaceChildren(...Array.from({ length: n }, () => document.createElement("b")), ...(last ? [document.createElement(last)] : [])); }

    // Ein Schritt: Z = Ruheplatz { x, y, r }, W mal B = Spielfeld, moves = darf es schweben? Gibt zurück, wohin und wie straff es gezogen wird.
    step(dt, Z, W, B, moves) {
        this.t += dt; const { eye, t, side } = this, { m, pos: p } = eye, R = Z.r; let far = 2.6, calm = 3; this.mood = "neugierig";
        const stay = () => { this.spot = this.spot || [p.x, p.y]; Z = { x: this.spot[0], y: this.spot[1], r: R }; }, inside = (v, low, high) => Math.max(low, Math.min(high, v));
        if (this.art === "funke") {
            // Ein Lichtfunke schwirrt umher, es jagt ihm nach und fängt ihn
            const k = this.ramp(this.long - 1.5, this.long - 0.8), x0 = W / 2 + (Math.sin(t * 1.15 + this.z) * 0.76 + Math.sin(t * 2.7) * 0.2) * W * 0.46, y0 = B * (0.5 + 0.43 * Math.sin(t * 1.7 + this.z * 2)), x = x0 + (p.x - x0) * k, y = y0 + (p.y - y0) * k;
            this.once(0, () => this.make("licht")); this.at(x, y, R); stay(); if (t < this.long - 0.8) this.put(x, y, R * 0.42 * (0.85 + 0.25 * Math.sin(t * 13)));
            if (moves) { Z = { x: inside(x, Math.min(R, W / 2), Math.max(W - R, W / 2)), y: inside(y, R * 1.15, B - R * 1.15), r: R }; this.spot = [Z.x, Z.y]; far = 3.4; calm = 2.9; }
            this.once(this.long - 0.8, () => { this.thing.style.opacity = "0"; m.blinz = 0.3; m.pegelZiel = 0.7; this.glad(3, 0.6); });
        } else if (this.art === "verstecken") {
            // Huscht hinaus, lugt um die Ecke und kommt auf der anderen Seite wieder herein
            const edge = (k, s) => (s > 0 ? W + R * k : -R * k); far = 6; calm = 4.4; stay(); const y = this.spot[1];
            if (t < 2.4) { Z = { x: edge(1.6, side), y, r: R }; this.see(side, 0); } else if (t < 3.3) Z = { x: edge(1.6, side), y, r: R };
            else if (t < 6) { Z = { x: edge(0.18, side), y, r: R }; this.see(-side * 0.95, 0.12); this.once(4.7, () => { m.blinz = 0.3; }); } else if (t < 7.2) { Z = { x: edge(1.6, side), y, r: R }; far = 14; calm = 6.4; }
            else { this.once(7.2, () => { p.x = edge(1.6, -side); eye.vx = eye.vy = 0; this.glad(4); }); Z = { x: W / 2, y, r: R }; far = 9; calm = 4.4; this.mood = "froh"; this.see(0, 0); this.once(8.4, () => this.glad(3, 0.7)); }
        } else if (this.art === "nah") {
            // Kommt ganz nah ans Glas und schaut hinaus
            far = 5; calm = 4.4; Z = { x: W / 2, y: B / 2, r: t < 4.5 ? Math.max(R, Math.min(R * 1.75, W * 0.46, B * 0.44)) : R };
            if (t < 0.9) this.see(0, 0); else if (t < 2) this.see(-0.95, 0.05); else if (t < 3.1) this.see(0.95, 0.05); else this.see(0, 0.1);
            this.once(3.6, () => { m.blinz = 0.3; }); this.once(4.5, () => this.glad(2)); if (t > 4.5) this.mood = "froh";
        } else if (this.art === "ball") {
            // Fällt und hüpft aus, jeder Sprung etwas niedriger
            if (!this.path) {
                const g = B * 1.7, ground = B - R * 1.06, x0 = p.x, y0 = p.y, v0 = Math.sqrt(2 * g * Math.max(ground - y0, B * 0.3)), up = y0 > ground - B * 0.3 ? Math.sqrt(2 * g * Math.max(0, B * 0.3 - (ground - y0))) : 0, x1 = side > 0 ? W - R * 1.15 : R * 1.15, hops = []; let u = (up + v0) / g, v = v0;
                for (let i = 0; i < 7; i++) { v *= 0.78; hops.push([u, v]); u += (2 * v) / g; } this.long = u + 0.5;
                this.path = (t) => {
                    let n = -1, y, d = 9; while (n < 6 && t >= hops[n + 1][0]) n++;
                    if (n < 0) y = y0 - up * t + (g * t * t) / 2; else { const e = Math.min(t - hops[n][0], (2 * hops[n][1]) / g); y = ground - hops[n][1] * e + (g * e * e) / 2; }
                    hops.forEach((h, i) => { d = Math.min(d, Math.abs(t - h[0]) / (1 - i * 0.09)); }); const flat = 0.13 * Math.exp((-d * d) / 0.005) * (n < 1 ? 1 : 1 / (0.7 + n * 0.45)), w = Math.min(1, t / (this.long - 0.4)), way = soft(w < 0.6 ? w / 0.6 : 1 - ((w - 0.6) / 0.4) * 0.5);
                    return [x0 + (x1 - x0) * way, y + flat * R, 0, 1 + flat * 0.8, 1 - flat];
                };
            }
            this.see(side * 0.4, eye.vy > 0 ? 0.8 : -0.5); this.mood = "froh";
        } else if (this.art === "kullern") {
            // Rollt am Boden hin und her, danach ist ihm schwindlig
            if (!this.path) {
                const kx = p.x, ky = p.y, left = R * 1.15, right = W - R * 1.15, e1 = side > 0 ? right : left, e2 = side > 0 ? left : right, low = B - R * 1.08, k = (t, a, b) => soft((t - a) / (b - a)), end = ((W / 2 - kx) * 2.2) / R, full = Math.round(end / TURN) * TURN;
                this.path = (t) => { const a3 = k(t, 4.1, 5.5), x = kx + (e1 - kx) * k(t, 0.3, 1.8) + (e2 - e1) * k(t, 1.9, 4) + (W / 2 - e2) * a3; return [x, ky + (low - ky) * (k(t, 0.1, 1.3) - k(t, 7, 8.5)), ((x - kx) * 2.2) / R + (full - end) * a3 + (t > 5.5 ? Math.sin((t - 5.5) * 5) * 0.17 * Math.max(0, 1 - (t - 5.5) / 2.6) : 0), 1, 1]; };
            }
            if (t < 5.4) { this.see(0.8, -0.15); this.mood = "froh"; } else { this.mood = "denkt"; this.see(Math.cos(t * 6.5) * 0.7, Math.sin(t * 6.5) * 0.6); this.once(7.6, () => { m.blinz = 0.3; this.glad(2.5); }); }
        } else if (this.art === "niesen") {
            // Es kitzelt … und dann
            stay(); far = 9; calm = 4;
            if (t < 2.1) { const i = this.ramp(0.2, 2); this.mood = "denkt"; Z.r = R * (1 + 0.13 * i); Z.y -= R * 0.12 * i; this.see(0.15, -0.9); m.zu = 0.62 * i * (0.75 + 0.25 * Math.sin(t * 9)); this.shape = [Math.sin(t * 30) * 0.012 * i, 1, 1]; }
            else {
                this.once(2.1, () => { this.shape = null; m.zu = m.zuQ = 1; m.pegelZiel = 0.8; eye.vy += Math.min(R * 6, Math.max(0, B - R * 1.05 - p.y) * 6); eye.vx += side * Math.min(R * 2, Math.max(0, (side > 0 ? W - p.x : p.x) - R * 1.05) * 6); p.r = R * 0.88; this.make("staub", 7); this.put(p.x, p.y + R * 0.75, R); });
                this.once(2.55, () => { m.zu = 0; m.blinz = 0; }); this.once(3.1, () => { m.blinz = 0.3; }); this.once(3.5, () => { this.thing.style.opacity = "0"; }); this.see(t < 3.1 ? -0.8 : t < 3.9 ? 0.8 : 0, 0.1);
            }
        } else if (this.art === "blase") {
            // Eine Seifenblase steigt auf. Es muss sie einfach anstupsen
            this.once(0, () => { this.make("blase"); this.x0 = inside(p.x + side * W * 0.3, W * 0.16, W * 0.84); });
            if (t < 7.2) {
                let x = this.x0 + Math.sin(t * 1.3 + this.z) * W * 0.07, y = B * (1.12 - 0.62 * this.ramp(0, 5.2)) + Math.sin(t * 2.1) * R * 0.08; const i = this.ramp(5.6, 7.2), q = Math.atan2(y - p.y, x - p.x);
                x = inside(x + (p.x + Math.cos(q) * R * 1.42 - x) * i, R * 0.4, W - R * 0.4); y += (p.y + Math.sin(q) * R * 1.42 - y) * i; this.bx = x; this.by = y; this.at(x, y, R); this.put(x, y, R * 0.36); stay();
                if (moves && t > 1.5) { Z = { x: inside(x - side * R * 1.5, R * 1.15, W - R * 1.15), y: inside(y, R * 1.15, B - R * 1.15), r: R }; this.spot = [Z.x, Z.y]; far = 2.2; }
            } else {
                this.once(7.2, () => { this.thing.classList.add("plopp"); m.blinz = 0.3; const q = Math.atan2(p.y - this.by, p.x - this.bx); eye.vx += Math.cos(q) * R * 2.4; eye.vy += Math.sin(q) * R * 2.4; m.pegelZiel = 0.6; });
                this.once(7.7, () => { this.thing.style.opacity = "0"; }); this.once(8, () => this.glad(3, 0.6)); stay(); this.at(this.bx, this.by, R);
            }
        } else if (this.art === "falter") {
            // Ein Schmetterling setzt sich darauf. Es hält ganz still
            this.once(0, () => { this.make("falter", 2, "u"); this.thing.querySelectorAll("b").forEach((b) => { b.innerHTML = WING; }); this.thing.querySelector("u").innerHTML = BODY; }); stay(); Z.y = Math.max(Z.y, Math.min(B - R * 1.1, R * 1.7));
            const hx = p.x + side * R * 0.16, hy = p.y - R * 1.17, come = this.ramp(1.6, 4.4), leave = this.ramp(10, 13.4), x0 = side > 0 ? -R : W + R, x1 = side > 0 ? W + R * 1.4 : -R * 1.4, air = Math.max(1 - come, leave), sits = air < 0.02;
            const x = x0 + (hx - x0) * come + (x1 - hx) * leave + Math.sin(t * 2.3 + this.z) * R * 0.4 * air, y = B * 0.22 + (hy - B * 0.22) * come + (B * 0.1 - hy) * leave + (Math.sin(t * 5.1) * 0.22 + Math.sin(t * 2.9) * 0.2) * R * air;
            this.thing.classList.toggle("sitzt", sits); this.put(x, y, R * 0.62, (sits ? 6 : 16) * side); if (sits) { this.see(side * 0.2, -0.95); if (!(m.blinz > 0)) m.naechsterBlinz = Math.max(m.naechsterBlinz, m.uhr + 0.5); this.once(9.9, () => this.glad(4)); } else this.at(x, y, R); if (leave) this.mood = "froh";
        } else if (this.art === "schnuppe") {
            // Sternschnuppe: hinterherschauen, Augen zu, etwas wünschen
            stay(); const k = this.ramp(0.4, 1.7), x = side > 0 ? -W * 0.1 + W * 1.25 * k : W * 1.1 - W * 1.25 * k, y = B * (0.05 + 0.24 * k);
            if (t < 1.8) { if (t > 0.3) { this.once(0.3, () => this.make("schnuppe")); this.put(x, y, R * 0.5, Math.atan2(B * 0.24, side * W * 1.25) * 57.3); } this.at(x, y, R); }
            else { this.thing.style.opacity = "0"; this.see(0, 0); if (t < 4.4) { if (t > 2.1) m.zu = 1; this.mood = "ruhig"; } else { m.zu = 0; this.once(4.4, () => { this.glad(4, 0.9); m.pegelZiel = 0.5; }); this.mood = "froh"; } }
        } else if (this.art === "einnicken") {
            // Die Lider werden schwer, es sinkt ab und schreckt hoch
            stay(); this.mood = "muede"; if (moves) Z.y = Math.min(B - R * 1.1, Z.y + R * 0.55 * this.ramp(1, 6.6)); far = 3; calm = 3.4; this.see(0, 0.5);
            if (t < 6.8) { m.zu = Math.min(1, this.ramp(0.3, 5.6) * (1 + 0.28 * Math.sin(t * 2.4))); this.shape = [side * 0.16 * this.ramp(1.5, 6.4), 1, 1]; }
            else { this.once(6.8, () => { this.shape = null; m.zu = 0; eye.hop = 0.7; m.pegelZiel = 0.6; }); this.mood = "neugierig"; Z.y = this.spot[1]; far = 9; calm = 4.4; this.see(t < 7.7 ? -0.9 : t < 8.6 ? 0.9 : 0, 0); this.once(8.7, () => { m.blinz = 0.3; }); }
        }
        if (this.path) { const [x, y, turn, sx, sy] = this.path(this.t); if (dt) { eye.vx = (x - p.x) / dt; eye.vy = (y - p.y) / dt; } p.x = x; p.y = y; this.shape = [turn, sx, sy]; if (this.t > this.long - 0.05) eye.vx = eye.vy = 0; }
        return { ...Z, far, calm };
    }
}

// Kommt das Gerät nicht hinterher, zeichnet das Auge eine Weile einfacher. Danach versucht es wieder schön, nach jedem Fehlschlag mit längerer Wartezeit.
export class Bremse {
    constructor() { Object.assign(this, { extra: 0, count: 0, cost: 0, since: 0, free: 0, pause: 20 }); }
    // ms = so lange dauerte ein Bild. true = Die Stufe hat sich geändert.
    add(ms, saves, now = Date.now()) {
        this.count++; this.cost = this.cost * 0.93 + ms * 0.07; if (this.count < 40) return false; const reset = () => { this.count = this.cost = 0; };
        if (this.extra && now - this.since > this.pause * 1000) { this.extra = 0; this.free = now; reset(); return true; }
        if (this.extra + (saves ? 1 : 0) > 1 || this.cost <= (this.extra || saves ? 26 : 18)) return false;
        if (this.free) this.pause = now - this.free < 30000 ? Math.min(300, this.pause * 2) : 20; this.free = 0; this.since = now; this.extra++; reset(); return true;
    }
    level(saves) { return Math.min(2, this.extra + (saves ? 1 : 0)); }
}
