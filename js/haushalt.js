// Der Überblick über den Haushalt: was da ist, was zu Ende geht und was als Nächstes zu tun ist. h ist die Helfer-Seite.
import { GROUPED, buy, drop, edit, euro, group, key, niceDay, split, store, today } from "./areas.js";
import { costs, empty, habits, late, plus } from "./einkauf.js";
import { planned } from "./kochen.js";
const fail = (m) => Object.assign(new Error(m), { friendly: true }), days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000), n = (x, one, many) => `${x} ${x === 1 ? one : many}`;
// Solange der Rhythmus fehlt, gilt eine grobe Schätzung je Abteilung. Sie schreibt nie etwas auf den Zettel.
const GUESS = { "Obst und Gemüse": 7, "Brot und Frühstück": 6, Kühlregal: 10, "Fleisch und Fisch": 4, Tiefkühl: 60, Getränke: 14, "Haushalt und Drogerie": 45, "Vorrat und Sonstiges": 45 };
// art: frage (müsste leer sein, steht aber im Vorrat), leer, bald, da. rest in Tagen, sicher: aus den eigenen Einkäufen gerechnet
export function stock(d, now = today()) {
    const all = new Map(habits(d, now).map((h) => [key(h.n), h])), list = new Set(d.einkauf.map((e) => key(e.text))), kind = (rest, reicht) => (rest <= 0 ? "leer" : rest <= Math.min(7, Math.max(2, reicht * 0.25)) ? "bald" : "da"), out = [];
    for (const v of d.vorrat) { const h = all.get(key(v.text)), sicher = Boolean(h && !h.ruht), reicht = sicher ? h.reicht : GUESS[group(v.text)], rest = sicher ? h.rest : reicht - Math.max(0, days(v.am, now)), a = kind(rest, reicht); all.delete(key(v.text)); out.push({ id: v.id, n: v.text, menge: v.menge, bis: v.bis, tage: v.bis ? days(now, v.bis) : null, rest, reicht, sicher, art: a === "leer" ? "frage" : a, kauf: h ? h.menge : "", zettel: list.has(key(v.text)) }); }
    for (const [k, h] of all) if (!h.nie && !h.ruht) out.push({ id: "", n: h.n, menge: "", bis: "", tage: null, rest: h.rest, reicht: h.reicht, sicher: true, art: kind(h.rest, h.reicht), kauf: h.menge, zettel: list.has(k) });
    return out.sort((a, b) => a.rest - b.rest || a.n.localeCompare(b.n, "de"));
}
// Wann was gekauft werden muss, nur aus dem gelernten Rhythmus
export function forecast(d, tage = 14, now = today()) {
    const nie = new Set(d.bedarf.filter((b) => b.takt < 0).map((b) => key(b.text))), l = stock(d, now).filter((x) => x.sicher && x.rest <= tage && !nie.has(key(x.n))), m = new Map(); for (const x of l) { const t = x.rest <= 0 ? now : plus(now, x.rest); m.set(t, [...(m.get(t) || []), x]); }
    return { tage: [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)), woche: costs(d, l.filter((x) => x.rest <= 7).map((x) => ({ text: x.n, menge: x.kauf })), now) };
}
// „Ja, ist noch da“: reicht noch ein gutes Viertel, und künftig wird später gefragt
export function still(d, i, now = today()) { const x = stock(d, now).find((y) => y.id === i); if (!x) return; if (x.sicher) late(d, x.n); edit(d, "vorrat", i, { am: plus(now, -Math.round(x.reicht * 0.7)) }); }

export class Household {
    constructor(h) { this.h = h; }
    get d() { return this.h.d; }
    // Genau eine Sache, die jetzt dran ist
    next() {
        const h = this.h, d = this.d, todo = d.einkauf.filter((x) => !x.ab).length, done = d.einkauf.length - todo, wait = h.shop.last(), menu = planned(d)[0], card = (title, text, ...b) => { const c = h.el("div", "jetzt"); c.append(h.el("small", "", "Als Nächstes"), h.el("h3", "", title), h.el("p", "", text), h.row(...b)); return c; };
        if (done) return card("Einkauf abschließen", `${n(done, "Sache liegt", "Sachen liegen")} im Wagen.`, h.btn("Zum Einkauf", () => h.go("alltag", "Einkauf"), "main"));
        if (wait) return card("Kassenzettel einlesen", "Dann vergleiche ich ihn mit eurem Zettel und lerne dazu.", h.btn("Zum Kassenzettel", () => h.go("alltag", "Bons"), "main"));
        if (!d.belege.length && !d.vorrat.length && !todo) return card("Den ersten Kassenzettel einlesen", "Ein Foto genügt. Daraus lerne ich, was ihr braucht, und schreibe euren Einkaufszettel bald von selbst.", h.btn("Los geht’s", () => h.go("alltag", "Bons"), "main"));
        if (todo) return card("Einkaufen", `${n(todo, "Sache steht", "Sachen stehen")} auf dem Zettel.`, h.btn("Einkaufen gehen", () => h.shop.go(), "main"), h.btn("Zettel ansehen", () => h.go("alltag", "Einkauf")));
        if (menu) return card(menu.text, "Steht bei euch auf dem Plan.", h.btn("Zum Rezept", () => h.go("alltag", "Kochen"), "main"));
        return card("Alles da", "Gerade fehlt nichts. Wollen wir etwas kochen?", h.btn("Menüs vorschlagen", () => h.go("alltag", "Kochen"), "main"));
    }
    // Eine Zeile mit Balken: wie viel noch da ist und wie lange es reicht
    line(x, short) {
        const h = this.h, r = h.el("div", "haken bestand"), s = h.el("span"), b = document.createElement("meter"), t = x.rest <= 0 ? "müsste leer sein" : `noch etwa ${n(x.rest, "Tag", "Tage")}`; b.min = 0; b.max = 1; b.low = 0.26; b.value = Math.max(0, Math.min(1, x.rest / x.reicht)); b.setAttribute("aria-label", `${x.n}: ${t}`);
        s.append(h.el("b", "", x.n), h.el("small", "", [x.menge, x.bis ? `${x.tage < 0 ? "abgelaufen" : "haltbar bis"} ${niceDay(x.bis)}` : "", x.sicher ? t : `${t}, geschätzt`].filter(Boolean).join(", ")), b); if (x.tage !== null && x.tage <= 2) r.classList.add("spaet");
        r.append(s); if (x.zettel) r.append(h.el("small", "steht", "auf dem Zettel")); else if (short) r.append(h.btn("Auf den Zettel", () => h.put(() => { buy(this.d, [{ text: x.n, menge: x.kauf }]); h.toast(`${x.n} steht auf dem Zettel.`); }), "klein"));
        if (x.id && !short) r.append(...(x.zettel ? [] : [h.btn("Leer", () => h.put(() => { empty(this.d, x.id); h.toast(`${x.n} steht auf dem Zettel.`); }), "klein")]), h.x(`${x.n} löschen`, () => h.put(() => drop(this.d, "vorrat", x.id)))); return r;
    }
    page() {
        const h = this.h, d = this.d, l = stock(d), f = forecast(d), ask = l.filter((x) => x.art === "frage"), low = l.filter((x) => x.art === "leer" || x.art === "bald"), old = l.filter((x) => x.tage !== null && x.tage <= 3), here = l.filter((x) => x.id), w = f.woche;
        const wir = h.together, dran = h.nachschau.dran(); if (dran) return dran;
        return [...(wir && wir.app.get().hausEin && !wir.haus ? wir.page() : []), h.nachschau.karte(), this.next(), d.vorrat.length || d.belege.length ? h.nachschau.werkzeug() : null,
            ask.length ? h.el("h3", "", "Ist das noch da?") : null, ...ask.slice(0, 3).map((x) => { const r = h.el("div", "haken frage"), s = h.el("span"); s.append(h.el("b", "", x.n), h.el("small", "", x.sicher ? "müsste nach eurem Rhythmus leer sein" : `seit ${niceDay(d.vorrat.find((v) => v.id === x.id).am)} im Haus`)); r.append(s, h.btn("Ja", () => h.put(() => { still(this.d, x.id); h.toast("Gemerkt."); }), "klein"), h.btn("Leer", () => h.put(() => { empty(this.d, x.id); h.toast(`${x.n} steht auf dem Zettel.`); }), "klein")); return r; }),
            ask.length > 3 ? h.hint(`Danach ${ask.length === 4 ? "kommt noch eine Frage" : `kommen noch ${ask.length - 3} Fragen`}.`) : null,
            old.length ? h.el("h3", "", "Bald verbrauchen") : null, ...old.map((x) => this.line(x, true)),
            low.length ? h.el("h3", "", "Geht zu Ende") : null, ...low.filter((x) => !old.includes(x)).map((x) => this.line(x, true)),
            f.tage.length ? h.fold(["Prognose für zwei Wochen", "prognose"], true, w.bekannt ? h.hint(`In den nächsten sieben Tagen braucht ihr etwa ${euro(w.summe)}${w.bekannt < w.l.length ? `, bei ${w.l.length - w.bekannt} fehlt mir der Preis` : ""}.`) : null, ...f.tage.map(([t, x]) => { const r = h.el("div", "tag"); r.append(h.el("b", "", t === today() ? "Jetzt" : niceDay(t)), h.el("span", "", x.map((y) => y.n).join(", "))); return r; })) : d.belege.length ? h.hint("Eine Prognose gibt es, sobald ihr etwas mindestens zweimal gekauft habt.") : null,
            h.el("h3", "", here.length ? `Im Haus (${here.length})` : "Im Haus"), here.length ? null : h.hint("Noch nichts eingetragen. Eingelesene Kassenzettel füllen den Vorrat von selbst."), d.vorrat.length || d.belege.length ? null : h.nachschau.werkzeug(),
            ...GROUPED.flatMap((g) => { const x = here.filter((y) => group(y.n) === g); return x.length ? [h.fold([`${g} (${x.length})`, `haus ${g}`], here.length <= 10, ...x.map((y) => this.line(y)))] : []; }),
            h.fold(["Etwas eintragen", "eintragen"], !here.length, h.line([h.field("vor", { label: "Was ist da?", place: "Eier, 1 kg Reis", max: 600 }), h.field("vorBis", { label: "Haltbar bis (freiwillig)", type: "date" })], "Dazu", () => { const x = split(h.val("vor")); if (!x.length) throw fail("Schreib erst, was da ist."); return h.put(() => { store(this.d, x.map((y) => ({ ...y, bis: h.val("vorBis") }))); h.clear("vor", "vorBis"); }); })),
            ...(wir && !(wir.app.get().hausEin && !wir.haus) ? wir.page() : [])];
    }
}
