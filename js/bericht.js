// Der Fehlerbericht: schreibt mit, was technisch passiert, und fasst es auf Wunsch zusammen. Ohne Schlüssel, Adressen und Inhalte.
const KEEP = 80, PLACE = "artemis-protokoll", two = (n) => String(n).padStart(2, "0");
const time = (t) => { const d = new Date(t); return `${two(d.getDate())}.${two(d.getMonth() + 1)}. ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };
let log = []; try { const l = JSON.parse(localStorage.getItem(PLACE)); if (Array.isArray(l)) log = l.filter((x) => x && Number.isFinite(x.at)).slice(-KEEP); } catch (e) { /* dann eben leer */ }
let timer = 0; const store = () => { clearTimeout(timer); timer = setTimeout(() => { try { localStorage.setItem(PLACE, JSON.stringify(log)); } catch (e) { /* bleibt im Arbeitsspeicher */ } }, 500); };

// Nimmt alles heraus, was geheim oder persönlich ist. secrets: bekannte Schlüssel und Adressen dieses Geräts
export function scrub(text, secrets = []) {
    let t = String(text); for (const s of secrets) if (typeof s === "string" && s.length > 3) t = t.split(s).join("[entfernt]");
    return t.replace(/AIza[\w-]{10,}|AQ\.[\w-]{10,}|sk-[\w-]{10,}|ya29\.[\w.-]+|tvly-[\w-]+|GOCSPX-[\w-]+/g, "[Schlüssel]").replace(/([?&#](?:key|access_token|token|state)=)[^&\s"']+/gi, "$1[entfernt]").replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[Adresse]")
        .replace(/[\w-]+\.apps\.googleusercontent\.com/g, "[Client-ID]").replace(/\b\d{9,}\b/g, "[Nummer]");
}
// art: ki, fehler oder meldung. In Meldungen fällt Zitiertes weg, es könnte aus dem Gespräch stammen.
export function record(art, x) { log.push({ at: Date.now(), art, ...x }); log = log.slice(-KEEP); store(); }
export function problem(e, where = "") {
    if (!e) return; const own = Boolean(e.friendly), text = e.name === "SyntaxError" ? "unlesbare Daten" : String(e.message || e).replace(/„[^“]*“/g, "„…“");
    record(own ? "meldung" : "fehler", { text: scrub(`${own ? "" : (e.name || "Fehler") + ": "}${text}`).slice(0, 240), ...(where ? { wo: where } : {}), ...(!own && e.stack ? { stack: scrub(e.name === "SyntaxError" ? String(e.stack).split("\n").filter((l) => /\.js:\d/.test(l)).join("\n") : e.stack).replace(/https?:\/\/[^/\s]+\/(?:artemis\/)?/g, "").split("\n").filter((l) => /\.js/.test(l)).slice(0, 4).join(" < ").slice(0, 400) } : {}) });
}
export const entries = () => log;
export function forget() { log = []; store(); }

const line = (x) => {
    if (x.art !== "ki") return `${time(x.at)} ${x.art.toUpperCase()} ${x.wo ? x.wo + ": " : ""}${x.text}${x.stack ? ` | ${x.stack}` : ""}`;
    return `${time(x.at)} ${x.kind} ${x.modell || "-"}: ${x.status || "keine Antwort"}, ${x.ms} ms${x.info ? `, ${x.info}` : ""}${x.grund ? ` | ${x.grund}` : ""}`;
};
// parts: [[Überschrift, Text oder Zeilen]]
export function write(parts, secrets) {
    return scrub(["ARTEMIS FEHLERBERICHT", ...parts.flatMap(([t, x]) => ["", `== ${t}`, ...(Array.isArray(x) ? (x.length ? x : ["-"]) : [String(x)])]), "", `== Protokoll, älteste zuerst (${log.length})`, ...(log.length ? log.map(line) : ["-"]), "", "== Ende"].join("\n"), secrets);
}
