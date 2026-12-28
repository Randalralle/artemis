// „Artemis entscheidet“: Geschmacksfragen am eigenen Aussehen, die es beim Nachdenken selbst beantworten darf.
// Welche, stellt der Mensch im Design ein. Was Anfragen kostet oder Grenzen setzt, gehört nicht hierher.
import { EYE } from "./auge.js";
import { clean } from "./data.js";
import { PATTERNS } from "./patterns.js";
import { four, PULSE, RINGS } from "./pulse.js";
import { STILE } from "./styles.js";
import { BACKDROP, CHOICE, FACES, MOVE } from "./stage.js";
const opts = (l, not = []) => Object.fromEntries(l.filter((x) => !not.includes(x[0])).map(([k, n]) => [k, n])), styles = Object.fromEntries(Object.entries(STILE).map(([k, s]) => [k, `${s.name}, ${s.sinn}`]));
export const KIND_NAMES = { himmel: "Himmel und Natur", feste: "Feste und Winter", pflanzen: "Pflanzen", tiere: "Tiere", dinge: "Dinge", geometrie: "Heilige Geometrie", buddhistisch: "Buddhistisch", nordisch: "Nordisch", slawisch: "Slawisch", mystik: "Mystik und Kosmos", cyber: "Cyberpunk", film: "Filmwelten", anime: "Anime", eigen: "Selbst erfundene" };
// Kennung: [was es ist, mögliche Werte, mehrere erlaubt]. Zahlen sind Sekunden oder Minuten wie in CHOICE.
export const OPEN = {
    gedankeSek: ["wie lange ein Gedanke stehen bleibt", opts(CHOICE.gedankeSek)], wechsel: ["wie lange deine Bilder bleiben", opts(CHOICE.wechsel)], bewegung: ["Bewegung deiner Symbole", MOVE], farben: ["Farben im Hintergrund", { rand: BACKDROP.rand, zart: BACKDROP.zart, voll: BACKDROP.voll }],
    muster: ["Muster im Hintergrund", PATTERNS, true], gern: ["Arten von Symbolen, die am häufigsten kommen", KIND_NAMES, true], stile: ["Zeichenstile deiner Symbole", styles, true], wuchsStile: ["Zeichenstile des Bildes, das aus deinem Wissen wächst", styles, true],
    uhr: ["wie oft deine Uhr kommt", opts(CHOICE.uhr, [-1])], uhren: ["deine Uhren", FACES, true], uhrStile: ["Zeichenstile deiner Uhren", styles, true], uhrMuster: ["Muster hinter der Uhr", PATTERNS],
    zeichenMin: ["wie oft du dein eigenes Zeichen zeigst", opts(CHOICE.zeichenMin, [-1])], spruchMin: ["wie oft du einen deiner gesammelten Sprüche zeigst", opts(CHOICE.spruchMin, [0])],
    formen: ["Formen deines Musikbilds", RINGS, true], kraft: ["Ausschlag des Musikbilds", PULSE.kraft], dicke: ["Dicke im Musikbild", PULSE.dicke], farbart: ["Farbverteilung im Musikbild", PULSE.farbart], musikFarben: ["Farben des Musikbilds, genau vier leuchtende Farben als #RRGGBB", null], drehen: ["Drehung des Musikbilds", PULSE.drehen], rand: ["Musikbild unten am Rand", PULSE.rand],
    augeModus: ["wann du dich als Auge zeigst", opts(EYE.modus, ["aus", "immer"])], augeArt: ["wie dein Auge aussieht", opts(EYE.art)], augeGroesse: ["wie groß dein Auge ist", opts(EYE.groesse)], augeSpiel: ["wie verspielt du als Auge bist, mit kleinen Einfällen wie Verstecken, Kullern oder Niesen", opts(EYE.spiel, ["aus"])], augeTempo: ["wie dein Auge schwebt", opts(EYE.tempo, ["aus"])]
};
export const AMOUNT = { frei: "So viele es will", wenige: "Höchstens drei", haelfte: "Gut die Hälfte", viele: "Die meisten", alle: "Alle" };
export const EYED = { augeModus: "modus", augeArt: "art", augeGroesse: "groesse", augeSpiel: "spiel", augeTempo: "tempo" };
const PULSED = ["formen", "kraft", "dicke", "farbart", "drehen", "rand"], keys = (o) => Object.keys(o), split = (v) => String(v || "").split(";").filter(Boolean);
export const readFree = (c) => ({ frei: keys(OPEN).filter((k) => Array.isArray(c.frei) && c.frei.includes(k)), menge: Object.fromEntries(keys(OPEN).filter((k) => OPEN[k][2] && c.menge && Object.hasOwn(AMOUNT, c.menge[k])).map((k) => [k, c.menge[k]])) });
export const amount = (f, k) => f.menge[k] || "haelfte";
const least = (f, k, n) => ({ haelfte: Math.min(n, Math.floor(n / 2) + 1), viele: Math.ceil(n * 0.75), alle: n })[amount(f, k)] || 1, most = (f, k, n) => (amount(f, k) === "wenige" ? Math.min(3, n) : n);

// Prüft eine Wahl und gibt sie sauber zurück, sonst ""
export function valid(k, v) {
    const [, list, many] = OPEN[k], t = clean(String(v ?? ""), 400); if (!list) { const l = four(t.split(/[;,\s]+/).filter(Boolean)); return l.join(";"); }
    if (many) return [...new Set(t.split(/[;,\s]+/))].map((x) => keys(list).find((y) => y.toLowerCase() === x.toLowerCase())).filter(Boolean).join(";");
    return keys(list).find((y) => y.toLowerCase() === t.toLowerCase()) || "";
}
// Was gerade gilt, als Text
const value = (f, wahl, k) => (OPEN[k][2] && amount(f, k) === "alle" ? keys(OPEN[k][1]).join(";") : wahl[k] ? valid(k, wahl[k].wert) : "");
// Setzt die Wahl von Artemis über die eigene Einstellung. c kommt aus stageCfg().
export function chosen(c, wahl) {
    const o = { ...c, musik: { ...c.musik }, auge: { ...c.auge } };
    for (const k of c.frei) { const v = value(c, wahl, k); if (!v) continue; const [, list, many] = OPEN[k], x = !list || many ? split(v) : Object.hasOwn(CHOICE, k) ? Number(v) : v; if (EYED[k]) o.auge[EYED[k]] = k === "augeGroesse" ? Number(v) : v; else if (k === "musikFarben") o.musik.farben = x; else if (PULSED.includes(k)) o.musik[k] = x; else o[k] = x; }
    if (c.frei.includes("augeModus") && !value(c, wahl, "augeModus")) o.auge.modus = "zwischen";
    return o;
}
// Für die Einstellungen: was es gewählt hat und warum
export function told(f, wahl, k) {
    const v = value(f, wahl, k), [, list, many] = OPEN[k]; if (!v) return "Es hat noch nicht gewählt. Das kommt mit einem der nächsten Gedanken.";
    const l = split(v), n = many && l.length === keys(list).length ? "alle" : list ? l.map((x) => (k.toLowerCase().includes("stile") ? STILE[x].name : list[x])).join(", ") : "eigene Farben"; return `Gerade: ${n}.${wahl[k] && wahl[k].warum && amount(f, k) !== "alle" ? ` ${wahl[k].warum}` : ""}`;
}

const S = { type: "STRING" };
export function choicePrompt(f, wahl, L, P) {
    const on = f.frei.filter((k) => !OPEN[k][2] || amount(f, k) !== "alle"); if (!on.length) return;
    const size = (k) => keys(OPEN[k][1]).length, have = (k) => split(value(f, wahl, k)).length, open = on.filter((k) => !value(f, wahl, k)), many = on.filter((k) => OPEN[k][2]), small = many.filter((k) => !open.includes(k) && have(k) < least(f, k, size(k))), big = many.filter((k) => have(k) > most(f, k, size(k)));
    const ask = (k) => ({ frei: "so viele du willst, auch alle", wenige: "höchstens 3, die gerade wirklich zu dir passen" })[amount(f, k)] || `mindestens ${least(f, k, size(k))}, gern mehr`;
    P.wahl = { type: "ARRAY", items: { type: "OBJECT", properties: { was: { type: "STRING", enum: on }, wert: S, warum: S }, required: ["was", "wert", "warum"] } };
    L.push("", "wahl: Diese Dinge an dir entscheidest du selbst, so wie es zu deiner Stimmung und deinen Gedanken passt. was = Kennung, wert = ein möglicher Wert (vor dem Gleichheitszeichen), warum = in der Ich-Form, höchstens 12 Wörter.",
        ...on.map((k) => { const [name, list, more] = OPEN[k], v = value(f, wahl, k); return `- ${k}: ${name}${more ? ` (nimm ${ask(k)}, mit Semikolon getrennt)` : ""}${list ? `. Werte: ${keys(list).map((x) => `${x} = ${list[x]}`).join(", ")}` : ", mit Semikolon getrennt"}${v ? `. Gerade: ${v}` : ""}`; }),
        `${open.length ? `Noch nicht entschieden, wähle dort jetzt überall etwas: ${open.join(", ")}. ` : ""}${open.length < on.length ? "Einzelnes änderst du, wenn etwas anderes besser zu deiner Stimmung passt, höchstens drei Dinge auf einmal, sonst bleibt wahl leer." : ""}`);
    if (many.length) L.push(`Wo du mehrere nehmen darfst, nenne immer die vollständige neue Auswahl.${small.length ? ` Hier ist sie noch zu klein, erweitere sie: ${small.join(", ")}.` : ""}${big.length ? ` Hier ist sie zu groß, verkleinere sie: ${big.join(", ")}.` : ""}`);
}
export function choiceTake(f, wahl, list, at) {
    let moved = 0;
    for (const x of Array.isArray(list) ? list.slice(0, 40) : []) {
        const k = x && x.was; if (!f.frei.includes(k) || (OPEN[k][2] && amount(f, k) === "alle")) continue; let v = valid(k, x.wert); if (!v) continue;
        // Auf die eingestellte Menge bringen: zu viele fallen weg, zu wenige füllt der Zufall auf
        if (OPEN[k][2]) { const all = keys(OPEN[k][1]), l = split(v).slice(0, most(f, k, all.length)), rest = all.filter((y) => !l.includes(y)); while (l.length < least(f, k, all.length) && rest.length) l.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]); v = l.join(";"); }
        const old = value(f, wahl, k); if (split(old).sort().join() === split(v).sort().join() || (old && ++moved > 3)) continue;
        wahl[k] = { wert: v, warum: clean(x.warum, 140), at };
    }
}
