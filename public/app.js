"use strict";
const $ = (id) => document.getElementById(id);
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
let limit = 60, state = null, waiting = false, timer = 0, soulDirty = false, sign = "";

async function api(path, body) {
    let res;
    try { res = await fetch("/api/" + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}); }
    catch (e) { throw Object.assign(new Error("Keine Verbindung zum Raspberry Pi."), { offline: true }); }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) gate(true);
    if (!res.ok) throw new Error(data.error || "Da ist etwas schiefgegangen.");
    return data;
}
function toast(text) { const t = $("toast"); t.textContent = text; t.classList.add("on"); clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove("on"), 4000); }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
// Führt eine Aktion aus, sperrt solange den Knopf und zeigt Fehler an
async function run(button, job) { if (button) button.disabled = true; try { await job(); } catch (e) { toast(e.message); } finally { if (button) button.disabled = false; } }

// Der Link aus dem Terminal bringt den Code gleich mit. Der Teil nach # verlässt das Handy nie.
const linkCode = (/^#code=(\d{8})$/.exec(location.hash) || [])[1] || "";
if (linkCode) history.replaceState(null, "", location.pathname);

function gate(ready) {
    $("app").hidden = true; $("gate").hidden = false;
    $("gateTitle").textContent = ready ? "Willkommen zurück" : "Hallo";
    $("gateText").textContent = ready ? "Melde dich mit deinem Passwort an." : linkCode ? "Denk dir ein Passwort mit mindestens 10 Zeichen aus. Damit meldest du dich auf allen Geräten an." : "Öffne am besten den Link, den der Raspberry Pi am Ende der Installation zeigt, oder gib den Code von dort ein. Denk dir dazu ein Passwort mit mindestens 10 Zeichen aus.";
    $("codeRow").hidden = ready || Boolean(linkCode); $("code").value = linkCode; $("pass").autocomplete = ready ? "current-password" : "new-password";
    $("gateForm").onsubmit = async (e) => {
        e.preventDefault(); $("gateError").textContent = "";
        const b = e.target.querySelector("button"); b.disabled = true;
        try { await api(ready ? "login" : "setup", { code: $("code").value, password: $("pass").value }); $("pass").value = ""; await enter(); }
        catch (x) { $("gateError").textContent = x.message; if (!ready && /Einrichtungscode/.test(x.message)) $("codeRow").hidden = false; }
        b.disabled = false;
    };
}
async function enter() { const s = await api("state?limit=" + limit); $("gate").hidden = true; $("app").hidden = false; sign = ""; show(s.hasKey ? "chat" : "settings"); paint(s); }

function paint(s) {
    state = s;
    document.title = s.name; $("name").textContent = s.name;
    const busy = waiting || s.busy;
    $("mood").textContent = busy ? "denkt nach …" : "Laune: " + s.mood.label;
    $("orb").classList.toggle("think", busy);
    $("send").querySelector("button").disabled = busy;
    clearTimeout(timer);
    if (s.busy && !waiting) timer = setTimeout(refresh, 2000);
    const now = JSON.stringify([s.messages, s.more, busy, s.hasKey]);
    if (now === sign) return;
    sign = now;
    const log = $("log"), low = log.scrollHeight - log.scrollTop - log.clientHeight < 80, parts = [];
    if (s.more) { const b = el("button", "", "Ältere Nachrichten"); b.onclick = () => { limit += 100; run(b, async () => { const h = log.scrollHeight; paint(await api("state?limit=" + limit)); log.scrollTop = log.scrollHeight - h; }); }; parts.push(b); }
    if (!s.messages.length) parts.push(el("p", "empty", s.hasKey ? `Sag ${s.name} etwas. Es lernt dich mit jedem Gespräch besser kennen.` : "Trag zuerst unter Mehr deinen Gemini-Schlüssel ein."));
    s.messages.forEach((m, i) => {
        parts.push(el("div", "msg " + m.who, m.text));
        if (m.learned) parts.push(el("p", "note", "Gemerkt: " + m.learned.join(" · ")));
        if (m.forgot) parts.push(el("p", "note", m.forgot === 1 ? "Eine Erinnerung vergessen" : m.forgot + " Erinnerungen vergessen"));
        if (i === s.messages.length - 1 && m.who === "du" && !busy) {
            const p = el("p", "note bad", m.error || "Noch keine Antwort."), b = el("button", "", "Noch einmal"); b.onclick = () => ask("retry", {}); p.append(b); parts.push(p);
        }
    });
    log.replaceChildren(...parts);
    if (low || waiting) log.scrollTop = log.scrollHeight;
}
async function refresh() { if ($("app").hidden || waiting) return; try { const s = await api("state?limit=" + limit); if (!waiting) paint(s); } catch (e) { clearTimeout(timer); if (state && state.busy) timer = setTimeout(refresh, 5000); } }

async function ask(path, body, text) {
    if (waiting) return false;
    waiting = true;
    const messages = text ? state.messages.concat({ who: "du", text }) : state.messages;
    paint(Object.assign({}, state, { messages }));
    let next = null, ok = true;
    try { next = await api(path, Object.assign({ zone, limit }, body)); }
    catch (e) {
        ok = false;
        // Die Nachricht kann trotzdem angekommen sein, zum Beispiel wenn das Handy zwischendurch gesperrt war
        try { next = await api("state?limit=" + limit); const mine = next.messages.filter((m) => m.who === "du").pop(); ok = !text || Boolean(mine && mine.text === text && !state.messages.some((m) => m.id === mine.id)); } catch (x) { next = Object.assign({}, state, { messages: state.messages.filter((m) => m.id) }); }
        if (!ok) toast(e.message);
    }
    waiting = false; paint(next);
    return ok;
}

function show(view) {
    $("toast").classList.remove("on");
    for (const v of document.querySelectorAll(".view")) v.hidden = v.id !== view;
    for (const b of document.querySelectorAll("nav button")) b.toggleAttribute("aria-current", b.dataset.view === view);
    if (view === "chat") { $("log").scrollTop = $("log").scrollHeight; refresh(); }
    if (view === "memory") run(null, async () => memories(await api("memories")));
    if (view === "soul" && !soulDirty) run(null, async () => fillSoul(await api("soul")));
    if (view === "settings") run(null, settings);
}
function memories(d) {
    $("memories").replaceChildren(...d.memories.map((m) => {
        const li = el("li"), b = el("button", "", "Löschen"); b.setAttribute("aria-label", "Löschen: " + m.text);
        b.onclick = () => run(b, async () => memories(await api("memories/forget", { id: m.id })));
        li.append(el("span", "", m.text), b); return li;
    }));
    if (!d.memories.length) $("memories").append(el("li", "hint", "Noch keine Erinnerungen."));
}
function fillSoul(s) {
    const v = Object.assign({}, s, s.worldConcept, { fixedCharacterTraits: s.fixedCharacterTraits.join(", "), characterTraits: s.characterTraits.join(", ") });
    for (const f of $("soulForm").elements) if (f.name) f.value = v[f.name] || "";
    soulDirty = false;
}
async function settings() {
    const s = await api("settings"), sel = $("model");
    $("keyState").textContent = s.hasKey ? "Ein Schlüssel ist gespeichert. Er wird hier nie angezeigt." : s.keyFromEnv ? "Der Schlüssel kommt aus den Einstellungen des Raspberry Pi." : "Es ist noch kein Schlüssel gespeichert. Du kannst denselben wie beim Spiegel nehmen.";
    $("version").textContent = "Artemis " + s.version;
    const fill = (list) => { sel.replaceChildren(...[...new Set([s.model, ...list])].map((m) => new Option(m, m))); sel.value = s.model; };
    fill([]);
    if (s.hasKey || s.keyFromEnv) fill((await api("models")).models);
}

$("send").onsubmit = async (e) => {
    e.preventDefault();
    const t = $("text"), text = t.value.trim();
    if (!text || waiting || (state && state.busy)) return;
    t.value = ""; grow();
    if (!(await ask("chat", { text }, text)) && !t.value) { t.value = text; grow(); }
};
function grow() { const t = $("text"); t.style.height = "auto"; t.style.height = Math.min(150, t.scrollHeight + 2) + "px"; }
$("text").oninput = grow;
// Am Computer sendet Enter, am Handy macht es eine neue Zeile
$("text").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); $("send").requestSubmit(); } };
$("addMemory").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { memories(await api("memories", { text: $("newMemory").value })); $("newMemory").value = ""; }); };
$("soulForm").oninput = () => { soulDirty = true; };
$("soulForm").onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    for (const k of ["fixedCharacterTraits", "characterTraits"]) d[k] = d[k].split(",");
    run(e.submitter, async () => { fillSoul(await api("soul", d)); toast("Gespeichert"); refresh(); });
};
$("keyForm").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { if (!$("apiKey").value.trim()) throw new Error("Füge erst den Schlüssel ein."); await api("settings", { apiKey: $("apiKey").value }); $("apiKey").value = ""; await settings(); toast("Der Schlüssel funktioniert"); }); };
$("model").onchange = () => run(null, async () => { await api("settings", { model: $("model").value }); toast("Modell gespeichert"); });
$("passForm").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { await api("password", { old: $("oldPass").value, password: $("newPass").value }); e.target.reset(); toast("Passwort geändert"); }); };
$("clear").onclick = (e) => { if (confirm("Den ganzen Gesprächsverlauf löschen? Das Gedächtnis bleibt.")) run(e.target, async () => { paint(await api("chat/clear", {})); toast("Gespräch gelöscht"); }); };
$("logout").onclick = (e) => run(e.target, async () => { await api("logout", {}); gate(true); });
for (const b of document.querySelectorAll("nav button")) b.onclick = () => show(b.dataset.view);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });

(async function start() {
    try { const h = await api("hello"); if (h.in) await enter(); else gate(h.ready); }
    catch (e) { toast(e.message); setTimeout(start, 5000); }
})();
