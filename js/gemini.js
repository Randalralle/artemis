// Verbindung zu Gemini, direkt vom Handy. Der Schlüssel geht nur im Kopf der Anfrage mit.
const HOST = "https://generativelanguage.googleapis.com/v1beta";
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACKS = ["gemini-3.6-flash", "gemini-2.5-flash-lite"];
const fail = (message, status) => Object.assign(new Error(message), { friendly: true, status });

async function call(cfg, path, body, ms) {
    if (!cfg.apiKey) throw fail("Es fehlt noch der Gemini-Schlüssel. Trag ihn unter „Mehr“ ein.", 403);
    let res, data;
    try {
        res = await fetch(HOST + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", "x-goog-api-key": cfg.apiKey }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(ms), referrerPolicy: "strict-origin-when-cross-origin" });
        data = await res.json().catch(() => null);
    } catch (e) { throw fail(e.name === "TimeoutError" ? "Gemini hat zu lange nicht geantwortet." : "Keine Verbindung zu Gemini. Hast du gerade Internet?", 0); }
    if (res.ok && data) return data;
    const text = String((data && data.error && data.error.message) || "");
    if (res.status === 429) throw fail("Das Limit bei Gemini ist gerade erreicht. Versuch es später noch einmal.", 429);
    if (res.status === 401 || res.status === 403 || /api key/i.test(text)) throw fail("Gemini nimmt den Schlüssel nicht an. Prüfe ihn unter „Mehr“.", 403);
    if (res.status === 404) throw fail("Dieses Gemini-Modell gibt es nicht. Wähle unter „Mehr“ ein anderes.", 404);
    throw fail(res.status >= 500 ? "Gemini ist gerade überlastet. Versuch es gleich noch einmal." : "Gemini hat die Anfrage abgelehnt.", res.status);
}

export async function models(cfg) {
    const data = await call(cfg, "/models?pageSize=200", null, 15000);
    return (data.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => String(m.name).replace(/^models\//, ""))
        .filter((n) => /^gemini-/.test(n) && !/image|tts|audio|live|embedding|robotics|computer/.test(n));
}

export async function askJson(cfg, system, contents, schema) {
    const chain = [...new Set([cfg.model || DEFAULT_MODEL, ...FALLBACKS])], end = Date.now() + 60000;
    let first;
    for (const model of chain) {
        const left = end - Date.now();
        if (left < 3000) break;
        try {
            const data = await call(cfg, `/models/${encodeURIComponent(model)}:generateContent`, { system_instruction: { parts: [{ text: system }] }, contents, generationConfig: { responseMimeType: "application/json", responseSchema: schema } }, Math.min(35000, left));
            const cand = (data.candidates || [])[0], text = ((cand && cand.content && cand.content.parts) || []).filter((p) => !p.thought).map((p) => p.text || "").join("");
            if (!text) throw fail(data.promptFeedback || (cand && /SAFETY|PROHIBITED/.test(cand.finishReason)) ? "Darauf wollte Gemini nicht antworten. Formuliere es vielleicht anders." : "Gemini hat eine leere Antwort geschickt.", 1);
            try { return JSON.parse(text); } catch (e) { throw fail("Gemini hat unvollständig geantwortet.", 1); }
        } catch (e) {
            first = first || e;
            // Ohne Netz oder mit falschem Schlüssel hilft auch ein anderes Modell nicht
            if (e.status === 403 || (e.status === 0 && /Verbindung/.test(e.message))) throw e;
        }
    }
    throw first;
}
