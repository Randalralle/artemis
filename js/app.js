import { Dates, plan, say as spell } from "./termin.js";
import { normalize, merge, changedAt, id, innerAt, LISTS, revive } from "./data.js";
import { gaze } from "./auge.js";
import { LOOKS, tones, unlook, wear } from "./looks.js";
import { PLAIN, TONES5 } from "./palette.js";
import { photo as sheetPhoto, Skizzen } from "./skizzen.js";
import { erzaehlen, Maler } from "./malen.js";
import { entsteht, foto as malFoto } from "./pinsel.js";
import { SPIELE } from "./erlebt.js";
import { ARTEN, finde, kurz } from "./schau.js";
import { Wege } from "./wege.js";
import { Witze } from "./witz.js";
import { saveData, loadData, changeLocal, loadFinds, changeFinds, loadRecalls, saveRecalls, loadSaves, changeSaves } from "./store.js";
import { Soul } from "./soul.js";
import { ALL, Chat, transcribe } from "./chat.js";
import { lesen, Regeln, satz, wannText } from "./regeln.js";
import { Mind } from "./mind.js";
import { Inner } from "./inner.js";
import { sky, skyNow, World } from "./world.js";
import { Voice } from "./voice.js";
import { Home, BACKS, CLOCKS, COLORS, PARTS, links } from "./home.js";
import { Transit } from "./tools.js";
import { Eye, photo, datei, passt } from "./eye.js";
import { Helpers } from "./helpers.js";
import { Agents, SHOPS } from "./agenten.js";
import { Shopping } from "./einkaufen.js";
import { Kitchen } from "./kochen.js";
import { Household } from "./haushalt.js";
import { LISTS as SHARED, Together, absorb, exchange, outbox, reach, readInvite, readPick, welcome } from "./gemeinsam.js";
import { Recalls } from "./rueckruf.js";
import { result } from "./github.js";
import { MONTH, asText, counted, ready as netReady, tavily, used, validTavily } from "./tavily.js";
import { settings as helpSettings, lines } from "./areas.js";
import { nachschlagen } from "./nachschlagen.js";
import { Abgleich, sage } from "./abgleich.js";
import { Will, will, RIGHTS } from "./will.js";
import { Music, stored } from "./music.js";
import { isSafe, lock, unlock, pack, unpack } from "./safe.js";
import { Player } from "./player.js";
import { PATTERNS } from "./patterns.js";
import { MOVE, showable, stageCfg } from "./stage.js";
import { Bezug } from "./bezug.js";
import { Lied } from "./lied.js";
import { StageForm } from "./stageform.js";
import { chosen, readFree } from "./choice.js";
import { Ohr } from "./ohr.js";
import { Pulse } from "./pulse.js";
import { STILE } from "./styles.js";
import { lookup } from "./wiki.js";
import { Finder } from "./find.js";
import { FONTS, OLD, WIDE, PRESETS, Pictures, SIZES, SYMBOLS, symbol } from "./look.js";
import { forget, problem, record, write } from "./bericht.js";
import { candidates, measure, noSearch } from "./ketten.js";
import { askJson, plan as order, probe, resting, usual, watch, search, say, VOICES } from "./gemini.js";
import { BRAINS, Brains, LIGHT, WORDS } from "./brains.js";
import * as drive from "./drive.js";

const VERSION = "0.48.0", $ = (id) => document.getElementById(id), HOME = location.origin + location.pathname.replace(/index\.html$/, "");
const state = { data: normalize(null) };
let local = {}, limit = 60, soulDirty = false, sign = "", syncing = null, again = false, syncTimer = 0, driveError = "";

// Erst auf dem Gerät sichern, dann kurz danach nach Drive. Was während des Speicherns dazukommt, bleibt erhalten.
async function save() { state.data = merge(state.data, await saveData(state.data)); clearTimeout(syncTimer); syncTimer = setTimeout(autoSync, 3000); }
const setLocal = async (part) => { local = await changeLocal(part); };
const brains = new Brains({ get: () => local, set: (x) => setLocal(x), changed: () => brainView() });
// Aufnahmen aufschreiben kann hier nur Gemini
const hear = (s, c, f) => askJson({ apiKey: local.apiKey, model: local.model, ketten: local.ketten }, s, c, f);
const soul = new Soul(state), chat = new Chat(state, soul, (s, c, f, x) => brains.ask(s, c, f, x), save);
const pictures = new Pictures(() => liked(), () => ({ weather: world.now, gut: soul.mood().score >= 70 }), () => home.draw());
const NAMES = { symbole: (n) => (pictures.lib && pictures.lib.MOTIFS[n] ? pictures.lib.MOTIFS[n].name.replace(/\u00ad/g, "") : /^eigen_/.test(n) ? (state.data.eigene.find((e) => e.id === n) || { name: "ein früheres eigenes Symbol" }).name : n), stile: (n) => (STILE[n] || { name: n }).name, muster: (n) => PATTERNS[n] || n, musik: (n) => n, spiele: (n) => SPIELE[n] || n }, names = (art, n) => NAMES[art](n);
const still = () => look().tempo === "aus" || matchMedia("(prefers-reduced-motion:reduce)").matches, tint = (m) => (m.farben.length === 4 ? m.farben : [palette().rosa, palette().flieder, palette().blau, palette().tuerkis]), stageNow = () => chosen(look().seele, state.data.wahl);
// Die fünf Farben der Zeichnungen als feste Werte. Ein Look bringt seine eigenen mit.
const palette = () => { const o = look(), p = o.palette || TONES5.slice(1).map((k) => PLAIN[k]); return { blau: paintOf(o.farbe), rosa: p[0], gelb: p[1], flieder: p[2], tuerkis: p[3] }; };
// Wann im Seelenbild etwas zuletzt zu sehen war, gemerkt auf diesem Gerät
const gone = (k) => (Date.now() - ((local.gezeigt || {})[k] || 0)) / 3600000, mark = (...l) => { local.gezeigt = Object.fromEntries([...Object.entries(local.gezeigt || {}).filter(([k]) => !l.includes(k)), ...l.filter(Boolean).map((k) => [k, Date.now()])].slice(-400)); setLocal({ gezeigt: local.gezeigt }).catch((e) => console.error(e)); };
const mind = new Mind(state, soul, (s, c, f) => brains.ask(s, c, f, { denkt: true, ...(mind.auto ? { einzeln: true, signal: back.signal } : {}) }), save, () => brains.any && navigator.onLine && !document.hidden && !chat.busy && !chat.alone && !voice.state);
// Womit es gerade von selbst beschäftigt ist. Das hält dich nicht auf.
let back = new AbortController(); const musing = () => (chat.alone ? chat.doing || "in Gedanken" : mind.busy === "denkt nach" ? "in Gedanken" : mind.busy);
const sketch = new Skizzen(mind, { tried: () => Number(local.skizzeAt) || 0, mark: () => { local.skizzeAt = Date.now(); setLocal({ skizzeAt: local.skizzeAt }).catch((e) => console.error(e)); }, sheet: (t, box) => { if (!pictures.lib) throw new Error("Sammlung fehlt"); return pictures.lib.sheetOf(t, box); }, photo: sheetPhoto });
const maler = new Maler(mind, { stand: () => local.malen || {}, merke: (t) => { local.malen = { ...local.malen, ...t }; setLocal({ malen: local.malen }).catch((e) => console.error(e)); }, foto: malFoto });
const wege = new Wege(mind, { stand: () => local.wege || {}, merke: (t) => { local.wege = { ...local.wege, ...t }; setLocal({ wege: local.wege }).catch((e) => console.error(e)); } }); mind.wege = wege;
const witze = new Witze(mind, { stand: () => local.witze || {}, merke: (t) => { local.witze = { ...local.witze, ...t }; setLocal({ witze: local.witze }).catch((e) => console.error(e)); }, frei: () => brains.any }); mind.witze = chat.witze = witze;
mind.paint = maler; mind.painted = (w) => { toast(`${soul.soul.name} hat ein Bild gemalt: ${w.text}`); inner.draw(); if (inner.stage.on && state.data.denken.malen.zeigen) inner.stage.show("werk", false, { werk: w.id }); };
mind.sketch = sketch; mind.drew = (e) => { toast(`${soul.soul.name} hat ein Symbol gezeichnet: ${e.name}`); if (inner.stage.on && look().bild !== "aus") { pictures.pin(e.id); inner.stage.show("zeichen"); } };
// Hält die Sammlung der Symbole auf dem Stand der Daten. Wahr, wenn sich etwas geändert hat.
pictures.mine = (lib) => { if (!lib.setOwn(state.data.eigene, state.data.bausteine, state.data.denken.erfinden.bewegung)) return false; sign = ""; ownMotifs(); return true; };
const catalog = () => pictures.lib && pictures.mine(pictures.lib);
mind.held = (t) => setLocal({ denkPause: t });
// Was gerade von Artemis zu sehen ist, für Rückfragen
const bezug = new Bezug(() => (home.on && !player.now && !$("homeSign").hidden && look().bild !== "aus" && (!home.blick.active || home.blick.phase === "bild") && !$("homeSign").classList.contains("zu") ? pictures.now : ""), () => Date.now(), () => Boolean(player.now)); chat.bezug = bezug;
const inner = new Inner(state, mind, { pictures, sketch, paint: maler, witze, einsicht: () => (local.wege || {}).einsicht, toast: (t) => toast(t), tones: () => { const p = palette(); return [p.blau, p.tuerkis, p.gelb, p.flieder, p.rosa]; }, gaze: () => { const g = gaze(soul.mood().score); return g === "ruhig" && lied.tone() === "treibend" ? "froh" : g; }, tone: () => lied.tone(), doing: () => (voice.state === "spricht" ? "spricht" : voice.state ? "hoert" : chat.busy || mind.busy ? "denkt" : ""), big: () => look().bild !== "aus", low: () => soul.mood().score < 40, cfg: stageNow, names, gone, mark, still, song: () => player.info, hear: (z) => ohr.read(z), colors: tint, weite: () => WIDE[look().schrift] || 1, save, run, el, $, ref: (x) => bezug.show("voll", x), talkAbout: (t, x) => { show("chat"); if (x) bezug.hold(x); $("text").value = t; grow(); $("text").focus(); } });
// Aussehen, Sprache, Wetter und Termine gehören zu diesem Gerät und gehen nicht nach Drive
const TEMPO = { aus: 1, ruhig: 2.2, normal: 1, lebhaft: 0.5 };
const SHOWN = { beide: "Startseite und Seelenbild", seelenbild: "Nur im Seelenbild", aus: "Aus" }, KINDS = ["himmel", "feste", "pflanzen", "tiere", "dinge", "geometrie", "buddhistisch", "nordisch", "slawisch", "mystik", "cyber", "film", "anime", "eigen"];
const soulCfg = (o) => { const c = stageCfg(o); return Object.assign(c, readFree(c)); };
// Lieblingsarten, die Artemis selbst gewählt hat, kommen öfter. Ausgeschaltete bleiben aus.
const liked = () => { const m = look().motive, l = look().seele.frei.includes("gern") ? stageNow().gern : []; return l.length ? { ...m, mix: Object.fromEntries(KINDS.map((k) => [k, m.mix[k] === 0 ? 0 : l.includes(k) ? 3 : 1])) } : m; };
const look = () => {
    const o = local.optik || {}, m = o.motive || {}, has = (list, v, or) => (Object.hasOwn(list, v) ? v : or), size = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 100));
    return { grund: has(BACKS, o.grund, "flecken"), uhr: has(CLOCKS, o.uhr, "schlicht"), farbe: /^#[0-9a-f]{6}$/i.test(o.farbe) ? o.farbe : has(COLORS, o.farbe, "rosa"), schrift: has(FONTS, o.schrift, "poiret-one"), ueberall: o.ueberall === true, zeichen: has(SYMBOLS, o.zeichen, "punkt"), zeichenStil: has(STILE, o.zeichenStil, "klassisch"), groesse: size(o.groesse, 70, 130), text: size(o.text, 85, 130), symbol: size(o.symbol, 60, 160), bild: has(SHOWN, o.bild, "beide"), seele: soulCfg(o.seele), motive: { passend: m.passend !== false, mix: Object.fromEntries(Object.entries(m.mix || {}).filter(([k, v]) => KINDS.includes(k) && [0, 1, 3].includes(v))), ohne: Array.isArray(m.ohne) ? m.ohne.filter((x) => typeof x === "string").slice(0, 900) : [] }, palette: Array.isArray(o.palette) && o.palette.length === 4 && o.palette.every((x) => /^#[0-9a-f]{6}$/i.test(x)) ? o.palette : null, fertig: o.fertig && LOOKS[o.fertig.look] && o.fertig.werte ? o.fertig : null, tempo: has(TEMPO, o.tempo, "normal"), zeigen: Object.fromEntries(Object.keys(PARTS).map((k) => [k, !o.zeigen || o.zeigen[k] !== false])) };
};
const paintOf = (c) => COLORS[c] || c;
function applyLook() {
    const o = look(), s = document.documentElement.style, c = paintOf(o.farbe), [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    s.setProperty("--accent", c); s.setProperty("--on", r * 0.3 + g * 0.59 + b * 0.11 > 120 ? "#140a10" : "#ffffff"); s.setProperty("--schrift", `"Z ${FONTS[o.schrift]}"`); s.setProperty("--gross", o.groesse / 100); s.setProperty("--tempo", TEMPO[o.tempo]); s.setProperty("--weite", WIDE[o.schrift] || 1); s.setProperty("--txt", o.text / 100); s.setProperty("--sym", o.symbol / 100); for (const k in MOVE) document.body.classList.toggle("bw-" + k, k === stageNow().bewegung);
    for (const [k, v] of Object.entries(palette())) s.setProperty("--p-" + k, v); document.body.classList.toggle("ruht", o.tempo === "aus"); document.body.classList.toggle("ganz", o.ueberall); symbol($("orb"), o.zeichen, soul.soul.name, o.schrift, "", o.zeichenStil);
}
// Früher war die Gerätestimme Standard und als leer gespeichert. Leer heißt jetzt: natürliche Stimme.
const NATURAL = "gemini:Sulafat";
let spokenTurn = false;
const speech = () => ({ lesen: "sprache", stimme: NATURAL, tempo: 1, weiter: false, ...local.sprache, ...(local.sprache && !local.sprache.stimme ? { stimme: NATURAL } : {}) });
const world = new World(() => local, setLocal), voice = new Voice(() => { home.draw(); $("eyeTalk").textContent = voice.state === "hört zu" ? "Fertig" : voice.state ? "Stopp" : "Sprechen"; $("mic").classList.toggle("an", voice.state === "hört zu"); $("mic").setAttribute("aria-label", voice.state ? "Beenden" : "Sprechen"); if (voice.state) $("mood").textContent = voice.state + " …"; else paint(); });
const player = new Player({ $, el, toast, cfg: () => stored(local.musik), keep: async (part) => { local.musik = { ...stored(local.musik), ...part }; await setLocal({ musik: local.musik }); }, changed: () => { lied.tick(); place(); beats.once(); if (current() === "music") tunes.draw(); },
    started: () => { for (const v of ["home", "music"]) $(v).scrollTo({ top: 0, behavior: "smooth" }); },
    help: (x) => { toast("Dieses Lied lässt sich hier nicht abspielen. Such es mit Interpret und Titel noch einmal oder füge einen YouTube-Link ein."); } });
// Die Form rund um den Musikring schlägt auch auf der Musikseite und der Startseite
const beats = new Pulse($("musicBars"), null, () => { const m = stageNow().musik, t = player.info; return { cfg: m, colors: tint(m), song: t ? t.titel : "", on: Boolean(t && t.playing), hear: (z) => ohr.read(z) }; }, still);
// Das Gehör für Ring und Auge
const ohr = new Ohr({ player, cfg: () => (still() ? "aus" : stageNow().musik.gehoer) });
// Eure Musik: hält fest, was läuft, und erkennt euer Lied wieder
const lied = new Lied({ d: () => state.data, song: () => player.song, save: () => save().then(() => inner.draw()).catch((e) => console.error(e)), motifs: () => mind.motifs(), changed: () => ours() }); chat.lied = lied; mind.tone = () => lied.thinking(); mind.heard = () => lied.stuff();
{ const read = ohr.read.bind(ohr); ohr.read = (z) => lied.hear(read(z)); }
// „Unser Lied“ mit Symbol und Namen über dem Musikkreis
function ours() {
    const x = lied.ours; for (const k of ["musicOurs", "stageOurs"]) { const b = $(k); b.hidden = !x; if (!x) { b.replaceChildren(); continue; } const i = el("i", "pic"), t = el("span", "", "Unser Lied"); i.setAttribute("aria-hidden", "true"); if (x.bild && pictures.lib) i.innerHTML = pictures.lib.motif(x.bild); else i.hidden = true; if (x.text) t.append(el("small", "", x.text)); b.replaceChildren(i, t); }
    if (x && x.bild && !pictures.lib) pictures.load().then(() => { if (lied.ours === x) ours(); }).catch((e) => console.error(e));
}
const eye = new Eye($("eye"), $("eyeVideo"));
let pics = [];
// Alle Bilder für die nächste Nachricht: angehängte Fotos und, wenn die Kamera offen ist, ihr Bild von jetzt
const views = () => { const l = [...pics, ...(eye.on ? [eye.frame()] : [])]; pics = []; picView(); return l; };
const transit = new Transit((quiet) => world.here(quiet), () => local.halt || null);
// ---- Fähigkeiten, die Artemis im Gespräch und die Startseite nutzen
// Google sucht, wenn der eigene Zugang es erlaubt, sonst Tavily, wenn es eingerichtet ist. kurz: dieselbe Frage in Stichwörtern
const netFind = async (q, opt) => { const l = await tavily(local.netz, q, opt, (x) => record("ki", x)); await setLocal({ netz: counted(local.netz) }); return l; };
const googles = () => Boolean(local.apiKey) && !noSearch(local.ketten);
async function webSearch(frage, kurz = frage, opt = {}) {
    let e; if (googles() || !netReady(local.netz)) { try { return await search(local, frage); } catch (x) { if (!netReady(local.netz)) throw x; e = x; } }
    const l = await netFind(kurz, opt); if (!l.length) throw e || fail("Dazu habe ich im Internet nichts gefunden."); return asText(l);
}
const PRESS = ["tagesschau.de", "zdfheute.de", "deutschlandfunk.de", "zeit.de", "spiegel.de", "n-tv.de", "mdr.de", "heise.de", "sportschau.de"];
async function news(about) {
    if (!googles() && netReady(local.netz)) { const l = await netFind(`Nachrichten ${about || "Deutschland heute"}`, { news: true, zeit: about ? "week" : "day", nur: PRESS }); if (!l.length) throw fail("Dazu habe ich gerade keine Nachrichten gefunden."); return { ...asText(l), zeilen: l.slice(0, 8).map((x) => x.t.replace(/\s+[|–-]\s+[^|–-]{2,30}$/, "")) }; }
    const r = await search(local, `Was sind heute die wichtigsten Nachrichten${about ? ` zu: ${about}` : " aus Deutschland und der Welt"}? Nenne 7 Meldungen seriöser Medien von heute oder gestern. Schreib jede in eine eigene Zeile, die mit „- “ beginnt, in einem Satz mit höchstens 18 Wörtern. Keine Einleitung.`);
    const zeilen = r.text.split("\n").map((x) => x.trim()).filter((x) => /^[-•*]|^\d+\./.test(x)).map((x) => x.replace(/^([-•*]+|\d+\.)\s*/, "").replace(/\*\*/g, "").replace(/\s*\[[\d, ]+\]/g, "").slice(0, 300)).slice(0, 8);
    return { ...r, zeilen: zeilen.length ? zeilen : [r.text.slice(0, 600)] };
}
// Lässt Google keine Suche zu oder fehlt der Gemini-Schlüssel, hilft die Wikipedia
async function lookUp(text) {
    let e; if (local.apiKey || netReady(local.netz)) { try { return await webSearch(text); } catch (x) { e = x; } }
    const w = await lookup(text).catch(() => null); if (!w) throw e || fail("Dazu habe ich in der Wikipedia nichts gefunden. Für die Suche im Internet braucht es einen Schlüssel von Gemini.");
    return { ...w, text: `Google war nicht möglich, das hier stammt aus der Wikipedia und kann älter sein. Nutze nur, was wirklich zur Frage passt, und erfinde nichts, vor allem keine Preise, Öffnungszeiten oder Ergebnisse.\n${w.text}` };
}
const tunes = new Music({ $, el, run, toast, player, cfg: player.cfg, keep: player.keep, search: (q) => search(local, q) });
// ---- Termine eintragen
const dates = new Dates(() => local, (x) => setLocal(x));
async function book(text, when, place) {
    if (!local.drive || !local.drive.client) throw fail("Der Google-Kalender ist noch nicht verbunden. Das geht unter Mehr, Google Kalender.");
    const { e, stand } = await dates.add(plan(text, when, place)), t = spell(e); if (stand === "neu") await fresh();
    if (stand === "wartet") return { text: `NOCH NICHT eingetragen: ${t}. ${dates.may ? "Die Anmeldung bei Google ist abgelaufen." : "Artemis braucht erst einmalig die Erlaubnis von Google."} Im Gespräch steht dafür jetzt ein Knopf. Bitte deinen Menschen, dort zu tippen, dann wird der Termin eingetragen.` };
    return stand === "schon" ? { text: `Steht bereits im Kalender: ${t}.` } : { text: `Eingetragen: ${t}.`, tat: `Im Kalender: ${t}` };
}
const fresh = async () => { await world.calendar(true).catch(() => {}); home.draw(); };
function bookings() {
    const out = [], row = (cls, text, ...b) => { const p = el("p", cls + " book", text); p.append(el("br")); for (const [name, job] of b) { const x = el("button", "", name); x.type = "button"; x.onclick = () => run(x, async () => { try { await job(); } finally { paint(); } }); p.append(x); } out.push(p); }, d = local.drive;
    for (const e of dates.open) row("note bad", `Noch nicht im Kalender: ${spell(e)}`, [dates.ready ? "Eintragen" : dates.may ? "Anmelden und eintragen" : "Erlauben und eintragen", async () => {
        if (!d || !d.client) return show("settings"); if (!dates.ready) return login(d.client, dates.may, { kal: true, schreib: true });
        await dates.send(e); await fresh(); toast("Im Kalender eingetragen");
    }], ["Verwerfen", () => dates.drop(e.id)]);
    if (drive.linked(d)) for (const e of dates.fresh.slice(-3)) row("note", `Neu im Kalender: ${spell(e)}`, ["Rückgängig", async () => { await dates.undo(e.id); await fresh(); toast("Wieder aus dem Kalender genommen"); }]);
    return out;
}
chat.tools = {
    first: () => { back.abort(); back = new AbortController(); mind.rest(60000); },
    changed: () => { paint(); home.draw(); },
    others: (k) => (brains.together ? brains.have.filter((x) => x !== k) : []), askOne: (k, s, c, f) => brains.one(k, s, c, f), names: BRAINS,
    label: (k, rat) => (rat ? `${rat.map((x) => x.ki).join(", ").replace(/, ([^,]+)$/, " und $1")} zusammen` : brains.have.length > 1 ? BRAINS[k] : ""),
    loud: () => Boolean(local.apiKey) && speech().stimme.startsWith("gemini:") && (speech().lesen === "immer" || (speech().lesen === "sprache" && spokenTurn)),
    design: [...Object.keys(COLORS), ...Object.keys(BACKS), ...Object.keys(CLOCKS), ...Object.keys(FONTS), ...Object.keys(SYMBOLS).map((k) => `zeichen ${k}`), ...Object.keys(STILE).map((k) => `zeichenstil ${k}`), ...Object.keys(PRESETS).map((k) => `vorlage ${k}`), ...Object.keys(LOOKS).map((k) => `look ${k}`)].join(", "),
    after: (m) => { if (m.schau && current() !== "chat") show("chat"); $("eyeSay").textContent = eye.on ? m.text : ""; if (current() === "home") home.said(m.text); },
    look: async (kind, text, goal, when) => {
        if (kind === "termin") return book(text, when, goal);
        if (kind === "suche") return lookUp(text);
        if (kind === "nachsehen") return { text: nachschlagen(state.data, helpCfg(), text, when) };
        if (kind === "sehen") { const was = eye.on; await eye.open(/vorn|selfie|mensch/i.test(text) ? "user" : eye.on ? eye.side : "environment"); const pic = eye.frame(); if (!was) setTimeout(() => eye.close(), 4000); return { text: "Das Bild der Kamera von jetzt.", pic }; }
        // Was es nachsieht, blendet es auf der Startseite auch gleich ein
        const value = kind === "nachrichten" ? await news(text) : kind === "abfahrten" ? await transit.departures(text) : await transit.plan(text, goal, when); if (kind !== "nachrichten") home.want = kind === "abfahrten" ? text : home.want;
        if (current() === "home") home.open(kind, value); else home.data[kind] = { at: Date.now(), value };
        return kind === "nachrichten" ? value : { text: kind === "abfahrten" ? Transit.text(value) : Transit.way(value) };
    },
    act: async (kind, text, goal, when) => {
        if (kind === "musik" || kind === "radio") return tunes.play(kind, text);
        if (kind === "zeigen") {
            const p = ["wetter", "termine", "laune", "nachrichten", "abfahrten"].find((x) => text.toLowerCase().includes(x)); show("home"); if (!p) { const lib = await pictures.load(), id = lib.named(text); if (id || /symbol|motiv/i.test(text)) { home.shut(); pictures.pin(id || pictures.next()); home.wish = pictures.id; home.draw(); return `Großes Symbol „${pictures.name()}“ eingeblendet`; } home.shut(); home.wish = ""; return "Startseite aufgeräumt"; }
            if ((p === "wetter" && !world.now) || (p === "termine" && !world.events.length)) throw fail(p === "wetter" ? "Das Wetter ist noch nicht da." : "Es stehen keine Termine an.");
            home.open(p); return `${PARTS[p]} eingeblendet`;
        }
        if (kind === "zeichnen") { await pictures.load(); const [e, t] = await sketch.order(text); if (e) { catalog(); chat.drawn = e.id; if (current() === "home") { home.shut(); pictures.pin(e.id); home.wish = e.id; home.draw(); } } return t; }
        if (kind === "malen") { const w = await maler.auftrag(text); chat.gemalt = w.id; setTimeout(() => bezug.hold({ art: "werk", id: w.id, text: erzaehlen(w) }), 0); return `Bild „${w.text}“${w.satz ? `: ${w.satz}` : ""}`; }
        if (kind === "galerie") return chat.galerie(text);
        if (kind === "denken") { const t = lied.seed(text) || bezug.seed(text, NAMES.symbole); if (t.length < 3) throw fail("Sag mir, worüber ich nachdenken soll."); ponder(t); return "Denkt gleich in Ruhe darüber nach"; }
        if (kind === "spiel") { const { gemeint } = await import("./spiele/start.js"), k = gemeint(text); show("games"); await spielt(k); if (!spiele) throw fail("Die Spiele konnten gerade nicht geladen werden."); return k ? "Spiel geöffnet" : "Spiele geöffnet"; }
        if (kind === "beibringen") {
            const weg = /^\s*(?:vergiss|lösche?)\s*:?\s*(.+)$/i.exec(text); if (weg) { const r = regeln.find(weg[1]); if (!r) throw fail("Das finde ich unter dem Beigebrachten nicht."); regeln.drop(r); await save(); taught(); return `Vergessen: ${satz(r)}`; }
            const last = chat.log.findLast((m) => m.who === "du"), r = regeln.add(when || goal || "", text, last ? last.text : ""); await save(); taught(); const not = regeln.braucht(r); return `Gemerkt: ${r.auto ? wannText(r.auto) : `wenn ${r.wenn}`}: ${r.text}${not ? `. ${not}` : ""}`;
        }
        if (kind === "sichern") { const n = await keepSafe("Auf deinen Wunsch"); return `Auf diesem Gerät gesichert, ${n === 1 ? "eine Sicherung" : n + " Sicherungen"} insgesamt`; }
        if (kind === "liste") { const t = sage(state.data, text); helpers.draw(); return t; }
        if (kind === "helfer") { const k = ["alltag", "freizeit", "job", "gesund", "seele", "agenten"].find((x) => text.toLowerCase().includes(x)); show("helpers"); helpers.go(k); return "Helfer geöffnet"; }
        if (kind === "jobsuche") return helpers.agents.begin(text);
        if (kind === "playlist") return tunes.again(/vorn|anfang/i.test(text));
        if (kind === "musik_aus") { player.stop(); return "Musik beendet"; }
        const worn = /\blooks?[\s:„"]+(.+)/i.exec(text), wear1 = worn && Object.keys(LOOKS).find((k) => worn[1].toLowerCase().startsWith(k) || worn[1].toLowerCase().startsWith(LOOKS[k].name.toLowerCase())); if (wear1) { await putOn(wear1); return `Look „${LOOKS[wear1].name}“ angezogen`; } if (worn && /eigene|aus|zurück/i.test(worn[1])) { await putOn(""); return "Wieder deine eigene Einstellung"; }
        // „Zeichenstil Feine Linien“ herausnehmen, sonst gälte „Linien“ auch als Hintergrund
        const said = /zeichenstil[\s:„"]+/i.exec(text), after = said ? text.slice(said.index + said[0].length).toLowerCase() : "", drawn = said && Object.keys(STILE).find((k) => after.startsWith(k) || after.startsWith(STILE[k].name.toLowerCase()));
        if (drawn) text = `${text.slice(0, said.index)} ${after.slice(after.startsWith(drawn) ? drawn.length : STILE[drawn].name.length)}`;
        const w = text.toLowerCase().split(/[^a-zäöüß-]+/), o = {}; for (const [k, list] of [["farbe", COLORS], ["grund", BACKS], ["uhr", CLOCKS], ["schrift", FONTS]]) { const hit = Object.keys(list).find((x) => w.includes(x)); if (hit) o[k] = hit; }
        const sign = (/zeichen[\s:„"]+([a-z]+)/i.exec(text) || [])[1] || Object.keys(SYMBOLS).find((x) => !["uhr", "musik", "ohne", "regler", "gespraech", "spiegel"].includes(x) && w.includes(x)), style = Object.keys(PRESETS).find((x) => w.includes(x));
        if (sign && Object.hasOwn(SYMBOLS, sign.toLowerCase())) o.zeichen = sign.toLowerCase();
        if (drawn) o.zeichenStil = drawn;
        if (style) { await saveLook({ ...styled(style), ...o }); return `Aussehen „${PRESETS[style].name}“ übernommen`; }
        if (!Object.keys(o).length) throw fail("Dieses Aussehen kenne ich nicht."); await saveLook(o); return "Aussehen geändert";
    }
};
const home = new Home({ bezug, pictures, still, hear: (z) => ohr.read(z), playing: () => document.body.classList.contains("spielt"), eye: () => ({ c: stageNow().auge, colors: inner.tones(), base: inner.gaze(), doing: inner.doing(), rest: inner.stage.on }), $, el, run, toast, cfg: look, state, soul, mind, world, voice, busy: () => chat.busy, musing, doing: () => chat.doing, show, fetch: (p) => { if (p === "verbindung") { const f = home.wayForm().elements; return transit.plan(f.von.value.trim(), f.nach.value.trim()); } return p === "abfahrten" ? transit.departures(home.want || "") : news(""); }, about: (x) => { show("chat"); $("text").value = `Erzähl mir mehr darüber: ${x}`; grow(); $("text").focus(); } });
// Erst wenn das Gespräch still ist, denkt es über das nach, worum du es gebeten hast
function ponder(t, tries = 0) { setTimeout(() => { if (chat.busy || voice.state || mind.busy) { if (tries < 90) ponder(t, tries + 1); return; } mind.think({ seed: t }).then((g) => { if (g) { home.spot = 0; home.said(""); home.draw(); if (current() !== "home") toast(`${soul.soul.name} hat darüber nachgedacht. Du findest es unter Innenleben.`); } }).catch((e) => { if (!e.friendly) console.error(e); toast(mind.error || "Das Nachdenken hat nicht geklappt."); }); }, 4000); }
const idle = () => brains.any && navigator.onLine && !document.hidden && !chat.busy && !chat.alone && !voice.state && !$("text").value && !pics.length && !(current() === "games" && spiele && spiele.ui.spielt);
const urge = new Will({ chat, get: () => local, set: setLocal, free: idle, playing: () => Boolean(player.now), done: (m) => { paint(true); inner.draw(); if (current() === "home") home.said(m.text); else if (current() !== "chat") toast(`${soul.soul.name}: ${m.text.slice(0, 160)}`); if (speech().lesen === "immer" && voice.open) speakUp(m.text); } });
mind.free = () => urge.ready(); mind.follow = (t, wish) => urge.follow(t, wish);
const helpCfg = () => helpSettings(local.helfer, brains.have);
const helpers = new Helpers({
    state, box: $("helpers"), el, run, toast, save, brains, names: BRAINS, cfg: helpCfg, name: () => soul.soul.name, photo: datei, share: give, search: webSearch,
    keep: async (k, part) => { const o = local.helfer || {}; await setLocal({ helfer: { ...o, [k]: { ...o[k], ...part } } }); },
    camera: () => eye.shoot(), place: () => world.place || "", weather: () => world.weatherLine() || "", events: () => world.events.filter((x) => world.day(x) === "Heute").map((x) => `- ${world.time(x)}: ${x.titel}`).join("\n"),
    speak: (t, natural) => { voice.unlock(); player.unlock(); return speakUp(t, "", !natural); }, hush: () => { if (voice.state === "spricht" && voice.stop) voice.stop(); },
    way: (to) => { show("home"); home.open("verbindung"); const f = home.wayForm(); f.elements.nach.value = to; f.requestSubmit(); },
    // Der Bildschirm bleibt bei Übungen an, wenn das Gerät es erlaubt
    wake: async (on) => { helpers.on = on; if (!on) { if (helpers.lock) helpers.lock.release().catch(() => {}); helpers.lock = null; return; } try { const l = await navigator.wakeLock.request("screen"); if (helpers.on) helpers.lock = l; else l.release(); } catch (e) { /* dann geht der Bildschirm irgendwann aus */ } }
});
helpers.agents = new Agents(helpers, {
    // Der Schlüssel für das Ergebnis bleibt auf dem Gerät und in der Umzugsdatei
    fern: () => local.fern, keepFern: (x) => setLocal({ fern: { ...local.fern, ...x } }), repo: /\.github\.io$/.test(location.hostname) ? `${location.hostname.split(".")[0]}/${location.pathname.split("/")[1]}` : "Randalralle/artemis",
    net: () => local.netz, count: (n) => setLocal({ netz: { ...counted(local.netz), n: used(local.netz) + n } }), finds: loadFinds, keepFinds: changeFinds, find: netFind, ago: (t) => ago(t), rest: () => mind.rest(90000), failed: (e) => problem(e, "Agent"), setup: () => { show("settings"); const s = $("netForm").closest("details"); s.open = true; s.scrollIntoView(); $("netKey").focus(); },
    free: async () => { await setLocal({ netz: { ...local.netz, frei: true } }); netView(); helpers.draw(true); toast("Eingeschaltet. Leg jetzt einen Agenten an."); }
});
helpers.recalls = new Recalls(helpers, {
    get: () => result(helpers.agents.repo, "rueckrufe.json"), load: loadRecalls, keep: saveRecalls, ago: (t) => ago(t),
    cfg: () => ({ land: "", weg: [], gesagt: [], ...local.rueckruf }), set: (x) => setLocal({ rueckruf: { ...local.rueckruf, ...x } })
});
helpers.kitchen = new Kitchen(helpers); helpers.house = new Household(helpers); helpers.nachschau = new Abgleich(helpers);
const together = (helpers.together = new Together(helpers, { get: () => local, set: setLocal, home: HOME, ago: (t) => ago(t), login: (client, silent) => login(client, silent), leave: (u) => location.assign(u), state: () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join(""), sync: (force) => houseSync(force), data: () => state.data, save }));
helpers.shop = new Shopping(helpers, {
    // Google bekommt alle Artikel in einer Frage, Tavily je Artikel eine kurze
    offers: async (items, wo, laeden) => {
        const each = async () => { const got = await Promise.allSettled(items.slice(0, 5).map((x) => netFind(`${x} Angebot diese Woche Preis ${laeden || "Supermarkt Prospekt"} ${wo}`, { zeit: "week", viele: 5, nur: SHOPS }))), l = got.flatMap((x) => (x.status === "fulfilled" ? x.value : [])); if (!l.length) throw got.find((x) => x.reason)?.reason || fail("Dazu habe ich im Internet nichts gefunden."); const a = asText(l); return { ...a, text: l.map((x) => `${x.t}, ${new URL(x.u).hostname}: ${x.text}`).join("\n\n").slice(0, 14000) }; };
        if (!googles() && netReady(local.netz)) return each();
        try { return await search(local, `Welche Angebote deutscher Supermärkte und Discounter gelten diese Woche (heute ist ${new Date().toLocaleDateString("de-DE")})${wo ? ` in ${wo}` : ""} für: ${items.join(", ")}?${laeden ? ` Sieh zuerst nach bei: ${laeden}.` : ""} Nenne je Angebot Produkt, Packungsgröße, Markt, genauen Preis in Euro und bis wann es gilt. Nur was du wirklich gefunden hast, ohne Preis lässt du es weg.`); } catch (e) { if (!netReady(local.netz)) throw e; return each(); }
    }
});
soul.world = () => [...world.lines(), ...lied.lines(), ...lines(state.data, helpCfg()), ...helpers.shop.lines(), ...helpers.kitchen.lines(), ...helpers.nachschau.lines(), ...(helpCfg().alltag.wissen ? helpers.recalls.lines() : [])]; mind.weather = () => world.weatherLine(); soul.names = mind.names = names;
mind.sky = () => (world.now ? { text: sky(world.now.code).text, grad: world.now.grad } : null); mind.open = () => look().seele; mind.lookup = (q, key) => lookup(q, key);
mind.motifs = async () => { const lib = await pictures.load(), not = look().motive.ohne; return Object.keys(lib.MOTIFS).filter((k) => !not.includes(k)).map((k) => [k, NAMES.symbole(k)]); };
mind.picture = () => (inner.stage.on ? inner.stage.drawn || "" : ""); mind.near = () => { const s = inner.stage, t = player.info; return { ...(s.on && s.drawn && s.form.stile ? { stile: s.form.stile } : {}), ...(s.on && s.art && s.art !== "leer" ? { muster: s.art } : {}), ...(t && t.playing ? { musik: t.wer && t.wer !== "Radio" ? t.wer : t.titel } : {}) }; };
mind.facts = () => { const n = home.data.nachrichten, l = player.cfg().zuletzt.slice(0, 8).map((x) => [x.wer, x.titel].filter(Boolean).join(", ")).filter(Boolean); return [...(n && n.value && Date.now() - n.at < 86400000 ? n.value.zeilen.map((x) => `Schlagzeile heute: ${x}`) : []), ...(l.length ? [`Zuletzt lief hier: ${l.join("; ")}`] : [])]; };
let picked = ""; mind.changed = () => { paint(); inner.draw(); home.draw(); const w = JSON.stringify(state.data.wahl); if (w !== picked) { picked = w; applyLook(); if (current() === "settings") stageForm.view(); } };
const refresh = () => (document.hidden || !navigator.onLine ? undefined : world.refresh().then(() => { home.draw(); if (current() === "settings") worldView(); }));

function toast(text) { const t = $("toast"); t.textContent = text; t.classList.add("on"); clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove("on"), 5000); }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function fail(text) { return Object.assign(new Error(text), { friendly: true }); }
// Führt eine Aktion aus, sperrt solange den Knopf und zeigt Fehler an
async function run(button, job) { if (button) button.disabled = true; try { await job(); } catch (e) { if (e.friendly) problem(e); else console.error(e); toast(e.friendly ? e.message : "Da ist etwas schiefgegangen."); } finally { if (button) button.disabled = false; } }

// ---- Gespräch
function paint(end) {
    catalog();
    const log = $("log"), low = end || log.scrollHeight - log.scrollTop - log.clientHeight < 80, down = () => { if (low) log.scrollTop = log.scrollHeight; };
    const name = soul.soul.name, all = chat.log, busy = chat.busy, shown = all.slice(-limit);
    document.title = name; $("name").textContent = name;
    $("mood").textContent = voice.state ? voice.state + " …" : busy ? (chat.doing || "denkt nach") + " …" : musing() ? musing() + " …" : `Laune: ${soul.mood().label}, ${soul.mood().score} von 100`;
    $("orb").classList.toggle("think", busy);
    $("send").querySelector("[type=submit]").disabled = busy;
    remind();
    const now = JSON.stringify([shown, chat.pics.size, all.length, busy, chat.error, brains.any, name, dates.open, dates.fresh.map((e) => e.id), dates.ready, drive.linked(local.drive), state.data.witze.map((w) => w.gut), shown.some((m) => m.schau) && Boolean(pictures.lib)]);
    if (now === sign) return down();
    sign = now;
    const parts = [];
    if (all.length > limit) { const b = el("button", "", "Ältere Nachrichten"); b.onclick = () => { const h = log.scrollHeight; limit += 100; paint(); log.scrollTop = log.scrollHeight - h; }; parts.push(b); }
    if (!all.length) parts.push(el("p", "empty", brains.any ? `Sag ${name} etwas. Es lernt dich mit jedem Gespräch besser kennen.` : "Trag zuerst unter „Mehr“ einen Schlüssel ein, am besten den kostenlosen von Gemini."));
    shown.forEach((m, i) => {
        // Fotos zeigt das Gespräch, bis die App neu startet, danach bleibt die Beschreibung
        const photos = chat.pics.get(m.id); if (photos) { const d = el("div", "photos"); d.append(...photos.map((x) => x.canvas)); parts.push(d); }
        if (m.selbst) parts.push(el("p", "note", "Von sich aus"));
        parts.push(el("div", "msg " + m.who, m.text));
        if (m.zeichen) { const p = el("i", "zeichenbild"), lib = pictures.lib; p.setAttribute("role", "img"); if (lib && lib.MOTIFS[m.zeichen]) { p.setAttribute("aria-label", NAMES.symbole(m.zeichen)); p.innerHTML = i === shown.length - 1 ? lib.moving(m.zeichen, "zeichnen") : lib.motif(m.zeichen); parts.push(p); } else if (!lib) pictures.load().then(() => { sign = ""; paint(); }).catch((e) => console.error(e)); }
        if (m.werk) { const w = state.data.werke.find((x) => x.id === m.werk); if (w) { const p = inner.art.pic(w, "bildnis imchat"); parts.push(p); if (i === shown.length - 1 && !still() && gesehen !== m.id) { gesehen = m.id; setTimeout(() => entsteht(p, w), 0); } } }
        if (m.schau) parts.push(...schaubild(m, busy));
        if (m.witz && i === shown.length - 1) { const w = state.data.witze.find((x) => x.id === m.witz); if (w && w.gut === undefined) { const d = el("div", "acts"); for (const [t, g] of [["Lustig", true], ["Nicht lustig", false]]) { const b = el("button", "", t); b.type = "button"; b.onclick = () => run(b, async () => { witze.note(w.id, g); await save(); paint(); }); d.append(b); } parts.push(d); } }
        if (m.bild) parts.push(el("p", "note" + (m.who === "du" ? " mine" : ""), `${m.pdf && !m.foto ? "Gelesen" : "Gesehen"}: ${m.bild}`));
        if (m.rat) { const d = el("details", "rat"); d.append(el("summary", "", m.ki), ...m.rat.map((x) => { const q = el("p"); q.append(el("b", "", x.ki), el("span", "", x.text)); return q; })); parts.push(d); }
        else if (m.ki) parts.push(el("p", "note ki", m.ki));
        if (m.quellen) parts.push(links(el, m.quellen));
        if (m.tat) parts.push(el("p", "note", m.tat));
        if (m.learned) parts.push(el("p", "note", "Gemerkt: " + m.learned.join(" · ")));
        if (m.forgot) parts.push(el("p", "note", m.forgot === 1 ? "Eine Erinnerung vergessen" : m.forgot + " Erinnerungen vergessen"));
        if (i === shown.length - 1 && m.who === "du" && !busy) {
            const p = el("p", "note bad", chat.error && chat.error.id === m.id ? chat.error.text : "Noch keine Antwort."), b = el("button", "", "Noch einmal"); b.onclick = () => talk(chat.answer()); p.append(b); parts.push(p);
        }
    });
    if (!busy) parts.push(...bookings());
    log.replaceChildren(...parts);
    down();
}
// Seine eigenen Stücke im Gespräch: eine Übersicht mit Nummern oder eines groß
function schaubild(m, busy) {
    const s = m.schau, art = ARTEN[s.art][2], d = state.data, lib = pictures.lib; if (s.art === "symbole" && !lib) pictures.load().then(() => paint()).catch((e) => console.error(e));
    const bild = (x, cls) => { if (art === "bild") return inner.art.pic(d.werke.find((w) => w.id === x.id), cls); const p = el("i", "zeichenbild"); if (lib && lib.MOTIFS[x.id]) p.innerHTML = lib.motif(x.id); p.setAttribute("aria-hidden", "true"); return p; };
    const auf = (w) => () => { if (!chat.busy) talk(chat.tippe({ art: s.art, ...w })).then(() => answered(false)); }, da = s.ids.map((i, n) => [(s.ab || 0) + n + 1, finde(d, art, i)]).filter((x) => x[1]); if (!da.length) return [el("p", "note", "Das gibt es nicht mehr.")];
    if (s.eins) return art === "bild" || art === "symbol" ? [bild(da[0][1], "bildnis imchat")] : art === "traum" ? [el("p", "note", da[0][1].text)] : [];
    const box = el("div", art === "bild" || art === "symbol" ? "schau" : "schau zeilen"); for (const [n, x] of da) { const b = el("button"); b.type = "button"; b.disabled = busy; if (art === "bild" || art === "symbol") b.append(bild(x, "bildnis")); b.append(el("span", "", `${n}. ${x.name || kurz(x.text, 90)}`)); b.onclick = auf({ was: "auf", id: x.id }); box.append(b); }
    const more = s.von > s.ids.length && m === chat.log.at(-1) ? [el("button", "", "Mehr zeigen")] : []; for (const b of more) { b.type = "button"; b.disabled = busy; b.onclick = auf({ was: "mehr" }); } return [box, ...more];
}
function talk(job) { paint(true); return run(null, async () => { try { await job; } finally { paint(true); } }); }

// ---- Sprechen: zuhören, aufschreiben, antworten, vorlesen
async function converse() {
    if (voice.state) { if (voice.stop) voice.stop(); return; }
    if (chat.busy) return;
    if (!local.apiKey) { show("settings"); throw fail("Zum Sprechen braucht es den Gemini-Schlüssel, denn Gemini schreibt deine Worte auf."); }
    voice.unlock(); player.unlock(); player.primeEnd(); lied.hold(); player.hush(true); spokenTurn = true; { const x = bezug.now(); if (!bezug.held || (current() !== "chat" && x && x.text)) bezug.hold(x); }
    try { await turns(); } finally { spokenTurn = false; player.hush(false); }
}
async function turns() {
    for (;;) {
        const audio = await voice.listen();
        if (!audio) return;
        voice.set("schreibt mit");
        let text; try { text = await transcribe(hear, audio); } finally { voice.set(""); }
        if (!text) throw fail("Ich habe nichts verstanden. Versuch es noch einmal.");
        home.said(text);
        const sent = talk(chat.send(text, views())); home.draw(); await sent; home.draw();
        const go = await answered(true);
        if (!go || !speech().weiter || document.hidden) return;
    }
}
// Zeigt und liest die letzte Antwort. false heißt: nicht weiter zuhören
async function answered(spoken) {
    const last = chat.log.at(-1);
    if (chat.error || !last || last.who !== "es") { home.said(""); if (current() === "home" && chat.error) toast(chat.error.text); return false; }
    if (spoken) home.said(last.text);
    const s = speech();
    if (s.lesen === "immer" || (s.lesen === "sprache" && spoken)) return speakUp(last.text, chat.spoken);
    return true;
}
let noted = 0;
async function speakUp(text, acted, plain) {
    const s = speech(), v = !plain && local.apiKey && s.stimme.startsWith("gemini:") && s.stimme.slice(7);
    player.hush(true);
    try { return await voice.speak((v && acted) || text, s, v ? (t) => say(local, t, v) : null, (e) => { if (Date.now() - noted > 600000) toast(`Die natürliche Stimme geht gerade nicht${e.status === 429 ? ", das Limit ist erreicht" : ""}. Das Gerät liest vor.`); noted = Date.now(); }); } finally { player.hush(false); }
}

// Lädt den Musikplayer im Voraus, wenn du schon Musik gehört hast
const warm = () => { const m = stored(local.musik); player.warm([...m.zuletzt, ...m.herz].find((x) => x.art === "lied")); };
function show(view) {
    if (view !== "home" && current() === "home") bezug.show("start", null);
    $("app").classList.toggle("start", view === "home"); $("app").dataset.view = view;
    $("toast").classList.remove("on");
    for (const v of document.querySelectorAll(".view")) v.hidden = v.id !== view;
    for (const b of document.querySelectorAll("nav button")) b.toggleAttribute("aria-current", b.dataset.view === (view === "soul" || view === "memory" ? "inner" : view));
    place();
    brainView(); if (view === "chat") { sign = ""; paint(true); }
    if (view === "home") home.draw();
    if (view === "helpers") helpers.draw(true); else helpers.halt();
    if (view === "music") { tunes.draw(); player.draw(); warm(); }
    if (view === "inner") { inner.draw(true); willView(); }
    if (view === "games") spielt(); else if (spiele) spiele.ui.zu();
    if (view === "memory") memories();
    if (view === "soul" && !soulDirty) fillSoul(soul.soul);
    if (view === "settings") settings();
}
let gesehen = "";   // Das zuletzt im Gespräch entstandene Bild
// ---- Spiele: eigener Bereich, erst beim Öffnen geladen. Mit neuen Farben oder neuer Schrift entsteht er neu
// Die Hauptfarbe bestimmt das Aussehen. Gleicht ihr eine der anderen, bekommt diese eine Farbe Ersatz, sonst sähen zwei Seiten im Spiel gleich aus
const fern = (a, b) => Math.hypot(...[1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
const spielFarben = () => {
    const p = { ...palette() }; for (const k of ["rosa", "gelb", "flieder", "tuerkis"]) if (fern(p[k], p.blau) < 70) p[k] = ["#7FB8FF", "#FF9A5C", "#7BE08A", "#F28BB8"].map((c) => [c, Math.min(...Object.keys(p).filter((x) => x !== k).map((x) => fern(c, p[x])))]).reduce((a, b) => (b[1] > a[1] + 25 ? b : a))[0];
    return p;
};
// Stifte und Artemis’ Zeichnungen brauchen echte Farben: Blau bleibt dort blau, auch wenn deine Hauptfarbe rosa oder weiß ist
const malFarben = () => { const p = palette(); return [p.rosa, p.gelb, p.flieder, p.tuerkis, "#F5F5F4"].some((c) => fern(c, p.blau) < 70) ? { ...p, blau: "#7FB8FF" } : p; };
const spielSchrift = () => ({ titel: `"Z ${FONTS[look().schrift]}"`, schrift: look().ueberall ? `"Z ${FONTS[look().schrift]}", system-ui` : "system-ui, -apple-system" });
// Derselbe Hintergrund wie auf der Startseite
function spielGrund() { const g = $("homeBack").cloneNode(true); g.removeAttribute("id"); g.slot = "grund"; g.classList.add("spielgrund"); for (const x of $("gamesBox").querySelectorAll("[slot=grund]")) x.remove(); $("gamesBox").append(g); }
let spiele = null, spielArt = "", spielLaden = null;
async function spielt(was) {
    const art = JSON.stringify([palette(), stageNow().auge.art, spielSchrift(), still()]);
    if (spiele && spielArt !== art && !spiele.ui.spielt) { spiele.weg(); spiele = null; }
    if (!spiele) {
        if (!spielLaden) { $("gamesState").textContent = "Die Spiele kommen …"; spielLaden = import("./spiele/start.js").then((m) => m.starte($("gamesBox"), {
            ask: (...a) => brains.ask(...a), soul, save, get: () => local.spiele, set: (spiele) => setLocal({ spiele }), daten: () => state.data, pictures, player, palette: spielFarben, malfarben: malFarben, augenFarben: () => inner.tones(), augenArt: () => stageNow().auge.art, ruhig: still, photo, ...spielSchrift(),
            musik: () => document.body.classList.contains("spielt"),
            sprich: (t) => (current() === "games" ? speakUp(t).catch((e) => console.error(e)) : null), schweig: () => { if (voice.state === "spricht" && voice.stop) voice.stop(); }
        })).then((x) => { spiele = x; spielArt = art; $("gamesState").textContent = ""; }, (e) => { if (!e.friendly) console.error(e); $("gamesState").textContent = e.friendly ? e.message : "Die Spiele konnten nicht geladen werden. Versuch es noch einmal."; }).finally(() => { spielLaden = null; }); }
        await spielLaden;
    }
    if (spiele && current() === "games") { spielGrund(); spiele.ui.auf(); if (was) await spiele.ui.starten(was); }
}
// ---- Beigebracht
const regeln = new Regeln(state, {
    ort: () => (local.wetter ? { lat: local.wetter.lat, lon: local.wetter.lon } : null), stand: () => local.regeln || {}, merke: (s) => setLocal({ regeln: s }), save: () => save().then(taught),
    act: (k, t) => chat.tools.act(k, t), frei: idle, notiz: (t) => toast(t), wetter: (o) => skyNow(o),
    own: async (why) => { const m = await chat.own(why, ALL.filter((k) => !["beibringen", "sehen", "termin", "nachsehen", "jobsuche", "zeichnen", "malen", "galerie"].includes(k))); if (m) urge.done(m); return m; }
});
function taught() {
    $("listTaught").replaceChildren(...(regeln.list.length ? regeln.list.toReversed().map((r) => {
        const b = (t, f) => { const x = el("button", "", t); x.type = "button"; x.onclick = () => run(x, f); return x; }, i = el("div", "item"), row = el("div", "acts"), not = regeln.braucht(r);
        row.append(b(r.an ? "Ausschalten" : "Einschalten", async () => { regeln.toggle(r); await save(); taught(); }), b("Testen", async () => { if (chat.busy || chat.alone) throw fail("Einen Moment, ich bin gerade noch beschäftigt."); await regeln.tun(r); }), b("Löschen", async () => { regeln.drop(r); await save(); taught(); toast("Vergessen"); }));
        i.append(el("p", "", satz(r)), el("small", "", `${r.an ? "" : "Aus. "}${r.auto ? `Von selbst: ${wannText(r.auto)}` : "Gilt, wenn du es im Gespräch sagst"}${not ? `. ${not}` : ""}`), row); return i;
    }) : [el("p", "hint", "Noch nichts. Du kannst es hier eintragen oder im Gespräch sagen: „Wenn es dunkel wird, spiel ruhige Musik.“")]));
}
soul.world = ((w) => () => [...w(), ...regeln.lines()])(soul.world);
{ const f = $("teachForm"), w = f.elements.wenn; w.oninput = () => { const a = w.value.trim().length > 3 ? lesen(w.value) : null; $("teachWhen").textContent = w.value.trim().length < 4 ? "" : a && a.vorbei ? "Dieser Zeitpunkt ist schon vorbei." : a ? `Von selbst: ${wannText(a)}` : "Gilt, wenn du es im Gespräch sagst."; };
  f.onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { regeln.add(w.value, f.elements.dann.value); await save(); f.reset(); $("teachWhen").textContent = ""; taught(); toast("Gemerkt"); }); }; $("teach").ontoggle = taught; }

// Die Musikanzeige steht immer unter „Musik“ und zieht auf die Startseite, sobald etwas läuft. Sonst gibt es unten eine kleine Leiste.
function place() {
    const v = current(), on = v === "home" && Boolean(player.now), deck = $("musicDeck");
    if (on ? deck.parentNode !== $("homeDeck") : deck.parentNode !== $("music")) { if (on) $("homeDeck").append(deck); else $("music").prepend(deck); $(v).scrollTop = 0; }
    $("home").classList.toggle("musik", on); $("player").hidden = !player.now || v === "home" || v === "music"; if (v !== "home" && v !== "music") player.video(false);
    if (on) home.move(); if (v === "home") home.blick.tick(); beats.once();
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
// Der gemeinsame Haushalt gleicht getrennt vom eigenen Gedächtnis ab
let houseBusy = null, houseSent = "", houseNews = false;
// Zeigt Neues auch, wenn das Eingabefeld noch aktiv, aber leer ist. Beim Tippen wartet es.
const houseShow = () => { const on = document.activeElement; if (on && $("helpers").contains(on) && /^(INPUT|TEXTAREA|SELECT)$/.test(on.tagName) && (on.tagName === "SELECT" || on.value)) return; houseNews = false; redraw(); helpers.draw(true); };
const houseSign = () => JSON.stringify(SHARED.map((k) => state.data[k].map((e) => [e.id, e.neu || e.at])));
async function houseSync(force) {
    if (houseBusy) { await houseBusy; if (!force) return; }
    const haus = local.haus, d = local.drive; if (!haus || !drive.linked(d) || !navigator.onLine) return;
    houseBusy = (async () => {
        const before = houseSign(), error = together.error; let changed = false;
        try {
            const md5 = await exchange(d, haus, before !== houseSent, async (raw) => { const now = houseSign(); state.data = absorb(state.data, haus.at ? raw : welcome(state.data, raw)); changed = now !== houseSign(); if (changed) await save(); return outbox(state.data, raw); });
            together.error = ""; houseSent = changed ? "" : before; if (local.haus && local.haus.id === haus.id) await setLocal({ haus: { ...local.haus, md5, at: Date.now() } });
        } catch (e) { together.error = e.friendly ? e.message : "Der gemeinsame Haushalt ließ sich nicht abgleichen."; if (!e.friendly) console.error(e); if (e.code === "abgelaufen" && local.drive && local.drive.token === d.token) await setLocal({ drive: { ...local.drive, token: "", until: 0 } }); }
        if (changed || error !== together.error) houseNews = true;
        if (houseNews && !document.hidden) houseShow();
    })();
    try { await houseBusy; } finally { houseBusy = null; }
}
// Wer gerade auf den Zettel schaut, sieht schnell, was die anderen abhaken
setInterval(() => { if (!document.hidden && local.haus && current() === "helpers" && helpers.area === "alltag") { if (houseNews) houseShow(); houseSync(); } }, 10000);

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
function autoSync() { if (drive.linked(local.drive) && navigator.onLine) return sync().catch(() => {}).then(() => houseSync()); redraw(); }
// Führt kurz zu Google und wieder zurück
async function login(client, silent, more) {
    const same = local.drive && local.drive.client === client, d = { ...(same ? local.drive : {}), client }, key = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    const extra = { kal: Boolean(d.kal), schreib: Boolean(d.schreib), ...more };
    await setLocal({ drive: d, anmeldung: { key, silent: Boolean(silent && d.mail), extra, more: more || {} } });
    location.assign(drive.loginUrl(d, HOME, key, silent && d.mail, extra));
}
const household = () => { show("helpers"); helpers.go("alltag", "Überblick"); };
async function returned() {
    const wait = local.anmeldung, r = drive.readReturn(location.hash, wait && wait.key);
    if (!r) return;
    history.replaceState(null, "", HOME);
    await setLocal({ anmeldung: null });
    const ex = (wait && wait.extra) || {}, more = (wait && wait.more) || {};
    if (r.token) {
        await setLocal({ drive: { ...local.drive, token: r.token, until: r.until, kal: r.kal && Boolean(ex.kal), schreib: r.kal && r.schreib && Boolean(ex.schreib) } });
        if (!local.drive.mail) await setLocal({ drive: { ...local.drive, mail: await drive.mail(local.drive).catch(() => "") } });
        return run(null, async () => {
            let news = ""; if (dates.ready && dates.open.length) try { const done = await dates.flush(); news = done.length > 1 ? `${done.length} Termine eingetragen` : `Im Kalender eingetragen: ${spell(done[0])}`; } catch (e) { news = e.friendly ? e.message : "Der Termin wurde nicht eingetragen."; if (!e.friendly) console.error(e); }
            await sync(); if (local.hausEin) { if (await reach(local.drive, local.hausEin.id)) await together.enter(local.hausEin.id); household(); return; } await houseSync();
            if (more.kal && !r.kal) throw fail("Es fehlt noch das Häkchen für den Kalender. Verbinde ihn bitte noch einmal."); 
            try { await world.calendar(true); } catch (e) {
                // Fehlt nur die Freischaltung bei Google, einmal melden und danach nur noch unter Mehr zeigen
                if (e.code !== "api") throw e;
                const first = !local.kalFehlt; await setLocal({ kalFehlt: true }); home.draw(); if (current() === "settings") worldView();
                if (first || more.kal) toast("Google Kalender ist in deinem Google-Projekt noch nicht aktiviert. Den Link dazu findest du unter Mehr, Google Kalender."); return;
            }
            home.draw(); toast(news || (more.schreib && !r.schreib ? "Zum Eintragen fehlt noch das Häkchen bei „Termine bearbeiten“. Tippe unter Mehr, Google Kalender auf „Eintragen erlauben“." : "") || (more.kal ? "Google ist verbunden" : "Mit Google Drive abgeglichen")); });
    }
    // Ohne Rückfrage ging es nicht, also einmal mit
    if (wait && wait.silent && /_required$/.test(r.error)) return login(local.drive.client, false, more);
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
    $("homeHint").hidden = !ios || navigator.standalone === true || brains.any;
    $("newHere").hidden = brains.any;
    $("homeAddr").textContent = $("home2").textContent = HOME; $("version").textContent = "Artemis " + VERSION;
    netView(); driveView(); worldView(); lookView();
   await brainLists();
}
function worldView() {
    const w = local.wetter, d = local.drive, k = d && d.kal; $("geoAuto").checked = local.ort !== false;
    $("weatherState").textContent = w ? `Das Wetter an deinem Ort${w.at ? `, Stand ${ago(w.at)}` : ""}. Artemis kennt es auch im Gespräch.${world.error ? " " + world.error : ""}` : "Zeigt das Wetter dort, wo du bist. Dein ungefährer Standort geht dafür an Open-Meteo, auf etwa einen Kilometer gerundet.";
    $("weatherOn").textContent = w ? "Standort erneuern" : "Standort benutzen"; $("weatherOff").hidden = !w;
    $("calState").textContent = k ? `Verbunden${local.kalender ? `, Stand ${ago(local.kalender.at)}` : ""}. Artemis kennt die Termine der nächsten 7 Tage auch im Gespräch, sie gehen dann an die KI mit.${d.schreib ? " Auf deinen Wunsch trägt es auch neue ein." : " Eintragen darf es noch nichts."}${drive.linked(d) ? "" : " Zum Erneuern unten auf „Jetzt abgleichen“ tippen."}` : d && d.client ? "Zeigt deine nächsten Termine." : "Verbinde zuerst Google Drive weiter unten.";
    if (k && local.kalFehlt) $("calState").textContent = "Es fehlt noch ein Schritt: Öffne unten den Link aus Punkt 1 und tippe dort auf „Aktivieren“. Nach etwa fünf Minuten öffnest du Artemis neu.";
    $("calSetup").hidden = Boolean(k) && !local.kalFehlt; if (k && local.kalFehlt) $("calSetup").open = true; $("calOn").hidden = Boolean(k); $("calOn").disabled = !(d && d.client); $("calOff").hidden = !k; $("calWrite").hidden = !k || Boolean(d.schreib);
    $("stopState").textContent = local.halt ? `Deine Haltestelle: ${local.halt.name}.` : "Ohne eigene Haltestelle nimmt Artemis die nächste an deinem Standort."; $("stopOff").hidden = !local.halt;
}
function lookView() {
    const o = look(), s = speech(), f = $("lookForm").elements, v = $("voiceForm").elements;
    for (const k of ["grund", "uhr", "tempo", "groesse"]) f[k].value = o[k];
    f.ueberall.checked = o.ueberall; f.eigen.value = paintOf(o.farbe);
    for (const [box, v] of [["fonts", o.schrift], ["symbols", o.zeichen], ["signStyles", o.zeichenStil]]) for (const b of $(box).children) b.setAttribute("aria-pressed", b.dataset.wert === v);
    for (const b of $("symbols").children) symbol(b.firstChild, b.dataset.wert, soul.soul.name, o.schrift, "", o.zeichenStil);
    // Der leere Ring hat nichts zu zeigen, dort steht ein Stern als Beispiel
    for (const b of $("signStyles").children) symbol(b.firstChild, o.zeichen === "ohne" ? "stern" : o.zeichen, soul.soul.name, o.schrift, "", b.dataset.wert);
    for (const b of $("presets").children) { const x = PRESETS[b.dataset.wert].set; symbol(b.querySelector(".orb"), x.zeichen, soul.soul.name, x.schrift, "", o.zeichenStil); b.setAttribute("aria-pressed", Object.keys(x).every((k) => x[k] === o[k])); }
    const on = o.fertig ? o.fertig.look : ""; for (const b of $("looks").children) b.setAttribute("aria-pressed", b.dataset.wert === on); $("lookNow").textContent = on ? `${LOOKS[on].name}: ${LOOKS[on].text}.` : "Deine eigene Einstellung. Ein Look stellt Zeichenstil, Symbole, Uhren, Muster, Musikbild und Farben zusammen um.";
    for (const b of $("sizes").children) { const [, g, t, s] = SIZES[b.dataset.wert]; b.setAttribute("aria-pressed", g === o.groesse && t === o.text && s === o.symbol); }
    for (const k of ["text", "symbol", "bild"]) f[k].value = o[k];
    for (const k of ["groesse", "text", "symbol"]) $("v_" + k).textContent = `${o[k]} %`;
    f.passend.checked = o.motive.passend; $("lookBack").hidden = !(local.optik && local.optik.vorher); motifView(); stageForm.view();
    for (const i of $("modules").querySelectorAll("input")) i.checked = o.zeigen[i.dataset.teil];
    symbol($("demoSign"), o.zeichen, soul.soul.name, o.schrift, "", o.zeichenStil);
    for (const b of $("colors").children) b.setAttribute("aria-pressed", b.dataset.color === o.farbe);
    v.stimme.replaceChildren(...[["Natürlich, von Gemini", Object.entries(VOICES).map(([k, n]) => [n, "gemini:" + k])], ["Vom Gerät", [["Automatisch", "geraet"], ...voice.voices.map((x) => [x.name, x.voiceURI])]]].map(([n, l]) => { const g = document.createElement("optgroup"); g.label = n; g.append(...l.map((x) => new Option(...x))); return g; })); v.stimme.value = s.stimme; if (v.stimme.selectedIndex < 0) v.stimme.value = "geraet";
    v.lesen.value = s.lesen; v.tempo.value = s.tempo; v.weiter.checked = s.weiter;
}
// ---- Seelenbild einstellen
const stageForm = new StageForm({ form: $("stageForm"), el, cfg: () => look().seele, now: stageNow, wahl: () => state.data.wahl, colors: tint, tones: () => { const p = palette(); return [p.blau, p.tuerkis, p.gelb, p.flieder, p.rosa]; }, still, lib: () => pictures.load(), shape: () => mind.form(), weite: () => WIDE[look().schrift] || 1, save: (part) => saveLook({ seele: { ...look().seele, ...part } }), show: (kind) => pictures.load().then(() => inner.open(kind)), play: (k) => { const why = home.blick.show(k); if (why) return toast(why); show("home"); } });
new Finder({ el, input: $("seek"), hits: $("seekHits"), views: [["settings", "Mehr"], ["inner", "Innenleben"], ["soul", "Seele"]], show });

// ---- Große Symbole nach Art: wie oft sie vorkommen und welche dabei sind
function motifView() {
    const lib = pictures.lib, m = look().motive; if (!lib || !$("motifs").children.length) return;
    for (const d of $("motifs").children) {
        const kind = d.dataset.kind, all = Object.keys(lib.MOTIFS).filter((id) => lib.MOTIFS[id].art === kind), on = all.filter((id) => !m.ohne.includes(id)).length, level = m.mix[kind] ?? 2;
        d.querySelector("small").textContent = level && on ? `${["", "selten", "normal", "oft"][level]}, ${on} von ${all.length}` : "aus"; d.querySelector("select").value = level;
        for (const b of d.querySelectorAll(".tiles button")) b.setAttribute("aria-pressed", !m.ohne.includes(b.dataset.wert));
    }
}
function ownMotifs() { const d = $("motifs").querySelector("[data-kind=eigen]"); if (d) { d.fill(); motifView(); } }
async function motifList() {
    if ($("motifs").children.length) return;
    const lib = await pictures.load(); if ($("motifs").children.length) return;
    const change = (part) => saveLook({ motive: { ...look().motive, ...part } });
    $("motifs").append(...KINDS.map((kind) => {
        const d = el("details"), s = el("summary", "", lib.KINDS[kind]), pick = el("select"), l = el("label", "", "Wie oft"), grid = el("div", "tiles"); d.dataset.kind = kind; s.append(el("small"));
        for (const [v, n] of [[0, "Aus"], [1, "Selten"], [2, "Normal"], [3, "Oft"]]) pick.append(new Option(n, v)); l.append(pick);
        pick.onchange = (e) => { e.stopPropagation(); change({ mix: { ...look().motive.mix, [kind]: Number(pick.value) } }); };
        // Erst beim Aufklappen zeichnen, das hält die Seite flott
        d.fill = () => { if (!d.open || (grid.children.length && kind !== "eigen")) return; grid.replaceChildren(...Object.keys(lib.MOTIFS).filter((id) => lib.MOTIFS[id].art === kind).map((id) => { const b = el("button"), i = el("i", "pic"); b.type = "button"; b.dataset.wert = id; i.innerHTML = lib.motif(id); b.append(i, el("span", "", lib.MOTIFS[id].name)); b.onclick = () => { const o = look().motive.ohne; change({ ohne: o.includes(id) ? o.filter((x) => x !== id) : [...o, id] }); }; return b; })); if (!grid.children.length) grid.append(el("p", "hint", "Noch keine. Im Innenleben unter „Skizzenbuch“ kann Artemis welche erfinden.")); motifView(); }; d.ontoggle = d.fill;
        d.append(s, l, grid); return d;
    })); motifView();
}
// ---- Was Artemis von selbst darf
for (const k in RIGHTS) { const l = el("label", "switch", RIGHTS[k]), i = el("input"); i.type = "checkbox"; i.name = k; l.append(i); $("willList").append(l); }
function willView() { const c = will(local.eigen), f = $("willForm").elements; for (const k of ["an", ...Object.keys(RIGHTS)]) f[k].checked = c[k]; f.proTag.value = c.proTag; $("willList").hidden = !c.an; $("willToday").textContent = `Heute schon ${urge.today.n}-mal`; }
$("willForm").onchange = () => run(null, async () => { const f = $("willForm").elements, c = { proTag: Number(f.proTag.value) }; for (const k of ["an", ...Object.keys(RIGHTS)]) c[k] = f[k].checked; await setLocal({ eigen: c }); willView(); });
$("willForm").onsubmit = (e) => e.preventDefault();
$("geoAuto").onchange = (e) => run(e.target, async () => { await setLocal({ ort: e.target.checked }); if (e.target.checked) await arrive(); else world.place = ""; });
// Fragt beim Öffnen nach dem Standort. Ein Nein wird nur einmal erwähnt.
let arrived = 0;
async function arrive() {
    if (!brains.any || Date.now() - arrived < 600000 && world.place) return; arrived = Date.now();
    try { await world.arrive(); if (local.ortNein) await setLocal({ ortNein: false }); } catch (e) {
        if (!e.friendly) console.error(e);
        // Eine andere Meldung nicht überdecken, dann eben beim nächsten Mal
        if (!local.ortNein && !$("toast").classList.contains("on")) { toast(e.friendly ? e.message : "Den Standort habe ich nicht bekommen."); await setLocal({ ortNein: true }); }
    }
    home.draw(); if (current() === "settings") worldView();
}
// ---- Zugriffe: einmal beim ersten Öffnen alles zusammen fragen. Endet, wenn das Fenster zu ist.
const ACCESS = { kamera: "accessKamera", mikro: "accessMikro", ort: "accessOrt" };
async function media(want) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
    try { (await navigator.mediaDevices.getUserMedia(want)).getTracks().forEach((t) => t.stop()); return true; } catch (e) { return e.name === "NotFoundError" ? null : false; }
}
function access() {
    const box = $("access"), f = $("accessForm").elements; if (box.open) return Promise.resolve();
    f.ort.checked = local.ort !== false; $("accessHelp").textContent = ""; $("accessGo").textContent = "Erlauben"; $("accessGo").hidden = false; $("accessNo").textContent = "Später";
    const mark = (k, ok) => { $(ACCESS[k]).textContent = ok ? "Erlaubt" : "Nicht erlaubt"; $(ACCESS[k]).className = ok ? "ja" : "nein"; return ok; };
    $("accessForm").onsubmit = async (e) => {
        e.preventDefault(); const want = Object.fromEntries(Object.keys(ACCESS).map((k) => [k, f[k].checked])), done = []; $("accessGo").disabled = true;
        // Dieses Tippen gibt zugleich den Ton frei
        voice.unlock(); player.unlock();
        try {
            // Kamera und Mikrofon in einer Frage. Fehlt eines davon ganz, wird einzeln gefragt.
            const both = want.kamera && want.mikro ? await media({ audio: true, video: true }) : null;
            for (const [k, ask] of [["kamera", { video: true }], ["mikro", { audio: true }]]) if (want[k]) done.push(mark(k, both === null ? Boolean(await media(ask)) : both));
            await setLocal({ ort: want.ort, gefragt: true });
            if (want.ort) { let ok = true; try { await world.here(); } catch (x) { ok = false; } done.push(mark("ort", ok)); await setLocal({ ortNein: !ok }); } else world.place = "";
        } catch (x) { console.error(x); done.push(false); } finally { $("accessGo").disabled = false; }
        if (done.every(Boolean)) { box.close(); if (done.length) toast("Alles eingerichtet"); return; }
        $("accessHelp").textContent = "Nachträglich erlauben kannst du es in den iPhone-Einstellungen unter Apps, Safari. Öffne Artemis danach neu."; $("accessGo").textContent = "Noch einmal fragen"; $("accessNo").textContent = "Fertig";
    };
    $("accessNo").onclick = () => box.close(); box.showModal();
    return new Promise((ok) => { box.onclose = async () => { await setLocal({ gefragt: true }); if (current() === "settings") worldView(); ok(); }; });
}
$("accessOpen").onclick = () => run(null, async () => { await access(); arrived = 0; if (world.allowed) await arrive(); });
function redraw() { loudView(); helpers.draw(); paint(); inner.draw(); home.draw(); const v = current(); if (v === "memory") memories(); if (v === "soul" && !soulDirty) fillSoul(soul.soul); if (v === "settings") { netView(); driveView(); worldView(); } }

$("send").onsubmit = (e) => { e.preventDefault(); const t = $("text"), text = t.value; if ((!text.trim() && !pics.length) || chat.busy) return; let seen = []; try { seen = views(); } catch (x) { toast(x.message); } t.value = ""; grow(); player.unlock(); if (speech().lesen === "immer") voice.unlock(); run(null, async () => { await talk(chat.send(text, seen)); await answered(false); }); };
// Der Lautsprecher im Gespräch ist derselbe Schalter wie „Antworten vorlesen: Immer“ unter Mehr
function loudView() { $("loud").setAttribute("aria-pressed", speech().lesen === "immer"); }
$("loud").onclick = () => run(null, async () => {
    const s = speech(), on = s.lesen !== "immer"; if (on) voice.unlock(); else if (voice.state === "spricht" && voice.stop) voice.stop();
    await setLocal({ sprache: { ...s, lesen: on ? "immer" : s.sonst || "sprache", sonst: on ? s.lesen : "" } }); loudView(); toast(on ? "Artemis liest jetzt jede Antwort vor" : "Getippte Fragen bleiben jetzt still");
});
// ---- Sehen: Fotos und Kamera
function picView() { const box = $("pics"); box.hidden = !pics.length; box.replaceChildren(...pics.map((x) => { const b = el("button"); b.type = "button"; b.setAttribute("aria-label", x.pdf ? `${x.pdf} entfernen` : "Foto entfernen"); b.append(x.canvas, el("span", "", "×")); b.onclick = () => { pics = pics.filter((y) => y !== x); picView(); }; return b; })); }
$("photoBtn").onclick = () => $("photo").click();
$("photo").onchange = (e) => { const files = [...e.target.files].slice(0, 3); e.target.value = ""; run($("photoBtn"), async () => { for (const f of files) pics = passt([...pics, await datei(f)].slice(-3)); picView(); $("text").focus(); }); };
$("eyeBtn").onclick = (e) => run(e.target, () => { $("eyeSay").textContent = ""; return eye.on ? eye.close() : eye.open("environment"); });
$("eyeFlip").onclick = (e) => run(e.target, () => eye.flip()); $("eyeOff").onclick = () => eye.close();
$("eyeTake").onclick = (e) => run(e.target, () => { if (eye.taken) eye.taken(eye.frame()); });
$("eyeAsk").onclick = (e) => run(e.target, async () => { if (chat.busy) return; if (!brains.any) throw fail("Trag zuerst unter „Mehr“ einen Schlüssel ein."); if (speech().lesen === "immer") voice.unlock(); await talk(chat.send("Was siehst du?", views())); await answered(false); });
$("talk").onclick = $("eyeTalk").onclick = $("mic").onclick = () => run(null, converse);
$("homeClock").onclick = () => inner.open();
function grow() { const t = $("text"); t.style.height = "auto"; t.style.height = Math.min(150, t.scrollHeight) + "px"; $("send").classList.toggle("voll", Boolean(t.value.trim())); }
// Beim Schreiben am Handy gehört der Platz dem Gespräch: Leiste weg, letzte Nachricht bleibt sichtbar
let typing = 0;
const bottom = () => { $("log").scrollTop = $("log").scrollHeight; };
function typed(on) {
    clearTimeout(typing);
    typing = setTimeout(() => { if ($("app").classList.toggle("tippt", on && matchMedia("(pointer:coarse)").matches)) bottom(); }, on ? 0 : 200);
}
$("text").onfocus = () => typed(true); $("text").onblur = () => typed(false);
$("log").addEventListener("click", (e) => { if (!e.target.closest("button, a, summary") && !String(getSelection())) $("text").blur(); });
// Manche Geräte schließen die Tastatur, ohne das Feld zu verlassen. Dann kommt die Leiste trotzdem zurück.
if (window.visualViewport) {
    let tall = visualViewport.height;
    visualViewport.addEventListener("resize", () => {
        const h = visualViewport.height, open = h < tall - 120; tall = Math.max(tall, h);
        if (document.activeElement !== $("text")) return;
        typed(open); if (open) { $("send").scrollIntoView({ block: "end" }); bottom(); }
    });
}
$("text").oninput = () => { if (!bezug.held) bezug.hold(); lied.hold(); const l = $("log"), end = l.scrollHeight - l.scrollTop - l.clientHeight < 40; grow(); if (end) bottom(); };
// Am Computer sendet Enter, am Handy macht es eine neue Zeile
$("text").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); $("send").requestSubmit(); } };
$("addMemory").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { if (!soul.remember($("newMemory").value)) throw fail("Das geht so nicht. Vielleicht ist es schon bekannt, zu kurz oder enthält etwas Geheimes wie ein Passwort."); $("newMemory").value = ""; await save(); memories(); }); };
$("soulForm").oninput = () => { soulDirty = true; };
$("soulForm").onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    for (const k of ["fixedCharacterTraits", "characterTraits"]) d[k] = d[k].split(",");
    run(e.submitter, async () => { soul.update(d); await save(); fillSoul(soul.soul); applyLook(); paint(); toast("Gespeichert"); });
};
// ---- Welche KI denkt
const brainForms = [...document.querySelectorAll("form[data-ki]")];
function brainView() {
    chainView();
    const have = brains.have, c = brains.cfg, ready = have.filter((k) => brains.state(k).art === "gut");
    $("brainSum").textContent = have.length ? (ready.length ? `${ready.map((k) => BRAINS[k]).join(", ")} bereit` : "Bitte prüfen") : "Noch nicht eingerichtet";
    for (const f of brainForms) {
        const k = f.dataset.ki, s = brains.state(k), head = f.parentElement.querySelector("summary"), on = have.includes(k);
        head.querySelector("i").className = "dot " + LIGHT[s.art]; head.querySelector("small").textContent = WORDS[s.art] + (s.at ? `, ${ago(s.at)}` : "");
        let why = f.querySelector(".grund"); if (!why) { why = el("p", "hint grund"); f.querySelector("[data-rest]").append(why); } why.hidden = !s.grund; why.textContent = s.grund ? `Meldung von ${BRAINS[k]}: ${s.grund}` : "";
        f.querySelector("[data-rest]").hidden = !on; f.querySelector("[data-key]").placeholder = on ? "Gespeichert, wird nie angezeigt" : "";
    }
    // Schnell umschalten, direkt über dem Textfeld
    const list = [...have, ...(have.length > 1 ? ["alle"] : [])], now = c.wer === "alle" && have.length > 1 ? "alle" : brains.lead; $("who").hidden = have.length < 2;
    $("who").replaceChildren(...list.map((k) => { const b = el("button"), n = k === "alle" ? "Alle zusammen" : BRAINS[k]; b.type = "button"; if (k !== "alle") b.append(el("i", "dot " + LIGHT[brains.state(k).art])); b.append(k === "alle" ? "Alle" : n); b.setAttribute("aria-pressed", k === now); b.setAttribute("aria-label", k === "alle" ? n : `${n}, ${WORDS[brains.state(k).art]}`); b.onclick = () => saveBrain({ wer: k }); return b; }));
    const f = $("brainForm"), g = f.elements, fill = (sel, l, v) => { sel.replaceChildren(...l.map((k) => new Option(k === "alle" ? "Alle zusammen" : BRAINS[k], k))); sel.value = v; };
    f.hidden = have.length < 2; fill(g.wer, list, now); fill(g.denkt, have, brains.thinker); g.ersatz.checked = c.ersatz;
}
// ---- Fehlerbericht
watch.on = (x) => record("ki", x);
{ const loud = console.error.bind(console); console.error = (...a) => { loud(...a); problem(a.find((x) => x instanceof Error) || a.map(String).join(" ")); }; }
addEventListener("error", (e) => problem(e.error || e.message, "Seite")); addEventListener("unhandledrejection", (e) => { if (!(e.reason && e.reason.abbruch)) problem(e.reason, "Seite"); });
const secrets = () => { const d = local.drive || {}; return [local.apiKey, (local.netz || {}).key, (local.fern || {}).key, (local.fern || {}).token, ...Object.values((local.fern || {}).ada || {}), d.token, d.client, d.mail, ...Object.values(local.kis || {}).map((x) => x && x.key)]; };
async function facts() {
    const d = local.drive || {}, s = state.data, since = (t) => (t ? ago(t) : "nie"), est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => ({})) : {}, caches_ = self.caches ? await caches.keys().catch(() => []) : [];
    const cfg = { model: local.model, ketten: local.ketten }, k = local.ketten, o = order(cfg), row = (x) => `${x.m}: ${x.ms} ms, ${x.ok} von ${x.n}`;
    return [
        ["Gerät", [`Artemis ${VERSION}, erstellt ${new Date().toLocaleString("de-DE")} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`, navigator.userAgent, `Als App: ${navigator.standalone === true || matchMedia("(display-mode: standalone)").matches ? "ja" : "nein"}, Bildschirm ${innerWidth}x${innerHeight}, Sprache ${navigator.language}, online: ${navigator.onLine ? "ja" : "nein"}`, `Zwischenspeicher: ${caches_.join(", ") || "keiner"}, Dienst aktiv: ${navigator.serviceWorker && navigator.serviceWorker.controller ? "ja" : "nein"}, belegt ${Math.round((est.usage || 0) / 1024)} KB`]],
        ["KI", [...brains.have.map((x) => { const z = brains.state(x); return `${BRAINS[x]}: Modell ${brains.login(x).model}, Stand ${z.art}${z.at ? " " + since(z.at) : ""}${z.grund ? ` | ${z.grund}` : ""}`; }), `Einstellung: ${JSON.stringify(brains.cfg)}`, `Reihenfolge Gespräch: ${o.normal.join(", ")}`, `Reihenfolge Suche: ${o.suche.join(", ")}`, `Rückt gerade nach hinten: ${resting().join(", ") || "keins"}`]],
        ["Modellketten", k ? [`Geprüft ${since(k.at)}, ${k.an ? "an" : "aus"}`, ...["normal", "suche"].flatMap((x) => [`${x === "normal" ? "Gespräch" : "Suche"}, bestanden: ${(k[x] || []).map(row).join("; ") || "keins"}`, ...(((k.raus || {})[x]) || []).map((y) => `  nicht dabei: ${y.m}: ${y.grund}`)])] : ["Noch nicht geprüft"]],
        ["Google", [d.client ? `Drive ${d.mail ? "verbunden" : "nicht fertig verbunden"}, Anmeldung gültig: ${drive.linked(d) ? "ja" : "nein"}, zuletzt ${since(d.at)}${driveError ? `, ${driveError}` : ""}` : "Nicht verbunden", `Kalender lesen: ${d.kal ? "ja" : "nein"}, eintragen: ${d.schreib ? "ja" : "nein"}, wartende Termine: ${dates.open.length}, Schnittstelle fehlt: ${local.kalFehlt ? "ja" : "nein"}`]],
        ["Innenleben", [`Denken: ${s.denken.an ? "an" : "aus"}, ${s.denken.proTag} am Tag, Pause bis ${mind.quiet > Date.now() ? ago(mind.quiet) : "keine"}, gerade: ${mind.busy || "nichts"}${mind.error ? `, letzter Fehler: ${mind.error}` : ""}`, `Von selbst gehandelt heute: ${(local.eigenHeute && local.eigenHeute.n) || 0}`, `Anzahl: ${Object.entries(s).filter(([, v]) => Array.isArray(v)).map(([n, v]) => `${n} ${v.length}`).join(", ")}`]],
        ["Sonst", [`Wetter: ${local.wetter ? since(local.wetter.at) : "aus"}${world.error ? `, ${world.error}` : ""}`, `Stimme: ${speech().stimme}, vorlesen ${speech().lesen}`, `Suche bei GitHub: ${helpers.agents.state()} ${JSON.stringify((local.fern || {}).portale || {})}`, `Internetsuche: ${netReady(local.netz) ? (validTavily(local.netz.key) ? "Tavily mit Schlüssel" : "Tavily ohne Schlüssel") : "aus"}, ${used(local.netz)} Suchen im Monat`, `Gesprächsfehler: ${chat.error ? chat.error.text : "keiner"}`]]
    ];
}
// ---- Internetsuche über Tavily
function netView() {
    const n = local.netz, key = validTavily(n && n.key), on = netReady(n); $("netKey").placeholder = key ? "gespeichert" : ""; $("netFree").checked = Boolean(n && n.frei); $("netFree").parentElement.hidden = key; $("netRest").hidden = !on; $("netDrop").hidden = !key;
    $("netState").textContent = on ? `${key ? "Schlüssel gespeichert." : "Ohne Schlüssel eingeschaltet, das reicht nur für wenige Suchen."} Diesen Monat von hier: ${used(n)}${key ? ` von ${MONTH.toLocaleString("de-DE")}` : ""} Suchen.` : "Noch nicht eingerichtet.";
}
$("netForm").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { const k = $("netKey").value.trim(); if (!validTavily(k)) throw fail("Das sieht nicht wie ein Schlüssel von Tavily aus. Er beginnt mit tvly-."); await tavily({ key: k }, "Wetter Deutschland", { viele: 1 }, (x) => record("ki", x)); await setLocal({ netz: counted({ ...local.netz, key: k }) }); $("netKey").value = ""; netView(); helpers.draw(); toast("Gespeichert, die Suche funktioniert."); }); };
$("netFree").onchange = () => run(null, async () => { await setLocal({ netz: { ...local.netz, frei: $("netFree").checked } }); netView(); helpers.draw(); });
$("netTest").onclick = () => run($("netTest"), async () => { const l = await netFind("Nachrichten Deutschland", { viele: 3 }); netView(); toast(l.length ? `Die Suche funktioniert, ${l.length} Treffer.` : "Die Suche antwortet, hat aber nichts gefunden."); });
$("netDrop").onclick = () => run($("netDrop"), async () => { if (!confirm("Schlüssel von Tavily löschen?")) return; await setLocal({ netz: { ...local.netz, key: "" } }); netView(); helpers.draw(); });
let report = "";
$("reportForm").onsubmit = (e) => {
    e.preventDefault(); run(e.submitter, async () => {
        const say = (t) => { $("reportState").textContent = t; }, extra = []; $("reportOut").hidden = true;
        if ($("reportForm").elements.test.checked && local.apiKey && navigator.onLine && !testing) {
            say("Sieht nach, welche Modelle es gibt …"); chat.first();
            try {
                const cfg = { apiKey: local.apiKey }, all = await brains.models("gemini"), list = candidates(all, usual(local)), out = []; extra.push(["Modelle bei Google", all.join(", ") || "keine"]);
                // Jedes Modell einmal suchen lassen. Was Google wörtlich antwortet, steht danach im Protokoll.
                for (let i = 0; i < list.length; i += 3) { mind.rest(60000); say(`Testet die Suche: ${Math.min(i + 3, list.length)} von ${list.length} Modellen …`); await Promise.all(list.slice(i, i + 3).map(async (m) => { try { out.push(`${m}: sucht, ${Math.round(await probe(cfg, m, "suche"))} ms`); } catch (x) { out.push(`${m}: ${x.message}`); } })); }
                extra.push(["Suche gerade eben getestet", out]);
            } catch (x) { extra.push(["Suche gerade eben getestet", `Ging nicht: ${x.message}`]); }
        }
        const f = await facts(); report = write([...(f.slice(0, 3)), ...extra, ...f.slice(3)], secrets()); $("reportText").value = report; $("reportOut").hidden = false; say("Fertig. Tippe auf „Kopieren“ und füge den Bericht in unser Gespräch bei Claude ein."); $("reportOut").scrollIntoView({ block: "nearest" });
    });
};
$("reportCopy").onclick = () => run(null, async () => { try { await navigator.clipboard.writeText(report); } catch (e) { $("reportText").focus(); $("reportText").select(); throw fail("Kopieren ging nicht. Der Text ist markiert, tippe darauf und wähle „Kopieren“."); } toast("Bericht kopiert"); });
$("reportShare").onclick = (e) => run(e.target, () => give(new File([report], `Artemis-Bericht-${new Date().toLocaleDateString("sv-SE")}.txt`, { type: "text/plain" })));
$("reportClear").onclick = () => { forget(); report = ""; $("reportText").value = ""; $("reportOut").hidden = true; $("reportState").textContent = "Protokoll geleert."; };

// ---- Modellketten
let testing = null;
function chainView() {
    const k = local.ketten, on = Boolean(k && k.an), sec = (ms) => (ms / 1000).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " s";
    $("chainOn").checked = on; $("chainOn").parentElement.hidden = !k; $("chainTest").textContent = k ? "Neu prüfen" : "Modelle prüfen"; $("chainTest").hidden = Boolean(testing); $("chainStop").hidden = !testing; $("chainBar").hidden = !testing;
    $("model").parentElement.hidden = on;
    if (!testing) $("chainState").textContent = k ? `Geprüft: ${ago(k.at)}. ${on ? "Artemis fragt von oben nach unten, bis ein Modell antwortet." : "Ausgeschaltet, es gilt das Modell oben."}` : "Artemis misst, welche Modelle bei dir am schnellsten und zuverlässigsten antworten, und bildet daraus je eine Kette für Gespräch und Suche. Alle Modelle kommen dran, und jedes, das besteht, wird benutzt. Das dauert ein bis drei Minuten und kostet je Modell höchstens fünf kleine Anfragen aus deinem Limit.";
    const list = (title, key) => {
        const out = [el("h3", "", title)], l = k[key] || [], away = (k.raus && k.raus[key]) || [], ol = el("ol", "chain"); if (l.length) out.push(ol); else out.push(el("p", "hint", key === "suche" && noSearch(k) ? "Google gibt die Internetsuche in deinem kostenlosen Zugang nicht frei. Artemis schlägt stattdessen in der Wikipedia nach. Ändert sich dein Zugang, tippe auf „Neu prüfen“." : "Kein Modell hat bestanden. Artemis nimmt die übliche Reihenfolge."));
        ol.append(...l.map((x) => { const li = el("li"); li.append(el("span", "", x.m.replace(/^gemini-/, "")), el("small", "", `${sec(x.ms)}, ${x.ok} von ${x.n}`)); return li; }));
        if (away.length) { const d = el("details"); d.append(el("summary", "", `Nicht dabei: ${away.length}`), ...away.map((x) => el("p", "hint", `${x.m.replace(/^gemini-/, "")}: ${x.grund}`))); out.push(d); } return out;
    };
    $("chains").replaceChildren(...(k ? [...list("Kette fürs Gespräch", "normal"), ...list("Kette für die Suche", "suche")] : []));
}
$("chainOn").onchange = (e) => run(null, async () => { await setLocal({ ketten: { ...local.ketten, an: e.target.checked } }); chainView(); });
$("chainStop").onclick = () => { if (testing) testing.abort(); };
$("chainTest").onclick = () => run(null, async () => {
    if (testing || !local.apiKey) return; const me = (testing = new AbortController()), cfg = { apiKey: local.apiKey, model: local.model }; let why = "Prüfung abgebrochen. Es bleibt alles, wie es war.";
    // Im Hintergrund hält das iPhone die App an, dann stimmen die Zeiten nicht
    const away = () => { if (document.hidden) { why = "Lass Artemis während der Prüfung offen. Es bleibt alles, wie es war."; me.abort(); } }; document.addEventListener("visibilitychange", away);
    chat.first(); $("chainState").textContent = "Sieht nach, welche Modelle es gibt …"; $("chainBar").value = 0; chainView();
    try {
        const names = candidates(await brains.models("gemini"), usual(cfg)); if (!names.length) throw fail("Gemini nennt gerade keine passenden Modelle.");
        const k = await measure(names, (m, kind) => probe(cfg, m, kind, me.signal), (t, part) => { mind.rest(60000); $("chainState").textContent = t.replace("gemini-", ""); $("chainBar").value = part; });
        if (me.signal.aborted) throw fail(why); if (local.apiKey !== cfg.apiKey) return;
        if (!k.normal.length) throw fail("Gerade hat kein Modell zuverlässig geantwortet, vielleicht ist dein Limit erreicht. Es bleibt alles, wie es war.");
        await setLocal({ ketten: { ...k, an: true } }); toast(`Fertig. Am schnellsten: ${k.normal[0].m.replace(/^gemini-/, "")}`);
    } catch (e) { throw e.abbruch ? fail(why) : e; } finally { me.abort(); document.removeEventListener("visibilitychange", away); testing = null; chainView(); }
});
const saveBrain = (part) => run(null, async () => { await setLocal({ ki: { ...brains.cfg, ...part } }); brainView(); });
async function brainLists() {
    brainView();
    await Promise.all(brainForms.map(async (f) => {
        const k = f.dataset.ki, z = brains.login(k), sel = f.querySelector("select"); if (!z) return;
        const fill = (l) => { const v = (brains.login(k) || z).model; sel.replaceChildren(...[...new Set([v, ...l])].map((m) => new Option(m, m))); sel.value = v; };
        fill([]); if (!navigator.onLine) return;
        try { fill(await brains.models(k)); } catch (e) { if (e.status === 403) await brains.note(k, "schluessel"); }
        // Was noch nie geprüft wurde, wird es jetzt einmal
        if (brains.state(k).art === "neu") await brains.check(k).catch((e) => { if (!e.friendly) console.error(e); });
    }));
}
$("brainForm").onsubmit = (e) => e.preventDefault();
$("brainForm").onchange = (e) => saveBrain({ [e.target.name]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
for (const f of brainForms) {
    const k = f.dataset.ki, key = f.querySelector("[data-key]");
    f.onsubmit = (e) => {
        e.preventDefault();
        run(e.submitter, async () => {
            const fresh = !brains.any; await brains.join(k, key.value.trim()); key.value = "";
            // Bittet den Browser, das Gedächtnis nicht von selbst zu löschen
            if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
            await settings(); const s = brains.state(k).art; toast(s === "gut" ? `${BRAINS[k]} ist richtig eingerichtet` : `Der Schlüssel ist gespeichert. ${BRAINS[k]}: ${WORDS[s]}.`);
            if (!fresh) return; if (!local.gefragt) access().then(() => world.allowed && arrive()); else arrive(); mind.rest(15000);
        });
    };
    f.querySelector("select").onchange = (e) => run(null, async () => { await brains.use(k, e.target.value); brainView(); await brains.check(k); toast(`${BRAINS[k]} nimmt jetzt dieses Modell`); });
    f.querySelector("[data-check]").onclick = (e) => run(e.target, async () => { await brains.check(k); toast(`${BRAINS[k]} antwortet`); });
    f.querySelector("[data-leave]").onclick = (e) => { if (confirm(`Schlüssel für ${BRAINS[k]} von diesem Gerät löschen?`)) run(e.target, async () => { await brains.leave(k); await settings(); }); };
}
$("copyHome").onclick = () => run(null, async () => { try { await navigator.clipboard.writeText(HOME); toast("Kopiert"); } catch (e) { throw fail("Halte den Finger auf die Adresse und kopiere sie von Hand."); } });
for (const k in BACKS) $("lookForm").elements.grund.append(new Option(BACKS[k], k));
for (const k in CLOCKS) $("lookForm").elements.uhr.append(new Option(CLOCKS[k], k));
const saveLook = (o) => run(null, async () => { await setLocal({ optik: { ...look(), vorher: (local.optik || {}).vorher || null, ...o, stand: 2 } }); applyLook(); lookView(); home.draw(); });
// Eine Vorlage stellt alles zusammen ein. Das bisherige Aussehen bleibt für „Zurück“ gemerkt.
const styled = (k) => ({ ...unlook(look()), palette: null, ...PRESETS[k].set, motive: { ...unlook(look()).motive, mix: PRESETS[k].kinds.length ? Object.fromEntries(KINDS.filter((x) => !PRESETS[k].kinds.includes(x)).map((x) => [x, 0])) : {} }, vorher: look() });
for (const k in PRESETS) {
    const x = PRESETS[k].set, b = el("button"), card = el("div", `mini g-${x.grund}`), time = el("b", "", "12:45"); b.type = "button"; b.dataset.wert = k;
    card.style.setProperty("--accent", paintOf(x.farbe)); time.style.fontFamily = `"Z ${FONTS[x.schrift]}"`; card.append(time, el("i", "orb")); b.append(card, el("span", "", PRESETS[k].name)); b.onclick = () => saveLook(styled(k)); $("presets").append(b);
}
// Fertige Looks. Sie merken sich, was vorher galt, und geben es unter „Eigene Wahl“ zurück.
const putOn = async (k) => { const lib = await pictures.load(); await saveLook(k ? wear(look(), k, lib.MOTIFS) : unlook(look())); };
async function lookTiles() {
    const lib = await pictures.load(), box = $("looks"); if (box.children.length) return;
    for (const k of ["", ...Object.keys(LOOKS)]) {
        const l = LOOKS[k], b = el("button"), p = el("i", "pic"); b.type = "button"; b.dataset.wert = k; if (!l) p.append(el("i", "orb"));
        else { for (const [t, v] of Object.entries(tones(k))) p.style.setProperty(t === "blau" ? "--accent" : "--p-" + t, v); p.innerHTML = lib.motif(l.zeigt, l.stil); }
        const dots = el("span", "punkte"); for (const f of l ? l.farben : []) { const i = el("i"); i.style.background = f; dots.append(i); } b.append(p, el("span", "", l ? l.name : "Eigene Wahl"), dots); b.onclick = () => run(null, () => putOn(k)); box.append(b);
    }
    lookView();
}
$("looksBox").ontoggle = () => { if ($("looksBox").open) run(null, lookTiles); };
$("lookBack").onclick = () => saveLook({ ...local.optik.vorher, vorher: null });
for (const k in SIZES) { const [n, groesse, text, symbol] = SIZES[k], b = el("button", "", n); b.type = "button"; b.dataset.wert = k; b.onclick = () => saveLook({ groesse, text, symbol }); $("sizes").append(b); }
for (const k in SHOWN) $("lookForm").elements.bild.append(new Option(SHOWN[k], k));
$("motifBox").ontoggle = () => { if ($("motifBox").open) run(null, motifList); };
for (const k in COLORS) { const b = el("button"); b.type = "button"; b.dataset.color = k; b.style.background = COLORS[k]; b.setAttribute("aria-label", "Farbe " + ({ tuerkis: "Türkis" }[k] || k)); b.onclick = () => saveLook({ farbe: k }); $("colors").append(b); }
for (const [box, list, key] of [["fonts", FONTS, "schrift"], ["symbols", SYMBOLS, "zeichen"], ["signStyles", Object.fromEntries(Object.entries(STILE).map(([k, x]) => [k, x.name])), "zeichenStil"]]) for (const k in list) {
    const b = el("button"), top = key === "schrift" ? el("b", "", "12:45") : el("i", "orb"); if (key === "schrift") top.style.fontFamily = `"Z ${list[k]}"`;
    b.type = "button"; b.dataset.wert = k; b.append(top, el("span", "", list[k])); b.onclick = () => saveLook({ [key]: k }); $(box).append(b);
}
for (const k in PARTS) { const l = el("label", "switch", PARTS[k]), i = el("input"); i.type = "checkbox"; i.dataset.teil = k; l.append(i); $("modules").append(l); }
$("lookForm").onchange = (e) => { const t = e.target; saveLook(t.name === "passend" ? { motive: { ...look().motive, passend: t.checked } } : t.dataset.teil ? { zeigen: { ...look().zeigen, [t.dataset.teil]: t.checked } } : t.name === "eigen" ? { farbe: t.value } : t.name === "ueberall" ? { ueberall: t.checked } : { [t.name]: t.value }); };
$("stopForm").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => {
    const list = (await transit.find($("stopText").value.trim())).filter((x) => x.id).slice(0, 6); if (!list.length) throw fail("Keine Haltestelle gefunden. Schreib den Ort dazu.");
    $("stopList").replaceChildren(...list.map((x) => { const b = el("button", "", x.ort && !x.name.includes(x.ort) ? `${x.name}, ${x.ort}` : x.name); b.type = "button"; b.onclick = () => run(b, async () => { await setLocal({ halt: { id: x.id, name: x.name, lat: x.lat, lon: x.lon } }); $("stopText").value = ""; $("stopList").replaceChildren(); home.data = {}; worldView(); }); return b; }));
}); };
$("stopOff").onclick = (e) => run(e.target, async () => { await setLocal({ halt: null }); home.data = {}; worldView(); });
$("voiceForm").onchange = () => run(null, async () => { const f = $("voiceForm").elements; await setLocal({ sprache: { lesen: f.lesen.value, stimme: f.stimme.value, tempo: Number(f.tempo.value) || 1, weiter: f.weiter.checked } }); loudView(); });
$("lookForm").onsubmit = $("voiceForm").onsubmit = (e) => e.preventDefault();
$("voiceTest").onclick = () => run(null, () => { if (voice.state === "spricht") { if (voice.stop) voice.stop(); return; } voice.unlock(); return speakUp(`Hallo, ich bin ${soul.soul.name}. So klinge ich.`); });
if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", () => { if (current() === "settings") lookView(); });
$("weatherOn").onclick = (e) => run(e.target, async () => { await world.startWeather(); worldView(); toast("Das Wetter ist da"); });
$("weatherOff").onclick = (e) => run(e.target, async () => { await setLocal({ wetter: null }); worldView(); });
$("calOn").onclick = (e) => run(e.target, () => login(local.drive.client, false, { kal: true, schreib: true }));
$("calWrite").onclick = (e) => run(e.target, () => login(local.drive.client, false, { kal: true, schreib: true }));
$("calOff").onclick = (e) => run(e.target, async () => { await setLocal({ kalender: null, terminOffen: [], terminNeu: [], drive: { ...local.drive, kal: false, schreib: false } }); worldView(); });
// Der Code wird beim Aufklappen geladen, denn kopieren darf das iPhone nur direkt beim Tippen
let widgetCode = "";
$("widgetHelp").ontoggle = () => { if ($("widgetHelp").open && !widgetCode) run(null, async () => { const r = await fetch("widget/Artemis.js"); if (!r.ok) throw fail("Der Widget-Code war nicht zu laden."); widgetCode = await r.text(); }); };
$("copyWidget").onclick = () => run(null, async () => { if (!widgetCode) throw fail("Einen Moment, der Code lädt noch."); try { await navigator.clipboard.writeText(widgetCode); } catch (e) { throw fail("Das Kopieren hat nicht geklappt."); } toast("Kopiert. Jetzt in Scriptable einfügen."); });
$("sendWidget").onclick = () => run(null, async () => {
    const g = showable(state.data).slice(-8).reverse().map((x) => (x.text.length > 220 ? x.text.slice(0, 219) + "…" : x.text)); if (!g.length) throw fail("Es gibt noch keine Gedanken.");
    location.href = "scriptable:///run/Artemis?" + ["gedanken=" + encodeURIComponent(JSON.stringify(g)), "name=" + encodeURIComponent(soul.soul.name)].join("&");
    // Ob Scriptable fehlt, verrät das iPhone nicht. Bleibt Artemis sichtbar, helfen die Schritte weiter.
    setTimeout(() => { if (document.hidden) return; $("widgetHelp").open = true; toast("Meldet das iPhone eine ungültige Adresse? Dann fehlt Scriptable. Die Schritte stehen unter Einrichten."); }, 1500);
});
$("driveForm").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { const c = $("client").value.trim(); if (!drive.validClient(c)) throw fail("Eine Client-ID endet auf „.apps.googleusercontent.com“."); await login(c, false); }); };
$("driveNow").onclick = (e) => run(e.target, async () => { if (!drive.linked(local.drive)) return login(local.drive.client, true); await sync(); await world.calendar(true); worldView(); toast("Mit Google Drive abgeglichen"); });
$("driveOff").onclick = (e) => { if (confirm("Verbindung zu Google Drive trennen? Die Datei dort bleibt erhalten.")) run(e.target, async () => { const d = local.drive; await setLocal({ drive: { client: d.client }, haus: null, kalender: null, terminOffen: [], terminNeu: [] }); driveError = ""; driveView(); worldView(); await drive.revoke(d); }); };
// Gibt eine Datei heraus: auf dem Handy über „Teilen“, sonst als Download. Falsch, wenn abgebrochen wurde.
async function hand(name, inhalt) {
    return give(new File([JSON.stringify(inhalt)], `${name}-${new Date().toLocaleDateString("sv-SE")}.json`, { type: "application/json" }));
}
async function give(file, more = [], text = {}) {
    const files = [file, ...more], o = { files, ...text };
    if (matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({ files })) { try { await navigator.share(o); return true; } catch (x) { if (x.name === "AbortError") return false; if (x.name !== "NotAllowedError") throw x; } }
    for (const f of files) { const a = el("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } return true;
}
const saved = async (job) => { const stand = Math.max(changedAt(state.data), innerAt(state.data)); if (await job()) await setLocal({ sicherung: Date.now(), stand }); };
$("backup").onclick = (e) => run(e.target, () => saved(() => hand("Artemis-Sicherung", state.data)));
// Sicherungen auf dem Gerät selbst: schnell gemacht und schnell zurückgeholt
const keepSafe = async (warum) => { const l = await changeSaves((x) => [...x, { id: id(), at: Date.now(), warum, daten: state.data }]); await setLocal({ sicherungAt: Date.now() }); if (current() === "settings") await savesView(); return l.length; };
async function savesView() {
    const l = await loadSaves(); $("saves").replaceChildren(...l.slice().reverse().map((s) => {
        const d = s.daten, i = el("div", "item"), a = el("div", "acts"), back = el("button", "", "Zurückspielen"), off = el("button", "", "Löschen"); back.type = off.type = "button";
        back.onclick = () => { if (confirm("Diesen Stand zurückspielen? Gelöschtes und Geändertes kommt zurück, Neues bleibt. Der jetzige Stand wird vorher gesichert.")) run(back, async () => { await changeSaves((x) => [...x, { id: id(), at: Date.now(), warum: "Vor dem Zurückspielen", daten: state.data }]); const n = revive(state.data, d); soulDirty = false; await save(); applyLook(); redraw(); await savesView(); toast(n ? `Zurückgespielt, ${n === 1 ? "ein Eintrag" : n + " Einträge"} wiederhergestellt` : "Zurückgespielt"); }); };
        off.onclick = () => { if (confirm("Diese Sicherung löschen?")) run(off, async () => { await changeSaves((x) => x.filter((y) => y.id !== s.id)); await savesView(); }); };
        a.append(back, off); i.append(el("p", "", new Date(s.at).toLocaleString("de-DE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })), el("small", "", `${s.warum}. ${d.erinnerungen.length} Erinnerungen, ${d.gedanken.length} Gedanken, ${(d.eigene || []).length} eigene Symbole`), a); return i;
    })); if (!l.length) $("saves").append(el("p", "hint", "Noch keine Sicherung auf diesem Gerät."));
}
$("saveHere").onclick = (e) => run(e.currentTarget, async () => { await keepSafe("Von Hand gesichert"); toast("Auf diesem Gerät gesichert"); });
$("savesBox").ontoggle = () => { if ($("savesBox").open) run(null, savesView); };
// Fragt nach dem Passwort und schließt erst, wenn job(passwort) geklappt hat
function word(title, text, go, job) {
    $("safeTitle").textContent = title; $("safeText").textContent = text; $("safeGo").textContent = go; $("safeError").textContent = ""; $("safeWord").value = ""; $("safe").showModal();
    $("safeForm").onsubmit = async (e) => {
        e.preventDefault(); $("safeGo").disabled = true; $("safeError").textContent = "";
        try { const next = await job($("safeWord").value); $("safe").close(); if (next) await run(null, next); }
        catch (x) { if (!x.friendly) console.error(x); $("safeError").textContent = x.friendly ? x.message : "Das hat nicht geklappt."; }
        finally { $("safeGo").disabled = false; }
    };
}
$("safeNo").onclick = () => $("safe").close(); $("safe").onclose = () => { $("safeWord").value = ""; };
$("moveOut").onclick = () => word("Umzugsdatei speichern", "Denk dir ein Passwort mit mindestens 8 Zeichen aus und merk es dir gut. Ohne das Passwort lässt sich die Datei nicht mehr öffnen.", "Speichern", async (w) => { const x = await lock(pack(local, state.data), w); return () => saved(() => hand("Artemis-Umzug", x)); });
$("moveIn").onclick = $("moveIn2").onclick = () => $("file").click();
const moveIn = (x) => word("Umzugsdatei laden", "Gib das Passwort ein, das du beim Speichern gewählt hast. Dein Gedächtnis hier bleibt erhalten und wird ergänzt.", "Laden", async (w) => {
    const { teil, daten } = unpack(await unlock(x, w), local);
    await setLocal(teil); state.data = merge(state.data, daten); soulDirty = false; await save();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    applyLook(); redraw(); await settings(); toast("Alles übernommen");
    if (teil.drive) return async () => { if (confirm("Alles übernommen. Jetzt mit Google Drive verbinden? Google fragt vielleicht einmal nach deinem Konto.")) await login(teil.drive.client, true); };
});
$("restore").onclick = () => $("file").click();
$("file").onchange = (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (f) run($("restore"), async () => {
        let raw = null; try { raw = JSON.parse(await f.text()); } catch (x) {}
        if (isSafe(raw)) return moveIn(raw);
        if (!raw || !raw.seele || !Array.isArray(raw.gespraech)) throw fail("Das ist keine Datei von Artemis.");
        const b = normalize(raw);
        if (!confirm(`Sicherung einspielen? Sie enthält ${b.erinnerungen.length} Erinnerungen und ${b.gespraech.length} Nachrichten. Dein Gedächtnis hier bleibt erhalten, die Seele kommt aus der Sicherung.`)) return;
        // Bewusst zurückgeholt: Was die Sicherung enthält, gilt nicht mehr als gelöscht
        for (const m of LISTS.flatMap((k) => b[k])) while (state.data.weg[m.id]) m.id = (m.id.slice(0, 30) + Math.random().toString(36).slice(2, 8));
        const cut = Date.parse(state.data.geleert); if (cut > 0) b.gespraech.forEach((m, i) => { if (Date.parse(m.at) <= cut) m.at = new Date(cut + 1 + i).toISOString(); });
        b.weg = {}; b.geleert = normalize(null).geleert; b.seele.at = new Date().toISOString();
        state.data = merge(state.data, b); soulDirty = false; await save(); applyLook(); redraw(); toast("Sicherung eingespielt");
    });
};
$("clear").onclick = (e) => { if (confirm("Den ganzen Gesprächsverlauf löschen? Das Gedächtnis bleibt.")) run(e.target, async () => { await chat.clear(); paint(); toast("Gespräch gelöscht"); }); };
for (const b of document.querySelectorAll("[data-view]")) b.onclick = () => show(b.dataset.view);
document.addEventListener("visibilitychange", () => { if (document.hidden) { eye.close(); helpers.halt(); helpers.draw(true); lied.tick(); lied.write(); player.away(); if (voice.stop) voice.stop(true); return; } player.back(); beats.once(); run(null, async () => { state.data = merge(state.data, await loadData()); redraw(); inner.awake(); if (!chat.busy) await autoSync(); refresh(); if ($("access").open) return; arrive(); mind.rest(20000); await urge.greet(); }); });
addEventListener("online", autoSync);

(async function start() {
    try { state.data = await loadData(); local = await changeLocal({}); }
    catch (e) { console.error(e); toast("Artemis kann auf diesem Gerät nichts speichern. Ist der private Modus an?"); }
    // Einmalig auf die schlichte Startseite umstellen, danach gilt wieder die eigene Wahl
    if (local.optik && !local.optik.stand) await setLocal({ optik: { ...local.optik, grund: "flecken", uhr: "schlicht", stand: 1 } });
    if (local.optik && local.optik.stand === 1) await setLocal({ optik: { ...local.optik, zeichen: OLD[local.optik.zeichen] || local.optik.zeichen, stand: 2 } });
    mind.quiet = Math.min(Number(local.denkPause) || 0, Date.now() + 1800000);
    applyLook(); loudView(); $("app").hidden = false;
    const page = new URLSearchParams(location.search).get("seite");
    // Einladung in den gemeinsamen Haushalt oder zurück von Googles Dateiauswahl
    const back = [location.search, location.hash], call = readInvite(location.hash), pick = local.hausWahl && readPick(...back, local.hausWahl.state);
    if (call || pick) { history.replaceState(null, "", HOME); if (call && !(local.haus && local.haus.id === call.id)) await setLocal({ hausEin: call }); }
    if (location.search && !location.hash) history.replaceState(null, "", HOME);
    $("keyForm").parentElement.open = !local.apiKey;
    show(!brains.any ? "settings" : ["chat", "helpers", "inner", "music", "games"].includes(page) ? page : "home");
    if (call || pick) { household(); if (pick) await run(null, () => together.returned(...back)); helpers.draw(true); }
    setInterval(() => { if (voice.state) home.level(voice.state === "spricht" ? 0.35 + 0.3 * Math.abs(Math.sin(Date.now() / 260)) : voice.level); }, 100);
    setTimeout(warm, 1500);
    if (location.hash) await returned(); else await autoSync();
    run(null, () => helpers.agents.tick(false)); run(null, () => helpers.recalls.tick()); run(null, () => helpers.shop.tick());
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
    // Erst nach dem Abgleich, damit nichts doppelt gedacht wird
    setInterval(() => { mind.tick(); inner.clock(); refresh(); run(null, () => regeln.tick()); run(null, () => helpers.agents.tick(idle())); if (!document.hidden) { run(null, () => helpers.recalls.tick()); run(null, () => helpers.shop.tick()); } }, 60000);
    refresh();
    const later = brains.any && !local.gefragt && (await access(), !world.allowed);
    // Erst der Ort, dann meldet es sich: So weiß es, wo ihr seid
    if (!later) await Promise.race([arrive(), new Promise((ok) => setTimeout(ok, 8000))]);
    mind.rest(18000); setTimeout(() => mind.tick(), 20000); await urge.greet();
})();
