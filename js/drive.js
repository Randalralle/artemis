// Google-Anmeldung und Google Drive: eine sichtbare Datei im eigenen Drive. Artemis darf nur Dateien sehen, die es selbst angelegt hat.
import { normalize, same } from "./data.js";
const FILE = "Artemis-Gedächtnis.json", SCOPE = "https://www.googleapis.com/auth/drive.file", CALENDAR = "https://www.googleapis.com/auth/calendar.readonly", WRITE = "https://www.googleapis.com/auth/calendar.events", API = "https://www.googleapis.com/drive/v3", UP = "https://www.googleapis.com/upload/drive/v3";
const fail = (message, code) => Object.assign(new Error(message), { friendly: true, code });
export const validClient = (x) => /^[\w-]+\.apps\.googleusercontent\.com$/.test(x);
export const linked = (d) => Boolean(d && d.token && d.until > Date.now() + 60000);

export function loginUrl(d, home, state, silent, extra = {}) {
    const q = new URLSearchParams({ client_id: d.client, redirect_uri: home, response_type: "token", scope: [SCOPE, extra.kal && CALENDAR, extra.kal && extra.schreib && WRITE].filter(Boolean).join(" "), state });
    if (d.mail) q.set("login_hint", d.mail);
    // Schon einmal erlaubt: Google leitet dann ohne Rückfrage zurück
    if (silent) q.set("prompt", "none");
    return "https://accounts.google.com/o/oauth2/v2/auth?" + q;
}
// Liest die Antwort von Google aus der Adresse
export function readReturn(hash, state) {
    const q = new URLSearchParams(hash.replace(/^#/, ""));
    if (!q.has("state") || !(q.has("access_token") || q.has("error"))) return null;
    if (!state || q.get("state") !== state) return { error: "state" };
    if (q.has("error")) return { error: q.get("error") };
    if (!(q.get("scope") || "").split(" ").includes(SCOPE)) return { error: "scope" };
    return { kal: q.get("scope").split(" ").includes(CALENDAR), schreib: q.get("scope").split(" ").includes(WRITE), token: q.get("access_token"), until: Date.now() + (Number(q.get("expires_in")) || 3000) * 1000 };
}

export async function googleCall(d, url, opt = {}, what = "Google Drive") {
    let res;
    try { res = await fetch(url, { ...opt, headers: { authorization: "Bearer " + d.token, ...opt.headers }, signal: AbortSignal.timeout(30000) }); }
    catch (e) { throw fail(what + " ist gerade nicht erreichbar.", "netz"); }
    if (res.ok) return res;
    if (res.status === 401) throw fail("Die Anmeldung bei Google ist abgelaufen.", "abgelaufen");
    const t = await res.text().catch(() => "");
    if (/insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT/.test(t)) throw fail(`Für ${what} fehlt die Erlaubnis.`, "recht");
    if (/accessNotConfigured|SERVICE_DISABLED/.test(t)) throw fail(`In deinem Google-Projekt ist die Schnittstelle für ${what} noch nicht aktiviert.`, "api");
    if (/storageQuotaExceeded/.test(t)) throw fail("Dein Google Drive ist voll.", "voll");
    if (/quotaExceeded/.test(t)) throw fail(`Das Tageslimit von ${what} ist erreicht.`, "limit");
    throw Object.assign(fail(what + " hat die Anfrage abgelehnt.", "sonst"), { status: res.status });
}

export const mail = async (d) => ((await (await googleCall(d, API + "/about?fields=user(emailAddress)")).json()).user || {}).emailAddress || "";
export async function revoke(d) { if (linked(d)) await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "token=" + encodeURIComponent(d.token) }).catch(() => {}); }

// Holt den Stand aus Drive, führt ihn mit dem Gerät zusammen (adopt) und schreibt zurück, wenn dort etwas fehlt
export async function sync(d, adopt) {
    const q = encodeURIComponent(`name='${FILE}' and trashed=false`), found = (await (await googleCall(d, `${API}/files?q=${q}&orderBy=createdTime&pageSize=1&fields=files(id)`)).json()).files || [];
    let file = found[0] && found[0].id, remote = null;
    if (file) {
        const t = await (await googleCall(d, `${API}/files/${encodeURIComponent(file)}?alt=media`)).text();
        if (t.trim()) {
            try { remote = JSON.parse(t); } catch (e) { throw fail(`Die Datei „${FILE}“ in Google Drive ist beschädigt. Ich habe sie nicht verändert. Benenne sie dort um, dann lege ich eine neue an.`, "defekt"); }
        }
    }
    const all = await adopt(remote ? normalize(remote) : null);
    if (remote && same(normalize(remote), all)) return;
    if (!file) file = (await (await googleCall(d, `${API}/files?fields=id`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: FILE, mimeType: "application/json" }) })).json()).id;
    await googleCall(d, `${UP}/files/${encodeURIComponent(file)}?uploadType=media`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(all) });
}
