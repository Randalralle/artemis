// Das wachsende Bild: Jedes gelernte Thema ist ein Ast, Stern oder Blatt, Vertieftes wird größer, geschaffte Vorhaben blühen.
import { COL } from "./palette.js";
import { ART, BEIDE, STILE, lagen, stilisiert } from "./styles.js";
export const FORMS = { baum: "Baum", sternbild: "Sternbild", blume: "Blüte", galaxie: "Galaxie", kristall: "Eiskristall", ringe: "Jahresringe" };
const c = { gelb: COL.gelb }, col = [COL.tuerkis, "var(--p-blau)", COL.flieder, COL.rosa];

// items: [{ id, depth }] in der Reihenfolge des Lernens. Der Text enthält nur Zahlen und feste Farben.
// wie: "" bewegt in Lagen, "kachel" als ein stehendes Bild, "fern" ebenso mit weniger Einzelheiten
export function growSvg(form, items, won, stil = "klassisch", wie = "") {
        const fern = wie === "fern", neu = stil !== "klassisch" && Object.hasOwn(STILE, stil);
        items = items.slice(0, 60); won = Math.min(12, won);
        // Die Kennung legt fest, wie ein Thema aussieht: Bestehendes bleibt stehen, Neues kommt dazu
        const rnd = (id, k) => { let h = 2166136261 ^ k; for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
        const f1 = (x) => x.toFixed(1), rad = (g) => g * Math.PI / 180, lines = col.map(() => ""), dots = col.map(() => ""), glow = [], dot = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`;
        let base = "", ends = [];
        const leaf = (x, y, a, l, w) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = (x + X) / 2, my = (y + Y) / 2; return `M${f1(x)} ${f1(y)}Q${f1(mx + nx)} ${f1(my + ny)} ${f1(X)} ${f1(Y)}Q${f1(mx - nx)} ${f1(my - ny)} ${f1(x)} ${f1(y)}Z`; };
        if (form === "baum") {
            const h = 60 + Math.min(30, items.length) * 5, top = 380 - h;
            base = `M200 384C196 ${f1(384 - h * 0.4)} 206 ${f1(384 - h * 0.7)} 200 ${f1(top)}`;
            if (!items.length) dots[0] += leaf(200, top, rad(-40), 34, 12) + leaf(200, top, rad(-140), 34, 12);
            items.forEach((x, i) => {
                const k = i % 4, d = Math.min(8, x.depth), side = i % 2 ? 1 : -1, y = 380 - h * (0.35 + 0.65 * ((i * 0.618 + 0.4) % 1)), a = rad(-90 + side * (12 + 62 * rnd(x.id, 1))), l = Math.min(150, 58 + 13 * d + 45 * rnd(x.id, 2)), X = 200 + Math.cos(a) * l, Y = y + Math.sin(a) * l;
                lines[k] += `M200 ${f1(y)}Q${f1(200 + Math.cos(a) * l * 0.55)} ${f1(y - l * 0.1)} ${f1(X)} ${f1(Y)}`;
                for (let j = 0; j < 1 + Math.min(fern ? 3 : 5, d); j++) dots[k] += leaf(X, Y, a + rad((j % 2 ? 1 : -1) * Math.ceil(j / 2) * 38), 13 + d * 1.5, 5 + d * 0.5);
                ends.push([X, Y]);
            });
        } else if (form === "sternbild") {
            const p = [];
            if (!items.length) dots[1] += dot(200, 200, 4);
            items.forEach((x, i) => {
                const a = i * 2.39996 + rnd(x.id, 1) * 0.5, r = Math.min(178, 24 + 21 * Math.sqrt(i) + 14 * rnd(x.id, 2)), X = 200 + Math.cos(a) * r, Y = 200 + Math.sin(a) * r, k = i % 4;
                const near = p.slice().sort((m, n) => Math.hypot(m[0] - X, m[1] - Y) - Math.hypot(n[0] - X, n[1] - Y))[0];
                if (near) lines[k] += `M${f1(near[0])} ${f1(near[1])}L${f1(X)} ${f1(Y)}`;
                dots[k] += dot(X, Y, 3 + Math.min(8, x.depth) * 1.1);
                p.push([X, Y]);
            });
            ends = p;
        } else if (form === "galaxie") {
            glow.push(dot(200, 200, 9));
            items.forEach((x, i) => {
                // Zwei Arme; jedes Thema ist ein heller Stern mit kleinen Begleitern
                const k = i % 4, u = Math.sqrt((i + 1) / 61), a = (i % 2) * Math.PI + u * 5.2 + (rnd(x.id, 1) - 0.5) * 0.5, r = 22 + u * 150, X = 200 + Math.cos(a) * r, Y = 200 + Math.sin(a) * r;
                dots[k] += dot(X, Y, 2.6 + Math.min(8, x.depth) * 0.8);
                for (let j = 0; j < (fern ? 0 : 2 + Math.min(4, x.depth)); j++) { const g = rnd(x.id, 10 + j) * 6.283, q = 9 + 16 * rnd(x.id, 20 + j); dots[(k + 1) % 4] += dot(X + Math.cos(g) * q, Y + Math.sin(g) * q, 1.1); }
                ends.push([X, Y]);
            });
        } else if (form === "kristall") {
            // Sechsfach gespiegelt: jedes Thema ist ein Zackenpaar weiter außen am Arm
            const len = 34 + Math.min(146, items.length * 9), m = Math.min(16, items.length), six = [0, 1, 2, 3, 4, 5].map(j => rad(j * 60 - 90)), at = (a, x, y) => [200 + Math.cos(a) * x - Math.sin(a) * y, 200 + Math.sin(a) * x + Math.cos(a) * y];
            six.forEach(a => { const [X, Y] = at(a, len, 0); lines[1] += `M200 200L${f1(X)} ${f1(Y)}`; ends.push([X, Y]); });
            for (let i = 0; i < m; i++) {
                // Mehr als 16 Themen verstärken die vorhandenen Zacken
                const own = items.filter((x, j) => j % 16 === i), d = Math.min(10, own.reduce((n, x) => n + x.depth, 0)), k = i % 4, x = len * (i + 1) / (m + 1), l = Math.min(len - x + 8, x * 0.56, 12 + d * 4 + 8 * rnd(own[0].id, 1));
                if (fern && i % 3 && m > 6) continue;   // klein gezeichnet verschwimmen dichte Zacken zu Grau
                six.forEach(a => [1, -1].forEach(v => { const [X, Y] = at(a, x, 0), [U, V] = at(a, x + l * 0.5, v * l * 0.866); lines[k] += `M${f1(X)} ${f1(Y)}L${f1(U)} ${f1(V)}`; dots[k] += dot(U, V, (fern ? 4 : 1.5) + d * 0.18); }));
            }
        } else if (form === "ringe") {
            if (!items.length) glow.push(dot(200, 200, 6));
            items.forEach((x, i) => {
                // Zwölf Ringe zu je fünf Bögen, Vertieftes wird länger
                const ring = Math.floor(i / 5), r = 18 + ring * 14, k = i % 4, a = rad((i % 5) * 72 + 40 * rnd(ring, 3)), w = rad(Math.min(66, 16 + Math.min(8, x.depth) * 6 + 6 * rnd(x.id, 1))), P = (g) => `${f1(200 + Math.cos(g) * r)} ${f1(200 + Math.sin(g) * r)}`;
                lines[k] += `M${P(a)}A${r} ${r} 0 0 1 ${P(a + w)}`;
                ends.push([200 + Math.cos(a + w) * r, 200 + Math.sin(a + w) * r]);
            });
        } else {
            if (items.length) glow.push(dot(200, 200, 6));
            if (!items.length) dots[3] += [0, 72, 144, 216, 288].map(g => leaf(200, 200, rad(g - 90), 30, 11)).join("");
            items.slice().reverse().forEach((x, j) => {
                const i = items.length - 1 - j, a = i * 2.39996, r = 16 + 13 * Math.sqrt(i), k = i % 4, l = 26 + Math.min(8, x.depth) * 6 + 8 * rnd(x.id, 1), X = 200 + Math.cos(a) * r, Y = 200 + Math.sin(a) * r;
                lines[k] += leaf(X, Y, a, l, l * 0.42);
                dots[k] += dot(X + Math.cos(a) * l * 0.62, Y + Math.sin(a) * l * 0.62, 1.5 + Math.min(8, x.depth) * 0.45);
                ends.push([200 + Math.cos(a) * (r + l), 200 + Math.sin(a) * (r + l)]);
            });
        }
        // Geschaffte Vorhaben: Blüten an festen Stellen
        for (let i = 0; i < Math.min(won, ends.length); i++) glow.push(dot(ends[i][0], ends[i][1], form === "ringe" || form === "galaxie" ? 5 : 7));
        // Für die Stile in derselben Schreibweise wie die Symbole. Blätter bekommen Fläche und Umriss, damit Schraffur, Glas und Neon wirken.
        const L = (d, f, w, o) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" opacity="${o}"/>`, F = (d, f, o) => `<path d="${d}" fill="${f}" stroke="none" opacity="${o}"/>`, blatt = form === "baum" || !items.length, ring = form === "ringe";
        const path = (k) => (!lines[k] ? "" : (neu && form === "blume" ? F(lines[k], col[k], 0.22) : "") + L(lines[k], col[k], ring ? 6 : neu ? 2.2 : 1.8, ring ? 0.95 : neu ? 0.8 : 0.75)), dotp = (k) => (!dots[k] ? "" : neu && blatt ? F(dots[k], col[k], 0.35) + L(dots[k], col[k], 1.6, 1) : F(dots[k], col[k], 1));
        const stem = base ? L(base, "#B9B9B4", 5, 1) : "", blossoms = glow.length ? F(glow.join(""), c.gelb, 1) : "";
        const lay = form === "baum" ? [path(0) + dotp(0) + path(1) + dotp(1), stem + path(2) + dotp(2) + path(3) + dotp(3) + blossoms] : [[0, 1, 2, 3].map(path).join("") + dotp(0) + dotp(1), dotp(2) + dotp(3) + blossoms];
        // Ein junger Baum steht nicht unter viel leerem Himmel
        const top = form === "baum" ? Math.max(0, Math.floor(Math.min(290, ...ends.map(x => x[1] - 42)))) : 0, kopf = `viewBox="0 ${top} 400 ${400 - top}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
        // Das Feld ist hier 400 statt 200 breit: Verlauf und Drehpunkt mitnehmen
        const gross = (t) => t.replace(/rotate\((-?[\d.]+) 100 100\)/g, (_, w) => `rotate(${w / 2} 200 200)`).replace(/ (x1|y1|x2|y2)="(\d+)"/g, (_, k, n) => ` ${k}="${n * 2}"`), mal = (lage) => { const s = stilisiert(stil, lay.join(""), lage); return gross(s.defs + s.svg); };
        if (wie) return `<svg ${kopf}>${neu ? (BEIDE.includes(stil) && !fern ? mal(2) : "") + mal(1) : lay.join("")}</svg>`;
        if (!neu) return `<div class="wachs w-${form}">${lay.map(x => `<svg ${kopf}>${x}</svg>`).join("")}</div>`;
        // Die leere Zeichnung vorn hält den Platz frei
        const auf = ART[stil].auf[0];
        return `<div class="wachs neu w-${form}"><svg ${kopf}></svg>${lagen(stil, `<svg ${kopf}>${mal(1)}</svg>`, `<svg ${kopf}>${mal(2)}</svg>`, auf === "zeichnen" ? "spriessen" : auf)}</div>`;
}

// Ab 60 Themen ist ein Bild voll. Es bleibt klein im Hintergrund stehen, davor beginnt ein neues.
export const FULL = 60;
// list: Gelerntes in der Reihenfolge des Lernens, goals: Vorhaben. Geschaffte blühen in dem Bild, in dessen Zeit sie fielen.
export function generations(list, goals) {
    const n = Math.max(1, Math.ceil(list.length / FULL)), done = goals.filter((v) => v.stand === "geschafft").map((v) => v.neu || v.at);
    return Array.from({ length: n }, (_, i) => { const l = list.slice(i * FULL, (i + 1) * FULL), from = i ? l[0].at : "", to = i < n - 1 ? list[(i + 1) * FULL].at : "\uffff"; return { id: l.length ? l[0].id : "", von: l.length ? l[0].at : "", bis: l.length ? l.at(-1).at : "", items: l.map((x) => ({ id: x.id, depth: x.tiefe })), won: Math.min(12, done.filter((t) => t >= from && t < to).length) }; });
}

// Frühere Bilder: Plätze im Feld 400 × 600 als [x, y, Breite, Deckkraft], das jüngste vorn. Beim Baum ist y der Fuß des Stamms.
const WALD = [[62, 448, 140, 0.72], [338, 436, 128, 0.68], [200, 330, 104, 0.56], [92, 318, 96, 0.54], [312, 312, 96, 0.54], [30, 300, 84, 0.48], [370, 296, 84, 0.48], [250, 226, 70, 0.42], [150, 218, 70, 0.42], [60, 208, 62, 0.4], [335, 206, 62, 0.4], [205, 206, 60, 0.38], [105, 212, 60, 0.38], [290, 212, 58, 0.38]];
const ORTE = [[70, 70], [330, 60], [60, 480], [345, 490], [200, 60], [350, 170], [45, 185], [200, 545], [120, 135], [285, 130], [120, 560], [285, 560], [40, 330], [365, 350]];
// Alles hinter dem aktuellen Bild als eine stehende Zeichnung. Die 14 jüngsten sind zu erkennen, noch ältere stehen fern und winzig.
function earlier(form, stil, w) {
    const alt = w.slice().reverse(), f1 = (x) => String(Math.round(x * 10) / 10), farbe = col;
    const zufall = (g, k) => { let h = 7 + k * 101; for (const ch of g.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return ((h * 2654435761) >>> 0) / 4294967296; };
    const bild = (g, x, y, b, o, tr = "") => {
        const svg = growSvg(form, g.items, g.won, stil, "fern"), t = svg.match(/viewBox="0 (\d+) 400 (\d+)"/), h = b * Number(t[2]) / 400;
        return `<g opacity="${f1(o * 10) / 10}"${tr ? ` transform="${tr}"` : ""}><svg x="${f1(x - b / 2)}" y="${f1(form === "baum" ? y - h : y - h / 2)}" width="${f1(b)}" height="${f1(h)}" ${svg.slice(5)}</g>`;
    };
    const nah = alt.slice(0, 14), fern = alt.slice(14, 134);
    // Ganz alte: nur noch ein paar Punkte und Striche in einem gemeinsamen Pfad je Farbe
    const winzig = farbe.map(() => ""), strich = [];
    fern.forEach((g, i) => {
        const x = 6 + ((i * 0.618 + 0.3) % 1) * 388, y = form === "baum" ? 146 - (i % 4) * 7 : 10 + zufall(g, 1) * 580, k = i % 4, r = form === "baum" ? 4.5 : 1.6;
        if (form !== "baum" && form !== "blume" && Math.hypot(x - 200, y - 300) < 165) return;
        if (form === "baum") strich.push(`M${f1(x)} ${f1(y)}v-9`);
        if (form === "blume") { const u = 585 - (i % 5) * 6; strich.push(`M${f1(x)} 600V${u}`); winzig[k] += `M${f1(x - 3)} ${u}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`; }
        else winzig[k] += `M${f1(x - r)} ${f1(form === "baum" ? y - 11 : y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    });
    let out = `<g opacity=".32">${strich.length ? `<path d="${strich.join("")}" stroke="${col[0]}" stroke-width="1" fill="none"/>` : ""}${winzig.map((d, k) => d ? `<path d="${d}" fill="${farbe[k]}"/>` : "").join("")}</g>`;
    if (form === "baum") {
        // Hügel von hinten nach vorn; jeder verdeckt, was hinter ihm liegt
        const huegel = [[146, "M0 146Q140 138 260 147T400 143", 0.24], [212, "M0 212Q120 206 200 214T400 214", 0.3], [310, "M0 306Q100 322 200 332T400 300", 0.36], [442, "M0 456Q90 436 200 452T400 440", 0.44]];
        huegel.forEach(([y, d, o], i) => {
            const drin = nah.map((g, k) => [g, WALD[k]]).filter(([, q]) => i && Math.abs(q[1] - y) < 40);
            if (i ? drin.length : fern.length) out += (i ? `<path d="${d}V600H0Z" fill="#000"/>` : "") + `<path d="${d}" stroke="${col[0]}" stroke-width="1.2" opacity="${o}" fill="none"/>` + drin.reverse().map(([g, q]) => bild(g, q[0], q[1] + 4, q[2], q[3])).join("");
        });
    } else if (form === "blume") nah.forEach((g, i) => {
        const x = 24 + ((i * 0.382 + 0.1) % 1) * 352, y = 494 - (i % 3) * 32, b = 122 - (i % 3) * 17, o = 0.75 - (i % 3) * 0.13;
        out = `<path d="M${f1(x)} ${y}Q${f1(x + 8)} ${y + 60} ${f1(x - 3)} 600" stroke="${col[0]}" stroke-width="1.6" fill="none" opacity="${o * 0.65}"/>` + bild(g, x, y, b, o) + out;
    }); else {
        const [b, o] = { sternbild: [105, 0.68], galaxie: [125, 0.95], kristall: [84, 0.95], ringe: [100, 0.6] }[form];
        nah.forEach((g, i) => { const [x, y] = ORTE[i]; out += bild(g, x, y, b * (0.8 + zufall(g, 2) * 0.4), o * (0.8 + zufall(g, 3) * 0.2), form === "galaxie" ? `translate(${x} ${y}) rotate(${Math.floor(zufall(g, 4) * 180)}) scale(1 .5) translate(${-x} ${-y})` : ""); });
    }
    return `<svg class="alt" viewBox="0 0 400 600" fill="none" stroke-linecap="round" aria-hidden="true">${out}</svg>`;
}
// Das ganze Bild: das aktuelle groß und bewegt, dahinter die früheren
export function growWorld(form, gens, stil = "klassisch") {
    const now = gens.at(-1), front = growSvg(form, now.items, now.won, stil);
    return gens.length < 2 ? front : `<div class="welt v-${form}">${earlier(form, stil, gens.slice(0, -1))}${front}</div>`;
}
