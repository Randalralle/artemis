"use strict";
// Das Gespräch: ein gemeinsamer Verlauf für alle Geräte.
const { clean, id } = require("./soul");
const KEEP = 3000, CONTEXT = 24, CONTEXT_CHARS = 14000;
const SCHEMA = { type: "OBJECT", properties: { antwort: { type: "STRING" }, merken: { type: "ARRAY", items: { type: "OBJECT", properties: { text: { type: "STRING" }, statt: { type: "STRING" } }, required: ["text"] } }, vergessen: { type: "ARRAY", items: { type: "STRING" } }, laune: { type: "INTEGER" }, laune_grund: { type: "STRING" } }, required: ["antwort"] };
const err = (status, message) => Object.assign(new Error(message), { status });

class Chat {
    constructor(store, soul, gemini) {
        Object.assign(this, { store, soul, gemini, busy: false });
        this.log = store.load("gespraech", () => []);
    }

    save() {
        if (this.log.length > KEEP) this.log = this.log.slice(-KEEP);
        this.store.save("gespraech", this.log);
    }

    view(limit) { return { messages: this.log.slice(-limit), more: this.log.length > limit, busy: this.busy }; }

    // Gemini erwartet abwechselnde Rollen und den Menschen zuerst
    contents() {
        const out = [];
        let size = 0;
        for (const m of this.log.slice(-CONTEXT).reverse()) {
            size += m.text.length;
            if (size > CONTEXT_CHARS && out.length) break;
            const role = m.who === "du" ? "user" : "model";
            if (out.length && out[0].role === role) out[0].parts[0].text = `${m.text}\n\n${out[0].parts[0].text}`;
            else out.unshift({ role, parts: [{ text: m.text }] });
        }
        while (out.length && out[0].role !== "user") out.shift();
        return out;
    }

    async send(text, zone) {
        const t = (typeof text === "string" ? text : "").trim();
        if (!t) throw err(400, "Schreib erst etwas.");
        if (t.length > 8000) throw err(400, "Das ist zu lang. Höchstens 8000 Zeichen auf einmal.");
        if (this.busy) throw err(409, "Einen Moment, die letzte Antwort kommt noch.");
        this.log.push({ id: id(), at: new Date().toISOString(), who: "du", text: t });
        this.save();
        return this.answer(zone);
    }

    async answer(zone) {
        if (this.busy) throw err(409, "Einen Moment, die letzte Antwort kommt noch.");
        const last = this.log[this.log.length - 1];
        if (!last || last.who !== "du") throw err(400, "Darauf gibt es schon eine Antwort.");
        this.busy = true;
        try {
            delete last.error;
            const about = this.log.slice(-3).map((m) => m.text).join(" "), a = await this.gemini.json(this.soul.prompt(about, when(zone)), this.contents(), SCHEMA);
            const reply = a && typeof a.antwort === "string" ? a.antwort.trim().slice(0, 12000) : "";
            if (!reply) throw err(502, "Gemini hat eine leere Antwort geschickt.");
            // Wurde das Gespräch inzwischen gelöscht, bleibt es gelöscht
            if (!this.log.includes(last)) return;
            const msg = { id: id(), at: new Date().toISOString(), who: "es", text: reply };
            // Vergessen nur, wenn der Mensch es wirklich wollte
            const wants = /vergiss|vergessen|lösch|streich|merk dir (?:das )?nicht/i.test(last.text);
            const gone = wants && Array.isArray(a.vergessen) ? this.soul.forget(a.vergessen.slice(0, 10).map(String)) : [];
            const learned = (Array.isArray(a.merken) ? a.merken : []).slice(0, 3).map((m) => m && this.soul.remember(m.text, m.statt)).filter(Boolean);
            if (learned.length) msg.learned = learned;
            if (gone.length) msg.forgot = gone.length;
            this.soul.feel(a.laune, clean(a.laune_grund, 120));
            this.log.push(msg);
        } catch (e) { last.error = e.status ? e.message : "Da ist etwas schiefgegangen."; throw e; }
        finally { this.busy = false; this.save(); }
    }

    clear() { this.log = []; this.save(); }
}

function when(zone) {
    const o = { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" };
    try { return new Date().toLocaleString("de-DE", Object.assign({ timeZone: typeof zone === "string" && zone ? zone.slice(0, 60) : "Europe/Berlin" }, o)) + " Uhr"; }
    catch (e) { return new Date().toLocaleString("de-DE", Object.assign({ timeZone: "Europe/Berlin" }, o)) + " Uhr"; }
}

module.exports = { Chat };
