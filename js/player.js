// Musik: Radio über den Browser, einzelne Lieder über den offiziellen YouTube-Player, mit Warteschlange wie auf dem Spiegel
import { wav } from "./voice.js";
const YT = "https://www.youtube-nocookie.com";
const ICON = { play: "M8 5l11 7-11 7z", pause: "M8 5v14M16 5v14", next: "M6 5l9 7-9 7zM18 5v14", prev: "M18 5l-9 7 9 7zM6 5v14", mix: "M4 7h3l9 10h4M4 17h3l2.5-2.8M13.5 9.8L16 7h4M18 4.5L20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5", list: "M4 7h16M4 12h16M4 17h10", close: "M6 6l12 12M18 6L6 18" };
export class Player {
    constructor(tools) {
        Object.assign(this, tools, { queue: [], pos: 0, playing: false, mix: false, open: false, skipped: 0 });
        const { $ } = this;
        this.audio = new Audio(); this.audio.preload = "none";
        this.audio.onplaying = () => this.set(true); this.audio.onpause = () => this.set(false);
        this.audio.onerror = () => { if (this.now && this.now.art === "radio") this.broken(); };
        for (const [k, name, job] of [["prev", "Zurück", () => this.step(-1)], ["play", "Abspielen", () => this.toggle()], ["next", "Weiter", () => this.step(1)], ["mix", "Zufällige Reihenfolge", () => { this.mix = !this.mix; this.draw(); }], ["list", "Als Nächstes", () => { this.open = !this.open; this.draw(); }], ["close", "Musik beenden", () => this.stop()]]) {
            const b = this.el("button"); b.type = "button"; b.dataset.do = k; b.setAttribute("aria-label", name); b.append(this.icon(k)); b.onclick = job; $("playerKeys").append(b);
        }
        // Der YouTube-Player meldet sich über Nachrichten, ganz ohne fremdes Skript in dieser Seite
        addEventListener("message", (e) => {
            if (e.origin !== YT || !this.frame || e.source !== this.frame.contentWindow) return;
            let m; try { m = JSON.parse(e.data); } catch (x) { return; }
            const s = m.event === "onStateChange" ? m.info : m.event === "infoDelivery" && m.info ? m.info.playerState : undefined;
            if (m.event === "onError") return this.broken();
            if (s === 1) this.set(true); if (s === 2) this.set(false);
            if (s === 0 && this.ended !== this.now.id) { this.ended = this.now.id; this.step(1); }
        });
        if (navigator.mediaSession) for (const [k, f] of [["play", () => this.toggle(true)], ["pause", () => this.toggle(false)], ["nexttrack", () => this.step(1)], ["previoustrack", () => this.step(-1)]]) try { navigator.mediaSession.setActionHandler(k, f); } catch (e) { /* kennt nicht jeder Browser */ }
    }
    icon(k) { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", ICON[k]); s.append(p); return s; }
    get now() { return this.queue[this.pos]; }
    set(on) {
        if (!this.now) return;
        // Beginnt ein Lied, während noch gesprochen wird, wartet es
        if (on && this.hushed) { this.paused = true; this.toggle(false); return; }
        if (this.playing === on) return; this.playing = on; if (on) this.skipped = 0; this.draw(); }

    start(list, at = 0) { this.queue = list.slice(0, 50); this.pos = at; this.skipped = 0; this.load(); }
    load() {
        const n = this.now, box = this.$("video");
        this.audio.pause(); this.playing = false; this.ended = "";
        if (n.art === "radio") { box.replaceChildren(); this.frame = null; this.audio.src = n.url; this.audio.play().catch(() => this.draw()); }
        else {
            this.audio.removeAttribute("src");
            // Derselbe Rahmen bleibt stehen, dann darf das iPhone das nächste Lied von selbst starten
            if (this.frame) this.send("loadVideoById", [n.id]);
            else {
                const f = this.frame = document.createElement("iframe");
                f.title = "YouTube"; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.referrerPolicy = "strict-origin-when-cross-origin";
                f.src = `${YT}/embed/${n.id}?${new URLSearchParams({ enablejsapi: "1", autoplay: "1", playsinline: "1", rel: "0", origin: location.origin })}`;
                f.onload = () => { f.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), YT); for (const x of ["onStateChange", "onError"]) this.send("addEventListener", [x]); };
                box.replaceChildren(f);
            }
        }
        if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: n.titel, artist: n.wer });
        this.draw();
    }
    send(func, args = []) { if (this.frame) this.frame.contentWindow.postMessage(JSON.stringify({ event: "command", func, args, id: 1, channel: "widget" }), YT); }
    toggle(on = !this.playing) {
        if (!this.now) return;
        if (this.now.art === "radio") { if (on) { this.audio.src = this.now.url; this.audio.play().catch(() => this.toast("Der Sender lässt sich nicht starten.")); } else this.audio.pause(); }
        else this.send(on ? "playVideo" : "pauseVideo");
    }
    step(n) {
        if (this.queue.length < 2) return;
        // Zufall wie auf dem Spiegel: irgendein anderes Lied der Liste
        if (this.mix && n > 0) { let i; do i = Math.floor(Math.random() * this.queue.length); while (i === this.pos); this.pos = i; } else this.pos = (this.pos + n + this.queue.length) % this.queue.length;
        this.load();
    }
    broken() { if (++this.skipped < Math.min(4, this.queue.length)) this.step(1); else { this.toast("Das lässt sich hier gerade nicht abspielen."); this.set(false); } }
    stop() { this.audio.pause(); this.audio.removeAttribute("src"); this.queue = []; this.frame = null; this.open = false; this.$("video").replaceChildren(); this.playing = false; this.draw(); }
    // Pause, solange gesprochen wird
    hush(on) {
        this.hushed = Math.max(0, (this.hushed || 0) + (on ? 1 : -1));
        if (on && this.playing) { this.paused = true; this.toggle(false); } else if (!this.hushed && this.paused) { this.paused = false; this.toggle(true); }
    }
    // Das iPhone lässt Ton später nur von selbst starten, wenn er einmal beim Tippen lief
    unlock() { if (this.now || this.ready) return; this.ready = true; this.audio.src = URL.createObjectURL(new Blob([wav(new Float32Array(800))], { type: "audio/wav" })); this.audio.play().then(() => { if (!this.now) this.audio.pause(); }).catch(() => {}); }

    draw() {
        const { $, el } = this, n = this.now, p = $("player"); p.hidden = !n; this.changed();
        if (!n) return;
        $("playerTitle").textContent = n.titel; $("playerWho").textContent = n.wer || (n.art === "radio" ? "Radio" : ""); p.classList.toggle("laeuft", this.playing);
        const b = (k) => p.querySelector(`[data-do=${k}]`);
        b("play").replaceChildren(this.icon(this.playing ? "pause" : "play")); b("play").setAttribute("aria-label", this.playing ? "Pause" : "Abspielen");
        b("mix").setAttribute("aria-pressed", this.mix); b("list").setAttribute("aria-expanded", this.open);
        $("playerList").hidden = !this.open;
        $("playerList").replaceChildren(...(this.open ? this.queue.map((x, i) => { const li = el("li"), k = el("button", "", x.titel); k.type = "button"; if (i === this.pos) k.setAttribute("aria-current", "true"); if (x.wer) k.append(el("small", "", x.wer)); k.onclick = () => { this.pos = i; this.load(); }; li.append(k); return li; }) : []));
    }
}
