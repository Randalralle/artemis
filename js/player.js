// Musik wie auf dem Spiegel: Lieder und Playlists über den YouTube-Player, Radio über den Browser, mit Warteschlange und Zufall
import { wav } from "./voice.js";
const YT = "https://www.youtube-nocookie.com", NS = "http://www.w3.org/2000/svg", COLORS = ["#f28bb8", "#c5a3f5", "#8ab4f8", "#78d9c6"];
const ICON = { play: "M8 5l11 7-11 7z", pause: "M8 5v14M16 5v14", next: "M6 5l9 7-9 7zM18 5v14", prev: "M18 5l-9 7 9 7zM6 5v14", mix: "M4 7h3l9 10h4M4 17h3l2.5-2.8M13.5 9.8L16 7h4M18 4.5L20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5", herz: "M12 20C4 14 3 10.5 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5c0 2-1 5.5-9 11.5z", close: "M6 6l12 12M18 6L6 18" };
const clock = (s) => (s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
export const same = (a, b) => Boolean(a && b) && a.art === b.art && (a.list || a.id || a.url) === (b.list || b.id || b.url);

export class Player {
    // tools: { $, el, toast, cfg() gemerkte Musik, keep(teil), help(lied) wenn nichts spielt }
    constructor(tools) {
        Object.assign(this, tools, { queue: [], pos: 0, playing: false, mix: false, open: false, skipped: 0, halted: 0, left: 0, log: [], time: 0, length: 0 });
        const { $ } = this;
        this.audio = new Audio(); this.audio.preload = "none";
        this.audio.onplaying = () => this.set(true); this.audio.onpause = () => this.set(false);
        this.audio.onerror = () => { if (this.now && this.now.art === "radio") this.broken(); };
        const keys = { mix: ["Zufällige Wiedergabe", () => { this.mix = !this.mix; if (this.now && this.now.art === "liste") this.send("setShuffle", [this.mix]); this.draw(); }], prev: ["Vorheriger Titel", () => this.step(-1)], play: ["Abspielen", () => this.toggle()], next: ["Nächster Titel", () => this.step(1)], herz: ["Als Lieblingslied merken", () => this.heart()], close: ["Musik beenden", () => this.stop()] };
        for (const [box, list] of [["musicKeys", ["mix", "prev", "play", "next", "herz"]], ["playerKeys", ["play", "next", "close"]]]) for (const k of list) { const b = this.el("button"); b.type = "button"; b.dataset.do = k; b.setAttribute("aria-label", keys[k][0]); b.append(this.icon(k)); b.onclick = keys[k][1]; $(box).append(b); }
        $("queueToggle").onclick = () => { this.open = !this.open; this.draw(); };
        $("videoShow").onclick = () => this.video(!document.body.classList.contains("mitvideo"));
        // Jedes erste Tippen irgendwo in der App gibt den Player für später frei, auch für Lieder auf Zuruf
        document.addEventListener("click", () => { this.prime(); this.quiet(); }, true);
        // Ausschläge rund um den Kreis, dazu drei Ringe, die nach außen wandern
        for (let k = 0; k < 48; k++) { const i = this.el("i"), b = this.el("b"); i.style.transform = `rotate(${k * 7.5}deg)`; b.style.background = COLORS[Math.floor(k / 6) % 4]; b.style.animationDuration = `${(0.7 + ((k * 37) % 11) / 10).toFixed(1)}s`; b.style.animationDelay = `-${(((k * 53) % 29) / 10).toFixed(1)}s`; i.append(b); $("musicBars").append(i); }
        for (let k = 0; k < 3; k++) { const u = this.el("u"); u.style.borderColor = COLORS[k]; u.style.animationDelay = `-${k * 2.4}s`; $("musicBars").append(u); }
        // Auf den Ring tippen springt im Lied
        $("musicRing").onclick = (e) => { if (!this.length || this.now.art === "radio") return; const r = $("musicRing").getBoundingClientRect(), a = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY); this.send("seekTo", [((a + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * this.length, true]); };
        // Der YouTube-Player meldet sich über Nachrichten, ganz ohne fremdes Skript in dieser Seite
        addEventListener("message", (e) => {
            if (e.origin !== YT || !this.frame || e.source !== this.frame.contentWindow) return;
            let m; try { m = JSON.parse(e.data); } catch (x) { return; }
            clearInterval(this.knock);
            // Erst jetzt nimmt der Player Befehle an
            if (!this.heard) { this.heard = true; if (this.due) { const f = this.due; this.due = null; f(); } }
            if (m.event === "onError") this.cued = "";
            // Angespielt ist angespielt, mehr braucht es nicht
            if (this.priming && !this.now && (m.event === "onStateChange" ? m.info : m.info && m.info.playerState) === 1) return this.primeEnd();
            if (!this.now || this.now.art === "radio") return;
            if (m.event === "onError") return this.broken();
            const i = m.info && typeof m.info === "object" ? m.info : {}, s = m.event === "onStateChange" ? m.info : i.playerState, d = i.videoData;
            if (Number.isFinite(i.duration)) this.length = i.duration;
            if (Number.isFinite(i.currentTime)) { this.time = i.currentTime; this.progress(); }
            // Die richtigen Namen kennt nur YouTube selbst
            if (d && d.title && this.now && (this.now.art === "liste" || d.video_id === this.now.id)) { const wer = String(d.author || "").replace(/ - Topic$/, ""); if (this.shown !== d.title + wer) { this.shown = d.title + wer; this.now.echt = { id: d.video_id, titel: d.title.slice(0, 100), wer: wer.slice(0, 80) }; if (this.now.art === "lied") Object.assign(this.now, this.now.echt); this.meta(); this.draw(); } }
            if (s !== undefined && s !== this.last) { this.last = s; this.note("Player meldet: " + ({ "-1": "nicht gestartet", 0: "Ende", 1: "läuft", 2: "Pause", 3: "lädt", 5: "bereit" }[s] || s)); }
            if (s === 1 && document.hidden) this.release();
            if (s === 1) this.set(true); if (s === 2) { const soon = this.playing && !this.hushed && !document.hidden && Date.now() - this.since < 1200 && !this.asked; if (this.playing) this.halted = Date.now(); this.set(false); if (this.ran && document.hidden && !this.asked) { this.hold(); this.push(); } if (soon) this.waiting(true); }
            if (s === 0 && this.now && this.now.art === "lied" && this.ended !== this.now.id) { this.ended = this.now.id; this.step(1, true); }
        });
        if (navigator.mediaSession) for (const [k, f] of [["play", () => this.toggle(true)], ["pause", () => this.toggle(false)], ["nexttrack", () => this.step(1)], ["previoustrack", () => this.step(-1)]]) try { navigator.mediaSession.setActionHandler(k, f); } catch (e) { /* kennt nicht jeder Browser */ }
    }
    icon(k) { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", ICON[k]); s.append(p); return s; }
    get now() { return this.queue[this.pos]; }
    get title() { const n = this.now; return n ? n.echt || n : null; }
    set(on) {
        if (!this.now) return;
        // Beginnt ein Lied, während noch gesprochen wird, wartet es
        if (on && this.hushed) { this.paused = true; this.toggle(false); return; }
        if (on) { this.waiting(false); this.skipped = 0; this.now.gut = true; this.remember(); }
        if (this.playing === on) return;
        if (on) this.since = Date.now();
        this.playing = on; this.draw();
    }
    // Zuletzt gehört: nur, was wirklich lief
    remember() {
        const n = this.now, t = this.title, x = n.art === "radio" ? { art: "radio", titel: n.titel, wer: n.wer, url: n.url } : n.art === "liste" ? { art: "liste", titel: n.titel, wer: n.wer, list: n.list, ...(n.id ? { id: n.id } : {}) } : { art: "lied", id: n.id, titel: t.titel, wer: t.wer };
        const old = this.cfg().zuletzt; if (JSON.stringify(old[0]) !== JSON.stringify(x)) this.keep({ zuletzt: [x, ...old.filter((o) => !same(o, x))].slice(0, 30) });
    }
    heart() {
        const n = this.now; if (!n) return;
        const t = this.title, x = n.art === "radio" ? { art: "radio", titel: n.titel, wer: n.wer, url: n.url } : { art: "lied", id: t.id, titel: t.titel, wer: t.wer }; if (!x.url && !x.id) return;
        const l = this.cfg().herz, has = l.some((o) => same(o, x)); this.keep({ herz: has ? l.filter((o) => !same(o, x)) : [x, ...l].slice(0, 200) }); this.draw();
    }
    meta() { const t = this.title; if (navigator.mediaSession && window.MediaMetadata && t) navigator.mediaSession.metadata = new MediaMetadata({ title: t.titel, artist: t.wer }); }

    start(list, at = 0) { this.queue = list.slice(0, 200).map((x) => ({ ...x })); this.pos = at; this.skipped = 0; this.load(); this.started(); }
    load() {
        const n = this.now;
        this.audio.pause(); this.playing = false; this.ended = this.shown = ""; this.time = this.length = 0; this.waiting(false); this.due = null; this.asked = false;
        if (n.art === "radio") { this.cued = ""; this.send("stopVideo"); this.audio.src = n.url; this.audio.play().catch(() => this.draw()); }
        else {
            this.audio.removeAttribute("src");
            // Derselbe Rahmen bleibt stehen, dann darf das iPhone das nächste Lied von selbst starten
            const go = () => {
                if (n.art === "liste") this.send("loadPlaylist", [{ list: n.list, listType: "playlist", index: n.ab || 0 }]); else if (this.cued !== n.id) this.send("loadVideoById", [n.id]);
                // Noch im selben Tippen, das gibt den Ton auf dem iPhone frei
                this.cued = ""; this.priming = false; this.send("playVideo"); this.send("unMute");
            };
            if (!this.frame) this.embed(n, true); else if (this.heard) go(); else this.due = go;
            // Startet nichts, verlangt das iPhone ein Tippen. Der große Knopf leuchtet dann.
            this.wait = setTimeout(() => { if (this.now === n && !this.playing && !this.hushed) this.waiting(true); }, 4000);
        }
        this.meta(); this.draw(); this.progress();
    }
    embed(n, start) {
        const f = this.frame = document.createElement("iframe"), q = new URLSearchParams({ enablejsapi: "1", autoplay: start ? "1" : "0", playsinline: "1", rel: "0", origin: location.origin });
        if (n.art === "liste") q.set("list", n.list);
        this.heard = false; this.cued = !start && n.art === "lied" ? n.id : ""; f.title = "YouTube"; f.tabIndex = -1; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin"; f.src = `${YT}/embed/${n.id || "videoseries"}?${q}`;
        f.onload = () => { const hello = () => { if (this.frame !== f) return clearInterval(this.knock); f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), YT); for (const x of ["onStateChange", "onError"]) this.send("addEventListener", [x]); }; clearInterval(this.knock); this.knock = setInterval(hello, 400); hello(); };
        this.$("video").replaceChildren(f);
    }
    // Lädt den Player schon vor dem ersten Tippen. Nur dann zählt das Tippen auf ein Lied für das iPhone als Start.
    warm(n) {
        if (!n || n.art === "radio" || this.now || !navigator.onLine) return;
        if (!this.frame) this.embed(n, false); else if (this.heard && n.art === "lied" && this.cued !== n.id) { this.cued = n.id; this.send("cueVideoById", [n.id]); }
    }
    waiting(on) { clearTimeout(this.wait); document.body.classList.toggle("wartet", on); if (on) this.toast("Tippe auf Abspielen, dann geht es los."); }
    // Das iPhone erlaubt Ton erst, wenn der Player einmal beim Tippen lief: stumm anspielen und gleich wieder anhalten
    prime() {
        if (this.primed || !this.frame || !this.heard || !this.cued || this.now) return;
        this.primed = this.priming = true; this.send("mute"); this.send("playVideo");
        setTimeout(() => this.primeEnd(), 5000);
    }
    // Der lautlose Ton wird beim ersten Tippen stumm freigegeben
    quiet() {
        if (this.still) return;
        const s = this.still = new Audio(URL.createObjectURL(new Blob([wav(new Float32Array(32000).map((x, i) => (i % 2 ? 1 : -1) * 0.00004))], { type: "audio/wav" }))); s.loop = true; s.muted = true;
        s.play().then(() => { s.pause(); s.muted = false; }).catch(() => { this.still = null; });
    }
    primeEnd() { if (!this.priming) return; this.priming = false; this.cued = ""; this.send("pauseVideo"); this.send("unMute"); }
    video(on) { document.body.classList.toggle("mitvideo", on); const b = this.$("videoShow"); b.setAttribute("aria-pressed", on); b.textContent = on ? "Video verbergen" : "Video zeigen"; }
    send(func, args = []) { if (this.frame) this.frame.contentWindow.postMessage(JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" }), YT); }
    toggle(on = !this.playing) {
        if (!this.now) return;
        this.asked = !on;
        if (this.now.art === "radio") { if (on) { this.audio.src = this.now.url; this.audio.play().catch(() => this.toast("Der Sender lässt sich nicht starten.")); } else this.audio.pause(); }
        else this.send(on ? "playVideo" : "pauseVideo");
    }
    step(n, own) {
        if (!this.now) return;
        if (this.now.art === "liste") return this.send(n > 0 ? "nextVideo" : "previousVideo");
        // Zurück springt erst an den Anfang des Lieds, wie auf dem Spiegel
        if (n < 0 && this.time > 5 && this.now.art === "lied") return this.send("seekTo", [0, true]);
        if (this.mix && n > 0 && this.queue.length > 1) { let i; do i = Math.floor(Math.random() * this.queue.length); while (i === this.pos); this.pos = i; }
        else if (n > 0 && this.pos === this.queue.length - 1 && this.now.art === "lied") {
            if (!this.now.gut) { if (this.queue.length > 1) { this.pos = 0; this.load(); } return; }
            // Am Ende der Liste geht es mit Ähnlichem weiter
            const l = this.now; this.queue.push({ art: "liste", list: "RD" + l.id, id: l.id, ab: 1, titel: "Ähnliches", wer: "Mix zu " + l.titel }); this.pos++;
        } else if (this.queue.length < 2) return;
        else this.pos = (this.pos + n + this.queue.length) % this.queue.length;
        this.load();
    }
    // Gibt es ein Lied nicht oder ist es gesperrt, fliegt es aus der Liste
    broken() {
        const n = this.now; if (!n) return;
        if (n.art === "liste") { if (++this.skipped < 4) return this.send("nextVideo"); }
        else { this.queue.splice(this.pos, 1); if (this.queue.length) { this.pos %= this.queue.length; return this.load(); } }
        this.stop(); this.help(n);
    }
    stop() { this.waiting(false); this.due = null; this.cued = ""; this.send("stopVideo"); this.audio.pause(); this.audio.removeAttribute("src"); this.queue = []; this.pos = 0; this.open = false; this.paused = false; this.playing = false; this.time = this.length = 0; this.video(false); this.draw(); this.progress(); }
    // Minimiert hält das iPhone Videos an. Artemis stößt das Lied dann wieder an. Ein lautloser Ton hält die App so lange wach.
    away() {
        this.log = []; this.left = Date.now(); this.note("minimiert, " + (this.playing ? "Lied lief noch" : "Lied stand schon"));
        if (!this.now || this.now.art === "radio" || this.asked || this.hushed || !(this.playing || Date.now() - this.halted < 1500)) return;
        this.ran = true; if (!this.playing) this.hold();
        for (const t of [0, 100, 300, 700, 1200, 2000, 3000, 5000, 8000, 12000]) setTimeout(() => { if (this.ran && document.hidden && !this.asked && !this.playing) this.push(); }, t);
        setTimeout(() => this.release(), 15000);
    }
    push() { this.note("Lied angestoßen"); this.send("playVideo"); }
    hold() { if (this.still && this.still.paused) this.still.play().then(() => this.note("wach gehalten"), (e) => this.note("Wachhalten verboten: " + e.name)); }
    release() { if (this.still) this.still.pause(); }
    note(text) { if (this.left && this.log.length < 60) this.log.push(`${((Date.now() - this.left) / 1000).toFixed(1)} s: ${text}`); }
    // Hat das nicht gereicht, geht es beim Zurückkommen weiter
    back() { this.note("zurück, " + (this.playing ? "Lied läuft" : "Lied steht")); this.left = 0; this.release(); if (this.ran) setTimeout(() => { if (this.now && !this.playing && !this.asked) this.toggle(true); }, 300); this.ran = false; }
    // Pause, solange gesprochen wird
    hush(on) {
        this.hushed = Math.max(0, (this.hushed || 0) + (on ? 1 : -1));
        if (on && this.playing) { this.paused = true; this.toggle(false); } else if (!this.hushed && this.paused) { this.paused = false; this.toggle(true); }
    }
    // Das iPhone lässt Ton später nur von selbst starten, wenn er einmal beim Tippen lief
    unlock() { if (this.now || this.ready) return; this.ready = true; this.audio.src = URL.createObjectURL(new Blob([wav(new Float32Array(800))], { type: "audio/wav" })); this.audio.play().then(() => { if (!this.now) this.audio.pause(); }).catch(() => {}); }

    progress() {
        const live = this.now && this.now.art === "radio", p = !live && this.length ? Math.min(100, (this.time / this.length) * 100) : 0;
        this.$("musicArc").setAttribute("stroke-dasharray", `${p.toFixed(2)} 100`); this.$("musicTime").textContent = live ? "Radio" : clock(this.time); this.$("musicTotal").textContent = !live && this.length ? "von " + clock(this.length) : "";
    }
    draw() {
        const { $, el } = this, n = this.now, t = this.title, fav = n && this.cfg().herz.some((o) => (n.art === "radio" ? o.url === n.url : o.id && o.id === t.id));
        $("videoShow").hidden = !n || n.art === "radio"; document.body.classList.toggle("spielt", this.playing);
        $("musicTitle").textContent = $("playerTitle").textContent = t ? t.titel : "Kein Titel aktiv"; $("musicWho").textContent = $("playerWho").textContent = t ? t.wer || (n.art === "radio" ? "Radio" : "") : "Such dir unten etwas aus";
        for (const b of document.querySelectorAll("[data-do]")) {
            const k = b.dataset.do; b.disabled = !n && k !== "mix";
            if (k === "play") { b.replaceChildren(this.icon(this.playing ? "pause" : "play")); b.setAttribute("aria-label", this.playing ? "Pause" : "Abspielen"); }
            if (k === "mix") b.setAttribute("aria-pressed", this.mix); if (k === "herz") b.setAttribute("aria-pressed", Boolean(fav));
        }
        const q = this.queue; $("queueToggle").hidden = q.length < 2; $("queueToggle").setAttribute("aria-expanded", this.open); $("queueToggle").textContent = `Als Nächstes (${Math.max(0, q.length - 1)})`;
        $("queueList").hidden = !this.open || q.length < 2; $("queueList").replaceChildren(...q.map((x, i) => rowOf(el, x, () => { this.pos = i; this.load(); }, i === this.pos)));
        this.changed();
    }
}
// Eine Zeile mit Titel und Interpret, wahlweise mit einem Knopf zum Entfernen
export function rowOf(el, x, play, now, drop) {
    const li = el("li"), b = el("button", "", x.titel); b.type = "button"; if (now) b.setAttribute("aria-current", "true"); if (x.wer) b.append(el("small", "", x.wer)); b.onclick = play; li.append(b);
    if (drop) { const d = el("button", "drop", "Entfernen"); d.type = "button"; d.setAttribute("aria-label", `Entfernen: ${x.titel}`); d.onclick = drop; li.append(d); }
    return li;
}
