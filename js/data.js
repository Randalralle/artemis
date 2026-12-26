// Form der Daten und das Zusammenführen von zwei Ständen (Handy, Google Drive, Sicherung, zweites Fenster)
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
    return {
        version: 2, seele: soul, weg: gone, geleert: time(r.geleert),
        erinnerungen: items(r.erinnerungen, (o, i) => ({ id: i, at: time(o.at), text: clean(o.text, 300) })),
        gespraech: items(r.gespraech, (o, i) => {
            const e = { id: i, at: time(o.at), who: o.who === "du" ? "du" : "es", text: o.text.slice(0, 12000) };
            if (Array.isArray(o.learned) && o.learned.length) e.learned = o.learned.slice(0, 3).map((t) => clean(t, 300));
            if (Number.isInteger(o.forgot) && o.forgot > 0) e.forgot = o.forgot;
            return e;
        })
    };
}

const order = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const later = (a, b) => (b > a ? b : a);

// Beide Eingaben sind normalisiert. Das Ergebnis ist unabhängig von der Reihenfolge, nichts geht verloren, Gelöschtes bleibt gelöscht.
export function merge(a, b) {
    const weg = { ...a.weg };
    for (const k in b.weg) weg[k] = later(weg[k] || "", b.weg[k]);
    const geleert = later(a.geleert, b.geleert), join = (x, y, better) => { const m = new Map(); for (const e of [...x, ...y]) { const o = m.get(e.id); if (!o || better(e, o)) m.set(e.id, e); } return [...m.values()].filter((e) => !weg[e.id]).sort(order); };
    const pick = (x, y) => (x.at === y.at ? (JSON.stringify(x) >= JSON.stringify(y) ? x : y) : x.at > y.at ? x : y);
    const rest = ({ mood, ...s }) => s;
    return {
        version: 2, seele: { ...pick(rest(a.seele), rest(b.seele)), mood: pick(a.seele.mood, b.seele.mood) },
        weg: Object.fromEntries(Object.entries(weg).sort((x, y) => (x[0] < y[0] ? -1 : 1))), geleert,
        erinnerungen: join(a.erinnerungen, b.erinnerungen, (n, o) => n.at > o.at || (n.at === o.at && n.text > o.text)),
        gespraech: join(a.gespraech, b.gespraech, (n, o) => JSON.stringify(n) > JSON.stringify(o)).filter((e) => e.at > geleert).slice(-KEEP)
    };
}

const fixed = (x) => (Array.isArray(x) ? x.map(fixed) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, fixed(x[k])])) : x);
export const same = (a, b) => JSON.stringify(fixed(a)) === JSON.stringify(fixed(b));
