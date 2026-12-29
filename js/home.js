// Die Startseite: Uhr, Artemis, Wetter, Termine und Gedanken, ruhig bewegt wie auf dem Spiegel
import { Blick } from "./blick.js";
import { clean } from "./data.js";
import { sky, icon, forecastDay } from "./world.js";
import { departed, span } from "./tools.js";
import { symbol } from "./look.js";
import { showable } from "./stage.js";
import { TONES, fitting, mixed, pattern } from "./patterns.js";
export const BACKS = { flecken: "Farbflecken", wechsel: "Jeden Tag anders", zufall: "Zufällig, passend zum Wetter", nordlicht: "Nordlicht", wellen: "Wellen", linien: "Linien", kreise: "Kreise", sterne: "Sterne", glut: "Glut", schnee: "Schnee", regen: "Regen", ruhig: "Ruhig" }, CLOCKS = { ring: "Mit Tagesring", schlicht: "Schlicht" };
export const PARTS = { wetter: "Wetter", termine: "Termine", laune: "Laune", nachrichten: "Nachrichten", abfahrten: "Abfahrten", verbindung: "Weg suchen", gedanken: "Gedanken" };
export const COLORS = { rosa: "#ff8ec6", lime: "#c5e67a", tuerkis: "#78d9c6", blau: "#8ab4f8", flieder: "#c5a3f5", gold: "#fdd663", rot: "#ff6b6b", weiss: "#f4f3f6" };
const NS = "http://www.w3.org/2000/svg", svg = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
const two = (n) => String(n).padStart(2, "0"), RING = ["#f28bb8", "#c5a3f5", "#8ab4f8", "#78d9c6"];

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
        for (const b of $("home").querySelectorAll("[data-panel]")) b.onclick = () => { if (this.want) { this.want = ""; delete this.data.abfahrten; } this.toggle(b.dataset.panel); };
        $("homeSign").onclick = () => { if (this.wish && this.blick.active) this.wish = ""; if (this.blick.tap()) return; this.pictures.next(); this.wish = this.wish && this.pictures.id; this.draw(); };
        $("homeThought").onclick = () => this.show(this.reply ? "chat" : "inner");
        $("homeMoreBtn").onclick = () => { const on = $("homeMore").hidden; $("homeMore").hidden = !on; $("homeMoreBtn").setAttribute("aria-expanded", on); if (!on && this.panel) this.toggle(this.panel); };
        this.blick = new Blick({ $, el: this.el, get: this.eye, still: this.still, symbols: () => { const { modus, zeigt } = this.eye().c; return modus === "zwischen" && zeigt !== "beides" ? zeigt === "bilder" : this.cfg().bild === "beide"; }, wish: () => (this.wish && this.wish === this.pictures.id ? this.wish : ""), fresh: () => { if (this.pictures.lib) this.pictures.next(); }, paint: (b) => this.pictures.paint(b), playing: this.playing, hear: this.hear });
        setInterval(() => { if (this.on && !document.hidden && !this.voice.state) { this.spot++; this.thought(); } }, 25000);
        setInterval(() => { if (this.on && !document.hidden) this.clock(); }, 1000);
    }
    get on() { return !this.$("home").hidden; }
    toggle(p) {
        this.panel = this.panel === p ? "" : p; this.signs.p = ""; this.draw();
        if (!this.panel) return;
        if (p === "verbindung") this.wayForm();
        const see = () => { if (this.panel === p) this.$("homePanel").scrollIntoView({ block: "nearest", behavior: "smooth" }); };
        if (p === "abfahrten" || p === "nachrichten") this.load(p).then(see);
        see();
    }
    // Zeigt etwas Bestimmtes, wenn Artemis es einblenden will. Fertige Ergebnisse kommen gleich mit.
    open(p, value) {
        if (value) this.data[p] = { at: Date.now(), value }; this.signs.p = "";
        if (["laune", "nachrichten", "abfahrten", "verbindung"].includes(p)) { this.$("homeMore").hidden = false; this.$("homeMoreBtn").setAttribute("aria-expanded", true); }
        if (this.panel === p) this.draw(); else this.toggle(p);
    }
    shut() { this.panel = ""; this.signs.p = ""; this.$("homeMore").hidden = true; this.$("homeMoreBtn").setAttribute("aria-expanded", false); this.draw(); }
    // Das Formular bleibt stehen, damit beim Tippen nichts verschwindet
    wayForm() {
        if (this.form) return this.form;
        const { el } = this, f = el("form"), field = (name, hint) => { const i = el("input"); i.name = name; i.maxLength = 100; i.placeholder = hint; i.setAttribute("aria-label", hint); i.autocomplete = "off"; return i; }, go = el("button", "", "Weg suchen"); go.type = "submit";
        f.append(field("nach", "Wohin?"), field("von", "Von: mein Standort"), go);
        f.onsubmit = (e) => { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); this.load("verbindung", true); }; return (this.form = f);
    }
    wayView(w) {
        const { el } = this, hm = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), u = el("ul", "ways"), all = [...w.bahn, ...w.direkt];
        u.append(...[...all].sort((a, b) => Boolean(b.best) - Boolean(a.best)).map((i) => {
            const li = el("li", i.best ? "best" : i.aus ? "aus" : ""), d = el("div"); d.append(el("b", "", i.art || `${hm(i.ab)} bis ${hm(i.an)}`), el("span", "dim", i.art ? `${String(i.km).replace(".", ",")} km${i.art === "Auto" ? ", ohne Stau" : ""}` : i.teile.map((t) => (t.fuss ? `${t.fuss} Min. zu Fuß` : `${t.linie} ab ${t.von} ${hm(t.ab)}${t.spaet ? ` (+${t.spaet})` : ""}${t.aus ? ", fällt aus" : ""}`)).join(" · ")));
            if (i.best) d.append(el("span", "tag", i.art === "Zu Fuß" && i.min <= 10 ? "Am einfachsten" : "Am schnellsten")); li.append(d, el("b", "", span(i.min))); return li;
        }));
        const best = all.find((i) => i.best), a = el("a", "", "In Apple Karten öffnen"); a.href = `https://maps.apple.com/?daddr=${w.lat},${w.lon}&dirflg=${{ Auto: "d", Fahrrad: "b", "Zu Fuß": "w" }[best && best.art] || "r"}`; a.target = "_blank"; a.rel = "noopener noreferrer";
        const box = el("div", "links"); box.append(a);
        return [el("h3", "", `${w.von === "hier" ? "Von hier" : w.von} nach ${w.nach}${w.ort ? `, ${w.ort}` : ""}`), all.length ? u : el("p", "hint", "Dafür habe ich keinen Weg gefunden."), box];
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
        const m = this.soul.mood(), sign = JSON.stringify([p, this.loading, d, p === "verbindung" ? 0 : minute, p === "wetter" ? world.days : p === "termine" ? world.events : 0, p === "laune" ? [m, this.state.data.launen.length] : 0]);
        if (this.signs.p === sign) return; this.signs.p = sign;
        const list = (rows) => { const u = el("ul"); u.append(...rows); return u; }, out = [], hint = (x) => el("p", "hint", x), again = () => { const b = el("button", "pick", "Neu laden"); b.type = "button"; b.onclick = () => this.load(p, true); return b; };
        if (!p) { box.replaceChildren(); box.hidden = true; return; }
        if (p === "wetter") {
            out.push(list(world.days.map((t) => { const r = el("li"), k = sky(t.code); r.append(el("span", "", forecastDay(t)), icon(k.icon), el("span", "dim", t.regen ? `${t.regen} % Regen` : "trocken"), el("b", "", `${t.min}° ${t.max}°`)); return r; })));
            const c = hint("Wetterdaten von "), a = el("a", "", "Open-Meteo"); a.href = "https://open-meteo.com/"; a.target = "_blank"; a.rel = "noopener noreferrer"; c.append(a); out.push(c);
        } else if (p === "termine") out.push(list(world.events.slice(0, 12).map((x) => this.row(x.titel, `${world.day(x)}, ${world.time(x)}`))));
        else if (p === "laune") out.push(...moodView(el, m, this.state.data.launen.slice(-5).reverse()));
        else if (p === "verbindung") out.push(this.wayForm(), ...(this.loading === p ? [hint("Artemis sucht den Weg …")] : d && d.error ? [hint(d.error)] : d ? this.wayView(d.value) : []));
        else if (this.loading === p) out.push(hint(p === "nachrichten" ? "Artemis sieht nach …" : "Fragt den Fahrplan …"));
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
        const all = ["nordlicht", "wellen", "sterne", "kreise", "linien"], c = this.cfg(), d = new Date(), chance = c.grund === "zufall", b = c.grund === "wechsel" ? all[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % all.length] : c.grund;
        // Zufällig: alle zehn Minuten ein anderes Muster
        const sign = chance ? `zufall${Math.floor(Date.now() / 600000)}${this.pictures.lib ? "" : "-"}` : b;
        if (this.signs.b === sign) return;
        if (chance && !this.pictures.lib) this.pictures.load().then(() => this.draw()).catch((e) => console.error(e));
        this.signs.b = sign;
        const box = this.$("homeBack"), art = chance ? mixed(fitting(this.pictures.lib ? this.pictures.occasion : {}, this.soul.mood().score < 40).filter((x) => x !== "leer"))[0] : b; box.className = `b-${art} muster`; box.replaceChildren();
        // Vier weiche Flecken am Rand, jeden Tag in anderer Farbfolge. Die Mitte bleibt dunkel.
        if (art === "flecken") { const day = Math.floor(Date.now() / 86400000); box.append(...[0, 1, 2, 3].map((i) => this.el("i", `p${i} f${(day + i) % 5}`))); }
        else if (art === "nordlicht") box.append(...[0, 1, 2].map(() => this.el("i")));
        else if (art !== "ruhig") box.append(...pattern(art, Math.random() * 2e9, mixed(TONES).slice(0, 3)));
    }

    draw() {
        const { $, el, world, voice, mind } = this, c = this.cfg();
        if (!this.on) return;
        const busy = voice.state || this.busy(); symbol($("talk").firstElementChild, c.zeichen, this.soul.soul.name, c.schrift, voice.state === "hört zu" ? "hoert" : voice.state === "spricht" ? "spricht" : busy ? "denkt" : "", c.zeichenStil);
        const pic = $("homeSign"), wanted = this.wish && this.wish === this.pictures.id; if (this.wish && !wanted) this.wish = "";
        // Ist das Auge an, gehört ihm der Platz: Das Symbol entsteht aus ihm und wird wieder zum Auge
        const eye = this.blick.active; if (eye !== pic.classList.contains("auge")) { pic.classList.toggle("auge", eye); pic.classList.toggle("zu", eye); if (eye) { pic.replaceChildren(); delete pic.dataset.motif; } }
        if (eye) { pic.hidden = false; pic.style.setProperty("--auge", this.eye().c.groesse / 100); }
        else pic.hidden = !(c.bild === "beide" || wanted) || !this.pictures.paint(pic); if (!pic.hidden) pic.setAttribute("aria-label", eye && this.blick.phase !== "bild" ? `${this.soul.soul.name} als Auge` : `${this.pictures.name()}, anderes Symbol zeigen`);
        this.blick.tick();
        $("home").classList.toggle("schlicht", c.uhr === "schlicht");
        this.background(); this.clock();
        $("homeName").textContent = this.soul.soul.name;
        const s = voice.state || (this.busy() ? this.doing() || "denkt nach" : this.musing() || "bereit"); $("homeState").textContent = s;
        $("talk").classList.toggle("think", s !== "bereit"); $("talk").setAttribute("aria-label", voice.state === "hört zu" ? "Fertig gesprochen" : voice.state === "spricht" ? "Vorlesen beenden" : `Mit ${this.soul.soul.name} sprechen`);
        $("home").classList.toggle("laut", voice.state === "hört zu" || voice.state === "spricht"); if (voice.state) this.move();
        const show = c.zeigen, w = show.wetter && world.now, e = show.termine ? world.events : [], next = e.find((x) => !x.ganz) || e[0], m = this.soul.mood(), sign = JSON.stringify([w, e, show, m, c.farbe, new Date().getMinutes()]);
        if (this.signs.w !== sign) {
            this.signs.w = sign;
            $("homeWeather").hidden = !w; $("homeEvents").hidden = !next;
            if (w) { const k = sky(w.code, w.tag), t = world.days[0]; $("homeWeather").replaceChildren(icon(k.icon), el("b", "", `${w.grad}°`), el("span", "", t ? `${k.text}, ${t.min}° bis ${t.max}°` : k.text)); }
            if (next) $("homeEvents").replaceChildren(el("b", "", next.titel), el("span", "", next.von <= Date.now() && !next.ganz ? "läuft gerade" : `${world.day(next)}, ${world.time(next)}`));
            for (const b of $("homeMore").querySelectorAll("[data-panel]")) { b.hidden = !show[b.dataset.panel]; if (b.dataset.panel === "laune") b.textContent = `Laune ${m.score}`; }
            if (this.panel && (!show[this.panel] || (this.panel === "wetter" && !w) || (this.panel === "termine" && !next))) this.panel = "";
        }
        this.panelView();
        if (this.panel === "abfahrten" && !this.loading && !document.hidden) this.load("abfahrten");
        this.thought(); this.fit(); clearTimeout(this.later); this.later = setTimeout(() => this.fit(), 1000);
    }
    // Das große Symbol macht Platz, wenn sonst gescrollt werden müsste
    fit() { const h = this.$("home"); if (!this.on) return; h.classList.remove("eng"); if (!this.wish && !this.$("homeSign").hidden && h.scrollHeight > h.clientHeight + 1) h.classList.add("eng"); }

    // Nach dem Sprechen steht hier kurz die Antwort, sonst reihum die letzten Gedanken
    said(text) { this.reply = text ? { text, until: Date.now() + 90000 } : null; this.thought(); }
    // Die letzten Gedanken, dazwischen, was es sich gerade fragt
    lines() {
        const d = this.state.data, l = showable(d).slice(-8).reverse().map((g) => ({ art: "gedanke", id: g.id, text: g.text })), q = d.fragen.find((x) => x.stand === "offen"), o = d.neugier.filter((x) => !x.antwort && x.text.includes("?")).at(-1);
        if (d.denken.neugier && o) l.splice(2, 0, { art: "offen", id: o.id, text: o.text, vor: "Ich frage mich: " }); if (d.denken.frage && q) l.splice(4, 0, { art: "frage", id: q.id, text: q.text, vor: "Meine große Frage: " }); return l;
    }
    thought() {
        const { $ } = this, all = this.cfg().zeigen.gedanken ? this.lines() : [], held = this.bezug.held, listen = this.voice.state === "hört zu" && !this.reply && held && held.text;
        if (this.reply && this.reply.until < Date.now() && !this.voice.state) this.reply = null;
        const x = this.reply || listen || !all.length ? null : all[this.spot % all.length], b = $("homeThought"), now = b.firstChild.textContent, t = this.reply ? this.reply.text : listen ? (now.endsWith(listen) ? now : listen) : x ? (x.vor || "") + x.text : "";
        if (!listen) this.bezug.show("start", this.on && !$("home").classList.contains("musik") ? x : null);
        b.hidden = !t; b.classList.toggle("antwort", Boolean(this.reply)); b.classList.toggle("hoert", Boolean(listen));
        if (b.firstChild.textContent === t) return;
        b.classList.add("weg"); clearTimeout(this.fade); this.fade = setTimeout(() => { b.firstChild.textContent = clean(t, 700); b.classList.remove("weg"); }, b.firstChild.textContent ? 600 : 0);
    }
    level(v) { this.loud = v; this.move(); }
    // Die Sprachspur: drei weiche Linien, bei jedem Bild frisch gezeichnet, zu den Rändern hin auslaufend
    move() {
        if (this.moving) return;
        const c = this.$("voiceWave"), g = c.getContext("2d"); let last = 0, turn = 0, size = "";
        const step = (now) => {
            const talk = this.voice.state === "hört zu" || this.voice.state === "spricht", want = talk ? 0.12 + 0.88 * Math.min(1, this.loud || 0) : document.body.classList.contains("spielt") && this.$("home").classList.contains("musik") ? 0.42 : 0, dt = Math.min(0.05, (now - (last || now)) / 1000);
            last = now; this.amp = (this.amp || 0) + (want - (this.amp || 0)) * Math.min(1, dt * 5);
            const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(3, devicePixelRatio || 1);
            if (!this.on || document.hidden || (!want && this.amp < 0.01)) { this.moving = false; this.amp = 0; g.clearRect(0, 0, c.width, c.height); return; }
            if (size !== w + "x" + h) { size = w + "x" + h; c.width = w * dpr; c.height = h * dpr; }
            if (!document.body.classList.contains("ruht")) turn += dt * (talk ? 2.6 : 1.3);
            g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = "round";
            [["242,139,184", 1.6, 1, 0.44], ["138,180,248", 2.3, -1.25, 0.34], ["167,139,232", 3.1, 1.5, 0.25]].forEach(([rgb, k, speed, a]) => {
                const f = g.createLinearGradient(0, 0, w, 0); for (const [s, o] of [[0, 0], [0.2, 0.75], [0.5, 1], [0.8, 0.75], [1, 0]]) f.addColorStop(s, `rgba(${rgb},${o})`);
                g.beginPath();
                for (let x = 0; x <= w + 3; x += 3) { const t = x / w, y = h / 2 + Math.sin(t * Math.PI) ** 1.5 * Math.sin(t * 2 * Math.PI * k + turn * speed) * h * a * this.amp; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
                g.strokeStyle = f; g.globalAlpha = 0.16; g.lineWidth = 8; g.stroke(); g.globalAlpha = 0.95; g.lineWidth = 2; g.stroke();
            });
            requestAnimationFrame(step);
        };
        this.moving = true; requestAnimationFrame(step);
    }
}

// Zufriedenheit mit Balken und den letzten Gründen, für Startseite und Innenleben
export function moodView(el, m, last) {
    const big = el("p", "big", `${m.score} von 100`), bar = el("div", "meter"), i = el("i"), u = el("ul"); i.style.width = m.score + "%"; bar.append(i);
    u.append(...last.map((x) => { const li = el("li"); li.append(el("span", "", x.text), el("b", "", String(x.wert))); return li; }));
    return [big, el("p", "hint", `Gerade ${m.label}${m.why ? `: ${m.why}` : ""}`), bar, ...(last.length ? [u] : []), el("p", "hint", "Gefühle klingen ab: Nach einem Tag ist die Hälfte verflogen, der Ruhepunkt liegt bei 75.")];
}
export function links(el, list) { const d = el("div", "links"); d.append(...(list || []).map((q) => { const a = el("a", "", q.t); a.href = q.u; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; })); return d; }
