// Verbindung zu Gemini, direkt vom Handy. Der Schlüssel geht nur im Kopf der Anfrage mit.
import { plain } from "./voice.js";
const HOST = "https://generativelanguage.googleapis.com/v1beta";
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACKS = ["gemini-3.6-flash", "gemini-2.5-flash-lite"];
const fail = (message, status) => Object.assign(new Error(message), { friendly: true, status }), oops = fail;

// Der Mensch hat etwas gefragt, eigene Anfragen im Hintergrund machen dafür Platz
export const stopped = () => Object.assign(fail("Unterbrochen, du bist dran.", 0), { abbruch: true });
async function call(cfg, path, body, ms, signal) {
    if (!cfg.apiKey) throw fail("Es fehlt noch der Gemini-Schlüssel. Trag ihn unter „Mehr“ ein.", 403);
    if (signal && signal.aborted) throw stopped();
    let res, data, late = false; const ctl = new AbortController(), off = () => ctl.abort(), timer = setTimeout(() => { late = true; off(); }, ms); if (signal) signal.addEventListener("abort", off);
    try {
        res = await fetch(HOST + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", "x-goog-api-key": cfg.apiKey }, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, referrerPolicy: "strict-origin-when-cross-origin" });
        data = await res.json().catch(() => null);
        if (!data && (late || (signal && signal.aborted))) throw new Error("abgebrochen");
    } catch (e) { if (signal && signal.aborted) throw stopped(); throw fail(late ? "Gemini hat zu lange nicht geantwortet." : "Keine Verbindung zu Gemini. Hast du gerade Internet?", 0); } finally { clearTimeout(timer); if (signal) signal.removeEventListener("abort", off); }
    if (res.ok && data) return data;
    const text = String((data && data.error && data.error.message) || ""), more = JSON.stringify((data && data.error && data.error.details) || ""), fail = (m, s) => Object.assign(oops(m, s), { grund: text.slice(0, 240) });
    if (res.status === 429) throw fail(/PerDay/.test(more) ? "Das Tageslimit bei Gemini ist erreicht. Google setzt es gegen 9 Uhr morgens zurück." : /PerMinute/.test(more) ? "Das waren gerade zu viele Anfragen an Gemini auf einmal. Warte etwa eine Minute." : "Das Limit bei Gemini ist gerade erreicht. Versuch es später noch einmal.", 429);
    if (res.status === 401 || res.status === 403 || /api key/i.test(text)) throw fail("Gemini nimmt den Schlüssel nicht an. Prüfe ihn unter „Mehr“.", 403);
    if (res.status === 404) throw fail("Dieses Gemini-Modell gibt es nicht. Wähle unter „Mehr“ ein anderes.", 404);
    throw fail(res.status >= 500 ? "Gemini ist gerade überlastet. Versuch es gleich noch einmal." : "Gemini hat die Anfrage abgelehnt.", res.status);
}

export async function models(cfg) {
    const data = await call(cfg, "/models?pageSize=200", null, 15000);
    return (data.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => String(m.name).replace(/^models\//, ""))
        .filter((n) => /^gemini-/.test(n) && !/image|tts|audio|live|embedding|robotics|computer/.test(n));
}

// Fragt der Reihe nach, bis ein Modell richtig antwortet
async function chain(cfg, list, body, read, ms = 35000, signal) {
    const end = Date.now() + 60000;
    let first;
    for (const model of [...new Set(list)]) {
        const left = end - Date.now();
        if (left < 3000) break;
        try {
            const data = await call(cfg, `/models/${encodeURIComponent(model)}:generateContent`, body, Math.min(ms, left), signal), cand = (data.candidates || [])[0], parts = (cand && cand.content && cand.content.parts) || [];
            const out = read(parts, cand);
            if (out === null) throw fail(data.promptFeedback || (cand && /SAFETY|PROHIBITED/.test(cand.finishReason)) ? "Darauf wollte Gemini nicht antworten. Formuliere es vielleicht anders." : "Gemini hat eine leere Antwort geschickt.", 1);
            return out;
        } catch (e) {
            first = first || e;
            if (e.abbruch) throw e;
            // Ohne Netz oder mit falschem Schlüssel hilft auch ein anderes Modell nicht
            if (e.status === 403 || (e.status === 0 && /Verbindung/.test(e.message))) throw e;
        }
    }
    throw first;
}
const words = (parts) => parts.filter((p) => !p.thought).map((p) => p.text || "").join("");
const mine = (cfg) => [cfg.model || DEFAULT_MODEL, ...FALLBACKS];

// opt.einzeln: nur das gewählte Modell fragen. So verbraucht eigenes Nachdenken nicht auch noch die Reserve fürs Gespräch.
export async function askJson(cfg, system, contents, schema, opt = {}) {
    const list = opt.einzeln ? mine(cfg).slice(0, 1) : mine(cfg), go = (text, extra) => chain(cfg, list, { system_instruction: { parts: [{ text }] }, contents, generationConfig: { responseMimeType: "application/json", ...extra } }, (parts) => {
        const t = words(parts);
        if (!t) return null;
        try { return JSON.parse(t); } catch (e) { throw fail("Gemini hat unvollständig geantwortet.", 1); }
    }, 35000, opt.signal);
    try { return await go(system, { responseSchema: schema }); }
    // Manche Vorgaben sind Gemini zu verschachtelt. Dann steht die Form im Text statt in der Vorgabe.
    catch (e) { if (e.status !== 400) throw e; return go(`${system}\n\nAntworte mit genau einem JSON-Objekt in dieser Form: ${JSON.stringify(schema)}`, {}); }
}

// Sieht über Googles Suche nach. Liefert den Text und woher er stammt.
export const search = (cfg, question) => chain(cfg, mine(cfg), { system_instruction: { parts: [{ text: `Heute ist ${new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. Sieh immer mit der Google-Suche nach. Antworte auf Deutsch, knapp und sachlich, ohne Formatierungszeichen. Erfinde nichts.` }] }, contents: [{ role: "user", parts: [{ text: question }] }], tools: [{ googleSearch: {} }] }, (parts, cand) => {
    const text = words(parts).trim(), g = (cand && cand.groundingMetadata) || {}, seen = new Set();
    if (!text) return null;
    const quellen = (g.groundingChunks || []).map((c) => c.web).filter((w) => w && /^https:/.test(w.uri) && w.title && !seen.has(w.title) && seen.add(w.title)).slice(0, 5).map((w) => ({ t: w.title, u: w.uri }));
    const q = (g.webSearchQueries || [])[0]; if (q) quellen.push({ t: `Google: ${q}`.slice(0, 80), u: "https://www.google.com/search?q=" + encodeURIComponent(q) });
    return { text, quellen };
}).catch((e) => { throw e.status === 429 ? fail("Die Google-Suche von Gemini ist gerade nicht frei. Sie hat ein eigenes Limit, Gespräche gehen weiter.", 429) : e; });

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
