// Menüs aus Vorrat und Einkaufszettel. Wer sich entscheidet, dem rechnet Artemis die Zutaten vom Vorrat ab. h ist die Helfer-Seite.
import { clean } from "./data.js";
import { add, buy, drop, edit, group, key, niceDay, store, today } from "./areas.js";
import { amount, fits, note } from "./einkauf.js";
const fail = (m) => Object.assign(new Error(m), { friendly: true }), T = { type: "STRING" }, N = { type: "NUMBER" }, O = (properties) => ({ type: "OBJECT", properties, required: Object.keys(properties) }), L = (items) => ({ type: "ARRAY", items }), arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const find = (l, z) => l.find((x) => key(x.text) === key(z.n)) || l.find((x) => fits(x.text, z.n));
// Ein Löffel oder eine Prise macht nichts leer
const LITTLE = /\b(el|tl|essl|teel|prisen?|msp|schuss|spritzer|zehen?|scheiben?|blatt|blätter|zweige?|etwas|wenig|geschmack)/i, num = (n) => String(Math.round(n * 100) / 100).replace(".", ",");
function left(have, need) {
    if (!/\d/.test(have) || !/\d/.test(need) || LITTLE.test(need)) return null; const a = amount(have), b = amount(need); if (a.u !== b.u) return null; const n = a.n - b.n; if (n <= a.n * 0.03) return "";
    if (a.u === "st") return /^\s*\d+(?:[.,]\d+)?/.test(have) ? have.replace(/^\s*\d+(?:[.,]\d+)?/, num(n)) : num(n); return n < 1 ? `${Math.round(n * 1000)} ${a.u === "kg" ? "g" : "ml"}` : `${num(n)} ${a.u}`;
}
// Was ein Gericht vom Vorrat nimmt: { id, n, war, rest }. rest null heißt: Menge unbekannt, dann gilt leer.
const food = (d) => d.vorrat.filter((v) => group(v.text) !== "Haushalt und Drogerie");
export function takes(d, zutaten) {
    const m = new Map(); for (const z of zutaten) { if (z.weg) continue; const v = find(food(d), z); if (!v) continue; const old = m.get(v.id), from = old ? old.rest : v.menge; if (old && (old.leer || LITTLE.test(z.menge))) continue; const r = left(from || "", z.menge); m.set(v.id, { id: v.id, n: v.text, war: v.menge, rest: r === null ? v.menge : r, leer: r === "" || (r === null && !LITTLE.test(z.menge)), knapp: r === "" && amount(from).n < amount(z.menge).n * 0.9 }); } return [...m.values()];
}
// Wo eine Zutat gerade ist
export const place = (d, z) => (z.weg ? "genommen" : find(food(d), z) ? "da" : find(d.einkauf, z) ? "zettel" : "fehlt");
// Nimmt die Zutaten aus dem Vorrat und merkt sich, was dort stand
function use(d, zutaten, l) {
    const war = []; for (const x of l) { const v = d.vorrat.find((y) => y.id === x.id); if (!v) continue; war.push({ text: v.text, menge: v.menge, bis: v.bis, am: v.am, leer: x.leer }); if (x.leer) { note(d, v.text, { leer: today() }); drop(d, "vorrat", v.id); } else if (x.rest !== v.menge) edit(d, "vorrat", v.id, { menge: x.rest }); }
    return { war, zutaten: zutaten.map((z) => (z.weg || !war.some((v) => key(v.text) === key(z.n) || fits(v.text, z.n)) ? z : { ...z, weg: true })) };
}
export function decide(d, g, l, shop = true) { const fehlt = g.zutaten.filter((z) => place(d, z) === "fehlt"), r = use(d, g.zutaten, l); if (shop) buy(d, [...fehlt.map((z) => ({ text: z.n, menge: z.menge })), ...l.filter((x) => x.knapp && x.leer).map((x) => ({ text: x.n }))]); return add(d, "menues", { ...g, ...r, stand: "geplant", am: "" }); }
export function cooked(d, i, l) { const g = d.menues.find((x) => x.id === i); if (!g) return; const r = use(d, g.zutaten, l); edit(d, "menues", i, { zutaten: r.zutaten, war: [...g.war, ...r.war], stand: "gekocht", am: today() }); }
// Doch nicht: Der Vorrat bekommt alles zurück
export function undo(d, i) { const g = d.menues.find((x) => x.id === i); if (!g) return; for (const w of g.war.slice().reverse()) { const v = d.vorrat.find((x) => key(x.text) === key(w.text)); if (v) edit(d, "vorrat", v.id, { menge: w.menge, bis: w.bis, am: w.am }); else add(d, "vorrat", { text: w.text, menge: w.menge, bis: w.bis, am: w.am }); } drop(d, "menues", i); }
export const planned = (d) => d.menues.filter((g) => g.stand === "geplant");
const recipe = (g) => [`${g.minuten ? `${g.minuten} Minuten` : ""}${g.portionen ? `${g.minuten ? ", " : ""}für ${g.portionen.replace(/^für /, "")}` : ""}`, "Zutaten: " + g.zutaten.map((z) => `${z.menge ? z.menge + " " : ""}${z.n}`).join(", "), ...g.schritte.map((s, i) => `${i + 1}. ${s}`)].filter(Boolean).join("\n");

export class Kitchen {
    constructor(h) { this.h = h; }
    get d() { return this.h.d; }
    lines() { const l = planned(this.d); return l.length && this.h.cfg().alltag.wissen ? [`Geplante Gerichte: ${l.slice(-7).map((g) => g.text).join(", ")}`] : []; }
    async ideas() {
        const h = this.h, d = this.d, zahl = Number(h.val("mZahl", "3")), aus = h.val("mAus", "beides"), gang = h.val("mGang", "eins"), v = food(d), zettel = aus === "vorrat" ? [] : d.einkauf.filter((x) => group(x.text) !== "Haushalt und Drogerie"), old = planned(d);
        const a = await h.think("alltag", `Stell ${zahl === 1 ? "ein Menü" : `${zahl} verschiedene Menüs`} zusammen, ${gang === "drei" ? "jedes mit Vorspeise, Hauptgericht und Nachtisch" : "jedes ein vollständiges Hauptgericht"}. Nutz möglichst viel von dem, was da ist, zuerst was bald weg muss. Alle Menüs zusammen dürfen nicht mehr verbrauchen, als da ist.\nVORRAT:\n${v.map((x) => `- ${x.menge ? x.menge + " " : ""}${x.text}${x.bis ? `, haltbar bis ${x.bis}` : ""}`).join("\n") || "- unbekannt, nimm einfache Grundzutaten"}\n${zettel.length ? `WIRD GERADE EINGEKAUFT:\n${zettel.map((x) => `- ${x.menge ? x.menge + " " : ""}${x.text}`).join("\n")}\n` : ""}${old.length ? `SCHON GEPLANT, nicht wiederholen: ${old.map((x) => x.text).join(", ")}\n` : ""}WUNSCH: ${h.val("wunsch") || "keiner"}\nSalz, Pfeffer, Öl und Wasser sind immer da, nenn sie nicht als Zutat. titel: kurzer Name. zutaten: vollständig. name: steht es oben, genau so geschrieben wie dort. menge: in g, ml oder Stück, passend zu den Portionen. schritte: kurze Sätze.`, { gerichte: L(O({ titel: T, minuten: N, portionen: T, zutaten: L(O({ name: T, menge: T })), schritte: L(T) })) });
        h.work.gerichte = arr(a.gerichte).slice(0, zahl).map((g) => ({ text: clean(g.titel, 100), minuten: Number(g.minuten) || 0, portionen: clean(g.portionen, 30), zutaten: arr(g.zutaten).map((z) => ({ n: clean(z.name, 80), menge: clean(z.menge, 40) })).filter((z) => z.n), schritte: arr(g.schritte).map((s) => clean(s, 500)).filter(Boolean) })).filter((g) => g.text && g.zutaten.length); h.work.wahl = null; if (!h.work.gerichte.length) throw fail("Mir ist nichts eingefallen. Versuch es noch einmal.");
    }
    // Vor dem Abrechnen zeigen, was aus dem Vorrat verschwindet. Jede Zeile lässt sich ändern.
    confirm(w) {
        const h = this.h, d = this.d, g = w.g, miss = w.kocht ? [] : [...g.zutaten.filter((z) => place(d, z) === "fehlt").map((z) => z.n), ...w.l.filter((x) => x.knapp && x.leer).map((x) => x.n)], away = () => { h.work.wahl = null; h.draw(true); };
        return [h.el("h3", "", g.text), w.l.length ? h.hint("Angehakt heißt aufgebraucht und kommt aus dem Vorrat. Ist noch etwas übrig, nimm den Haken weg.") : h.hint(d.vorrat.length ? "Davon steht nichts im Vorrat, dort ändert sich nichts." : "Euer Vorrat ist noch leer, es gibt nichts abzuziehen."),
            ...w.l.map((x) => h.check(x.n, x.leer, () => { x.leer = !x.leer; if (!x.leer && !x.rest) x.rest = x.war; h.draw(true); }, x.leer ? `${x.war ? x.war + ", " : ""}wird entfernt${x.knapp ? ", reicht nicht ganz" : ""}` : x.rest !== x.war ? `${x.war}, danach ${x.rest}` : `${x.war ? x.war + ", " : ""}bleibt im Vorrat`)),
            miss.length ? h.check("Fehlendes auf den Einkaufszettel", w.zettel, () => { w.zettel = !w.zettel; h.draw(true); }, miss.join(", ")) : null,
            h.row(h.btn(w.kocht ? "Gekocht" : "Das koche ich", async () => { await h.put(() => { if (w.kocht) cooked(this.d, g.id, w.l); else { decide(this.d, g, w.l, w.zettel); h.work.gerichte = (h.work.gerichte || []).filter((x) => x !== g); } h.work.wahl = null; h.toast(w.kocht ? "Guten Appetit!" : "Eingeplant. Der Vorrat ist angepasst."); }); h.box.scrollTop = 0; }, "main"), h.btn("Abbrechen", away))];
    }
    choose(g, kocht) { const h = this.h; h.work.wahl = { g, kocht, zettel: true, l: takes(this.d, g.zutaten) }; h.draw(true); h.box.scrollTop = 0; }
    page() {
        const h = this.h, d = this.d, w = h.work, plan = planned(d), done = d.menues.filter((g) => g.stand === "gekocht").toReversed();
        if (w.wahl) return this.confirm(w.wahl);
        const where = (g) => { const t = (s) => g.zutaten.filter((z) => place(d, z) === s).map((z) => z.n), l = [["da", "Im Vorrat"], ["zettel", "Auf dem Einkaufszettel"], ["fehlt", "Fehlt"]]; return l.map(([s, n]) => [n, t(s)]).filter((x) => x[1].length).map(([n, x]) => `${n}: ${x.join(", ")}`).join("\n"); };
        return [plan.length ? h.el("h3", "", "Das kochst du") : null, ...plan.map((g) => { const used = g.war.filter((x) => x.leer && !d.vorrat.some((y) => key(y.text) === key(x.text)) && !d.einkauf.some((y) => key(y.text) === key(x.text))); return h.fold(g.text, plan.length === 1, h.el("p", "pre", recipe(g)), where(g) ? h.el("p", "pre hint", where(g)) : null, h.row(h.btn("Gekocht", () => { if (takes(this.d, g.zutaten).length) return this.choose(g, true); return h.put(() => { cooked(this.d, g.id, []); h.toast("Guten Appetit!"); }); }, "main"), h.btn("Vorlesen", () => h.say(`${g.text}. ${recipe(g)}`, "alltag")), used.length ? h.btn("Aufgebrauchtes auf den Zettel", () => h.put(() => { buy(this.d, used.map((x) => ({ text: x.text }))); h.toast("Steht auf dem Einkaufszettel."); })) : null, h.btn("Doch nicht", () => h.put(() => { undo(this.d, g.id); h.toast("Zurück im Vorrat."); })))); }),
            h.el("h3", "", "Was wollt ihr essen?"), h.field("wunsch", { place: "Wunsch, zum Beispiel schnell oder ohne Ofen", max: 200 }), h.field("mZahl", { label: "Wie viele?", options: [1, 2, 3, 4, 5, 6, 7].map((x) => [x, x === 1 ? "1 Menü" : `${x} Menüs`]), value: 3 }), h.field("mGang", { label: "Was gehört dazu?", options: [["eins", "Hauptgericht"], ["drei", "Vorspeise, Hauptgericht, Nachtisch"]], value: "eins" }), h.field("mAus", { label: "Woraus?", options: [["beides", "Vorrat und Einkaufszettel"], ["vorrat", "Nur aus dem Vorrat"]], value: "beides" }),
            h.row(h.ask("Menüs vorschlagen", "rezept", "denkt sich etwas aus …", () => this.ideas())),
            ...(w.gerichte || []).map((g) => { const miss = g.zutaten.filter((z) => place(d, z) === "fehlt"); return h.fold([g.text + (miss.length ? `, ${miss.length} fehlt` : ", alles da"), `menue ${g.text}`], false, h.el("p", "pre", recipe(g)), h.el("p", "pre hint", where(g)), h.row(h.btn("Das koche ich", () => this.choose(g), "main"), miss.length ? h.btn("Fehlendes auf den Zettel", () => h.put(() => { buy(this.d, miss.map((z) => ({ text: z.n, menge: z.menge }))); h.toast("Steht auf dem Einkaufszettel."); })) : null, h.btn("Vorlesen", () => h.say(`${g.text}. ${recipe(g)}`, "alltag")), h.btn("Rezept merken", () => h.put(() => { add(this.d, "plaene", { art: "rezept", titel: g.text, text: recipe(g) }); h.toast("Gemerkt."); })))); }),
            ...(d.plaene.some((p) => p.art === "rezept") ? [h.el("h3", "", "Gemerkte Rezepte"), ...h.plan("rezept")] : []),
            done.length ? h.fold([`Zuletzt gekocht (${done.length})`, "gekocht"], false, ...done.slice(0, 20).map((g) => h.item(`${g.text}, ${niceDay(g.am)}`, "", h.btn("Noch einmal kochen", () => this.choose({ text: g.text, minuten: g.minuten, portionen: g.portionen, zutaten: g.zutaten.map((z) => ({ n: z.n, menge: z.menge })), schritte: g.schritte })), h.btn("Löschen", () => h.put(() => drop(this.d, "menues", g.id)))))) : null];
    }
    // Kühlschrankfoto, gezeigt im Überblick
    seeing() {
        const h = this.h, w = h.work, seen = w.schrank;
        return [h.row(...h.look("schrank", ["Kühlschrank fotografieren", "Kamera"], "schaut nach …", async (p) => { const a = await h.think("alltag", "Welche Lebensmittel sind auf den Bildern? sachen: nur was du wirklich erkennst, name kurz und allgemein (zum Beispiel „Joghurt“), menge geschätzt oder leer. Nichts Verdecktes raten. hinweis: ein kurzer Satz, falls etwas verdorben aussieht oder nicht zu erkennen ist, sonst leer.", { sachen: L(O({ name: T, menge: T })), hinweis: T }, p), s = arr(a.sachen).map((x) => ({ text: clean(x.name, 80), menge: clean(x.menge, 40), an: true })).filter((x) => x.text); if (!s.length) throw fail("Ich erkenne keine Lebensmittel. Versuch es heller oder näher."); w.schrank = { s, hinweis: clean(a.hinweis, 300) }; }, 1600)),
            seen ? h.item("Das sehe ich", seen.hinweis) : null, ...(seen ? seen.s.map((x) => h.check(x.text, x.an, () => { x.an = !x.an; h.draw(true); }, x.menge)) : []), seen ? h.row(h.btn("In den Vorrat", () => h.put(() => { store(this.d, seen.s.filter((x) => x.an)); w.schrank = null; }), "main"), h.btn("Verwerfen", () => { w.schrank = null; h.draw(true); })) : null];
    }
}
