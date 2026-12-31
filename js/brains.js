// Welche KI denkt: Gemini, Claude, ChatGPT oder alle zusammen. Alle bekommen dieselbe Anfrage im Format von Gemini, hier wird übersetzt.
import * as gemini from "./gemini.js";
export const BRAINS = { gemini: "Gemini", claude: "Claude", gpt: "ChatGPT" };
const fail = (message, status) => Object.assign(new Error(message), { friendly: true, status });
const PREFER = { gemini: gemini.DEFAULT_MODEL, claude: "claude-opus-5-6", gpt: "gpt-6.1-terra" };
export const fits = (k, x) => typeof x === "string" && (k === "claude" ? /^sk-ant-(?!admin)[\w-]{20,300}$/ : k === "gpt" ? /^sk-(?!ant-|admin-)[\w-]{20,300}$/ : /^(?!sk-)[\w.-]{20,200}$/).test(x);
const isModel = (k, x) => typeof x === "string" && { claude: /^claude-[\w.-]{1,80}$/, gpt: /^(gpt|o\d|chat)[\w.-]{0,80}$/ }[k].test(x);
// Zugänge zu Claude und ChatGPT. Gemini liegt aus früheren Fassungen eigen (apiKey, model).
export function access(raw) { const o = raw && typeof raw === "object" ? raw : {}, r = {}; for (const k of ["claude", "gpt"]) { const e = o[k]; if (e && fits(k, e.key)) r[k] = { key: e.key, model: isModel(k, e.model) ? e.model : PREFER[k] }; } return r; }
export function choice(raw) { const o = raw && typeof raw === "object" ? raw : {}; return { wer: Object.hasOwn(BRAINS, o.wer) || o.wer === "alle" ? o.wer : "gemini", denkt: Object.hasOwn(BRAINS, o.denkt) ? o.denkt : "gemini", ersatz: o.ersatz === true }; }

// ---- Übersetzen
// strict: ChatGPT verlangt jedes Feld, was fehlen darf, ist dort null
export function toSchema(s, strict) {
    const type = s.type.toLowerCase();
    if (type === "array") return { type, items: toSchema(s.items, strict) };
    if (type !== "object") return s.enum ? { type, enum: [...s.enum] } : { type };
    const need = s.required || [], properties = {};
    for (const k in s.properties) { const p = toSchema(s.properties[k], strict); if (strict && !need.includes(k)) { p.type = [p.type, "null"]; if (p.enum) p.enum.push(null); } properties[k] = p; }
    return { type, properties, required: strict ? Object.keys(properties) : need, additionalProperties: false };
}
const bare = (x) => (Array.isArray(x) ? x.map(bare) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).filter((e) => e[1] !== null).map(([k, v]) => [k, bare(v)])) : x);
const read = (t, name) => { try { return bare(JSON.parse(t)); } catch (e) { throw fail(`${name} hat unvollständig geantwortet.`, 1); } };

async function call(name, url, headers, body, ms = 90000) {
    let res, data;
    for (let i = 0; ; i++) {
        try {
            res = await fetch(url, { method: body ? "POST" : "GET", headers: { ...(body ? { "content-type": "application/json" } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(ms), referrerPolicy: "no-referrer" });
            data = await res.json().catch(() => null);
        } catch (e) { throw e.name === "TimeoutError" ? fail(`${name} hat zu lange nicht geantwortet.`, 504) : fail(`Keine Verbindung zu ${name}. Hast du gerade Internet?`, 0); }
        if (res.ok && data) return data;
        // Kurz überlastet: einmal nachfassen
        if (res.status < 500 || i) break;
        await new Promise((ok) => setTimeout(ok, 1200));
    }
    const e = (data && data.error) || {}, s = res.status;
    if (s === 402 || e.type === "billing_error" || e.code === "insufficient_quota" || /credit balance/i.test(e.message || "")) throw fail(`Bei ${name} ist kein Guthaben mehr da. Lade es dort auf der Seite für Entwickler auf.`, 402);
    if (s === 401) throw fail(`${name} nimmt den Schlüssel nicht an. Prüfe ihn unter „Mehr“.`, 403);
    if (s === 403) throw fail(`${name} erlaubt diesem Schlüssel den Zugriff nicht.`, 403);
    if (s === 404) throw fail(`Dieses Modell von ${name} gibt es für dich nicht. Wähle unter „Mehr“ ein anderes.`, 404);
    if (s === 429) throw fail(`Das Limit bei ${name} ist gerade erreicht. Versuch es später noch einmal.`, 429);
    throw fail(s >= 500 ? `${name} ist gerade überlastet. Versuch es gleich noch einmal.` : `${name} hat die Anfrage abgelehnt.`, s);
}

// ---- PDFs nehmen alle drei an, jede in ihrem eigenen Format
const isPdf = (p) => Boolean(p.inlineData && p.inlineData.mimeType === "application/pdf");
// ---- Claude
const CLAUDE = "https://api.anthropic.com/v1", claudeHead = (key) => ({ "x-api-key": key, "anthropic-version": "2026-10-21", "anthropic-dangerous-direct-browser-access": "true" });
const claude = {
    async models(key) { return ((await call("Claude", CLAUDE + "/models?limit=100", claudeHead(key), null, 15000)).data || []).filter((m) => { const s = m.capabilities && m.capabilities.structured_outputs; return isModel("claude", m.id) && (!s || s.supported); }).map((m) => m.id); },
    async ask({ key, model }, system, contents, schema) {
        const messages = contents.map((c) => ({ role: c.role === "model" ? "assistant" : "user", content: c.parts.map((p) => (p.inlineData ? { type: isPdf(p) ? "document" : "image", source: { type: "base64", media_type: p.inlineData.mimeType, data: p.inlineData.data } } : { type: "text", text: p.text })) }));
        const body = { model, max_tokens: 16000, system, messages, output_config: { format: { type: "json_schema", schema: toSchema(schema) } } }, head = claudeHead(key);
        if (!/haiku-4|sonnet-4-5|opus-4-[015]/.test(model)) body.output_config.effort = "low";
        // Lehnt der Sicherheitsfilter ab, versucht es Anthropic selbst mit einem anderen Modell
        if (/^claude-(opus-5|sonnet-5-[56]|fable-5-[12])/.test(model)) { body.fallbacks = "default"; head["anthropic-beta"] = "server-side-fallback-2026-07-01"; }
        let r = await call("Claude", CLAUDE + "/messages", head, body);
        if (r.stop_reason === "schema_enforcement_failed") r = await call("Claude", CLAUDE + "/messages", head, body);
        if (r.stop_reason === "refusal") throw fail("Darauf wollte Claude nicht antworten. Formuliere es vielleicht anders.", 1);
        const t = (r.content || []).filter((b) => b.type === "text").at(-1);
        if (r.stop_reason !== "end_turn" || !t) throw fail("Claude hat unvollständig geantwortet.", 1);
        return read(t.text, "Claude");
    }
};
// ---- ChatGPT
const GPT = "https://api.openai.com/v1", gptHead = (key) => ({ authorization: "Bearer " + key });
const gpt = {
    async models(key) { return ((await call("ChatGPT", GPT + "/models", gptHead(key), null, 15000)).data || []).map((m) => String(m.id)).filter((n) => /^gpt-([5-9]|\d\d)/.test(n) && !/audio|realtime|image|search|codex|tts|transcribe|instruct|chat|pro|healthcare|-\d{4}-\d\d/.test(n)).sort((a, b) => b.localeCompare(a, "en", { numeric: true })); },
    async ask({ key, model }, system, contents, schema) {
        const input = contents.map((c) => (c.role === "model" ? { role: "assistant", content: c.parts.map((p) => p.text).join("\n\n") } : { role: "user", content: c.parts.map((p) => (isPdf(p) ? { type: "input_file", filename: p.inlineData.name || "Dokument.pdf", file_data: `data:application/pdf;base64,${p.inlineData.data}` } : p.inlineData ? { type: "input_image", detail: "auto", image_url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}` } : { type: "input_text", text: p.text })) }));
        // store: false, damit OpenAI das Gespräch nicht zum späteren Abruf ablegt
        const r = await call("ChatGPT", GPT + "/responses", gptHead(key), { model, instructions: system, input, store: false, reasoning: { effort: "low" }, text: { format: { type: "json_schema", name: "antwort", strict: true, schema: toSchema(schema, true) } } });
        const parts = (r.output || []).filter((o) => o.type === "message").flatMap((o) => o.content || []), t = parts.filter((p) => p.type === "output_text").map((p) => p.text).join("");
        if (parts.some((p) => p.type === "refusal")) throw fail("Darauf wollte ChatGPT nicht antworten. Formuliere es vielleicht anders.", 1);
        if (r.status !== "completed" || !t) throw fail("ChatGPT hat unvollständig geantwortet.", 1);
        return read(t, "ChatGPT");
    }
};
const APIS = { claude, gpt, gemini: { models: (apiKey) => gemini.models({ apiKey }), ask: (z, s, c, f, o) => gemini.askJson({ apiKey: z.key, model: z.model, ketten: z.ketten }, s, c, f, o) } };

// Woran man sieht, ob eine KI richtig eingerichtet ist
const KIND = { 403: "schluessel", 402: "guthaben", 429: "limit", 404: "modell" };
export const LIGHT = { leer: "", neu: "warten", gut: "gut", limit: "warten", stoerung: "warten", guthaben: "fehler", schluessel: "fehler", modell: "fehler" };
export const WORDS = { leer: "Nicht eingerichtet", neu: "Noch nicht geprüft", gut: "Bereit", limit: "Limit gerade erreicht", stoerung: "Antwortet gerade nicht richtig", guthaben: "Kein Guthaben", schluessel: "Schlüssel wird nicht angenommen", modell: "Modell nicht verfügbar" };

const yields = (signal, job) => { if (!signal) return job; job.catch(() => {}); return new Promise((ok, no) => { const off = () => no(gemini.stopped()); if (signal.aborted) return off(); signal.addEventListener("abort", off); job.then(ok, no).finally(() => signal.removeEventListener("abort", off)); }); };

export class Brains {
    // tools: { get() Geräteangaben, set(teil), changed() }
    constructor(tools) { Object.assign(this, tools); }
    get cfg() { return choice(this.get().ki); }
    login(k) { const l = this.get(); return k === "gemini" ? (l.apiKey ? { key: l.apiKey, model: l.model || PREFER.gemini, ketten: l.ketten } : null) : access(l.kis)[k] || null; }
    get have() { return Object.keys(BRAINS).filter((k) => this.login(k)); }
    get any() { return this.have.length > 0; }
    get lead() { const w = this.cfg.wer, h = this.have; return h.includes(w) ? w : h[0]; }
    get thinker() { const w = this.cfg.denkt; return this.have.includes(w) ? w : this.lead; }
    get together() { return this.cfg.wer === "alle" && this.have.length > 1; }
    state(k) { const s = (this.get().kiStand || {})[k]; return !this.login(k) ? { art: "leer" } : s && Object.hasOwn(WORDS, s.art) ? s : { art: "neu" }; }
    async note(k, art, grund = "") {
        const old = this.state(k); if (old.art === "leer" || (old.art === art && Date.now() - old.at < 600000)) return;
        await this.set({ kiStand: { ...this.get().kiStand, [k]: { art, at: Date.now(), ...(grund ? { grund } : {}) } } }); this.changed();
    }
    // Fragt genau eine KI und merkt sich, ob es geklappt hat
    async one(k, system, contents, schema, opt = {}) {
        const z = this.login(k); if (!z) throw fail(`Es fehlt noch der Schlüssel für ${BRAINS[k] || "eine KI"}. Trag ihn unter „Mehr“ ein.`, 403);
        try { const a = await yields(opt.signal, APIS[k].ask(z, `${system}\n\nTECHNIK: Du denkst gerade mit ${BRAINS[k]}. Erwähne das nur, wenn jemand danach fragt.`, contents, schema, opt)); await this.note(k, "gut"); return a; }
        // Ohne Netz oder bei einer abgelehnten Frage sagt der Fehler nichts über die Einrichtung
        catch (e) { if (e.status !== 0 && e.status !== 1) await this.note(k, KIND[e.status] || "stoerung", e.grund); throw e; }
    }
    // ctx.denkt: es denkt von selbst. ctx.signal bricht ab, ctx.einzeln schont das Limit. In ctx.ki steht danach, wer geantwortet hat.
    async ask(system, contents, schema, ctx = {}) {
        const k = ctx.ki || (ctx.denkt ? this.thinker : this.lead), order = [k, ...(this.cfg.ersatz ? this.have.filter((x) => x !== k) : [])]; let first;
        for (const x of order) { try { const a = await this.one(x, system, contents, schema, ctx); ctx.ki = x; return a; } catch (e) { first = first || e; if (e.status === 0) break; } }
        throw first;
    }
    models(k, key) { return APIS[k].models(key || (this.login(k) || {}).key); }
    // Speichert einen Zugang, wenn der Schlüssel angenommen wird, und wählt ein passendes Modell
    async join(k, key) {
        if (!fits(k, key)) { const o = Object.keys(BRAINS).find((x) => fits(x, key) && x !== k); throw fail(o && /^sk-/.test(key) ? `Das ist ein Schlüssel für ${BRAINS[o]}. Trag ihn dort ein.` : `Das sieht nicht wie ein Schlüssel für ${BRAINS[k]} aus.`); }
        const list = await this.models(k, key), old = this.login(k), l = this.get();
        const model = [old && old.model, PREFER[k]].find((m) => list.includes(m)) || (k === "gpt" && list.find((n) => /terra|mini/.test(n))) || list[0] || PREFER[k];
        await this.set({ ...(k === "gemini" ? { apiKey: key, ...(key === l.apiKey ? {} : { ketten: null }) } : { kis: { ...access(l.kis), [k]: { key, model } } }), kiStand: { ...l.kiStand, [k]: null } });
    }
    async leave(k) { const l = this.get(), kis = access(l.kis); delete kis[k]; await this.set({ ...(k === "gemini" ? { apiKey: "", ketten: null } : { kis }), kiStand: { ...l.kiStand, [k]: null } }); }
    async use(k, model) { const kis = access(this.get().kis); await this.set({ ...(k === "gemini" ? { model } : { kis: { ...kis, [k]: { ...kis[k], model } } }), kiStand: { ...this.get().kiStand, [k]: null } }); }
    // Eine winzige echte Frage. Nur so zeigt sich auch fehlendes Guthaben.
    async check(k) { await this.one(k, "Antworte nur als JSON.", [{ role: "user", parts: [{ text: "Schreib in ok nur: ja" }] }], { type: "OBJECT", properties: { ok: { type: "STRING" } }, required: ["ok"] }); }
}
