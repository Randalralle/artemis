// Termine in den Google-Kalender eintragen. Jeder bekommt vorher eine Kennung, damit er auch nach einem Funkloch nie doppelt dort steht.
import { clean } from "./data.js";
import { googleCall, linked } from "./drive.js";
const EVENTS = "https://www.googleapis.com/calendar/v3/calendars/primary/events", WHAT = "Google Kalender";
const REPEAT = { täglich: "DAILY", wöchentlich: "WEEKLY", monatlich: "MONTHLY", jährlich: "YEARLY" };
const fail = (m) => Object.assign(new Error(m), { friendly: true });
const two = (n) => String(n).padStart(2, "0"), day = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, stamp = (d) => `${day(d)}T${two(d.getHours())}:${two(d.getMinutes())}`;
// Ortszeit dieses Geräts. Den 30. Februar gibt es nicht, auch wenn Date ihn annimmt.
function read(t) { const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?$/.exec(t); if (!m) return null; const d = new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)); return day(d) === t.slice(0, 10) && +(m[4] || 0) < 24 && +(m[5] || 0) < 60 ? d : null; }

// „2026-01-31T14:00 bis 2026-01-31T15:00, wöchentlich“ oder nur „2026-01-31“ für ganztägig
export function plan(titel, zeit, ort) {
    const t = clean(titel, 200), found = String(zeit || "").match(/\d{4}-\d\d-\d\d(?:T\d\d:\d\d)?/g) || [], a = read(found[0] || ""), whole = !/T/.test(found[0] || ""), b = found[1] ? read(found[1]) : null;
    if (!t) throw fail("Es fehlt, was eingetragen werden soll."); if (!a) throw fail("Es fehlt noch der Tag des Termins.");
    if (found[1] && (!b || (whole ? b < a : b <= a) || whole === /T/.test(found[1]))) throw fail("Das Ende des Termins passt nicht zum Anfang.");
    const end = b || (whole ? a : new Date(a.getTime() + 3600000)), wie = Object.keys(REPEAT).find((k) => String(zeit).toLowerCase().includes(k)) || "";
    return { id: [...crypto.getRandomValues(new Uint8Array(16))].map((x) => two(x.toString(16))).join(""), titel: t, ort: clean(ort, 200), ganz: whole, von: whole ? day(a) : stamp(a), bis: whole ? day(end) : stamp(end), wie };
}
export function say(e) {
    const a = read(e.von), b = read(e.bis), date = (d) => d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" }), one = e.von.slice(0, 10) === e.bis.slice(0, 10);
    return `${e.titel}, ${date(a)}${e.ganz ? (one ? ", ganztägig" : ` bis ${date(b)}`) : `, ${e.von.slice(11)} bis ${one ? "" : date(b) + ", "}${e.bis.slice(11)} Uhr`}${e.wie ? `, ${e.wie}` : ""}${e.ort ? `, ${e.ort}` : ""}`;
}
export function body(e) {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Berlin"; let end = e.bis;
    // Bei Google zählt der letzte Tag eines ganztägigen Termins nicht mehr mit
    if (e.ganz) { const d = read(e.bis); d.setDate(d.getDate() + 1); end = day(d); }
    return { id: e.id, summary: e.titel, ...(e.ort ? { location: e.ort } : {}), start: e.ganz ? { date: e.von } : { dateTime: e.von + ":00", timeZone: zone }, end: e.ganz ? { date: end } : { dateTime: end + ":00", timeZone: zone }, ...(e.wie ? { recurrence: [`RRULE:FREQ=${REPEAT[e.wie]}`] } : {}) };
}

export class Dates {
    // get()/set() Geräteangaben. terminOffen: wartet auf Google, terminNeu: zuletzt eingetragen
    constructor(get, set) { this.get = get; this.set = set; }
    get open() { return this.get().terminOffen || []; }
    get fresh() { return (this.get().terminNeu || []).filter((e) => Date.now() - e.at < 86400000); }
    get may() { const d = this.get().drive; return Boolean(d && d.kal && d.schreib); }
    get ready() { return this.may && linked(this.get().drive); }
    // Merkt sich den Termin und trägt ihn ein, wenn Google gerade verbunden ist
    async add(e) {
        const twin = (x) => x.titel.toLowerCase() === e.titel.toLowerCase() && x.von === e.von;
        if (this.fresh.some(twin)) return { e, stand: "schon" };
        const old = this.open.find(twin); if (!old) await this.set({ terminOffen: [...this.open, e].slice(-10) });
        if (!this.ready) return { e, stand: "wartet" };
        await this.send(old || e); return { e, stand: "neu" };
    }
    async send(e) {
        const d = this.get().drive;
        try { await googleCall(d, EVENTS, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body(e)) }, WHAT); }
        catch (x) { if (x.status !== 409) { await this.lost(x, d); throw x; } }
        await this.set({ terminOffen: this.open.filter((x) => x.id !== e.id), terminNeu: [...this.fresh, { ...e, at: Date.now() }].slice(-10) });
    }
    async flush() { const done = []; for (const e of [...this.open]) { await this.send(e); done.push(e); } return done; }
    drop(id) { return this.set({ terminOffen: this.open.filter((x) => x.id !== id) }); }
    async undo(id) {
        const d = this.get().drive;
        try { await googleCall(d, `${EVENTS}/${id}`, { method: "DELETE" }, WHAT); } catch (x) { if (x.status !== 404 && x.status !== 410) { await this.lost(x, d); throw x; } }
        await this.set({ terminNeu: this.fresh.filter((x) => x.id !== id) });
    }
    // Abgelaufen oder bei Google entzogen: Dann führt der Knopf wieder über die Anmeldung
    async lost(x, d) { const now = this.get().drive; if (now && now.token === d.token) { if (x.code === "abgelaufen") await this.set({ drive: { ...now, token: "", until: 0 } }); if (x.code === "recht") await this.set({ drive: { ...now, schreib: false } }); } }
}
