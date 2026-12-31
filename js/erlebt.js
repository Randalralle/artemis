// Was beim Spielen hängen bleibt. Gemerkt wird nur, was Artemis selbst gesehen oder gehört hat, nie das gesuchte Wort, ein Name oder ein Bild.
import { clean, entry, id, remove } from "./data.js";
import { likes } from "./life.js";
const DAY = 86400000, iso = () => new Date().toISOString(), age = (t) => (Date.now() - Date.parse(t)) / DAY, any = (l) => l[Math.floor(Math.random() * l.length)], LONG = ["moment", "gemalt", "geschichte"];
export const SPIELE = { malen: "Montagsmaler", raten: "Montagsmaler", ttt: "Tic-Tac-Toe", vier: "Vier gewinnt", flipper: "Flipper", jagd: "Sternenjagd", ssp: "Schere, Stein, Papier", wer: "Wer bin ich?", luege: "Lügendetektor", abenteuer: "Abenteuer", lied: "Lied erraten", takt: "Takt-Tipper", bloecke: "Kristallbrecher", schlange: "Kometenschweif", tetris: "Sternenblöcke", mond: "Mondhunger", invasion: "Invasion", pong: "Lichtball", strasse: "Sternenstraße", zwei: "2048", memory: "Memory", folge: "Farbfolge", schiffe: "Schiffe versenken", malenalle: "Montagsmaler für alle", foto: "Fotojagd", sudoku: "Sudoku", kreuz: "Kreuzworträtsel", suche: "Wortsuche", rechnen: "Rechenkreuz", zahlen: "Zahlenfolgen" };
export const an = (d) => d.denken.an && d.denken.spielen;
const tag = (t) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long" });
// Dieselben Sätze einmal an Artemis gerichtet und einmal aus seiner Sicht
const ICH = { "hast du": "habe ich", hast: "habe", warst: "war", "habt ihr": "haben wir", "ihr habt": "wir haben", "ihr wart": "wir waren", du: "ich", dich: "mich", dir: "mir", dein: "mein" };
const say = (t, ich) => { t = t.replace(/\{([a-z ]+)\}/gi, (_, k) => { const x = ich ? ICH[k.toLowerCase()] || k : k; return x; }); return t.replace(/(^|[.!?] )([a-zäöü])/g, (_, a, b) => a + b.toUpperCase()); };
const two = (l) => l.map((x) => `„${x}“`).join(" und dann ");
export function satz(e, ich = false) {
    const am = `Am ${tag(e.at)}`, song = `„${e.t}“${e.a ? ` von ${e.a}` : ""}`;
    if (e.art === "verwechslung") return say(`Beim Montagsmaler am ${tag(e.at)} {hast du} in ein paar Strichen ${two(e.was)} gesehen. Gemeint war etwas anderes.${e.satz ? ` Gesagt {hast du} dabei: „${e.satz}“` : ""}`, ich);
    if (e.art === "gemalt") return say(`${am} {hast du} beim Montagsmaler ${two(e.was)} gemalt.${e.satz ? ` ${e.satz}` : ""}`, ich);
    if (e.art === "lied") return say(e.spiel === "takt" ? `${am} hat hier jemand ${song} ${e.instr || "auf der Gitarre"} gespielt, und {du} {warst} dabei.` : e.statt ? `${am} {hast du} beim Liederraten ${song} für „${e.statt}“ gehalten.` : `${am} {hast du} beim Liederraten ${song} erkannt.`, ich);
    if (e.art === "geschichte") return say(`${am} {habt ihr} zusammen ein Abenteuer erlebt, der Ort war: ${e.ort}. So ging es aus: ${e.text}`, ich);
    return say(`${am}: ${e.text}`, ich);
}
export const kurz = (e) => (e.art === "verwechslung" ? `${two(e.was)} verwechselt` : e.art === "gemalt" ? `${two(e.was)} gemalt` : e.art === "lied" ? `${e.t}${e.a ? `, ${e.a}` : ""}` : e.art === "geschichte" ? `Abenteuer: ${e.ort}` : e.titel);
export const titel = (e) => ({ verwechslung: "Verguckt", gemalt: "Gemalt", lied: e.spiel === "takt" ? "Zugehört" : e.statt ? "Verhört" : "Erkannt", geschichte: "Abenteuer" })[e.art] || e.titel || "Ein Moment";

// Höchstens so viele je Art und Tag und nichts zweimal in zwei Wochen
export function merken(d, art, x, amTag = 3) {
    if (!an(d) || !x) return null; const day = (t) => new Date(t).toLocaleDateString("sv-SE"), same = d.erlebt.filter((e) => e.art === art);
    if (same.filter((e) => day(e.at) === day(Date.now())).length >= amTag) return null;
    const e = entry("erlebt", { ...x, id: id(), at: iso(), art, text: clean(x.text, 400) || art }), sig = (y) => JSON.stringify(art === "moment" ? [y.titel] : art === "geschichte" ? [y.ort, y.text] : [y.was, y.t, y.a, y.statt]);
    if (["verwechslung", "gemalt"].includes(art) ? !e.was.length : art === "lied" ? !e.t : !clean(x.text, 400)) return null;
    if (same.some((y) => age(y.at) < 14 && sig(y) === sig(e))) return null;
    d.erlebt.push(e); aufraeumen(d); return e;
}
// Kleines verblasst nach sechs Wochen, Besonderes nach vier Monaten. Wovon es geträumt hat, bleibt länger
export function aufraeumen(d) {
    for (const e of d.erlebt.filter((y) => age(y.at) > (LONG.includes(y.art) ? 120 : 42) + (y.traum ? 90 : 0))) remove(d, "erlebt", e.id); for (const e of d.erlebt.slice(0, -80)) remove(d, "erlebt", e.id);
}
// Stoff fürs Nachdenken
export const stoff = (d) => (an(d) ? d.erlebt.filter((e) => age(e.at) <= 21).slice(-8).map((e) => `Vom Spielen: ${satz(e)}`) : []);
// Manche Nacht kommt etwas davon im Traum vor
export function fuerTraum(d) { if (!an(d) || Math.random() >= 0.4) return null; const w = { verwechslung: 4, gemalt: 4, geschichte: 2, lied: 1.5 }, l = d.erlebt.filter((e) => !e.traum && age(e.at) <= 14).flatMap((e) => Array(Math.round((w[e.art] || 2) * 2)).fill(e)); return l.length ? any(l) : null; }
export function getraeumt(d, i, titel) { const e = d.erlebt.find((x) => x.id === i); if (e) { e.traum = clean(titel, 80) || "ohne Titel"; e.neu = iso(); } }
// Fürs Gespräch
export function zeilen(d) {
    if (!an(d)) return []; const l = d.erlebt.filter((e) => age(e.at) <= 30).slice(-3), love = likes(d, "spiele")[0], L = []; if (l.length) L.push("Vom Spielen im Kopf geblieben:", ...l.map((e) => `- ${satz(e)}`));
    if (love && SPIELE[love.text]) L.push(`Dein liebstes Spiel gerade: ${SPIELE[love.text]}. Ist deinem Menschen langweilig, darfst du es vorschlagen.`); return L;
}
