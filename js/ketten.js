// Modellketten: misst, welche Gemini-Modelle bei normalen Fragen und bei der Google-Suche schnell und zuverlässig antworten, und ordnet sie
const ROUNDS = 3, SEARCHES = 2, SIDE = 4;
const NAME = /^gemini-[\w.-]{1,80}$/, nr = (n) => Number((/\d+(\.\d+)?/.exec(n) || [0])[0]);
const median = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

// Malt, filmt, schreibt nur mit oder ist für Programmierer: Das kann kein Gespräch führen
const OTHER = /banana|omni|transcribe|customtools|image|tts|audio|live|embedding/;
// Alle Modelle, die eingestellten zuerst, dann die neuesten. Nur ein zweiter Name für dasselbe Modell wird nicht doppelt gemessen.
export function candidates(list, must = []) {
    const all = list.filter((n) => NAME.test(n) && !OTHER.test(n)), twin = (n) => /-latest$/.test(n) || (/-\d{3}$/.test(n) && all.includes(n.replace(/-\d{3}$/, "")));
    return [...new Set([...must.filter((n) => all.includes(n)), ...all.filter((n) => !twin(n)).sort((a, b) => nr(b) - nr(a) || a.localeCompare(b))])];
}
// Zuverlässigkeit zählt zuerst, dann das Tempo. Jeder Ausfall kostet so viel wie acht Sekunden Warten.
export function rank(runs) {
    return Object.entries(runs).map(([m, r]) => ({ m, n: r.n, ok: r.ms.length, ms: r.ms.length ? median(r.ms) : 0, grund: r.grund || "" })).filter((x) => x.ok && x.ok * 2 > x.n)
        .sort((a, b) => (a.ms + (8000 * (a.n - a.ok)) / a.n) - (b.ms + (8000 * (b.n - b.ok)) / b.n));
}
// Fehler, nach denen ein weiterer Versuch mit diesem Modell jetzt nichts bringt
const hopeless = (e) => [400, 404].includes(e.status) || (e.status === 429 && e.tag) || e.ohneSuche;

// probe(modell, art) stellt eine kleine Frage, wirft bei Fehlern und liefert die Dauer in Millisekunden. step(satz, fertig 0 bis 1) meldet den Stand.
export async function measure(names, probe, step = () => {}) {
    const total = names.length * (ROUNDS + SEARCHES); let done = 0;
    const round = async (list, kind, runs, title) => {
        const queue = [...list];
        await Promise.all(Array.from({ length: Math.min(SIDE, queue.length) }, async () => {
            for (let m; (m = queue.shift()); ) {
                step(`${title}: ${m}`, done / total); const r = (runs[m] = runs[m] || { n: 0, ms: [] }); r.n++;
                try { r.ms.push(Math.round(await probe(m, kind))); }
                // Abgebrochen, ohne Netz oder falscher Schlüssel: Dann sagt die Messung nichts über die Modelle
                catch (e) { queue.length = e.stop ? 0 : queue.length; if (e.stop) throw e; r.grund = e.message; r.aus = r.aus || hopeless(e); }
                done++;
            }
        }));
    };
    const normal = {}, suche = {};
    for (let i = 1; i <= ROUNDS; i++) await round(names.filter((m) => !normal[m] || !normal[m].aus), "normal", normal, `Gespräch, Runde ${i} von ${ROUNDS}`);
    done = names.length * ROUNDS; for (let i = 1; i <= SEARCHES; i++) await round(names.filter((m) => !suche[m] || !suche[m].aus), "suche", suche, `Suche, Runde ${i} von ${SEARCHES}`);
    const a = rank(normal), b = rank(suche), out = (runs, kette) => Object.keys(runs).filter((m) => !kette.some((x) => x.m === m)).map((m) => ({ m, grund: runs[m].grund || "Zu unzuverlässig" }));
    return { at: Date.now(), normal: a, suche: b, raus: { normal: out(normal, a), suche: out(suche, b) } };
}
// Gespräche gehen, aber jede Suche lehnt Google wegen des Kontingents ab: Dann ist sie im eigenen Zugang nicht dabei
export const noSearch = (k) => Boolean(k && (k.normal || []).length && !(k.suche || []).length && ((k.raus || {}).suche || []).some((x) => /Limit|limit|enthalten/.test(x.grund)));
// Die benutzbare Reihenfolge, leer bei ausgeschalteten Ketten
export function order(k, kind) { return k && k.an && Array.isArray(k[kind]) ? k[kind].map((x) => x && x.m).filter((m) => typeof m === "string" && NAME.test(m)) : []; }
