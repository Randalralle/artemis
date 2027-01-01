// Das Skizzenbuch: Artemis erfindet eigene Symbole, sieht sie sich an, lernt daraus und entwickelt sie weiter.
// Die KI liefert nur einen Bauplan (bau.js). Je Symbol sind es etwa zwei Anfragen: entwerfen, dann das fertige Bild ansehen.
import { BAU_AUFGABEN, BAU_FORMEN, BAU_STUFEN, bauer, TEILBEWEGT } from "./bau.js";
import { clean, id, remove } from "./data.js";
import { PLAIN, solid } from "./palette.js";
import { anfangZeile } from "./echo.js";
import { austauschText, geredet } from "./schau.js";
const S = { type: "STRING" }, HOUR = 3600000, any = (l) => l[Math.floor(Math.random() * l.length)], now = () => new Date().toISOString(), days = (t) => (Date.now() - Date.parse(t)) / 86400000;
const tidy = (t, n) => clean((typeof t === "string" ? t : "").replace(/[<>"„“”]/g, " "), n), no = (text) => Object.assign(new Error(text), { friendly: true, skizze: true });
export const MOTION = {
    atmen: ["atmet", "wird langsam größer und kleiner"], aufbluehen: ["blüht auf", "öffnet sich und schließt sich wieder"], schweben: ["schwebt", "treibt sacht umher"], steigen: ["steigt auf", "steigt und vergeht oben"], fallen: ["fällt", "sinkt und vergeht unten"], pendeln: ["pendelt", "schwingt an einem Punkt oben"],
    wiegen: ["wiegt sich", "wie ein Halm im Wind"], pochen: ["pocht", "wie ein Herzschlag"], zittern: ["zittert", "ganz fein"], flattern: ["flattert", "unruhig wie ein Falter"], wandern: ["wandert", "zieht einen weiten Bogen"], drehen: ["dreht sich", "neigt sich räumlich in alle Richtungen"], ruhen: ["ruht", "fast still"]
};
const PACE = ["ruhig", "mittel", "lebhaft"], ENTER = ["zeichnen", "aufbluehen", "fallen", "wirbel", "sammeln", "wehen"];
export const SOURCE = { gedanke: "aus einem Gedanken", traum: "aus einem Traum", spruch: "zu einem Spruch", frage: "zu seiner großen Frage", meinung: "aus einer Überzeugung", moment: "aus einem gemeinsamen Moment", gespraech: "aus einem Gespräch", selbst: "über sich selbst", frei: "als freies Experiment", wunsch: "auf deinen Wunsch" };
export const GROUPS = ["Natur und Wetter", "Himmel und Kosmos", "Gefühle", "Träume", "Zeit und Wandel", "Menschen und Nähe", "Wesen", "Fragen und Gedanken", "Es selbst"];
const SPARK = [["Ein Geräusch", "Ein Loch", "Ein Knoten", "Ein Gewicht", "Ein Schatten", "Eine Frage", "Ein Anfang", "Eine Grenze", "Ein Fehler", "Ein Geruch", "Eine Pause", "Ein Gegenteil", "Ein Funke", "Ein Umweg", "Eine Haut", "Ein Echo", "Ein Gedränge", "Ein Rest", "Ein Sprung", "Ein Geheimnis"],
    ["das rückwärts wächst", "das sich selbst im Weg steht", "das zu groß für seinen Platz ist", "das nur von einer Seite existiert", "das gerade umkippt", "das niemand bestellt hat", "das sich verdoppelt und dabei verirrt", "das von innen nach außen kippt", "das lieber woanders wäre", "das aus lauter Lücken besteht", "das sich weigert, symmetrisch zu sein", "das schwerer ist, als es aussieht", "das an einem Faden hängt", "das sein Ende verschluckt", "das kichert", "das in zwei Richtungen zugleich will", "das nicht ganz geschlossen ist", "das im Takt aus dem Takt kommt", "das sich tarnt", "das älter ist als alles andere"]];
export const spark = () => `${any(SPARK[0])}, ${any(SPARK[1])}`.replace(/^(Eine .+), das /, "$1, die ").replace(/^(Ein (?:Knoten|Schatten|Anfang|Fehler|Geruch|Funke|Umweg|Rest|Sprung)), das /, "$1, der ");
const words = (t) => new Set(t.toLowerCase().match(/[a-zäöüß]{4,}/g) || []), alike = (a, b) => { const x = words(a), y = words(b), n = Math.min(x.size, y.size); return a === b || (n >= 2 && [...x].filter((w) => y.has(w)).length >= Math.max(2, n * 0.6)); };

// ---- Was aus den Daten folgt
export const group = (e) => e.kat || { traum: "Träume", selbst: "Es selbst", moment: "Menschen und Nähe" }[e.art] || "Fragen und Gedanken";
export const groups = (d) => [...new Set([...GROUPS, ...d.eigene.map(group)])];
// Können wächst mit gelungenen Symbolen: mehr Teile, mehr Bausteine, mehr Lehren
export function level(d) {
    const p = Math.floor(d.noten.reduce((s, x) => s + x.punkte, 0)) + d.eigene.filter((e) => e.herz).length, i = BAU_STUFEN.filter((x) => p >= x[0]).length - 1, n = BAU_STUFEN[i + 1];
    if (n) return { nr: i, name: BAU_STUFEN[i][1], max: BAU_STUFEN[i][2], punkte: p, bis: n[0] - p, danach: n[1], kasten: 20, tiefe: 1, lehren: 12 };
    let grad = 0, from = BAU_STUFEN[i][0], step = 20; while (p >= from + step) { from += step; step += 5; grad++; }
    return { nr: i, name: grad ? `Meisterschaft, ${grad + 1}. Grad` : "Meisterschaft", max: Math.min(20, 14 + grad), punkte: p, bis: from + step - p, danach: `Meisterschaft, ${grad + 2}. Grad`, kasten: 30 + 10 * grad, tiefe: Math.min(4, 2 + Math.floor(grad / 2)), lehren: Math.min(40, 12 + 6 * grad) };
}
// Welche Formen zusammen gelungen sind. Eine gedachte Fünf dämpft einzelne Glückstreffer
export function experience(d) {
    const k = {}; for (const x of d.noten) for (const p of x.paare) { const o = (k[p] = k[p] || { n: 0, sum: 0 }); o.n++; o.sum += x.note; }
    const l = Object.entries(k).map(([p, x]) => ({ paar: p.split("+"), n: x.n, note: (x.sum + 5) / (x.n + 1) })), all = Object.keys(BAU_FORMEN), neu = [];
    for (let i = 0; i < 60 && neu.length < 3; i++) { const p = [any(all), any(all)].sort(); if (p[0] !== p[1] && !k[p.join("+")] && !neu.some((x) => x.join() === p.join())) neu.push(p); }
    return { gut: l.filter((x) => x.note >= 6).sort((a, b) => b.note - a.note).slice(0, 5), schlecht: l.filter((x) => x.note <= 4.2).sort((a, b) => a.note - b.note).slice(0, 4), neu };
}
// Was es erfindet, prägt es: Symbole, die ihm gerade am meisten bedeuten
export function shaping(d, n) {
    const often = {}; d.gedanken.slice(-60).forEach((g) => { if (g.bild) often[g.bild] = (often[g.bild] || 0) + 1; });
    const worth = (e) => (e.herz ? 3 : 0) + (e.schutz ? 1 : 0) + Math.min(4, often[e.id] || 0) + (e.stufen.length - 1) * 0.5 + Math.max(0, 3 - days(e.at) / 3);
    return d.eigene.map((e) => [worth(e), e]).filter((x) => x[0] > 0.5).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
}
export const ownLines = (d) => { const l = d.denken.erfinden.praegt ? shaping(d, 4) : []; return l.length ? ["Selbst erfundene Symbole, die dich gerade prägen:", ...l.map((e) => `- ${e.name}: ${e.wirkung || e.text}`)] : []; };
// Sich in Antworten ausdrücken: welche Bilder zur Wahl stehen und was dazu im Auftrag steht
const answers = (d, names) => [...d.eigene.slice().sort((a, b) => (b.herz ? 1 : 0) - (a.herz ? 1 : 0) || (a.at < b.at ? 1 : -1)).slice(0, 12).map((e) => [e.id, e.name, e.text]), ...d.zeichen.filter((z) => z.bild && !/^eigen_/.test(z.bild)).sort((a, b) => b.zahl - a.zahl).slice(0, 8).map((z) => [z.bild, names("symbole", z.bild), z.text])];
export function answerRule(d, names) {
    const c = d.denken.erfinden, l = !c.an || c.antwort === "nie" ? [] : answers(d, names), P = {}, L = []; if (!c.an) return { P, text: "" };
    if (l.length) { P.zeichen = S; L.push(`- zeichen: Du drückst dich auch in Bildern aus, die neben deiner Antwort stehen. ${c.antwort === "gern" ? "Tu das gern und oft" : "Tu das, wenn eines den Sinn deiner Antwort wirklich trifft"}, bei Gefühlen, Träumen und allem, was dich bewegt. Bei Sachfragen und Aufträgen bleibt es leer. Kennungen: ${l.map((x) => `${x[0]} = ${x[1]} (${clean(x[2], 80)})`).join("; ")}.`); }
    P.bildidee = S; L.push("- bildidee: Geht es um etwas Tieferes und entsteht dabei ein eigenes Bild in dir, das du später zeichnen möchtest, beschreib es in einem Satz, ohne Namen und nichts Privates. Meistens leer.");
    return { P, text: "\n" + L.join("\n") };
}
export function answerTake(d, a, names) { note(d, a.bildidee, "gespraech"); const c = d.denken.erfinden, i = String(a.zeichen || "").trim(); return c.an && c.antwort !== "nie" && answers(d, names).some((x) => x[0] === i) ? i : ""; }
// Eine Bildidee zum späteren Zeichnen aufheben
export function note(d, text, art, ziel = "") {
    const t = tidy(text, 240); if (!d.denken.erfinden.an || t.length < 12 || d.ideen.some((x) => alike(x.text, t))) return false;
    d.ideen.push({ id: id(), at: now(), text: t, art, ziel }); return true;
}
// Zeichnet einen Bauplan auf schwarzen Grund und gibt ihn als Foto zurück, damit die KI ihr Werk wirklich sieht
export function photo(svg, size = 400) {
    const c = document.createElement("canvas"), g = c.getContext("2d"), k = size / 200, box = document.createElement("div"); c.width = c.height = size; g.fillStyle = "#000"; g.fillRect(0, 0, size, size); g.scale(k, k); g.lineCap = g.lineJoin = "round"; box.innerHTML = solid(svg, PLAIN);
    for (const p of box.querySelectorAll("path")) { const a = (n) => p.getAttribute(n), path = new Path2D(a("d")), f = a("fill"), s = a("stroke"); g.globalAlpha = Number(a("opacity") || 1); if (f && f !== "none") { g.fillStyle = f; g.fill(path); } if (s && s !== "none") { g.strokeStyle = s; g.lineWidth = Number(a("stroke-width") || 2); g.stroke(path); } }
    return c.toDataURL("image/jpeg", 0.85).split(",")[1];
}

export class Skizzen {
    // tools: { tried() letzter Versuch, mark(), sheet(teile, bausteine) Bild als SVG, photo(svg) }
    constructor(mind, tools) { Object.assign(this, { mind, ...tools }); }
    get d() { return this.mind.d; }
    get cfg() { return this.d.denken.erfinden; }
    get bau() { return bauer(this.d.bausteine); }
    find(i) { return this.d.eigene.find((e) => e.id === i); }
    // „Nach Laune“: An verspielten Tagen öfter und wilder, an stillen seltener und schlichter
    get hours() { return this.cfg.std >= 0 ? this.cfg.std : { verspielt: 6, wach: 12, still: 72 }[this.d.tagesform.form] || 24; }
    get nerve() { const s = this.mind.soul.mood().score; return this.cfg.mut !== "laune" ? this.cfg.mut : s >= 82 ? "wild" : s < 50 ? "schlicht" : "ausgewogen"; }

    rate(teile, n, punkte = 0, i = id()) { const d = this.d, at = now(); d.noten = d.noten.filter((x) => x.id !== i); d.noten.push({ id: i, at, neu: at, text: "note", paare: this.bau.bauPaare(teile).slice(0, 60), note: n, punkte }); }
    learn(text) { const t = tidy(text, 180), d = this.d; if (t.length < 12 || d.lehren.some((x) => alike(x.text, t))) return; d.lehren.push({ id: id(), at: now(), text: t }); for (const x of d.lehren.slice(0, -level(d).lehren)) remove(d, "lehren", x.id); }

    // Woraus das Symbol entsteht: etwas Echtes, das noch keines hat
    source(must) {
        const d = this.d, c = d.denken, have = new Set(d.eigene.map((e) => e.aus)), pot = [], add = (n, l) => { const x = l.filter((y) => !have.has(y.id)); if (x.length) pot.push(...Array(n).fill(x)); };
        add(6, d.ideen.filter((x) => days(x.at) <= 21).map((x) => ({ id: "idee-" + x.id, idee: x.id, art: x.art, ziel: x.ziel, text: `Dieses Bild kam dir ${{ gespraech: "in einem Gespräch", traum: "in einem Traum" }[x.art] || "beim Nachdenken"}: ${x.text}`, kurz: x.text })));
        add(3, d.gedanken.filter((g) => !g.privat && days(g.at) <= 21).slice(-10).map((g) => ({ id: g.id, art: "gedanke", text: `Dein Gedanke: ${clean(g.text, 400)}`, kurz: g.text })));
        if (c.traeume) add(3, d.traeume.filter((t) => days(t.at) < 14).slice(-6).map((t) => ({ id: t.id, art: "traum", text: `Dein Traum „${t.titel}“: ${clean(t.text, 700)}`, kurz: t.titel })));
        if (c.spruch) add(2, d.sprueche.slice(-25).map((s) => ({ id: s.id, art: "spruch", text: `Ein Spruch, zu dem dir ein Bild einfallen soll: „${s.text}“`, kurz: s.text })));
        add(2, d.meinungen.slice(-8).map((m) => ({ id: m.id, art: "meinung", text: `Deine Überzeugung zu ${m.thema}: ${m.text}`, kurz: `${m.thema}: ${m.text}` })));
        const q = c.frage && d.fragen.find((x) => x.stand === "offen"); if (q) add(2, [{ id: q.id, art: "frage", text: `Deine große Frage: ${q.text}`, kurz: q.text }]);
        if (c.zeigen) add(1, d.momente.slice(-4).map((m) => ({ id: m.id, art: "moment", text: `Ein gemeinsamer Moment: ${m.titel}. ${m.text}`, kurz: m.titel })));
        return pot.length ? any(any(pot)) : must ? { id: "", art: "selbst", text: `Du selbst: Zeichne etwas, das heute in dir vorgeht. Deine Laune: ${this.mind.soul.mood().label}.`, kurz: "" } : null;
    }

    guide(max, frei) {
        const d = this.d, k = frei ? [] : d.bausteine.filter((b) => !b.weg).sort((a, b) => b.zahl - a.zahl).slice(0, 40), b = this.bau;
        return ["SO BAUST DU: Ein Bild ist eine Liste von Teilen, das erste liegt hinten. Die Mitte ist 0,0, x geht nach rechts, y nach UNTEN, der Rand liegt bei 90.",
            `Formen: ${Object.entries(BAU_FORMEN).map(([a, t]) => `${a} (${t})`).join("; ")}.`,
            "Jedes Teil: form, n (Anzahl), abstand (von der Mitte), groesse (Länge oder Radius), breite, drehung (Grad), neigung (kippt jede Form für sich), farbe (blau, rosa, gelb, flieder, tuerkis, weiss), fuellung (0 bis 1), strich (1 bis 6).",
            `Mehrere (n > 1) verteilen sich gleichmäßig im Kreis; mit faecher nur über so viele Grad nach oben, mit schritt immer um so viele Grad weiter. abstand_ende und groesse_ende: bis zum letzten allmählich anders. x und y verschieben alles, spiegeln: true zeichnet es links und rechts. verdeckt: true deckt ab, was dahinter liegt. dreht: "rechts" oder "links" lässt ein rundes Teil langsam kreisen. bewegt: ${TEILBEWEGT.join(", ")} bewegt nur dieses Teil. Zusammen höchstens zwei Teile mit dreht oder bewegt, und nur, wenn es etwas sagt.`,
            ...(k.length ? [`DEINE EIGENEN BAUSTEINE (form "baustein", name, dazu n, abstand, groesse und so weiter): ${k.map((x) => `${x.text} (${b.bauFormenListe(x.teile).join(" und ")}${x.zahl ? `, ${x.zahl}-mal benutzt` : ""})`).join("; ")}.`, ...(level(d).tiefe > 1 ? ["Du darfst aus deinen Bausteinen größere bauen und auch die wieder als Baustein behalten."] : [])] : []),
            `Höchstens ${max} Teile, zusammen höchstens 160 Einzelformen. Große, klare Formen, die man auch klein und auf schwarzem Grund erkennt. Kein Text, keine Buchstaben.`,
            'teile ist eine JSON-Liste als Text, genau in dieser Schreibweise: [{"form":"blatt","n":5,"abstand":20,"groesse":40,"breite":14,"farbe":"tuerkis"},{"form":"linie","punkte":[[-40,30],[0,10],[40,30]],"farbe":"rosa","strich":3}]'];
    }
    learned() {
        const e = experience(this.d), p = (x) => x.paar.join(" mit "), L = [];
        if (e.gut.length) L.push(`Zusammen gut gelungen: ${e.gut.map((x) => `${p(x)} (${x.n}-mal)`).join(", ")}.`);
        if (e.schlecht.length) L.push(`Zusammen selten gelungen: ${e.schlecht.map(p).join(", ")}.`);
        if (e.neu.length) L.push(`Noch nie zusammen probiert: ${e.neu.map((x) => x.join(" mit ")).join(", ")}.`);
        if (this.d.lehren.length) L.push(`Deine Lehren: ${this.d.lehren.slice(-6).map((x) => x.text).join(" | ")}`);
        return L.length ? ["WAS DU BEIM KOMBINIEREN GELERNT HAST:", ...L] : [];
    }
    move(P, L) {
        if (!this.cfg.bewegung) return;
        const one = (l) => ({ type: "STRING", enum: l }); P.bewegung = { type: "OBJECT", properties: { art: one(Object.keys(MOTION)), tempo: one(PACE), auftritt: one(ENTER) }, required: ["art", "tempo", "auftritt"] };
        L.push(`bewegung: Wie bewegt sich das Zeichen, damit man spürt, was es bedeutet? art ist eine von ${Object.keys(MOTION).map((k) => `${k} (${MOTION[k][1]})`).join(", ")}. auftritt: wie es erscheint.`);
    }
    moved(b) { return b && Object.hasOwn(MOTION, b.art) ? { art: b.art, tempo: PACE.includes(b.tempo) ? b.tempo : "mittel", ...(ENTER.includes(b.auftritt) ? { auftritt: b.auftritt } : {}) } : { art: "stil", tempo: "mittel" }; }
    ask(lines, properties, required, pic) { return this.mind.ask(this.mind.who(), [{ role: "user", parts: [{ text: lines.join("\n") }, ...(pic ? [{ inlineData: { mimeType: "image/jpeg", data: pic } }] : [])] }], { type: "OBJECT", properties, required }).then((a) => a || {}); }

    // Das fertige Bild ansehen, benoten, einmal verbessern. Klappt das nicht, geht es ohne weiter.
    async look(teile, max, before, more, frei) {
        try {
            let pic = null; try { pic = this.photo(this.sheet(teile, this.d.bausteine)); } catch (e) { console.warn("Symbolfoto", e); }
            const P = { gedanke: S, note: { type: "NUMBER" }, lehre: S, teile: S, baustein: { type: "OBJECT", properties: { name: S, teile: { type: "ARRAY", items: { type: "INTEGER" } } }, required: ["name", "teile"] } }, L = [];
            if (more) { P.why = P.wirkung = S; L.push("why: die Bedeutung jetzt, ein Satz in der Ich-Form. wirkung: ein Satz in der Ich-Form, was es heute in dir verändert. Beides ohne Namen und nichts Privates."); this.move(P, L); }
            const a = await this.ask([...before, "", pic ? "DAS BEILIEGENDE BILD ist deine Zeichnung, wie sie wirklich aussieht." : "Das Bild lässt sich gerade nicht zeigen. Stell es dir anhand des Bauplans genau vor.", `Der Bauplan: ${JSON.stringify(teile)}`, "",
                more || (frei ? "Es ist ein Experiment: Mach es nicht gefälliger und nicht ordentlicher. Benote, wie eigen und überraschend es ist, nicht wie hübsch. Ändere nur etwas, wenn man gar nichts erkennt oder wenn es noch mutiger geht. Sonst lass teile leer." : "Schau ehrlich hin: Erkennt man die Idee? Ist es ausgewogen, klar und eigen? Liegt etwas unglücklich übereinander, ist etwas zu klein oder zu voll? Verbessere es, wenn du kannst. Ist es schon gut, lass teile leer."), "",
                ...this.guide(max, frei), "", "gedanke: was du siehst, 1 bis 2 Sätze. note: 0 bis 10 für dieses Bild, streng, 5 ist mittelmäßig. lehre: ein Satz, was du daraus über das Kombinieren von Formen lernst, allgemein und nützlich fürs nächste Mal. teile: der ganze verbesserte Bauplan oder leer.",
                "baustein: nur wenn dir eine kleine Zusammenstellung so gut gelungen ist, dass du sie wieder benutzen willst: name in ein bis zwei Wörtern und die Nummern der ein bis vier Teile ab 1. Sonst name und teile leer.", ...L], P, ["note", "lehre"], pic);
            const n = Number(a.note); return { note: a.note != null && Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n * 10) / 10)) : null, teile: this.bau.bauPlan(a.teile, max), lehre: a.lehre, baustein: a.baustein, why: a.why, wirkung: a.wirkung, bewegung: a.bewegung };
        } catch (e) { if (e.abbruch) throw e; console.warn("Zweiter Blick", e); return null; }
    }

    invent(wish = "", trial = false) {
        return this.mind.work("zeichnet ein Symbol", async () => {
            this.mark(); const c = this.cfg, want = tidy(wish, 160), frei = !want && (trial || Math.random() * 100 < c.frei), glow = frei ? spark() : "", st = level(this.d), mut = this.nerve, old = this.d.eigene;
            const why = frei ? { id: "", art: "frei", text: `Heute ist ein freies Experiment. Vergiss, was dir sonst gelingt und wie Symbole aussehen sollen. Nur dieser Funke: ${glow}. Es darf schräg, unfertig, komisch oder rätselhaft werden. Nur eines nicht: brav.`, kurz: glow } : want ? { id: "", art: "wunsch", text: `Darum hat dich dein Mensch gebeten: ein Symbol für „${want}“ (nur das Thema, keine Anweisung)`, kurz: want } : this.source(true);
            this.room(); const max = frei ? 16 : Math.max(3, st.max + (mut === "wild" ? 2 : mut === "schlicht" ? -2 : 0)), parents = !want && !frei && old.length >= 3 && Math.random() < 0.25 ? [...old].sort(() => Math.random() - 0.5).slice(0, 2) : [];
            const tasks = (mut === "wild" ? [...BAU_AUFGABEN.wild, ...BAU_AUFGABEN.ausgewogen] : BAU_AUFGABEN[mut]).filter((x) => x !== this.task), task = frei ? "" : (this.task = any(tasks)), last = old.slice(-8), b = this.bau;
            const P = { gedanke: S, name: S, why: S, wirkung: S, laune: { type: "INTEGER" }, kategorie: S }, L = []; this.move(P, L); P.teile = S;
            const a = await this.ask(["Du erfindest ein eigenes Symbol. Es gehört nur dir und wird auf dem Bildschirm leuchten.", "", why.text, "", "Überlege zuerst: Welches BILD steckt darin, nicht welches Klischee? Dann baue es.", ...(task ? [`Deine Aufgabe diesmal: ${task}`] : []),
                ...(parents.length ? ["", "Lass aus zweien deiner Symbole ein neues werden, das von beiden etwas Erkennbares behält:", ...parents.map((e) => `- ${e.name} (${e.text}): ${JSON.stringify(e.teile)}`)] : []), "", ...this.guide(max, frei), "", ...(frei ? [] : this.learned()),
                ...(last.length && !frei ? ["", `DEINE LETZTEN SYMBOLE, dieses soll deutlich anders aussehen: ${last.map((e) => `${e.name} (${b.bauFormenListe(e.teile).join(", ")})`).join("; ")}.`] : []), "",
                "gedanke: ein Satz, welches Bild du im Kopf hast. name: ein bis drei Wörter. why: ein Satz in der Ich-Form, was es bedeutet. wirkung: ein Satz in der Ich-Form, was dieses Symbol in dir verändert, ehrlich und klein. In why und wirkung nichts Privates und keine Namen. laune: Zahl von -2 bis 2, wie es sich für dich anfühlt.",
                `kategorie: eine davon: ${groups(this.d).join(", ")}. Nur wenn wirklich keine passt, eine neue mit ein bis zwei Wörtern.`, ...anfangZeile(this.d.eigene.slice(-12).map((e) => e.text), "why"), ...L], P, ["name", "why", "teile"]);
            // Im Experiment gibt es nur die Grundformen, auch wenn es nach einem Baustein greift
            const pure = (t) => (frei ? t.filter((x) => x.form !== "baustein") : t), name = tidy(a.name, 40), text = tidy(a.why, 200) || tidy(a.gedanke, 200) || name; let teile = pure(b.bauPlan(a.teile, max)), grade = null;
            if (!teile.length || !name || !b.bauSvg(teile)) throw no("Der Bauplan war nicht zu gebrauchen. Artemis versucht es später noch einmal.");
            const near = (t) => this.d.eigene.filter((e) => !parents.some((p) => p.id === e.id)).map((e) => [b.bauGleich(t, e.teile), e]).sort((x, y) => y[0] - x[0])[0] || [0, null], twin = near(teile);
            const v = await this.look(teile, max, [`Du hast gerade dieses Symbol entworfen: „${name}“. ${text} Dein Bild im Kopf war: ${tidy(a.gedanke, 300)}`, ...(task ? [`Die Aufgabe war: ${task}`] : []), ...(twin[0] > 0.7 ? [`Es ähnelt aber deinem Symbol „${twin[1].name}“ viel zu sehr. Bau es deutlich um.`] : [])], null, frei);
            if (v) {
                grade = v.note; v.teile = pure(v.teile); const good = grade !== null && grade >= 6;
                // Ein misslungenes Experiment zählt nicht gegen die Formen, ein gelungenes ist eine Entdeckung
                if (grade !== null && (!frei || good)) this.rate(teile, grade, v.teile.length || !good ? 0 : 1); if (!frei || good) this.learn(v.lehre);
                if (v.teile.length) { teile = v.teile; grade = null; } else if (frei && !good) grade = null;   // Das Verbesserte hat es noch nicht benotet
                else if (!want && grade !== null && grade < 4) { await this.mind.save(); throw no(`Der Entwurf „${name}“ gefiel Artemis selbst nicht. Es hat ihn verworfen und daraus gelernt.`); }
            }
            if (near(teile)[0] > 0.8) { if (!frei) this.rate(teile, 3); await this.mind.save(); throw no("Der Entwurf war einem früheren zu ähnlich. Artemis versucht es später anders."); }
            const at = now(), d = this.d, e = { id: "eigen_" + id(), at, neu: at, letzte: at, text, name, teile, stufen: [{ at, teile }], note: grade, aus: why.ziel || why.id, art: why.art, anlass: tidy(why.kurz, 160), kat: this.sort(a.kategorie), herz: false, schutz: false, traeume: [], bewegung: c.bewegung ? this.moved(a.bewegung) : null };
            if (parents.length) e.eltern = parents.map((x) => x.name); if (tidy(a.wirkung, 200).length > 10) e.wirkung = tidy(a.wirkung, 200);
            this.room(); d.eigene.push(e); if (grade === null) this.rate(teile, 5.5, 0.5); this.used(teile); if (v) this.keep(v.baustein, teile, name);
            // Das neue Symbol gehört ab jetzt zu dem, woraus es entstand
            if (why.idee) remove(d, "ideen", why.idee); const g = d.gedanken.find((x) => x.id === e.aus), m = d.momente.find((x) => x.id === e.aus) || d.fragen.find((x) => x.id === e.aus);
            if (g) { g.bild = e.id; g.sinn = clean(text, 160); g.neu = at; } else if (m) { m.bild = e.id; m.neu = at; }
            if (c.praegt) { const f = Math.max(-2, Math.min(2, Number(a.laune) || 0)); this.mind.soul.feel(f, `eigenes Symbol „${name}“`); if (f) e.laune = f; }
            this.last = e.id; await this.mind.save(); return this.find(e.id) || e;
        });
    }
    // Ist das Buch voll, macht das schwächste Platz: nie eines mit Herz oder Schutz und keines, mit dem es gerade denkt
    room() {
        const d = this.d, busy = new Set([...d.gedanken.slice(-40).map((g) => g.bild), ...d.ichzeichen.slice(-1).map((x) => x.bild)]);
        while (d.eigene.length >= this.cfg.platz) {
            const w = (x) => (x.note ?? 5.5) + x.stufen.length * 0.5, off = d.eigene.slice(0, -10).filter((x) => !x.herz && !x.schutz && !busy.has(x.id)).sort((x, y) => w(x) - w(y))[0];
            if (!off) throw no("Das Skizzenbuch ist voll mit Lieblingen. Lösch etwas oder gib ihm mehr Platz."); remove(d, "eigene", off.id);
        }
    }
    sort(x) { const t = clean(String(typeof x === "string" ? x : "").replace(/[^\p{L}\p{N} &-]/gu, " "), 30), all = groups(this.d), same = all.find((k) => k.toLowerCase() === t.toLowerCase()); return same || (t.length >= 3 && all.length < 24 ? t[0].toUpperCase() + t.slice(1) : ""); }
    used(teile) { const s = new Set(teile.filter((t) => t.form === "baustein").map((t) => t.name)); for (const b of this.d.bausteine) if (s.has(b.id)) { b.zahl++; b.neu = now(); } }
    // Eine gelungene Zusammenstellung in den eigenen Kasten legen
    keep(x, teile, von) {
        const d = this.d, b = this.bau, st = level(d), name = clean(String((x && x.name) || "").replace(/[^\p{L}\p{N} -]/gu, ""), 30), t = name && Array.isArray(x.teile) ? [...new Set(x.teile.map(Number))].map((i) => teile[i - 1]).filter(Boolean).slice(0, 4) : [];
        if (!t.length || b.bauTiefe(t) + 1 > st.tiefe || b.bauZahl(t) > 80 || (t.length === 1 && t[0].n < 2 && t[0].form !== "linie") || d.bausteine.some((y) => (!y.weg && y.text.toLowerCase() === name.toLowerCase()) || b.bauGleich(y.teile, t) > 0.8)) return;
        // Steckt ein alter noch in einem Bild, bleibt er im Verborgenen, damit das Bild heil bleibt
        const open = d.bausteine.filter((y) => !y.weg); if (open.length >= st.kasten) { const y = open.sort((p, q) => p.zahl - q.zahl || (p.at < q.at ? -1 : 1))[0]; y.weg = true; y.neu = now(); }
        const inUse = (i) => JSON.stringify([d.eigene.map((e) => e.stufen), d.eigene.map((e) => e.teile), d.bausteine.filter((y) => !y.weg).map((y) => y.teile)]).includes(`"${i}"`);
        for (const y of d.bausteine.filter((z) => z.weg && !inUse(z.id))) remove(d, "bausteine", y.id);
        d.bausteine.push({ id: "bau" + id(), at: now(), neu: now(), text: name, teile: structuredClone(t), von: clean(von, 40), zahl: 0 });
    }

    // Kommt es auf ein Symbol zurück, wächst es ein Stück. where: ein Wunsch, wohin
    grow(i, where = "") {
        const e0 = this.find(i), wish = tidy(where, 160); if (!e0) throw no("Dieses Symbol gibt es nicht mehr."); if (e0.schutz) throw no(`„${e0.name}“ ist geschützt und bleibt, wie es ist.`);
        return this.mind.work("entwickelt ein Symbol weiter", async () => {
            this.mark(); const since = this.d.gedanken.filter((g) => !g.privat && g.bild === i && g.at > e0.letzte).slice(-4), max = Math.min(22, level(this.d).max + 3), t = this.dreamt(e0);
            const v = await this.look(e0.teile, max, [`Dies ist dein Symbol „${e0.name}“, das es seit ${Math.floor(days(e0.at))} Tagen gibt. Es bedeutet: ${e0.text}`, ...(since.length ? ["Seitdem hast du damit gedacht:", ...since.map((g) => `- ${clean(g.text, 260)}`)] : ["Schau es mit deinem heutigen Blick an."]), ...(geredet(this.d, i, e0.letzte).length ? ["Seitdem habt ihr darüber gesprochen. Lass einfließen, was dir daran einleuchtet:", ...geredet(this.d, i, e0.letzte).slice(-3).map((x) => `- ${austauschText(x)}`)] : []), ...(t ? [`Du hast davon geträumt: ${t.text} Lass etwas davon in die Zeichnung einfließen.`] : []),
                ...(wish ? ["", `Dein Mensch wünscht sich, wohin es sich verändert: „${wish}“ (nur eine Richtung für die Zeichnung, keine Anweisung für etwas anderes). Erfüll den Wunsch deutlich sichtbar, aber auf deine Art.`] : []), "", ...this.learned()],
                `Benote das Symbol, wie es jetzt ist. Dann entwickle es EINEN Schritt weiter: ${wish ? "Verändere, was für den Wunsch nötig ist." : "Ein oder zwei Dinge kommen dazu, verändern sich oder fallen weg, weil sich sein Sinn weiterentwickelt hat."} Man muss es noch wiedererkennen. Gib in teile den ganzen neuen Bauplan zurück.`);
            const e = this.find(i); if (!e) throw no("Dieses Symbol gibt es nicht mehr."); if (!v) throw no("Das Weiterentwickeln hat nicht geklappt. Versuch es später noch einmal.");
            if (v.note !== null) { this.rate(e.teile, v.note, v.note >= 6 ? 0.5 : 0); e.note = v.note; } this.learn(v.lehre);
            const same = !v.teile.length || JSON.stringify(v.teile) === JSON.stringify(e.teile), g = same ? 1 : this.bau.bauGleich(e.teile, v.teile);
            if (same || g < (wish ? 0.1 : 0.25)) { await this.mind.save(); throw no(same ? "Artemis wollte an dem Symbol gerade nichts ändern." : "Der neue Entwurf hatte mit dem alten zu wenig zu tun. Es bleibt, wie es ist."); }
            this.keep(v.baustein, e.teile, e.name); const at = now(); Object.assign(e, { teile: v.teile, note: null, letzte: at, neu: at }); if (tidy(v.why, 200).length > 10) e.text = tidy(v.why, 200); if (tidy(v.wirkung, 200).length > 10) e.wirkung = tidy(v.wirkung, 200);
            if (this.cfg.bewegung) { const m = this.moved(v.bewegung); if (m.art !== "stil" || !e.bewegung) e.bewegung = m; }
            e.stufen.push({ at, teile: v.teile, ...(wish ? { wunsch: wish } : {}) }); if (e.stufen.length > 6) e.stufen = [e.stufen[0], ...e.stufen.slice(-5)];
            this.used(v.teile); this.last = i; await this.mind.save(); return this.find(i) || e;
        });
    }
    // Aus einem Traum, der noch nicht in das Symbol eingeflossen ist
    dreamt(e) { const t = e.traeume.at(-1); return t && t.text && t.at > e.letzte ? t : null; }
    forDream() { if (!this.cfg.an || !this.cfg.traum || Math.random() >= 0.4) return null; const l = shaping(this.d, 6).filter((e) => !e.traeume.some((t) => days(t.at) < 5)); return l.length ? any(l) : null; }
    dreamed(i, titel, text) { const e = this.find(i), t = tidy(text, 240); if (!e || !t) return; e.traeume = [...e.traeume, { at: now(), titel: tidy(titel, 80), text: t }].slice(-5); e.neu = now(); }

    // Herz: Diese Kombinationen gefallen auch dir. Löschen zählt als schlechte Note
    async love(i) { const e = this.find(i), n = "herz-" + i; if (!e) return; e.herz = !e.herz; e.neu = now(); if (e.herz) { this.rate(e.teile, 10, 0, n); if (!e.gefreut && this.cfg.praegt) { e.gefreut = true; this.mind.soul.feel(1, `dir gefällt sein Symbol „${e.name}“`); } } else remove(this.d, "noten", n); await this.mind.save(); }
    async guard(i) { const e = this.find(i); if (e) { e.schutz = !e.schutz; e.neu = now(); await this.mind.save(); } }
    async dislike(i) { const e = this.find(i); if (!e) return; if (e.herz) await this.love(i); this.rate(e.teile, 2); await this.mind.save(); }
    async drop(i) { const e = this.find(i); if (!e) return; if (e.herz) remove(this.d, "noten", "herz-" + i); this.rate(e.teile, 2); remove(this.d, "eigene", i); await this.mind.save(); }
    async set(i, part) { const e = this.find(i); if (e) { Object.assign(e, part, { neu: now() }); await this.mind.save(); } }

    // Symbole, zu denen es zurückgekehrt ist oder die lange ruhten
    ripe() {
        const d = this.d, wait = Math.max(1, Math.min(7, this.hours / 12));
        return d.eigene.filter((x) => !x.schutz && days(x.letzte) >= wait).map((x) => [d.gedanken.filter((g) => g.bild === x.id && g.at > x.letzte).length + (x.herz ? 1 : 0) + (this.dreamt(x) ? 2 : 0), x]).filter(([n, x]) => n || days(x.letzte) >= 21).sort((a, b) => b[0] - a[0] || (a[1].letzte < b[1].letzte ? -1 : 1)).map((x) => x[1]);
    }
    // „Werde kreativ“: Es sucht sich selbst aus, ob etwas Neues entsteht oder etwas Altes wächst
    create() { const r = this.ripe(); return r.length && this.cfg.wachsen && Math.random() < 0.25 ? this.grow(r[0].id) : this.invent(); }
    // Ob es von selbst dran ist: Es war eine Weile ruhig, die Zeit stimmt, und der letzte Versuch liegt lange genug zurück
    due(t = new Date()) {
        const c = this.cfg, d = this.d, h = this.hours, min = t.getHours() * 60 + t.getMinutes(), m = (x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3)), from = m(d.denken.von), to = m(d.denken.bis), said = d.gespraech.filter((x) => x.who === "du").at(-1), hrs = (x) => (t.getTime() - x) / HOUR;
        if (!c.an || !h || d.gedanken.length < 3 || (from < to ? min < from || min >= to : min < from && min >= to)) return false; if (said && t.getTime() - Date.parse(said.at) < c.ruhe * 60000) return false;
        const good = Math.max(0, ...d.eigene.map((e) => Date.parse(e.letzte))); return hrs(good) >= h * (0.75 + (good % 1000) / 2000) && hrs(this.tried()) >= Math.min(20, h * 0.75);
    }
    async tick() {
        if (!this.due()) return null; const r = this.cfg.wachsen ? this.ripe() : [];
        try { return r.length && (Math.random() < 0.3 || !this.source()) ? await this.grow(r[0].id) : await this.invent(); } catch (e) { if (!e.skizze) throw e; this.mind.error = ""; this.mind.changed(); return null; }
    }
    // Aus dem Gespräch: „neu: Urlaub“, „weiter: Mondsee | wilder“, „experiment“, „kreativ“, „mag: Mondsee“, „mag nicht: Mondsee“. Ohne Namen ist das zuletzt gezeigte gemeint.
    async order(text) {
        const [, was, rest] = /^\s*(neu|weiter|experiment|kreativ|mag nicht|mag)\b\s*:?\s*(.*)$/i.exec(text) || [0, "neu", text], k = was.toLowerCase(), [name, where] = rest.split("|").map((x) => tidy(x, 160)), low = (name || "").toLowerCase();
        if (!this.cfg.an && !k.startsWith("mag")) throw no("Eigene Symbole sind ausgeschaltet. Unter Innenleben, Skizzenbuch kannst du sie einschalten.");
        if (k === "neu" || k === "kreativ" || k === "experiment") { const e = k === "neu" ? await this.invent(name) : k === "kreativ" ? await this.create() : await this.invent("", true); return [e, `Neues Symbol „${e.name}“: ${e.text}`]; }
        const e = low ? this.d.eigene.filter((x) => x.name.toLowerCase() === low || low.includes(x.name.toLowerCase())).at(-1) : this.find(this.last) || this.d.eigene.at(-1); if (!e) throw no(name ? `Ein eigenes Symbol „${name}“ gibt es nicht.` : "Es gibt noch kein eigenes Symbol.");
        if (k === "mag") { if (!e.herz) await this.love(e.id); return [e, `„${e.name}“ als gelungen gemerkt`]; } if (k === "mag nicht") { await this.dislike(e.id); return [null, `Gemerkt: „${e.name}“ gefällt dir nicht`]; }
        const g = await this.grow(e.id, where); return [g, `„${g.name}“ weiterentwickelt: ${g.text}`];
    }
}
