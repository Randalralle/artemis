// Das Seelenbild im Vollbild: ein Bild nach dem anderen aus Gedanken, Symbolen, dem wachsenden Bild und der Uhr
import { clean } from "./data.js";
import { growSvg } from "./grow.js";
import { PATTERNS, TONES, fitting, mixed, pattern } from "./patterns.js";
export const BACKDROP = { rand: "Nur am Rand", zart: "Zart überall", voll: "Kräftig überall", aus: "Aus" }, MOVE = { aus: "Aus", sanft: "Sanft", lebhaft: "Lebhaft", wild: "Wild" };
// uhr: Minuten zwischen zwei Uhren, 0 zufällig, -1 nie
export const CHOICE = {
    uhr: [[0, "Zufällig"], [2, "Alle 2 Min."], [5, "Alle 5 Min."], [10, "Alle 10 Min."], [15, "Alle 15 Min."], [30, "Alle 30 Min."], [60, "Jede Stunde"], [-1, "Nie"]],
    uhrSek: [[30, "30 Sek."], [60, "1 Min."], [120, "2 Min."], [180, "3 Min."], [300, "5 Min."], [600, "10 Min."]],
    gedankeSek: [[20, "20 Sek."], [40, "40 Sek."], [60, "1 Min."], [120, "2 Min."], [180, "3 Min."]],
    wechsel: [[30, "30 Sek."], [60, "1 Min."], [120, "2 Min."], [180, "3 Min."], [300, "5 Min."], [600, "10 Min."]]
};
const pickFrom = (list, v, or) => (list.some((x) => x[0] === v) ? v : or), within = (o, v, or) => (typeof v === "string" && Object.hasOwn(o, v) ? v : or);
export function stageCfg(o) {
    const c = o && typeof o === "object" ? o : {};
    return { gedanken: c.gedanken !== false, wachsen: c.wachsen !== false, uhr: pickFrom(CHOICE.uhr, c.uhr, 0), uhrSek: pickFrom(CHOICE.uhrSek, c.uhrSek, 60), gedankeSek: pickFrom(CHOICE.gedankeSek, c.gedankeSek, 40), wechsel: pickFrom(CHOICE.wechsel, c.wechsel, 60), uhrMuster: within(PATTERNS, c.uhrMuster, ""), farben: within(BACKDROP, c.farben, "rand"), bewegung: within(MOVE, c.bewegung, "lebhaft"), muster: Array.isArray(c.muster) ? Object.keys(PATTERNS).filter((k) => c.muster.includes(k)) : [] };
}
// Welche Art als Nächstes kommt. Gedanken zählen doppelt, dieselbe Art kommt nicht zweimal nacheinander.
export function kinds(c, has) { const l = [...(c.uhr === 0 ? ["uhr"] : []), ...(has.zeichen ? ["zeichen"] : []), ...(c.wachsen ? ["wachsen"] : []), ...(c.gedanken && has.gedanke ? ["gedanke", "gedanke"] : [])]; return l.length ? l : ["uhr"]; }
export const seconds = (c, kind) => (kind === "gedanke" ? c.gedankeSek : kind === "uhr" && c.uhr > 0 ? Math.min(c.uhrSek, c.uhr * 60 - 20) : c.wechsel);
const one = (l, not) => { const r = l.filter((x) => x !== not); return (r.length ? r : l)[Math.floor(Math.random() * (r.length || l.length))]; };
const short = (t) => { t = t.replace(/\s+/g, " ").trim(); if (t.length <= 260) return t; const c = t.slice(0, 260), e = Math.max(c.lastIndexOf(". "), c.lastIndexOf("? "), c.lastIndexOf("! ")); return e > 60 ? c.slice(0, e + 1) : c.slice(0, c.lastIndexOf(" ")) + " …"; };

export class Stage {
    // tools: { $, el, mind, pictures, data(), cfg(), big(), low(), date(at) }
    constructor(tools) { Object.assign(this, tools, { kind: "", seen: new Map(), last: "", art: "", clockAt: 0, newest: "" }); }
    get on() { return !this.$("stage").hidden; }
    open() { this.clockAt = Date.now(); this.kind = this.art = ""; this.pictures.load().catch((e) => console.error(e)); this.show(this.cfg().gedanken && this.data().gedanken.length ? "gedanke" : "", true); }
    close() { clearTimeout(this.timer); clearTimeout(this.fade); this.$("stageBack").replaceChildren(); this.$("stageIn").replaceChildren(); }
    // Neue zuerst, danach der am längsten nicht gezeigte
    thought() {
        const d = this.data(), t = d.traeume.at(-1), l = d.gelernt.at(-1), all = d.gedanken.slice(-12).reverse().map((g) => [g.id, g.text, this.date(g.at)]);
        if (t) all.splice(1, 0, [t.id, t.text, `Geträumt: ${t.titel}`]); if (l) all.splice(2, 0, [l.id, l.text, `Gelernt: ${l.thema}`]);
        return all.sort((a, b) => (this.seen.get(a[0]) || 0) - (this.seen.get(b[0]) || 0))[0] || null;
    }
    backdrop(c, kind, want) {
        const x = this.pictures.lib ? this.pictures.occasion : {}, list = c.muster.length ? c.muster : fitting(x, this.low()), art = want || (kind === "uhr" && c.uhrMuster) || one([...new Set(list)], this.art), box = this.$("stageBack");
        this.art = art; box.dataset.art = art; box.replaceChildren(...(c.farben === "aus" ? [] : pattern(art, Math.random() * 2e9, mixed(TONES).slice(0, 3))));
    }
    // want: "uhr", "zeichen", "wachsen", "gedanke" oder leer. muster zeigt ein bestimmtes Muster.
    show(want = "", first = false, muster = "") {
        if (!this.on) return;
        clearTimeout(this.timer); clearTimeout(this.fade);
        const c = this.cfg(), s = this.$("stage"), th = this.thought(), sign = Boolean(this.big() && this.pictures.lib && this.pictures.next()), due = c.uhr > 0 && Date.now() - this.clockAt >= c.uhr * 60000;
        let kind = want || (due ? "uhr" : one(kinds(c, { zeichen: sign, gedanke: th }), this.kind)); if ((kind === "zeichen" && !sign) || (kind === "gedanke" && !th)) kind = c.wachsen ? "wachsen" : "uhr";
        this.kind = kind; if (kind === "uhr") this.clockAt = Date.now();
        s.dataset.farben = c.farben; const place = kind === "wachsen" ? "mitte" : one(["mitte", "oben", "unten"], this.place), draw = () => {
            this.place = place; s.dataset.bild = kind; s.dataset.ort = place; this.backdrop(c, kind, muster); const box = this.$("stageIn"); box.replaceChildren(...this.scene(kind, th)); box.classList.remove("weg"); this.clock();
        };
        if (kind === "gedanke") this.seen.set(th[0], Date.now()); this.newest = (this.data().gedanken.at(-1) || {}).id || "";
        if (first) draw(); else { this.$("stageIn").classList.add("weg"); this.fade = setTimeout(draw, 700); }
        // Die Uhr kommt pünktlich dazwischen
        const till = Math.min(seconds(c, kind) * 1000, c.uhr > 0 && kind !== "uhr" ? Math.max(1000, this.clockAt + c.uhr * 60000 - Date.now()) : Infinity); this.timer = setTimeout(() => this.show(), till);
    }
    scene(kind, th) {
        const { el } = this, box = (id, ...kids) => { const b = el("div"); b.id = id; b.append(...kids); return b; };
        if (kind === "uhr") { const t = el("p"); t.id = "stageTime"; return [t, el("small", "", new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }))]; }
        if (kind === "gedanke") return [box("stageText", el("p", "", short(clean(th[1], 4000))), el("small", "", th[2]))];
        if (kind === "zeichen") { const b = box("stageSign"); b.setAttribute("aria-hidden", "true"); this.pictures.paint(b); return [b]; }
        const b = box("stageGrow"), l = this.data().gelernt.at(-1); b.innerHTML = growSvg(...this.mind.growth()); return l ? [b, el("small", "", `Zuletzt gelernt: ${l.thema}`)] : [b];
    }
    clock() { const t = this.$("stageTime"); if (t) t.textContent = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }
    // Ein ganz neuer Gedanke kommt sofort
    fresh() { const n = this.data().gedanken.at(-1); if (this.on && n && n.id !== this.newest && this.cfg().gedanken) this.show("gedanke"); }
}
