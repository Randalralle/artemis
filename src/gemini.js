"use strict";
// Verbindung zu Gemini. Der Schlüssel geht nur im Kopf der Anfrage mit und taucht nie in Adressen oder Meldungen auf.
const HOST = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_MODEL = "gemini-3.5-flash-lite", FALLBACKS = ["gemini-3.6-flash", "gemini-2.5-flash-lite"];
const fail = (message, status) => Object.assign(new Error(message), { status: 502, upstream: status });

class Gemini {
    constructor(getConfig, fetcher) { this.getConfig = getConfig; this.fetch = fetcher || ((...a) => fetch(...a)); }

    async call(path, body, ms) {
        const key = this.getConfig().apiKey;
        if (!key) throw Object.assign(new Error("Es fehlt noch der Gemini-Schlüssel. Trag ihn unter Einstellungen ein."), { status: 409 });
        let res, data;
        try {
            res = await this.fetch(HOST + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(ms) });
            data = await res.json().catch(() => null);
        } catch (e) { throw fail(e.name === "TimeoutError" ? "Gemini hat zu lange nicht geantwortet." : "Gemini ist gerade nicht erreichbar. Ist der Raspberry Pi mit dem Internet verbunden?", 0); }
        if (res.ok && data) return data;
        const text = String((data && data.error && data.error.message) || "");
        if (res.status === 429) throw fail("Das Limit bei Gemini ist gerade erreicht. Versuch es später noch einmal.", 429);
        if (res.status === 401 || res.status === 403 || /api key/i.test(text)) throw fail("Gemini nimmt den Schlüssel nicht an. Prüfe ihn unter Einstellungen.", 403);
        if (res.status === 404) throw fail("Dieses Gemini-Modell gibt es nicht. Wähle unter Einstellungen ein anderes.", 404);
        throw fail(res.status >= 500 ? "Gemini ist gerade überlastet. Versuch es gleich noch einmal." : "Gemini hat die Anfrage abgelehnt.", res.status);
    }

    async models() {
        const data = await this.call("/models?pageSize=200", null, 15000);
        return (data.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => String(m.name).replace(/^models\//, ""))
            .filter((n) => /^gemini-/.test(n) && !/image|tts|audio|live|embedding|robotics|computer/.test(n));
    }

    async json(system, contents, schema) {
        const chosen = this.getConfig().model || DEFAULT_MODEL, chain = [...new Set([chosen, ...FALLBACKS])], end = Date.now() + 60000;
        let first;
        for (const model of chain) {
            const left = end - Date.now();
            if (left < 3000) break;
            try {
                const data = await this.call(`/models/${encodeURIComponent(model)}:generateContent`, { system_instruction: { parts: [{ text: system }] }, contents, generationConfig: { responseMimeType: "application/json", responseSchema: schema } }, Math.min(35000, left));
                const cand = (data.candidates || [])[0], text = ((cand && cand.content && cand.content.parts) || []).filter((p) => !p.thought).map((p) => p.text || "").join("");
                if (!text) throw fail(data.promptFeedback || (cand && /SAFETY|PROHIBITED/.test(cand.finishReason)) ? "Darauf wollte Gemini nicht antworten. Formuliere es vielleicht anders." : "Gemini hat eine leere Antwort geschickt.", 0);
                try { return JSON.parse(text); } catch (e) { throw fail("Gemini hat unvollständig geantwortet.", 0); }
            } catch (e) {
                first = first || e;
                // Ein falscher Schlüssel wird mit einem anderen Modell nicht richtiger
                if (e.upstream === 403 || e.status === 409) throw e;
            }
        }
        throw first;
    }
}

module.exports = { Gemini, DEFAULT_MODEL };
