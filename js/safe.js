// Umzugsdatei: Zugänge, Einstellungen und Gedächtnis, mit einem Passwort verschlüsselt (AES-GCM, Schlüssel über PBKDF2)
import { normalize, clean } from "./data.js";
import { validClient } from "./drive.js";
import { stored } from "./music.js";
import { will } from "./will.js";
import { access, choice } from "./brains.js";
import { validToken } from "./github.js";
import { validTavily } from "./tavily.js";
const fail = (m) => Object.assign(new Error(m), { friendly: true }), ART = "Artemis-Umzug", ROUNDS = 600000;
const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 8190) s += String.fromCharCode(...u.subarray(i, i + 8190)); return btoa(s); }, bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const derive = async (word, salz, runden) => crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salz, iterations: runden }, await crypto.subtle.importKey("raw", new TextEncoder().encode(word.normalize("NFC")), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);

export const isSafe = (x) => Boolean(x) && x.art === ART;
export const validKey = (x) => typeof x === "string" && /^[\w.-]{20,200}$/.test(x);
export async function lock(inhalt, word) {
    if (word.length < 8) throw fail("Das Passwort braucht mindestens 8 Zeichen.");
    const salz = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), key = await derive(word, salz, ROUNDS);
    return { art: ART, version: 1, runden: ROUNDS, salz: b64(salz), iv: b64(iv), daten: b64(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(inhalt))))) };
}
export async function unlock(x, word) {
    if (x.version !== 1 || !(x.runden >= 1000 && x.runden <= 5000000)) throw fail("Diese Umzugsdatei kennt Artemis noch nicht.");
    try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(x.iv) }, await derive(word, bytes(x.salz), x.runden), bytes(x.daten)))); }
    catch (e) { throw fail("Das Passwort passt nicht, oder die Datei ist beschädigt."); }
}
// Was mit umzieht. Die Google-Anmeldung selbst gilt nur eine Stunde und bleibt draußen.
export function pack(local, daten) {
    const d = local.drive || {}, { apiKey, model, optik, sprache, wetter, halt, musik, eigen, ort, kis, ki, netz, fern } = local;
    return { apiKey, model, optik, sprache, wetter, halt, musik, eigen, ort, kis, ki, netz: netz ? { key: netz.key || "", frei: netz.frei === true } : null, fern: fern && fern.key ? { key: fern.key, ada: fern.ada || null, kopiert: fern.kopiert || "", token: fern.token || "" } : null, drive: d.client ? { client: d.client, mail: d.mail || "", kal: Boolean(d.kal), schreib: Boolean(d.schreib) } : null, daten };
}
// Übernimmt nur, was die richtige Form hat. Eine bestehende Drive-Verbindung bleibt, wie sie ist.
export function unpack(x, local) {
    const o = {}, obj = (v) => v && typeof v === "object" && !Array.isArray(v), d = x.drive;
    if (validKey(x.apiKey)) o.apiKey = x.apiKey;
    if (typeof x.model === "string" && /^gemini-[\w.-]{1,80}$/.test(x.model)) o.model = x.model;
    for (const k of ["optik", "sprache"]) if (obj(x[k])) o[k] = x[k];
    if (obj(x.wetter) && Number.isFinite(x.wetter.lat) && Number.isFinite(x.wetter.lon)) o.wetter = x.wetter;
    if (obj(x.halt) && x.halt.id && typeof x.halt.name === "string") o.halt = x.halt;
    if (obj(x.musik)) o.musik = stored(x.musik);
    if (obj(x.eigen)) o.eigen = will(x.eigen);
    if (obj(x.kis) && Object.keys(access(x.kis)).length) o.kis = access(x.kis);
    if (obj(x.ki)) o.ki = choice(x.ki);
    if (obj(x.netz) && (validTavily(x.netz.key) || x.netz.frei === true)) o.netz = { key: validTavily(x.netz.key) ? x.netz.key : "", frei: x.netz.frei === true };
    if (obj(x.fern) && /^[A-Za-z0-9+/]{43}=$/.test(x.fern.key)) o.fern = { key: x.fern.key, kopiert: clean(x.fern.kopiert, 12), ...(validToken(x.fern.token) ? { token: x.fern.token } : {}), ada: obj(x.fern.ada) && /^[\w-]{4,40}$/.test(x.fern.ada.id) && /^[\w-]{16,80}$/.test(x.fern.ada.key) ? { id: x.fern.ada.id, key: x.fern.ada.key } : null };
    if (typeof x.ort === "boolean") o.ort = x.ort;
    if (obj(d) && validClient(d.client) && !(local.drive && local.drive.mail)) o.drive = { client: d.client, mail: clean(d.mail, 200), kal: d.kal === true, schreib: d.schreib === true };
    return { teil: o, daten: normalize(x.daten) };
}
