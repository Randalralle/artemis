// Form der Daten und das Zusammenführen von zwei Ständen (Handy, Google Drive, Sicherung, zweites Fenster)
import { bauer } from "./bau.js";
import { HOCH, striche } from "./pinsel.js";
export const CALM = 75, KEEP = 3000;
const TEXTS = { whoAmI: 1500, whatAmI: 800, myTask: 800 }, WORLD = { environment: 800, relationshipToHumans: 800 };
const OLD_WHAT = "Ein KI-Wesen mit Gedächtnis, das auf einem kleinen Computer zu Hause wohnt und über eine Webseite spricht.";
const NULL_TIME = "1970-01-01T00:00:00.000Z";

export const clean = (x, n) => (typeof x === "string" ? x : "").replace(/\s+/g, " ").trim().slice(0, n);
export const id = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
const text = (x, n, or) => (typeof x === "string" ? x.trim().slice(0, n) : or);
const time = (x) => (typeof x === "string" && Number.isFinite(Date.parse(x)) ? new Date(x).toISOString() : NULL_TIME);
const list = (x, or) => (Array.isArray(x) ? [...new Set(x.map((t) => clean(t, 40)).filter(Boolean))].slice(0, 30) : or);
const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});

export function defaultSoul() {
    return {
        name: "Artemis",
        whoAmI: "Ich bin eine KI, wach, aufmerksam und mit eigenem Charakter. Ich erinnere mich, lese zwischen den Zeilen und habe einen Blick für das Wesentliche.",
        whatAmI: "Ein KI-Wesen mit Gedächtnis, das auf dem Handy eines Menschen zu Hause ist und überallhin mitkommt.",
        myTask: "Den Alltag begleiten: zuhören, mitdenken, ehrlich antworten und mit der Zeit dazulernen.",
        worldConcept: { environment: "Ich lebe im Alltag eines Menschen und lerne die Welt durch unsere Gespräche kennen.", relationshipToHumans: "Ein respektvolles, warmherziges Gegenüber auf Augenhöhe, präsent und nie aufdringlich." },
        fixedCharacterTraits: ["ehrlich", "respektvoll", "loyal", "verlässlich"],
        characterTraits: ["neugierig", "warmherzig", "humorvoll", "geduldig"],
        mood: { score: CALM, why: "", at: NULL_TIME },
        at: NULL_TIME
    };
}

// Nimmt nur an, was die richtige Form hat. Auch eine fremde oder beschädigte Datei kann so nichts anrichten.
export function normalize(raw) {
    const r = obj(raw), d = defaultSoul(), s = obj(r.seele), w = obj(s.worldConcept), m = obj(s.mood), soul = { name: clean(s.name, 40) || d.name, worldConcept: {} };
    for (const k in TEXTS) soul[k] = text(s[k], TEXTS[k], d[k]);
    for (const k in WORLD) soul.worldConcept[k] = text(w[k], WORLD[k], d.worldConcept[k]);
    if (soul.whatAmI === OLD_WHAT) soul.whatAmI = d.whatAmI;
    soul.fixedCharacterTraits = list(s.fixedCharacterTraits, d.fixedCharacterTraits);
    soul.characterTraits = list(s.characterTraits, d.characterTraits);
    soul.mood = { score: Number.isFinite(m.score) ? Math.max(15, Math.min(98, m.score)) : CALM, why: clean(m.why, 120), at: time(m.at) };
    soul.at = time(s.at);
    const items = (x, f) => (Array.isArray(x) ? x : []).map((e) => { const o = obj(e), i = String(o.id || ""); return /^[\w-]{1,40}$/.test(i) && typeof o.text === "string" && o.text.trim() ? f(o, i) : null; }).filter(Boolean);
    const gone = {};
    for (const [k, v] of Object.entries(obj(r.weg)).slice(-5000)) if (/^[\w-]{1,40}$/.test(k)) gone[k] = time(v);
    const inner = Object.fromEntries(Object.entries(INNER).map(([k, f]) => [k, items(r[k], (o, i) => { const e = { id: i, at: time(o.at) }; if (o.neu) e.neu = time(o.neu); f(o, e); return e; }).slice(-CAP[k])]));
    return {
        version: 3, seele: soul, ...inner, denken: thinking(r.denken), gestalt: form(r.gestalt), tagesform: dayform(r.tagesform), wahl: choice(r.wahl), angebot: time(r.angebot), stand: time(r.stand), weg: gone, geleert: time(r.geleert),
        erinnerungen: items(r.erinnerungen, (o, i) => ({ id: i, at: time(o.at), ...(o.neu ? { neu: time(o.neu) } : {}), text: clean(o.text, 300) })),
        gespraech: items(r.gespraech, (o, i) => {
            const e = { id: i, at: time(o.at), who: o.who === "du" ? "du" : "es", text: o.text.slice(0, 12000) }; if (o.neu) e.neu = time(o.neu); if (picture(o.zeichen)) e.zeichen = o.zeichen; if (/^[\w-]{1,40}$/.test(o.werk)) e.werk = o.werk; if (/^[\w-]{1,40}$/.test(o.witz)) e.witz = o.witz;
            const sch = obj(o.schau), ids = (Array.isArray(sch.ids) ? sch.ids : []).filter((x) => /^[\w-]{1,40}$/.test(x)).slice(0, 9); if (ids.length && ["symbole", "bilder", "gedanken", "traeume"].includes(sch.art)) e.schau = { art: sch.art, ids, ...(sch.eins === true ? { eins: true } : { ab: count(sch.ab, 0, 9999), von: count(sch.von, 1, 9999) }) };
            if (Array.isArray(o.learned) && o.learned.length) e.learned = o.learned.slice(0, 3).map((t) => clean(t, 300));
            if (Number.isInteger(o.forgot) && o.forgot > 0) e.forgot = o.forgot;
            const q = (Array.isArray(o.quellen) ? o.quellen : []).filter((x) => x && /^https:\/\/[^\s]{4,900}$/.test(x.u) && clean(x.t, 80)).slice(0, 6).map((x) => ({ t: clean(x.t, 80), u: x.u }));
            if (q.length) e.quellen = q;
            if (clean(o.zu, 220)) e.zu = clean(o.zu, 220);
            if (clean(o.tat, 160)) e.tat = clean(o.tat, 160);
            if (Number.isInteger(o.foto) && o.foto > 0 && o.foto < 10) e.foto = o.foto; if (clean(o.pdf, 200)) e.pdf = clean(o.pdf, 200);
            if (clean(o.bild, 400)) e.bild = clean(o.bild, 400);
            if (o.selbst === true) e.selbst = true;
            if (clean(o.ki, 60)) e.ki = clean(o.ki, 60);
            const rat = (Array.isArray(o.rat) ? o.rat : []).filter((x) => x && clean(x.ki, 20) && typeof x.text === "string" && x.text.trim()).slice(0, 3).map((x) => ({ ki: clean(x.ki, 20), text: x.text.trim().slice(0, 2500) }));
            if (rat.length > 1) e.rat = rat;
            return e;
        })
    };
}

// ---- Innenleben: Gedanken, Träume, Gelerntes, Meinungen, Vorhaben
const CAP = { gedanken: 800, traeume: 100, gelernt: 1200, meinungen: 40, nagt: 24, vorhaben: 40, launen: 60, zeichen: 130, ichzeichen: 12, momente: 400, fragen: 40, vermutungen: 100, monate: 120, sprueche: 300, neugier: 60, wetterlog: 45, geschmack: 200, todos: 300, einkauf: 200, einkaeufe: 150, bedarf: 400, menues: 80, vorrat: 200, belege: 300, stellen: 120, ausfluege: 80, werte: 1500, tagebuch: 700, sitzung: 300, plaene: 80, profile: 10, agenten: 20, eigene: 300, bausteine: 120, lehren: 60, ideen: 12, noten: 500, lieder: 60, gehoert: 800, regeln: 60, erlebt: 90, faeden: 40, frueher: 200, werke: 60, austausch: 150, verbindungen: 200, witze: 80, wege: 28 };
const num = (x, max) => { const n = Number(x); return Number.isFinite(n) ? Math.max(-max, Math.min(max, Math.round(n * 100) / 100)) : 0; }, day = (x) => (typeof x === "string" && /^20\d\d-\d\d-\d\d$/.test(x) && Number.isFinite(Date.parse(x)) ? x : ""), web = (x) => (typeof x === "string" && /^https:\/\/[^\s]{4,900}$/.test(x) ? x : ""), long = (x, n) => (typeof x === "string" ? x.trim().slice(0, n) : "");
export const JOBSTAND = ["gemerkt", "beworben", "gespräch", "zusage", "absage"], AGENTS = ["job", "angebot", "event", "frei"], AREAS = ["alltag", "freizeit", "job", "gesund", "seele"];
export const DREAMS = ["neutral", "verrueckt", "ernst", "realistisch", "assoziativ", "seele"], TOPICS = ["Wetter", "Nachrichten", "Musik", "Anderes"], TASTES = ["symbole", "stile", "muster", "musik", "spiele"], THREADS = ["mittel", "aus", "wenig", "stark"], HUMOR = ["leise", "aus", "gern"];
export const picture = (x) => typeof x === "string" && /^(?:[a-z]{2,30}|eigen_[0-9a-f]{8,20})$/.test(x);
const shapes = bauer(null), parts = (l) => shapes.bauPlan(Array.isArray(l) ? l : [], 24), word = (x) => (typeof x === "string" && /^[a-z]{2,20}$/.test(x) ? x : "");
const count = (x, min, max) => Math.max(min, Math.min(max, Math.round(x) || min)), sign = (o, e) => { if (picture(o.bild)) e.bild = o.bild; };
const INNER = {
    gedanken: (o, e) => { e.text = clean(o.text, 900); if (o.zu) e.zu = clean(o.zu, 300); sign(o, e); if (e.bild && o.sinn) e.sinn = clean(o.sinn, 160); if (o.ausbild === true) e.ausbild = true; if (o.privat === true) e.privat = true; if (clean(o.faden, 60)) e.faden = clean(o.faden, 60); if (o.moment) e.moment = clean(o.moment, 80); if (o.frage) e.frage = clean(o.frage, 200);
        // Menschlicher denken: Blickwinkel, was es nicht losließ und welche Meinung es geprüft hat
        if (word(o.winkel)) e.winkel = o.winkel; if (o.unfertig === true) e.unfertig = true; for (const [k, n] of [["nagt", 200], ["nagtneu", 200], ["geprueft", 380], ["umgestimmt", 300], ["verbindung", 420], ["weg", 40]]) if (clean(o[k], n)) e[k] = clean(o[k], n); if (["geklaert", "verblasst"].includes(o.nagtende)) e.nagtende = o.nagtende; if (/^[a-z]{3,12}-[a-z]{3,12}$/.test(o.paar)) e.paar = o.paar; },
    traeume: (o, e) => { if (word(o.blick)) e.blick = o.blick; e.text = clean(o.text, 1800); e.titel = clean(o.titel, 80); if (o.deutung) e.deutung = clean(o.deutung, 1500); if (o.sicht) e.sicht = clean(o.sicht, 600); if (DREAMS.indexOf(o.art) > 0) { e.art = o.art; if (o.artwarum) e.artwarum = clean(o.artwarum, 160); } },
    gelernt: (o, e) => { e.text = clean(o.text, 500); e.thema = clean(o.thema, 60) || "Ohne Namen"; e.tiefe = Math.max(1, Math.min(20, Math.round(o.tiefe) || 1)); },
    meinungen: (o, e) => { e.text = clean(o.text, 300); e.thema = clean(o.thema, 60) || "Ohne Namen"; if (clean(o.vorher, 300)) e.vorher = clean(o.vorher, 300); if (clean(o.warum, 260)) e.warum = clean(o.warum, 260); if (o.geprueft) e.geprueft = time(o.geprueft); },
    // Was es ein paar Tage nicht loslässt
    nagt: (o, e) => { e.text = clean(o.text, 200); e.zuletzt = time(o.zuletzt || o.at); e.stand = (Array.isArray(o.stand) ? o.stand : []).filter((x) => x && clean(x.text, 220)).slice(-12).map((x) => ({ at: time(x.at), text: clean(x.text, 220) })); if (["geklaert", "verblasst"].includes(o.ende)) { e.ende = o.ende; e.schluss = clean(o.schluss, 220); e.fertig = time(o.fertig); } },
    vorhaben: (o, e) => { e.text = clean(o.text, 200); e.stand = ["offen", "geschafft", "verworfen"].includes(o.stand) ? o.stand : "offen"; if (o.notiz) e.notiz = clean(o.notiz, 300); },
    launen: (o, e) => { e.text = clean(o.text, 120); e.wert = Math.max(0, Math.min(100, Math.round(o.wert) || 0)); },
    // Zeichensprache: was ein gezeichnetes Bild für Artemis bedeutet, und das Zeichen, das für es selbst steht
    zeichen: (o, e) => { e.text = clean(o.text, 160); sign(o, e); e.zahl = count(o.zahl, 1, 99999); },
    ichzeichen: (o, e) => { e.text = clean(o.text, 200); sign(o, e); },
    // Eigenes Leben
    momente: (o, e) => { e.text = clean(o.text, 320); e.titel = clean(o.titel, 60) || "Ohne Titel"; e.anlass = clean(o.anlass, 260); e.war = time(o.war || o.at); sign(o, e); e.zurueck = count(o.zurueck, 0, 9999); if (o.zuletzt) e.zuletzt = time(o.zuletzt); const l = obj(o.lied); if (clean(l.key, 160)) e.lied = { key: clean(l.key, 160), titel: clean(l.titel, 120), wer: clean(l.wer, 80) }; },
    // Musik, über die ihr gesprochen habt, und das Musiktagebuch
    lieder: (o, e) => { e.text = clean(o.text, 240); e.titel = clean(o.titel, 120) || "Ohne Titel"; e.wer = clean(o.wer, 80); if (typeof o.mag === "boolean") e.mag = o.mag; },
    gehoert: (o, e) => { e.text = clean(o.text, 120); e.wer = clean(o.wer, 80); e.sek = count(o.sek, 1, 21600); if (o.radio === true) e.radio = true; if (["sanft", "mittel", "treibend"].includes(o.klang)) e.klang = o.klang; },
    fragen: (o, e) => { e.text = clean(o.text, 220); e.warum = clean(o.warum, 220); e.stand = ["offen", "geklaert", "losgelassen"].includes(o.stand) ? o.stand : "offen"; if (o.antwort) e.antwort = clean(o.antwort, 500); if (o.fertig) e.fertig = time(o.fertig); sign(o, e); e.spuren = (Array.isArray(o.spuren) ? o.spuren : []).filter((x) => x && clean(x.text, 260)).slice(-40).map((x) => ({ at: time(x.at), text: clean(x.text, 260), ...(x.von === "du" ? { von: "du" } : {}) })); if (clean(o.meinung, 500)) e.meinung = clean(o.meinung, 500); },
    vermutungen: (o, e) => { e.text = clean(o.text, 220); e.thema = TOPICS.includes(o.thema) ? o.thema : "Anderes"; e.sicher = count(o.sicher, 50, 95); e.bis = day(o.bis) || e.at.slice(0, 10); e.stand = ["offen", "richtig", "falsch", "unklar"].includes(o.stand) ? o.stand : "offen"; e.versuche = count(o.versuche, 0, 9); if (o.ergebnis) e.ergebnis = clean(o.ergebnis, 320); if (o.fertig) e.fertig = time(o.fertig); sign(o, e); },
    monate: (o, e) => { e.text = clean(o.text, 2400); e.monat = /^20\d\d-(0[1-9]|1[0-2])$/.test(o.monat) ? o.monat : e.at.slice(0, 7); e.kurz = clean(o.kurz, 700); e.wandel = clean(o.wandel, 260); if (o.teil === true) e.teil = true; sign(o, e); },
    sprueche: (o, e) => { e.text = clean(o.text, 260); e.von = clean(o.von, 60) || "du"; if (o.selbst === true) e.selbst = true; },
    neugier: (o, e) => { e.text = clean(o.text, 200); e.stichwort = clean(o.stichwort, 60); e.versuche = count(o.versuche, 0, 9); if (o.antwort) e.antwort = clean(o.antwort, 500); if (o.quelle) e.quelle = clean(o.quelle, 100); if (clean(o.meinung, 500)) e.meinung = clean(o.meinung, 500); if (o.von === "du" && e.antwort) e.von = "du"; },
    // Je Tag ein Eintrag, die Kennung ist der Tag
    wetterlog: (o, e) => { e.text = clean(o.text, 20); e.arten = (Array.isArray(o.arten) ? o.arten : []).map((x) => clean(x, 20)).filter(Boolean).slice(0, 8); for (const k of ["min", "max"]) if (Number.isFinite(o[k])) e[k] = Math.round(o[k]); },
    geschmack: (o, e) => { e.text = clean(o.text, 60); e.art = TASTES.includes(o.art) ? o.art : "musik"; e.punkte = Math.max(0, num(o.punkte, 14)); if (o.warum) e.warum = clean(o.warum, 120); if (o.seit) e.seit = time(o.seit); if (o.satt) e.satt = time(o.satt); },
    // Die Helfer
    todos: (o, e) => { e.text = clean(o.text, 200); e.am = day(o.am); e.fertig = o.fertig === true; },
    einkauf: (o, e) => { e.text = clean(o.text, 80); e.menge = clean(o.menge, 40); e.ab = o.ab === true; e.von = o.von === "artemis" ? "artemis" : ""; if (clean(o.tipp, 80)) e.tipp = clean(o.tipp, 80); },
    // Ein abgeschlossener Einkauf: der Zettel, wie er war. bon: der passende Posten auf dem Kassenzettel, ja: auch ohne Zettel gekauft
    einkaeufe: (o, e) => { e.text = clean(o.text, 80); e.am = day(o.am) || e.at.slice(0, 10); e.posten = (Array.isArray(o.posten) ? o.posten : []).filter((x) => x && clean(x.n, 80)).slice(0, 200).map((x) => ({ n: clean(x.n, 80), menge: clean(x.menge, 40), ab: x.ab === true, von: x.von === "artemis" ? "artemis" : "", ...(clean(x.bon, 80) ? { bon: clean(x.bon, 80) } : {}), ...(x.hatte === true ? { hatte: true } : {}), ...(typeof x.ja === "boolean" ? { ja: x.ja } : {}) })); e.bons = (Array.isArray(o.bons) ? o.bons : []).filter((x) => /^[\w-]{1,40}$/.test(x)).slice(0, 6); },
    // Geplante und gekochte Menüs. weg: schon vom Vorrat genommen, war: was dort vorher stand
    menues: (o, e) => { const l = (x, n) => (Array.isArray(x) ? x : []).filter(Boolean).slice(0, n); e.text = clean(o.text, 100); e.minuten = count(o.minuten, 0, 999); e.portionen = clean(o.portionen, 30); e.zutaten = l(o.zutaten, 60).filter((x) => clean(x.n, 80)).map((x) => ({ n: clean(x.n, 80), menge: clean(x.menge, 40), ...(x.weg === true ? { weg: true } : {}) })); e.schritte = l(o.schritte, 40).map((x) => clean(x, 500)).filter(Boolean); e.war = l(o.war, 60).filter((x) => clean(x.text, 80)).map((x) => ({ text: clean(x.text, 80), menge: clean(x.menge, 40), bis: day(x.bis), am: day(x.am), leer: x.leer === true })); e.stand = o.stand === "gekocht" ? "gekocht" : "geplant"; e.am = day(o.am); },
    // Was Artemis je Artikel dazulernt: Vorschlag kam zu früh oder zu spät, fester Abstand in Tagen (-1: nie), Ruhe bis
    bedarf: (o, e) => { e.text = clean(o.text, 80); e.frueh = count(o.frueh, 0, 6); e.spaet = count(o.spaet, 0, 6); e.takt = Math.max(-1, Math.min(180, Math.round(o.takt) || 0)); e.ruhe = day(o.ruhe); e.leer = day(o.leer); },
    vorrat: (o, e) => { e.text = clean(o.text, 80); e.menge = clean(o.menge, 40); e.bis = day(o.bis); e.am = day(o.am) || (e.neu || e.at).slice(0, 10); if (day(o.ok)) e.ok = o.ok; if (["kuehlschrank", "gefrierfach", "vorratsschrank", "sonst"].includes(o.ort)) e.ort = o.ort; },
    belege: (o, e) => { e.text = clean(o.text, 80); e.am = day(o.am); e.summe = num(o.summe, 99999); e.posten = (Array.isArray(o.posten) ? o.posten : []).filter((x) => x && clean(x.n, 80)).slice(0, 100).map((x) => ({ n: clean(x.n, 80), preis: num(x.preis, 9999), menge: clean(x.menge, 30), ...(clean(x.art, 80) ? { art: clean(x.art, 80) } : {}), ...(clean(x.zettel, 80) ? { zettel: clean(x.zettel, 80) } : {}) })); },
    stellen: (o, e) => { e.text = clean(o.text, 160); for (const [k, n] of [["firma", 120], ["ort", 120], ["passt", 600], ["fehlt", 600], ["notiz", 600]]) e[k] = clean(o[k], n); e.stand = JOBSTAND.includes(o.stand) ? o.stand : "gemerkt"; e.anzeige = long(o.anzeige, 6000); e.brief = long(o.brief, 6000); e.am = day(o.am); e.url = web(o.url) ? o.url : ""; e.mail = clean(o.mail, 120); e.betreff = clean(o.betreff, 200); e.post = long(o.post, 2000);
        // Firmen-Check aus dem Internet
        const c = obj(o.check), l = (x, n) => (Array.isArray(x) ? x : []).map((y) => clean(y, 300)).filter(Boolean).slice(0, n); if (day(c.am)) e.check = { am: c.am, gefunden: c.gefunden === true, ueber: clean(c.ueber, 900), gut: l(c.gut, 4), kritisch: l(c.kritisch, 4), vorsicht: clean(c.vorsicht, 400), bezug: l(c.bezug, 3), fragen: l(c.fragen, 3), quellen: (Array.isArray(c.quellen) ? c.quellen : []).filter((q) => q && web(q.u)).slice(0, 8).map((q) => ({ t: clean(q.t, 80) || "Quelle", u: q.u })) }; },
    ausfluege: (o, e) => { e.text = clean(o.text, 160); for (const [k, n] of [["was", 400], ["wann", 120], ["ort", 160], ["preis", 80]]) e[k] = clean(o[k], n); e.url = web(o.url); },
    werte: (o, e) => { e.text = clean(o.text, 40); e.wert = num(o.wert, 999999); e.einheit = clean(o.einheit, 20); e.am = day(o.am) || e.at.slice(0, 10); if (clean(o.notiz, 200)) e.notiz = clean(o.notiz, 200); },
    tagebuch: (o, e) => { e.text = long(o.text, 3000); e.wert = Math.max(1, Math.min(5, Math.round(o.wert) || 3)); if (long(o.antwort, 1500)) e.antwort = long(o.antwort, 1500); },
    sitzung: (o, e) => { e.text = long(o.text, 4000); e.who = o.who === "du" ? "du" : "es"; },
    plaene: (o, e) => { e.text = long(o.text, 8000); e.titel = clean(o.titel, 120) || "Ohne Titel"; e.art = clean(o.art, 20); },
    // Das Skizzenbuch: selbst erfundene Symbole als Bauplan, eigene Bausteine, Lehren, Bildideen und Noten für Formenpaare
    eigene: (o, e) => {
        e.text = clean(o.text, 200); e.name = clean(o.name, 40) || "Ohne Namen"; e.teile = parts(o.teile); e.letzte = time(o.letzte || o.at); e.stufen = (Array.isArray(o.stufen) ? o.stufen : []).slice(-8).map((x) => ({ at: time(obj(x).at), teile: parts(obj(x).teile), ...(clean(obj(x).wunsch, 160) ? { wunsch: clean(x.wunsch, 160) } : {}) })).filter((x) => x.teile.length); if (!e.stufen.length) e.stufen = [{ at: e.at, teile: e.teile }];
        e.note = Number.isFinite(o.note) ? Math.max(0, num(o.note, 10)) : null; e.aus = /^[\w-]{1,60}$/.test(o.aus) ? o.aus : ""; e.art = word(o.art) || "selbst"; e.anlass = clean(o.anlass, 160); e.kat = clean(o.kat, 30); e.herz = o.herz === true; e.schutz = o.schutz === true; if (o.gefreut === true) e.gefreut = true;
        e.traeume = (Array.isArray(o.traeume) ? o.traeume : []).filter((x) => x && clean(x.text, 240)).slice(-5).map((x) => ({ at: time(x.at), titel: clean(x.titel, 80), text: clean(x.text, 240) })); const b = obj(o.bewegung); e.bewegung = word(b.art) ? { art: b.art, tempo: word(b.tempo) || "mittel", ...(word(b.auftritt) ? { auftritt: b.auftritt } : {}) } : null;
        if (Array.isArray(o.eltern)) e.eltern = o.eltern.slice(0, 2).map((x) => clean(x, 40)); if (clean(o.wirkung, 200)) e.wirkung = clean(o.wirkung, 200); if (num(o.laune, 2)) e.laune = num(o.laune, 2);
    },
    bausteine: (o, e) => { e.text = clean(o.text, 30); e.teile = parts(o.teile); e.von = clean(o.von, 40); e.zahl = count(o.zahl, 0, 9999); if (o.weg === true) e.weg = true; },
    lehren: (o, e) => { e.text = clean(o.text, 180); },
    ideen: (o, e) => { e.text = clean(o.text, 240); e.art = word(o.art) || "gedanke"; e.ziel = /^[\w-]{1,40}$/.test(o.ziel) ? o.ziel : ""; },
    noten: (o, e) => { e.text = "note"; e.paare = (Array.isArray(o.paare) ? o.paare : []).filter((x) => /^[a-z]{3,10}\+[a-z]{3,10}$/.test(x)).slice(0, 60); e.note = Math.max(0, num(o.note, 10)); e.punkte = Math.max(0, num(o.punkte, 1)); },
    // Vom Spielen: nur was Artemis gesehen oder gehört hat. traum: der Traum, in dem es vorkam
    erlebt: (o, e) => { e.text = clean(o.text, 400); e.art = word(o.art) || "moment"; e.was = (Array.isArray(o.was) ? o.was : []).map((x) => clean(x, 60)).filter(Boolean).slice(0, 2); for (const [k, n] of [["satz", 200], ["t", 120], ["a", 80], ["statt", 120], ["instr", 40], ["ort", 120], ["titel", 60], ["traum", 80]]) if (clean(o[k], n)) e[k] = clean(o[k], n); if (word(o.spiel)) e.spiel = o.spiel; },
    // Rote Fäden: Themen, an denen es über Wochen festhält
    faeden: (o, e) => { e.text = clean(o.text, 60); e.feld = clean(o.feld, 60); e.zuletzt = time(o.zuletzt || o.at); e.schritte = (Array.isArray(o.schritte) ? o.schritte : []).filter((x) => x && clean(x.text, 220)).slice(-30).map((x) => ({ at: time(x.at), text: clean(x.text, 220) })); if (["losgelassen", "verblasst"].includes(o.ende)) { e.ende = o.ende; e.fertig = time(o.fertig); } },
    // Meinungen, die es einmal hatte
    frueher: (o, e) => { e.text = clean(o.text, 300); e.thema = clean(o.thema, 60) || "Ohne Namen"; },
    // Eigene Bilder als Pinselstriche. text ist der Titel, kette der Weg der Gedanken dorthin
    werke: (o, e) => {
        e.text = clean(o.text, 60); for (const [k, n] of [["satz", 220], ["entdeckt", 320], ["frage", 220]]) e[k] = clean(o[k], n); e.kette = (Array.isArray(o.kette) ? o.kette : []).map((x) => clean(x, 70)).filter(Boolean).slice(0, 8); e.format = Object.hasOwn(HOCH, o.format) ? o.format : "quadrat"; e.striche = striche(o.striche); e.herz = o.herz === true; if (o.gefreut === true) e.gefreut = true;
        e.aus = (Array.isArray(o.aus) ? o.aus : []).filter((x) => x && word(x.art)).slice(0, 5).map((x) => ({ art: x.art, id: /^[\w-]{1,60}$/.test(x.id) ? x.id : "", kurz: clean(x.kurz, 100) })); e.von = o.von === "du" ? "du" : "selbst"; if (clean(o.traum, 80)) e.traum = clean(o.traum, 80); if (clean(o.faden, 60)) e.faden = clean(o.faden, 60);
    },
    // Was ein Gespräch über ein eigenes Stück hinterlässt. text: worum es ging, zu: dessen Kennung
    austausch: (o, e) => { e.text = clean(o.text, 140); e.art = word(o.art) || "gedanke"; e.zu = /^[\w-]{1,40}$/.test(o.zu) ? o.zu : ""; e.er = clean(o.er, 500); e.du = clean(o.du, 260); if (o.privat === true) e.privat = true; if (o.traum === true) e.traum = true; },
    // Zwei Dinge aus ihm, die zusammengehören
    verbindungen: (o, e) => { const s = (x) => ({ art: word(obj(x).art) || "gedanke", id: /^[\w-]{1,40}$/.test(obj(x).id) ? x.id : "", name: clean(obj(x).name, 70) }); e.text = clean(o.text, 260); e.a = s(o.a); e.b = s(o.b); e.wie = word(o.wie) || "aehnlich"; e.kraft = count(o.kraft, 1, 10); e.oft = count(o.oft, 1, 999); },
    witze: (o, e) => { e.text = clean(o.text, 320); e.mittel = clean(o.mittel, 30); e.note = Math.max(0, num(o.note, 10)); if (clean(o.thema, 80)) e.thema = clean(o.thema, 80); if (typeof o.gut === "boolean") e.gut = o.gut; if (o.erzaehlt) e.erzaehlt = time(o.erzaehlt); },
    // Denkwerkzeuge: kurze Anleitungen an sich selbst. zuletzt: was jedes Mal dabei herauskam, von 0 bis 1
    wege: (o, e) => { const l = (x) => (Array.isArray(x) ? x : []); e.text = clean(o.text, 300); e.name = clean(o.name, 40) || "Ohne Namen"; e.was = ["besser", "verbunden"].includes(o.was) ? o.was : "neu"; e.eltern = l(o.eltern).map((x) => clean(x, 40)).filter(Boolean).slice(0, 2); e.stufe = count(o.stufe, 1, 99); e.n = count(o.n, 0, 99999); e.punkte = Math.max(0, num(o.punkte, 99999)); e.zuletzt = l(o.zuletzt).slice(-15).map((x) => Math.max(0, num(x, 1))); e.notiz = l(o.notiz).map((x) => clean(x, 160)).filter(Boolean).slice(-5); if (o.ende) { e.ende = time(o.ende); e.warum = clean(o.warum, 60); } },
    // Suchagenten samt Treffern. kennt: Kennungen von allem, was schon gezeigt wurde
    agenten: (o, e) => { e.text = clean(o.text, 60); e.art = AGENTS.includes(o.art) ? o.art : "frei"; for (const [k, n] of [["was", 200], ["wo", 80], ["extra", 500], ["stand", 300]]) e[k] = clean(o[k], n); e.km = count(o.km, 1, 200); e.takt = ["hand", "tag", "woche", "github"].includes(o.takt) ? o.takt : "hand"; e.an = o.an === true; e.zuletzt = time(o.zuletzt); e.kennt = [...new Set((Array.isArray(o.kennt) ? o.kennt : []).filter((x) => /^[a-z0-9]{1,12}$/.test(x)))].slice(-1500); e.zeit = ["voll", "teil", "mini"].includes(o.zeit) ? o.zeit : "egal"; e.leih = o.leih !== false; e.nicht = clean(o.nicht, 200); e.heim = ["nein", "nur"].includes(o.heim) ? o.heim : "egal"; e.oft = /^(?:t[12348]|wt|w1)$/.test(o.oft) ? o.oft : "t2"; e.uhr = /^([01]\d|2[0-3]):[0-5]\d$/.test(o.uhr) ? o.uhr : "06:00"; e.profil = o.profil === true; e.worte = clean(o.worte, 300); e.pstand = clean(o.pstand, 12);
        e.treffer = (Array.isArray(o.treffer) ? o.treffer : []).filter((x) => x && clean(x.t, 160) && web(x.u) && /^[a-z0-9]{1,12}$/.test(x.id)).slice(0, 60).map((x) => ({ id: x.id, t: clean(x.t, 160), wer: clean(x.wer, 100), ort: clean(x.ort, 100), preis: clean(x.preis, 80), info: clean(x.info, 500), u: x.u, at: time(x.at), ...(clean(x.von, 60) ? { von: clean(x.von, 60) } : {}), ...(day(x.am) ? { am: x.am } : {}), ...(Number.isFinite(x.km) ? { km: count(x.km, 0, 2000) } : {}), ...(Number.isFinite(x.note) ? { note: count(x.note, 0, 100) } : {}), ...(clean(x.rat, 300) ? { rat: clean(x.rat, 300) } : {}), ...(x.liste === true ? { liste: true } : {}), ...(x.frisch === true ? { frisch: true } : {}) })); },
    // Beigebracht: wenn → text. auto ist der gelesene Auslöser, ohne ihn zählt nur Gesagtes
    regeln: (o, e) => {
        e.text = clean(o.text, 300); e.wenn = clean(o.wenn, 160); e.an = o.an !== false; const a = obj(o.auto), w = obj(a.wetter), r = {}; if (!["zeit", "sonne", "wetter"].includes(a.art)) return;
        r.art = a.art; if (a.art === "zeit") r.um = count(a.um, 0, 1439); if (a.art === "sonne") { r.was = a.was === "auf" ? "auf" : "unter"; r.plus = num(a.plus, 180); }
        if (["kalt", "warm", "regen", "schnee", "gewitter", "sturm"].includes(w.art)) { r.wetter = { art: w.art }; if (w.art === "kalt" || w.art === "warm") r.wetter.grad = num(w.grad, 60); if (w.nicht === true) r.wetter.nicht = true; } else if (a.art === "wetter") return;
        const t = Array.isArray(a.tage) ? [...new Set(a.tage)].filter((x) => Number.isInteger(x) && x >= 0 && x < 7).sort() : []; if (t.length) r.tage = t; if (day(a.datum)) { r.datum = a.datum; r.einmal = true; } e.auto = r;
    },
    // Je Bereich genau ein Profil, die Kennung ist der Name des Bereichs
    profile: (o, e) => { e.text = clean(o.text, 20); e.felder = Object.fromEntries(Object.entries(obj(o.felder)).filter(([k, v]) => /^[a-z]{1,20}$/.test(k) && typeof v === "string" && v.trim()).slice(0, 30).map(([k, v]) => [k, v.trim().slice(0, 4000)])); }
};
// Bringt einen neuen oder geänderten Eintrag gleich in seine geprüfte Form
export const entry = (list, o) => { const e = { id: o.id, at: o.at }; if (o.neu) e.neu = o.neu; INNER[list](o, e); return e; };
export const LISTS = ["erinnerungen", "gespraech", ...Object.keys(INNER)];
export const STYLES = ["normal", "laune", "zufall", "verrueckt", "witzig", "philosophisch", "poetisch", "staunend", "mystisch", "frech", "wissenschaftlich", "traeumerisch", "seele"], SHAPES = ["selbst", "zufall", "wechsel", "baum", "sternbild", "blume", "galaxie", "kristall", "ringe", "zellen", "dna", "atom"];
// Was sich beim eigenen Leben einzeln abschalten lässt. zeigen: gemeinsame Momente auch im Seelenbild, steht anfangs auf aus.
export const LIFE = ["mensch", "zeichen", "neugier", "momente", "frage", "vermutung", "tagesform", "geschmack", "monat", "spruch", "klang", "hoeren", "lied", "liedzeigen", "spielen", "verbinden", "wege"], FORMS_OF_DAY = ["wach", "verspielt", "nachdenklich", "still"];
const clock = (x, or) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(x) ? x : or), yes = (x) => x !== false;
// std: Stunden zwischen zwei eigenen Symbolen, 0 nur auf Wunsch, -1 nach Laune
export const SKETCH = { std: [-1, 0, 1, 2, 3, 6, 12, 24, 72, 168], platz: [30, 50, 100, 200, 300], ruhe: [0, 10, 30, 60, 120], frei: [0, 7, 15, 35, 100], antwort: ["passend", "nie", "gern"], mut: ["ausgewogen", "schlicht", "wild", "laune"] };
const sketching = (raw) => { const o = obj(raw), pick = (k, or) => (SKETCH[k].includes(o[k]) ? o[k] : or); return { an: yes(o.an), std: pick("std", 24), platz: pick("platz", 100), ruhe: pick("ruhe", 10), frei: pick("frei", 15), antwort: pick("antwort", "passend"), mut: pick("mut", "ausgewogen"), praegt: yes(o.praegt), traum: yes(o.traum), bewegung: yes(o.bewegung), wachsen: yes(o.wachsen) }; };
// std: Stunden zwischen zwei eigenen Bildern, 0 nur auf Wunsch. Je Bild sind es zwei Anfragen
export const PAINT = { std: [24, 0, 6, 12, 48, 72, 168], frei: ["frei", "nah", "wild"] };
const painting = (raw) => { const o = obj(raw), pick = (k) => (PAINT[k].includes(o[k]) ? o[k] : PAINT[k][0]); return { an: yes(o.an), std: pick("std"), frei: pick("frei"), zeigen: yes(o.zeigen) }; };
function thinking(raw) {
    const o = obj(raw);
    return { an: yes(o.an), proTag: Math.max(1, Math.min(48, Math.round(o.proTag) || 4)), von: clock(o.von, "09:00"), bis: clock(o.bis, "21:00"), traeume: yes(o.traeume), lernen: yes(o.lernen), meinungen: yes(o.meinungen), vorhaben: yes(o.vorhaben), denkart: STYLES.includes(o.denkart) ? o.denkart : "normal", gestalt: SHAPES.includes(o.gestalt) ? o.gestalt : "selbst", traumart: DREAMS.includes(o.traumart) ? o.traumart : "neutral", ...Object.fromEntries(LIFE.map((k) => [k, yes(o[k])])), zeigen: o.zeigen === true, erfinden: sketching(o.erfinden), malen: painting(o.malen), faden: THREADS.includes(o.faden) ? o.faden : "mittel", humor: HUMOR.includes(o.humor) ? o.humor : "leise", at: time(o.at) };
}
const form = (raw) => { const o = obj(raw); return { name: SHAPES.indexOf(o.name) > 2 ? o.name : "baum", warum: clean(o.warum, 200), at: time(o.at) }; };

const dayform = (raw) => { const o = obj(raw); return FORMS_OF_DAY.includes(o.form) && day(o.tag) ? { tag: o.tag, form: o.form, warum: clean(o.warum, 120), at: time(o.at) } : { tag: "", form: "wach", warum: "", at: NULL_TIME }; };
// Was Artemis an seinem Aussehen selbst gewählt hat: Einstellung → Wert, Grund und Zeitpunkt
const choice = (raw) => Object.fromEntries(Object.entries(obj(raw)).filter(([k, v]) => /^[a-zA-Z]{2,20}$/.test(k) && obj(v).wert && typeof v.wert === "string").slice(0, 60).map(([k, v]) => [k, { wert: clean(v.wert, 400), warum: clean(v.warum, 140), at: time(v.at) }]));

const order = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const later = (a, b) => (b > a ? b : a);

// Beim Gespräch gewinnt der Eintrag, der mehr weiß, etwa die später ergänzte Beschreibung eines Fotos.
// Beide Eingaben sind normalisiert. Das Ergebnis ist unabhängig von der Reihenfolge, nichts geht verloren, Gelöschtes bleibt gelöscht.
export function merge(a, b) {
    const weg = { ...a.weg };
    for (const k in b.weg) weg[k] = later(weg[k] || "", b.weg[k]);
    const geleert = later(a.geleert, b.geleert), join = (x, y, better) => { const m = new Map(); for (const e of [...x, ...y]) { const o = m.get(e.id); if (!o || better(e, o)) m.set(e.id, e); } return [...m.values()].filter((e) => !weg[e.id] || (e.neu || "") > weg[e.id]).sort(order); };   // Zurückgeholtes ist neuer als sein Löschen

    const pick = (x, y) => (x.at === y.at ? (JSON.stringify(x) >= JSON.stringify(y) ? x : y) : x.at > y.at ? x : y);
    const rest = ({ mood, ...s }) => s;
    const inner = Object.fromEntries(Object.keys(INNER).map((k) => [k, join(a[k], b[k], (n, o) => { const x = n.neu || n.at, y = o.neu || o.at; return x > y || (x === y && JSON.stringify(n) > JSON.stringify(o)); }).slice(-CAP[k])]));
    return {
        version: 3, ...inner, denken: pick(a.denken, b.denken), gestalt: pick(a.gestalt, b.gestalt), tagesform: pick(a.tagesform, b.tagesform), angebot: later(a.angebot, b.angebot),
        wahl: Object.fromEntries([...new Set([...Object.keys(a.wahl), ...Object.keys(b.wahl)])].sort().map((k) => [k, a.wahl[k] && b.wahl[k] ? pick(a.wahl[k], b.wahl[k]) : a.wahl[k] || b.wahl[k]])), stand: later(a.stand, b.stand), seele: { ...pick(rest(a.seele), rest(b.seele)), mood: pick(a.seele.mood, b.seele.mood) },
        weg: Object.fromEntries(Object.entries(weg).sort((x, y) => (x[0] < y[0] ? -1 : 1))), geleert,
        erinnerungen: join(a.erinnerungen, b.erinnerungen, (n, o) => n.at > o.at || (n.at === o.at && n.text > o.text)),
        gespraech: join(a.gespraech, b.gespraech, (n, o) => { const x = JSON.stringify(n), y = JSON.stringify(o); return x.length === y.length ? x > y : x.length > y.length; }).filter((e) => (e.neu || e.at) > geleert).slice(-KEEP)
    };
}

const fixed = (x) => (Array.isArray(x) ? x.map(fixed) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, fixed(x[k])])) : x);
export const same = (a, b) => JSON.stringify(fixed(a)) === JSON.stringify(fixed(b));

// Zeitpunkt der letzten Änderung, auch von gelöschten Einträgen
const last = (x) => Math.max(0, ...x.map((t) => Date.parse(t) || 0));
export const changedAt = (d) => last([d.seele.at, d.geleert, ...d.gespraech.map((m) => m.neu || m.at), ...d.erinnerungen.map((m) => m.neu || m.at), ...Object.values(d.weg)]);
export const innerAt = (d) => last([d.denken.at, d.gestalt.at, d.tagesform.at, ...Object.values(d.wahl).map((x) => x.at), ...Object.keys(INNER).flatMap((k) => d[k].map((e) => e.neu || e.at))]);
export function remove(d, list, i) { d.weg[i] = new Date().toISOString(); d[list] = d[list].filter((e) => e.id !== i); }

// Holt aus einer Sicherung alles zurück, was seitdem gelöscht oder geändert wurde. Was neu dazukam, bleibt.
export function revive(d, old) {
    const at = new Date(Date.now() + 1).toISOString(), b = normalize(old); let n = 0;
    for (const k of LISTS) { const have = new Map(d[k].map((e) => [e.id, e])), back = b[k].filter((e) => { const x = have.get(e.id); return !x || !same({ ...x, neu: 0 }, { ...e, neu: 0 }); }); n += back.length; for (const e of back) have.set(e.id, { ...e, neu: at }); d[k] = [...have.values()].sort(order); }
    d.seele = { ...b.seele, at, mood: d.seele.mood }; for (const k of ["denken", "gestalt"]) d[k] = { ...b[k], at }; for (const k in b.wahl) d.wahl[k] = { ...b.wahl[k], at };
    return n;
}
