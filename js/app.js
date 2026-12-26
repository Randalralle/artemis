import { normalize, merge, changedAt, innerAt, LISTS } from "./data.js";
import { saveData, loadData, changeLocal } from "./store.js";
import { Soul } from "./soul.js";
import { Chat } from "./chat.js";
import { Mind } from "./mind.js";
import { Inner } from "./inner.js";
import { askJson, models, DEFAULT_MODEL } from "./gemini.js";
import * as drive from "./drive.js";

const VERSION = "0.4.0", $ = (id) => document.getElementById(id), HOME = location.origin + location.pathname.replace(/index\.html$/, "");
const state = { data: normalize(null) };
let local = {}, limit = 60, soulDirty = false, sign = "", syncing = null, again = false, syncTimer = 0, driveError = "";

// Erst auf dem Gerät sichern, dann kurz danach nach Drive. Was während des Speicherns dazukommt, bleibt erhalten.
async function save() { state.data = merge(state.data, await saveData(state.data)); clearTimeout(syncTimer); syncTimer = setTimeout(autoSync, 3000); }
const setLocal = async (part) => { local = await changeLocal(part); };
const ask = (s, c, f) => askJson({ apiKey: local.apiKey, model: local.model }, s, c, f);
const soul = new Soul(state), chat = new Chat(state, soul, ask, save);
const mind = new Mind(state, soul, ask, save, () => Boolean(local.apiKey) && navigator.onLine && !document.hidden && !chat.busy);
const inner = new Inner(state, mind, { save, run, el, $, talkAbout: (t) => { show("chat"); $("text").value = t; grow(); $("text").focus(); } });
mind.changed = () => { paint(); inner.draw(); };

function toast(text) { const t = $("toast"); t.textContent = text; t.classList.add("on"); clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove("on"), 5000); }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
const fail = (text) => Object.assign(new Error(text), { friendly: true });
// Führt eine Aktion aus, sperrt solange den Knopf und zeigt Fehler an
async function run(button, job) { if (button) button.disabled = true; try { await job(); } catch (e) { if (!e.friendly) console.error(e); toast(e.friendly ? e.message : "Da ist etwas schiefgegangen."); } finally { if (button) button.disabled = false; } }

// ---- Gespräch
function paint(end) {
    const log = $("log"), low = end || log.scrollHeight - log.scrollTop - log.clientHeight < 80, down = () => { if (low) log.scrollTop = log.scrollHeight; };
    const name = soul.soul.name, all = chat.log, busy = chat.busy, shown = all.slice(-limit);
    document.title = name; $("name").textContent = name;
    $("mood").textContent = busy ? "denkt nach …" : mind.busy ? mind.busy + " …" : "Laune: " + soul.mood().label;
    $("orb").classList.toggle("think", busy || Boolean(mind.busy));
    $("send").querySelector("button").disabled = busy;
    remind();
    const now = JSON.stringify([shown, all.length, busy, chat.error, local.apiKey ? 1 : 0, name]);
    if (now === sign) return down();
    sign = now;
    const parts = [];
    if (all.length > limit) { const b = el("button", "", "Ältere Nachrichten"); b.onclick = () => { const h = log.scrollHeight; limit += 100; paint(); log.scrollTop = log.scrollHeight - h; }; parts.push(b); }
    if (!all.length) parts.push(el("p", "empty", local.apiKey ? `Sag ${name} etwas. Es lernt dich mit jedem Gespräch besser kennen.` : "Trag zuerst unter „Mehr“ deinen Gemini-Schlüssel ein."));
    shown.forEach((m, i) => {
        parts.push(el("div", "msg " + m.who, m.text));
        if (m.learned) parts.push(el("p", "note", "Gemerkt: " + m.learned.join(" · ")));
        if (m.forgot) parts.push(el("p", "note", m.forgot === 1 ? "Eine Erinnerung vergessen" : m.forgot + " Erinnerungen vergessen"));
        if (i === shown.length - 1 && m.who === "du" && !busy) {
            const p = el("p", "note bad", chat.error && chat.error.id === m.id ? chat.error.text : "Noch keine Antwort."), b = el("button", "", "Noch einmal"); b.onclick = () => talk(chat.answer()); p.append(b); parts.push(p);
        }
    });
    log.replaceChildren(...parts);
    down();
}
function talk(job) { paint(true); return run(null, async () => { try { await job; } finally { paint(true); } }); }

function show(view) {
    $("toast").classList.remove("on");
    for (const v of document.querySelectorAll(".view")) v.hidden = v.id !== view;
    for (const b of document.querySelectorAll("nav button")) b.toggleAttribute("aria-current", b.dataset.view === view);
    if (view === "chat") { sign = ""; paint(true); }
    if (view === "inner") inner.draw(true);
    if (view === "memory") memories();
    if (view === "soul" && !soulDirty) fillSoul(soul.soul);
    if (view === "settings") settings();
}
const current = () => [...document.querySelectorAll(".view")].find((v) => !v.hidden).id;

// ---- Gedächtnis und Seele
function memories() {
    $("memories").replaceChildren(...soul.memories.toReversed().map((m) => {
        const li = el("li"), b = el("button", "", "Löschen"); b.setAttribute("aria-label", "Löschen: " + m.text);
        b.onclick = () => run(b, async () => { soul.forget([m.id]); await save(); memories(); });
        li.append(el("span", "", m.text), b); return li;
    }));
    if (!soul.memories.length) $("memories").append(el("li", "hint", "Noch keine Erinnerungen."));
}
function fillSoul(s) {
    const v = Object.assign({}, s, s.worldConcept, { fixedCharacterTraits: s.fixedCharacterTraits.join(", "), characterTraits: s.characterTraits.join(", ") });
    for (const f of $("soulForm").elements) if (f.name) f.value = v[f.name] || "";
    soulDirty = false;
}

// ---- Google Drive
async function sync() {
    if (syncing) { again = true; return syncing; }
    const d = local.drive;
    let sent;
    syncing = (async () => {
        try {
            await drive.sync(d, async (remote) => { if (remote) state.data = merge(state.data, remote); state.data = merge(state.data, await saveData(state.data)); sent = Math.max(changedAt(state.data), innerAt(state.data)); return structuredClone(state.data); });
            driveError = "";
            // Nicht wieder verbinden, falls inzwischen getrennt wurde
            if (local.drive && local.drive.token === d.token) await setLocal({ drive: { ...d, at: Date.now(), stand: sent }, sicherung: Date.now(), stand: sent });
        } catch (e) {
            driveError = e.friendly ? e.message : "Der Abgleich hat nicht geklappt."; if (!e.friendly) console.error(e);
            if (e.code === "abgelaufen" && local.drive && local.drive.token === d.token) await setLocal({ drive: { ...d, token: "", until: 0 } });
            throw e;
        } finally { syncing = null; }
    })();
    try { await syncing; } finally { redraw(); if (again) { again = false; clearTimeout(syncTimer); syncTimer = setTimeout(autoSync, 500); } }
}
function autoSync() { if (drive.linked(local.drive) && navigator.onLine) return sync().catch(() => {}); redraw(); }
// Führt kurz zu Google und wieder zurück
async function login(client, silent) {
    const same = local.drive && local.drive.client === client, d = { ...(same ? local.drive : {}), client }, key = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await setLocal({ drive: d, anmeldung: { key, silent: Boolean(silent && d.mail) } });
    location.assign(drive.loginUrl(d, HOME, key, silent && d.mail));
}
async function returned() {
    const wait = local.anmeldung, r = drive.readReturn(location.hash, wait && wait.key);
    if (!r) return;
    history.replaceState(null, "", HOME);
    await setLocal({ anmeldung: null });
    if (r.token) {
        await setLocal({ drive: { ...local.drive, token: r.token, until: r.until } });
        if (!local.drive.mail) await setLocal({ drive: { ...local.drive, mail: await drive.mail(local.drive).catch(() => "") } });
        return run(null, async () => { await sync(); toast("Mit Google Drive abgeglichen"); });
    }
    // Ohne Rückfrage ging es nicht, also einmal mit
    if (wait && wait.silent && /_required$/.test(r.error)) return login(local.drive.client, false);
    toast(r.error === "scope" ? "Artemis braucht das Häkchen für Google Drive. Verbinde bitte noch einmal." : r.error === "access_denied" ? "Google hat die Verbindung nicht erlaubt." : "Die Verbindung zu Google hat nicht geklappt. Versuch es noch einmal.");
}
function remind() {
    const d = local.drive, known = (d && d.mail ? d.stand : local.stand) || 0, changed = changedAt(state.data) > known || innerAt(state.data) > known + 86400000, box = $("remind"), days = (Date.now() - (local.sicherung || 0)) / 86400000;
    const on = !chat.busy && !syncing && changed && (d && d.mail ? !drive.linked(d) || driveError : chat.log.length >= 10 && days > 7);
    box.hidden = !on;
    if (!on) return;
    box.firstChild.textContent = d && d.mail ? driveError && drive.linked(d) ? driveError : "Noch nicht in Google Drive gesichert." : "Dein Gedächtnis liegt nur auf diesem Gerät.";
    box.lastChild.textContent = "Sichern";
    box.lastChild.onclick = () => (d && d.mail ? run(box.lastChild, () => (drive.linked(d) ? sync() : login(d.client, true))) : show("settings"));
}

// ---- Einstellungen
const ago = (t) => new Date(t).toLocaleString("de-DE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
function driveView() {
    const d = local.drive, known = Boolean(d && d.mail);
    $("driveState").textContent = !known ? "Sichert Seele, Gedächtnis und Gespräche in deinem eigenen Google Drive und bringt sie auf andere Geräte. Artemis kann dort nur seine eigene Datei sehen."
        : `Verbunden mit ${d.mail}. ${d.at ? "Zuletzt abgeglichen: " + ago(d.at) + "." : "Noch nicht abgeglichen."}${driveError ? " " + driveError : ""}`;
    $("driveForm").hidden = known; $("driveNow").hidden = $("driveOff").hidden = !known;
    if (d && d.client && !$("client").value) $("client").value = d.client;
}
async function settings() {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    $("homeHint").hidden = !ios || navigator.standalone === true || Boolean(local.apiKey);
    $("keyState").textContent = local.apiKey ? "Ein Schlüssel ist auf diesem Gerät gespeichert. Er wird hier nie angezeigt." : "Es ist noch kein Schlüssel gespeichert. Du kannst denselben wie beim Spiegel nehmen.";
    $("home").textContent = $("home2").textContent = HOME; $("version").textContent = "Artemis " + VERSION;
    driveView();
    const sel = $("model"), chosen = local.model || DEFAULT_MODEL, fill = (list) => { sel.replaceChildren(...[...new Set([chosen, ...list])].map((m) => new Option(m, m))); sel.value = chosen; };
    fill([]);
    if (local.apiKey) await run(null, async () => fill(await models(local)));
}
function redraw() { paint(); inner.draw(); const v = current(); if (v === "memory") memories(); if (v === "soul" && !soulDirty) fillSoul(soul.soul); if (v === "settings") driveView(); }

$("send").onsubmit = (e) => { e.preventDefault(); const t = $("text"), text = t.value; if (!text.trim() || chat.busy) return; t.value = ""; grow(); talk(chat.send(text)); };
function grow() { const t = $("text"); t.style.height = "auto"; t.style.height = Math.min(150, t.scrollHeight + 2) + "px"; }
$("text").oninput = grow;
// Am Computer sendet Enter, am Handy macht es eine neue Zeile
$("text").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); $("send").requestSubmit(); } };
$("addMemory").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { if (!soul.remember($("newMemory").value)) throw fail("Das geht so nicht. Vielleicht ist es schon bekannt, zu kurz oder enthält etwas Geheimes wie ein Passwort."); $("newMemory").value = ""; await save(); memories(); }); };
$("soulForm").oninput = () => { soulDirty = true; };
$("soulForm").onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    for (const k of ["fixedCharacterTraits", "characterTraits"]) d[k] = d[k].split(",");
    run(e.submitter, async () => { soul.update(d); await save(); fillSoul(soul.soul); paint(); toast("Gespeichert"); });
};
$("keyForm").onsubmit = (e) => {
    e.preventDefault();
    run(e.submitter, async () => {
        const apiKey = $("apiKey").value.trim();
        if (!/^[\w.-]{20,200}$/.test(apiKey)) throw fail("Das sieht nicht wie ein Gemini-Schlüssel aus.");
        await models({ apiKey });
        await setLocal({ apiKey }); $("apiKey").value = "";
        // Bittet den Browser, das Gedächtnis nicht von selbst zu löschen
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        await settings(); toast("Der Schlüssel funktioniert"); mind.tick();
    });
};
$("model").onchange = () => run(null, async () => { await setLocal({ model: $("model").value }); toast("Modell gespeichert"); });
$("copyHome").onclick = () => run(null, async () => { try { await navigator.clipboard.writeText(HOME); toast("Kopiert"); } catch (e) { throw fail("Halte den Finger auf die Adresse und kopiere sie von Hand."); } });
$("driveForm").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { const c = $("client").value.trim(); if (!drive.validClient(c)) throw fail("Eine Client-ID endet auf „.apps.googleusercontent.com“."); await login(c, false); }); };
$("driveNow").onclick = (e) => run(e.target, async () => { if (!drive.linked(local.drive)) return login(local.drive.client, true); await sync(); toast("Mit Google Drive abgeglichen"); });
$("driveOff").onclick = (e) => { if (confirm("Verbindung zu Google Drive trennen? Die Datei dort bleibt erhalten.")) run(e.target, async () => { const d = local.drive; await setLocal({ drive: { client: d.client } }); driveError = ""; driveView(); await drive.revoke(d); }); };
$("backup").onclick = (e) => run(e.target, async () => {
    const stand = Math.max(changedAt(state.data), innerAt(state.data)), day = new Date().toLocaleDateString("sv-SE"), file = new File([JSON.stringify(state.data)], `Artemis-Sicherung-${day}.json`, { type: "application/json" });
    if (matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (x) { if (x.name === "AbortError") return; throw x; } }
    else { const a = el("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    await setLocal({ sicherung: Date.now(), stand });
});
$("restore").onclick = () => $("file").click();
$("file").onchange = (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (f) run($("restore"), async () => {
        let raw = null; try { raw = JSON.parse(await f.text()); } catch (x) {}
        if (!raw || !raw.seele || !Array.isArray(raw.gespraech)) throw fail("Das ist keine Sicherung von Artemis.");
        const b = normalize(raw);
        if (!confirm(`Sicherung einspielen? Sie enthält ${b.erinnerungen.length} Erinnerungen und ${b.gespraech.length} Nachrichten. Dein Gedächtnis hier bleibt erhalten, die Seele kommt aus der Sicherung.`)) return;
        // Bewusst zurückgeholt: Was die Sicherung enthält, gilt nicht mehr als gelöscht
        for (const m of LISTS.flatMap((k) => b[k])) while (state.data.weg[m.id]) m.id = (m.id.slice(0, 30) + Math.random().toString(36).slice(2, 8));
        const cut = Date.parse(state.data.geleert); if (cut > 0) b.gespraech.forEach((m, i) => { if (Date.parse(m.at) <= cut) m.at = new Date(cut + 1 + i).toISOString(); });
        b.weg = {}; b.geleert = normalize(null).geleert; b.seele.at = new Date().toISOString();
        state.data = merge(state.data, b); soulDirty = false; await save(); redraw(); toast("Sicherung eingespielt");
    });
};
$("clear").onclick = (e) => { if (confirm("Den ganzen Gesprächsverlauf löschen? Das Gedächtnis bleibt.")) run(e.target, async () => { await chat.clear(); paint(); toast("Gespräch gelöscht"); }); };
for (const b of document.querySelectorAll("nav button")) b.onclick = () => show(b.dataset.view);
document.addEventListener("visibilitychange", () => { if (document.hidden) return; run(null, async () => { state.data = merge(state.data, await loadData()); redraw(); inner.awake(); if (!chat.busy) await autoSync(); await mind.tick(); }); });
addEventListener("online", autoSync);

(async function start() {
    try { state.data = await loadData(); local = await changeLocal({}); }
    catch (e) { console.error(e); toast("Artemis kann auf diesem Gerät nichts speichern. Ist der private Modus an?"); }
    $("app").hidden = false;
    show(local.apiKey ? "chat" : "settings");
    if (location.hash) await returned(); else await autoSync();
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
    // Erst nach dem Abgleich, damit nichts doppelt gedacht wird
    setInterval(() => { mind.tick(); inner.clock(); }, 60000);
    mind.tick();
})();
