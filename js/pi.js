// Musik vom eigenen Raspberry Pi: reiner Ton, der auch minimiert weiterläuft. Ohne Pi spielt YouTube.
// Adresse und Schlüssel bleiben auf diesem Gerät und stecken nur in der verschlüsselten Umzugsdatei.
const HOST = /^[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63}){1,3}\.ts\.net$/, KEY = /^[0-9a-f]{48}$/;
export const validPi = (x) => Boolean(x) && HOST.test(x.host) && KEY.test(x.key);
// Der Code aus dem Terminal, auch wenn beim Kopieren Umbrüche hineingeraten sind
export function parsePi(text) { const [host = "", key = ""] = String(text).replace(/\s+/g, "").replace(/^https:\/\//, "").toLowerCase().split("#"), x = { host, key }; return validPi(x) ? x : null; }
export class Pi {
    constructor(cfg) { this.cfg = cfg; this.ok = false; }
    url(path, more = {}) { const c = this.cfg(); return `https://${c.host}/${path}?${new URLSearchParams({ ...more, k: c.key })}`; }
    async get(path, more, ms = 12000) {
        const r = await fetch(this.url(path, more), { signal: AbortSignal.timeout(ms), referrerPolicy: "no-referrer", cache: "no-store" }), x = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error(x.fehler || "Der Pi antwortet nicht."), { status: r.status }); return x;
    }
    // Merkt sich, ob der Pi da ist. Beim Tippen auf ein Lied bleibt dafür keine Zeit.
    async check() {
        this.why = ""; if (!validPi(this.cfg())) return (this.ok = false);
        try { this.ok = (await this.get("hallo")).ok === true; } catch (e) { this.ok = false; this.why = e.status === 403 ? "Der Code passt nicht mehr. Hol dir am Pi einen neuen." : "Der Pi ist gerade nicht erreichbar. Solange spielt YouTube."; }
        return this.ok;
    }
    sound(id) { return this.url("ton/" + id); }
    // Holt ein Lied schon, bevor es an der Reihe ist
    ready(id) { if (this.ok && id) this.get("bereit/" + id).catch(() => {}); }
    async list(list, id) {
        const x = await this.get("liste/" + list, id ? { v: id } : {}, 60000);
        return (Array.isArray(x.lieder) ? x.lieder : []).filter((y) => y && /^[\w-]{11}$/.test(y.id) && y.titel).map((y) => ({ art: "lied", id: y.id, titel: String(y.titel).slice(0, 100), wer: String(y.wer || "").slice(0, 80) }));
    }
}
