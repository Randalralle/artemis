// Internetsuche über Tavily, wenn Google sie im eigenen Zugang nicht freigibt. Hinaus gehen nur die Suchwörter.
import { clean } from "./data.js";
const fail = (m, extra) => Object.assign(new Error(m), { friendly: true, ...extra });
export const MONTH = 1000, SAVE = 850;
export const validTavily = (x) => typeof x === "string" && /^tvly-[\w-]{10,200}$/.test(x);
export const ready = (n) => Boolean(n && (validTavily(n.key) || n.frei === true));
const month = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
export const used = (n) => (n && n.monat === month() ? n.n || 0 : 0);
export const counted = (n) => ({ ...n, monat: month(), n: used(n) + 1 });

// opt: { nur: [Seiten], zeit: "day|week|month|year", news, viele }. log bekommt Dauer und Antwort für den Fehlerbericht, nie die Frage.
export async function tavily(net, question, opt = {}, log) {
    if (!ready(net)) throw fail("Schalte zuerst unter „Mehr“ die Internetsuche ein.");
    const key = validTavily(net.key) ? net.key : "", t0 = Date.now(), note = (status, grund = "", info = "") => log && log({ kind: "Internetsuche", modell: key ? "tavily" : "tavily ohne Schlüssel", status, ms: Date.now() - t0, info, grund: String(grund).slice(0, 300) });
    const body = { query: clean(question, 380), max_results: opt.viele || 10, search_depth: "basic", ...(opt.news ? { topic: "news" } : { country: "germany" }), ...(opt.zeit ? { time_range: opt.zeit } : {}), ...(opt.nur ? { include_domains: opt.nur } : {}) };
    let res, a; try { res = await fetch("https://api.tavily.com/search", { method: "POST", headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : { "x-tavily-access-mode": "keyless" }) }, body: JSON.stringify(body), signal: AbortSignal.timeout(25000), referrerPolicy: "no-referrer" }); a = await res.json().catch(() => null); }
    catch (e) { note(0, e.message); throw fail("Die Internetsuche ist gerade nicht erreichbar."); }
    if (!res.ok) {
        const why = a && ((a.error && (a.error.message || a.error)) || (a.detail && (a.detail.error || a.detail))); note(res.status, typeof why === "string" ? why : JSON.stringify(why || ""));
        if (res.status === 401 || res.status === 403) throw fail(key ? "Tavily nimmt den Schlüssel nicht an. Prüf ihn unter „Mehr“, „Internetsuche“." : "Tavily verlangt inzwischen einen Schlüssel. Er ist kostenlos, trag ihn unter „Mehr“, „Internetsuche“ ein.", { leer: true });
        if (res.status === 432 || res.status === 433) throw fail("Dein Guthaben für Suchen ist bei Tavily aufgebraucht. Am Monatsanfang gibt es neues.", { leer: true });
        if (res.status === 429) throw fail(key ? "Das waren gerade zu viele Suchen. Versuch es in ein paar Minuten noch einmal." : "Ohne Schlüssel ist die Suche gerade ausgeschöpft. Mit dem kostenlosen Schlüssel von Tavily geht es weiter.", { leer: true });
        throw fail("Die Internetsuche hat die Frage nicht angenommen.");
    }
    const l = (a && Array.isArray(a.results) ? a.results : []).filter((x) => x && /^https:\/\/[^\s]{4,900}$/.test(x.url)).map((x) => ({ t: clean(x.title, 200) || new URL(x.url).hostname, u: x.url, text: clean(x.content, 1200), am: clean(x.published_date, 40) }));
    note(200, "", `${l.length} Treffer`); return l;
}
// In der Form, die auch die Google-Suche liefert
export const asText = (l) => ({ text: l.map((x) => `${x.t}${x.am ? ` (${x.am})` : ""}, ${new URL(x.u).hostname.replace(/^www\./, "")}: ${x.text}`).join("\n\n").slice(0, 9000), quellen: l.slice(0, 6).map((x) => ({ t: clean(x.t, 80), u: x.u })) });
