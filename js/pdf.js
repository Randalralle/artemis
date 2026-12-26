// Schreibt Briefe und Lebensläufe als PDF, ganz auf dem Gerät. Schrift ist Helvetica, die jedes Programm kennt.
const W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const MORE = { "€": 128, "‚": 130, "„": 132, "…": 133, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151 }, WIDE = { "…": 1000, "—": 1000, "•": 350, "‚": 222, "‘": 222, "’": 222, "„": 333, "“": 333, "”": 333, "ß": 611 };
const plain = (c) => c.normalize("NFD")[0], code = (c) => { const n = c.codePointAt(0); return MORE[c] || (n >= 32 && n < 127) || (n >= 160 && n < 256) ? MORE[c] || n : /[\u0300-\u036f]/.test(c) ? 0 : plain(c).charCodeAt(0) < 127 && plain(c) !== c ? plain(c).charCodeAt(0) : 63; };
export const width = (t, size) => [...t].reduce((s, c) => s + (WIDE[c] || W[plain(c).charCodeAt(0) - 32] || 556), 0) * size / 1000;
export function wrap(text, size, max) {
    const out = []; let line = "";
    for (let w of text.split(/\s+/).filter(Boolean)) {
        if (line && width(`${line} ${w}`, size) <= max) { line += " " + w; continue; }
        if (line) out.push(line);
        while (width(w, size) > max) { let n = w.length - 1; while (n > 1 && width(w.slice(0, n), size) > max) n--; out.push(w.slice(0, n)); w = w.slice(n); }
        line = w;
    }
    return line ? [...out, line] : out.length ? out : [""];
}
const hex = (t) => "<" + [...t.normalize("NFC")].map(code).filter(Boolean).map((n) => n.toString(16).padStart(2, "0")).join("") + ">";
// Zeilen mit „# “ am Anfang werden Überschriften. Gibt die Bytes der Datei zurück.
export function pdf(title, text) {
    const L = 70, TOP = 772, END = 64, MAX = 595 - 2 * L, pages = [[]]; let y = TOP;
    for (const raw of text.replace(/\r/g, "").split("\n")) {
        const head = /^#+\s+/.test(raw), size = head ? 13 : 11, step = head ? 20 : 15.4, lines = wrap(raw.replace(/^#+\s+/, ""), head ? size * 1.08 : size, MAX);
        // Eine Überschrift bleibt nicht allein am Seitenende
        if (head) { y -= 6; if (y - step * 3 < END) { pages.push([]); y = TOP; } }
        for (const l of lines) { if (y < END) { pages.push([]); y = TOP; } if (l) pages.at(-1).push(`BT /F${head ? 2 : 1} ${size} Tf ${L} ${y.toFixed(1)} Td ${hex(l)} Tj ET`); y -= step; }
    }
    const obj = ["<< /Type /Catalog /Pages 2 0 R >>", `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(" ")}] >>`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>", `<< /Title ${hex(title)} >>`];
    for (const p of pages) { const s = p.join("\n"); obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${obj.length + 2} 0 R >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`); }
    let out = "%PDF-1.4\n"; const at = obj.map((o, i) => { const n = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return n; }), x = out.length;
    out += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map((n) => String(n).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF\n`;
    return new TextEncoder().encode(out);
}
