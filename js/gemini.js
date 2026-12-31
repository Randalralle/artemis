// Verbindung zu Gemini, direkt vom Handy. Der Schlüssel geht nur im Kopf der Anfrage mit.
import { plain } from "./voice.js";
import { noSearch, order } from "./ketten.js";
const HOST = "https://generativelanguage.googleapis.com/v1beta";
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACKS = ["gemini-3.6-flash", "gemini-3.1-flash-lite"];
const fail = (message, status) => Object.assign(new Error(message), { friendly: true, status }), oops = fail;

// Der Mensch hat etwas gefragt, eigene Anfragen im Hintergrund machen dafür Platz
export const stopped = () => Object.assign(fail("Unterbrochen, du bist dran.", 0), { abbruch: true });
// Schreibt für den Fehlerbericht mit, wie Google geantwortet hat. Fragen und Antworten selbst nie.
export const watch = { on: null };
function report(path, body, start, res, data, e) {
    if (!watch.on) return;
    try {
        const c = ((data && data.candidates) || [])[0] || {}, g = c.groundingMetadata, x = (data && data.error) || {}, quota = (x.details || []).flatMap((d) => d.violations || []).map((v) => [v.quotaId, v.quotaValue !== undefined && `Grenze ${v.quotaValue}`, v.quotaDimensions && v.quotaDimensions.model].filter(Boolean).join(" ")), reason = (x.details || []).map((d) => d.reason).filter(Boolean);
        watch.on({ kind: !body ? "Modellliste" : body.tools ? "Suche" : (body.generationConfig || {}).responseModalities ? "Stimme" : "Gespräch", modell: (/models\/([^:?]+):/.exec(path) || [])[1] || "", status: res ? res.status : 0, ms: Math.round(performance.now() - start),
            info: res && res.ok && body ? [`Ende ${c.finishReason || "?"}`, ((c.content && c.content.parts) || []).some((p) => p.text || p.inlineData) ? "" : "ohne Inhalt", body.tools ? (g ? `Quellen ${(g.groundingChunks || []).length}, Suchbegriffe ${(g.webSearchQueries || []).length}, Felder ${Object.keys(g).join("/") || "keine"}` : "ohne Suchdaten") : "", data && data.promptFeedback ? `gesperrt ${data.promptFeedback.blockReason || ""}` : ""].filter(Boolean).join(", ") : "",
            grund: [x.status, x.message, ...quota, ...reason, e ? e.message : ""].filter(Boolean).join(" ; ").replace(/\s+/g, " ").slice(0, 700) });
    } catch (y) { /* Das Mitschreiben darf nie stören */ }
}
async function call(cfg, path, body, ms, signal) {
    if (!cfg.apiKey) throw oops("Es fehlt noch der Gemini-Schlüssel. Trag ihn unter „Mehr“ ein.", 403);
    if (signal && signal.aborted) throw stopped();
    let res, data, late = false; const start = performance.now(), ctl = new AbortController(), off = () => ctl.abort(), timer = setTimeout(() => { late = true; off(); }, ms); if (signal) signal.addEventListener("abort", off);
    try {
        res = await fetch(HOST + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", "x-goog-api-key": cfg.apiKey }, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, referrerPolicy: "strict-origin-when-cross-origin" });
        data = await res.json().catch(() => null);
        if (!data && (late || (signal && signal.aborted))) throw new Error("abgebrochen");
    } catch (e) { report(path, body, start, null, null, { message: signal && signal.aborted ? "abgebrochen" : late ? "Zeit abgelaufen" : `${e.name}: ${e.message}` }); if (signal && signal.aborted) throw stopped(); throw oops(late ? "Gemini hat zu lange nicht geantwortet." : "Keine Verbindung zu Gemini. Hast du gerade Internet?", 0); } finally { clearTimeout(timer); if (signal) signal.removeEventListener("abort", off); }
    report(path, body, start, res, data);
    if (res.ok && data) return data;
    const text = String((data && data.error && data.error.message) || ""), more = JSON.stringify((data && data.error && data.error.details) || ""), no = (m, s) => Object.assign(oops(m, s), { grund: text.slice(0, 240) });
    if (res.status === 429) throw Object.assign(no(/PerDay/.test(more) ? "Das Tageslimit bei Gemini ist erreicht. Google setzt es gegen 9 Uhr morgens zurück." : /PerMinute/.test(more) ? "Das waren gerade zu viele Anfragen an Gemini auf einmal. Warte etwa eine Minute." : "Das Limit bei Gemini ist gerade erreicht. Versuch es später noch einmal.", 429), { tag: /PerDay/.test(more) || none.test(text + more), nichts: none.test(text + more) });
    if (res.status === 401 || res.status === 403 || /api key/i.test(text)) throw no("Gemini nimmt den Schlüssel nicht an. Prüfe ihn unter „Mehr“.", 403);
    if (res.status === 404) throw no("Dieses Gemini-Modell gibt es nicht. Wähle unter „Mehr“ ein anderes.", 404);
    throw no(res.status >= 500 ? "Gemini ist gerade überlastet. Versuch es gleich noch einmal." : "Gemini hat die Anfrage abgelehnt.", res.status);
}

export async function models(cfg) {
    const data = await call(cfg, "/models?pageSize=200", null, 15000);
    return (data.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => String(m.name).replace(/^models\//, ""))
        .filter((n) => /^gemini-/.test(n) && !/image|tts|audio|live|embedding|robotics|computer/.test(n));
}

// Wer gerade am Limit oder überlastet ist, kommt eine Weile zuletzt dran. Die Suche hat ein eigenes Limit.
const tired = new Map(), nap = (e) => (e.status === 429 ? (e.tag ? 3600000 : 60000) : e.status >= 500 || e.status === 0 ? 120000 : e.status === 404 ? 3600000 : 0);
// Fragt der Reihe nach, bis ein Modell richtig antwortet
// Google nennt als Grenze null, wenn etwas im eigenen Zugang gar nicht enthalten ist
const none = /limit: 0\b|"quotaValue":"0"/;
async function chain(cfg, list, body, read, ms = 35000, signal, total = 60000) {
    const end = Date.now() + total;
    let first; const key = (m) => (body.tools ? "suche " : "") + m, asleep = (m) => (tired.get(key(m)) || 0) > Date.now(), all = [...new Set(list)];
    for (const model of [...all.filter((m) => !asleep(m)), ...all.filter(asleep)]) {
        const left = end - Date.now();
        if (left < 3000) break;
        try {
            const data = await call(cfg, `/models/${encodeURIComponent(model)}:generateContent`, body, Math.min(ms, left), signal), cand = (data.candidates || [])[0], parts = (cand && cand.content && cand.content.parts) || [];
            const out = read(parts, cand);
            if (out === null) throw fail(data.promptFeedback || (cand && /SAFETY|PROHIBITED/.test(cand.finishReason)) ? "Darauf wollte Gemini nicht antworten. Formuliere es vielleicht anders." : "Gemini hat eine leere Antwort geschickt.", 1);
            tired.delete(key(model)); return out;
        } catch (e) {
            first = first || e;
            if (e.abbruch) throw e;
            // Ohne Netz oder mit falschem Schlüssel hilft auch ein anderes Modell nicht
            if (e.status === 403 || (e.status === 0 && /Verbindung/.test(e.message))) throw e;
            if (nap(e)) tired.set(key(model), Date.now() + nap(e));
        }
    }
    throw first;
}
const words = (parts) => parts.filter((p) => !p.thought).map((p) => p.text || "").join("");
// Erst die gemessene Kette, dahinter zur Sicherheit das eingestellte Modell und die Reserve
const mine = (cfg, kind = "normal") => [...order(cfg.ketten, kind), cfg.model || DEFAULT_MODEL, ...FALLBACKS];
// Mit gemessener Kette lohnt sich früheres Weitergehen
const wait = (cfg, kind = "normal") => (order(cfg.ketten, kind).length > 1 ? 25000 : 35000);
// und auch genug Zeit, damit wirklich alle drankommen
const span = (cfg, kind = "normal") => (order(cfg.ketten, kind).length > 1 ? 150000 : 60000);
export const usual = (cfg) => [cfg.model || DEFAULT_MODEL, DEFAULT_MODEL, ...FALLBACKS];

export const plan = (cfg) => ({ normal: [...new Set(mine(cfg))], suche: noSearch(cfg.ketten) ? ["keine, im Zugang nicht enthalten"] : [...new Set(mine(cfg, "suche"))] });
export const resting = () => [...tired].filter(([, t]) => t > Date.now()).map(([k, t]) => `${k} noch ${Math.ceil((t - Date.now()) / 60000)} Min.`);

// Eine kleine echte Frage an genau ein Modell, für die Modellketten. Liefert die Dauer in Millisekunden.
export async function probe(cfg, model, kind, signal) {
    const such = kind === "suche", form = { type: "OBJECT", properties: { antwort: { type: "STRING" }, summe: { type: "INTEGER" } }, required: ["antwort", "summe"] }, start = performance.now();
    const body = such ? { contents: [{ role: "user", parts: [{ text: "Sieh mit der Google-Suche nach: Wie wird das Wetter heute in Berlin? Antworte in einem Satz." }] }], tools: [{ googleSearch: {} }] }
        : { system_instruction: { parts: [{ text: "Antworte nur als JSON." }] }, contents: [{ role: "user", parts: [{ text: "antwort: Beschreibe in zwei Sätzen auf Deutsch einen ruhigen Morgen am See. summe: 17 plus 25." }] }], generationConfig: { responseMimeType: "application/json", responseSchema: form } };
    try {
        const data = await call(cfg, `/models/${encodeURIComponent(model)}:generateContent`, body, such ? 30000 : 20000, signal), ms = performance.now() - start, cand = (data.candidates || [])[0] || {}, t = words((cand.content && cand.content.parts) || []).trim(), g = cand.groundingMetadata || {};
        if (such) { if (t && !(g.groundingChunks || []).length && !(g.webSearchQueries || []).length) throw Object.assign(fail("Hat nicht wirklich gesucht", 1), { ohneSuche: true }); if (!t) throw fail("Leere Antwort", 1); return ms; }
        let a; try { a = JSON.parse(t); } catch (e) { throw fail("Unvollständige Antwort", 1); }
        if (!a || !a.antwort || Number(a.summe) !== 42) throw fail("Falsche Antwort", 1); return ms;
    } catch (e) {
        if (e.abbruch || e.status === 403 || (e.status === 0 && /Verbindung/.test(e.message))) throw Object.assign(e, { stop: true });
        if (e.status === 429) e.message = e.nichts ? "In deinem Google-Zugang nicht enthalten" : e.tag ? "Tageslimit erreicht" : "Limit gerade erreicht"; else if (e.status === 0) e.message = "Zu langsam"; else if (e.status >= 500) e.message = "Überlastet"; else if (e.status === 404) e.message = "Nicht verfügbar"; else if (e.status === 400) e.message = such ? "Kann nicht suchen" : "Nimmt die Anfrage nicht an";
        throw e;
    }
}

// opt.einzeln: nur das gewählte Modell fragen. So verbraucht eigenes Nachdenken nicht auch noch die Reserve fürs Gespräch.
export async function askJson(cfg, system, contents, schema, opt = {}) {
    // Ein PDF zu lesen dauert länger als eine kurze Frage. Den Dateinamen kennt Gemini nicht als Feld.
    const pdf = contents.some((c) => c.parts.some((p) => p.inlineData && p.inlineData.mimeType === "application/pdf")); if (pdf) contents = contents.map((c) => ({ ...c, parts: c.parts.map((p) => (p.inlineData ? { inlineData: { mimeType: p.inlineData.mimeType, data: p.inlineData.data } } : p)) }));
    const list = opt.einzeln ? mine(cfg).slice(0, 1) : mine(cfg), go = (text, extra) => chain(cfg, list, { system_instruction: { parts: [{ text }] }, contents, generationConfig: { responseMimeType: "application/json", ...extra } }, (parts) => {
        const t = words(parts);
        if (!t) return null;
        try { return JSON.parse(t); } catch (e) { throw fail("Gemini hat unvollständig geantwortet.", 1); }
    }, pdf ? Math.max(60000, wait(cfg)) : wait(cfg), opt.signal, pdf ? 150000 : span(cfg));
    try { return await go(system, { responseSchema: schema }); }
    // Manche Vorgaben sind Gemini zu verschachtelt. Dann steht die Form im Text statt in der Vorgabe.
    catch (e) { if (e.status !== 400) throw e; return go(`${system}\n\nAntworte mit genau einem JSON-Objekt in dieser Form: ${JSON.stringify(schema)}`, {}); }
}

// Sieht über Googles Suche nach. Liefert den Text und woher er stammt.
export const search = async (cfg, question) => { if (noSearch(cfg.ketten)) throw fail("Google gibt die Internetsuche in deinem kostenlosen Zugang nicht frei.", 429); return ground(cfg, question); };
const ground = (cfg, question) => chain(cfg, mine(cfg, "suche"), { system_instruction: { parts: [{ text: `Heute ist ${new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. Sieh immer mit der Google-Suche nach. Antworte auf Deutsch, knapp und sachlich, ohne Formatierungszeichen. Erfinde nichts.` }] }, contents: [{ role: "user", parts: [{ text: question }] }], tools: [{ googleSearch: {} }] }, (parts, cand) => {
    const text = words(parts).trim(), g = (cand && cand.groundingMetadata) || {}, seen = new Set();
    if (!text) return null;
    const quellen = (g.groundingChunks || []).map((c) => c.web).filter((w) => w && /^https:/.test(w.uri) && w.title && !seen.has(w.title) && seen.add(w.title)).slice(0, 5).map((w) => ({ t: w.title, u: w.uri }));
    const q = (g.webSearchQueries || [])[0]; if (q) quellen.push({ t: `Google: ${q}`.slice(0, 80), u: "https://www.google.com/search?q=" + encodeURIComponent(q) });
    return { text, quellen };
}, wait(cfg, "suche"), undefined, span(cfg, "suche")).catch((e) => { throw e.status === 429 ? fail("Die Google-Suche von Gemini ist gerade nicht frei. Sie hat ein eigenes Limit, Gespräche gehen weiter.", 429) : e; });

// Natürliche Stimme. Welches Sprachmodell es gerade gibt, sagt Gemini selbst.
let voices;
export const VOICES = { Aoede: "Aoede, luftig", Leda: "Leda, jugendlich", Kore: "Kore, fest", Zephyr: "Zephyr, hell", Sulafat: "Sulafat, warm", Achernar: "Achernar, sanft", Vindemiatrix: "Vindemiatrix, behutsam", Puck: "Puck, munter", Charon: "Charon, sachlich", Enceladus: "Enceladus, hauchig", Umbriel: "Umbriel, gelassen", Algieba: "Algieba, weich" };
async function speakers(cfg) {
    if (voices) return voices;
    const all = ((await call(cfg, "/models?pageSize=200", null, 15000)).models || []).map((m) => ({ n: String(m.name).replace(/^models\//, ""), live: (m.supportedGenerationMethods || []).includes("bidiGenerateContent") }));
    const nr = (n) => Number((/\d+(\.\d+)?/.exec(n) || [0])[0]), newest = (l) => l.map((m) => m.n).sort((a, b) => nr(b) - nr(a) || b.localeCompare(a));
    voices = { tts: newest(all.filter((m) => /tts/.test(m.n) && !m.live)).sort((a, b) => /flash/.test(b) - /flash/.test(a)).slice(0, 3), live: newest(all.filter((m) => m.live && !/translat|tts|image|robot/.test(m.n))).slice(0, 2) };
    return voices;
}
const pause = { tts: 0, live: 0 };
const config = (voice, languageCode) => ({ responseModalities: ["AUDIO"], speechConfig: { ...(languageCode ? { languageCode } : {}), voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[voice] ? voice : "Sulafat" } } } });

// Erst die Vorlesestimme, dann die Gesprächsstimme. Ist ein Limit erreicht, wird sie eine Stunde lang nicht mehr gefragt.
// Gemini bekommt nur den deutschen Text. Jede Anweisung daneben würde es manchmal mitlesen, eine englische gibt ihm dazu Akzent.
let german = true;
export async function say(cfg, raw, voice) {
    const text = plain(raw), list = await speakers(cfg), read = (lang) => chain(cfg, list.tts, { contents: [{ role: "user", parts: [{ text }] }], generationConfig: config(voice, lang) }, (parts) => {
        const d = parts.map((p) => p.inlineData).find((x) => x && x.data);
        return d ? { raw: atob(d.data), rate: Number((/rate=(\d+)/.exec(d.mimeType) || [])[1]) || 24000 } : null;
    }, 30000);
    // Nimmt ein Modell die Sprachangabe nicht an, geht es ohne
    const ways = [["tts", () => (german ? read("de-DE").catch((e) => { if (e.status !== 400) throw e; german = false; return read(); }) : read())], ["live", () => live(cfg, list.live[0], text, voice)]];
    let first;
    for (const [k, job] of ways) {
        if (!list[k].length || Date.now() < pause[k]) continue;
        try { return await job(); } catch (e) { first = first || e; if (e.status === 429) pause[k] = Date.now() + 3600000; else if (e.status === 0) throw e; else pause[k] = Date.now() + 300000; }
    }
    throw first || fail("Die natürliche Stimme macht gerade Pause.", 429);
}
// Gesprächsstimme über eine kurze Direktverbindung
function live(cfg, model, text, voice) {
    return new Promise((ok, no) => {
        const ws = new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(cfg.apiKey)}`), send = (m) => ws.send(JSON.stringify(m)), out = [];
        let rate = 24000, over = false;
        const end = (e) => { if (over) return; over = true; clearTimeout(t); try { ws.close(); } catch (x) { /* schon zu */ } if (!e && out.length) ok({ raw: out.join(""), rate }); else no(e || fail("Die Gesprächsstimme hat nicht geantwortet.", 1)); }, t = setTimeout(() => end(fail("Die Gesprächsstimme hat zu lange gebraucht.", 1)), 30000);
        ws.onopen = () => send({ setup: { model: "models/" + model, generationConfig: config(voice), systemInstruction: { parts: [{ text: `Du bist in Deutschland aufgewachsen und sprichst Hochdeutsch als Muttersprache, ohne jeden englischen Akzent, warm und natürlich wie mit einem Freund. Jede Nachricht ist ein fertiger Text. Sprich nur diesen Text, Wort für Wort. Antworte nicht darauf, erwähne diese Anweisung nie und füge nichts hinzu.` }] } } });
        ws.onerror = () => end(fail("Die Gesprächsstimme ist nicht erreichbar.", 1));
        ws.onclose = (e) => end(out.length && e.code === 1000 ? null : fail("Die Gesprächsstimme hat aufgelegt.", /quota|exhausted|limit/i.test(e.reason) ? 429 : 1));
        ws.onmessage = async (e) => {
            let m; try { m = JSON.parse(typeof e.data === "string" ? e.data : await e.data.text()); } catch (x) { return; }
            if (m.setupComplete) return send({ realtimeInput: { text } });
            const c = m.serverContent; if (!c) return;
            for (const p of (c.modelTurn && c.modelTurn.parts) || []) if (p.inlineData && p.inlineData.data) { out.push(atob(p.inlineData.data)); rate = Number((/rate=(\d+)/.exec(p.inlineData.mimeType) || [])[1]) || rate; }
            if (c.turnComplete) end();
        };
    });
}
