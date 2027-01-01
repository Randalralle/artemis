// Damit Artemis Fragen zu deinen Daten beantworten kann: Es nennt Bereich, Wörter und Zeitraum, das Gerät sucht und rechnet.
// An die KI geht nur, was dazu passt. Was im Profil nicht freigegeben ist, bleibt gesperrt.
import { clean } from "./data.js";
import { NAMES, euro, months, profile, today, valueText } from "./areas.js";
import { alles, WORT } from "./schau.js";
import { amount, extra, fits, nameOf } from "./einkauf.js";
const cent = (n) => Math.round(n * 100) / 100, plain = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss"), local = (iso) => new Date(iso).toLocaleDateString("sv-SE"), nice = (t) => (t ? new Date(t + "T12:00").toLocaleDateString("de-DE", { day: "numeric", month: "numeric", year: "numeric" }) : "ohne Datum");
const STOP = new Set("der die das den dem ein eine einen und oder von vom bei beim im in am an zu mit für alle alles ausgaben ausgegeben ausgabe summe kosten kostet preis preise einkauf einkäufe kassenzettel bon bons letzte letzten letzter".split(" "));
export const worte = (t) => clean(t, 200).split(/[\s,;|/]+/).map((x) => x.replace(/[^\p{L}\p{N}-]/gu, "")).filter((x) => x.length > 1 && !STOP.has(x.toLowerCase()));
// „2026-11-01 bis 2026-11-30“, „2026-11“, „2026“ oder ein Tag
export function zeitraum(t) {
    const l = [...String(t || "").matchAll(/\b(20\d\d)(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?/g)]; if (!l.length) return null;
    const von = (m) => `${m[1]}-${m[2] || "01"}-${m[3] || "01"}`, bis = (m) => (m[3] ? von(m) : m[2] ? `${m[1]}-${m[2]}-${String(new Date(Number(m[1]), Number(m[2]), 0).getDate()).padStart(2, "0")}` : `${m[1]}-12-31`), a = l[0], b = l[1], [x, y] = [von(a), b ? bis(b) : /^\s*(?:ab|seit)\b/i.test(t) ? "9999-12-31" : bis(a)]; return x <= y ? { von: x, bis: y } : { von: von(b), bis: bis(a) };
}
const hat = (text, w) => plain(text).includes(plain(w)), within = (t, z) => !z || (t && t >= z.von && t <= z.bis), when = (z) => (z ? ` vom ${nice(z.von)} bis ${z.bis === "9999-12-31" ? "heute" : nice(z.bis)}` : "");

// Kassenzettel: gerechnet wird hier, nicht in der KI
export function bons(d, w, z) {
    const all = d.belege.filter((b) => b.am).sort((a, b) => (a.am < b.am ? 1 : -1)); if (!all.length) return "Es sind noch keine Kassenzettel eingescannt.";
    const laden = w.filter((x) => all.some((b) => hat(b.text, x))), was = w.filter((x) => !laden.includes(x)), l = all.filter((b) => within(b.am, z) && (!laden.length || laden.some((x) => hat(b.text, x)))), stand = `Kassenzettel gibt es vom ${nice(all.at(-1).am)} bis ${nice(all[0].am)}, was nicht eingescannt wurde, fehlt.`;
    if (!l.length) return `Kein Kassenzettel${laden.length ? ` von ${laden.join(", ")}` : ""}${when(z)}. ${stand}`;
    const out = [stand], je = (m, k, n) => m.set(k, cent((m.get(k) || 0) + n)), list = (m, n = 25) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k}: ${euro(v)}`).join("; ");
    if (was.length) {
        const name = was.join(" "), t = l.flatMap((b) => b.posten.filter((p) => !extra(p.n) && [nameOf(p), p.n].some((n) => fits(n, name) || was.every((x) => hat(n, x)))).map((p) => ({ b, p }))), sum = new Map(); if (!t.length) return `„${name}“ steht auf keinem Kassenzettel${when(z)}. ${stand}`; for (const x of t) je(sum, x.b.text, x.p.preis);
        out.push(`„${name}“${laden.length ? ` bei ${laden.join(", ")}` : ""}${when(z)}: ${t.length} Mal gekauft, zusammen ${euro(cent(t.reduce((s, x) => s + x.p.preis, 0)))}.`, `Nach Laden: ${list(sum)}`, "Einzeln, das Neueste zuerst (Preis der ganzen Zeile auf dem Bon):", ...t.slice(0, 30).map((x) => { const q = amount(x.p.menge); return `- ${nice(x.b.am)} ${x.b.text}: ${x.p.n}${x.p.menge ? `, ${x.p.menge}` : ""}, ${euro(x.p.preis)}${q.n !== 1 && q.n > 0 ? ` (${euro(cent(x.p.preis / q.n))} je ${q.u === "st" ? "Stück" : q.u})` : ""}`; }));
        if (t.length > 30) out.push(`und ${t.length - 30} ältere`); return out.join("\n");
    }
    const sum = new Map(), art = new Map(); for (const b of l) { je(sum, b.text, b.summe); for (const p of b.posten) if (!extra(p.n)) je(art, nameOf(p), p.preis); }
    out.push(`${laden.length ? `Bei ${laden.join(", ")}` : "Alle Läden"}${when(z)}: ${l.length === 1 ? "ein Einkauf" : `${l.length} Einkäufe`}, zusammen ${euro(cent(l.reduce((s, b) => s + b.summe, 0)))}, im Schnitt ${euro(cent(l.reduce((s, b) => s + b.summe, 0) / l.length))}.`, `Nach Laden: ${list(sum)}`, `Nach Monat: ${months(l, 24).map(([m, n]) => `${m}: ${euro(n)}`).join("; ")}`, `Wofür am meisten: ${list(art)}`, "Einkäufe, der neueste zuerst:", ...l.slice(0, 25).map((b) => `- ${nice(b.am)} ${b.text}: ${euro(b.summe)}`));
    if (l.length <= 3) out.push(...l.map((b) => `Posten vom ${nice(b.am)}: ${b.posten.map((p) => `${p.n}${p.menge ? ` ${p.menge}` : ""} ${euro(p.preis)}`).join("; ")}`)); return out.join("\n");
}
function werte(d, w, z) {
    const l = d.werte.filter((x) => within(x.am, z) && (!w.length || w.some((y) => hat(x.text, y)))).sort((a, b) => (a.am < b.am ? 1 : -1)); if (!l.length) return "Dazu gibt es keine Werte.";
    return Object.entries(Object.groupBy ? Object.groupBy(l, (x) => x.text) : l.reduce((m, x) => { (m[x.text] = m[x.text] || []).push(x); return m; }, {})).map(([n, x]) => { const v = x.map((y) => y.wert), e = x[0].einheit, f = (q) => valueText({ wert: Math.round(q * 10) / 10, einheit: e }); return `${n}: ${x.length} Einträge, Durchschnitt ${f(v.reduce((s, y) => s + y, 0) / v.length)}, niedrigster ${f(Math.min(...v))}, höchster ${f(Math.max(...v))}. Zuletzt: ${x.slice(0, 20).map((y) => `${nice(y.am)} ${valueText(y)}${y.notiz ? ` (${y.notiz})` : ""}`).join("; ")}`; }).join("\n");
}
// Name und Kontakt aus dem Job-Profil bleiben auf dem Gerät, auch wenn sie im Anschreiben stehen
const ohne = (d, t) => { let s = t; const p = profile(d, "job"); for (const x of [p.name, ...String(p.kontakt || "").split(/[\n,;]+/)]) if (x && x.trim().length > 3) s = s.split(x.trim()).join("[…]"); return s; };
const E = (am, text, lang = "") => ({ am, text, lang }), tag = (x) => x.am || local(x.at), J = (l) => l.filter(Boolean).join(", ");
// Bereich: [Wörter, an denen man ihn erkennt, welche Freigabe gilt, Einträge]
const B = {
    bons: [/bon|kassen|ausgab|preis|beleg/, "alltag", null],
    vorrat: [/vorrat|haushalt|schrank/, "alltag", (d) => d.vorrat.map((v) => E("", J([v.text, v.menge, v.bis ? `haltbar bis ${nice(v.bis)}` : "", `seit ${nice(v.am)}`])))],
    einkauf: [/einkauf|zettel/, "alltag", (d) => [...d.einkauf.map((e) => E("", `auf dem Zettel: ${J([e.text, e.menge, e.ab ? "abgehakt" : ""])}`)), ...d.einkaeufe.map((e) => E(e.am, `Einkauf${e.text ? ` bei ${e.text}` : ""}: ${e.posten.map((p) => p.n + (p.ab ? "" : " (nicht bekommen)")).join(", ")}`))]],
    gerichte: [/gericht|rezept|men[uü]|koch/, "alltag", (d) => [...d.menues.map((m) => E(m.am, `${m.text} (${m.stand}${m.minuten ? `, ${m.minuten} Minuten` : ""}${m.portionen ? `, ${m.portionen}` : ""})`, `Zutaten: ${m.zutaten.map((x) => `${x.menge} ${x.n}`.trim()).join(", ")}. Zubereitung: ${m.schritte.join(" ")}`)), ...d.plaene.filter((p) => p.art === "rezept").map((p) => E("", `Gemerktes Rezept: ${p.titel}`, p.text))]],
    aufgaben: [/aufgab|todo/, "alltag", (d) => d.todos.map((t) => E(t.am, `${t.text} (${t.fertig ? "erledigt" : "offen"})`))],
    ausfluege: [/ausfl|freizeit/, "freizeit", (d) => d.ausfluege.map((a) => E("", J([a.text, a.was, a.wann, a.ort, a.preis])))],
    bewerbungen: [/bewerb|stelle|job|lebenslauf/, "job", (d) => [...d.stellen.map((s) => E(tag(s), `${J([s.text, s.firma, s.ort])}, Stand: ${s.stand}${s.notiz ? `. Notiz: ${s.notiz}` : ""}`, ohne(d, `${s.passt ? `Passt: ${s.passt} ` : ""}${s.fehlt ? `Fehlt: ${s.fehlt} ` : ""}${s.check ? `Über die Firma: ${s.check.ueber} ` : ""}${s.anzeige ? `Anzeige: ${s.anzeige.slice(0, 2500)} ` : ""}${s.brief ? `Anschreiben: ${s.brief}` : ""}`))), ...d.plaene.filter((p) => p.art === "lebenslauf").map((p) => E("", "Lebenslauf", ohne(d, p.text)))]],
    werte: [/wert|gesund|gewicht|schlaf|fitness/, "gesund", null],
    plaene: [/plan|pl[aä]n|training|essen/, "gesund", (d) => d.plaene.filter((p) => ["training", "essen"].includes(p.art)).map((p) => E(local(p.at), p.titel, p.text))],
    tagebuch: [/tagebuch|stimmung/, "seele", (d) => d.tagebuch.map((t) => E(local(t.at), `Stimmung ${t.wert} von 5${t.text ? `: ${t.text}` : ""}`))],
    erinnerungen: [/erinner|ged[aä]chtnis/, "", (d) => d.erinnerungen.map((m) => E(local(m.at), m.text))],
    gespraech: [/gespr|chat|gesagt/, "", (d) => d.gespraech.map((m) => E(local(m.at), `${m.who === "du" ? "Dein Mensch" : "Du"}: ${clean(m.text, 500)}`))],
    gedanken: [/gedank|traum|tr[aä]um|gelernt|meinung/, "", (d) => [...d.gedanken.map((g) => E(local(g.at), `Gedanke: ${clean(g.text, 400)}`)), ...d.traeume.map((g) => E(local(g.at), `Traum: ${clean(g.text, 600)}`)), ...d.gelernt.map((g) => E(local(g.at), `Gelernt, ${g.thema}: ${g.text}`)), ...d.meinungen.map((g) => E(local(g.at), `Meinung, ${g.thema}: ${g.text}`))]],
    eigenes: [/eigen|bild|gem[aä]l|symbol|moment|spr[uü]ch|gespielt|verbind|frage/, "", (d) => alles(d, ["symbol", "bild", "gespraech", "frage", "moment", "spruch", "lied", "spiel", "verbindung"]).map((e) => E(local(e.at), `${WORT[e.art]}${e.name ? ` ${e.name}` : ""}: ${clean(e.text, 400)}`))],
    musik: [/musik|lied|geh[oö]rt/, "", (d) => d.gehoert.map((g) => E(local(g.at), J([g.text, g.wer])))]
};
const AGENT = { job: "job", event: "freizeit" };
export const BEREICHE = [...Object.keys(B), "treffer", "alles"];
const locked = (k) => `Gesperrt: Der Bereich ${NAMES[k]} ist für das normale Gespräch nicht freigegeben. Dein Mensch kann das unter Helfer, ${NAMES[k]}, Profil mit „Auch im normalen Gespräch davon wissen“ einschalten.`;
function suche(l, w, z, viele = 40) {
    const p = l.filter((x) => within(x.am, z)), voll = (x) => `${x.text} ${x.lang}`, r = w.length ? p.filter((x) => w.every((y) => hat(voll(x), y))) : p, hit = r.length || w.length < 2 ? r : p.filter((x) => w.some((y) => hat(voll(x), y))); if (!hit.length) return "";
    const s = hit.slice().sort((a, b) => (a.am < b.am ? 1 : a.am > b.am ? -1 : 0)), n = s.length; return [`${n} ${n === 1 ? "Eintrag" : "Einträge"}${n > viele ? `, die neuesten ${viele}` : ""}:`, ...s.slice(0, viele).map((x) => `- ${x.am ? `${nice(x.am)}: ` : ""}${x.text}${x.lang && n <= 3 ? `\n  ${clean(x.lang, Math.floor(6000 / n))}` : ""}`)].join("\n");
}
export function nachschlagen(d, cfg, text, zeit = "") {
    const m = /^\s*([\p{L}]+)\s*(?::\s*(.*))?$/su.exec(String(text || "")), wort = plain(m ? m[1] : "").replace(/ae/g, "a"), rest = m && m[2] !== undefined ? m[2] : "", z = zeitraum(zeit) || zeitraum(rest), w = worte(rest.replace(/\b20\d\d(-\d\d){0,2}\b/g, " ").replace(/\bbis\b/g, " "));
    const kopf = `Heute ist ${nice(today())}. Die Zahlen hat das Gerät gerechnet, übernimm sie genau.\n`, frei = (k) => !k || cfg[k].wissen, treffer = () => d.agenten.filter((a) => frei(AGENT[a.art] || "alltag")).flatMap((a) => a.treffer.map((t) => E(local(t.at), `${a.text}: ${J([t.t, t.wer, t.ort, t.preis, t.info])}`)));
    const k = Object.keys(B).find((x) => plain(x) === wort) || (/treffer|agent/.test(wort) ? "treffer" : wort === "alles" ? "alles" : Object.keys(B).find((x) => B[x][0].test(wort)));
    if (k === "treffer") return kopf + (suche(treffer(), w, z) || "Dazu haben die Agenten nichts gefunden.");
    if (k && k !== "alles") { if (!frei(B[k][1])) return locked(B[k][1]); return kopf + (k === "bons" ? bons(d, w, z) : k === "werte" ? werte(d, w, z) : suche(B[k][2](d), w, z) || `Dazu steht unter ${k} nichts${when(z)}.`); }
    // Überall suchen, dafür braucht es ein Wort. Was gesperrt ist, wird nur genannt
    const ww = k ? w : worte(text); if (!ww.length) return `Nenne einen Bereich: ${BEREICHE.join(", ")}.`; const out = []; for (const x of Object.keys(B)) { if (!frei(B[x][1])) continue; const r = x === "bons" ? (d.belege.length ? bons(d, ww, z) : "") : x === "werte" ? "" : suche(B[x][2](d).map((y) => ({ ...y, lang: "" })), ww, z, 8); if (r && !/^(?:„|Kein )/.test(r)) out.push(`${x.toUpperCase()}\n${r.slice(0, 1800)}`); }
    const t = suche(treffer(), ww, z, 8); if (t) out.push(`TREFFER DER AGENTEN\n${t}`); const zu = Object.keys(NAMES).filter((x) => !cfg[x].wissen); return kopf + (out.join("\n\n") || "Dazu ist nichts gespeichert.") + (zu.length ? `\n\nNicht durchsucht, weil nicht freigegeben: ${zu.map((x) => NAMES[x]).join(", ")}.` : "");
}
export const NACHSEHEN = "in den gespeicherten Daten deines Menschen nachschlagen, immer wenn er nach etwas fragt, das oben nicht steht: Ausgaben, Preise, frühere Einkäufe, Rezepte, Bewerbungen, ältere Gespräche und so weiter. aktion_text = „Bereich: Suchwörter“, Suchwörter nur wenn nötig und kurz, etwa „bons: Kaufland“, „bons: Butter“, „gerichte: Lasagne“, „bewerbungen: Lagerist“, „gespraech: Urlaub“. Bereiche: " + BEREICHE.join(", ") + ". aktion_zeit = Zeitraum als „2026-11-01 bis 2026-11-30“, sonst leer. Ist unklar, wo es steht: „alles: Suchwort“. Auch dein eigenes Gedächtnis liegt dort: gedanken (alte Gedanken, Träume, Gelerntes, Meinungen) und eigenes (deine Symbole, Bilder, gemeinsame Momente, Gespräche darüber, Spielerlebnisse), etwa „eigenes: Meer“. Sieh dort nach, wenn jemand fragt, ob du dich erinnerst, und behaupte nie, du hättest kein Gedächtnis. Rechne nichts selbst, was dort schon gerechnet steht.";
