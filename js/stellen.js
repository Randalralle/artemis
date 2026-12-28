// Jobsuche über mehrere Portale. Läuft bei GitHub (.github/suche.mjs), Artemis selbst holt nur das verschlüsselte Ergebnis.
const clean = (x, n) => (typeof x === "string" ? x : "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim().slice(0, n);
const hash = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
// Woran ein Treffer wiedererkannt wird, auch wenn er in mehreren Portalen steht
const core = (t) => String(t || "").toLowerCase().replace(/\(?\b[mwdfxgn]\b(\s*[/|,]\s*\b(?:[mwdfxgn]|divers)\b)+\)?/g, " ").replace(/[*:/_]\s*-?in(?:nen)?\b/g, "").replace(/[^\p{L}\p{N}]/gu, ""), firm = (t) => core(String(t || "").toLowerCase().replace(/\b(?:gmbh|mbh|ag|kg|kgaa|ohg|se|ug|e\.? ?v\.?|e\.? ?k\.?|co|inc|ltd|deutschland|germany)\b/g, " "));
export const mark = (x) => hash(core(x.t) + "|" + firm(x.wer));
// Dieselbe Stelle, auch wenn die Firma im anderen Portal etwas anders geschrieben ist
export const same = (x, y) => { if (core(x.t) !== core(y.t)) return false; const a = firm(x.wer), b = firm(y.wer); return a === b || (Math.min(a.length, b.length) > 3 && (a.startsWith(b) || b.startsWith(a))); };
export const TIMES = { egal: "egal", voll: "Vollzeit", teil: "Teilzeit", mini: "Minijob" }, DAYS = 30, MAX = 60, HOME = { egal: "auch reine Homeoffice-Stellen", nein: "keine reinen Homeoffice-Stellen", nur: "nur mit Homeoffice" };
export const terms = (a) => [...new Set(a.was.split(/[,;\n]| oder /).map((x) => clean(x, 80)).filter(Boolean))].slice(0, 6);

// ---- Verschlüsseln: Das Projekt ist öffentlich, lesen kann das Ergebnis nur, wer den Schlüssel hat
const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 8190) s += String.fromCharCode(...u.subarray(i, i + 8190)); return btoa(s); }, bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)), aes = (k, use) => crypto.subtle.importKey("raw", bytes(k), "AES-GCM", false, [use]);
export const newKey = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export async function seal(x, key) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { v: 1, iv: b64(iv), daten: b64(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aes(key, "encrypt"), new TextEncoder().encode(JSON.stringify(x))))) }; }
export async function unseal(x, key) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(x.iv) }, await aes(key, "decrypt"), bytes(x.daten)))); }
// ---- Wann ein Agent dran ist. GitHub weckt die Suche alle halbe Stunde, oft verspätet. Versäumtes wird nachgeholt.
export const OFTEN = { t1: "einmal am Tag", t2: "zweimal am Tag", t3: "dreimal am Tag", t4: "alle 6 Stunden", t8: "alle 3 Stunden", wt: "montags bis freitags", w1: "einmal in der Woche, montags" };
const berlin = (x) => Date.parse(new Date(x).toLocaleString("sv-SE", { timeZone: "Europe/Berlin" }).replace(" ", "T") + "Z");
export const hours = (a) => { const [h, m] = (/^\d\d:\d\d$/.test(a.uhr) ? a.uhr : "06:00").split(":").map(Number), n = Number((/^t(\d)$/.exec(a.oft) || [])[1]) || 1; return Array.from({ length: n }, (_, i) => ((h * 60 + m + (i * 1440) / n) % 1440)).sort((x, y) => x - y); };
export const clock = (a) => hours(a).map((m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
export function isTime(a, last, now = Date.now()) {
    const t = berlin(now), was = last ? berlin(last) : 0, day0 = t - (t % 86400000);
    for (let i = 0; i < 8; i++) { const day = day0 - i * 86400000, w = new Date(day).getUTCDay(); if ((a.oft === "wt" && (w === 0 || w === 6)) || (a.oft === "w1" && w !== 1)) continue; for (const m of hours(a).toReversed()) if (day + m * 60000 <= t) return was < day + m * 60000; }
    return false;
}
// Der Auftrag. Er geht verschlüsselt mit dem Startknopf mit oder steht im Geheimnis bei GitHub. Profil und „Worauf achten“ bleiben draußen.
export function order(fern, agents, net = null, more = {}) {
    const l = agents.map((a) => ({ id: a.id, art: a.art, was: a.was, wo: a.wo, km: a.km, zeit: a.zeit, leih: a.leih, nicht: a.nicht, heim: a.heim, oft: a.oft, uhr: a.uhr, fragen: a.fragen || [] })).sort((a, b) => (a.id < b.id ? -1 : 1)), ada = fern.ada && fern.ada.id ? { id: fern.ada.id, key: fern.ada.key } : null, netz = net && (net.key || net.frei) ? { key: net.key || "", frei: net.frei === true } : null;
    return { v: 2, key: fern.key, ada, netz, l, stand: hash(JSON.stringify([ada, netz, l])), ...more };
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
        return { von: "Arbeitsagentur", t: x.stellenangebotsTitel || x.hauptberuf, wer: x.firma, ort: [o.plz, o.ort].filter(Boolean).join(" "), km: x.entfernung, preis: pay ? `${x.festgehalt ? num(x.festgehalt) : span(x.gehaltsspanneVon, x.gehaltsspanneBis)} Euro ${per}`.trim() : "", am: date(x.datumErsteVeroeffentlichung), ref: x.referenznummer, heim: x.homeofficemoeglich === true, u: `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(x.referenznummer)}`, mini: x.istGeringfuegigeBeschaeftigung === true,
            info: [x.arbeitszeitVollzeit ? "Vollzeit" : "", part ? "Teilzeit" : "", x.istGeringfuegigeBeschaeftigung ? "Minijob" : "", { UNBEFRISTET: "unbefristet", BEFRISTET: "befristet" }[x.vertragsdauer], x.arbeitszeitSchichtNachtWochenende ? "Schicht, Nacht oder Wochenende" : "", x.homeofficemoeglich ? "Homeoffice möglich" : "", x.quereinstiegGeeignet ? "Quereinstieg möglich" : ""].filter(Boolean).join(", ") };
    });
}
export async function adzuna(a, was, get, ada) {
    const p = new URLSearchParams({ app_id: ada.id, app_key: ada.key, what: was, results_per_page: 50, max_days_old: DAYS, "content-type": "application/json", ...(a.wo ? { where: a.wo, distance: a.km } : {}), ...({ voll: { full_time: 1 }, teil: { part_time: 1 } }[a.zeit] || {}) });
    const r = await get(`https://api.adzuna.com/v1/api/jobs/de/search/1?${p}`); if (!r || !Array.isArray(r.results)) throw new Error("unerwartete Antwort");
    return r.results.map((x) => ({ von: "Adzuna", t: x.title, wer: (x.company || {}).display_name, ort: (x.location || {}).display_name, preis: String(x.salary_is_predicted) !== "1" && (x.salary_min || x.salary_max) ? `${span(Math.round(x.salary_min), Math.round(x.salary_max))} Euro im Jahr` : "", am: date(x.created), u: x.redirect_url, text: x.description, info: [{ full_time: "Vollzeit", part_time: "Teilzeit" }[x.contract_time], clean(x.description, 260)].filter(Boolean).join(". ") }));
}
const plain = (t) => String(t || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss"), CITY = { muenchen: "munich", koeln: "cologne", nuernberg: "nuremberg", hannover: "hanover" };
// Manche Portale kennen weder Suchwort noch Ort, deshalb wird hier ausgesiebt
const town = (a) => plain(a.wo).replace(/\d+/g, "").trim().split(/[ ,(/]/)[0], near = (a, t) => { const c = town(a), o = plain(t); return !c || o.includes(c) || Boolean(CITY[c] && o.includes(CITY[c])); };
const fits = (title, was) => { const t = plain(title), words = plain(was).split(/[^a-z0-9]+/).filter((x) => x.length > 3 || /^(?:it|sap|hr|ux|ui|pr|php|sql|cnc|sps|arzt|koch)$/.test(x)); return words.length > 0 && words.every((w) => (w.length < 4 ? new RegExp(`\\b${w}\\b`).test(t) : t.includes(w.replace(/(?:innen|in|er|en|e)$/, "")))); };
export const arbeitnow = (a, was, all) => all.filter((x) => fits(x.title, was) && near(a, x.location)).map((x) => ({ von: "Arbeitnow", t: x.title, wer: x.company_name, ort: x.location, preis: "", am: date(x.created_at * 1000), u: x.url, text: x.description, heim: x.remote === true, info: [...(x.job_types || []), x.remote ? "Homeoffice möglich" : ""].filter(Boolean).join(", ") }));
const pay = (a, b, c) => (a || b ? `${span(Number(a) || 0, Number(b) || 0)} ${{ EUR: "Euro", USD: "Dollar", GBP: "Pfund" }[c] || c || ""} im Jahr`.replace(/ +/g, " ") : ""), HERE = /germany|deutschland|europe|\beu\b|emea|dach|worldwide|anywhere/i, FULL = { full_time: "Vollzeit", "full-time": "Vollzeit", "full time": "Vollzeit", part_time: "Teilzeit", "part-time": "Teilzeit", "part time": "Teilzeit", contract: "befristet" }, sort = (t) => FULL[String(t || "").toLowerCase()] || "";
// Reine Homeoffice-Stellen, meist auf Englisch
export async function himalayas(a, was, get) { const r = await get(`https://himalayas.app/jobs/api/search?${new URLSearchParams({ country: "Germany", q: was })}`); if (!r || !Array.isArray(r.jobs)) throw new Error("unerwartete Antwort"); return r.jobs.filter((x) => fits(x.title, was)).map((x) => ({ von: "Himalayas", t: x.title, wer: x.companyName, ort: "Homeoffice", heim: true, preis: x.salaryPeriod === "annual" ? pay(x.minSalary, x.maxSalary, x.currency) : "", am: date(x.pubDate * 1000), u: x.applicationLink, text: x.description, info: [sort(x.employmentType), "Homeoffice"].filter(Boolean).join(", ") })); }
export async function jobicy(a, was, get) { const r = await get(`https://jobicy.com/api/jobs?${new URLSearchParams({ count: 50, geo: "germany", tag: was })}`); if (!r || !Array.isArray(r.jobs)) throw new Error("unerwartete Antwort"); return r.jobs.filter((x) => fits(x.jobTitle, was)).map((x) => ({ von: "Jobicy", t: clean(x.jobTitle, 160), wer: x.companyName, ort: "Homeoffice", heim: true, preis: x.salaryPeriod === "yearly" ? pay(x.salaryMin, x.salaryMax, x.salaryCurrency) : "", am: date(x.pubDate), u: x.url, text: x.jobDescription, info: [sort((x.jobType || [])[0]), "Homeoffice"].filter(Boolean).join(", ") })); }
export const remotive = (a, was, all) => all.filter((x) => fits(x.title, was) && HERE.test(x.candidate_required_location)).map((x) => ({ von: "Remotive", t: x.title, wer: x.company_name, ort: "Homeoffice", heim: true, preis: x.salary, am: date(x.publication_date), u: x.url, text: x.description, info: [sort(x.job_type), "Homeoffice"].filter(Boolean).join(", ") }));
export const remoteok = (a, was, all) => all.filter((x) => x.position && fits(x.position, was) && (!x.location || HERE.test(x.location))).map((x) => ({ von: "Remote OK", t: x.position, wer: x.company, ort: "Homeoffice", heim: true, preis: pay(x.salary_min, x.salary_max, "USD"), am: date(x.date), u: x.url, text: x.description, info: "Homeoffice" }));
// RSS ohne Hilfsmittel lesen
const entity = (t) => t.replace(/&(?:lt|gt|quot|apos|nbsp|amp|#x?[\da-f]+);/gi, (e) => ({ "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'", "&nbsp;": " ", "&amp;": "&" })[e.toLowerCase()] || (() => { const n = /^&#x/i.test(e) ? parseInt(e.slice(3), 16) : parseInt(e.slice(2), 10); return n > 31 && n < 1114112 ? String.fromCodePoint(n) : " "; })());
export const rss = (t) => String(t).split(/<item[\s>]/).slice(1).map((x) => Object.fromEntries(["title", "link", "description", "pubDate"].map((k) => { const m = new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`).exec(x), v = m ? m[1].trim() : "", c = /^<!\[CDATA\[([\s\S]*?)\]\]>$/.exec(v); return [k, c ? c[1] : entity(v)]; })));
export const techjobs = (a, was, all) => all.map((x) => ({ x, m: /^(.*) @ (.*?)(?: \[([^\]]*)\])?$/.exec(clean(x.title, 300)) })).filter(({ x, m }) => m && fits(m[1], was) && (a.heim === "nur" || near(a, `${m[1]} ${m[2]} ${x.description}`))).map(({ x, m }) => ({ von: "GermanTechJobs", t: m[1], wer: m[2], ort: a.wo, preis: m[3] ? `${m[3].replace("€", "Euro").replace(" - ", " bis ")} im Jahr` : "", am: date(x.pubDate), u: x.link.split("?")[0], text: x.description, heim: /remote|homeoffice|home office/i.test(x.description), info: /remote|homeoffice|home office/i.test(x.description) ? "Homeoffice möglich" : "" }));
export const bund = (a, was, all) => all.filter((x) => fits(x.title, was) && near(a, `${x.title} ${x.description}`)).map((x) => ({ von: "Bund.de", t: clean(x.title, 160), wer: clean((/(?:Arbeitgeber|Behörde)[^:]*:([^<\n]*)/.exec(x.description) || [])[1], 100), ort: a.wo, preis: "", am: date(x.pubDate), u: x.link, text: x.description, info: "Öffentlicher Dienst" }));
export const BUND = "https://www.service.bund.de/Content/Globals/Functions/RSSFeed/RSSGenerator_Stellen.xml", TECH = "https://germantechjobs.de/rss";

const LEASE = /zeitarbeit|personaldienst|personalservice|personalleasing|arbeitnehmerüberlassung|\b(?:randstad|adecco|manpower|persona service|timepartner|tempton|piening|dis ag|i\.k\. hofmann|unique personal|arwa|orizon|avitea|expertum|synergie personal|zag personal)\b/i;
// Der Anzeigentext mit Absätzen, für die Bewertung und das Anschreiben
export const words = (t) => entity(String(t || "").replace(/<(?:br|\/p|\/li|\/h\d|\/div|\/ul)[^>]*>/gi, "\n").replace(/<li[^>]*>/gi, "- ").replace(/<[^>]*>/g, " ").replace(/\*\*/g, "")).replace(/[ \t\r]+/g, " ").replace(/ *\n\s*/g, "\n").trim().slice(0, 3500);
// Aussieben, Doppeltes zusammenlegen, das Frischeste und Passendste nach vorn
export function sift(a, lists, now = Date.now()) {
    const no = String(a.nicht || "").split(/[,;\n]/).map((x) => plain(x).trim()).filter((x) => x.length > 1), out = new Map();
    for (const l of lists) l.forEach((x, i) => {
        const e = { t: clean(x.t, 160), wer: clean(x.wer, 100), ort: clean(x.ort, 100), preis: clean(x.preis, 80), info: clean(x.info, 400), u: link(x.u), am: x.am, von: x.von, text: words(x.text), ref: x.ref || "", ...(Number.isFinite(x.km) ? { km: Math.round(x.km) } : {}) }; if (!e.t || !e.u) return;
        const all = plain(`${e.t} ${e.wer} ${e.info}`), old = x.am ? (now - Date.parse(x.am)) / 86400000 : 15; if (old > DAYS + 2 || (a.heim === "nur" && !x.heim) || no.some((w) => all.includes(w)) || (!a.leih && (LEASE.test(`${e.wer} ${e.t}`) || /\bpersonal(?:kontakter|management|partner|vermittlung|agentur|lösung\w*|gesellschaft)?\b.*(?:gmbh|ag|kg|nl)\b/i.test(e.wer))) || (a.zeit === "mini" && !x.mini && !/minijob|geringfuegig|aushilfe|520|556|603/.test(all))) return;
        const id = mark(e), rank = i * 0.4 + old, was = out.get(id) || [...out.values()].find((y) => same(y, e)); if (was) { if (!was.von.includes(e.von)) was.von += `, ${e.von}`; for (const k of ["preis", "info", "ort", "ref"]) was[k] = was[k] || e[k]; if (e.text.length > was.text.length) was.text = e.text; was.rank = Math.min(was.rank, rank); } else out.set(id, { id, ...e, rank });
    });
    let away = 0; return [...out.values()].sort((x, y) => x.rank - y.rank).filter((x) => a.heim === "nur" || x.ort !== "Homeoffice" || ++away <= 15).slice(0, MAX).map(({ rank, ...x }) => x);
}
// Alle Aufträge durchgehen, die dran sind. Fällt ein Portal aus, zählen die anderen. prev: das letzte Ergebnis, find: Internetsuche
export async function search(o, get, prev = {}, find = null, now = Date.now()) {
    const state = {}, note = (n, e) => { const s = (state[n] = state[n] || { ok: 0, fehler: "" }); if (e) s.fehler = String(e.message || e).slice(0, 80); else s.ok++; }, last = new Map((prev.l || []).map((x) => [x.id, x])), old = prev.texte || {}, texte = {}, geholt = { ...prev.geholt }, box = {}, due = o.l.filter((a) => (o.jetzt || []).includes(a.id) || isTime(a, (last.get(a.id) || {}).at, now)), l = [];
    // Ganze Listen nur einmal je Lauf, große und knappe höchstens alle sechs Stunden
    const pool = async (n, load, rest) => { if (!(n in box)) { box[n] = []; if (!rest || o.jetzt?.length || !(now - geholt[n] < 21600000)) try { box[n] = await load(); geholt[n] = now; note(n); } catch (e) { note(n, e); } } return box[n]; };
    for (const a of o.l) {
        const was = last.get(a.id); if (!due.includes(a)) { if (was) { l.push(was); for (const t of was.treffer) if (old[t.id]) texte[t.id] = old[t.id]; } continue; }
        const lists = [], netz = [];
        if (!a.art || a.art === "job") {
            const board = async () => { const out = []; for (let p = 1; p < 4; p++) out.push(...((await get(`https://www.arbeitnow.com/api/job-board-api?page=${p}`)).data || [])); return out; }, away = a.heim !== "nein" && a.zeit !== "mini", lots = [["Arbeitnow", arbeitnow, board, false], ["GermanTechJobs", techjobs, async () => rss(await get(TECH, {}, true)), true], ["Bund.de", bund, async () => rss(await get(BUND, {}, true)), true], ...(away ? [["Remotive", remotive, async () => (await get("https://remotive.com/api/remote-jobs")).jobs || [], true], ["Remote OK", remoteok, async () => (await get("https://remoteok.com/api")).slice(1), true]] : [])];
            const jobs = [["Arbeitsagentur", agentur], ...(o.ada ? [["Adzuna", (x, y, g) => adzuna(x, y, g, o.ada)]] : []), ...(away ? [["Himalayas", himalayas], ["Jobicy", jobicy]] : [])];
            await Promise.all([...jobs.map(async ([n, f]) => { for (const w of terms(a)) try { lists.push(await f(a, w, get)); note(n); } catch (e) { note(n, e); } }), ...lots.map(async ([n, f, load, rest]) => { const all = await pool(n, load, rest); for (const w of terms(a)) lists.push(f(a, w, all)); })]);
        }
        if (find) for (const q of (a.fragen || []).slice(0, 3)) try { netz.push(...(await find(q)).slice(0, 10)); note("Internetsuche"); } catch (e) { note("Internetsuche", e); }
        const hits = sift(a, lists, now), open = hits.filter((x) => x.ref && !old[x.id] && x.text.length < 300);
        // Den vollen Text der Arbeitsagentur gibt es nur einzeln
        await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = open.shift()); ) try { x.text = words((await get(`https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/jobdetails/${btoa(x.ref)}`, { "X-API-Key": "jobboerse-jobsuche" })).stellenangebotsBeschreibung); } catch (e) { /* dann bleibt es bei der Kurzfassung */ } }));
        l.push({ id: a.id, at: new Date(now).toISOString(), treffer: hits.map(({ text, ref, ...x }) => { const t = text || old[x.id] || ""; if (t) texte[x.id] = t; return x; }), netz });
    }
    return { l, texte, geholt, portale: due.length ? state : prev.portale || {}, gesucht: due.length };
}
