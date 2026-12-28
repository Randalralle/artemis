// Läuft bei GitHub. Das Protokoll ist öffentlich, deshalb steht darin nie, wonach gesucht wurde oder was herauskam.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { TECH, adzuna, agentur, himalayas, jobicy, parsed, rss, seal, search, unseal } from "../js/stellen.js";
import { SOURCE, read as recalls } from "../js/rueckruf.js";
import { ready, tavily } from "../js/tavily.js";
const get = async (u, headers = {}, text = false) => { for (let i = 0; ; i++) try { const r = await fetch(u, { headers: { accept: text ? "application/rss+xml, application/xml, text/xml" : "application/json", "user-agent": "Mozilla/5.0 (compatible; Jobsuche/1.0)", ...headers }, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw Object.assign(new Error(`Status ${r.status}`), { fest: r.status < 500 && r.status !== 429 }); return await (text ? r.text() : r.json()); } catch (e) { if (e.fest || i > 0) throw new Error(/^Status/.test(e.message) ? e.message : "nicht erreichbar"); await new Promise((ok) => setTimeout(ok, 4000)); } };
const stop = (m) => { console.log(`::error::${m}`); process.exitCode = 1; }, file = (n) => `ergebnis/${n}.json`, read = (n) => (existsSync(file(n)) ? JSON.parse(readFileSync(file(n), "utf8")) : null), secret = (process.env.ARTEMIS_SUCHE || "").trim(), sent = (process.env.AUFTRAG || "").trim();

// Die amtliche Rückrufliste ist öffentlich und wird offen abgelegt, höchstens alle zwei Stunden. Fällt sie aus, läuft die Suche trotzdem.
async function rueckrufe() {
    try { const was = read("rueckrufe"); if (was && Date.now() - Date.parse(was.at) < 7200000) return; const l = recalls(await get(SOURCE, {}, true)); if (!l.length) throw new Error("leere Liste"); mkdirSync("ergebnis", { recursive: true }); writeFileSync(file("rueckrufe"), JSON.stringify({ v: 1, at: new Date().toISOString(), l })); console.log(`Rückrufe: ${l.length}`); } catch (e) { console.log(`Rückrufe: ${e.message}`); }
}
if (process.env.PRUEFEN !== "true") await rueckrufe();
if (process.env.PRUEFEN === "true") {
    // Nur nachsehen, ob die Portale von hier aus antworten, mit einem Beispiel statt eines echten Auftrags
    const a = { wo: "Berlin", km: 10, leih: true }, count = (l) => `antwortet (${l.length})`;
    await Promise.all([["Arbeitsagentur", () => agentur(a, "Koch", get)], ["Himalayas", () => himalayas(a, "Manager", get)], ["Jobicy", () => jobicy(a, "Manager", get)], ["Arbeitnow", async () => (await get("https://www.arbeitnow.com/api/job-board-api")).data], ["Remotive", async () => (await get("https://remotive.com/api/remote-jobs")).jobs], ["Remote OK", () => get("https://remoteok.com/api")], ["GermanTechJobs", async () => rss(await get(TECH, {}, true))], ["Rückrufe", async () => recalls(await get(SOURCE, {}, true))]].map(async ([n, f]) => console.log(`${n}: ${await f().then(count, (e) => e.message)}`)));
} else if (!secret) (sent ? stop : console.log)("Es fehlt noch das Geheimnis ARTEMIS_SUCHE. Den Text dafür kopierst du in Artemis unter Helfer, Agenten.");
else await run();

async function run() {
    let base; try { base = parsed(secret); if (!base.key || !Array.isArray(base.l)) throw 0; } catch (e) { return stop("Das Geheimnis ARTEMIS_SUCHE ist unvollständig. Kopier es in Artemis noch einmal."); }
    // Ein mitgeschickter Auftrag gilt, bis der nächste kommt. Ohne ihn zählt der abgelegte, zuletzt der im Geheimnis.
    let o = base, prev = {}; const open = async (x) => { const y = await unseal(x, base.key); if (!Array.isArray(y.l)) throw 0; return y; };
    if (sent) try { o = await open(JSON.parse(sent)); } catch (e) { return stop("Der Auftrag passt nicht zum Geheimnis ARTEMIS_SUCHE. Kopier es in Artemis noch einmal."); }
    else { const kept = await open(read("auftrag")).catch(() => null); if (kept && (kept.am || 0) >= (base.am || 0)) o = { ...kept, jetzt: [], nr: "" }; }
    prev = (await unseal(read("treffer"), base.key).catch(() => null)) || {};
    const r = await search(o, get, prev, ready(o.netz) ? (q) => tavily(o.netz, q.q, q) : null);
    mkdirSync("ergebnis", { recursive: true }); const put = (n, x) => writeFileSync(file(n), JSON.stringify(x)); if (sent) put("auftrag", JSON.parse(sent));
    if (!r.gesucht && !sent) return console.log("Gerade ist kein Agent dran.");
    for (const [n, s] of Object.entries(r.gesucht ? r.portale : {})) console.log(`${n}: ${s.fehler || "in Ordnung"}`);
    if (r.gesucht && !Object.values(r.portale).some((s) => s.ok)) return stop("Kein Portal hat geantwortet. Das letzte Ergebnis bleibt stehen.");
    put("treffer", await seal({ ...r, at: r.gesucht ? new Date().toISOString() : prev.at || "", stand: o.stand, nr: o.nr || "" }, base.key)); console.log("Verschlüsselt gespeichert.");
}
