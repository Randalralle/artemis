// Pinselstriche für die eigenen Bilder: prüfen, als Zeichnung zeigen, als Foto für den zweiten Blick malen
import { COL, PLAIN, TONES5 } from "./palette.js";
export const HOCH = { quadrat: 200, quer: 140, hoch: 250 }, MAXTEXT = 9000;
const NEED = { M: 2, L: 2, C: 6, Q: 4, A: 7, Z: 0 }, ARTEN = ["linie", "flaeche", "licht", "deckt"], LAUF = ["hoch", "quer", "kreis"], TONE = [...TONES5, "weiss"];
const cut = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = (v) => Math.round(cut(v, -120, 370) * 10) / 10;
// Nur große Befehle mit der richtigen Zahl an Werten. Alles andere wird zu null
export function pfad(d) {
    if (typeof d !== "string" || d.length > 4000 || !/^\s*M[\sMLCQAZ0-9.,+-]*$/.test(d)) return null; const out = [];
    for (const [, k, rest] of d.matchAll(/([MLCQAZ])([^MLCQAZ]*)/g)) {
        const n = (rest.match(/[+-]?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number), need = NEED[k]; if (!need) { if (n.length) return null; out.push([k]); continue; }
        if (!n.length || n.length % need || n.some((x) => !Number.isFinite(x))) return null;
        for (let i = 0; i < n.length; i += need) { const v = n.slice(i, i + need), b = k === "M" && i ? "L" : k; out.push(b === "A" ? [b, cut(Math.abs(v[0]), 0.1, 400), cut(Math.abs(v[1]), 0.1, 400), Math.round(v[2]) || 0, v[3] ? 1 : 0, v[4] ? 1 : 0, r1(v[5]), r1(v[6])] : [b, ...v.map(r1)]); }
    }
    return out.length > 1 && out.length <= 200 ? out : null;
}
const write = (p) => p.map((b) => b[0] + b.slice(1).join(" ")).join("");
const tone = (x) => { const t = String(x || "").toLowerCase().trim().replace("ü", "ue").replace("ß", "ss"); return TONE.includes(t) || /^#[0-9a-f]{6}$/.test(t) ? t : ""; };
const num = (v, a, b, or) => { const n = Number(v); return v !== null && v !== "" && v !== undefined && Number.isFinite(n) ? Math.round(cut(n, a, b) * 100) / 100 : or; };
// Nimmt die Antwort der KI (art, farbe …) und auch schon gespeicherte Striche (a, f …). schon: was bereits auf dem Bild ist
export function striche(list, schon = []) {
    const out = []; let long = schon.reduce((n, x) => n + x.d.length, 0);
    for (const o of (Array.isArray(list) ? list : []).slice(0, Math.max(0, 60 - schon.length))) {
        if (!o || typeof o !== "object") continue; const p = pfad(o.d); if (!p) continue; const d = write(p); if ((long += d.length) > MAXTEXT) break;
        const art = String(o.a || o.art || "").toLowerCase().replace("ä", "ae"), a = ARTEN.includes(art) ? art : "linie", g = tone(o.g || o.farbe2), v = String(o.v || o.verlauf || "").toLowerCase(), x = { d, a, f: tone(o.f || o.farbe) || "weiss", o: num(o.o ?? o.deckkraft, 0.05, 1, a === "flaeche" ? 0.7 : 1) };
        if (a === "linie") x.s = num(o.s ?? o.dick, 0.3, 40, 2); if (a === "flaeche") { if (g) x.g = g; if (LAUF.includes(v)) x.v = v; else if (g) x.v = "hoch"; } out.push(x);
    }
    return out;
}
const high = (w) => HOCH[w.format] || 200, stops = (x) => [[0, x.f, 1], ...(x.a === "licht" ? [[0.45, x.f, 0.38]] : []), [1, x.g || x.f, x.g ? 1 : 0]], round = (x) => x.a === "licht" || x.v === "kreis";
let nr = 0;
// Zum Rand hin verliert es sich im Schwarz
const RAND = [["o", 0, 0, 0, 1], ["u", 0, 1, 0, 0], ["l", 0, 0, 1, 0], ["r", 1, 0, 0, 0]], saum = (k, h) => ({ o: [-1, -1, 202, 27], u: [-1, h - 26, 202, 27], l: [-1, -1, 27, h + 2], r: [174, -1, 27, h + 2] })[k];
export function gemalt(w) {
    const h = high(w), n = ++nr, c = (f) => COL[f] || f, defs = [], out = w.striche.map((x, i) => {
        if (x.a === "linie") return `<path class="zug" d="${x.d}" fill="none" stroke="${c(x.f)}" stroke-width="${x.s}" stroke-opacity="${x.o}"/>`; if (x.a === "deckt") return `<path d="${x.d}" fill="#000"/>`;
        if (x.a === "flaeche" && !x.v) return `<path d="${x.d}" fill="${c(x.f)}" fill-opacity="${x.o}"/>`; const id = `ml${n}x${i}`, t = round(x) ? "radialGradient" : "linearGradient";
        defs.push(`<${t} id="${id}"${round(x) ? "" : x.v === "quer" ? ' x2="1" y2="0"' : ' x2="0" y2="1"'}>${stops(x).map(([o, f, a]) => `<stop offset="${o}" stop-color="${c(f)}" stop-opacity="${a}"/>`).join("")}</${t}>`); return `<path d="${x.d}" fill="url(#${id})" fill-opacity="${x.o}"/>`;
    });
    for (const [k, x1, y1, x2, y2] of RAND) { const [x, y, b, l] = saum(k, h); defs.push(`<linearGradient id="ml${n}${k}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#000"/><stop offset=".35" stop-color="#000" stop-opacity=".72"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`); out.push(`<rect x="${x}" y="${y}" width="${b}" height="${l}" fill="url(#ml${n}${k})"/>`); }
    return `<svg viewBox="0 0 200 ${h}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs>${defs.join("")}</defs>${out.join("")}</svg>`;
}
// Es entsteht vor den Augen, Strich für Strich in der Reihenfolge, in der gemalt wurde. Liefert, wie viele Sekunden das dauert
export function entsteht(box, w) {
    const l = [...box.querySelectorAll("path")], long = w.striche.map((x) => (x.a === "linie" ? cut(x.d.length / 130, 0.5, 1.8) : x.a === "deckt" ? 0.2 : 0.9)), all = long.reduce((n, x) => n + x, 0) * 0.62, k = Math.min(1, 13 / (all || 1)); let at = 0.3;
    l.forEach((p, i) => { const x = w.striche[i]; if (!x || !p.animate) return; const opt = { delay: at * 1000, duration: long[i] * Math.max(0.5, k) * 1000, easing: "ease-in-out", fill: "backwards" }; at += long[i] * 0.62 * k; if (x.a === "linie") { p.setAttribute("pathLength", "1"); const a = p.animate([{ strokeDasharray: "1 1.1", strokeDashoffset: "1.05" }, { strokeDasharray: "1 1.1", strokeDashoffset: "0" }], opt); a.onfinish = () => p.removeAttribute("pathLength"); } else p.animate([{ opacity: 0 }, { opacity: 1 }], opt); });
    return at + 1;
}
// Grob, wo ein Strich liegt, damit Verläufe auch im Foto sitzen
export function kasten(d) { const X = [], Y = []; let l = [0, 0]; for (const b of pfad(d) || []) { if (b[0] === "Z") continue; const e = b.slice(-2); if (b[0] === "A") { const r = Math.max(b[1], b[2]), m = [(l[0] + e[0]) / 2, (l[1] + e[1]) / 2]; X.push(m[0] - r, m[0] + r); Y.push(m[1] - r, m[1] + r); } else for (let i = 1; i < b.length; i += 2) { X.push(b[i]); Y.push(b[i + 1]); } l = e; } const x = Math.min(...X), y = Math.min(...Y); return [x, y, Math.max(1, Math.max(...X) - x), Math.max(1, Math.max(...Y) - y)]; }
export function foto(w, size = 440) {
    const h = high(w), k = size / 200, cv = document.createElement("canvas"), g = cv.getContext("2d"), c = (f, a) => { const t = PLAIN[f] || f; return `rgba(${[1, 3, 5].map((i) => parseInt(t.slice(i, i + 2), 16)).join(",")},${a})`; }; cv.width = size; cv.height = Math.round(h * k); g.fillStyle = "#000"; g.fillRect(0, 0, cv.width, cv.height); g.scale(k, k); g.lineCap = g.lineJoin = "round";
    for (const x of w.striche) {
        const p = new Path2D(x.d); g.globalAlpha = x.a === "deckt" ? 1 : x.o; if (x.a === "linie") { g.strokeStyle = c(x.f, 1); g.lineWidth = x.s; g.stroke(p); continue; } if (x.a === "deckt" || !(x.v || x.a === "licht")) { g.fillStyle = x.a === "deckt" ? "#000" : c(x.f, 1); g.fill(p); continue; }
        // Der Verlauf gilt für den Kasten der Form, wie in der Zeichnung
        const [bx, by, bw, bh] = kasten(x.d), v = round(x) ? g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5) : g.createLinearGradient(0, 0, x.v === "quer" ? 1 : 0, x.v === "quer" ? 0 : 1); for (const [o, f, a] of stops(x)) v.addColorStop(o, c(f, a));
        g.save(); g.clip(p); g.translate(bx, by); g.scale(bw, bh); g.fillStyle = v; g.fillRect(-0.01, -0.01, 1.02, 1.02); g.restore();
    }
    return cv.toDataURL("image/jpeg", 0.85).split(",")[1];
}
