// Die Startseite: Uhr, Artemis, Wetter, Termine und Gedanken, ruhig bewegt wie auf dem Spiegel
import { clean } from "./data.js";
import { sky, icon, forecastDay } from "./world.js";
import { departed } from "./tools.js";
import { symbol } from "./look.js";
export const BACKS = { wechsel: "Jeden Tag anders", nordlicht: "Nordlicht", wellen: "Wellen", sterne: "Sterne", ruhig: "Ruhig" }, CLOCKS = { ring: "Mit Tagesring", schlicht: "Schlicht" };
export const PARTS = { wetter: "Wetter", termine: "Termine", laune: "Laune", nachrichten: "Nachrichten", abfahrten: "Abfahrten", musik: "Musik", gedanken: "Gedanken" };
export const COLORS = { rosa: "#ff8ec6", lime: "#c5e67a", tuerkis: "#78d9c6", blau: "#8ab4f8", flieder: "#c5a3f5", gold: "#fdd663", rot: "#ff6b6b", weiss: "#f4f3f6" };
const NS = "http://www.w3.org/2000/svg", svg = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
const two = (n) => String(n).padStart(2, "0"), RING = ["#f28bb8", "#c5a3f5", "#8ab4f8", "#78d9c6"];
// Eine Welle, die sich nach 400 Einheiten wiederholt, doppelt so breit gezeichnet
const wave = (h, amp, k, fill) => { let d = `M0 ${h}`; for (let x = 10; x <= 800; x += 10) d += `L${x} ${(h + Math.sin((x / 400) * 2 * Math.PI * k) * amp + Math.sin((x / 400) * 4 * Math.PI) * amp * 0.35).toFixed(1)}`; return d + (fill ? "V200H0Z" : ""); };

export class Home {
    // tools: { $, el, cfg() Aussehen, state, soul, mind, world, voice, busy(), show(view) }
    constructor(tools) {
        Object.assign(this, tools, { spot: 0, panel: "", signs: {}, reply: null, data: {}, loading: "" });
        const { $ } = this, ring = $("dayRing");
        for (let i = 0; i < 60; i++) {
            const a = (i / 60) * 2 * Math.PI - Math.PI / 2, big = i % 5 === 0, r = 122, l = big ? 16 : 7 + 5 * Math.abs(Math.sin(i * 1.7)), p = (q) => `${(150 + Math.cos(a) * q).toFixed(1)} ${(150 + Math.sin(a) * q).toFixed(1)}`;
            ring.append(svg("path", { d: `M${p(r)}L${p(r + l)}`, stroke: RING[Math.floor(i / 5) % 4], "stroke-width": big ? 2.4 : 1.6, "stroke-linecap": "round" }));
        }
        ring.append(svg("circle", { cx: 150, cy: 150, r: 110, fill: "none", stroke: "#33333b", "stroke-width": 2.5 }), this.arc = svg("circle", { cx: 150, cy: 150, r: 110, fill: "none", class: "arc", "stroke-width": 2.5, "stroke-linecap": "round", transform: "rotate(-90 150 150)", pathLength: 100, "stroke-dasharray": "0 100" }));
        $("voiceWave").append(...[["#f28bb8", 34, 2], ["#8ab4f8", 26, 3], ["#8d6bd6", 18, 4]].map(([c, a, k]) => svg("path", { d: wave(100, a, k), fill: "none", stroke: c, "stroke-width": 1.6 })));
        for (const b of $("home").querySelectorAll("[data-panel]")) b.onclick = () => this.toggle(b.dataset.panel);
        $("homeThought").onclick = () => this.show(this.reply ? "chat" : "inner");
        setInterval(() => { if (this.on && !document.hidden) { this.spot++; this.thought(); } }, 25000);
        setInterval(() => { if (this.on && !document.hidden) this.clock(); }, 1000);
    }
    get on() { return !this.$("home").hidden; }
    toggle(p) {
        this.panel = this.panel === p ? "" : p; this.signs.p = ""; this.draw();
        if (!this.panel) return;
        const see = () => { if (this.panel === p) this.$("homePanel").scrollIntoView({ block: "nearest", behavior: "smooth" }); };
        if (p === "abfahrten" || p === "nachrichten") this.load(p).then(see);
        see();
    }
    // Holt Abfahrten oder Nachrichten und zeigt so lange einen Hinweis
    async load(p, force) {
        const old = this.data[p]; if (!force && old && !old.error && Date.now() - old.at < (p === "abfahrten" ? 45000 : 3600000)) return;
        if (this.loading === p) return;
        this.loading = p; this.panelView();
        try { this.data[p] = { at: Date.now(), value: await this.fetch(p) }; } catch (e) { if (!e.friendly) console.error(e); this.data[p] = { at: Date.now(), error: e.friendly ? e.message : "Das hat nicht geklappt." }; }
        this.loading = ""; this.panelView();
    }
    row(a, b, cls = "") { const li = this.el("li", cls); li.append(this.el("span", "", a), this.el("b", "", b)); return li; }
    panelView() {
        const { $, el, world } = this, p = this.panel, box = $("homePanel"), d = this.data[p], minute = Math.floor(Date.now() / 60000);
        for (const b of $("home").querySelectorAll("[data-panel]")) b.setAttribute("aria-expanded", b.dataset.panel === p);
        const m = this.soul.mood(), sign = JSON.stringify([p, this.loading, d, p === "musik" ? 0 : minute, p === "wetter" ? world.days : p === "termine" ? world.events : 0, p === "laune" ? [m, this.state.data.launen.length] : 0]);
        if (this.signs.p === sign) return; this.signs.p = sign;
        const list = (rows) => { const u = el("ul"); u.append(...rows); return u; }, out = [], hint = (x) => el("p", "hint", x), again = () => { const b = el("button", "pick", "Neu laden"); b.type = "button"; b.onclick = () => this.load(p, true); return b; };
        if (!p) { box.replaceChildren(); box.hidden = true; return; }
        if (p === "wetter") {
            out.push(list(world.days.map((t) => { const r = el("li"), k = sky(t.code); r.append(el("span", "", forecastDay(t)), icon(k.icon), el("span", "dim", t.regen ? `${t.regen} % Regen` : "trocken"), el("b", "", `${t.min}° ${t.max}°`)); return r; })));
            const c = hint("Wetterdaten von "), a = el("a", "", "Open-Meteo"); a.href = "https://open-meteo.com/"; a.target = "_blank"; a.rel = "noopener noreferrer"; c.append(a); out.push(c);
        } else if (p === "termine") out.push(list(world.events.slice(0, 12).map((x) => this.row(x.titel, `${world.day(x)}, ${world.time(x)}`))));
        else if (p === "laune") out.push(...moodView(el, m, this.state.data.launen.slice(-5).reverse()));
        else if (p === "musik") {
            const f = el("form"), i = el("input"), row = el("div"); i.placeholder = "Lied, Interpret oder Sender"; i.setAttribute("aria-label", i.placeholder); i.maxLength = 100; i.enterKeyHint = "search";
            for (const [n, k] of [["Lied", "musik"], ["Radio", "radio"]]) { const b = el("button", "", n); b.value = k; row.append(b); }
            f.append(i, row); f.onsubmit = (e) => { e.preventDefault(); this.run(e.submitter, async () => { this.toast(await this.music(e.submitter ? e.submitter.value : "musik", i.value)); }); }; out.push(f);
        } else if (this.loading === p) out.push(hint(p === "nachrichten" ? "Artemis sieht nach …" : "Fragt den Fahrplan …"));
        else if (d && d.error) out.push(hint(d.error), again());
        else if (p === "abfahrten" && d) {
            const v = d.value; out.push(el("h3", "", v.name));
            const next = v.list.filter((x) => Date.parse(x.ab) > Date.now() - 60000);
            out.push(next.length ? list(next.map((x) => this.row(`${x.linie} ${x.ziel}`, departed(x) + (x.live && !x.aus ? " ·" : ""), x.aus ? "aus" : ""))) : hint("Hier fährt gerade nichts."), hint("Mit Punkt: Echtzeit. Daten von Transitous."), again());
        } else if (p === "nachrichten" && d) {
            out.push(list(d.value.zeilen.map((x) => { const li = el("li"), b = el("button", "", x); b.type = "button"; b.onclick = () => this.about(x); li.append(b); return li; })), links(el, d.value.quellen), again());
        }
        box.replaceChildren(...out); box.hidden = !out.length;
    }

    clock() {
        const d = new Date(), t = `${two(d.getHours())}:${two(d.getMinutes())}`;
        if (this.signs.t === t) return;
        this.signs.t = t;
        this.$("homeTime").textContent = t; this.$("homeDate").textContent = `${d.toLocaleDateString("de-DE", { weekday: "long" })},\n${d.toLocaleDateString("de-DE", { day: "numeric", month: "long" })}`;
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
        if (!this.on) return;
        symbol($("talk").firstElementChild, c.zeichen, this.soul.soul.name);
        $("home").classList.toggle("schlicht", c.uhr === "schlicht");
        this.background(); this.clock();
        $("homeName").textContent = this.soul.soul.name;
        const s = voice.state || (this.busy() ? this.doing() || "denkt nach" : mind.busy || "bereit"); $("homeState").textContent = s;
        $("talk").classList.toggle("think", s !== "bereit"); $("talk").setAttribute("aria-label", voice.state === "hört zu" ? "Fertig gesprochen" : voice.state === "spricht" ? "Vorlesen beenden" : `Mit ${this.soul.soul.name} sprechen`);
        $("home").classList.toggle("laut", voice.state === "hört zu" || voice.state === "spricht");
        const show = c.zeigen, w = show.wetter && world.now, e = show.termine ? world.events : [], next = e.find((x) => !x.ganz) || e[0], m = this.soul.mood(), sign = JSON.stringify([w, e, show, m, c.farbe, new Date().getMinutes()]);
        if (this.signs.w !== sign) {
            this.signs.w = sign;
            $("homeWeather").hidden = !w; $("homeEvents").hidden = !next;
            if (w) { const k = sky(w.code, w.tag), t = world.days[0]; $("homeWeather").replaceChildren(icon(k.icon), el("b", "", `${w.grad}°`), el("span", "", t ? `${k.text}, ${t.min}° bis ${t.max}°` : k.text)); }
            if (next) $("homeEvents").replaceChildren(el("b", "", next.titel), el("span", "", next.von <= Date.now() && !next.ganz ? "läuft gerade" : `${world.day(next)}, ${world.time(next)}`));
            for (const b of $("homeMore").children) { b.hidden = !show[b.dataset.panel]; if (b.dataset.panel === "laune") b.textContent = `Laune ${m.score}`; }
            if (this.panel && (!show[this.panel] || (this.panel === "wetter" && !w) || (this.panel === "termine" && !next))) this.panel = "";
        }
        this.panelView();
        if (this.panel === "abfahrten" && !this.loading && !document.hidden) this.load("abfahrten");
        this.thought();
    }

    // Nach dem Sprechen steht hier kurz die Antwort, sonst reihum die letzten Gedanken
    said(text) { this.reply = text ? { text, until: Date.now() + 90000 } : null; this.thought(); }
    thought() {
        const { $ } = this, all = this.state.data.gedanken.slice(-8).reverse();
        if (this.reply && this.reply.until < Date.now() && !this.voice.state) this.reply = null;
        const t = this.reply ? this.reply.text : all.length && this.cfg().zeigen.gedanken ? all[this.spot % all.length].text : "", b = $("homeThought");
        b.hidden = !t;
        if (b.firstChild.textContent === t) return;
        b.classList.add("weg"); clearTimeout(this.fade); this.fade = setTimeout(() => { b.firstChild.textContent = clean(t, 700); b.classList.remove("weg"); }, b.firstChild.textContent ? 600 : 0);
    }
    level(v) { this.$("voiceWave").style.transform = `scaleY(${(0.15 + v * 0.95).toFixed(2)})`; }
}

// Zufriedenheit mit Balken und den letzten Gründen, für Startseite und Innenleben
export function moodView(el, m, last) {
    const big = el("p", "big", `${m.score} von 100`), bar = el("div", "meter"), i = el("i"), u = el("ul"); i.style.width = m.score + "%"; bar.append(i);
    u.append(...last.map((x) => { const li = el("li"); li.append(el("span", "", x.text), el("b", "", String(x.wert))); return li; }));
    return [big, el("p", "hint", `Gerade ${m.label}${m.why ? `: ${m.why}` : ""}`), bar, ...(last.length ? [u] : []), el("p", "hint", "Gefühle klingen ab: Nach einem Tag ist die Hälfte verflogen, der Ruhepunkt liegt bei 75.")];
}
export function links(el, list) { const d = el("div", "links"); d.append(...(list || []).map((q) => { const a = el("a", "", q.t); a.href = q.u; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; })); return d; }
