// Jobsuche über mehrere Portale. Läuft bei GitHub (.github/suche.mjs), Artemis selbst holt nur das verschlüsselte Ergebnis.
const clean = (x, n) => (typeof x === "string" ? x : "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim().slice(0, n);
const hash = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
// Woran ein Treffer wiedererkannt wird, auch wenn er in mehreren Portalen steht
export const mark = (x) => hash((x.t + "|" + (x.wer || "")).toLowerCase().replace(/\(?[mwdfx](\s*[/|]\s*[mwdfx])+\)?|[^\p{L}\p{N}|]/gu, ""));
export const TIMES = { egal: "egal", voll: "Vollzeit", teil: "Teilzeit", mini: "Minijob" }, DAYS = 30, MAX = 60;
export const terms = (a) => [...new Set(a.was.split(/[,;\n]| oder /).map((x) => clean(x, 80)).filter(Boolean))].slice(0, 3);

// ---- Verschlüsseln: Das Projekt ist öffentlich, lesen kann das Ergebnis nur, wer den Schlüssel hat
const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 8190) s += String.fromCharCode(...u.subarray(i, i + 8190)); return btoa(s); }, bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)), aes = (k, use) => crypto.subtle.importKey("raw", bytes(k), "AES-GCM", false, [use]);
export const newKey = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export async function seal(x, key) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { v: 1, iv: b64(iv), daten: b64(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aes(key, "encrypt"), new TextEncoder().encode(JSON.stringify(x))))) }; }
export async function unseal(x, key) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(x.iv) }, await aes(key, "decrypt"), bytes(x.daten)))); }
// Der Auftrag, den man einmal als Geheimnis bei GitHub einfügt. Persönliches aus dem Profil und „Worauf achten“ bleiben draußen.
export function order(fern, agents) {
    const l = agents.map((a) => ({ id: a.id, was: a.was, wo: a.wo, km: a.km, zeit: a.zeit, leih: a.leih, nicht: a.nicht })).sort((a, b) => (a.id < b.id ? -1 : 1)), ada = fern.ada && fern.ada.id ? { id: fern.ada.id, key: fern.ada.key } : null;
    return { v: 1, key: fern.key, ada, l, stand: hash(JSON.stringify([ada, l])) };
}
export const packed = (o) => b64(new TextEncoder().encode(JSON.stringify(o)));
export const parsed = (t) => JSON.parse(new TextDecoder().decode(bytes(t.trim())));

// ---- Die Portale. get(adresse, köpfe) → JSON
const num = (n) => Number(n).toLocaleString("de-DE", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }), span = (a, b) => (a && b && a !== b ? `${num(a)} bis ${num(b)}` : num(a || b));
const link = (u) => (typeof u === "string" && /^https:\/\/[^\s]{4,900}$/.test(u) ? u : ""), date = (x) => { const d = new Date(x); return Number.isFinite(+d) ? d.toISOString().slice(0, 10) : ""; };
export async function agentur(a, was, get) {
    const p = new URLSearchParams({ was, size: 100, page: 1, veroeffentlichtseit: DAYS, ...(a.wo ? { wo: a.wo, umkreis: a.km } : {}), ...(a.leih ? {} : { zeitarbeit: false }), ...({ voll: { arbeitszeit: "vz" }, teil: { arbeitszeit: "tz" } }[a.zeit] || {}) });
    const r = await get(`https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs?${p}`, { "X-API-Key": "jobboerse-jobsuche" }); if (!r || !Number.isFinite(r.maxErgebnisse)) throw new Error("unerwartete Antwort");
    return (r.ergebnisliste || []).filter((x) => x.referenznummer && x.stellenangebotsart !== "SELBSTAENDIGKEIT" && (x.stellenangebotsart !== "AUSBILDUNG" || /ausbildung|azubi|lehre/i.test(was))).map((x) => {
        const o = ((x.stellenlokationen || [])[0] || {}).adresse || {}, pay = x.festgehalt || x.gehaltsspanneVon || x.gehaltsspanneBis, part = ["Vormittag", "Nachmittag", "Abend", "Flexibel"].some((k) => x["arbeitszeitTeilzeit" + k]), per = { STUNDENLOHN: "je Stunde", MONATSLOHN: "im Monat", MONATSGEHALT: "im Monat", JAHRESGEHALT: "im Jahr" }[x.verguetungsangabe] || "";
        return { von: "Arbeitsagentur", t: x.stellenangebotsTitel || x.hauptberuf, wer: x.firma, ort: [o.plz, o.ort].filter(Boolean).join(" "), km: x.entfernung, preis: pay ? `${x.festgehalt ? num(x.festgehalt) : span(x.gehaltsspanneVon, x.gehaltsspanneBis)} Euro ${per}`.trim() : "", am: date(x.datumErsteVeroeffentlichung), u: `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(x.referenznummer)}`, mini: x.istGeringfuegigeBeschaeftigung === true,
            info: [x.arbeitszeitVollzeit ? "Vollzeit" : "", part ? "Teilzeit" : "", x.istGeringfuegigeBeschaeftigung ? "Minijob" : "", { UNBEFRISTET: "unbefristet", BEFRISTET: "befristet" }[x.vertragsdauer], x.arbeitszeitSchichtNachtWochenende ? "Schicht, Nacht oder Wochenende" : "", x.homeofficemoeglich ? "Homeoffice möglich" : "", x.quereinstiegGeeignet ? "Quereinstieg möglich" : ""].filter(Boolean).join(", ") };
    });
}
export async function adzuna(a, was, get, ada) {
    const p = new URLSearchParams({ app_id: ada.id, app_key: ada.key, what: was, results_per_page: 50, max_days_old: DAYS, "content-type": "application/json", ...(a.wo ? { where: a.wo, distance: a.km } : {}), ...({ voll: { full_time: 1 }, teil: { part_time: 1 } }[a.zeit] || {}) });
    const r = await get(`https://api.adzuna.com/v1/api/jobs/de/search/1?${p}`); if (!r || !Array.isArray(r.results)) throw new Error("unerwartete Antwort");
    return r.results.map((x) => ({ von: "Adzuna", t: x.title, wer: (x.company || {}).display_name, ort: (x.location || {}).display_name, preis: String(x.salary_is_predicted) !== "1" && (x.salary_min || x.salary_max) ? `${span(Math.round(x.salary_min), Math.round(x.salary_max))} Euro im Jahr` : "", am: date(x.created), u: x.redirect_url, info: [{ full_time: "Vollzeit", part_time: "Teilzeit" }[x.contract_time], clean(x.description, 260)].filter(Boolean).join(". ") }));
}
const plain = (t) => String(t || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss"), CITY = { muenchen: "munich", koeln: "cologne", nuernberg: "nuremberg", hannover: "hanover" };
// Arbeitnow kennt weder Suchwort noch Ort, deshalb wird hier ausgesiebt
export function arbeitnow(a, was, all) {
    const words = plain(was).split(/[^a-z0-9]+/).filter((x) => x.length > 3), city = plain(a.wo).replace(/\d+/g, "").trim().split(/[ ,(/]/)[0];
    return all.filter((x) => { const t = plain(x.title), o = plain(x.location); return words.length && words.every((w) => t.includes(w.replace(/(?:innen|in|er|en|e)$/, ""))) && (!city || o.includes(city) || (CITY[city] && o.includes(CITY[city]))); })
        .map((x) => ({ von: "Arbeitnow", t: x.title, wer: x.company_name, ort: x.location, preis: "", am: date(x.created_at * 1000), u: x.url, info: [...(x.job_types || []), x.remote ? "Homeoffice möglich" : ""].filter(Boolean).join(", ") }));
}

const LEASE = /zeitarbeit|personaldienst|personalservice|personalleasing|arbeitnehmerüberlassung|\b(?:randstad|adecco|manpower|persona service|timepartner|tempton|piening|dis ag|i\.k\. hofmann|unique personal|arwa|orizon|avitea|expertum|synergie personal|zag personal)\b/i;
// Aussieben, Doppeltes zusammenlegen, das Frischeste und Passendste nach vorn
export function sift(a, lists, now = Date.now()) {
    const no = String(a.nicht || "").split(/[,;\n]/).map((x) => plain(x).trim()).filter((x) => x.length > 1), out = new Map();
    for (const l of lists) l.forEach((x, i) => {
        const e = { t: clean(x.t, 160), wer: clean(x.wer, 100), ort: clean(x.ort, 100), preis: clean(x.preis, 80), info: clean(x.info, 400), u: link(x.u), am: x.am, von: x.von, ...(Number.isFinite(x.km) ? { km: Math.round(x.km) } : {}) }; if (!e.t || !e.u) return;
        const all = plain(`${e.t} ${e.wer} ${e.info}`), old = x.am ? (now - Date.parse(x.am)) / 86400000 : 15; if (old > DAYS + 2 || no.some((w) => all.includes(w)) || (!a.leih && (LEASE.test(`${e.wer} ${e.t}`) || /\bpersonal(?:kontakter|management|partner|vermittlung|agentur|lösung\w*|gesellschaft)?\b.*(?:gmbh|ag|kg|nl)\b/i.test(e.wer))) || (a.zeit === "mini" && !x.mini && !/minijob|geringfuegig|aushilfe|520|556|603/.test(all))) return;
        const id = mark(e), rank = i * 0.4 + old, was = out.get(id); if (was) { if (!was.von.includes(e.von)) was.von += `, ${e.von}`; for (const k of ["preis", "info", "ort"]) was[k] = was[k] || e[k]; was.rank = Math.min(was.rank, rank); } else out.set(id, { id, ...e, rank });
    });
    return [...out.values()].sort((x, y) => x.rank - y.rank).slice(0, MAX).map(({ rank, ...x }) => x);
}
// Alle Aufträge durchgehen. Fällt ein Portal aus, zählen die anderen.
export async function search(o, get, all = []) {
    const state = {}, note = (n, e) => { const s = (state[n] = state[n] || { ok: 0, fehler: "" }); if (e) s.fehler = String(e.message || e).slice(0, 80); else s.ok++; }, l = [];
    for (const a of o.l) {
        const lists = []; for (const was of terms(a)) { for (const [n, f] of [["Arbeitsagentur", () => agentur(a, was, get)], ...(o.ada ? [["Adzuna", () => adzuna(a, was, get, o.ada)]] : [])]) try { lists.push(await f()); note(n); } catch (e) { note(n, e); } lists.push(arbeitnow(a, was, all)); }
        l.push({ id: a.id, treffer: sift(a, lists) });
    }
    return { l, portale: state };
}
