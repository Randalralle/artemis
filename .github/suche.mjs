// Läuft bei GitHub. Das Protokoll ist öffentlich, deshalb steht darin nie, wonach gesucht wurde oder was herauskam.
import { mkdirSync, writeFileSync } from "node:fs";
import { agentur, parsed, seal, search } from "../js/stellen.js";
const get = async (u, headers = {}) => { for (let i = 0; ; i++) try { const r = await fetch(u, { headers: { accept: "application/json", ...headers }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw Object.assign(new Error(`Status ${r.status}`), { fest: r.status < 500 && r.status !== 429 }); return await r.json(); } catch (e) { if (e.fest || i > 1) throw new Error(/^Status/.test(e.message) ? e.message : "nicht erreichbar"); await new Promise((ok) => setTimeout(ok, 4000 * (i + 1))); } };
const secret = (process.env.ARTEMIS_SUCHE || "").trim(), board = async () => { const out = []; for (let p = 1; p < 4; p++) out.push(...((await get(`https://www.arbeitnow.com/api/job-board-api?page=${p}`)).data || [])); return out; };
if (!secret) {
    // Noch kein Auftrag: nur nachsehen, ob die Portale von hier aus antworten
    for (const [n, f] of [["Arbeitsagentur", () => agentur({ wo: "Berlin", km: 10, leih: true }, "Koch", get)], ["Arbeitnow", board]]) console.log(`${n}: ${await f().then((l) => (l.length ? "antwortet" : "leer"), (e) => e.message)}`);
    console.log("Es fehlt noch das Geheimnis ARTEMIS_SUCHE. Den Text dafür kopierst du in Artemis unter Helfer, Agenten."); process.exit(0);
}
let o; try { o = parsed(secret); if (!o.key || !Array.isArray(o.l)) throw 0; } catch (e) { console.log("::error::Das Geheimnis ARTEMIS_SUCHE ist unvollständig. Kopier es in Artemis noch einmal."); process.exit(1); }
let all = [], bad = ""; try { all = await board(); } catch (e) { bad = e.message; }
const r = await search(o, get, all); r.portale.Arbeitnow = { ok: all.length ? 1 : 0, fehler: bad };
for (const [n, s] of Object.entries(r.portale)) console.log(`${n}: ${s.fehler || "in Ordnung"}`);
if (!Object.values(r.portale).some((s) => s.ok)) { console.log("::error::Kein Portal hat geantwortet. Das letzte Ergebnis bleibt stehen."); process.exit(1); }
mkdirSync("ergebnis", { recursive: true }); writeFileSync("ergebnis/treffer.json", JSON.stringify(await seal({ at: new Date().toISOString(), stand: o.stand, ...r }, o.key)));
console.log("Verschlüsselt gespeichert.");
