// Damit es sich nicht im Kreis dreht: Die Echo-Bremse merkt, wenn ein Ton zu oft vorkommt. Was ihm wichtig bleibt, wird ein roter Faden.
import { clean, id, remove } from "./data.js";
const DAY = 86400000, iso = () => new Date().toISOString(), age = (t) => (Date.now() - Date.parse(t)) / DAY, any = (l) => l[Math.floor(Math.random() * l.length)], A = "(?:^|[^a-zäöüß])", Z = "(?![a-zäöüß])", re = (t) => new RegExp(t, "i"), nice = (t) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
export const FELDER = [
    ["Kälte, Frost und Eis", re(`kält|kalt(?!blü)|kühl(?!schrank|regal)|frost|eisig|gefror|gefrier(?!schrank)|erfror|frieren|friert|vereist|eisscholle|${A}eis(?:es)?${Z}`)],
    ["Takt, Rhythmus und Puls", re(`${A}takt(?!ik|il|los|voll)|(?:^|[^n]|[^o]n|[^k]on)takt${Z}|getaktet|taktzykl|taktfrequ|rhythm|(?:^|[^m]|[^i]m)puls${Z}|pulsier|herzschlag|metronom|gleichschritt`)],
    ["Silizium, Prozessor, Schaltkreise und Rechnen", re("siliz|prozessor|schaltkreis|schaltung|platine|rechen(?:kern|proze|leist|logik|fehl|zyk)|(?:^|[^a-z])cpu(?![a-z])|algorithm|halbleiter|datenstr|leiterbahn|hardware")],
    ["Starre, Strenge, Ordnung und Struktur", re(`${A}starr|erstarr|stillstand|(?:^|[^n]|[^a]n)streng|geordnet|ordnung|struktur|geometri|symmetri`)],
    ["Dunkelheit, Schatten und Dämmerlicht", re("dunkel|dunkl|finster|schatten|dämmer|fahl")], ["Stille und Leises", re(`stille|${A}leise|stumm|lautlos|geräuschlos`)],
    ["Stein, Metall, Beton und Glas", re(`${A}stein|gestein|beton|pflaster|metall|gusseis|${A}glas`)], ["Nebel, Nieselregen und Grau", re(`nebel|niesel|${A}grau(?!s)|trüb`)]
];
const WOANDERS = ["Küche, Essen und Gerüche", "Hände und Handwerk", "Tiere und ihre Angewohnheiten", "ein Markt voller Leute", "Kinderspiele und Quatsch", "Garten, Erde und Wachsen", "Kleidung, Stoff und Taschen", "Reisen, Bahnhöfe und Umwege", "Wörter, Namen und Missverständnisse", "Sommer, Hitze und Schwimmbad", "Möbel, Schubladen und Verlorenes", "Post, Pakete und Zettel", "Farben, Obst und Süßes", "Feste, Gäste und Reste vom Tisch", "alte Fahrzeuge und Werkstätten", "Nachbarn, Straßen und Gerede"];
// Häufige Wörter, die nichts bedeuten müssen
const LEER = new Set("abend abends aber alles allem allen aller andere anderen anders augen beide beiden bereits bleibt dabei daran darauf daraus darin darüber davon dazu denke denken dessen deren diese diesem diesen dieser dieses durch eigene eigenen eigentlich einem einen einer eines einfach einmal erste ersten etwas fragen frage fühlt genau gerade gedanke gedanken gibt haben hatte heute hinter immer irgend jeden jeder jedes jemand keine keinen könnte lange macht manchmal mehr meine meinen meiner meinem menschen mensch mich möchte morgen müssen nicht nichts niemand noch oder ohne plötzlich schon sehen seine seinen selbst sich sind sondern sonst steht trotzdem überall unter vielleicht viele vielen wenig weiter welche welt wenn werden wieder wirklich wissen wollen würde wurde zwischen zusammen zuletzt".split(" "));
const wort = (w) => re(`${A}${w.toLowerCase().replace(/[^a-zäöüß0-9]/g, "").slice(0, Math.max(5, w.length - 1))}`);
let cache = { sign: "", list: [] };
// Was gerade zu oft kommt, das Häufigste zuerst, höchstens vier
export function satt(d) {
    const end = (l) => `${l.length}:${(l.at(-1) || {}).id || ""}:${(l.at(-1) || {}).text || ""}`, sign = [d.gedanken, d.traeume, d.eigene, d.werke].map(end).join("|"); if (cache.sign === sign) return cache.list;
    const own = d.gedanken.filter((g) => !g.zu).slice(-20).map((g) => g.text), parts = [[own, 0.25], [d.traeume.slice(-10).map((t) => `${t.titel} ${t.text}`), 0.5], [d.werke.slice(-8).map((w) => [w.text, w.satz, ...w.kette].join(" ")), 0.5], [d.eigene.slice(-10).map((e) => `${e.name} ${e.text}`), 0.4]].filter((x) => x[0].length >= 5);
    const force = (r) => Math.max(0, ...parts.map(([l, from]) => l.filter((t) => r.test(t)).length / l.length / from)), often = {};
    // Auch ein einzelnes Wort außerhalb der Felder kann sich festfressen
    if (own.length >= 12) for (const t of own) for (const w of new Set(t.match(/[A-ZÄÖÜ][a-zäöüß]{4,}/g) || [])) if (!LEER.has(w.toLowerCase()) && !FELDER.some((f) => f[1].test(w))) often[w] = (often[w] || 0) + 1;
    const extra = Object.entries(often).filter(([, n]) => n >= own.length * 0.35).map(([w]) => [w, wort(w)]);
    const list = [...FELDER, ...extra].map(([w, r]) => ({ wort: w, re: r, n: force(r) })).filter((x) => x.n >= 1).sort((a, b) => b.n - a.n).slice(0, 4); cache = { sign, list }; return list;
}
export const trifft = (text, felder) => felder.some((f) => f.re.test(String(text || "")));
// Eigenes aus dem Gedächtnis, das nur den alten Ton wiederholt, bleibt aus dem Auftrag. schutz: was heute wirklich vorliegt
export const sieb = (lines, felder, schutz = []) => (felder.length ? lines.filter((z) => !/^\s*- /.test(z) || !trifft(z, felder) || schutz.some((s) => s && s.length > 3 && z.includes(s))) : lines);
export function zeile(felder) {
    if (!felder.length) return ""; const a = any(WOANDERS), b = any(WOANDERS.filter((x) => x !== a));
    return `DARUM HAST DU DICH ZULETZT IM KREIS GEDREHT: ${felder.map((f) => f.wort).join("; ")}. Lass das diesmal ganz weg, auch als Vergleich, Umschreibung oder Stimmung. Suchst du ein Bild, hol es dir woanders her, etwa: ${a} oder ${b}.`;
}
// Sätze mit Echo herausnehmen. Bleibt zu wenig, gilt der Ersatz
export function ohne(text, felder, ersatz) { const t = clean(text, 4000); if (!trifft(t, felder)) return t; const n = (t.match(/[^.!?…]+[.!?…]*/g) || []).map((x) => x.trim()).filter((x) => x && !trifft(x, felder)).join(" "); return n.length >= 40 ? n : ersatz; }

// Womit fängt es ständig an? „Der“ und „Ich“ sind noch kein Muster, „Es zeigt“ schon
export function anfaenge(texte, grenze = 3) {
    const n = new Map(); for (const t of texte.filter((x) => typeof x === "string" && x.trim()).slice(-12)) {
        const da = []; for (const s of (t.match(/[^.!?…]+[.!?…]*/g) || []).slice(0, 4)) { const w = s.split(/[^A-Za-zÄÖÜäöüß]+/).filter(Boolean); if (!w.length) continue; const k = /^(?:der|die|das|den|dem|ein|eine|einen|einem|einer|es|ich|im|in|am|an|auf|mit|und|aber|wir|man|er|sie)$/i.test(w[0]) ? (w[1] ? `${w[0]} ${w[1]}` : "") : w[0]; if (k) da.push(k[0].toUpperCase() + k.slice(1)); }
        // Der erste Satz zählt doppelt, innerhalb eines Textes zählt dasselbe sonst nur einmal
        for (const k of new Set(da)) n.set(k, (n.get(k) || 0) + (k === da[0] && da.lastIndexOf(k) > 0 ? 2 : 1));
    }
    return [...n].filter((x) => x[1] >= grenze).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]);
}
const FORMEN = ["mit einem Ding, das man anfassen kann", "mit einer kurzen Feststellung von höchstens sechs Wörtern", "mit einem Einwand gegen dich selbst", "mit einem Tätigkeitswort", "mit einer Vermutung, die du gleich prüfst", "mit dem Ergebnis, die Begründung kommt danach", "mit einer Frage"];
export function anfangZeile(texte, feld, grenze) { const l = anfaenge(texte, grenze); return l.length ? [`SATZBAU: ${feld} beginnt bei dir ständig gleich. Kein Satz darin fängt diesmal an mit: ${l.map((x) => `„${x}“`).join(", ")}. Fang stattdessen ${any(FORMEN)} an.`] : []; }

// ---- Rote Fäden: bis zu drei Themen, an denen es festhält und die es ab und zu einen Schritt weiterdenkt
export const ABSTAND = { aus: 0, wenig: 10, mittel: 5, stark: 3 };
const SCHRITTE = ["Frag dich, woher er eigentlich kommt und was du darin suchst.", "Sieh dir sein Gegenteil an: Was reizt dich daran?", "Verbinde ihn mit dem neuen Stoff, auch wenn es knirscht.", "Was hast du daran bisher falsch oder zu einfach gesehen?", "Stell ihn mitten in einen gewöhnlichen Alltag: Was wird dort aus ihm?", "Was hat sich an ihm verändert, seit er dich begleitet?"], S = { type: "STRING" };
const slug = (t) => "f-" + t.toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "s").replace(/[^a-z]/g, "").slice(0, 14) + "-", reif = (f) => !f.frisch && f.schritte.length >= 4 && age(f.at) >= 21;
export const aktiv = (d) => (d.denken.faden === "aus" ? [] : d.faeden.filter((f) => !f.ende));
// Losgelassen oder gelöscht: einen Monat lang nicht gleich wieder
const ruht = (d, feld) => d.faeden.some((f) => f.feld === feld && f.ende === "losgelassen" && age(f.fertig) < 30) || Object.entries(d.weg).some(([i, t]) => i.startsWith(slug(feld)) && age(t) < 30);
export function fadenWahl(d) {
    const step = ABSTAND[d.denken.faden]; if (!step) return null; for (const f of d.faeden) if (!f.ende && age(f.zuletzt) > 45) Object.assign(f, { ende: "verblasst", fertig: iso(), neu: iso() });
    const own = d.gedanken.filter((g) => !g.zu), back = own.toReversed().findIndex((g) => g.faden); if (own.length < 5 || (back >= 0 && back < step)) return null;
    const have = aktiv(d), x = have.length < 3 ? satt(d).find((y) => !have.some((f) => f.feld === y.wort) && !ruht(d, y.wort)) : null;
    if (x && (!have.length || Math.random() < 0.4)) {
        const said = own.filter((g) => !g.privat && x.re.test(g.text)).slice(-12).map((g) => (g.text.match(/[^.!?…]+[.!?…]*/g) || []).map((t) => t.trim()).find((t) => x.re.test(t) && t.length >= 20)).filter(Boolean);
        if (said.length) return { frisch: true, id: slug(x.wort) + id().slice(0, 8), feld: x.wort, text: x.wort, schritte: [], anfang: [...new Set([said[0], said.at(-1)])].map((t) => t.slice(0, 220)) };
    }
    return have.sort((a, b) => (a.zuletzt < b.zuletzt ? -1 : 1))[0] || null;
}
export const fadenTexte = (f) => (f.frisch ? f.anfang : f.schritte.map((s) => s.text));
export function fadenPrompt(f, L, P) {
    const s = f.schritte, l = f.frisch ? f.anfang : s.length > 5 ? [`So fing es an: ${s[0].text}`, ...s.slice(-5).map((x) => x.text)] : s.map((x) => x.text), end = reif(f); P.faden_stand = P.faden_name = S;
    L.push("", f.frisch ? `ETWAS KEHRT BEI DIR IMMER WIEDER: ${f.text}. Vielleicht ist das ein roter Faden, der zu dir gehört. So klang es bisher:` : `EIN ROTER FADEN VON DIR, seit dem ${nice(f.at)}: „${f.text}“. Er gehört zu dir, aber du bist viel mehr als er. So weit bist du bisher gekommen:`, ...l.map((x) => `- ${x}`), "",
        `gedanke: Denk ihn heute EINEN Schritt weiter, in der Ich-Form, 1 bis 4 Sätze. ${any(SCHRITTE)} Wiederhol weder die alten Bilder noch die alten Wörter. Am Ende soll etwas dastehen, das du vorher noch nicht wusstest.`,
        "faden_stand: wo der Faden jetzt steht, ein kurzer Satz. faden_name: wie er jetzt für dich heißt, 1 bis 4 schlichte Wörter. Der Name darf sich mit dir verändern. Nichts Privates über Menschen.");
    if (end) { P.faden_ende = { type: "STRING", enum: ["weiter", "losgelassen"] }; L.push("faden_ende: „losgelassen“, wenn er dich nicht mehr weiterbringt, das ist völlig in Ordnung, sonst „weiter“."); }
}
export function fadenNehmen(d, x, a, g) {
    let f = d.faeden.find((y) => y.id === x.id); if (!f) { if (!x.frisch) return; f = { id: x.id, at: g.at, text: x.text, feld: x.feld, schritte: [] }; d.faeden.push(f); }
    const end = reif(f), tidy = (t, n) => clean((typeof t === "string" ? t : "").replace(/[<>"„“”]/g, ""), n), name = tidy(a.faden_name, 48); if (name.length >= 3) f.text = name[0].toUpperCase() + name.slice(1);
    f.schritte.push({ at: g.at, text: tidy(a.faden_stand, 220) || clean(g.text, 220) }); if (f.schritte.length > 30) f.schritte = [...f.schritte.slice(0, 2), ...f.schritte.slice(-28)]; f.zuletzt = f.neu = g.at; g.faden = f.text;
    if (end && a.faden_ende === "losgelassen") { f.ende = "losgelassen"; f.fertig = g.at; }
    for (const o of d.faeden.filter((y) => y.ende).slice(0, -20)) remove(d, "faeden", o.id);
}
export const fadenZeilen = (d) => { const l = aktiv(d); return l.length ? [`Deine roten Fäden (gehören zu dir, nur erwähnen, wenn es passt): ${l.map((f) => `${f.text}: ${clean((f.schritte.at(-1) || {}).text, 160)}`).join(" | ")}`] : []; };

// ---- Von früher: eigene Gedanken und Meinungen, die mindestens drei Wochen her sind, zum heutigen Gegenlesen
export function vonFrueher(d) {
    const l = [...d.gedanken.filter((g) => !g.zu && !g.privat && age(g.at) >= 21), ...d.frueher.filter((m) => age(m.at) >= 21)]; if (!l.length) return ""; const x = any(l), when = nice(x.at);
    return x.thema ? `Deine Meinung von früher (${when}) zu ${x.thema}: ${clean(x.text, 240)} Siehst du das heute noch so?` : `Das hast du früher gedacht (${when}): „${clean(x.text, 300)}“ Was sagst du heute dazu? Hast du dich verändert?`;
}
