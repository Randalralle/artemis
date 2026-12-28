// Eigene Symbole: Die KI liefert einen Bauplan aus Grundformen, gezeichnet wird hier. So kommt nie fremder Bildcode auf die Seite.
import { COL } from "./palette.js";
// Ein Bauplan kommt als Liste oder als Text. Ist der Text hinten abgeschnitten, zählt, was vollständig da ist
export function lesen(x) {
    if (Array.isArray(x)) return x; if (typeof x !== "string" || x.length > 60000) return [];
    try { const l = JSON.parse(x); return Array.isArray(l) ? l : l && Array.isArray(l.teile) ? l.teile : []; } catch (e) { return (x.match(/\{[^{}]*\}/g) || []).flatMap((t) => { try { return [JSON.parse(t)]; } catch (f) { return []; } }); }
}
export const TEILBEWEGT = ["atmen", "aufbluehen", "schweben", "steigen", "fallen", "pendeln", "pochen", "funkeln"];
const BAU = {
    BAU_TEILBEWEGT: TEILBEWEGT,
    BAU_FORMEN: {
        blatt: "spitzes Blatt", tropfen: "Tropfen, Spitze außen", strahl: "gerader Strich nach außen", raute: "Raute", flamme: "geschwungene Flamme", herz: "Herz", punkt: "gefüllter Punkt",
        stern: "funkelnder Stern mit vier Spitzen", zacken: "Stern mit ecken Zacken", vieleck: "Vieleck mit ecken Ecken", mond: "Mondsichel", ring: "Kreis, mit offen = Lücke in Grad", bogen: "Kreisbogen über weite Grad", spirale: "Spirale mit windungen", welle: "waagerechte Welle, breite = Länge", linie: "freie weiche Linie durch punkte [[x,y],…], zu = geschlossen"
    },
    BAU_MITTE: ["punkt", "stern", "zacken", "vieleck", "mond", "ring", "bogen", "spirale", "welle", "herz"],
    BAU_STUFEN: [[0, "Erste Striche", 5], [3, "Geübte Hand", 8], [9, "Eigene Handschrift", 11], [20, "Meisterschaft", 14]],
    BAU_AUFGABEN: {
        schlicht: ["Komm mit höchstens drei Teilen aus.", "Lass viel leeren Raum. Das Weggelassene soll erzählen.", "Eine einzige freie Linie trägt das ganze Zeichen.", "Ein klares Zeichen, das man mit dem Finger in Sand malen könnte."],
        ausgewogen: ["Kein geschlossener Kreis als Rahmen.", "Etwas ist unterbrochen oder offen, und genau das ist wichtig.", "Dieselbe Form kommt in drei Größen vor.", "Nicht rundum gleich, sondern links und rechts gespiegelt.", "Eine freie Linie steht im Mittelpunkt.", "Zwei Formen berühren sich, die sonst nichts miteinander zu tun haben.", "Oben und unten sind verschieden, wie Himmel und Erde.", "Rundum gleichmäßig wie ein Mandala, aber mit einer überraschenden Mitte."],
        wild: ["Bewusst schief und unsymmetrisch, trotzdem im Gleichgewicht.", "Viele kleine Teile auf einer Spirale (schritt 137.5 und abstand_ende).", "Ein Wesen, das es nicht gibt, nur aus einfachen Formen.", "Etwas scheint gerade auseinanderzufliegen oder zusammenzufinden.", "Baue eine Form aus lauter Formen, für die sie eigentlich nicht gedacht sind.", "Zwei Zentren statt einer Mitte (x und y)."]
    },

    // Prüft einen Bauplan: nur bekannte Formen, Zahlen in Grenzen
    bauPlan(teile, max = 17) {
        const zahl = (v, lo, hi, std) => { const n = typeof v === "string" ? parseFloat(v.replace(",", ".")) : v; return typeof n === "number" && Number.isFinite(n) ? Math.round(Math.max(lo, Math.min(hi, n)) * 100) / 100 : std; };
        const farben = ["blau", "rosa", "gelb", "flieder", "tuerkis", "weiss"], out = [];
        for (const t of lesen(teile).slice(0, max)) {
            if (!t || typeof t !== "object") continue;
            const form = String(t.form || "").toLowerCase().trim(), x = { form };
            if (form === "baustein") { const b = this.kiste ? this.kiste.find((y) => y.id === t.name || (!y.weg && y.text.toLowerCase() === String(t.name || "").toLowerCase().trim())) : /^bau[\w-]{1,36}$/.test(t.name) && { id: t.name }; if (!b) continue; x.name = b.id; }
            else if (!Object.hasOwn(this.BAU_FORMEN, form)) continue;
            const setz = (k, lo, hi) => { const n = zahl(t[k], lo, hi, undefined); if (n !== undefined) x[k] = n; };
            x.n = Math.round(zahl(t.n, 1, 36, 1)); x.groesse = zahl(t.groesse, 1, 95, form === "punkt" ? 4 : 24);
            setz("abstand", 0, 95); setz("abstand_ende", 0, 95); setz("breite", 1, 95); setz("drehung", -360, 360); setz("schritt", -360, 360); setz("neigung", -180, 180); setz("faecher", 5, 360); setz("groesse_ende", 1, 95);
            setz("x", -90, 90); setz("y", -90, 90); setz("ecken", 3, 12); setz("offen", 0, 340); setz("weite", 5, 350); setz("windungen", 0.25, 5); setz("strich", 1, 6); setz("fuellung", 0, 1); setz("blass", 0.2, 1);
            if (t.spiegeln === true) x.spiegeln = true;
            if (t.zu === true) x.zu = true;
            if (t.verdeckt === true) x.verdeckt = true;
            if (/^(rechts|links)$/.test(t.dreht)) x.dreht = t.dreht;
            const bw = String(t.bewegt || "").toLowerCase().trim().replace("ü", "ue"); if (!x.dreht && this.BAU_TEILBEWEGT.includes(bw)) x.bewegt = bw;
            const f = String(t.farbe || "").toLowerCase().replace("türkis", "tuerkis").replace("weiß", "weiss"); if (farben.includes(f)) x.farbe = f; else if (form !== "baustein") x.farbe = farben[out.length % 5];
            if (form === "linie") {
                x.punkte = (Array.isArray(t.punkte) ? t.punkte : []).slice(0, 16).filter(p => Array.isArray(p) && p.length >= 2).map(p => [zahl(p[0], -95, 95, 0), zahl(p[1], -95, 95, 0)]);
                if (x.punkte.length < 2) continue;
            }
            out.push(x);
        }
        // Zusammen nicht mehr als 160 Einzelformen, sonst wird es dem Handy zu viel. Was nicht mehr passt, fällt weg
        let summe = 0;
        return out.filter(x => { const z = this.bauZahl([x]); return summe + z <= 160 && !!(summe += z); });
    },

    // Wie viele Einzelformen wirklich gezeichnet werden, und wie tief Bausteine ineinander stecken
    bauZahl(teile, tief = 0) { return teile.reduce((a, t) => { const b = t.form === "baustein" && tief < 5 ? (this.kiste || []).find(x => x.id === t.name) : null; return a + (t.n || 1) * (t.spiegeln ? 2 : 1) * (b ? this.bauZahl(b.teile, tief + 1) : 1); }, 0); },
    bauTiefe(teile, tief = 0) { return tief > 5 ? 9 : teile.reduce((m, t) => { const b = t.form === "baustein" && (this.kiste || []).find(x => x.id === t.name); return b ? Math.max(m, 1 + this.bauTiefe(b.teile, tief + 1)) : m; }, 0); },

    // Eine Grundform im eigenen Feld, nach oben gerichtet: Liste aus [Art, Punkte …]; offen = nur Strich
    bauForm(t, g) {
        const b = t.breite === undefined ? g * 0.45 : t.breite * g / t.groesse, rad = (x) => x * Math.PI / 180, kr = (r, w) => [Math.sin(rad(w)) * r, -Math.cos(rad(w)) * r];
        // Weiche Linie durch Punkte; an offenen Enden läuft sie gerade aus statt einen Haken zu schlagen
        const weich = (p, zu) => { const n = p.length, q = (i) => zu ? p[(i + n) % n] : i < 0 ? [2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]] : i >= n ? [2 * p[n - 1][0] - p[n - 2][0], 2 * p[n - 1][1] - p[n - 2][1]] : p[i], o = [["M", p[0]]]; for (let i = 0; i < (zu ? n : n - 1); i++) { const a = q(i - 1), m = q(i), c = q(i + 1), e = q(i + 2); o.push(["C", [m[0] + (c[0] - a[0]) / 6, m[1] + (c[1] - a[1]) / 6], [c[0] - (e[0] - m[0]) / 6, c[1] - (e[1] - m[1]) / 6], c]); } if (zu) o.push(["Z"]); return o; };
        const bogen = (r, von, bis) => { const n = Math.max(2, Math.ceil(Math.abs(bis - von) / 45)), w = (bis - von) / n, k = 4 / 3 * Math.tan(rad(w) / 4) * r, o = [["M", kr(r, von)]]; for (let i = 0; i < n; i++) { const a = von + w * i, e = a + w, p = kr(r, a), z = kr(r, e); o.push(["C", [p[0] + Math.cos(rad(a)) * k, p[1] + Math.sin(rad(a)) * k], [z[0] - Math.cos(rad(e)) * k, z[1] - Math.sin(rad(e)) * k], z]); } return o; };
        const eck = (p) => p.map((q, i) => [i ? "L" : "M", q]).concat([["Z"]]), ecken = Math.round(t.ecken || 5);
        switch (t.form) {
        case "blatt": return { c: [["M", [0, 0]], ["Q", [-b, -g * 0.5], [0, -g]], ["Q", [b, -g * 0.5], [0, 0]], ["Z"]] };
        case "tropfen": return { c: [["M", [0, -g]], ["C", [b * 0.35, -g * 0.62], [b * 0.8, -g * 0.5], [b * 0.8, -g * 0.28]], ["C", [b * 0.8, g * 0.08], [-b * 0.8, g * 0.08], [-b * 0.8, -g * 0.28]], ["C", [-b * 0.8, -g * 0.5], [-b * 0.35, -g * 0.62], [0, -g]], ["Z"]] };
        case "flamme": return { c: [["M", [0, 0]], ["C", [-b * 1.3, -g * 0.25], [-b * 0.5, -g * 0.6], [b * 0.25, -g]], ["C", [b * 0.2, -g * 0.7], [b * 1.3, -g * 0.4], [0, 0]], ["Z"]] };
        case "strahl": return { offen: true, c: [["M", [0, 0]], ["L", [0, -g]]] };
        case "raute": return { c: eck([[0, 0], [b, -g / 2], [0, -g], [-b, -g / 2]]) };
        case "herz": return { c: [["M", [0, g * 0.8]], ["C", [-g * 1.5, -g * 0.1], [-g * 0.75, -g * 1.15], [0, -g * 0.4]], ["C", [g * 0.75, -g * 1.15], [g * 1.5, -g * 0.1], [0, g * 0.8]], ["Z"]] };
        case "punkt": case "ring": return t.form === "ring" && t.offen ? { offen: true, c: bogen(g, t.offen / 2, 360 - t.offen / 2) } : { c: bogen(g, 0, 360).concat([["Z"]]) };
        case "bogen": { const w = t.weite || 120; return { offen: true, c: bogen(g, -w / 2, w / 2) }; }
        case "mond": { const a = kr(g, 40), z = kr(g, 140); return { c: bogen(g, 40, -220).concat([["C", [g * 0.02, z[1] * 0.55], [g * 0.02, a[1] * 0.55], a], ["Z"]]) }; }
        case "stern": { const i = g * 0.16, S = [[0, -g], [g, 0], [0, g], [-g, 0]], I = [[i, -i], [i, i], [-i, i], [-i, -i]]; return { c: [["M", S[0]]].concat(I.map((m, k) => ["Q", m, S[(k + 1) % 4]]), [["Z"]]) }; }
        case "zacken": return { c: eck(Array.from({ length: ecken * 2 }, (_, i) => kr(i % 2 ? g * 0.45 : g, i * 180 / ecken))) };
        case "vieleck": return { c: eck(Array.from({ length: ecken }, (_, i) => kr(g, i * 360 / ecken))) };
        case "spirale": { const m = Math.max(4, Math.round(16 * (t.windungen || 2))), w = 360 * (t.windungen || 2); return { offen: true, c: weich(Array.from({ length: m + 1 }, (_, i) => kr(g * (0.06 + 0.94 * i / m), w * i / m))) }; }
        case "welle": { const l = t.breite === undefined ? 50 : t.breite; return { offen: true, c: weich(Array.from({ length: 25 }, (_, i) => [-l + l * i / 12, Math.sin(i * Math.PI / 4) * Math.min(g, 30) * 0.5])) }; }
        case "linie": return { offen: !t.zu, c: weich(t.punkte, t.zu && t.punkte.length > 2) };
        }
        return null;
    },

    // Bauplan -> Gruppen { t: Teil, offen, c: [Formen] } mit fertigen Punkten rund um die Mitte
    bauFormen(teile, tief = 0) {
        let nr = 0;
        const rad = (g) => g * Math.PI / 180, out = [];
        for (const t of teile) {
            let grund; nr++;
            if (t.form === "baustein") {
                const b = tief < 5 && (this.kiste || []).find(x => x.id === t.name); if (!b) continue;
                const k = this.bauFormen(b.teile, tief + 1), m = this.bauMass(k) || 1;
                grund = k.map(x => ({ offen: x.offen, t: Object.assign({}, x.t, t.farbe ? { farbe: t.farbe } : {}, { strich: Math.max(1.2, (x.t.strich || 2.4) * 0.8), dreht: t.dreht, bewegt: t.bewegt, verdeckt: t.verdeckt }), c: (g) => x.c.map(f => f.map(([a, ...p]) => [a, ...p.map(q => [q[0] * g / m, q[1] * g / m])])) }));
            } else { const da = this.bauForm(t, t.groesse); if (!da) continue; grund = [{ offen: da.offen, t, c: (g) => [this.bauForm(t, g).c] }]; }
            for (const x of grund) {
                const alle = [], da = new Set(), dazu = (f) => { const k = f.flatMap(([, ...p]) => p.slice(-1).map(q => q.map(v => Math.round(v)).join())).sort().join(" "); if (!da.has(k)) { da.add(k); alle.push(f); } };
                for (let i = 0; i < t.n; i++) {
                    const a = t.n > 1 ? i / (t.n - 1) : 0, g = t.groesse_ende === undefined ? t.groesse : t.groesse + (t.groesse_ende - t.groesse) * a, r = t.abstand_ende === undefined ? t.abstand || 0 : (t.abstand || 0) + (t.abstand_ende - (t.abstand || 0)) * a;
                    const w = rad((t.drehung || 0) + (t.schritt !== undefined ? i * t.schritt : t.faecher && t.faecher < 360 ? (t.n > 1 ? -t.faecher / 2 + t.faecher * a : 0) : i * 360 / t.n)), nn = rad(t.neigung || 0);
                    const um = ([X, Y]) => { const x1 = X * Math.cos(nn) - Y * Math.sin(nn), y1 = X * Math.sin(nn) + Y * Math.cos(nn) - r; return [x1 * Math.cos(w) - y1 * Math.sin(w) + (t.x || 0), x1 * Math.sin(w) + y1 * Math.cos(w) + (t.y || 0)]; };
                    for (const f of x.c(g)) { const p = f.map(([k, ...q]) => [k, ...q.map(um)]); dazu(p); if (t.spiegeln) dazu(p.map(([k, ...q]) => [k, ...q.map(([X, Y]) => [-X, Y])])); }
                }
                out.push({ nr, t: x.t, offen: x.offen, c: alle });
            }
        }
        return out;
    },

    // Punkte auf den gezeichneten Kurven, nicht nur ihre Enden
    bauPunkte(gruppen) {
        const out = [];
        gruppen.forEach(g => g.c.forEach(f => { let a = [0, 0]; f.forEach(([k, ...p]) => {
            if (k === "Z") return;
            const z = p[p.length - 1];
            if (p.length > 1) for (const t of [0.25, 0.5, 0.75]) { const u = 1 - t; out.push([0, 1].map(i => p.length === 3 ? u * u * u * a[i] + 3 * u * u * t * p[0][i] + 3 * u * t * t * p[1][i] + t * t * t * z[i] : u * u * a[i] + 2 * u * t * p[0][i] + t * t * z[i])); }
            out.push(z); a = z;
        }); }));
        return out;
    },
    bauMass(gruppen) { return this.bauPunkte(gruppen).reduce((m, p) => Math.max(m, Math.hypot(p[0], p[1])), 0); },

    // Bauplan -> Bild im selben Format wie die gezeichneten Motive (Stile, Farben und Bewegung gelten also auch hier)
    bauSvg(teile) {
        const v = (k) => COL[k];
        const gr = this.bauFormen(teile), pkt = this.bauPunkte(gr), rand = (i) => { let lo = Infinity, hi = -Infinity; pkt.forEach(p => { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }); return pkt.length ? (lo + hi) / 2 : 0; };
        // Steht das Ganze deutlich neben der Mitte, rückt es hinein. Kreisende Teile brauchen ihre Mitte, dann bleibt es stehen
        const weg = [rand(0), rand(1)], ruckt = !teile.some(t => t.dreht) && Math.hypot(weg[0], weg[1]) > 8, vx = ruckt ? weg[0] : 0, vy = ruckt ? weg[1] : 0;
        const m = pkt.reduce((a, p) => Math.max(a, Math.hypot(p[0] - vx, p[1] - vy)), 0), k = m > 92 ? 92 / m : m && m < 62 ? 62 / m : 1, f = (x) => String(Math.round((100 + x * k) * 10) / 10);
        // Bewegte Teile liegen auf eigenen Ebenen, höchstens zwei. Was zu einem Baustein gehört, bewegt sich gemeinsam
        const ebenen = [], fertig = [];
        gr.forEach(({ nr, t, offen, c }) => {
            const d = c.map(x => x.map(([a, ...p]) => a + p.map(q => `${f(q[0] - vx)} ${f(q[1] - vy)}`).join(" ")).join("")).join(""), voll = t.form === "punkt", o = t.fuellung === undefined ? (voll ? 0.85 : 0.18) : t.fuellung, farbe = v(t.farbe || "blau");
            let s = t.verdeckt && !offen ? `<path d="${d}" fill="#000" stroke="none"/>` : "";
            if (!offen && o > 0) s += `<path d="${d}" fill="${farbe}" stroke="none" opacity="${Math.round(o * 100) / 100}"/>`;
            if (!voll || o < 0.5) s += `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${t.strich || 2.4}"${t.blass && t.blass < 1 ? ` opacity="${t.blass}"` : ""}/>`;
            if ((t.dreht || t.bewegt) && !ebenen.includes(nr) && ebenen.length < 2) ebenen.push(nr);
            const k = ebenen.includes(nr) ? (t.dreht ? (t.dreht === "links" ? "l1" : "r1") : t.bewegt ? "b_" + t.bewegt : "") : "", vor = fertig[fertig.length - 1];
            if (vor && k && vor.k === k && vor.nr === nr) vor.s += s; else fertig.push({ nr, k, s });
        });
        return fertig.map(x => x.k ? `\u0001${x.k}|${x.s}\u0002` : x.s).join("");
    },

    bauFormenListe(teile) { return [...new Set(teile.map(t => t.form === "baustein" ? "baustein" : t.form))]; },
    bauPaare(teile) { const l = this.bauFormenListe(teile).sort(), out = []; l.forEach((a, i) => l.slice(i + 1).forEach(b => out.push(`${a}+${b}`))); return out; },
    // 0 = ganz anders, 1 = gleich
    bauGleich(a, b) {
        const j = (x, y) => { const X = new Set(x), Y = new Set(y), g = [...X].filter(z => Y.has(z)).length; return g / Math.max(1, new Set([...X, ...Y]).size); }, art = (t) => `${t.form}${t.name || ""}:${t.n > 1 ? t.n : 1}`, genau = (t) => `${art(t)}:${Math.round((t.abstand || 0) / 20)}:${Math.round(t.groesse / 15)}:${t.spiegeln ? 1 : 0}`;
        return (j(a.map(art), b.map(art)) + j(a.map(genau), b.map(genau))) / 2;
    }
};
// kiste: die eigenen Bausteine { id, text, teile }. Ohne kiste wird nur die Form geprüft
export const bauer = (kiste) => Object.assign(Object.create(BAU), { kiste });
export const { BAU_FORMEN, BAU_MITTE, BAU_STUFEN, BAU_AUFGABEN } = BAU;
