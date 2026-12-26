// Das wachsende Bild: Jedes gelernte Thema ist ein Ast, Stern oder Blatt, Vertieftes wird größer, geschaffte Vorhaben blühen.
export const FORMS = { baum: "Baum", sternbild: "Sternbild", blume: "Blüte", galaxie: "Galaxie", kristall: "Eiskristall", ringe: "Jahresringe" };
const c = { gelb: "#FDD663" }, col = ["#78D9C6", "#8AB4F8", "#C5A3F5", "#F28BB8"];

// items: [{ id, depth }] in der Reihenfolge des Lernens. Der Text enthält nur Zahlen und feste Farben.
export function growSvg(form, items, won) {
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
                for (let j = 0; j < 1 + Math.min(5, d); j++) dots[k] += leaf(X, Y, a + rad((j % 2 ? 1 : -1) * Math.ceil(j / 2) * 38), 13 + d * 1.5, 5 + d * 0.5);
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
                for (let j = 0; j < 2 + Math.min(4, x.depth); j++) { const g = rnd(x.id, 10 + j) * 6.283, q = 9 + 16 * rnd(x.id, 20 + j); dots[(k + 1) % 4] += dot(X + Math.cos(g) * q, Y + Math.sin(g) * q, 1.1); }
                ends.push([X, Y]);
            });
        } else if (form === "kristall") {
            // Sechsfach gespiegelt: jedes Thema ist ein Zackenpaar weiter außen am Arm
            const len = 34 + Math.min(146, items.length * 9), m = Math.min(16, items.length), six = [0, 1, 2, 3, 4, 5].map(j => rad(j * 60 - 90)), at = (a, x, y) => [200 + Math.cos(a) * x - Math.sin(a) * y, 200 + Math.sin(a) * x + Math.cos(a) * y];
            six.forEach(a => { const [X, Y] = at(a, len, 0); lines[1] += `M200 200L${f1(X)} ${f1(Y)}`; ends.push([X, Y]); });
            for (let i = 0; i < m; i++) {
                // Mehr als 16 Themen verstärken die vorhandenen Zacken
                const own = items.filter((x, j) => j % 16 === i), d = Math.min(10, own.reduce((n, x) => n + x.depth, 0)), k = i % 4, x = len * (i + 1) / (m + 1), l = Math.min(len - x + 8, x * 0.56, 12 + d * 4 + 8 * rnd(own[0].id, 1));
                six.forEach(a => [1, -1].forEach(v => { const [X, Y] = at(a, x, 0), [U, V] = at(a, x + l * 0.5, v * l * 0.866); lines[k] += `M${f1(X)} ${f1(Y)}L${f1(U)} ${f1(V)}`; dots[k] += dot(U, V, 1.5 + d * 0.18); }));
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
        // Zwei Lagen, die sich als fertige Bilder leicht bewegen: der Spiegel muss sie dafür nicht neu zeichnen
        const path = (k) => (lines[k] ? `<path d="${lines[k]}" fill="none" stroke="${col[k]}" stroke-width="${form === "ringe" ? 6 : 1.8}" stroke-opacity="${form === "ringe" ? 0.95 : 0.75}"/>` : ""), dotp = (k) => (dots[k] ? `<path d="${dots[k]}" fill="${col[k]}"/>` : "");
        const stem = base ? `<path d="${base}" fill="none" stroke="#B9B9B4" stroke-width="5"/>` : "", blossoms = glow.length ? `<path d="${glow.join("")}" fill="${c.gelb}"/>` : "";
        const lay = form === "baum" ? [path(0) + dotp(0) + path(1) + dotp(1), stem + path(2) + dotp(2) + path(3) + dotp(3) + blossoms] : [[0, 1, 2, 3].map(path).join("") + dotp(0) + dotp(1), dotp(2) + dotp(3) + blossoms];
        // Ein junger Baum steht nicht unter viel leerem Himmel
        const top = form === "baum" ? Math.max(0, Math.floor(Math.min(290, ...ends.map(x => x[1] - 42)))) : 0;
        return `<div class="wachs w-${form}">${lay.map(x => `<svg viewBox="0 ${top} 400 ${400 - top}" stroke-linecap="round" aria-hidden="true">${x}</svg>`).join("")}</div>`;
}
