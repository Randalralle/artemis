// Was ist wirklich noch da? Vier leichte Wege: Foto vom Schrank, Foto der leeren Packungen, ein Satz im Gespräch und der kurze Check.
// Nichts verschwindet ungefragt: Was auf einem Foto fehlt, wird nur zur Frage. h ist die Helfer-Seite.
import { clean } from "./data.js";
import { buy, edit, group, key, split, store, tell, today } from "./areas.js";
import { empty, fits, habits, note } from "./einkauf.js";
import { still, stock } from "./haushalt.js";
import { left } from "./kochen.js";
const fail = (m) => Object.assign(new Error(m), { friendly: true }), T = { type: "STRING" }, O = (properties) => ({ type: "OBJECT", properties, required: Object.keys(properties) }), L = (items) => ({ type: "ARRAY", items }), arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []), days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
export const ORTE = { kuehlschrank: "im Kühlschrank", gefrierfach: "im Gefrierfach", vorratsschrank: "im Vorratsschrank", sonst: "auf dem Bild" };
// Was an einem Ort sicher zu erwarten ist, solange nichts anderes gesehen wurde
const HEIM = { "Kühlregal": "kuehlschrank", "Fleisch und Fisch": "kuehlschrank", "Tiefkühl": "gefrierfach" };
export const heim = (v) => v.ort || HEIM[group(v.text)] || "";
const find = (l, t) => l.find((x) => key(x.text) === key(t)) || l.find((x) => fits(x.text, t));

// ---- Einzelne Antworten
export function da(d, i, now = today()) { const x = stock(d, now).find((y) => y.id === i); if (!x) return; if (x.art === "frage") still(d, i, now); edit(d, "vorrat", i, { ok: now }); }
export function knapp(d, i, now = today()) { const x = stock(d, now).find((y) => y.id === i); if (!x) return; da(d, i, now); buy(d, [{ text: x.n, menge: x.kauf }]); }
// Leer, mit oder ohne neuen Eintrag auf dem Zettel
export function leer(d, i, kaufen = true) { const v = d.vorrat.find((x) => x.id === i); if (!v) return; if (kaufen) return void empty(d, i); const auf = new Set(d.einkauf.map((x) => x.id)); empty(d, i); for (const e of d.einkauf.filter((x) => !auf.has(x.id) && key(x.text) === key(v.text))) d.einkauf.splice(d.einkauf.indexOf(e), 1); }

// ---- Foto vom Schrank mit dem Vorrat vergleichen
export function vergleich(d, a) {
    const ort = Object.hasOwn(ORTE, a.ort) ? a.ort : "sonst", sachen = arr(a.sachen).map((x) => ({ text: clean(x.name, 80), menge: clean(x.menge, 40), knapp: x.fast_leer === true })).filter((x) => x.text), seen = new Map(), neu = [];
    for (const s of sachen) { const v = find(d.vorrat, s.text); if (v) { const o = seen.get(v.id); if (!o) seen.set(v.id, { id: v.id, n: v.text, knapp: s.knapp, an: true }); else o.knapp = o.knapp && s.knapp; } else if (!neu.some((x) => key(x.text) === key(s.text))) neu.push({ ...s, an: true }); }
    const fehlt = ort === "sonst" ? [] : d.vorrat.filter((v) => !seen.has(v.id) && heim(v) === ort).map((v) => ({ id: v.id, n: v.text, menge: v.menge, wahl: "" })); return { art: "schrank", ort, da: [...seen.values()], neu, fehlt, hinweis: clean(a.hinweis, 300) };
}
export function uebernehmen(d, r, now = today()) {
    const z = { da: 0, neu: 0, leer: 0 }, ort = r.ort === "sonst" ? "" : r.ort;
    for (const x of r.da) if (x.an) { if (x.knapp) knapp(d, x.id, now); else da(d, x.id, now); if (ort) edit(d, "vorrat", x.id, { ort }); z.da++; }
    for (const x of r.neu) if (x.an) { store(d, [{ text: x.text, menge: x.menge }]); const v = d.vorrat.find((y) => key(y.text) === key(x.text)); if (v) edit(d, "vorrat", v.id, { ok: now, ...(ort ? { ort } : {}) }); if (x.knapp) buy(d, [{ text: x.text }]); z.neu++; }
    for (const x of r.fehlt) { if (x.wahl === "da") { da(d, x.id, now); edit(d, "vorrat", x.id, { ort: "sonst" }); z.da++; } if (x.wahl === "leer") { leer(d, x.id); z.leer++; } } return z;
}

// ---- Foto der leeren Packungen
export function muell(d, a) {
    const l = []; for (const p of arr(a.packungen)) { const n = clean(p.name, 80), zahl = Math.max(1, Math.min(50, Math.round(Number(p.anzahl)) || 1)); if (!n) continue; const v = find(d.vorrat, n), old = l.find((x) => (v ? x.id === v.id : key(x.n) === key(n))); if (old) old.zahl += zahl; else l.push({ id: v ? v.id : "", n: v ? v.text : n, menge: v ? v.menge : "", zahl, an: true }); }
    // Drei von sechs Joghurts sind leer: dann bleiben drei
    for (const x of l) { const r = x.id && /^\s*\d+\s*(?:x|st\w*\.?|stück|becher|dosen?|flaschen?|gläser|glas|pack\w*|tüten?)?\s*$/i.test(x.menge) ? left(x.menge, String(x.zahl)) : null; x.rest = r || ""; } return { art: "muell", l, zettel: true };
}
export function entsorgt(d, r) {
    let n = 0; for (const x of r.l) { if (!x.an) continue; n++; if (x.id && x.rest) edit(d, "vorrat", x.id, { menge: x.rest, ok: today() }); else if (x.id) leer(d, x.id, r.zettel); else { note(d, x.n, { leer: today() }); if (r.zettel) buy(d, [{ text: x.n }]); } } return n;
}

// ---- Der kurze Check: nur was unsicher ist, das Unsicherste zuerst
export function unsicher(d, now = today()) {
    return stock(d, now).filter((x) => { if (!x.id || x.zettel) return false; const v = d.vorrat.find((y) => y.id === x.id); if (v.ok && days(v.ok, now) < 5) return false; return x.art !== "da" || (x.tage !== null && x.tage < 0) || (!x.sicher && days(v.ok > v.am ? v.ok : v.am, now) >= 21); }).sort((a, b) => a.rest / a.reicht - b.rest / b.reicht).slice(0, 8);
}
export const faellig = (d, cfg, now = today()) => cfg.check > 0 && (!cfg.geprueft || days(cfg.geprueft, now) >= cfg.check) && unsicher(d, now).length > 0;

// ---- Aus dem Gespräch: „leer: Milch“ und „da: Butter“, alles andere wie bisher
export function sage(d, text) {
    const m = /^\s*(leer|fast leer|da)\s*:\s*(.+)$/is.exec(text); if (!m) return tell(d, text); const w = m[1].toLowerCase(), l = split(m[2]).map((x) => clean(x.text.replace(/^(?:die|der|das|den|kein(?:e|en)?|unsere?)\s+/i, ""), 80)).filter(Boolean), out = []; if (!l.length) throw fail("Was ist leer?");
    for (const t of l) {
        const v = find(d.vorrat, t); if (w === "da") { if (v) da(d, v.id); else store(d, [{ text: t }]); out.push(v ? v.text : t); continue; }
        if (v) { if (w === "leer") leer(d, v.id); else knapp(d, v.id); out.push(v.text); continue; }
        const h = habits(d).find((x) => key(x.n) === key(t)) || habits(d).find((x) => fits(x.n, t)), n = h ? h.n : t; if (w === "leer") note(d, n, { leer: today() }); buy(d, [{ text: n, menge: h ? h.menge : "" }]); out.push(n);
    }
    return w === "da" ? `Noch im Haus: ${out.join(", ")}` : `${w === "leer" ? "Leer" : "Fast leer"}, steht auf dem Einkaufszettel: ${out.join(", ")}`;
}

export class Abgleich {
    constructor(h) { this.h = h; }
    get d() { return this.h.d; }
    get cfg() { return this.h.cfg().alltag; }
    lines() { return this.cfg.wissen && faellig(this.d, this.cfg) ? [`Im Haushalt unsicher, ob noch da: ${unsicher(this.d).map((x) => x.n).join(", ")}. Passt es gerade, frag beiläufig nach einem davon.`] : []; }
    namen() { return this.d.vorrat.slice(0, 120).map((v) => v.text).join(", ") || "noch nichts"; }
    async schrank(p) {
        const w = this.h.work, a = await this.h.think("alltag", `Die Bilder zeigen, was bei uns zu Hause da ist, meist einen offenen Kühlschrank, ein Gefrierfach oder einen Vorratsschrank.\nBEKANNTER VORRAT: ${this.namen()}\nort: was zu sehen ist. sachen: alle Lebensmittel und Haushaltssachen, die du wirklich erkennst. name: Gehört es zu etwas aus dem bekannten Vorrat, schreib es genau so wie dort, sonst kurz und allgemein (zum Beispiel „Joghurt“). Nur weil etwas in der Liste steht, ist es noch nicht zu sehen. menge: geschätzt oder leer. fast_leer: true nur, wenn man deutlich sieht, dass kaum noch etwas drin ist. Nichts Verdecktes raten. hinweis: ein kurzer Satz, falls etwas verdorben aussieht oder ein Teil nicht zu erkennen ist, sonst leer.`, { ort: { type: "STRING", enum: Object.keys(ORTE) }, sachen: L(O({ name: T, menge: T, fast_leer: { type: "BOOLEAN" } })), hinweis: T }, p), r = vergleich(this.d, a);
        if (!r.da.length && !r.neu.length) throw fail("Darauf erkenne ich nichts. Versuch es heller oder näher."); w.blick = r; this.h.box.scrollTop = 0;
    }
    async packungen(p) {
        const a = await this.h.think("alltag", `Die Bilder zeigen leere Packungen, Flaschen oder Dosen, die wir gerade wegwerfen.\nBEKANNTER VORRAT: ${this.namen()}\npackungen: jede leere Verpackung, die du erkennst. name: was darin war. Gehört es zu etwas aus dem bekannten Vorrat, schreib es genau so wie dort, sonst kurz und allgemein. anzahl: wie viele davon. Ungeöffnetes, Volles und Unklares lässt du weg.`, { packungen: L(O({ name: T, anzahl: { type: "INTEGER" } })) }, p), r = muell(this.d, a); if (!r.l.length) throw fail("Ich erkenne keine leeren Packungen. Leg sie mit der Schrift nach vorn und versuch es noch einmal."); this.h.work.blick = r; this.h.box.scrollTop = 0;
    }
    weg() { this.h.work.blick = null; this.h.draw(true); }
    // Zwei Antworten nebeneinander, noch einmal tippen nimmt sie zurück
    frage(x) { const h = this.h, r = h.el("div", "haken frage"), s = h.el("span"); s.append(h.el("b", "", x.n), ...(x.menge ? [h.el("small", "", x.menge)] : [])); r.append(s, ...[["da", "Noch da"], ["leer", "Leer"]].map(([k, t]) => { const b = h.btn(t, () => { x.wahl = x.wahl === k ? "" : k; h.draw(true); }, "klein"); b.setAttribute("aria-pressed", x.wahl === k); return b; })); return r; }
    ergebnis(r) {
        const h = this.h, flip = (x) => () => { x.an = !x.an; h.draw(true); }, back = h.btn("Verwerfen", () => this.weg());
        if (r.art === "muell") return [h.el("h3", "", "Das ist leer"), h.hint("Stimmt etwas nicht, nimm den Haken weg."), ...r.l.map((x) => h.check(x.n, x.an, flip(x), x.rest ? `${x.menge}, danach noch ${x.rest}` : x.id ? "kommt aus dem Vorrat" : "stand nicht im Vorrat")), h.check("Leeres auf den Einkaufszettel", r.zettel, () => { r.zettel = !r.zettel; h.draw(true); }), h.row(h.btn("Übernehmen", () => h.put(() => { const n = entsorgt(this.d, r); h.work.blick = null; h.toast(n ? "Der Vorrat ist angepasst." : "Nichts geändert."); }), "main"), back)];
        return [h.el("h3", "", `Das sehe ich ${ORTE[r.ort]}`), r.hinweis ? h.hint(r.hinweis) : null, ...r.da.map((x) => h.check(x.n, x.an, flip(x), x.knapp ? "fast leer, kommt auf den Zettel" : "noch da")),
            r.neu.length ? h.el("h3", "", "Neu im Vorrat") : null, ...r.neu.map((x) => h.check(x.text, x.an, flip(x), [x.menge, x.knapp ? "fast leer, kommt auch auf den Zettel" : ""].filter(Boolean).join(", "))),
            r.fehlt.length ? h.el("h3", "", "Nicht gesehen") : null, r.fehlt.length ? h.hint("Vielleicht nur verdeckt. Was du offen lässt, bleibt, wie es ist.") : null, ...r.fehlt.map((x) => this.frage(x)),
            h.row(h.btn("Übernehmen", () => h.put(() => { const z = uebernehmen(this.d, r); h.work.blick = null; h.toast(`${z.da} noch da, ${z.neu} neu, ${z.leer} leer.`); }), "main"), back)];
    }
    // Eine Frage nach der anderen, mit großen Knöpfen
    start() { this.h.work.check = { l: unsicher(this.d).map((x) => x.id), i: 0 }; this.h.draw(true); this.h.box.scrollTop = 0; }
    async fertig(t) { this.h.work.check = null; await this.h.keep("alltag", { geprueft: today() }); this.h.toast(t); this.h.draw(true); }
    runde(c) {
        const h = this.h, all = stock(this.d); while (c.i < c.l.length && !all.some((x) => x.id === c.l[c.i])) c.i++; const x = all.find((y) => y.id === c.l[c.i]), v = x && this.d.vorrat.find((y) => y.id === x.id); if (!x) return [h.el("h3", "", "Fertig"), h.row(h.btn("Zum Überblick", () => this.fertig("Danke, jetzt weiß ich Bescheid."), "main"))];
        const next = (job) => async () => { c.i++; const last = c.i >= c.l.length; if (job) await h.put(() => job(this.d, x.id)); if (last) await this.fertig("Danke, jetzt weiß ich Bescheid."); else h.draw(true); }, k = h.el("div", "jetzt check"); k.append(h.el("small", "", `Frage ${c.i + 1} von ${c.l.length}`), h.el("h3", "", x.n), h.el("p", "", [x.menge, x.tage !== null && x.tage < 0 ? "Haltbarkeit abgelaufen" : "", `zuletzt ${v.ok > v.am ? "gesehen" : "eingetragen"} ${((n) => (n < 1 ? "heute" : n === 1 ? "gestern" : `vor ${n} Tagen`))(days(v.ok > v.am ? v.ok : v.am, today()))}`].filter(Boolean).join(", ")), h.row(h.btn("Noch da", next(da), "main"), h.btn("Fast leer", next(knapp)), h.btn("Leer", next(leer)))); return [k, h.row(h.btn("Weiß ich nicht", next(null)), h.btn("Später", () => { h.work.check = null; h.draw(true); }))];
    }
    // Steht der Überblick gerade für etwas anderes bereit?
    dran() { const w = this.h.work; return w.blick ? this.ergebnis(w.blick) : w.check ? this.runde(w.check) : null; }
    karte() { const h = this.h; if (!faellig(this.d, this.cfg)) return null; const n = unsicher(this.d).length, c = h.el("div", "jetzt"); c.append(h.el("small", "", "Kurzer Check"), h.el("h3", "", n === 1 ? "Bei einer Sache bin ich unsicher" : `Bei ${n} Sachen bin ich unsicher`), h.el("p", "", "Ein Tipp je Frage genügt."), h.row(h.btn("Kurz nachsehen", () => this.start(), "main"), h.btn("Diesmal nicht", () => this.fertig("Gut, dann beim nächsten Mal.")))); return c; }
    werkzeug() {
        const h = this.h, n = unsicher(this.d).length, c = this.cfg; return h.fold(["Was ist noch da?", "nochda"], true, h.hint("Mach ein Foto vom offenen Kühlschrank oder Vorratsschrank. Ich vergleiche es mit eurem Vorrat und frage nach, was ich nicht sehe."), h.row(...h.look("schrank", ["Kühlschrank fotografieren", "Kamera"], "schaut nach …", (p) => this.schrank(p), 1600)),
            h.hint("Etwas ist alle? Fotografiere die leeren Packungen, bevor sie in den Müll gehen."), h.row(...h.look("muell", ["Leere Packungen", "Kamera"], "schaut nach …", (p) => this.packungen(p), 1600)), h.hint("Oder sag im Gespräch einfach: „Die Milch ist leer.“"),
            n ? h.row(h.btn(n === 1 ? "Eine offene Frage" : `${n} offene Fragen`, () => this.start())) : null, h.field("wCheck", { label: "Von selbst nachfragen", options: [[7, "Jede Woche"], [14, "Alle zwei Wochen"], [0, "Nie"]], value: c.check, change: async (v) => { await h.keep("alltag", { check: Number(v) }); h.draw(true); } }));
    }
}
