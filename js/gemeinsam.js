// Der gemeinsame Haushalt: Zettel, Einkäufe, Bons, Vorrat und Menüs liegen in einer zweiten Datei in Google Drive, die zwei oder mehr Konten teilen.
// Alles andere bleibt in der eigenen Datei. Jedes Handy hat den ganzen Haushalt und führt ihn mit der Datei zusammen, deshalb geht auch ohne Netz nichts verloren.
import { merge, normalize, remove, same } from "./data.js";
import { edit, key } from "./areas.js";
import { googleCall, linked } from "./drive.js";
export const LISTS = ["einkauf", "einkaeufe", "bedarf", "vorrat", "belege", "menues"];
const NAME = "Artemis-Haushalt.json", API = "https://www.googleapis.com/drive/v3/files", UP = "https://www.googleapis.com/upload/drive/v3/files", JSONTYPE = { "content-type": "application/json" };
const fail = (m, code) => Object.assign(new Error(m), { friendly: true, code }), pathOf = (id) => `${API}/${encodeURIComponent(id)}`;

// ---- Reine Logik
const part = (raw) => { const r = raw && typeof raw === "object" && raw.art === "haushalt" ? raw : {}; return normalize({ ...Object.fromEntries(LISTS.map((k) => [k, r[k]])), weg: r.weg }); };
// Doppeltes, das zwei Handys gleichzeitig aufgeschrieben haben. Beide Handys behalten denselben Eintrag.
function tidy(d) {
    for (const list of ["einkauf", "vorrat"]) { const m = new Map(); for (const e of d[list].slice().sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1))) { const k = key(e.text), o = m.get(k); if (!k) continue; if (!o) { m.set(k, e); continue; } if (list === "einkauf" ? e.ab && !o.ab : e.am > o.am) edit(d, list, o.id, list === "einkauf" ? { ab: true } : { menge: e.menge || o.menge, bis: e.bis || o.bis, am: e.am }); remove(d, list, e.id); } }
    return d;
}
// Nimmt den Stand der anderen auf. Private Einträge kann die gemeinsame Datei weder ändern noch löschen.
export function absorb(d, raw) {
    const r = part(raw), mine = new Set([...d.gespraech, ...d.erinnerungen, ...Object.entries(d).flatMap(([k, l]) => (Array.isArray(l) && !LISTS.includes(k) ? l : []))].map((e) => e.id)), weg = Object.fromEntries(Object.entries(r.weg).filter(([i]) => !mine.has(i)));
    return tidy(merge(d, { ...d, ...Object.fromEntries(LISTS.map((k) => [k, r[k]])), weg }));
}
// Was in die gemeinsame Datei kommt. Gelöscht gemeldet wird nur, was dort schon stand.
export function outbox(d, raw) {
    const r = part(raw), ids = new Set([...LISTS.flatMap((k) => r[k].map((e) => e.id)), ...Object.keys(r.weg)]);
    return { art: "haushalt", version: 1, ...Object.fromEntries(LISTS.map((k) => [k, d[k]])), weg: Object.fromEntries([...ids].filter((i) => d.weg[i] || r.weg[i]).sort().map((i) => [i, [d.weg[i] || "", r.weg[i] || ""].sort()[1]])) };
}
// Beim Beitreten gilt, was im Haushalt steht, auch wenn man es früher bei sich selbst gelöscht hat
export function welcome(d, raw) { if (!raw || raw.art !== "haushalt") return raw; const now = new Date().toISOString(), out = { ...raw }; for (const k of LISTS) if (Array.isArray(raw[k])) out[k] = raw[k].map((e) => (e && d.weg[e.id] && d.weg[e.id] >= (e.neu || "") ? { ...e, neu: new Date(Math.max(Date.parse(now), Date.parse(d.weg[e.id]) + 1)).toISOString() } : e)); return out; }
// Der eigene Stand vor dem Teilen, und der Weg dorthin zurück
export const before = (d) => structuredClone(Object.fromEntries(LISTS.map((k) => [k, d[k]])));
export function restore(d, old) { for (const k of LISTS) { for (const e of d[k].slice()) remove(d, k, e.id); d[k] = structuredClone(old[k] || []).map((e) => ({ ...e, neu: new Date(Math.max(Date.now(), Date.parse(d.weg[e.id] || 0) || 0) + 1).toISOString() })); } }
export const invite = (home, id, client) => `${home}#haushalt=${id}.${client}`;
export function readInvite(text) { const m = /haushalt=([\w-]{10,120})\.([\w-]+\.apps\.googleusercontent\.com)/.exec(String(text)); return m ? { id: m[1], client: m[2] } : null; }

// ---- Google Drive
// Googles Dateiauswahl als eigene Seite. Erst sie erlaubt Artemis den Zugriff auf eine Datei, die jemand anders angelegt hat.
export function pickUrl(client, home, state, file, mail, way) { const q = new URLSearchParams({ client_id: client, redirect_uri: home, response_type: way === "code" ? "code" : "token", scope: "https://www.googleapis.com/auth/drive.file", prompt: "consent", trigger_onepick: "true", file_ids: file, state }); if (mail) q.set("login_hint", mail); return "https://accounts.google.com/o/oauth2/v2/auth?" + q; }
// Die Antwort steht je nach Weg hinter ? oder #
export function readPick(search, hash, state) {
    const a = new URLSearchParams(search), b = new URLSearchParams(hash.replace(/^#/, "")), get = (k) => a.get(k) || b.get(k) || ""; if (!state || get("state") !== state || !["picked_file_ids", "access_token", "code", "error"].some(get)) return null;
    return { ids: get("picked_file_ids").split(",").filter(Boolean), error: get("error"), token: get("access_token"), until: Date.now() + (Number(get("expires_in")) || 3000) * 1000 };
}
const gone = (e) => (e.status === 404 ? fail("Der gemeinsame Haushalt ist nicht erreichbar. Vielleicht wurde er beendet. Eure Einträge auf diesem Gerät bleiben.", "fort") : e);
const call = (d, url, opt) => googleCall(d, url, opt).catch((e) => { throw gone(e); });
export const reach = (d, id) => googleCall(d, `${pathOf(id)}?fields=id,trashed`).then((r) => r.json()).then((x) => !x.trashed, (e) => { if (e.status === 404) return false; throw e; });
async function find(d) { const q = encodeURIComponent(`name='${NAME}' and trashed=false`), l = (await (await googleCall(d, `${API}?q=${q}&orderBy=createdTime&pageSize=5&fields=files(id,ownedByMe)`)).json()).files || []; return l.find((f) => f.ownedByMe) || null; }
export async function create(d) { const old = await find(d); return old ? old.id : (await (await googleCall(d, `${API}?fields=id`, { method: "POST", headers: JSONTYPE, body: JSON.stringify({ name: NAME, mimeType: "application/json", writersCanShare: false }) })).json()).id; }
export async function people(d, id) { return ((await (await call(d, `${pathOf(id)}/permissions?fields=permissions(id,emailAddress,displayName,role)`)).json()).permissions || []).filter((p) => p.role !== "owner").map((p) => ({ id: p.id, mail: p.emailAddress || "", name: p.displayName || p.emailAddress || "" })); }
export const allow = (d, id, mail) => googleCall(d, `${pathOf(id)}/permissions?sendNotificationEmail=false&fields=id`, { method: "POST", headers: JSONTYPE, body: JSON.stringify({ role: "writer", type: "user", emailAddress: mail }) }).catch((e) => { throw e.status === 400 ? fail("Zu dieser Adresse gibt es kein Google-Konto. Prüf, ob sie richtig geschrieben ist.") : gone(e); });
export const forbid = (d, id, who) => call(d, `${pathOf(id)}/permissions/${encodeURIComponent(who)}`, { method: "DELETE" });
// adopt nimmt den fremden Stand auf und gibt zurück, was in der Datei stehen soll. dirty: Hier hat sich seitdem etwas geändert.
export async function exchange(d, haus, dirty, adopt) {
    const x = await (await call(d, `${pathOf(haus.id)}?fields=md5Checksum,trashed`)).json(); if (x.trashed) throw gone({ status: 404 }); if (!dirty && haus.md5 && x.md5Checksum === haus.md5) return haus.md5;
    const t = await (await call(d, `${pathOf(haus.id)}?alt=media`)).text(); let raw = null; if (t.trim()) { try { raw = JSON.parse(t); } catch (e) { raw = null; } if (!raw || raw.art !== "haushalt") throw fail(`Die Datei „${NAME}“ in Google Drive ist beschädigt. Ich habe sie nicht verändert.`, "defekt"); }
    const all = await adopt(raw); if (raw && same(outbox({ ...part(raw) }, raw), all)) return x.md5Checksum || "";
    return (await (await call(d, `${UP}/${encodeURIComponent(haus.id)}?uploadType=media&fields=md5Checksum`, { method: "PATCH", headers: JSONTYPE, body: JSON.stringify(all) })).json()).md5Checksum || "";
}

// ---- Die Seite. app: { get, set, home, login(client), leave(url), state, sync, ago }
export class Together {
    constructor(h, app) { this.h = h; this.app = app; this.error = ""; }
    get haus() { return this.app.get().haus || null; }
    get names() { const x = this.haus; return x && x.leute && x.leute.length ? x.leute.map((p) => p.name).join(", ") : x && x.mein ? "" : "euch"; }
    // Kurze Zeile über dem Zettel
    status() {
        const h = this.h, x = this.haus; if (!x) return null; const on = linked(this.app.get().drive), text = this.error || (on ? `Gemeinsamer Zettel${x.at ? `, Stand ${this.app.ago(x.at)}` : ""}` : "Gemeinsamer Zettel. Die Anmeldung bei Google ist abgelaufen.");
        const p = h.el("div", "geteilt"); p.append(h.el("span", "", text), h.btn(on ? "Abgleichen" : "Anmelden", () => this.now(), "klein")); return p;
    }
    async now() { const d = this.app.get().drive; if (!linked(d)) return this.app.login(d.client, true); this.error = ""; await this.app.sync(true); if (this.error) throw fail(this.error); this.h.toast("Abgeglichen."); this.h.draw(true); }
    async start() { const d = this.app.get().drive, id = await create(d); await this.app.set({ haus: { id, mein: true, leute: await people(d, id), md5: "", at: 0 } }); await this.now(); }
    async invite(mail) {
        const h = this.h, d = this.app.get().drive, x = this.haus; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) throw fail("Schreib die Google-Adresse, zum Beispiel name@gmail.com.");
        await allow(d, x.id, mail); await this.app.set({ haus: { ...this.haus, leute: await people(d, x.id) } }); h.clear("hausMail"); h.toast("Freigegeben. Schick jetzt die Einladung."); h.draw(true);
    }
    text() { return `Komm in unseren gemeinsamen Haushalt in Artemis:\n${invite(this.app.home, this.haus.id, this.app.get().drive.client)}`; }
    async send() { const text = this.text(); if (navigator.share) { try { return await navigator.share({ text }); } catch (e) { if (e.name === "AbortError") return; } } return this.h.copy(text); }
    // ---- Einladung annehmen
    async accept(text) { const x = readInvite(text); if (!x) throw fail("Das ist keine Einladung. Kopier die ganze Nachricht und füg sie hier ein."); await this.app.set({ hausEin: x }); this.h.clear("hausLink"); this.h.draw(true); }
    async join() {
        const l = this.app.get(), x = l.hausEin, d = l.drive; if (!d || d.client !== x.client || !linked(d)) return this.app.login(x.client, Boolean(d && d.client === x.client && d.mail));
        if (await reach(d, x.id)) return this.enter(x.id);
        // Kam vom ersten Weg niemand zurück, nimmt der nächste Versuch den zweiten
        const way = l.hausWahl && l.hausWahl.way === "token" ? "code" : "token", state = this.app.state(); await this.app.set({ hausWahl: { state, way } }); this.app.leave(pickUrl(x.client, this.app.home, state, x.id, d.mail, way));
    }
    async enter(id) { await this.app.set({ haus: { id, mein: false, leute: [], md5: "", at: 0, vorher: before(this.app.data()) }, hausEin: null, hausWahl: null }); await this.now(); this.h.toast("Willkommen im gemeinsamen Haushalt."); }
    // Zurück von Googles Dateiauswahl. true: war für uns.
    async returned(search, hash) {
        const l = this.app.get(), r = readPick(search, hash, l.hausWahl && l.hausWahl.state); if (!r) return false; const x = l.hausEin; if (!x) return true;
        if (r.error) throw fail(r.error === "access_denied" ? "Google hat den Zugriff nicht erlaubt. Tippe noch einmal auf „Datei auswählen“." : "Google hat die Auswahl abgelehnt. Tippe noch einmal, dann nehme ich einen anderen Weg.");
        const d = l.drive; if (linked(d) && (await reach(d, x.id))) { await this.enter(x.id); return true; }
        if (r.token && (await reach({ token: r.token }, x.id))) { await this.app.set({ drive: { ...d, token: r.token, until: r.until } }); await this.enter(x.id); return true; }
        if (!linked(d)) { await this.app.login(x.client, true); return true; }
        throw fail(r.ids.length && !r.ids.includes(x.id) ? "Das war eine andere Datei. Wähl bitte „Artemis-Haushalt.json“." : "Ich sehe die Datei noch nicht. Bist du mit der Google-Adresse angemeldet, die eingeladen wurde?");
    }
    async leave(back) {
        const x = this.haus, d = this.app.get().drive; if (!confirm(back ? "Gemeinsamen Haushalt verlassen und zu deinem Stand von vorher zurück? Was seitdem dazukam, ist dann nur noch bei den anderen." : x.mein ? "Gemeinsamen Haushalt beenden? Alle behalten ihren jetzigen Stand, danach hat jeder wieder seinen eigenen Zettel." : "Gemeinsamen Haushalt verlassen? Du behältst den jetzigen Stand für dich.")) return;
        if (x.mein) { if (!linked(d)) throw fail("Melde dich erst wieder bei Google an."); for (const p of await people(d, x.id)) await forbid(d, x.id, p.id); await call(d, pathOf(x.id), { method: "PATCH", headers: JSONTYPE, body: JSON.stringify({ trashed: true }) }); }
        await this.app.set({ haus: null }); if (back && x.vorher) { restore(this.app.data(), x.vorher); await this.app.save(); } this.error = ""; this.h.draw(true); this.h.toast("Ab jetzt ist es wieder dein eigener Haushalt.");
    }
    page() {
        const h = this.h, l = this.app.get(), d = l.drive, x = this.haus, step = l.hausEin, on = linked(d), standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches, private_ = "Geteilt werden Einkaufszettel, Einkäufe, Kassenzettel, Vorrat und Menüs. Tagebuch, Gespräche, Gesundheit, Bewerbungen und Aufgaben bleiben privat.";
        if (step && !x) { const same = d && d.client === step.client && on, c = h.el("div", "jetzt"); c.append(h.el("small", "", "Einladung"), h.el("h3", "", same ? "Schritt 2: Datei auswählen" : "Schritt 1: Mit Google anmelden"), h.el("p", "", same ? "Google zeigt dir gleich „Artemis-Haushalt.json“. Tippe sie an und bestätige." : "Nimm das Google-Konto, das eingeladen wurde. Dort liegt dann auch deine eigene, private Artemis-Datei."), h.row(h.btn(same ? "Datei auswählen" : "Anmelden", () => this.join(), "main"), h.btn("Nicht jetzt", async () => { await this.app.set({ hausEin: null, hausWahl: null }); h.draw(true); })));
            return [c, h.hint(private_ + " Steht bei dir schon etwas auf dem Zettel, kommt es dazu."), standalone || !/iPhone|iPad/.test(navigator.userAgent) ? null : h.hint("Willst du Artemis als App auf dem Home-Bildschirm? Dann leg es zuerst dort ab, öffne es dort und füg die Einladung noch einmal ein. Die App und Safari teilen sich nichts.")]; }
        if (!x) return [h.fold(["Gemeinsamer Haushalt", "haushalt"], false, h.hint(`Freiwillig: Führt Zettel und Vorrat mit deiner Familie zusammen, jeder auf dem eigenen Handy. Ohne ihn hat jeder seinen eigenen. ${private_}`), on ? h.row(h.btn("Gemeinsamen Haushalt anlegen", () => this.start(), "main")) : h.hint(d && d.mail ? "Dafür musst du dich kurz wieder bei Google anmelden." : "Zum Anlegen verbindest du zuerst unter Mehr Google Drive."), !on && d && d.mail ? h.row(h.btn("Anmelden", () => this.app.login(d.client, true))) : null,
            h.line([h.field("hausLink", { label: "Du wurdest eingeladen?", place: "Einladung einfügen", max: 600 })], "Weiter", () => this.accept(h.val("hausLink"))))];
        return [h.fold(["Gemeinsamer Haushalt", "haushalt"], Boolean(x.mein && !x.leute.length), this.status(), h.hint(private_),
            ...(x.mein ? [...x.leute.map((p) => { const r = h.el("div", "haken"), s = h.el("span"); s.append(h.el("b", "", p.name), h.el("small", "", p.mail === p.name ? "" : p.mail)); r.append(s, h.x(`${p.name} entfernen`, async () => { if (!confirm(`${p.name} den Zugriff nehmen?`)) return; await forbid(this.app.get().drive, x.id, p.id); await this.app.set({ haus: { ...this.haus, leute: this.haus.leute.filter((y) => y.id !== p.id) } }); h.draw(true); })); return r; }),
                x.leute.length ? h.row(h.btn("Einladung schicken", () => this.send(), "main")) : null, h.line([h.field("hausMail", { label: x.leute.length ? "Noch jemand?" : "Wer gehört dazu?", place: "Google-Adresse", max: 120 })], "Freigeben", () => this.invite(h.val("hausMail").trim()))] : []),
            x.mein ? null : h.hint("Du kannst jederzeit wieder gehen: mit dem gemeinsamen Stand oder mit deinem eigenen von vorher."), h.row(h.btn(x.mein ? "Haushalt beenden" : "Haushalt verlassen", () => this.leave()), x.vorher ? h.btn("Verlassen, nur mit meinen Sachen", () => this.leave(true)) : null))];
    }
}
