// Bewegte Muster für den Hintergrund, wie im Seelenbild des Spiegels. Jeder Same ergibt ein anderes Bild.
export const PATTERNS = { wellen: "Wellen", aurora: "Polarlicht", linien: "Linien", kreise: "Kreise", sterne: "Sterne", glut: "Glut", schnee: "Schnee", regen: "Regen", leer: "Ohne Muster" };
export const PREVIEW = {
    wellen: '<path d="M0 30Q10 18 20 30T40 30T60 30V40H0Z" fill="var(--accent)" opacity=".7"/><path d="M0 34Q10 26 20 34T40 34T60 34V40H0Z" fill="var(--p-rosa)" opacity=".7"/>',
    aurora: '<ellipse cx="18" cy="16" rx="17" ry="12" fill="var(--p-tuerkis)" opacity=".45"/><ellipse cx="40" cy="24" rx="18" ry="12" fill="var(--p-flieder)" opacity=".45"/>',
    linien: '<path d="M4 34 56 12M2 14 58 26M10 38 50 4" stroke="var(--accent)" stroke-width="1.6"/>',
    kreise: '<g stroke="var(--p-flieder)" stroke-width="1.6"><circle cx="30" cy="20" r="5"/><circle cx="30" cy="20" r="11"/><circle cx="30" cy="20" r="17"/></g>',
    sterne: '<g fill="var(--p-gelb)"><circle cx="10" cy="10" r="2"/><circle cx="26" cy="26" r="1.5"/><circle cx="38" cy="9" r="2.4"/><circle cx="50" cy="28" r="1.8"/><circle cx="16" cy="33" r="1.4"/></g>',
    glut: '<g fill="#F2A65A"><circle cx="12" cy="32" r="3"/><circle cx="24" cy="20" r="2.2"/><circle cx="37" cy="30" r="2.6"/><circle cx="47" cy="12" r="1.8"/><circle cx="31" cy="7" r="1.4"/></g>',
    schnee: '<g fill="#F5F5F4"><circle cx="9" cy="8" r="2.4"/><circle cx="22" cy="22" r="1.8"/><circle cx="35" cy="10" r="2.2"/><circle cx="48" cy="25" r="2.6"/><circle cx="14" cy="34" r="2"/><circle cx="37" cy="34" r="1.6"/></g>',
    regen: '<path d="M10 6v10M22 20v12M34 5v11M46 18v12M54 6v8M14 28v8" stroke="var(--accent)" stroke-width="1.8"/>', leer: ""
};
export const TONES = ["var(--accent)", "var(--p-rosa)", "var(--p-gelb)", "var(--p-flieder)", "var(--p-tuerkis)"];
export const mixed = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
// Was zu Wetter und Laune passt. x kommt aus occasion() oder ist gleich aufgebaut, low heißt gedrückte Laune.
export function fitting(x, low) {
    let l = ["sterne", "aurora", "wellen", "kreise", "linien"];
    if (x.schnee) l = ["schnee", "schnee", "sterne", "aurora"]; else if (x.regen || x.gewitter) l = ["regen", "wellen", "kreise"];
    return low ? [...l, "regen", "leer"] : x.gut ? [...l, "glut", "aurora"] : l;
}
const NS = "http://www.w3.org/2000/svg";
// Gibt fertige Elemente zurück. Stil nur über CSSOM, style-Attribute verbietet die Seite.
export function pattern(art, seed, colors) {
    let z = (Math.floor(seed) % 2147483646) + 1;
    const r = () => { z = (z * 16807 + 11) % 2147483647; return z / 2147483647; }, tone = (i) => colors[i % colors.length], many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), time = (s) => `calc(${s.toFixed(1)}s*var(--tempo))`, pc = (x) => `${x.toFixed(1)}%`;
    const bit = (css) => { const e = document.createElement("i"); for (const k in css) if (k.startsWith("--")) e.style.setProperty(k, css[k]); else e.style[k] = css[k]; return e; };
    if (art === "sterne") return many(40, (i) => { const g = `${(1.5 + r() * 2.6).toFixed(1)}px`; return bit({ left: pc(r() * 100), top: pc(r() * 100), width: g, height: g, borderRadius: "50%", background: tone(i), opacity: 0.6, animation: `gsFunkeln ${time(3 + r() * 5)} ease-in-out ${(-r() * 8).toFixed(1)}s infinite` }); });
    if (["schnee", "regen", "glut"].includes(art)) { const rain = art === "regen"; return many(rain ? 30 : 28, (i) => { const g = rain ? 1.5 : 2 + r() * 4; return bit({ left: pc(r() * 100), top: 0, "--y": pc(r() * 95), width: `${g.toFixed(1)}px`, height: `${(rain ? 36 + r() * 40 : g).toFixed(1)}px`, borderRadius: "9px", opacity: (0.25 + r() * 0.5).toFixed(2), background: art === "schnee" ? "#F5F5F4" : art === "glut" ? ["#F2A65A", "var(--p-gelb)", "var(--p-rosa)"][i % 3] : tone(i), animation: `${art === "glut" ? "gsHoch" : "gsRunter"} ${time(rain ? 1.6 + r() * 1.6 : 9 + r() * 12)} linear ${(-r() * 20).toFixed(1)}s infinite` }); }); }
    if (art === "aurora") return many(3, (i) => bit({ left: pc(-10 + i * 45 + r() * 10), top: pc(5 + ((i * 37 + r() * 20) % 85)), width: "90vmax", height: "64vmax", margin: "-32vmax 0 0 -45vmax", opacity: 0.42, background: `radial-gradient(closest-side,${tone(i)},transparent)`, animation: `gsTreiben ${time(24 + i * 9)} ease-in-out ${(-r() * 20).toFixed(0)}s infinite alternate` }));
    if (art === "linien") return many(7, (i) => bit({ left: "-25%", top: pc(r() * 100), width: "150%", height: "2px", opacity: 0.4, background: `linear-gradient(90deg,transparent,${tone(i)},transparent)`, transform: `rotate(${(-28 + r() * 56).toFixed(0)}deg)`, animation: `gsFunkeln ${time(7 + r() * 8)} ease-in-out ${(-r() * 9).toFixed(1)}s infinite` }));
    // Kreise: jedes Mal andere Quelle (Mitte, Ecke, Rand oder zwei zugleich), Anzahl, Abstände, Strichart und Tempo
    if (art === "kreise") {
        const spots = [[50, 50], [0, 0], [100, 0], [0, 100], [100, 100], [50, 0], [50, 100], [0, 50], [100, 50], [20 + r() * 60, 20 + r() * 60]], a = Math.floor(r() * spots.length), from = [spots[a]];
        if (r() < 0.3) from.push(spots[(a + 1 + Math.floor(r() * (spots.length - 1))) % spots.length]);
        const n = from.length > 1 ? 3 : 3 + Math.floor(r() * 4), pace = 14 + r() * 16, thick = (1.5 + r() * 2).toFixed(1), style = ["solid", "solid", "dashed", "dotted"][Math.floor(r() * 4)], start = 0.2 + r() * 0.2;
        return from.flatMap((q, k) => { const big = Math.round(110 + (Math.abs(q[0] - 50) + Math.abs(q[1] - 50)) * 0.9); return many(n, (i) => bit({ left: pc(q[0]), top: pc(q[1]), width: `${big}vmax`, height: `${big}vmax`, margin: `-${big / 2}vmax 0 0 -${big / 2}vmax`, borderRadius: "50%", border: `${thick}px ${style} ${tone(i + k)}`, opacity: 0.5, transform: `scale(${(start + ((0.98 - start) * (i + r() * 0.5)) / n).toFixed(2)})`, animation: `gsWeiten ${time(pace)} linear calc(${(-((i + k * 0.5) * pace) / n).toFixed(1)}s*var(--tempo)) infinite` })); });
    }
    // Wellen: zwei überlagerte Schwingungen, dazu Anzahl, Höhe, Tempo, Richtung und Seite
    if (art === "wellen") {
        const n = 2 + Math.floor(r() * 3), high = 18 + r() * 26, side = r(), base = 1 + Math.floor(r() * 3), wild = r();
        const curve = (top) => {
            // Ganze Schwingungen je 100 Einheiten, so schließt das Band beim Ziehen nahtlos an
            const f = Math.max(1, base + Math.floor(r() * 3) - 1), m = f + 1 + Math.floor(r() * 3), a = 5 + r() * 8, b = wild * (2 + r() * 4), p = r() * 6.283, q = r() * 6.283; let d = "";
            for (let x = 0; x <= 200; x += 2) d += `${x ? "L" : "M"}${x} ${(20 - a * Math.sin(x * f * 0.0628319 + p) - b * Math.sin(x * m * 0.0628319 + q)).toFixed(2)}`;
            return d + (top ? "V0H0Z" : "V40H0Z");
        };
        return many(n, (w) => {
            const top = side > 0.85 || (side > 0.65 && w % 2 === 1), s = document.createElementNS(NS, "svg"), e = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 200 40"); s.setAttribute("preserveAspectRatio", "none"); e.setAttribute("d", curve(top)); e.style.fill = tone(w); s.append(e);
            Object.assign(s.style, { [top ? "top" : "bottom"]: 0, height: pc(high * (1 - w * 0.2) + r() * 4), opacity: (0.2 + w * 0.02).toFixed(2), animation: `gsZiehen ${time(18 + r() * 34)} linear infinite${r() < 0.4 ? " reverse" : ""}` }); return s;
        });
    }
    return [];
}
