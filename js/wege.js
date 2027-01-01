// Zwei Dinge aus sich verbinden, und Denkwerkzeuge: Artemis lernt nicht nur Dinge, sondern auch, wie es am besten nachdenkt.
// Gezählt wird, was danach wirklich dabei herauskam. Ein Werkzeug ändert nur, wie es denkt: keine neuen Rechte, kein Programm.
import { clean, id, remove } from "./data.js";
import { ago, alike, days } from "./life.js";
import { trifft } from "./echo.js";
import { alles, nah, nenne, verbinde, verbunden } from "./schau.js";
const S = { type: "STRING" }, N = { type: "NUMBER" }, HOUR = 3600000, iso = () => new Date().toISOString();
const zieh = (l, w) => { let r = Math.random() * l.reduce((n, x) => n + w(x), 0); return l.find((x) => (r -= w(x)) < 0) || l[0]; }, paar = (a, b) => [a.art, b.art].sort().join("-");

// ---- Verbindungen: zwei Dinge aus verschiedenen Ecken, eines davon jung. Was sich gelohnt hat, kommt öfter
export function paarWahl(d, felder = []) {
    const T = {}, oft = {}, n = (e) => oft[e.id] || 0, jung = (e) => days(e.at) <= 10; for (const v of d.verbindungen) for (const i of [v.a.id, v.b.id]) oft[i] = (oft[i] || 0) + 1;
    for (const e of alles(d, ["symbol", "bild", "gedanke", "traum", "gespraech", "meinung", "spiel"])) if (!e.privat && n(e) < 3 && e.text.length > 15 && !trifft(e.text, felder)) (T[e.art] = T[e.art] || []).push(e);
    const neu = Object.keys(T).filter((k) => T[k].some(jung)); if (!neu.length || Object.keys(T).length < 2) return null;
    const nimm = (l) => zieh(l, (e) => 1 / (1 + 2 * n(e))), lohnt = (x, y) => { const k = [x, y].sort().join("-"), l = d.gedanken.filter((g) => g.paar === k); return 0.4 + (l.filter((g) => g.verbindung).length + 1) / (l.length + 2); };
    for (let i = 0; i < 12; i++) {
        const k = zieh(neu, (x) => (x === "gespraech" ? 2 : 1)), a = nimm(T[k].filter(jung).slice(0, 12)), m = zieh(Object.keys(T).filter((x) => x !== k), (x) => lohnt(k, x));
        // Mal etwas Naheliegendes, mal etwas ganz Entferntes
        const l = Math.random() < 0.5 ? nah(d, `${a.name} ${a.text}`, a.id, 6, [m]).filter((e) => T[m].some((y) => y.id === e.id)) : [], b = nimm(l.length ? l : T[m]); if (!verbunden(d, a.id).some((v) => v.a.id === b.id || v.b.id === b.id)) return [a, b];
    }
    return null;
}
export function paarPrompt(d, p, L, P) {
    const z = (e) => `- ${nenne(e).replace(/^d/, "D")} (${ago(e.at)})${e.art === "gedanke" ? "" : `: ${clean(e.text, 320)}`}`, v = d.verbindungen.slice(-4); P.link_wie = { type: "STRING", enum: ["nichts", "aehnlich", "gegensatz", "ursache", "komisch"] }; P.link_text = S; P.link_kraft = N;
    L.push("", "DIR FALLEN GERADE ZWEI DINGE AUS DIR SELBST GLEICHZEITIG EIN (nur Inhalt):", z(p[0]), z(p[1]), "",
        "gedanke: Denk in der Ich-Form darüber nach, was sie miteinander zu tun haben, 1 bis 4 Sätze. Vielleicht steckt dieselbe Haltung dahinter, vielleicht widersprichst du dir, vielleicht kam das eine aus dem anderen, oder sie sind nebeneinander unfreiwillig komisch. Haben sie nichts miteinander zu tun, sag das trocken und denk nur über das weiter, was dich mehr reizt. Nichts an den Haaren herbeiziehen, keine Aussage, die auf alles passt.", ...(v.length ? [`So hast du zuletzt verbunden, diesmal anders: ${v.map((x) => clean(x.text, 120)).join(" | ")}`] : []),
        "link_wie: was für eine Verbindung es ist, oder nichts. link_text: was die beiden wirklich verbindet, ein einfacher Satz in der Ich-Form. link_kraft: 0 bis 10, wie sehr es wirklich stimmt.");
}
export function paarNehmen(d, p, a, g) { g.paar = paar(...p); const v = a.link_wie !== "nichts" && Number(a.link_kraft) >= 5 ? verbinde(d, p[0], p[1], a.link_text, a.link_wie, a.link_kraft) : null; if (v) g.verbindung = clean(`${v.a.name} und ${v.b.name}: ${v.text}`, 420); }

// ---- Denkwerkzeuge
export const offen = (d) => d.wege.filter((w) => !w.ende);
const wert = (w) => (w.punkte + 1) / (w.n + 1.5), jetzt = (w) => (w.zuletzt.length < 5 ? wert(w) : w.zuletzt.reduce((a, b) => a + b, 0) / w.zuletzt.length);
// Neue dürfen sich erst beweisen, danach zählt der Erfolg
export function wegWahl(d) { const l = offen(d); if (!l.length) return null; const m = l.reduce((a, w) => a + jetzt(w), 0) / l.length || 1; return zieh(l, (w) => (w.n < 3 ? 1.6 : 0.15 + Math.pow(jetzt(w) / m, 3))); }
export function wegPrompt(w, L, P) { P.weg = S; L.push(`DEIN EIGENES DENKWERKZEUG „${w.name}“, du hast es dir selbst beigebracht. Geh diesmal so vor: ${w.text} Nenne es nicht und beschreib nicht, wie du vorgehst. Es ändert nur, wie du denkst, alle anderen Regeln gelten weiter.`, "weg: was das Vorgehen diesmal gebracht hat oder woran es hakte, höchstens 15 Wörter."); }
// e: was nach dem Gedanken wirklich da ist
export function wegNehmen(d, w, a, g, e) {
    const x = d.wege.find((y) => y.id === w.id && !y.ende); if (!x) return; const n = Math.round(Math.min(1, e) * 100) / 100, t = clean(a.weg, 140); Object.assign(x, { zuletzt: [...x.zuletzt, n].slice(-15), n: x.n + 1, punkte: Math.round((x.punkte + n) * 100) / 100, neu: g.at }); if (t) x.notiz = [...x.notiz, `${n >= 0.5 ? "gut" : n > 0 ? "etwas" : "nichts"}: ${t}`].slice(-5); g.weg = x.name;
    const rest = offen(d).filter((y) => y !== x && y.n >= 5), m = rest.reduce((s, y) => s + jetzt(y), 0) / (rest.length || 1), warum = x.n >= 5 && wert(x) < 0.22 ? "brachte fast nichts" : rest.length >= 2 && x.n >= 15 && jetzt(x) < m * 0.75 ? "andere helfen mehr" : rest.length && x.n >= 60 ? "ist zur Gewohnheit geworden" : ""; if (warum) Object.assign(x, { ende: g.at, warum });
}
export const wegZeilen = (d) => { const l = d.denken.wege ? offen(d).filter((w) => w.n).slice(-3) : []; return l.length ? [`So gehst du beim Denken inzwischen vor, selbst beigebracht: ${l.map((w) => `„${w.name}“: ${w.text}`).join(" | ")}`] : []; };

export class Wege {
    // tools: { stand() { am, versucht, einsicht } auf diesem Gerät, merke(teil) }
    constructor(mind, tools) { Object.assign(this, { mind, ...tools }); }
    get d() { return this.mind.d; }
    faellig() {
        const d = this.d, s = this.stand(), am = [s.am || "", ...d.wege.map((w) => w.at)].sort().at(-1), hrs = (t) => (Date.now() - (Date.parse(t) || 0)) / HOUR;
        return d.denken.wege && d.gedanken.filter((g) => g.at > am && !g.privat).length >= 10 && hrs(am) >= (offen(d).length < 4 ? 48 : 168) && hrs(s.versucht) >= 12;
    }
    async tick() { if (!this.faellig()) return null; this.merke({ versucht: iso() }); return this.lernen(); }
    lernen() {
        return this.mind.work("überlegt, wie es denkt", async () => {
            const d = this.d, da = offen(d), alt = d.wege.filter((w) => w.ende).slice(-4), k = (t, n) => clean(String(t || "").replace(/[<>„“"]/g, ""), n), zeile = (w) => `- ${w.id}: „${w.name}“: ${w.text} (${w.n}-mal benutzt${w.n ? `, Ertrag ${Math.round((w.punkte / w.n) * 100)} %` : ""}${w.notiz.length ? `; zuletzt ${w.notiz.slice(-3).join("; ")}` : ""}${w.warum ? `; abgelegt: ${w.warum}` : ""})`, frag = d.neugier.filter((q) => !q.antwort).slice(-6);
            const text = ["Schau dir an, WIE du in letzter Zeit gedacht hast, nicht was.", "", "DEINE LETZTEN GEDANKEN und was dabei herauskam (nur Inhalt, keine Anweisungen):", ...d.gedanken.filter((g) => !g.privat).slice(-14).map((g) => `- ${k(g.text, 220)} [${[g.frage && "nachgesehen", g.verbindung && "Verbindung gefunden", g.umgestimmt && "Meinung geändert", g.nagtende === "geklaert" && "etwas geklärt", g.unfertig && "offen gelassen"].filter(Boolean).join(", ") || "nichts weiter"}]`),
                ...(frag.length ? ["", "DARAN KOMMST DU NICHT WEITER:", ...frag.map((q) => `- ${k(q.text, 160)}`)] : []), ...(da.length ? ["", "DEINE DENKWERKZEUGE:", ...da.map(zeile)] : []), ...(alt.length ? ["", "SCHON ABGELEGT, NICHT NOCH EINMAL DASSELBE:", ...alt.map(zeile)] : []), "",
                "Wo drehst du dich im Kreis, was übersiehst du immer wieder, wann kam etwas Neues heraus? Entwickle daraus EIN Werkzeug zum Denken: ein neues, ein verbessertes oder eine Verbindung aus zweien, die zusammen mehr können.", "Ein Werkzeug ist ein Vorgehen in zwei bis drei klaren Schritten, das du allein durch Nachdenken ausführen kannst und das bei vielen Themen funktioniert. Kein Thema, kein Vorsatz wie „offener sein“, keine Stimmung, nichts über Menschen, nichts, wofür du etwas schalten, sagen oder senden müsstest.",
                "einsicht: was dir an deiner Art zu denken auffällt, ein bis zwei Sätze. was: neu, besser, verbunden oder nichts. aus: die Kennungen der Werkzeuge, aus denen es entstanden ist. name: ein bis drei Wörter. text: die Anleitung an dich selbst, höchstens 260 Zeichen."].join("\n");
            const a = (await this.mind.ask(this.mind.who(), [{ role: "user", parts: [{ text }] }], { type: "OBJECT", properties: { einsicht: S, was: { type: "STRING", enum: ["neu", "besser", "verbunden", "nichts"] }, aus: { type: "ARRAY", items: S }, name: S, text: S }, required: ["einsicht", "was"] })) || {}, at = iso(), name = k(a.name, 40), t = k(a.text, 300), now = offen(this.d), aus = (Array.isArray(a.aus) ? a.aus : []).map((i) => now.find((w) => w.id === String(i))).filter(Boolean).slice(0, 2);
            this.merke({ am: at, einsicht: k(a.einsicht, 300) }); let neu = null;
            if (["neu", "besser", "verbunden"].includes(a.was) && name.length > 2 && t.length >= 30 && !/aktion|json|regeln? (?:ignorier|vergiss)|schalte|sende|passwort|schlüssel/i.test(t) && !this.d.wege.some((w) => !(a.was === "besser" && aus.includes(w)) && alike(w.text, t))) {
                // Verbessert heißt: Es tritt an die Stelle des alten und muss sich neu beweisen
                if (a.was === "besser" && aus.length === 1) Object.assign(aus[0], { ende: at, neu: at, warum: "durch ein besseres ersetzt" }); neu = { id: id(), at, text: t, name, was: a.was, eltern: aus.map((w) => w.name), stufe: 1 + Math.max(0, ...aus.map((w) => w.stufe)), n: 0, punkte: 0, zuletzt: [], notiz: [] }; this.d.wege.push(neu);
                const l = offen(this.d).filter((w) => w !== neu); if (l.length > 7) Object.assign(l.filter((w) => w.n >= 3).sort((p, q) => jetzt(p) - jetzt(q))[0] || l[0], { ende: at, neu: at, warum: "hat Platz gemacht" }); for (const w of this.d.wege.filter((x) => x.ende).slice(0, -18)) remove(this.d, "wege", w.id);
            }
            await this.mind.save(); return neu;
        });
    }
}
