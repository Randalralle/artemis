// Zwölf Zeichenstile für Symbole, Uhren und das wachsende Bild, wie auf dem Spiegel. Alles über Attribute, style-Angaben verbietet die Seite.
export const STILE = {
    klassisch: { name: "Klassisch", sinn: "klare Linien mit zarten Farbflächen" },
    linien: { name: "Feine Linien", sinn: "leicht und zurückhaltend" },
    neon: { name: "Neon", sinn: "leuchtende Röhren, laut und nächtlich" },
    glas: { name: "Buntglas", sinn: "kräftige Farbflächen wie ein Kirchenfenster" },
    gold: { name: "Blattgold", sinn: "alles in Gold, feierlich und kostbar" },
    aurora: { name: "Nordlicht", sinn: "fließende Farben von Türkis bis Rosa, träumerisch" },
    tusche: { name: "Tusche", sinn: "weißer Pinselstrich, ruhig wie Kalligrafie" },
    skizze: { name: "Skizze", sinn: "von Hand gezeichnet, unfertig und lebendig" },
    punkte: { name: "Lichtpunkte", sinn: "aus lauter kleinen Lichtern, still wie ein Sternenhimmel" },
    gravur: { name: "Kupferstich", sinn: "feine Schraffuren, alt und gelehrt" },
    cyber: { name: "Cyberpunk", sinn: "Hologramm in Cyan und Magenta, das ab und zu aus dem Takt gerät, kantig und nächtlich" },
    anime: { name: "Anime", sinn: "kräftige Farbflächen, Tuschekanten und Rasterpunkte wie im Manga, lebendig" }
};
// Wie ein Stil auftritt und wie sich ein Symbol ohne eigene Bewegung in ihm bewegt
export const ART = {
    klassisch: { auf: ["zeichnen", "zeichnen", "wirbel", "wende"], bew: "puls" }, linien: { auf: ["zeichnen"], bew: "puls" }, neon: { auf: ["an"], bew: "ruhe" }, glas: { auf: ["wende"], bew: "puls" }, gold: { auf: ["praegen"], bew: "puls" },
    aurora: { auf: ["wehen"], bew: "schweben" }, tusche: { auf: ["zeichnen"], bew: "ruhe" }, skizze: { auf: ["kritzeln"], bew: "wackeln" }, punkte: { auf: ["sammeln"], bew: "schweben" }, gravur: { auf: ["zeichnen"], bew: "ruhe" }, cyber: { auf: ["scannen"], bew: "ruhe" }, anime: { auf: ["hopsen"], bew: "ruhe" }
};
// Diese Stile liegen mit ihrer zweiten Lage unter der ersten; ein stehendes Bild braucht bei manchen beide
export const UNTEN = ["neon", "tusche", "linien", "cyber", "anime"], BEIDE = ["neon", "cyber", "anime"];
// Cyberpunk hat eigene Neonfarben. Die Farben der Zeichnung werden am Wert erkannt
const CYBER = { blau: "#35EBFF", rosa: "#FF2E93", gelb: "#FFE345", flieder: "#9A6CFF", tuerkis: "#2DFFC0" }, TON = { "VAR(--ACCENT)": "blau", "VAR(--P-BLAU)": "blau", "VAR(--P-ROSA)": "rosa", "VAR(--P-GELB)": "gelb", "VAR(--P-FLIEDER)": "flieder", "VAR(--P-TUERKIS)": "tuerkis", "#8AB4F8": "blau", "#F28BB8": "rosa", "#FDD663": "gelb", "#C5A3F5": "flieder", "#78D9C6": "tuerkis" };
const cy = (c) => CYBER[TON[String(c).toUpperCase()]] || c, versetzt = (g) => `<g transform="translate(-2.4 0)">${g(CYBER.blau)}</g><g transform="translate(2.4 0)">${g(CYBER.rosa)}</g>`;
// Zwei Lagen, die sich gegeneinander bewegen (.st-… in app.css)
export function lagen(stil, a, b, auf) {
    const unten = UNTEN.includes(stil), zwei = `<div class="st-b"><div>${b}</div></div>`;
    return `<div class="st st-${stil}${auf ? ` gm-${auf}` : ""}">${unten ? zwei : ""}<div class="st-a">${a}</div>${unten ? "" : zwei}</div>`;
}
// Zeichnet Pfade und Texte in einem anderen Stil neu. lage 2 ist das zweite Bild für die Bewegung: Schein, Glanz, andere Farben, zweiter Strich
let nummer = 0;
export function stilisiert(stil, svg, lage = 1) {
    if (!svg || !Object.hasOwn(STILE, stil) || stil === "klassisch") return { svg, defs: "" };
    const nr = nummer = (nummer + 1) % 1e6, zwei = lage === 2, muster = {}, W = "#F5F5F4", rund = (n) => Math.round(n * 100) / 100, eins = (n) => rund(Math.max(0, Math.min(1, n)));
    const schraffur = (c, quer) => { const k = c + (quer ? "|" : ""); muster[k] = muster[k] || `st${nr}m${Object.keys(muster).length}`; return `url(#${muster[k]})`; };
    const verlauf = `url(#st${nr}v)`;
    const out = svg.replace(/<path ([^>]*?)\/>/g, (ganz, a) => {
        if (/data-lauf/.test(a)) return zwei ? "" : ganz;   // Lichtimpuls: bleibt in jedem Stil, wie er ist
        const attr = (n) => (new RegExp(`(?:^| )${n}="([^"]*)"`).exec(a) || [])[1], d = attr("d"), o = attr("opacity") === undefined ? 1 : Number(attr("opacity"));
        const f = attr("fill") === "#000" ? "" : attr("fill"), c = attr("stroke"), w = Number(attr("stroke-width") || 2), fest = o >= 0.6, min = (x) => o < 0.2 ? o : Math.max(x, o);   // sehr Blasses bleibt blass, sonst wäre bei Bogenuhren die Zeit nicht zu lesen
        // Bogen einer Uhr: Seine Länge zeigt die Zeit, der Strich darf also nicht zerlegt werden
        const zeit = attr("data-b") ? ` data-b="${attr("data-b")}" pathLength="1"` : "", dash = zeit + (attr("stroke-dasharray") ? ` stroke-dasharray="${attr("stroke-dasharray")}"${attr("stroke-linecap") ? ` stroke-linecap="${attr("stroke-linecap")}"` : ""}` : ""), strich = (x) => zeit ? dash : ` stroke-dasharray="${x}"`;
        const kl = attr("class") && !zwei ? ` class="${attr("class")}"` : "";   // Sterne funkeln, Strahlen glimmen
        const flaeche = (d, c, o, k = "") => `<path${k} d="${d}" fill="${c}" stroke="none" opacity="${eins(o)}"/>`;
        const linie = (d, c, w, o, mehr = "", k = "") => `<path${k} d="${d}" fill="none" stroke="${c}" stroke-width="${rund(w)}" opacity="${eins(o)}"${mehr}/>`;
        let r = attr("fill") === "#000" && !(zwei && (stil === "linien" || stil === "tusche" || stil === "anime")) ? `<path d="${d}" fill="#000" stroke="none"/>` : "";   // verdeckt, was dahinter liegt
        if (f && f !== "none") r += {
            linien: () => fest ? linie(d, f, 1.6, o) : "",
            neon: () => zwei ? (fest ? linie(d, f, 7, 0.22 * o) : "") : flaeche(d, f, fest ? o : o * 0.6, kl),
            glas: () => zwei ? flaeche(d, fest ? "#FFFFFF" : f, 0.95) : flaeche(d, f, fest ? o : Math.min(0.85, 0.25 + o * 2), fest ? kl : ""),
            gold: () => zwei ? flaeche(d, "#FFF8DC", fest ? 1 : 0.42) : flaeche(d, f === W ? "#FFF3C4" : verlauf, fest ? o : o * 1.3, fest ? kl : ""),
            aurora: () => flaeche(d, f === W ? W : verlauf, fest ? o : o * 1.5, fest ? kl : ""),
            tusche: () => zwei ? (fest ? linie(d, W, 7, 0.14) : flaeche(d, W, o * 0.4)) : flaeche(d, W, fest ? o : o * 0.5, fest ? kl : ""),
            skizze: () => fest ? flaeche(d, f, o * 0.85) : `<g transform="translate(${zwei ? "-1.8 -.8" : "1.6 1.2"})">${flaeche(d, f, o * 0.8)}</g>`,
            punkte: () => flaeche(d, f, fest ? o : o * 0.35, fest ? kl : ""),
            gravur: () => fest ? flaeche(d, f, o, kl) : flaeche(d, schraffur(f), 0.35 + o * 1.6) + (zwei ? flaeche(d, schraffur(f, true), 0.45 + o * 1.6) : ""),
            cyber: () => zwei ? (fest ? versetzt((x) => flaeche(d, x, 0.6 * o)) : "") : flaeche(d, cy(f), fest ? o : o * 1.15, kl),
            // Volle Farbe mit Rasterpunkten; dahinter ein versetzter Druckschatten
            anime: () => zwei ? (fest ? "" : flaeche(d, f, 0.3)) : flaeche(d, f, fest ? o : Math.min(0.92, 0.3 + o * 1.5), kl) + (fest || o < 0.12 ? "" : flaeche(d, schraffur(W), 0.3))
        }[stil]();
        if (c && c !== "none") r += {
            linien: () => linie(d, c, Math.max(1.6, Math.min(6, w) * 0.7), min(0.8), dash, kl),
            neon: () => zwei ? linie(d, c, w + 11, 0.1 * o, dash) + linie(d, c, w + 6, 0.17 * o, dash) : linie(d, c, w + 2.4, 0.55 * o, dash) + linie(d, "#FFFFFF", Math.max(1, w * 0.5), 0.92 * o, dash, kl),
            glas: () => zwei ? linie(d, "#FFFFFF", w * 1.1, min(0.9), dash) : linie(d, "#000", w + 2.6, 1, dash) + linie(d, c, w * 1.1, min(0.7), dash, kl),
            gold: () => linie(d, zwei ? "#FFFDF2" : c === W ? "#FFF3C4" : verlauf, w * (zwei ? 1.25 : 1.05), zwei ? min(1) : o, dash, kl),
            aurora: () => linie(d, c === W ? W : verlauf, w * 1.1, o, dash, kl),
            tusche: () => zwei ? linie(d, W, w * 2 + 6, 0.13 * o, dash) : linie(d, W, w * 1.35, o, dash, kl) + `<g transform="translate(1.5 1.1)">${linie(d, W, w * 0.7, o * 0.75, dash)}</g>`,
            skizze: () => (zwei ? `<g transform="translate(-.9 .8) rotate(-1 100 100)">` : "<g>") + linie(d, c, Math.max(1.5, w * 0.75), min(0.6), strich(zwei ? "22 1.5 40 1 9 2" : "31 1.5 12 1 47 2")) + `</g><g transform="${zwei ? "translate(-1.3 1.5) rotate(1.3 100 100)" : "translate(1.6 -1.2) rotate(2.4 100 100)"}">${linie(d, c, Math.max(1.2, w * 0.55), min(0.5) * (o < 0.2 ? 0.5 : 1), strich("19 2 38 1.2"))}</g>`,
            punkte: () => { const ab = rund(Math.max(5.4, Math.min(8, w * 2.5))), b = Math.max(2.5, Math.min(4.4, w * 1.3)); return zeit ? linie(d, c, w, min(0.7), dash) + linie(d, "#000", w + 1, 1, ` stroke-dasharray="1.5 ${rund(w * 1.2)}" stroke-linecap="butt"${zwei ? ` stroke-dashoffset="${rund(w * 0.6)}"` : ""}`) : linie(d, c, b, min(0.7), ` stroke-dasharray=".01 ${ab}"${zwei ? ` stroke-dashoffset="${rund(ab / 2)}"` : ""}`, kl); },
            gravur: () => linie(d, c, Math.max(1.3, w * 0.8), min(0.6), dash, kl),
            cyber: () => zwei ? versetzt((x) => linie(d, x, w * 1.05, 0.62 * o, dash)) : linie(d, cy(c), w * 1.05, min(0.6), dash, kl),
            anime: () => zwei ? linie(d, c, w * 1.2, 0.35 * o, dash) : linie(d, "#000", w * 1.3 + 3, zeit ? 0 : 1, dash) + linie(d, c, w * 1.3, min(0.75), dash, kl)
        }[stil]();
        return r || "";
    }).replace(/<text ([^>]*?)stroke="none" fill="([^"]+)">([^<]*)<\/text>/g, (_, a, c, t) => {
        const T = (fuell, strich, w, o = 1, mehr = "") => `<text ${a}fill="${fuell}" stroke="${strich}" stroke-width="${w}" opacity="${o}"${mehr}>${t}</text>`;
        const g = Number((/font-size="(\d+)"/.exec(a) || [])[1]) || 40, d = Math.max(1, Math.min(2.4, g / 36)), v = (x) => x === W && stil === "gold" ? "#FFF3C4" : verlauf;
        return {
            linien: () => T("none", c, d), neon: () => zwei ? T("none", c, d * 6, 0.12) + T("none", c, d * 3.4, 0.2) : T("none", c, d * 1.8, 0.75) + T("#FFFFFF", "none", 0),
            glas: () => zwei ? T("#FFFFFF", "none", 0) : T(c, c, d * 0.8, 0.8), gold: () => zwei ? T("#FFFDF2", "#FFFDF2", d * 0.4) : T(v(c), "none", 0), aurora: () => T(verlauf, "none", 0),
            tusche: () => zwei ? T("none", W, d * 6, 0.12) : T(W, W, d * 0.7), skizze: () => `<g transform="translate(${zwei ? "-1 .8" : "0 0"})">${T("none", c, d)}</g><g transform="translate(${zwei ? ".8 -.6" : "1.3 -1"})">${T("none", c, d * 0.7, 0.7)}</g>`,
            punkte: () => T(c, "none", 0, 0.16) + T("none", c, d * 1.5, 1, ` stroke-dasharray=".01 ${rund(d * 2.8)}"${zwei ? ` stroke-dashoffset="${rund(d * 1.4)}"` : ""}`),
            gravur: () => T(schraffur(c), c, d * 0.8) + (zwei ? T(schraffur(c, true), "none", 0) : ""),
            cyber: () => zwei ? (g < 24 ? "" : versetzt((x) => T(x, "none", 0, 0.65))) : T(cy(c), "none", 0),
            anime: () => zwei ? (g < 24 ? "" : T(c === W ? "var(--p-rosa)" : c, "none", 0, 0.45)) : T(c, "#000", d * 1.6, 1, ' paint-order="stroke"')
        }[stil]();
    });
    const lauf = (f) => `<linearGradient id="st${nr}v" gradientUnits="userSpaceOnUse" ${zwei ? 'x1="180" y1="10" x2="20" y2="190"' : 'x1="20" y1="10" x2="180" y2="190"'}>${f.map((x, i) => `<stop offset="${rund(i / (f.length - 1))}" stop-color="${x}"/>`).join("")}</linearGradient>`;
    const nord = ["#5EF0C8", "#4CC9F0", "#7B8CFF", "#C77DFF", "#FF8AC4"], farben = Object.keys(muster).map(k => k.replace("|", ""));
    const defs = stil === "gold" ? lauf(["#FFF1B8", "#FFD166", "#D99A2B", "#FFE08A", "#C98A1B", "#FFEFB0"]) : stil === "aurora" ? lauf(zwei ? ["#C77DFF", "#FF8AC4", "#5EF0C8", "#4CC9F0", "#7B8CFF"] : nord)
        : Object.keys(muster).map(k => { const c = k.replace("|", ""); if (stil === "anime") return `<pattern id="${muster[k]}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M1.5 3A1.5 1.5 0 1 0 4.5 3A1.5 1.5 0 1 0 1.5 3Z" fill="${c}"/></pattern>`; return `<pattern id="${muster[k]}" width="4.2" height="4.2" patternUnits="userSpaceOnUse" patternTransform="rotate(${40 + farben.filter((x, i) => farben.indexOf(x) === i).indexOf(c) * 27 + (k !== c ? 90 : 0)})"><path d="M0 1H4.2" stroke="${c}" stroke-width="1.3"/></pattern>`; }).join("");
    return { svg: out, defs: defs ? `<defs>${defs}</defs>` : "" };
}
