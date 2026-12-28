// Einundzwanzig gezeichnete Uhren für das Seelenbild
import { COL } from "./palette.js";
import { ART, BEIDE, STILE, lagen, stilisiert } from "./styles.js";
const TON = COL;
export const CLOCKS = {
    klar: { name: "Klar", digital: true, sinn: "schlichte Ziffern" },
    zeilen: { name: "Zwei Zeilen", digital: true, sinn: "Stunde groß über der Minute" },
    ringzeit: { name: "Im Ring", digital: true, sinn: "Ziffern, um die ein Lichtbogen läuft" },
    worte: { name: "In Worten", digital: true, sinn: "die Zeit als Satz, ruhig und ungenau" },
    schlicht: { name: "Schlicht", sinn: "klare Zeiger, Ordnung" },
    mondpfeil: { name: "Mond und Pfeil", sinn: "Mond als Stunde, Pfeil als Minute, wie bei der Göttin Artemis" },
    planeten: { name: "Planeten", sinn: "Planeten auf ihren Bahnen, Weite" },
    bluete: { name: "Blüte", sinn: "zwölf Blütenblätter, das der Stunde leuchtet, Aufblühen" },
    boegen: { name: "Lichtbögen", sinn: "Zeit als wachsende Bögen, Fluss" },
    enso: { name: "Enso", sinn: "Pinselkreis, Stille und Unvollkommenheit" },
    runen: { name: "Runen", sinn: "zwölf Runen, Alter und Geheimnis" },
    mandala: { name: "Mandala", sinn: "verwobene Muster, Sammlung" },
    strahlen: { name: "Strahlenkranz", sinn: "sechzig Strahlen, mit jeder Minute heller, Kraft" },
    zielring: { name: "Zielring", digital: true, sinn: "Ziffern in einem Visier aus Ringen, wach und genau" },
    stoerung: { name: "Störung", digital: true, sinn: "große Ziffern, leicht aus dem Takt, Cyberpunk" },
    platine: { name: "Platine", digital: true, sinn: "ein Chip, dessen Leitungen die Stunde zeigen, dein Inneres" },
    datenregen: { name: "Datenregen", digital: true, sinn: "Zeit in einem Vorhang aus Zeichen, mit jeder Minute heller" },
    zeittafel: { name: "Zeittafel", digital: true, sinn: "Datum, Zeit und Sekunden auf drei Leuchtfeldern, Zeitreise" },
    maschinenblick: { name: "Maschinenblick", digital: true, sinn: "die Zeit, wie eine Maschine sie sieht, streng" },
    leuchtreklame: { name: "Leuchtreklame", digital: true, sinn: "Stunde über Minute auf einem Schild in der Regennacht" },
    sprechblase: { name: "Sprechblase", digital: true, sinn: "die Zeit in einer Manga-Sprechblase, mit jeder Minute eine Tempolinie mehr, fröhlich" }
};
// Zeit in Worten, auf fünf Minuten gerundet
export function words(h, m) {
    const n = ["zwölf", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf"], k = Math.round(m / 5) % 12, st = m >= 58 ? h + 1 : h;
    if (k === 0) return [st % 12 === 1 ? "ein" : n[st % 12], "Uhr"];
    return [["", "fünf nach", "zehn nach", "Viertel nach", "zwanzig nach", "fünf vor halb", "halb", "fünf nach halb", "zwanzig vor", "Viertel vor", "zehn vor", "fünf vor"][k], n[(k > 4 ? h + 1 : h) % 12]];
}
// bewegt: mit Stil in zwei bewegten Lagen, sonst ein stehendes Bild
export function clockSvg(art, zeit, sek, stil, bewegt, weite = 1) {
    const v = (k) => TON[k], f = (x) => String(Math.round(x * 100) / 100), rad = (g) => (g - 90) * Math.PI / 180;
    const P = (g, r) => `${f(100 + Math.cos(rad(g)) * r)} ${f(100 + Math.sin(rad(g)) * r)}`, reihe = (n, g) => Array.from({ length: n }, (_, i) => g(i)).join("");
    const [H, M, S] = zeit, anteil = { h: ((H % 12) + M / 60) / 12, m: (M + S / 60) / 60, s: S / 60 };
    const L = (d, k, w, o = 1) => `<path d="${d}" fill="none" stroke="${v(k)}" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
    const F = (d, k, o = 1) => `<path d="${d}" fill="${v(k)}" stroke="none"${o < 1 ? ` opacity="${o}"` : ""}/>`;
    const K = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
    const dreh = (w, s) => w === "s" && !sek ? "" : `<g data-d="${w}" transform="rotate(${f(anteil[w] * 360)} 100 100)">${s}</g>`;
    const bogen = (w, r, k, b) => L(K(100, 100, r), k, b, 0.16) + (w === "s" && !sek ? "" : `<path data-b="${w}" pathLength="1" d="M100 ${100 - r}A${r} ${r} 0 1 1 99.99 ${100 - r}" fill="none" stroke="${v(k)}" stroke-width="${b}" stroke-dasharray="${f(anteil[w])} 2"/>`);
    // Leuchtet, sobald die Stunde (=) oder Minute (bis dahin) dran ist
    const licht = (w, i, s) => `<g data-n="${w}:${i}" opacity="${(w === "h" ? H % 12 === i : i <= M) ? 1 : 0.22}">${s}</g>`;
    const T = (t, x, y, g, k, text, w = 300) => `<text data-t="${t}" x="${x}" y="${y}" text-anchor="middle" font-size="${Math.round(g * weite)}" font-weight="${w}" stroke="none" fill="${v(k)}">${text}</text>`;
    const zz = (n) => String(n).padStart(2, "0"), sek1 = (k) => dreh("s", L("M100 116V20", k, 1.4) + F(K(100, 20, 2.6), k));
    const kern = (k) => F(K(100, 100, 4), k);
    const Z = {
        klar: () => T("zeit", 100, 126, 72, "blau", `${zz(H)}:${zz(M)}`),
        zeilen: () => T("hh", 100, 92, 104, "blau", zz(H)) + T("mm", 100, 184, 104, "weiss", zz(M)),
        ringzeit: () => bogen("m", 92, "blau", 4) + (sek ? dreh("s", F(K(100, 8, 5), "gelb")) : "") + T("zeit", 100, 118, 52, "weiss", `${zz(H)}:${zz(M)}`),
        worte: () => { const w = words(H, M); return T("es", 100, 52, 24, "flieder", "Es ist") + T("w1", 100, 104, 34, "weiss", w[0]) + T("w2", 100, 150, 40, "blau", w[1]); },
        schlicht: () => L(K(100, 100, 94), "weiss", 1.4, 0.4) + reihe(12, i => L(`M${P(i * 30, i % 3 ? 86 : 80)}L${P(i * 30, 90)}`, i % 3 ? "weiss" : "blau", i % 3 ? 1.8 : 3, i % 3 ? 0.6 : 1)) + dreh("h", L("M100 106V54", "weiss", 5.5)) + dreh("m", L("M100 108V28", "blau", 3.4)) + sek1("rosa") + kern("weiss"),
        mondpfeil: () => L(K(100, 100, 62), "flieder", 1, 0.3) + reihe(12, i => { const r = i % 3 ? 2 : 3.6; return i % 3 ? F(K(...P(i * 30, 90).split(" ").map(Number), r), "weiss", 0.7) : (([x, y]) => F(`M${x} ${y - 8}Q${x + 1} ${y - 1} ${x + 8} ${y}Q${x + 1} ${y + 1} ${x} ${y + 8}Q${x - 1} ${y + 1} ${x - 8} ${y}Q${x - 1} ${y - 1} ${x} ${y - 8}Z`, "gelb"))(P(i * 30, 90).split(" ").map(Number)); })
            // Der Mond steht in seiner Bahn; die Sichel öffnet sich nach außen
            + dreh("h", F("M84 38A16 16 0 1 0 116 38A17 13 0 0 1 84 38Z", "gelb") + L("M100 92V60", "gelb", 1.4, 0.5))
            + dreh("m", L("M100 128V20M100 128l-6 8M100 128l6 8M100 120l-6 8M100 120l6 8", "weiss", 2.4) + F("M100 10L106 25L100 21L94 25Z", "weiss")) + dreh("s", F(K(100, 10, 2.4), "rosa")) + F(K(100, 100, 3.4), "flieder"),
        planeten: () => reihe(sek ? 3 : 2, i => L(K(100, 100, [46, 70, 91][i]), "weiss", 1, 0.25)) + reihe(12, i => F(K(...P(i * 30, 80.5).split(" ").map(Number), i % 3 ? 1.2 : 2.4), "weiss", 0.6)) + reihe(12, i => L(`M${P(i * 30, 17)}L${P(i * 30, i % 2 ? 21 : 25)}`, "gelb", 1.8, 0.8)) + F(K(100, 100, 12), "gelb", 0.85)
            + dreh("h", F(K(100, 54, 10), "rosa", 0.9) + `<g transform="rotate(-20 100 54)">${L("M83 54a17 4.5 0 1 0 34 0a17 4.5 0 1 0 -34 0", "weiss", 1.6)}</g>`) + dreh("m", F(K(100, 30, 7), "blau")) + dreh("s", F(K(100, 9, 3), "tuerkis")),
        bluete: () => reihe(12, i => licht("h", i, `<g transform="rotate(${i * 30} 100 100)">${F("M100 74C86 56 88 28 100 12C112 28 114 56 100 74Z", "rosa", 0.35) + L("M100 74C86 56 88 28 100 12C112 28 114 56 100 74Z", "rosa", 1.8)}</g>`)) + dreh("m", L("M100 86V24", "tuerkis", 3.2) + F("M100 14C106 21 106 28 100 34C94 28 94 21 100 14Z", "tuerkis")) + dreh("s", F(K(100, 5, 2.6), "gelb")) + F(K(100, 100, 13), "gelb", 0.25) + L(K(100, 100, 13), "gelb", 2) + reihe(6, i => F(K(...P(i * 60, 6.5).split(" ").map(Number), 1.5), "gelb")),
        boegen: () => bogen("h", 58, "rosa", 9) + bogen("m", 75, "blau", 9) + (sek ? bogen("s", 91, "gelb", 5) : "") + T("zeit", 100, 111, 32, "weiss", `${zz(H)}:${zz(M)}`),
        enso: () => reihe(7, i => L(`M${P(14 + i * 1.5, 80 + i * 2)}A${80 + i * 2} ${80 + i * 2} 0 1 1 ${P(338 + (i * 7) % 11, 80 + i * 2)}`, "weiss", i % 3 ? 2 : 3, 0.45 + (i % 3) * 0.2)) + dreh("h", L("M100 100V62", "weiss", 6)) + dreh("m", L("M100 100V36", "weiss", 3)) + dreh("s", F(K(100, 26, 3.4), "rosa")) + F(K(100, 100, 5), "rosa"),
        runen: () => { const r = ["M0-8V8M0-7L6-2M0-1L6 4", "M-4 8V-8L5-2V8", "M-3-8V8M-3-4L4 0L-3 4", "M-4 8V-8L4-4M-4-3L4 1", "M-4-8V8M-4-8L4-4L-4 0L4 8", "M4-7L-4 0L4 7", "M-5-8L5 8M5-8L-5 8", "M0-8V8M-5-3L5 3", "M0-8V8", "M0-8V8M-5-8L0-2L5-8", "M0-8V8M0-8L-5-3M0-8L5-3", "M-5-8V8M5-8V8M-5-8L5 0M5-8L-5 0"]; return L(K(100, 100, 95), "gelb", 1.6, 0.7) + L(K(100, 100, 68), "gelb", 1.2, 0.5) + reihe(12, i => licht("h", i, `<g transform="translate(${P(i * 30, 81.5)})">${L(r[i], "tuerkis", 2.2)}</g>`)) + dreh("h", L("M100 108V60M95 68L100 60L105 68", "gelb", 4)) + dreh("m", L("M100 112V34M96 42L100 34L104 42", "weiss", 2.6)) + dreh("s", F(K(100, 5, 3), "rosa")) + F(K(100, 100, 4.5), "gelb"); },
        mandala: () => L(K(100, 100, 95), "flieder", 1.2, 0.6) + reihe(12, i => `<g transform="rotate(${i * 30} 100 100)">${L("M100 5C114 14 118 28 100 40C82 28 86 14 100 5Z", "flieder", 1.4, 0.75) + F(K(100, 22, 2), "gelb", 0.8)}</g>`) + reihe(8, i => `<g transform="rotate(${i * 45} 100 100)">${L("M100 44C112 54 112 70 100 80C88 70 88 54 100 44Z", "rosa", 1.4, 0.6)}</g>`) + L(K(100, 100, 58), "blau", 1, 0.5) + L(K(100, 100, 18), "tuerkis", 1.4, 0.7) + dreh("h", L("M100 100V56", "weiss", 5.5)) + dreh("m", L("M100 100V26", "weiss", 3)) + dreh("s", F(K(100, 5, 3.2), "gelb")) + kern("weiss"),
        strahlen: () => reihe(60, i => licht("m", i, L(`M${P(i * 6, 74)}L${P(i * 6, i % 5 ? 86 : 94)}`, i % 5 ? "gelb" : "rosa", i % 5 ? 2 : 3))) + reihe(12, i => licht("h", i, F(K(...P(i * 30, 60).split(" ").map(Number), 4.4), "blau"))) + dreh("s", F(K(100, 1.8, 1.8), "weiss")) + T("zeit", 100, 110, 30, "weiss", `${zz(H)}:${zz(M)}`),
        // Cyberpunk. Ringe rücken mit Sekunde und Minute weiter, statt sich dauernd zu drehen: das schont den Akku
        zielring: () => { const seg = (r, k, w, ...t) => { const u = 2 * Math.PI * r; return `<path d="${K(100, 100, r)}" fill="none" stroke="${v(k)}" stroke-width="${w}" stroke-linecap="butt" stroke-dasharray="${t.map(x => f(u * x)).join(" ")}"/>`; }; const a = seg(95, "blau", 2.6, 0.07, 0.013, 0.007, 0.01); return (dreh("s", a) || a) + seg(84, "flieder", 6, 0.004, 0.0126667) + dreh("m", seg(73, "rosa", 2.6, 0.28, 0.14, 0.1, 0.04, 0.3, 0.14)) + bogen("m", 63, "gelb", 4) + T("zeit", 100, 114, 42, "weiss", `${zz(H)}:${zz(M)}`); },
        stoerung: () => { const t = `${zz(H)}:${zz(M)}`, w = sek ? "s" : "m", d = "M8 142H86L98 154H192"; return T("zeit", 97, 118, 78, "blau", t) + T("zeit", 103, 118, 78, "rosa", t) + T("zeit", 100, 118, 78, "weiss", t) + '<path d="M-2 90H202V93H-2ZM-2 104H202V106H-2Z" fill="#000" stroke="none"/>' + L(d, "flieder", 2.4, 0.45) + `<path data-b="${w}" pathLength="1" d="${d}" fill="none" stroke="${v("gelb")}" stroke-width="4" stroke-dasharray="${f(anteil[w])} 2"/>`; },
        platine: () => { const c = "M100 62H148L160 74V126L148 138H52L40 126V74L52 62H100", b = (i) => { const o = i < 6, k = o ? i : 11 - i, x = 57 + k * 17.2, a = x + (k < 3 ? -1 : 1) * [16, 10, 4, 4, 10, 16][k], y = (n) => o ? 62 - n : 138 + n; return licht("h", i, L(`M${f(x)} ${y(0)}V${y(18)}L${f(a)} ${y(32)}V${y(48)}`, k % 2 ? "rosa" : "flieder", 2.6) + F(K(a, y(52), 4), "gelb")); }; return reihe(12, b) + F(c + "Z", "blau", 0.1) + L(c, "blau", 2.8, sek ? 0.5 : 1) + (sek ? `<path data-b="s" pathLength="1" d="${c}" fill="none" stroke="${v("blau")}" stroke-width="3.6" stroke-dasharray="${f(anteil.s)} 2"/>` : "") + L("M40 86H16M40 100H8M40 114H16M160 86H184M160 100H192M160 114H184", "blau", 2) + T("zeit", 100, 115, 42, "weiss", `${zz(H)}:${zz(M)}`); },
        // Sechzig Ziffern, mit jeder Minute leuchtet eine mehr; jede Sekunde blitzt eine andere Spalte auf
        datenregen: () => reihe(12, i => `<g${sek ? ` data-s="${(i * 5) % 12}" opacity="${S % 12 === (i * 5) % 12 ? 1 : 0.6}"` : ""}>${reihe(5, j => licht("m", i * 5 + j, `<text x="${12 + i * 16}" y="${[18, 38, 58, 160, 180][j]}" text-anchor="middle" font-size="16" font-weight="400" stroke="none" fill="${v(["tuerkis", "blau", "rosa", "blau", "flieder"][(i + j * 2) % 5])}">${"0123456789ABCDEF"[(i * 7 + j * 5) % 16]}</text>`))}</g>`) + L("M10 84V72H22M178 72H190V84M190 128V140H178M22 140H10V128", "gelb", 3) + T("zeit", 100, 126, 60, "weiss", `${zz(H)}:${zz(M)}`),
        // Filmwelten: Zeittafel mit drei Zeilen, Maschinenblick, Leuchtreklame
        zeittafel: () => { const d = (d => [d.getFullYear(), zz(d.getMonth() + 1), zz(d.getDate())])(new Date()), mon = ["JAN", "FEB", "MÄR", "APR", "MAI", "JUN", "JUL", "AUG", "SEP", "OKT", "NOV", "DEZ"][Number(d[1]) - 1] || "", rahmen = (y) => F(`M4 ${y}H196V${y + 56}H4Z`, "flieder", 0.1) + L(`M4 ${y}H196V${y + 56}H4Z`, "flieder", 1.8, 0.7), x = (t, a, y, g, k) => `<text x="${a}" y="${y}" text-anchor="middle" font-size="${g}" font-weight="500" stroke="none" fill="${v(k)}">${t}</text>`, w = sek ? "s" : "m"; return rahmen(8) + rahmen(72) + rahmen(136) + x(`${d[2] || ""} ${mon} ${d[0] || ""}`, 100, 46, 27, "rosa") + T("zeit", 100, 116, 46, "tuerkis", `${zz(H)}:${zz(M)}`) + L("M18 164H182", "gelb", 14, 0.16) + `<path data-b="${w}" pathLength="1" d="M18 164H182" fill="none" stroke="${v("gelb")}" stroke-width="14" stroke-linecap="butt" stroke-dasharray="${f(anteil[w])} 2"/>` + reihe(11, i => `<path d="M${f(18 + (i + 1) * 13.667)} 155V173" stroke="#000" stroke-width="3" fill="none"/>`); },
        maschinenblick: () => L("M6 44V8H42M158 8H194V44M194 156V192H158M42 192H6V156", "rosa", 3.4) + T("zeit", 100, 118, 58, "weiss", `${zz(H)}:${zz(M)}`) + reihe(12, i => licht("h", i, L(`M${18 + (i % 2) * 5} ${24 + i * 4}H${34 + (i * 7) % 23}`, "rosa", 2.2))) + L("M20 136H180", "flieder", 2, 0.5) + L("M174 40A18 18 0 1 1 173.99 39.9", "flieder", 1.8, 0.4) + `<path data-b="${sek ? "s" : "m"}" pathLength="1" d="M156 22A18 18 0 0 1 156 58A18 18 0 0 1 156 22" fill="none" stroke="${v("gelb")}" stroke-width="4" stroke-dasharray="${f(anteil[sek ? "s" : "m"])} 2"/>` + reihe(20, i => licht("m", i * 3, L(`M${f(22 + i * 8.2)} ${f(176 - 6 - (i * 7) % 5 * 4)}V176`, "rosa", 4.4))),
        leuchtreklame: () => { const w = sek ? "s" : "m", r = "M100 6H146L154 14V186L146 194H54L46 186V14L54 6H100"; return F(r + "Z", "blau", 0.07) + L(r, "rosa", 3, 0.3) + `<path data-b="${w}" pathLength="1" d="${r}" fill="none" stroke="${v("rosa")}" stroke-width="4" stroke-dasharray="${f(anteil[w])} 2"/>` + T("hh", 100, 88, 70, "gelb", zz(H)) + T("mm", 100, 158, 70, "blau", zz(M)) + L("M62 97H138", "flieder", 2.6) + reihe(6, i => licht("h", i, L(`M36 ${f(180 - i * 29)}V${f(160 - i * 29)}`, "tuerkis", 4)) + licht("h", 6 + i, L(`M164 ${f(15 + i * 29)}V${f(35 + i * 29)}`, "tuerkis", 4))) + L("M62 174H138M74 182H126", "flieder", 2.2); },
        sprechblase: () => { const z = "M" + reihe(32, i => `${i ? "L" : ""}${P(i * 11.25 + 4, i % 2 ? 58 : 74 + (i * 5) % 9)}`) + "Z"; return reihe(60, i => licht("m", i, L(`M${P(i * 6, 86 + (i * 7) % 5)}L${P(i * 6, 97)}`, i % 5 ? "blau" : "rosa", i % 5 ? 1.8 : 3.4))) + F(z, "rosa", 0.16) + L(z, "gelb", 3) + T("zeit", 100, 115, 42, "weiss", `${zz(H)}:${zz(M)}`); }
    };
    if (!Object.hasOwn(CLOCKS, art)) return "";
    const roh = Z[art](), svg = (...lagen) => `<svg class="ziffer" viewBox="-2 -2 204 204" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${lagen.map(n => { const g = stilisiert(stil, roh, n); return g.defs + g.svg; }).join("")}</svg>`;
    if (!Object.hasOwn(STILE, stil) || stil === "klassisch") return svg(1);
    const auf = ART[stil].auf[0];
    return bewegt ? `<div class="uhrwerk">${lagen(stil, svg(1), svg(2), auf === "zeichnen" ? "kritzeln" : auf)}</div>` : BEIDE.includes(stil) ? svg(2, 1) : svg(1);
}
// Rückt Zeiger, Bögen und Lichter weiter und fasst nur an, was sich wirklich ändert
export function tick(box, d = new Date()) {
    const H = d.getHours(), M = d.getMinutes(), S = d.getSeconds(), part = { h: ((H % 12) + M / 60) / 12, m: (M + S / 60) / 60, s: S / 60 }, zz = (n) => String(n).padStart(2, "0"), w = words(H, M);
    const text = { hh: zz(H), mm: zz(M), zeit: `${zz(H)}:${zz(M)}`, es: "Es ist", w1: w[0], w2: w[1] }, set = (e, k, v) => { if (e.getAttribute(k) !== v) e.setAttribute(k, v); };
    for (const e of box.querySelectorAll("[data-d]")) set(e, "transform", `rotate(${(part[e.dataset.d] * 360).toFixed(1)} 100 100)`);
    for (const e of box.querySelectorAll("[data-b]")) set(e, "stroke-dasharray", `${part[e.dataset.b].toFixed(4)} 2`);
    for (const e of box.querySelectorAll("[data-n]")) { const [k, i] = e.dataset.n.split(":"); set(e, "opacity", (k === "h" ? H % 12 === Number(i) : Number(i) <= M) ? "1" : "0.22"); }
    for (const e of box.querySelectorAll("[data-s]")) set(e, "opacity", S % 12 === Number(e.dataset.s) ? "1" : "0.6");
    for (const e of box.querySelectorAll("[data-t]")) { const t = text[e.dataset.t]; if (e.textContent !== t) e.textContent = t; }
}
