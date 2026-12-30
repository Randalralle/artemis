// Das wachsende Bild: Jedes gelernte Thema ist ein Ast, Stern oder Blatt, Vertieftes wird größer, geschaffte Vorhaben blühen.
import { COL } from "./palette.js";
import { ART, BEIDE, STILE, lagen, stilisiert } from "./styles.js";
export const FORMS = { baum: "Baum", sternbild: "Sternbild", blume: "Blüte", galaxie: "Galaxie", kristall: "Eiskristall", ringe: "Jahresringe", zellen: "Zellen", dna: "DNA", atom: "Atom" };
const c = { gelb: COL.gelb }, col = [COL.tuerkis, "var(--p-blau)", COL.flieder, COL.rosa];

// items: [{ id, depth }] in der Reihenfolge des Lernens. Der Text enthält nur Zahlen und feste Farben.
// wie: "" bewegt in Lagen, "kachel" als ein stehendes Bild, "fern" ebenso mit weniger Einzelheiten
export function growSvg(form, items, won, stil = "klassisch", wie = "") {
        const fern = wie === "fern", neu = stil !== "klassisch" && Object.hasOwn(STILE, stil);
        items = items.slice(0, 60); won = Math.min(12, won);
        // Die Kennung legt fest, wie ein Thema aussieht: Bestehendes bleibt stehen, Neues kommt dazu
        const rnd = (id, k) => { let h = 2166136261 ^ k; for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
        const f1 = (x) => x.toFixed(1), rad = (g) => g * Math.PI / 180, lines = col.map(() => ""), dots = col.map(() => ""), glow = [], dot = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`;
        let base = "", ends = []; const laeufer = [];
        // Für fein gezeichnete Formen: Flächen und Striche in Ebenen von hinten (0) nach vorn. Gleiches wird zu einem Pfad zusammengefasst
        const ebenen = new Map(), rein = (e, art, d, farbe, o, w) => { const key = [e, art, farbe, o, w].join("|"), x = ebenen.get(key); if (x) x.d += d; else ebenen.set(key, { e, art, d, farbe: col[farbe] || farbe, o, w }); }, F2 = (e, d, farbe, o) => rein(e, "F", d, farbe, o, 0), L2 = (e, d, farbe, o, w) => rein(e, "L", d, farbe, o, w);
        const fein = items.length > 0 && !fern;
        const voll2 = stil === "glas" || stil === "anime";   // hier hat jeder Strich einen schwarzen Rand, feine Linien würden Kleines verdecken
        // Leuchthof: nur wo ein Stil Blasses blass lässt. Glas, Anime und die Strichstile würden harte Scheiben daraus machen
        const H2 = (e, d, farbe, o) => { if (!["glas", "anime", "gravur", "linien", "skizze", "punkte"].includes(stil)) F2(e, d, farbe, o); };
        const leaf = (x, y, a, l, w) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = (x + X) / 2, my = (y + Y) / 2; return `M${f1(x)} ${f1(y)}Q${f1(mx + nx)} ${f1(my + ny)} ${f1(X)} ${f1(Y)}Q${f1(mx - nx)} ${f1(my - ny)} ${f1(x)} ${f1(y)}Z`; };
        if (form === "baum") {
            const h = 60 + Math.min(30, items.length) * 5, top = 380 - h;
            base = `M200 384C196 ${f1(384 - h * 0.4)} 206 ${f1(384 - h * 0.7)} 200 ${f1(top)}`;
            if (!items.length) dots[0] += leaf(200, top, rad(-40), 34, 12) + leaf(200, top, rad(-140), 34, 12);
            if (fein) {
                // Stamm mit Wurzelanlauf und Rinde, davor und dahinter die Äste
                const bw = 5.5 + Math.min(40, items.length) * 0.13, sx = (t) => 200 + Math.sin(t * 5) * 2.6, sy = (t) => 385 - h * t, sb = (t) => bw * (1 - 0.72 * t) + (t < 0.16 ? (0.16 - t) * 46 : 0), T = [0, 0.05, 0.11, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92, 1];
                const li = T.map(t => `${f1(sx(t) - sb(t))} ${f1(sy(t))}`), re = T.map(t => `${f1(sx(t) + sb(t))} ${f1(sy(t))}`).reverse();
                F2(3, `M${li.concat(re).join("L")}Z`, "#B9B9B4", 0.9);
                [-0.5, -0.1, 0.35].forEach((q, j) => L2(3, "M" + T.slice(1, 9 - j).map(t => `${f1(sx(t) + sb(t) * q)} ${f1(sy(t))}`).join("L"), "#000", 0.32, 1));
                [[-1, 46, 5], [-1, 27, 9], [1, 25, 9], [1, 50, 4]].forEach(([v, l, t]) => L2(3, `M${f1(200 + v * bw)} 383Q${f1(200 + v * l * 0.55)} ${f1(383 + t * 0.2)} ${f1(200 + v * l)} ${f1(385 + t)}`, "#B9B9B4", 0.75, 2.2));
                L2(0, "M96 391Q150 384 200 386T304 390", col[0], 0.35, 1.2);
                for (let j = 0; j < 9; j++) { const x = 112 + j * 22 + 8 * rnd("gras", j), g = 5 + 6 * rnd("gras", j + 20); L2(0, `M${f1(x)} 389q-1 ${f1(-g * 0.6)} -3 ${f1(-g)}M${f1(x)} 389q1 ${f1(-g * 0.5)} 3 ${f1(-g * 0.8)}`, col[0], 0.45, 1); }
                items.slice(0, 12).forEach((x, j) => { if (j % 3) return; const X = 118 + 164 * rnd(x.id, 81), Y = 300 + 74 * rnd(x.id, 82); F2(4, leaf(X, Y, rnd(x.id, 83) * 6.283, 8, 3), j % 4, 0.55); });
            }
            items.forEach((x, i) => {
                const k = i % 4, d = Math.min(8, x.depth), side = i % 2 ? 1 : -1, y = 380 - h * (0.35 + 0.65 * ((i * 0.618 + 0.4) % 1)), a = rad(-90 + side * (12 + 62 * rnd(x.id, 1))), l = Math.min(150, 58 + 13 * d + 45 * rnd(x.id, 2)), X = 200 + Math.cos(a) * l, Y = y + Math.sin(a) * l;
                ends.push([X, Y]);
                if (fein) {
                    const e = k < 2 ? 1 : 4, m = [200 + Math.cos(a) * l * 0.55, y - l * 0.1], auf = (t) => [(1 - t) * (1 - t) * 200 + 2 * t * (1 - t) * m[0] + t * t * X, (1 - t) * (1 - t) * y + 2 * t * (1 - t) * m[1] + t * t * Y], zug = (b, n) => "M" + Array.from({ length: n + 1 }, (_, j) => auf(b * j / n).map(f1).join(" ")).join("L");
                    // Der Ast wird nach außen dünner
                    const st = items.length > 40 ? 0.55 : items.length > 20 ? 0.75 : 1; L2(e, zug(1, 8), k, 0.85, 1.4); L2(e, zug(0.72, 6), k, 0.85, 2.6 * st); L2(e, zug(0.4, 4), k, 0.85, 3.9 * st);
                    const blatt = (px, py, w, g) => { const b = g * 0.42, sp = [px + Math.cos(w) * g, py + Math.sin(w) * g]; F2(e + 1, leaf(px, py, w, g, b), k, voll2 ? 0.9 : 0.42); if (voll2) return; L2(e + 1, leaf(px, py, w, g, b), k, 0.95, 1.1); L2(e + 1, `M${f1(px)} ${f1(py)}L${f1(px + (sp[0] - px) * 0.8)} ${f1(py + (sp[1] - py) * 0.8)}`, k, 0.65, 0.8); };
                    for (let j = 0; j < 2 + Math.min(6, d); j++) blatt(X, Y, a + rad((j % 2 ? 1 : -1) * Math.ceil(j / 2) * 34), 14 + d * 1.4 - Math.ceil(j / 2) * 1.1);
                    // Seitenzweige mit einzelnen Blättern
                    for (let j = 0; j < 2 + (d > 2 ? 2 : 0); j++) { const p = auf(0.5 + j * 0.13), w = a + (j % 2 ? 0.95 : -0.95) + (rnd(x.id, 20 + j) - 0.5) * 0.4, g = 7 + 5 * rnd(x.id, 25 + j), q = [p[0] + Math.cos(w) * g, p[1] + Math.sin(w) * g]; L2(e, `M${p.map(f1).join(" ")}L${q.map(f1).join(" ")}`, k, 0.8, 1.1); blatt(q[0], q[1], w, 9 + d * 0.5); }
                    return;
                }
                lines[k] += `M200 ${f1(y)}Q${f1(200 + Math.cos(a) * l * 0.55)} ${f1(y - l * 0.1)} ${f1(X)} ${f1(Y)}`;
                for (let j = 0; j < 1 + Math.min(fern ? 3 : 5, d); j++) dots[k] += leaf(X, Y, a + rad((j % 2 ? 1 : -1) * Math.ceil(j / 2) * 38), 13 + d * 1.5, 5 + d * 0.5);
            });
        } else if (form === "sternbild") {
            const p = [];
            if (!items.length) dots[1] += dot(200, 200, 4);
            if (fein) {
                // Alte Himmelskarte: Gradkranz, feine Kreise, ferne Sterne
                L2(0, dot(200, 200, 194) + dot(200, 200, 187), 1, 0.3, 0.9); L2(0, dot(200, 200, 126) + dot(200, 200, 63), 1, 0.13, 0.8);
                L2(0, Array.from({ length: 72 }, (_, j) => { const w = j * Math.PI / 36, r = j % 6 ? 190.500 : 181; return `M${f1(200 + Math.cos(w) * r)} ${f1(200 + Math.sin(w) * r)}L${f1(200 + Math.cos(w) * 194)} ${f1(200 + Math.sin(w) * 194)}`; }).join(""), 1, 0.45, 0.9);
                L2(0, [0, 1, 2, 3, 4, 5].map(j => { const w = j * Math.PI / 6; return `M${f1(200 + Math.cos(w) * 181)} ${f1(200 + Math.sin(w) * 181)}L${f1(200 - Math.cos(w) * 181)} ${f1(200 - Math.sin(w) * 181)}`; }).join(""), 1, 0.08, 0.8);
                for (let j = 0; j < 80; j++) { const w = rnd("fern", j) * 6.283, r = 176 * Math.sqrt(rnd("fern", j + 100)); F2(0, dot(200 + Math.cos(w) * r, 200 + Math.sin(w) * r, 0.6 + 0.8 * rnd("fern", j + 200)), "#F5F5F4", j % 3 ? 0.35 : 0.65); }
            }
            items.forEach((x, i) => {
                const a = i * 2.39996 + rnd(x.id, 1) * 0.5, r = Math.min(178, 24 + 21 * Math.sqrt(i) + 14 * rnd(x.id, 2)), X = 200 + Math.cos(a) * r, Y = 200 + Math.sin(a) * r, k = i % 4;
                const near = p.slice().sort((m, n) => Math.hypot(m[0] - X, m[1] - Y) - Math.hypot(n[0] - X, n[1] - Y))[0];
                if (fein) {
                    const d = Math.min(8, x.depth), g = 3 + d * 0.95, strahl = (n, l, b, ab) => { let s = ""; for (let j = 0; j < n * 2; j++) { const w = j * Math.PI / n + ab, r = j % 2 ? b : l; s += `${j ? "L" : "M"}${f1(X + Math.cos(w) * r)} ${f1(Y + Math.sin(w) * r)}`; } return s + "Z"; };
                    // Die Linie hört kurz vor den Sternen auf
                    if (near) { const e = Math.hypot(X - near[0], Y - near[1]) || 1, u = [(X - near[0]) / e, (Y - near[1]) / e], v0 = near[2] * 1.5 + 2, v1 = g * 1.5 + 2; if (e > v0 + v1 + 2) { const zug = `M${f1(near[0] + u[0] * v0)} ${f1(near[1] + u[1] * v0)}L${f1(X - u[0] * v1)} ${f1(Y - u[1] * v1)}`; L2(1, zug, k, 0.16, 4.5); L2(1, zug, k, 0.85, 1.3); } }
                    H2(2, dot(X, Y, g * 2.7), k, 0.08); H2(2, dot(X, Y, g * 1.7), k, 0.16);
                    F2(3, strahl(4, g * (d > 3 ? 2.9 : 2.2), g * 0.42, rnd(x.id, 5) * 0.5), k, 0.9); if (d > 3) F2(3, strahl(4, g * 1.6, g * 0.4, rnd(x.id, 5) * 0.5 + 0.785), k, 0.65);
                    if (d > 5) L2(3, dot(X, Y, g * 2.1), k, 0.6, 0.9);
                    F2(4, dot(X, Y, g * 0.68), k, 1); F2(5, dot(X, Y, g * 0.36), "#F5F5F4", 1);
                    p.push([X, Y, g]);
                    return;
                }
                if (near) lines[k] += `M${f1(near[0])} ${f1(near[1])}L${f1(X)} ${f1(Y)}`;
                dots[k] += dot(X, Y, 3 + Math.min(8, x.depth) * 1.1);
                p.push([X, Y]);
            });
            ends = p;
        } else if (form === "galaxie") {
            if (!fein) glow.push(dot(200, 200, 9));
            else {
                // Zwei Arme aus Staub und Licht, so weit gewachsen wie das Wissen. In der Mitte der helle Kern
                const weit = Math.sqrt(items.length / 61), arm = (m, u, q = 0) => { const a = m * Math.PI + u * 5.2, r = 22 + u * 150 + q; return [200 + Math.cos(a) * r, 200 + Math.sin(a) * r]; }, ende = Math.min(1, weit + 0.1);
                [0, 1].forEach(m => {
                    const bahn = (v, b, q) => "M" + Array.from({ length: 34 }, (_, j) => arm(m, v + (b - v) * j / 33, q).map(f1).join(" ")).join("L");
                    L2(0, bahn(0, ende, 0), m ? 3 : 1, 0.04, 30); L2(0, bahn(0, ende * 0.93, 0), m ? 2 : 0, 0.09, 20); L2(0, bahn(0, ende * 0.84, 0), m ? 3 : 1, 0.14, 9); if (!voll2) L2(1, bahn(0, ende * 0.9, -9), "#000", 0.35, 3.2);
                    for (let j = 0; j < 130; j++) { const u = ende * Math.pow(rnd("staub" + m, j), 0.8), s = (rnd("staub" + m, j + 200) + rnd("staub" + m, j + 400) - 1), p = arm(m, u, s * (12 + 26 * u)); F2(1, dot(p[0], p[1], 0.6 + 1.1 * rnd("staub" + m, j + 600)), j % 4 ? (j + m) % 4 : "#F5F5F4", j % 3 ? 0.55 : 0.85); }
                });
                for (let j = 0; j < 45; j++) { const w = rnd("tief", j) * 6.283, r = 40 + 150 * rnd("tief", j + 100); F2(0, dot(200 + Math.cos(w) * r, 200 + Math.sin(w) * r, 0.7 + 0.5 * rnd("tief", j + 200)), "#F5F5F4", 0.35); }
                const kr = 0.7 + 0.5 * weit; [[30, 0.07], [23, 0.09], [17, 0.14], [12, 0.3], [8.5, 0.7]].forEach(([r, o]) => (o < 0.5 ? H2 : F2)(2, dot(200, 200, r * kr), c.gelb, o)); F2(2, dot(200, 200, 5 * kr), "#F5F5F4", 1);
            }
            items.forEach((x, i) => {
                // Zwei Arme; jedes Thema ist ein heller Stern mit kleinen Begleitern
                const k = i % 4, u = Math.sqrt((i + 1) / 61), a = (i % 2) * Math.PI + u * 5.2 + (rnd(x.id, 1) - 0.5) * 0.5, r = 22 + u * 150, X = 200 + Math.cos(a) * r, Y = 200 + Math.sin(a) * r;
                if (fein) {
                    const g = 2.4 + Math.min(8, x.depth) * 0.62, l = g * (x.depth > 3 ? 3.3 : 2.3);
                    H2(3, dot(X, Y, g * 2.5), k, 0.1); H2(3, dot(X, Y, g * 1.6), k, 0.2); F2(4, dot(X, Y, g), k, 1); F2(5, dot(X, Y, g * 0.45), "#F5F5F4", 1);
                    if (!voll2) L2(4, `M${f1(X - l)} ${f1(Y)}H${f1(X + l)}M${f1(X)} ${f1(Y - l)}V${f1(Y + l)}`, k, 0.7, 0.9);
                    if (x.depth > 5) L2(4, dot(X, Y, g * 2), k, 0.5, 0.8);
                } else dots[k] += dot(X, Y, 2.6 + Math.min(8, x.depth) * 0.8);
                for (let j = 0; j < (fern ? 0 : 2 + Math.min(4, x.depth)); j++) { const g = rnd(x.id, 10 + j) * 6.283, q = 9 + 16 * rnd(x.id, 20 + j); fein ? F2(3, dot(X + Math.cos(g) * q, Y + Math.sin(g) * q, 1.1), (k + 1) % 4, 0.9) : dots[(k + 1) % 4] += dot(X + Math.cos(g) * q, Y + Math.sin(g) * q, 1.1); }
                ends.push([X, Y]);
            });
        } else if (form === "kristall") {
            // Sechsfach gespiegelt: jedes Thema ist ein Zackenpaar weiter außen am Arm
            const len = 34 + Math.min(146, items.length * 9), m = Math.min(16, items.length), six = [0, 1, 2, 3, 4, 5].map(j => rad(j * 60 - 90)), at = (a, x, y) => [200 + Math.cos(a) * x - Math.sin(a) * y, 200 + Math.sin(a) * x + Math.cos(a) * y];
            if (fein) {
                const eck = (x, y, r, ab = 0) => "M" + [0, 1, 2, 3, 4, 5].map(j => `${f1(x + Math.cos(rad(j * 60 - 90 + ab)) * r)} ${f1(y + Math.sin(rad(j * 60 - 90 + ab)) * r)}`).join("L") + "Z", platte = Math.min(30, len * 0.32);
                // In der Mitte geschliffene Platten, ringsum feiner Frost
                [[1, 0.1, 1.1], [0.72, 0.14, 1], [0.42, 0.22, 1]].forEach(([r, o, w], j) => { F2(0, eck(200, 200, platte * r, j % 2 * 30), j ? 0 : 1, o); L2(2, eck(200, 200, platte * r, j % 2 * 30), j ? 0 : 1, 0.85, w); });
                L2(1, eck(200, 200, len * 0.62, 30), 2, 0.22, 0.9); if (len > 90) L2(1, eck(200, 200, len * 0.84, 30), 1, 0.16, 0.8);
                six.forEach(a => {
                    const p = (x, y) => at(a, x, y).map(f1).join(" "), s = platte * 0.5;
                    // Jeder Arm ein langes Prisma mit heller Mitte und einer Spitze
                    F2(1, `M${p(s, -2.7)}L${p(len - 6, -1.9)}L${p(len + 4, 0)}L${p(len - 6, 1.9)}L${p(s, 2.7)}Z`, 1, 0.5); L2(3, `M${p(s, 0)}L${p(len, 0)}`, "#F5F5F4", 0.75, 0.9);
                    const [tx, ty] = at(a, len, 0); F2(3, eck(tx, ty, 5), 0, 0.4); L2(3, eck(tx, ty, 5), 0, 1, 1.1);
                    [1, 2, 3].forEach(j => { const z = at(a + Math.PI / 6, len * (0.24 + j * 0.19), 0); F2(1, eck(z[0], z[1], 3.4 - j * 0.6, a * 57.3), j % 2 ? 2 : 3, 0.55); });
                });
            }
            six.forEach(a => { const [X, Y] = at(a, len, 0); if (!fein) lines[1] += `M200 200L${f1(X)} ${f1(Y)}`; ends.push([X, Y]); });
            for (let i = 0; i < m; i++) {
                if (fern && i % 3 && m > 6) continue;   // klein gezeichnet verschwimmen dichte Zacken zu Grau
                // Mehr als 16 Themen verstärken die vorhandenen Zacken
                const own = items.filter((x, j) => j % 16 === i), d = Math.min(10, own.reduce((n, x) => n + x.depth, 0)), k = i % 4, x = len * (i + 1) / (m + 1), l = Math.min(len - x + 8, x * 0.56, 12 + d * 4 + 8 * rnd(own[0].id, 1));
                six.forEach(a => [1, -1].forEach(v => { const [X, Y] = at(a, x, 0), [U, V] = at(a, x + l * 0.5, v * l * 0.866); if (fein) {
                    const q = (s, b) => at(a, x + s * 0.5 - v * b * 0.866 * v, v * (s * 0.866) + v * b * 0.5).map(f1).join(" ");
                    // Zacken als schmales Blatt aus Eis, an langen sitzen wieder kleine
                    F2(1, `M${q(0, 0)}L${q(l * 0.6, 1.8)}L${q(l, 0)}L${q(l * 0.6, -1.8)}Z`, k, 0.45); L2(2, `M${q(0, 0)}L${q(l, 0)}`, k, 0.95, 1.2);
                    if (l > 17) [0.45, 0.7].forEach(t => { const [mx, my] = at(a, x + l * t * 0.5, v * l * t * 0.866), g = l * 0.22 * (1.25 - t), e1 = at(a, x + l * t * 0.5 + g, v * l * t * 0.866), e2 = at(a, x + l * t * 0.5 - g * 0.5, v * (l * t * 0.866 + g * 0.866)); L2(2, `M${f1(mx)} ${f1(my)}L${e1.map(f1).join(" ")}M${f1(mx)} ${f1(my)}L${e2.map(f1).join(" ")}`, k, 0.75, 0.9); });
                    const r = 1.7 + d * 0.2; F2(4, `M${f1(U)} ${f1(V - r * 1.5)}L${f1(U + r)} ${f1(V)}L${f1(U)} ${f1(V + r * 1.5)}L${f1(U - r)} ${f1(V)}Z`, i % 3 ? k : "#F5F5F4", 1);
                    return;
                } lines[k] += `M${f1(X)} ${f1(Y)}L${f1(U)} ${f1(V)}`; dots[k] += dot(U, V, (fern ? 4 : 1.5) + d * 0.18); }));
            }
        } else if (form === "zellen") {
            // Jedes Thema ist eine Zelle. Alle drücken sich aneinander wie in einem Gewebe, Vertieftes nimmt sich mehr Platz. Wenige Zellen sind groß, viele werden kleiner
            const zellen = items.length ? items : [{ id: "keim", depth: 2 }], n = zellen.length, S = Math.max(22, Math.min(46, 172 / Math.sqrt(n + 0.6)));
            const Z = zellen.map((x, i) => { const a = i * 2.39996 + 0.4 + rnd(x.id, 1) * 0.35, r = n === 1 ? 0 : S * (Math.sqrt(i + 0.35) + (rnd(x.id, 2) - 0.5) * 0.2); return { x, i, X: 200 + Math.cos(a) * r, Y: 200 + Math.sin(a) * r, g: S * (0.84 + 0.055 * Math.min(8, x.depth)) }; });
            const N = fern ? 12 : S < 30 ? 16 : 24, viel = S < 30, luecke = fern ? 1.5 : 2.6, rund = (q, zu = true) => { const m = (a, b) => `${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2)}`; return zu ? `M${m(q[q.length - 1], q[0])}` + q.map((p, j) => `Q${f1(p[0])} ${f1(p[1])} ${m(p, q[(j + 1) % q.length])}`).join("") + "Z" : `M${f1(q[0][0])} ${f1(q[0][1])}` + q.slice(1, -1).map((p, j) => `Q${f1(p[0])} ${f1(p[1])} ${m(p, q[j + 2])}`).join(""); };
            Z.forEach(z => {
                const nah = Z.filter(o => o !== z).map(o => { const dx = o.X - z.X, dy = o.Y - z.Y, d = Math.hypot(dx, dy) || 1; return { a: dx / d, b: dy / d, t: (d * d + z.g * z.g - o.g * o.g) / (2 * d), d }; }).filter(o => o.d < S * 4), k = z.i % 4, id = z.x.id, tief = Math.min(8, z.x.depth), f0 = rnd(id, 3) * 6.283;
                const weit = Array.from({ length: N }, (_, j) => { const w = j / N * 6.283, u = Math.cos(w), v = Math.sin(w); return Math.max(5, nah.reduce((m, o) => { const c = u * o.a + v * o.b; return c > 0.05 ? Math.min(m, Math.max(3, o.t) / c) : m; }, z.g * (1.12 + 0.07 * Math.sin(2 * w + f0) + 0.04 * Math.sin(3 * w + 2 * f0))) - luecke); });
                // Die Ecken abrunden: jede Richtung nimmt etwas von ihren Nachbarn an
                const weich = weit.map((r, j) => Math.min(r, (weit[(j + N - 1) % N] + r * 2 + weit[(j + 1) % N]) / 4 + 1)), rand = weich.map((r, j) => [z.X + Math.cos(j / N * 6.283) * r, z.Y + Math.sin(j / N * 6.283) * r]);
                const mx = rand.reduce((s, p) => s + p[0], 0) / N, my = rand.reduce((s, p) => s + p[1], 0) / N, eng = Math.min(...rand.map(p => Math.hypot(p[0] - mx, p[1] - my))), kl = (g, dx = 0, dy = 0) => rand.map(p => [mx + (p[0] - mx) * g + dx, my + (p[1] - my) * g + dy]);
                const zwei = tief >= 5, kern = Math.min(eng * 0.3, S * (0.17 + 0.012 * tief)), q = zwei ? kern * 1.15 : 0, kr = zwei ? kern * 0.8 : kern, kx = mx + Math.cos(f0) * eng * (zwei ? 0 : 0.14), ky = my + Math.sin(f0) * eng * (zwei ? 0 : 0.14), kerne = (zwei ? [1, -1] : [0]).map(v => [kx + Math.cos(f0) * q * v, ky + Math.sin(f0) * q * v]);
                if (fern) { lines[k] += rund(rand); dots[k] += dot(kx, ky, kern); return; }
                // Zellhaut doppelt, innen heller zur Lichtseite hin: dadurch wirkt die Zelle gewölbt
                F2(0, rund(rand), k, 0.15); F2(0, rund(kl(0.8, -eng * 0.05, -eng * 0.05)), k, 0.13); F2(0, rund(kl(0.55, -eng * 0.12, -eng * 0.12)), k, 0.12);
                L2(1, rund(rand), k, 0.95, 2.1); L2(1, rund(kl(1 - 3.4 / Math.max(14, eng))), k, 0.4, 0.8);
                L2(3, rund(kl(0.8).slice(Math.round(N * 0.54), Math.round(N * 0.74)), false), "#F5F5F4", 0.42, 1.5);
                // Teilt sich die Zelle, spannen sich Fäden zwischen den beiden Kernen
                if (zwei) (viel ? [-1.2, 0, 1.2] : [-1.5, -0.75, 0, 0.75, 1.5]).forEach(h => { const nx = -Math.sin(f0) * kr * h, ny = Math.cos(f0) * kr * h; L2(2, `M${f1(kerne[0][0])} ${f1(kerne[0][1])}Q${f1(kx + nx * 1.5)} ${f1(ky + ny * 1.5)} ${f1(kerne[1][0])} ${f1(kerne[1][1])}`, (k + 1) % 4, 0.5, 0.8); });
                // Gefaltete Häutchen um den Kern
                else for (let j = 0; j < (eng > 24 ? 3 : viel ? 1 : 2); j++) { const r = kr * (1.65 + j * 0.42), von = f0 + 0.5 + rnd(id, 8) * 0.8 + j * 0.16, l = Array.from({ length: 10 }, (_, i) => { const w = von + i / 9 * (2.5 - j * 0.35), rr = r + (i % 2 ? 0.9 : -0.9); return [kx + Math.cos(w) * rr, ky + Math.sin(w) * rr]; }); if (r < eng * 0.86) L2(2, rund(l, false), (k + 1) % 4, 0.6, 1.1); }
                // Kleine Kraftwerke: Ovale mit gefalteter Linie darin
                const kraft = eng > 30 ? 3 : eng > 19 ? 2 : 1;
                for (let j = 0; j < kraft; j++) {
                    const w = f0 + (zwei ? 1.57 : 3.5) + (zwei ? j * 3.14 + (j > 1 ? 0.9 : 0) : (j - (kraft - 1) / 2) * 1.15) + rnd(id, 60 + j) * 0.3, r = eng * 0.68, x = mx + Math.cos(w) * r, y = my + Math.sin(w) * r, u = w + 1.57 + (rnd(id, 63 + j) - 0.5) * 0.7, g = eng * 0.19, h = g * 0.5, an = (a, b) => [x + Math.cos(u) * a - Math.sin(u) * b, y + Math.sin(u) * a + Math.cos(u) * b];
                    const oval = rund(Array.from({ length: 8 }, (_, i) => { const e = i / 8 * 6.283; return an(Math.cos(e) * g * 1.15, Math.sin(e) * h * 1.15); }));
                    F2(2, oval, (k + 2) % 4, 0.35); L2(2, oval, (k + 2) % 4, 0.95, 1.1); if (!viel) L2(2, "M" + [-0.7, -0.35, 0, 0.35, 0.7].map((a, i) => { const p = an(a * g, (i % 2 ? 0.5 : -0.5) * h); return `${f1(p[0])} ${f1(p[1])}`; }).join("L"), (k + 2) % 4, 0.8, 0.8);
                }
                // Bläschen und Körnchen
                for (let j = 0; j < (viel ? 2 : 3) + Math.min(viel ? 2 : 4, tief); j++) { const h = Math.floor(rnd(id, 30 + j) * N), o = 0.62 + 0.22 * rnd(id, 40 + j), x = mx + (rand[h][0] - mx) * o, y = my + (rand[h][1] - my) * o, r = 0.9 + S * 0.045 * rnd(id, 50 + j); if (j < 3 && eng > 19) { F2(2, dot(x, y, r + 1), (k + 3) % 4, 0.22); L2(2, dot(x, y, r + 1), (k + 3) % 4, 0.75, 0.8); } else F2(2, dot(x, y, r), (k + 1) % 4, 0.85); }
                // Der Kern mit Hof, Hülle und Kernkörperchen
                kerne.forEach(([x, y], j) => {
                    F2(4, dot(x, y, kr * 1.38), k, 0.18); F2(4, dot(x, y, kr), k, 0.5); L2(4, dot(x, y, kr), k, 1, 1.5); F2(5, dot(x - kr * 0.25, y - kr * 0.2, kr * 0.36), "#F5F5F4", 0.9);
                    for (let i = 0; i < (viel ? 0 : 4); i++) { const w = i * 1.57 + rnd(id, 70 + j) * 6; F2(5, dot(x + Math.cos(w) * kr * 0.66, y + Math.sin(w) * kr * 0.66, kr * 0.1), "#F5F5F4", 0.65); }
                });
                if (items.length) ends.push([kerne[0][0] - kr * 0.25, kerne[0][1] - kr * 0.2]);
            });
        } else if (form === "dna") {
            // Doppelhelix, leicht schräg im Feld: jedes Thema ist eine Sprosse. Was noch nicht gewachsen ist, steht als zarte Spur da
            const sprossen = items.length ? items : [{ id: "keim", depth: 1 }], n = sprossen.length, S = Math.min(21, 364 / (n + 1)), A = 66, kipp = rad(17), voll = 364, fertig = Math.min(voll, (n + 1) * S), P = (p) => `${f1(p[0])} ${f1(p[1])}`;
            const an = (s, q) => { const y = voll / 2 - s; return [200 + Math.sin(-kipp) * y + Math.cos(kipp) * q, 200 + Math.cos(kipp) * y + Math.sin(kipp) * q]; }, ph = (s) => s / 146 * 6.283 - 0.75, schritt = fern ? 7 : 3.5;
            [0, Math.PI].forEach((v, j) => {
                const k = j ? 3 : 0, punkt = (s) => { const w = ph(s) + v, x = A * Math.cos(w); return { p: an(s, x), x, z: Math.sin(w) }; };
                // Hinten verschwindet das Band dort, wo das vordere darüberläuft
                let lauf = [], vorn = null; const teile = [];
                const zu = () => { if (lauf.length > 1) teile.push({ vorn, lauf }); lauf = []; };
                for (let s = 0; s <= voll + 0.01; s += schritt) { const a = punkt(s), hin = a.z >= 0, da = hin || Math.abs(a.x) > (fern ? 13 : 12); a.s = s; if (hin !== vorn && lauf.length) { if (da) lauf.push(a); zu(); } vorn = hin; if (da) lauf.push(a); else zu(); }
                zu();
                teile.forEach(t => {
                    const g = t.lauf.filter(a => a.s <= fertig + 0.01), rest = t.lauf.filter(a => a.s >= fertig - schritt);
                    if (rest.length > 1 && !fern) L2(0, "M" + rest.map(a => P(a.p)).join("L"), k, t.vorn ? 0.34 : 0.17, t.vorn ? 1.6 : 1.1);
                    if (g.length < 2) return;
                    const li = [], re = [], glanz = [], kante = [];
                    g.forEach((a, i) => {
                        const p = g[Math.max(0, i - 1)].p, q = g[Math.min(g.length - 1, i + 1)].p, d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d, b = 4.6 + 3 * a.z, o = ny > 0 ? -1 : 1;
                        li.push([a.p[0] + nx * b, a.p[1] + ny * b]); re.push([a.p[0] - nx * b, a.p[1] - ny * b]); glanz.push([a.p[0] + nx * b * 0.42 * o, a.p[1] + ny * b * 0.42 * o]); kante.push([a.p[0] - nx * b * 0.55 * o, a.p[1] - ny * b * 0.55 * o]);
                    });
                    const band = `M${li.concat(re.reverse()).map(P).join("L")}Z`, linie = (l) => "M" + l.map(P).join("L");
                    F2(t.vorn ? 4 : 1, band, k, t.vorn ? 0.95 : 0.5);
                    if (!fern && t.vorn && glanz.length > 4 && !["glas", "anime", "linien"].includes(stil)) { L2(5, linie(glanz.slice(2, -2)), "#F5F5F4", 0.55, 1.6); L2(5, linie(kante.slice(1, -1)), "#000", 0.28, 2.2); }
                });
            });
            sprossen.forEach((x, i) => {
                const s = (i + 1) * S, w = ph(s), z = Math.sin(w), q = A * Math.cos(w), k = i % 4, d = Math.min(8, x.depth), breit = Math.min(6.2, S * 0.55), g = Math.min(S * 0.5, 2.4 + d * 0.55), mitte = an(s, 0);
                if (items.length) ends.push(mitte);
                if (fern) { if (i % 3 === 0 && Math.abs(q) > 16) { L2(2, `M${P(an(s, q))}L${P(an(s, 0))}`, k, 0.8, 4); L2(2, `M${P(an(s, -q))}L${P(an(s, 0))}`, (k + 2) % 4, 0.8, 4); } return; }
                // Zwei Hälften in zwei Farben, die nähere kräftiger. Dazwischen die feine Brücke
                if (Math.abs(q) > 10) [1, -1].forEach(v => { const nah = v * z > 0, kk = v > 0 ? k : (k + 2) % 4, a = an(s, v * q * 0.95), e = an(s, v * Math.sign(q) * Math.min(5, Math.abs(q) * 0.3)); L2(nah ? 3 : 2, `M${P(a)}L${P(e)}`, kk, nah ? 0.95 : 0.6, breit * (nah ? 1 : 0.78)); if (S > 7 && nah && stil !== "glas" && stil !== "anime") L2(3, `M${P(a)}L${P(e)}`, "#F5F5F4", 0.3, breit * 0.26); });
                F2(3, dot(mitte[0], mitte[1], Math.min(1.5, S * 0.14)), "#F5F5F4", 0.9);
                // Perlen auf den Bändern. Vertieftes hat größere, mit einem Hof
                [1, -1].forEach(v => { const p = an(s, v * q), nah = v * z > 0, kk = v > 0 ? k : (k + 2) % 4; if (nah && d >= 4) F2(6, dot(p[0], p[1], g * 2), kk, 0.2); if (nah || Math.abs(q) > 14) F2(nah ? 6 : 1, dot(p[0], p[1], nah ? g : g * 0.7), kk, nah ? 1 : 0.6); if (nah && S > 7) F2(7, dot(p[0] - g * 0.28, p[1] - g * 0.3, g * 0.3), "#F5F5F4", 0.85); });
                // Freie Bausteine schweben ringsum und warten auf ihren Platz
                const a = rnd(x.id, 5) * 6.283, px = an(voll * rnd(x.id, 7), (rnd(x.id, 8) < 0.5 ? -1 : 1) * (A + 16 + 62 * rnd(x.id, 6)));
                if (i < 26) { const l = 3 + 4 * rnd(x.id, 9); L2(0, `M${f1(px[0] - Math.cos(a) * l)} ${f1(px[1] - Math.sin(a) * l)}L${f1(px[0] + Math.cos(a) * l)} ${f1(px[1] + Math.sin(a) * l)}`, k, 0.4, 1.4); F2(0, dot(px[0] + Math.cos(a) * l, px[1] + Math.sin(a) * l, 1.6 + rnd(x.id, 10) * 1.4), k, 0.6); }
            });
        } else if (form === "atom") {
            // Jedes Thema ist ein Elektron. Die Schalen fassen wie in der Natur 2, 8, 18 und 32, zusammen genau ein volles Bild. Der Kern wächst mit
            const n = items.length, bahnen = [], P = (p) => `${f1(p[0])} ${f1(p[1])}`;
            for (let s = 1; s <= 4; s++) for (let j = 0; j < s; j++) bahnen.push({ s, A: [0, 66, 108, 149, 188][s], B: [0, 25, 38, 50, 60][s], phi: rad([0, -24, 28, 4, -10][s] + j * 180 / s), platz: 2 * s, k: (s + j) % 4, j });
            const auf = (b, w) => { const x = Math.cos(w) * b.A, y = Math.sin(w) * b.B; return [200 + x * Math.cos(b.phi) - y * Math.sin(b.phi), 200 + x * Math.sin(b.phi) + y * Math.cos(b.phi)]; }, bogen = (b, von, bis, m) => "M" + Array.from({ length: m + 1 }, (_, i) => P(auf(b, von + (bis - von) * i / m))).join("L");
            // Schale für Schale füllen, dabei reihum auf ihre Bahnen verteilen
            // Stile mit schwarzem Umriss vertragen keinen Lichthof, einfarbige brauchen Lücken zwischen den Kugeln
            const umriss = stil === "glas" || stil === "anime", einfarbig = ["gold", "aurora", "tusche"].includes(stil), besetzt = []; let rest = Math.max(1, n), start = 0;
            for (let s = 1; s <= 4; s++) { const da = bahnen.filter(b => b.s === s), hat = Math.min(rest, 2 * s * s); for (let i = 0; i < hat; i++) besetzt.push({ b: da[i % s], q: Math.floor(i / s), x: items[start + i] || { id: "keim", depth: 1 } }); rest -= hat; start += hat; }
            const benutzt = new Set(besetzt.map(e => e.b)), schale = besetzt[besetzt.length - 1].b.s, m = fern ? 16 : 40;
            bahnen.forEach(b => {
                if (!benutzt.has(b)) { if (!fern && b.s <= schale + 1) L2(0, Array.from({ length: 26 }, (_, i) => bogen(b, i / 26 * 6.283, (i + 0.4) / 26 * 6.283, 2)).join(""), b.k, 0.22, 1); return; }
                // Die hintere Hälfte liegt hinter dem Kern, die vordere davor
                L2(1, bogen(b, Math.PI, 2 * Math.PI, m / 2), b.k, 0.42, fern ? 2.4 : 1.2); L2(6, bogen(b, 0, Math.PI, m / 2), b.k, 0.85, fern ? 3 : 1.8);
                if (!fern && !umriss) L2(6, bogen(b, 0.15, Math.PI - 0.15, m / 2), b.k, 0.16, 5.5);
            });
            // Kern: rosa Protonen und blaue Neutronen, als Kugel gepackt. Von hinten nach vorn gemalt
            const kugeln = Math.min(46, n ? 2 + Math.round(n * 0.75) : 1), R = n ? 10.5 : 12, gross = R * 0.86 * Math.cbrt(kugeln) * (kugeln > 1 ? 1 : 0);
            if (fern) { F2(3, dot(200, 200, 16 + Math.sqrt(n) * 1.6), 3, 0.95); }
            else {
                [34, 27, 20, 14].forEach(h => H2(2, dot(200, 200, gross + h), 2, 0.055));
                const T = Array.from({ length: kugeln }, (_, i) => { const u = (i + 0.5) / kugeln, z = 1 - 2 * ((i * 0.618 + 0.5) % 1), w = i * 2.39996, r = kugeln > 1 ? gross * Math.cbrt(u) : 0, g = Math.sqrt(1 - z * z) * r; return { X: 200 + Math.cos(w) * g, Y: 200 + Math.sin(w) * g, z: z * r, f: i % 2 ? 1 : 3 }; }).sort((a, b) => a.z - b.z);
                if (einfarbig) {
                    // Als Wabe nebeneinander: mit jedem dritten Thema kommt eine Kugel dazu
                    const wabe = []; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) wabe.push([(a + b / 2) * 14.5, b * 12.5]);
                    wabe.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])).slice(0, Math.min(19, 1 + Math.round(n * 0.3))).forEach(([x, y]) => { F2(3, dot(200 + x, 200 + y, 6.2), 1, 0.95); F2(3.5, dot(198.2 + x, 198 + y, 1.8), "#F5F5F4", 0.8); });
                }
                else T.forEach((t, i) => {
                    const e = 3 + i / 100, hell = 0.62 + 0.38 * (kugeln > 1 ? i / (kugeln - 1) : 1), g = R * (0.88 + 0.16 * hell);
                    F2(e, dot(t.X, t.Y, g + 0.9), "#000", 0.85); F2(e + 0.001, dot(t.X, t.Y, g), t.f, hell);
                    if (!["glas", "anime", "linien"].includes(stil)) F2(e + 0.002, dot(t.X + g * 0.16, t.Y + g * 0.2, g * 0.74), "#000", 0.12);
                    if (i > kugeln * 0.35) F2(e + 0.003, dot(t.X - g * 0.32, t.Y - g * 0.36, g * 0.24), "#F5F5F4", 0.75);
                });
                // Zarte Wolke: Wo ein Elektron gerade ist, weiß man nie ganz genau
                besetzt.slice(0, 40).forEach(({ x, b }, i) => { for (let j = 0; j < 2; j++) { const w = rnd(x.id, 5 + j) * 6.283, d = b.A * (0.62 + 0.42 * rnd(x.id, 7 + j)); F2(0, dot(200 + Math.cos(w) * d, 200 + Math.sin(w) * d, 0.7 + rnd(x.id, 9 + j)), i % 4, 0.4); } });
            }
            // Je Bahn kreist ein Elektron, bei wenigen Themen alle. Die übrigen stehen als Perlen auf der Bahn
            const steht = Boolean(wie) || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion:reduce)").matches);
            besetzt.forEach(({ b, q, x }, nr) => {
                const w = (q + 0.5) / b.platz * 6.283 + b.j * 0.55 + b.s * 0.8 + (rnd(x.id, 1) - 0.5) * 0.24, p = auf(b, w), vorn = Math.sin(w) > 0, d = Math.min(8, x.depth), g = (n > 28 ? 3.1 : n > 10 ? 3.8 : 4.6) + d * 0.34, k = (b.k + q) % 4;
                if (!steht && (n <= 12 || q === 0)) { b.kreis = b.kreis || bogen(b, 0, 6.2832, 48); laeufer.push({ b, w, g, k, gold: nr < won && n > 0 }); if (n) ends.push([-99, -99]); return; }
                if (n) ends.push(p);
                if (fern) { if (q % 2 === 0) F2(7, dot(p[0], p[1], 7), k, 1); return; }
                // Schweif auf der Bahn, Vertieftes zieht einen längeren
                const l = Math.min(0.5, (12 + d * 4) / Math.sqrt((b.A * Math.sin(w)) ** 2 + (b.B * Math.cos(w)) ** 2)), e = vorn ? 7 : 2;
                L2(e, bogen(b, w - l, w, 5), k, vorn ? 0.45 : 0.3, g * 0.95); if (!umriss) L2(e, bogen(b, w - l * 0.5, w, 3), k, vorn ? 0.6 : 0.4, g * 1.4);
                H2(e, dot(p[0], p[1], g * (d >= 4 ? 2.3 : 1.8)), k, vorn ? 0.24 : 0.14);
                F2(e + 0.5, dot(p[0], p[1], vorn ? g : g * 0.84), k, vorn ? 1 : 0.72);
                F2(e + 0.6, dot(p[0] - g * 0.28, p[1] - g * 0.3, g * 0.32), "#F5F5F4", vorn ? 0.95 : 0.55);
            });
        } else if (form === "ringe") {
            if (!items.length) glow.push(dot(200, 200, 6));
            // Wie ein echter Stamm nicht ganz rund. Dazwischen feine Jahreslinien, außen die Rinde, in der Mitte das Mark
            const welle = (g, r) => r * (1 + 0.022 * Math.sin(2 * g + 0.7) + 0.014 * Math.sin(5 * g + 2) + 0.006 * Math.sin(9 * g)), holz = (r, von = 0, bis = 6.283, n = 60) => "M" + Array.from({ length: n + 1 }, (_, j) => { const g = von + (bis - von) * j / n; return `${f1(200 + Math.cos(g) * welle(g, r))} ${f1(200 + Math.sin(g) * welle(g, r))}`; }).join("L"), letzter = Math.ceil(items.length / 5), rinde = 18 + letzter * 14 - 2;
            if (fein) {
                F2(0, holz(rinde + 6) + "Z", "#B9B9B4", 0.06);
                for (let j = 0; j < letzter; j++) { const r = 18 + j * 14; L2(0, holz(r) + "Z", j % 4, 0.24, 5.5); L2(0, holz(r + 4.8) + "Z" + holz(r + 9) + "Z", "#B9B9B4", 0.24, 0.7); L2(0, holz(r + 7) + "Z", "#B9B9B4", 0.13, 0.7); }
                for (let j = 0; j < 7; j++) { const g = j * 0.9 + rnd("riss", j) * 0.6, a = rinde * (0.35 + 0.4 * rnd("riss", j + 10)), b = rinde * (0.86 + 0.14 * rnd("riss", j + 20)); L2(1, `M${f1(200 + Math.cos(g) * a)} ${f1(200 + Math.sin(g) * a)}L${f1(200 + Math.cos(g + 0.03) * (a + b) / 2)} ${f1(200 + Math.sin(g + 0.03) * (a + b) / 2)}L${f1(200 + Math.cos(g) * b)} ${f1(200 + Math.sin(g) * b)}`, "#000", 0.6, 1.4); }
                // Rinde: grobe Schollen mit Rissen
                const m = Math.max(14, Math.round(rinde / 4)); for (let j = 0; j < m; j++) { const g = j / m * 6.283, w = 6.283 / m * (0.66 + 0.24 * rnd("rinde", j)), r = rinde + 5 + 2.4 * rnd("rinde", j + 60); L2(1, holz(r, g, g + w, 4), "#B9B9B4", 0.85, 4.2); L2(2, holz(r + 3.6, g + w * 0.15, g + w * 0.7, 3), "#B9B9B4", 0.5, 1.2); }
                H2(2, dot(200, 200, 8), c.gelb, 0.25); F2(2, dot(200, 200, 4.500), c.gelb, 0.9); for (let j = 0; j < 8; j++) L2(2, `M${f1(200 + Math.cos(j * 0.785) * 6)} ${f1(200 + Math.sin(j * 0.785) * 6)}L${f1(200 + Math.cos(j * 0.785) * 10.5)} ${f1(200 + Math.sin(j * 0.785) * 10.5)}`, c.gelb, 0.6, 0.9);
            }
            items.forEach((x, i) => {
                // Zwölf Ringe zu je fünf Bögen, Vertieftes wird länger
                const ring = Math.floor(i / 5), r = 18 + ring * 14, k = i % 4, a = rad((i % 5) * 72 + 40 * rnd(ring, 3)), w = rad(Math.min(66, 16 + Math.min(8, x.depth) * 6 + 6 * rnd(x.id, 1))), P = (g) => `${f1(200 + Math.cos(g) * r)} ${f1(200 + Math.sin(g) * r)}`;
                if (fein) {
                    const n = Math.max(5, Math.round(w * r / 9)), e = a + w, R = welle(e, r);
                    L2(3, holz(r, a, e, n), k, 0.2, 10.5); L2(3, holz(r, a, e, n), k, 1, 6); L2(4, holz(r + 1.3, a + 0.04, e - 0.04, n), "#F5F5F4", 0.42, 1.2);
                    if (x.depth > 3) F2(4, dot(200 + Math.cos(a) * welle(a, r), 200 + Math.sin(a) * welle(a, r), 1.7), "#F5F5F4", 0.9);
                    ends.push([200 + Math.cos(e) * R, 200 + Math.sin(e) * R]);
                    return;
                }
                lines[k] += `M${P(a)}A${r} ${r} 0 0 1 ${P(a + w)}`;
                ends.push([200 + Math.cos(a + w) * r, 200 + Math.sin(a + w) * r]);
            });
        } else {
            if (items.length && !fein) glow.push(dot(200, 200, 6));
            if (fein) {
                // Kelchblätter ganz hinten, in der Mitte Staubfäden und ein Samenkorb
                const aussen = 16 + 13 * Math.sqrt(items.length), kelch = aussen + 26; for (let j = 0; j < 5; j++) { const w = rad(j * 72 - 54); F2(0, leaf(200, 200, w, kelch, kelch * 0.2), 0, 0.13); L2(0, leaf(200, 200, w, kelch, kelch * 0.2), 0, 0.4, 1); }
                const f = Math.min(18, 6 + items.length); for (let j = 0; j < f; j++) { const w = j * 2.39996, r = 13 + 6 * rnd("faden", j), X = 200 + Math.cos(w) * r, Y = 200 + Math.sin(w) * r; L2(6, `M200 200Q${f1(200 + Math.cos(w + 0.4) * r * 0.6)} ${f1(200 + Math.sin(w + 0.4) * r * 0.6)} ${f1(X)} ${f1(Y)}`, c.gelb, 0.75, 1); F2(7, dot(X, Y, 1.9), c.gelb, 1); }
                H2(6, dot(200, 200, 11), c.gelb, 0.25); F2(7, dot(200, 200, 6.500), c.gelb, 0.75); for (let j = 0; j < 14; j++) { const r = 1.5 * Math.sqrt(j), w = j * 2.39996; F2(8, dot(200 + Math.cos(w) * r, 200 + Math.sin(w) * r, 0.75), "#000", 0.6); }
            }
            if (!items.length) dots[3] += [0, 72, 144, 216, 288].map(g => leaf(200, 200, rad(g - 90), 30, 11)).join("");
            items.slice().reverse().forEach((x, j) => {
                const i = items.length - 1 - j, a = i * 2.39996, r = 16 + 13 * Math.sqrt(i), k = i % 4, l = 26 + Math.min(8, x.depth) * 6 + 8 * rnd(x.id, 1), X = 200 + Math.cos(a) * r, Y = 200 + Math.sin(a) * r;
                ends.push([200 + Math.cos(a) * (r + l), 200 + Math.sin(a) * (r + l)]);
                if (fein) {
                    // Die inneren Blätter liegen vorn. Jedes mit Wölbung, Mittelader und feinen Seitenadern
                    const e = i < 8 ? 5 : i < 24 ? 3 : 1, d = Math.min(8, x.depth), dreh = (rnd(x.id, 4) - 0.5) * 0.16, w = a + dreh, b = l * 0.5, an = (t, q) => `${f1(X + Math.cos(w) * l * t - Math.sin(w) * q)} ${f1(Y + Math.sin(w) * l * t + Math.cos(w) * q)}`;
                    const form2 = (g) => `M${an(0, 0)}C${an(0.25, b * 0.75 * g)} ${an(0.72, b * 0.82 * g)} ${an(g > 0.9 ? 1 : 0.86, 0)}C${an(0.72, -b * 0.82 * g)} ${an(0.25, -b * 0.75 * g)} ${an(0, 0)}Z`;
                    F2(e, form2(1), k, 0.26); F2(e, form2(0.62), (k + 3) % 4, 0.2); L2(e + 1, form2(1), k, 0.95, 1.4);
                    L2(e, `M${an(0.04, 0)}L${an(0.84, 0)}`, k, 0.65, 1); if (l > 24) L2(e, [0.28, 0.45, 0.62].map(t => [1, -1].map(v => `M${an(t, 0)}L${an(t + 0.15, v * b * 0.36)}`).join("")).join(""), k, 0.45, 0.7);
                    // Vertieftes trägt Tautropfen
                    if (d >= 4) { const t = 0.55 + 0.2 * rnd(x.id, 6), q = (rnd(x.id, 7) - 0.5) * b * 0.4, p = an(t, q).split(" ").map(Number); F2(6, dot(p[0], p[1], 1.2 + d * 0.24), "#F5F5F4", 0.4); F2(7, dot(p[0] - 0.7, p[1] - 0.7, 0.9), "#F5F5F4", 1); }
                    return;
                }
                lines[k] += leaf(X, Y, a, l, l * 0.42);
                dots[k] += dot(X + Math.cos(a) * l * 0.62, Y + Math.sin(a) * l * 0.62, 1.5 + Math.min(8, x.depth) * 0.45);
            });
        }
        // Geschaffte Vorhaben: Blüten an festen Stellen
        for (let i = 0; i < Math.min(won, ends.length); i++) if (ends[i][0] > 0) glow.push(dot(ends[i][0], ends[i][1], form === "ringe" || form === "galaxie" || form === "dna" || form === "atom" ? 5 : form === "zellen" ? 4 : 7));
        // Fein gezeichnet: am Baum kleine goldene Blüten, sonst ein Leuchten um den goldenen Punkt
        if (fein && form !== "zellen" && form !== "dna" && form !== "atom") for (let i = 0; i < Math.min(won, ends.length); i++) {
            const [x, y] = ends[i]; H2(8, dot(x, y, form === "baum" ? 13 : 11), c.gelb, 0.18);
            if (form === "baum") { for (let j = 0; j < 5; j++) { const w = j * 1.2566 - 1.57; F2(8, dot(x + Math.cos(w) * 5.5, y + Math.sin(w) * 5.5, 3.9), c.gelb, 0.85); } glow[i] = dot(x, y, 2.6); }
        }
        // Für die Stile in derselben Schreibweise wie die Symbole. Blätter bekommen Fläche und Umriss, damit Schraffur, Glas und Neon wirken.
        const L = (d, f, w, o) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" opacity="${o}"/>`, F = (d, f, o) => `<path d="${d}" fill="${f}" stroke="none" opacity="${o}"/>`, blatt = form === "baum" || (!items.length && form !== "zellen" && form !== "dna" && form !== "atom"), ring = form === "ringe", zelle = form === "zellen";
        const path = (k) => (!lines[k] ? "" : (zelle || (neu && form === "blume") ? F(lines[k], col[k], zelle ? 0.15 : 0.22) : "") + L(lines[k], col[k], ring ? 6 : neu ? 2.2 : 1.8, ring ? 0.95 : neu ? 0.8 : 0.75)), dotp = (k) => (!dots[k] ? "" : neu && blatt ? F(dots[k], col[k], 0.35) + L(dots[k], col[k], 1.6, 1) : F(dots[k], col[k], 1));
        const stem = base ? L(base, "#B9B9B4", 5, 1) : "", blossoms = glow.length ? F(glow.join(""), c.gelb, 1) : "";
        const lay = form === "baum" ? [path(0) + dotp(0) + path(1) + dotp(1), stem + path(2) + dotp(2) + path(3) + dotp(3) + blossoms] : [[0, 1, 2, 3].map(path).join("") + dotp(0) + dotp(1), dotp(2) + dotp(3) + blossoms];
        // Fein Gezeichnetes liegt in Ebenen. Nur der Baum wiegt seine hintere und seine vordere Hälfte verschieden.
        if (ebenen.size) { const alle = [...ebenen.values()].sort((a, b) => a.e - b.e), mal = (l) => l.map((x) => (x.art === "F" ? F(x.d, x.farbe, x.o) : L(x.d, x.farbe, x.w, x.o))).join(""), vorn = (x) => form === "baum" && x.e >= 3; const hinten = mal(alle.filter((x) => !vorn(x))), vorne = mal(alle.filter(vorn)) + blossoms; if (form === "baum") lay.splice(0, 2, hinten, vorne); else lay.splice(0, 2, hinten + vorne); }
        // Ein junger Baum steht nicht unter viel leerem Himmel
        const top = form === "baum" ? Math.max(0, Math.floor(Math.min(290, ...ends.map(x => x[1] - 42)))) : 0, kopf = `viewBox="0 ${top} 400 ${400 - top}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
        // Das Feld ist hier 400 statt 200 breit: Verlauf und Drehpunkt mitnehmen
        const gross = (t) => t.replace(/rotate\((-?[\d.]+) 100 100\)/g, (_, w) => `rotate(${w / 2} 200 200)`).replace(/ (x1|y1|x2|y2)="(\d+)"/g, (_, k, n) => ` ${k}="${n * 2}"`), mal = (lage) => { const s = stilisiert(stil, lay.join(""), lage); return gross(s.defs + s.svg); };
        // Kreisende Elektronen: eine eigene Lage darüber, die der Browser von allein bewegt. Hinter dem Kern sind sie blasser
        const kreist = !laeufer.length ? "" : `<svg class="kreist" ${kopf}>${laeufer.map((e) => {
            const f = e.gold ? c.gelb : col[e.k], d = 7 + e.b.s * 3 + e.b.j * 0.8, t = `dur="${d}s" begin="-${f1(d * (((e.w / 6.2832) % 1 + 1) % 1))}s" repeatCount="indefinite"`;
            return `<g><path d="${dot(0, 0, e.g * 2)}" fill="${f}" stroke="none" opacity=".2"/><path d="${dot(0, 0, e.g)}" fill="${f}" stroke="none"/><path d="${dot(-e.g * 0.28, -e.g * 0.3, e.g * 0.32)}" fill="#F5F5F4" stroke="none" opacity=".95"/><animateMotion ${t} path="${e.b.kreis}"/><animate attributeName="opacity" ${t} values="1;1;.4;.4;1" keyTimes="0;.47;.53;.97;1"/></g>`; }).join("")}</svg>`;
        if (wie) return `<svg ${kopf}>${neu ? (BEIDE.includes(stil) && !fern ? mal(2) : "") + mal(1) : lay.join("")}</svg>`;
        if (!neu) return `<div class="wachs w-${form}">${lay.map(x => `<svg ${kopf}>${x}</svg>`).join("")}${kreist}</div>`;
        // Die leere Zeichnung vorn hält den Platz frei
        const auf = ART[stil].auf[0];
        return `<div class="wachs neu w-${form}"><svg ${kopf}></svg>${lagen(stil, `<svg ${kopf}>${mal(1)}</svg>`, `<svg ${kopf}>${mal(2)}</svg>`, auf === "zeichnen" ? "spriessen" : auf)}${kreist}</div>`;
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
        const [b, o] = { sternbild: [105, 0.68], galaxie: [125, 0.95], kristall: [84, 0.95], ringe: [100, 0.6], zellen: [92, 0.7], dna: [104, 0.75], atom: [104, 0.72] }[form];
        nah.forEach((g, i) => { const [x, y] = ORTE[i]; out += bild(g, x, y, b * (0.8 + zufall(g, 2) * 0.4), o * (0.8 + zufall(g, 3) * 0.2), form === "galaxie" ? `translate(${x} ${y}) rotate(${Math.floor(zufall(g, 4) * 180)}) scale(1 .5) translate(${-x} ${-y})` : form === "dna" ? `rotate(${Math.floor(zufall(g, 4) * 180)} ${x} ${y})` : ""); });
    }
    return `<svg class="alt" viewBox="0 0 400 600" fill="none" stroke-linecap="round" aria-hidden="true">${out}</svg>`;
}
// Das ganze Bild: das aktuelle groß und bewegt, dahinter die früheren
export function growWorld(form, gens, stil = "klassisch") {
    const now = gens.at(-1), front = growSvg(form, now.items, now.won, stil);
    return gens.length < 2 ? front : `<div class="welt v-${form}">${earlier(form, stil, gens.slice(0, -1))}${front}</div>`;
}
