// Das Aussehen: Schriften, bewegte Zeichen und fertige Vorlagen für Artemis
import { UNTEN } from "./styles.js";
export const FONTS = { "poiret-one": "Poiret", "josefin-sans": "Josefin", raleway: "Raleway", quicksand: "Quicksand", figtree: "Figtree", comfortaa: "Comfortaa", orbitron: "Orbitron", audiowide: "Audiowide", cinzel: "Cinzel", megrim: "Megrim" };
export const SYMBOLS = { punkt: "Leuchtpunkt", buchstabe: "Buchstabe", herzschlag: "Herzschlag", puls: "Pulswellen", umlauf: "Umlaufbahn", funke: "Funke", mond: "Mond", stern: "Stern", logo: "Stimme", balken: "Balken", musik: "Wiedergabe", note: "Note", mikrofon: "Mikrofon", gespraech: "Gespräch", auge: "Auge", herz: "Herz", spiegel: "Spiegel", uhr: "Uhr", regler: "Regler", maske: "Maske", smiley: "Lächeln", blitz: "Blitz", diamant: "Diamant", ohne: "Nur Ring" };
// Alles auf einmal: Schrift, Größen, Zeichen, Farbe, Hintergrund, Tempo und welche großen Symbole vorkommen
const preset = (name, grund, uhr, farbe, schrift, zeichen, tempo, sizes, kinds = []) => ({ name, set: { grund, uhr, farbe, schrift, zeichen, tempo, groesse: sizes[0], text: sizes[1], symbol: sizes[2] }, kinds });
const M = [100, 100, 100];
export const PRESETS = {
    schlicht: preset("Schlicht", "flecken", "schlicht", "rosa", "poiret-one", "punkt", "normal", M),
    spiegelbild: preset("Spiegelbild", "flecken", "ring", "blau", "figtree", "herzschlag", "normal", M),
    mystik: preset("Mystik", "nordlicht", "schlicht", "flieder", "cinzel", "mond", "ruhig", [90, 100, 120], ["mystik", "himmel"]),
    nordisch: preset("Nordisch", "sterne", "schlicht", "weiss", "megrim", "funke", "ruhig", [105, 100, 120], ["nordisch", "slawisch"]),
    zukunft: preset("Zukunft", "linien", "ring", "tuerkis", "orbitron", "umlauf", "normal", [85, 95, 110], ["geometrie"]),
    zen: preset("Zen", "kreise", "schlicht", "gold", "josefin-sans", "puls", "ruhig", [90, 100, 100], ["buddhistisch", "geometrie"]),
    natur: preset("Natur", "nordlicht", "schlicht", "lime", "quicksand", "auge", "ruhig", M, ["pflanzen", "tiere", "himmel"]),
    mitternacht: preset("Mitternacht", "sterne", "ring", "blau", "raleway", "stern", "ruhig", [95, 95, 100], ["himmel"]),
    herzblut: preset("Herzblut", "glut", "schlicht", "rot", "audiowide", "herz", "lebhaft", [85, 100, 120], ["dinge"]),
    verspielt: preset("Verspielt", "flecken", "schlicht", "rosa", "comfortaa", "smiley", "lebhaft", [90, 105, 120], ["tiere", "dinge"]),
    klangwelt: preset("Klangwelt", "wellen", "schlicht", "flieder", "audiowide", "balken", "lebhaft", [85, 95, 115], ["dinge", "geometrie"]),
    lesbar: preset("Gut lesbar", "ruhig", "schlicht", "weiss", "figtree", "buchstabe", "ruhig", [120, 125, 140])
};
export const SIZES = { klein: ["Klein", 85, 90, 80], normal: ["Normal", 100, 100, 100], gross: ["Groß", 115, 115, 125], riesig: ["Sehr groß", 130, 130, 150] };
// So viel kleiner steht eine Schrift im Tagesring, damit auch 20:00 hineinpasst
export const WIDE = { "poiret-one": 0.74, "josefin-sans": 0.92, raleway: 0.9, quicksand: 0.92, figtree: 0.85, comfortaa: 0.87, orbitron: 0.69, audiowide: 0.65, cinzel: 0.89, megrim: 0.91 };
// Früher gab es acht Zeichen, zwei davon heißen heute anders
export const OLD = { puls: "herzschlag", kristall: "diamant" };

// ---- Zeichen im Ring, Feld 52 × 52. Die Bewegungen stehen in app.css unter .gz
const t24 = (d, thick, cls) => `<g class="${cls}"><path transform="translate(11 11) scale(1.25)" d="${d}" ${thick ? `fill="none" stroke="currentColor" stroke-width="${thick / 1.25}"` : 'fill="currentColor"'}/></g>`;
const line = (d, thick, extra = "") => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${thick}" ${extra}/>`;
const dot = (x, y, r, cls = "") => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
const spark = (x, y, r) => { const i = r * 0.13; return `M${x} ${y - r}Q${x + i} ${y - i} ${x + r} ${y}Q${x + i} ${y + i} ${x} ${y + r}Q${x - i} ${y + i} ${x - r} ${y}Q${x - i} ${y - i} ${x} ${y - r}Z`; };
const EKG = "M5.5 26H15l2-3 2.2 3H21l1.7 3L26 10l3.3 29 2.2-13H35l2.2-4 2.3 4H46.5";
const voiceLine = () => "M" + Array.from({ length: 61 }, (_, i) => { const t = i / 30 - 1; return `${(26 + 17 * t).toFixed(1)} ${(26 - 13 * Math.pow(1 - t * t, 1.5) * Math.cos(9.5 * t)).toFixed(1)}`; }).join("L");
const SIGN = {
    ohne: () => "",
    herz: () => t24("M12 20.6 3.9 12.7a5.3 5.3 0 0 1 7.5-7.5l.6.6.6-.6a5.3 5.3 0 0 1 7.5 7.5Z", 0, "gz-herz"),
    stern: () => t24("m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9Z", 0, "gz-stern"),
    blitz: () => t24("M13.6 2.2 4.6 13.6h6.1l-1.3 8.2 9-11.4h-6.1Z", 0, "gz-blitz"),
    diamant: () => t24("M12 2.4 20 12l-8 9.6L4 12Z", 0, "gz-dreh"),
    note: () => t24("M9 17.5V5.2l10-2v12.3M9 17.5a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0ZM19 15.5a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0Z", 2, "gz-wiege"),
    smiley: () => t24("M3.5 9.4c.8-1.6 3.4-1.6 4.2 0M16.3 9.4c.8-1.6 3.4-1.6 4.2 0M4.8 14.6c2.9 5.2 11.5 5.2 14.4 0", 2, "gz-wiege"),
    maske: () => t24("M3.5 4.5c5.5 2 11.5 2 17 0V11c0 5.4-3.4 9-8.5 10.5C6.9 20 3.5 16.4 3.5 11ZM7.2 10.2c.8-1 2.3-1 3.1 0M13.7 10.2c.8-1 2.3-1 3.1 0M8 14.4c2 2.6 6 2.6 8 0", 1.8, "gz-wiege"),
    mikrofon: () => t24("M12 3a3 3 0 0 0-3 3v5.5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.2", 2, "") + line("M12.5 19.500a11 11 0 0 0 0 10M39.5 19.500a11 11 0 0 1 0 10", 2, 'class="gz-blink"'),
    mond: () => '<g class="gz-wiege"><path d="M38.2 27.900A13.2 13.2 0 1 1 22.7 13.400A10.9 10.9 0 0 0 38.2 27.900Z" fill="currentColor"/></g>' + dot(34, 18, 2.6, "gz-blink"),
    funke: () => `<g class="gz-funke"><path d="${spark(26, 26, 13)}" fill="currentColor" stroke="currentColor"/></g><path class="gz-blink" d="${spark(36.5, 15.5, 4.5)}" fill="currentColor"/>`,
    logo: () => `<g class="gz-stimme">${line(voiceLine(), 2.6)}</g>`,
    balken: () => [[16, 13], [26, 26], [36, 19]].map(([x, h], i) => `<rect class="gz-balken gz-b${i}" x="${x - 2.75}" y="${38 - h}" width="5.5" height="${h}" rx="2.75" fill="currentColor"/>`).join(""),
    musik: () => '<path d="M22 18.5 34 26 22 33.500Z" fill="currentColor" stroke="currentColor" stroke-width="2.5"/>' + line("M26 2a24 24 0 0 1 0 48a24 24 0 0 1 0-48", 2.5, 'class="gz-lauf" pathLength="100" stroke-dasharray="42 100"'),
    puls: () => [8, 13, 18].map((r, i) => `<circle class="gz-welle gz-w${i}" cx="26" cy="26" r="${r}" fill="none" stroke="currentColor" stroke-width="1.8" opacity="${[0.9, 0.5, 0.25][i]}"/>`).join("") + dot(26, 26, 4),
    umlauf: () => dot(26, 26, 4.5) + '<ellipse cx="26" cy="26" rx="17" ry="7" transform="rotate(-28 26 26)" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".45"/><g transform="rotate(-28 26 26) translate(26 26) scale(1 .41176) translate(-26 -26)"><g class="gz-umlauf"><g transform="translate(43 26)"><g class="gz-gegen"><ellipse rx="2.6" ry="6.314" fill="currentColor"/></g></g></g></g>',
    gespraech: () => line("M19.5 13.500h13a9.5 9.5 0 0 1 0 19H24l-7.5 6.500v-7.200a9.5 9.5 0 0 1 3-18.300Z", 2.2) + [19.5, 26, 32.5].map((x, i) => dot(x, 23, 1.9, "gz-tipp gz-w" + i)).join(""),
    auge: () => `<g class="gz-lid">${line("M9 26Q26 7 43 26Q26 45 9 26Z", 2.2)}${dot(26, 26, 5, "gz-blick")}</g>`,
    spiegel: () => line("M18 18.500a8 8 0 0 1 16 0v15a8 8 0 0 1-16 0Z", 2.2) + dot(26, 26, 3.2, "gz-schweb"),
    regler: () => [[20, 33, "gz-r0"], [32, 20, "gz-r1"]].map(([y, x, k]) => `<g opacity=".4">${line(`M12.5 ${y}h27`, 2.2)}</g>${dot(x, y, 3.8, k)}`).join(""),
    // Zeigt die echte Uhrzeit. Wie weit der Tag ist, steht in --uhr.
    uhr: () => line("M26 26V17.5", 2.6, 'class="gz-stunde"') + line("M26 26V11.5", 2, 'class="gz-minute"') + dot(26, 26, 1.8),
    herzschlag: () => line(EKG, 1.6, 'opacity=".22"') + line(EKG, 2.2, 'class="gz-ekg gz-spur" pathLength="100"') + line(EKG, 2.6, 'class="gz-ekg gz-kopf" pathLength="100"'),
    punkt: () => dot(26, 26, 7, "gz-punkt"),
    // Jede Schrift ist anders groß: messen und auf dieselbe Fläche bringen
    buchstabe: (char, font) => {
        const cv = document.createElement("canvas").getContext("2d"); cv.font = `400 200px ${font}`; const m = cv.measureText(char), b = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = b > 0 && h > 0 ? Math.min(23 / h, 23 / b) : 0.13;
        const x = 26 - ((m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2) * k, y = 26 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * k;
        return `<g class="gz-atem"><text transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)})" font-family="${font.replace(/"/g, "'")}" font-size="200" font-weight="400" fill="currentColor">${char.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text></g>`;
    }
};
// Dieselben Zeichen in den Zeichenstilen der großen Symbole. Je Stil zwei Lagen, die sich gegeneinander bewegen (.rz-… in app.css), jede aus Strichen
// [Füllung, ihre Deckkraft, Strichfarbe, Strichbreite aus der alten Breite (0 = war nur Fläche), Deckkraft, Verschiebung, Strichelung, ihr Versatz]
const W = "#F5F5F4", C = "currentColor", wide = (mal, plus, neu) => (b) => (b ? b * mal + plus : neu), hair = wide(0.55, 0, 0.9);
const RING = {
    linien: { a: [["none", 1, C, hair, 1]], b: [["none", 1, C, hair, 1]] },
    neon: { a: [[C, 0.22, C, wide(1, 0.5, 1.5), 0.7], ["none", 1, "#FFFFFF", wide(0.45, 0, 0.7), 1]], b: [["none", 1, C, wide(1, 4.4, 5), 0.12], ["none", 1, C, wide(1, 2.4, 2.8), 0.2]] },
    glas: { a: [["V", 0.75, "V", wide(1.25, 0, 0.9), 1]], b: [["#FFFFFF", 0.6, "#FFFFFF", wide(1.25, 0, 0.9), 0.9]] },
    gold: { a: [["V", 0.8, "V", wide(1.1, 0, 1), 1]], b: [["#FFF8DC", 0.9, "#FFFDF2", wide(1.2, 0, 1), 1]] },
    aurora: { a: [["V", 0.55, "V", wide(1.15, 0, 1.1), 1]], b: [["U", 0.55, "U", wide(1.15, 0, 1.1), 1]] },
    tusche: { a: [[W, 0.14, W, wide(1.35, 0, 1.7), 1], ["none", 1, W, wide(0.6, 0, 0.6), 0.7, "0.9 0.6"]], b: [["none", 1, W, wide(1, 3, 4), 0.14]] },
    skizze: { a: [[C, 0.18, C, wide(0.6, 0, 0.9), 1, "0 0", "9 .5 4 .4"], ["none", 1, C, wide(0.4, 0, 0.6), 0.75, "0.8 -0.6", "6 .6 11 .4"]], b: [[C, 0.18, C, wide(0.6, 0, 0.9), 1, "-0.5 0.5", "7 .5 12 .4"], ["none", 1, C, wide(0.4, 0, 0.6), 0.75, "0.5 0.9", "10 .6 5 .4"]] },
    punkte: { a: [[C, 0.12, C, wide(0.75, 0, 1.15), 1, "0 0", ".01 2.1"]], b: [[C, 0.12, C, wide(0.75, 0, 1.15), 1, "0 0", ".01 2.1", 1.05]] },
    gravur: { a: [["M", 1, C, wide(0.7, 0, 0.7), 1]], b: [["M", 1, C, wide(0.7, 0, 0.7), 1], ["N", 1, "none", wide(1, 0, 0), 1]] },
    cyber: { a: [[C, 0.25, C, wide(1.05, 0, 1), 1]], b: [["none", 1, "#35EBFF", wide(1.05, 0, 1.2), 0.75, "-0.9 0"], ["none", 1, "#FF2E93", wide(1.05, 0, 1.2), 0.75, "0.9 0"]] },
    anime: { a: [["#000", 1, "#000", wide(1.2, 1.4, 1.6), 1], [C, 0.85, C, wide(1.2, 0, 1), 1]], b: [[C, 0.35, C, wide(1.2, 0, 1.2), 0.45]] }
};
const GOLD = ["#FFF1B8", "#FFD166", "#D99A2B", "#FFE08A", "#C98A1B", "#FFEFB0"], NORTH = ["#5EF0C8", "#4CC9F0", "#7B8CFF", "#C77DFF", "#FF8AC4"], NORTH2 = ["#C77DFF", "#FF8AC4", "#5EF0C8", "#4CC9F0", "#7B8CFF"], PANES = ["#8AB4F8", "#FF8EC6", "#FDD663", "#78D9C6", "#C5A3F5"];
let count = 0;
export function inStyle(raw, stil) {
    const st = Object.hasOwn(RING, stil) ? RING[stil] : null; if (!st || !raw) return `<g class="gz lebt">${raw}</g>`;
    const nr = (count = (count + 1) % 1e6), field = /translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/.exec(raw), thick = 1.3;   // kräftiger, damit es auch klein zu sehen ist
    // Buchstaben und manche Zeichen stehen in einem eigenen, skalierten Feld: Verlauf und Schraffur dorthin umrechnen
    const defs = ["", "t"].filter((t) => !t || field).map((t) => {
        const um = t ? `scale(${1 / field[3]}) translate(${-field[1]} ${-field[2]}) ` : "", id = (k) => `rz${nr}${k}${t}`;
        const run = (k, f, hard, across) => `<linearGradient id="${id(k)}" gradientUnits="userSpaceOnUse" gradientTransform="${um}" ${across ? 'x1="44" y1="8" x2="8" y2="44"' : 'x1="8" y1="8" x2="44" y2="44"'}>${f.map((x, i) => { const n = f.length, e = (i + 0.94) / n; return hard ? `<stop offset="${i / n}" stop-color="${x}"/><stop offset="${e}" stop-color="${x}"/><stop offset="${e}" stop-color="#000"/><stop offset="${(i + 1) / n}" stop-color="#000"/>` : `<stop offset="${i / (n - 1)}" stop-color="${x}"/>`; }).join("")}</linearGradient>`;
        const hatch = (k, g) => `<pattern id="${id(k)}" width="1.5" height="1.5" patternUnits="userSpaceOnUse" patternTransform="${um}rotate(${g})"><path d="M0 .4H1.5" stroke="currentColor" stroke-width=".5"/></pattern>`;
        return { gold: () => run("V", GOLD), aurora: () => run("V", NORTH) + run("U", NORTH2, false, true), glas: () => run("V", PANES, true), gravur: () => hatch("M", 40) + hatch("N", 130) }[stil]?.() || "";
    }).join("");
    const layer = (k) => `<g class="rz-${k}"><g class="gz lebt">${st[k].map(([fill, deep, stroke, width, o, move, dash, shift]) => `<g opacity="${o}"${move ? ` transform="translate(${move})"` : ""}>${raw.replace(/<(path|circle|rect|ellipse|text)( [^>]*?)(\/?)>/g, (_, e, a, end) => {
        const own = /transform="translate\([^)]*\) scale/.test(a), unit = e === "text" ? 1 / Number(field[3]) : 1, area = /fill="currentColor"/.test(a), old = Number((/stroke-width="([\d.]+)"/.exec(a) || [])[1]) || 0, paint = (x) => (/^[VUMN]$/.test(x) ? `url(#rz${nr}${x}${own ? "t" : ""})` : x);
        const rest = a.replace(/ (?:fill|stroke|stroke-width|stroke-linecap|stroke-linejoin)="[^"]*"/g, ""), line = dash && !/stroke-dasharray/.test(rest) ? ` stroke-dasharray="${dash.split(" ").map((x) => (x * unit).toFixed(2)).join(" ")}"${shift ? ` stroke-dashoffset="${(shift * unit).toFixed(2)}"` : ""}` : "";
        return `<${e}${rest} fill="${area ? paint(fill) : "none"}" fill-opacity="${deep}" stroke="${paint(stroke)}" stroke-width="${(width(area ? 0 : old) * unit * thick).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"${line}${end}>`;
    })}</g>`).join("")}</g></g>`;
    return `<defs>${defs}</defs><g class="rz rz-${stil} lebt">${UNTEN.includes(stil) ? layer("b") + layer("a") : layer("a") + layer("b")}</g>`;
}
// doing: "" bereit, "hoert", "spricht" oder "denkt". Dann zeigt der Ring das statt des Zeichens.
export function symbol(box, kind, name, fontKey, doing = "", stil = "klassisch") {
    const char = [...name][0].toUpperCase(), font = `"Z ${FONTS[fontKey]}", sans-serif`, glow = kind === "punkt" && stil === "klassisch", act = glow ? "" : doing, key = [kind, act, stil, kind === "buchstabe" ? char + font : ""].join("|");
    if (box.dataset.key === key) return;
    box.dataset.key = key; box.dataset.symbol = kind === "punkt" && !glow ? "kugel" : kind; box.replaceChildren(); if (glow) return;
    const ring = (c) => `<circle class="${c}" cx="26" cy="26" r="24" fill="none" stroke-width="2.5"/>`;
    const inner = act === "denkt" ? ring("gz-ring") + ring("gz-spin") : act ? ring(act === "hoert" ? "gz-ring an" : "gz-ring") + [10, 20, 14, 8].map((h, i) => `<rect class="gz-bar gz-b${i}" x="${15.5 + i * 6}" y="${26 - h / 2}" width="3" height="${h}" rx="1.5" fill="currentColor"/>`).join("") : ring("gz-ring");
    const draw = () => { box.innerHTML = `<svg viewBox="0 0 52 52" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="gz lebt">${inner}</g>${act ? "" : inStyle(SIGN[kind](char, font), stil)}</svg>`; }; draw();
    const d = new Date(); box.style.setProperty("--uhr", `-${(d.getHours() % 12) * 3600 + d.getMinutes() * 60 + d.getSeconds()}s`);
    if (kind === "buchstabe" && !act) document.fonts.load(`400 40px ${font}`, char).then(() => { if (box.dataset.key === key) draw(); }).catch(() => {});
}

// ---- Große Symbole: suchen sich von selbst ein passendes Motiv und bleiben eine Weile dabei
const STAY = 10 * 60000;
export class Pictures {
    // cfg() gibt { passend, mix, ohne }, around() Wetter und Laune, changed() meldet ein neues Bild
    constructor(cfg, around, changed) { Object.assign(this, { cfg, around, changed, id: "", until: 0, sign: "", lib: null }); }
    async load() { if (!this.lib) { this.lib = await import("./motifs.js"); this.mine(this.lib); } return this.lib; }
    // Trägt die selbst erfundenen Symbole ein
    mine() {}
    // Der Anlass von jetzt: Uhrzeit, Jahreszeit, Wetter und Laune
    get occasion() { const x = this.around(); return this.lib.occasion(new Date(), x.weather, x.gut); }
    next() {
        const all = this.lib.choices(this.cfg(), this.occasion), other = all.filter((id) => id !== this.id), l = other.length ? other : all;
        this.id = l.length ? l[Math.floor(Math.random() * l.length)] : ""; this.until = Date.now() + STAY; this.sign = JSON.stringify(this.cfg()); return this.id;
    }
    // Ein bestimmtes Motiv zeigen, etwa auf Wunsch
    pin(id) { this.id = id; this.until = Date.now() + STAY; this.sign = JSON.stringify(this.cfg()); this.changed(); }
    get now() { if (Date.now() > this.until || (this.id && !this.lib.MOTIFS[this.id]) || this.sign !== JSON.stringify(this.cfg())) this.next(); return this.id; }
    // Malt in box. Beim ersten Mal wird die Sammlung geladen, danach meldet changed() sich.
    paint(box) {
        if (!this.lib) { this.load().then(() => this.changed()).catch((e) => console.error(e)); return false; }
        const id = this.now; if (box.dataset.motif !== id) { box.dataset.motif = id; box.innerHTML = this.lib.moving(id, ["zeichnen", "zeichnen", "wirbel", "wende"][Math.floor(Math.random() * 4)]); const up = box.querySelector(".gm-auf"); if (up) setTimeout(() => { up.className = "gm-auf"; }, 3200); }
        return Boolean(id);
    }
    name() { return this.id ? this.lib.MOTIFS[this.id].name.replace(/\u00ad/g, "") : ""; }
}
