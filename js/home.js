// Die Startseite: Uhr, Artemis, Wetter, Termine und Gedanken, ruhig bewegt wie auf dem Spiegel
import { clean } from "./data.js";
import { sky, icon, forecastDay } from "./world.js";
export const BACKS = { wechsel: "Jeden Tag anders", nordlicht: "Nordlicht", wellen: "Wellen", sterne: "Sterne", ruhig: "Ruhig" }, CLOCKS = { ring: "Mit Tagesring", schlicht: "Schlicht" };
export const COLORS = { rosa: "#ff8ec6", lime: "#c5e67a", tuerkis: "#78d9c6", blau: "#8ab4f8", flieder: "#c5a3f5", gold: "#fdd663" };
const NS = "http://www.w3.org/2000/svg", svg = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
const two = (n) => String(n).padStart(2, "0"), RING = ["#f28bb8", "#c5a3f5", "#8ab4f8", "#78d9c6"];
// Eine Welle, die sich nach 400 Einheiten wiederholt, doppelt so breit gezeichnet
const wave = (h, amp, k, fill) => { let d = `M0 ${h}`; for (let x = 10; x <= 800; x += 10) d += `L${x} ${(h + Math.sin((x / 400) * 2 * Math.PI * k) * amp + Math.sin((x / 400) * 4 * Math.PI) * amp * 0.35).toFixed(1)}`; return d + (fill ? "V200H0Z" : ""); };

export class Home {
    // tools: { $, el, cfg() Aussehen, state, soul, mind, world, voice, busy(), show(view) }
    constructor(tools) {
        Object.assign(this, tools, { spot: 0, panel: "", signs: {}, reply: null });
        const { $ } = this, ring = $("dayRing");
        for (let i = 0; i < 60; i++) {
            const a = (i / 60) * 2 * Math.PI - Math.PI / 2, big = i % 5 === 0, r = 122, l = big ? 16 : 7 + 5 * Math.abs(Math.sin(i * 1.7)), p = (q) => `${(150 + Math.cos(a) * q).toFixed(1)} ${(150 + Math.sin(a) * q).toFixed(1)}`;
            ring.append(svg("path", { d: `M${p(r)}L${p(r + l)}`, stroke: RING[Math.floor(i / 5) % 4], "stroke-width": big ? 2.4 : 1.6, "stroke-linecap": "round" }));
        }
        ring.append(svg("circle", { cx: 150, cy: 150, r: 110, fill: "none", stroke: "#33333b", "stroke-width": 2.5 }), this.arc = svg("circle", { cx: 150, cy: 150, r: 110, fill: "none", class: "arc", "stroke-width": 2.5, "stroke-linecap": "round", transform: "rotate(-90 150 150)", pathLength: 100, "stroke-dasharray": "0 100" }));
        $("voiceWave").append(...[["#f28bb8", 34, 2], ["#8ab4f8", 26, 3], ["#8d6bd6", 18, 4]].map(([c, a, k]) => svg("path", { d: wave(100, a, k), fill: "none", stroke: c, "stroke-width": 1.6 })));
        $("homeWeather").onclick = () => this.toggle("wetter"); $("homeEvents").onclick = () => this.toggle("termine");
        $("homeThought").onclick = () => this.show(this.reply ? "chat" : "inner");
        setInterval(() => { if (this.on && !document.hidden) { this.spot++; this.thought(); } }, 25000);
        setInterval(() => { if (this.on && !document.hidden) this.clock(); }, 1000);
    }
    get on() { return !this.$("home").hidden; }
    toggle(p) { this.panel = this.panel === p ? "" : p; this.draw(); if (this.panel) this.$("homePanel").scrollIntoView({ block: "nearest", behavior: "smooth" }); }

    clock() {
        const d = new Date(), t = `${two(d.getHours())}:${two(d.getMinutes())}`;
        if (this.signs.t === t) return;
        this.signs.t = t;
        this.$("homeTime").textContent = t; this.$("homeDate").textContent = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
        this.arc.setAttribute("stroke-dasharray", `${(((d.getHours() * 60 + d.getMinutes()) / 1440) * 100).toFixed(2)} 100`);
        this.draw();
    }

    background() {
        const all = Object.keys(BACKS).slice(1, 4), c = this.cfg(), d = new Date(), b = c.grund === "wechsel" ? all[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % 3] : c.grund;
        if (this.signs.b === b) return;
        this.signs.b = b;
        const box = this.$("homeBack"); box.className = "b-" + b; box.replaceChildren();
        if (b === "nordlicht") box.append(...[0, 1, 2].map(() => this.el("i")));
        if (b === "wellen") box.append(...[["#5c6b8f", 70, 22, 1], ["#3f6f73", 96, 18, 2], ["#6b5a8e", 120, 14, 1]].map(([f, h, a, k]) => svg("svg", { viewBox: "0 0 800 200", preserveAspectRatio: "none" }, svg("path", { d: wave(h, a, k, true), fill: f }))));
        if (b === "sterne") box.append(...[0, 1].map((j) => svg("svg", { viewBox: "0 0 400 800", preserveAspectRatio: "xMidYMid slice" }, ...Array.from({ length: 45 }, () => svg("circle", { cx: (Math.random() * 400).toFixed(0), cy: (Math.random() * 800).toFixed(0), r: (0.5 + Math.random() * 1.1).toFixed(1), fill: RING[Math.floor(Math.random() * 8)] || "#fff" })))));
    }

    draw() {
        const { $, el, world, voice, mind } = this, c = this.cfg();
        document.documentElement.style.setProperty("--accent", COLORS[c.farbe]);
        if (!this.on) return;
        $("home").classList.toggle("schlicht", c.uhr === "schlicht");
        this.background(); this.clock();
        $("homeName").textContent = this.soul.soul.name;
        const s = voice.state || (this.busy() ? "denkt nach" : mind.busy || "bereit"); $("homeState").textContent = s;
        $("talk").classList.toggle("think", s !== "bereit"); $("talk").setAttribute("aria-label", voice.state === "hört zu" ? "Fertig gesprochen" : voice.state === "spricht" ? "Vorlesen beenden" : `Mit ${this.soul.soul.name} sprechen`);
        $("home").classList.toggle("laut", voice.state === "hört zu" || voice.state === "spricht");
        const w = world.now, e = world.events, next = e.find((x) => !x.ganz) || e[0], sign = JSON.stringify([w, e, this.panel, new Date().getHours(), new Date().getMinutes()]);
        if (this.signs.w !== sign) {
            this.signs.w = sign;
            $("homeWeather").hidden = !w; $("homeEvents").hidden = !next;
            if (w) { const k = sky(w.code, w.tag), t = world.days[0]; $("homeWeather").replaceChildren(icon(k.icon), el("b", "", `${w.grad}°`), el("span", "", t ? `${k.text}, ${t.min}° bis ${t.max}°` : k.text)); }
            if (next) $("homeEvents").replaceChildren(el("b", "", next.titel), el("span", "", next.von <= Date.now() && !next.ganz ? "läuft gerade" : `${world.day(next)}, ${world.time(next)}`));
            $("homeWeather").setAttribute("aria-expanded", this.panel === "wetter"); $("homeEvents").setAttribute("aria-expanded", this.panel === "termine");
            const rows = this.panel === "wetter" && w ? world.days.map((t) => { const r = el("li"), k = sky(t.code); r.append(el("span", "", forecastDay(t)), icon(k.icon), el("span", "dim", t.regen ? `${t.regen} % Regen` : "trocken"), el("b", "", `${t.min}° ${t.max}°`)); return r; })
                : this.panel === "termine" ? e.slice(0, 12).map((x) => { const r = el("li"); r.append(el("span", "", x.titel), el("b", "", `${world.day(x)}, ${world.time(x)}`)); return r; }) : [];
            $("homePanel").replaceChildren(...rows); $("homePanel").hidden = !rows.length;
            $("homeCredit").hidden = !(this.panel === "wetter" && w);
        }
        this.thought();
    }

    // Nach dem Sprechen steht hier kurz die Antwort, sonst reihum die letzten Gedanken
    said(text) { this.reply = text ? { text, until: Date.now() + 90000 } : null; this.thought(); }
    thought() {
        const { $ } = this, all = this.state.data.gedanken.slice(-8).reverse();
        if (this.reply && this.reply.until < Date.now() && !this.voice.state) this.reply = null;
        const t = this.reply ? this.reply.text : all.length ? all[this.spot % all.length].text : "", b = $("homeThought");
        b.hidden = !t;
        if (b.firstChild.textContent === t) return;
        b.classList.add("weg"); clearTimeout(this.fade); this.fade = setTimeout(() => { b.firstChild.textContent = clean(t, 700); b.classList.remove("weg"); }, b.firstChild.textContent ? 600 : 0);
    }
    level(v) { this.$("voiceWave").style.transform = `scaleY(${(0.15 + v * 0.95).toFixed(2)})`; }
}
