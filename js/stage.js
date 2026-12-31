// Das Seelenbild im Vollbild: ein Bild nach dem anderen aus Gedanken, Symbolen, dem wachsenden Bild, Uhren, Sprüchen, eigenem Leben und Musik
import { Auge, eyeCfg } from "./auge.js";
import { clean } from "./data.js";
import { CLOCKS, clockSvg, tick } from "./clocks.js";
import { growWorld } from "./grow.js";
import { entsteht, gemalt } from "./pinsel.js";
import { erzaehlen } from "./malen.js";
import { likes, own, sayingBy, scenes } from "./life.js";
import { hues, lean } from "./lied.js";
import { PATTERNS, TONES, fitting, mixed, pattern } from "./patterns.js";
import { Pulse, pulseCfg } from "./pulse.js";
import { STILE } from "./styles.js";
export const BACKDROP = { rand: "Nur am Rand", zart: "Zart überall", voll: "Kräftig überall", aus: "Aus" }, MOVE = { aus: "Aus", sanft: "Sanft", lebhaft: "Lebhaft", wild: "Wild" };
// uhr: Minuten zwischen zwei Uhren, 0 zufällig, -1 nie. spruchMin: 0 nie. zeichenMin: 0 immer wieder, -1 nie.
export const CHOICE = {
    uhr: [[0, "Zufällig"], [2, "Alle 2 Min."], [5, "Alle 5 Min."], [10, "Alle 10 Min."], [15, "Alle 15 Min."], [30, "Alle 30 Min."], [60, "Jede Stunde"], [-1, "Nie"]],
    uhrSek: [[30, "30 Sek."], [60, "1 Min."], [120, "2 Min."], [180, "3 Min."], [300, "5 Min."], [600, "10 Min."]],
    gedankeSek: [[20, "20 Sek."], [40, "40 Sek."], [60, "1 Min."], [120, "2 Min."], [180, "3 Min."]],
    wechsel: [[30, "30 Sek."], [60, "1 Min."], [120, "2 Min."], [180, "3 Min."], [300, "5 Min."], [600, "10 Min."]],
    spruchMin: [[0, "Nie"], [30, "Etwa jede halbe Stunde"], [60, "Etwa jede Stunde"], [120, "Etwa alle 2 Stunden"], [240, "Etwa alle 4 Stunden"], [720, "Etwa zweimal am Tag"]],
    zeichenMin: [[0, "Immer wieder"], [60, "Höchstens stündlich"], [180, "Höchstens alle 3 Stunden"], [1440, "Einmal am Tag"], [-1, "Nie"]]
};
// Die Uhren samt der einfachen in der eigenen Schrift
export const FACES = { schrift: "In deiner Schrift", ...Object.fromEntries(Object.entries(CLOCKS).map(([k, c]) => [k, c.name])) }, DIGITAL = ["schrift", ...Object.keys(CLOCKS).filter((k) => CLOCKS[k].digital)];
const pickFrom = (list, v, or) => (list.some((x) => x[0] === v) ? v : or), within = (o, v, or) => (typeof v === "string" && Object.hasOwn(o, v) ? v : or), some = (o, l, or = []) => (Array.isArray(l) ? Object.keys(o).filter((k) => l.includes(k)) : or);
// Leere Listen heißen: zufällig aus allen, bei muster passend zu Wetter und Laune
export function stageCfg(o) {
    const c = o && typeof o === "object" ? o : {}, from = (k, or) => pickFrom(CHOICE[k], c[k], or);
    return {
        gedanken: c.gedanken !== false, wachsen: c.wachsen !== false, leben: c.leben !== false, musikbild: c.musikbild !== false, uhr: from("uhr", 0), uhrSek: from("uhrSek", 60), gedankeSek: from("gedankeSek", 40), wechsel: from("wechsel", 60), spruchMin: from("spruchMin", 120), zeichenMin: from("zeichenMin", 180),
        uhrMuster: within(PATTERNS, c.uhrMuster, ""), farben: within(BACKDROP, c.farben, "rand"), bewegung: within(MOVE, c.bewegung, "lebhaft"), muster: some(PATTERNS, c.muster), uhren: some(FACES, c.uhren), sekunden: c.sekunden !== false,
        stile: some(STILE, c.stile), uhrStile: some(STILE, c.uhrStile), wuchsStile: some(STILE, c.wuchsStile, ["klassisch"]), gern: Array.isArray(c.gern) ? c.gern.filter((x) => typeof x === "string") : [], musik: pulseCfg(c.musik), auge: eyeCfg(c.auge), decode: c.decode === true,
        // Was Artemis selbst entscheidet und wie viel es dabei nehmen soll, geprüft in choice.js
        frei: Array.isArray(c.frei) ? c.frei.filter((x) => typeof x === "string") : [], menge: c.menge && typeof c.menge === "object" ? c.menge : {}
    };
}
// Welche Art als Nächstes kommt. Gedanken zählen doppelt, Musik dreifach, dieselbe Art kommt nicht zweimal nacheinander.
export function kinds(c, has) { const l = [...(c.uhr === 0 ? ["uhr"] : []), ...(has.zeichen ? ["zeichen"] : []), ...(c.wachsen ? ["wachsen"] : []), ...(c.gedanken && has.gedanke ? ["gedanke", "gedanke"] : []), ...(c.leben && has.leben ? ["leben"] : []), ...(has.ich ? ["ich"] : []), ...(has.werk ? ["werk"] : []), ...(c.musikbild && has.musik ? ["musik", "musik", "musik"] : [])]; return l.length ? l : ["uhr"]; }
export const seconds = (c, kind) => (["gedanke", "spruch", "leben"].includes(kind) ? c.gedankeSek : kind === "uhr" && c.uhr > 0 ? Math.min(c.uhrSek, c.uhr * 60 - 20) : c.wechsel);
// Wie lange ein Bild bleibt, gezählt ab dem Moment, in dem es zu sehen ist. left: wann die Uhr fällig ist.
// Texte bleiben immer ihre ganze Zeit, andere Bilder mindestens 45 Sekunden. Erst danach darf die Uhr dazwischen.
export function stays(c, kind, left = Infinity) { const t = seconds(c, kind) * 1000, least = ["gedanke", "spruch", "leben", "ich"].includes(kind) ? t : Math.min(t, 45000); return Math.min(t, Math.max(least, left)); }
const any = (l) => l[Math.floor(Math.random() * l.length)], one = (l, not) => { const r = l.filter((x) => x !== not); return any(r.length ? r : l); };
// liked kommt öfter dran, ohne dass etwas dazukommt, das nicht ausgewählt ist
const fond = (l, liked) => [...l, ...l.filter((x) => liked.includes(x))];
const short = (t) => { t = t.replace(/\s+/g, " ").trim(); if (t.length <= 260) return t; const c = t.slice(0, 260), e = Math.max(c.lastIndexOf(". "), c.lastIndexOf("? "), c.lastIndexOf("! ")); return e > 60 ? c.slice(0, e + 1) : c.slice(0, c.lastIndexOf(" ")) + " …"; };
// Gemeinsame Momente bleiben aus dem Vollbild, solange das nicht erlaubt ist
export const showable = (d) => d.gedanken.filter((g) => !g.privat || d.denken.zeigen);

export class Stage {
    // tools: { $, el, mind, pictures, data(), cfg(), big(), low(), date(at), gone(key) Stunden seit dem letzten Mal, mark(key), song(), hear(z) was zu hören ist, ref(x) was gerade zu sehen ist, colors(), still(), weite() }
    constructor(tools) { Object.assign(this, tools, { kind: "", seen: new Map(), last: "", art: "", clockAt: 0, newest: "", form: {}, scale: 1, used: [] }); this.eye = new Auge({ $: this.$, el: this.el, still: this.still, cfg: () => this.cfg().auge, colors: this.tones, mood: this.gaze, doing: this.doing, hear: this.hear, plays: () => Boolean((this.song() || {}).playing) }); }
    get on() { return !this.$("stage").hidden; }
    open(want = "", what = {}) { this.clockAt = Date.now(); this.kind = this.art = ""; this.pictures.load().catch((e) => console.error(e)); clearInterval(this.beat); this.beat = setInterval(() => this.clock(), 1000); this.was = this.playing; this.show(want || (this.playing ? "musik" : this.cfg().gedanken && this.thought() ? "gedanke" : ""), true, { ...what, gewollt: Boolean(want) }); }
    close() { this.ref(null); clearInterval(this.beat); clearTimeout(this.timer); clearTimeout(this.fade); clearTimeout(this.malt); clearInterval(this.code); this.eye.close(); if (this.pulse) this.pulse.stop(); this.pulse = null; this.$("stageBack").replaceChildren(); this.$("stageIn").replaceChildren(); }
    get playing() { const s = this.song(); return Boolean(s && s.playing && this.cfg().musikbild); }
    likes(art) { return likes(this.data(), art).map((e) => e.text); }
    // Neue zuerst, danach der am längsten nicht gezeigte
    thought() {
        const d = this.data(), t = d.traeume.at(-1), l = d.gelernt.at(-1), all = showable(d).slice(-12).reverse().map((g) => [g.id, g.text, this.date(g.at), g.bild || ""]);
        if (t) all.splice(1, 0, [t.id, t.text, `Geträumt: ${t.titel}`, ""]); if (l) all.splice(2, 0, [l.id, l.text, `Gelernt: ${l.thema}`, ""]);
        return all.sort((a, b) => (this.seen.get(a[0]) || 0) - (this.seen.get(b[0]) || 0))[0] || null;
    }
    // Ein Spruch aus der Hälfte, die am längsten nicht dran war
    saying(c) { const l = this.data().sprueche; if (!this.data().denken.spruch || !c.spruchMin || !l.length) return null; const by = [...l].sort((a, b) => this.gone("s-" + b.id) - this.gone("s-" + a.id)); return any(by.slice(0, Math.max(1, Math.ceil(by.length / 2)))); }
    // Ein eigenes Bild: das am längsten nicht gezeigte, Neues und Lieblinge etwas öfter
    work(want) { const d = this.data(), m = d.denken.malen, l = d.werke; if (want) return l.find((w) => w.id === want) || l.at(-1) || null; if (!m.an || !m.zeigen || !this.big()) return null; const free = l.filter((w) => this.gone("w-" + w.id) > 3), pot = free.flatMap((w) => Array((w.herz ? 2 : 1) * (Date.now() - Date.parse(w.at) < 3 * 86400000 ? 3 : 1)).fill(w)); return pot.length ? any(pot) : null; }
    // Jedes Muster kommt einmal dran, bevor sich eines wiederholt. Ab und zu drängelt sich ein Liebling vor.
    turnOf(list) { const l = list.filter((x) => x !== this.art), love = l.filter((x) => this.likes("muster").includes(x)); if (love.length && Math.random() < 0.35) return any(love); let rest = l.filter((x) => !this.used.includes(x)); if (!rest.length) { this.used = []; rest = l; } const x = any(rest.length ? rest : list); this.used.push(x); return x; }
    backdrop(c, kind, want) {
        const tone = this.tone ? this.tone() : "", x = this.pictures.lib ? this.pictures.occasion : {}, list = c.muster.length ? c.muster : fitting(x, this.low()), art = want || (kind === "musik" ? "leer" : "") || (kind === "uhr" && c.uhrMuster) || this.turnOf(lean(tone, [...new Set(list)])), box = this.$("stageBack");
        if (kind !== "musik") this.art = art; box.dataset.art = art; box.replaceChildren(...(c.farben === "aus" ? [] : pattern(art, Math.random() * 2e9, hues(tone) || mixed(TONES).slice(0, 3))));
    }
    // want: "uhr", "zeichen", "wachsen", "gedanke", "musik", "spruch", "leben", "ich", "werk" oder leer. what: { muster, stil, uhr, werk } zeigt etwas Bestimmtes.
    show(want = "", first = false, what = {}) {
        if (!this.on) return;
        clearTimeout(this.timer); clearTimeout(this.fade); clearTimeout(this.malt); this.fixed = first ? this.fixed : "";
        const c = this.cfg(), d = this.data(), s = this.$("stage"), lib = this.pictures.lib, th = this.thought(), sign = Boolean((this.big() || this.fixed) && lib && (this.fixed || this.pictures.next())), due = c.uhr > 0 && Date.now() - this.clockAt >= c.uhr * 60000, say = this.saying(c), life = c.leben ? scenes(d, this.gone) : [], me = own(d), z = Boolean(me && lib && c.zeichenMin >= 0 && this.gone("ich") * 60 >= c.zeichenMin);
        const werk = this.work(want === "werk" ? what.werk || "neu" : ""), now = want || (due ? "uhr" : say && this.gone("spruch") * 60 >= c.spruchMin * this.scale ? "spruch" : one(kinds(c, { zeichen: sign, gedanke: th, leben: life.length, ich: z, werk, musik: this.playing }), this.kind)), can = { zeichen: sign, gedanke: th, spruch: say, leben: life.length, ich: z, werk, musik: this.playing };
        const kind = now in can && !can[now] ? (c.wachsen ? "wachsen" : "uhr") : now, scene = kind === "leben" ? any(life) : null;
        this.kind = kind; if (kind === "uhr") this.clockAt = Date.now(); if (kind === "ich") this.mark("ich"); if (scene) this.mark(scene.key, scene.auch); if (kind === "spruch") { this.mark("spruch", "s-" + say.id); this.scale = 0.6 + Math.random() * 0.8; }
        const neu = kind === "werk" && !this.still() && (want === "werk" || !(this.gone("w-" + werk.id) < 1e5)); if (kind === "werk") this.mark("w-" + werk.id); s.dataset.farben = c.farben; const place = ["wachsen", "musik", "werk"].includes(kind) ? "mitte" : one(["mitte", "oben", "unten"], this.place), draw = () => {
            this.place = place; s.dataset.bild = kind; s.dataset.ort = place; if (this.pulse) this.pulse.stop(); this.pulse = null; this.backdrop(c, kind, what.muster); const box = this.$("stageIn"); box.replaceChildren(...this.scene(c, kind, { th, say, scene, me, what, werk })); box.classList.remove("weg"); if (this.pulse) this.pulse.start(); this.clock(); this.decode(c); this.ref(this.about(kind, { th, say, scene, me, werk }));
        };
        if (kind === "gedanke") this.seen.set(th[0], Date.now()); this.newest = (showable(d).at(-1) || {}).id || "";
        const words = kind === "gedanke" ? short(clean(th[1], 4000)) : kind === "spruch" ? `„${say.text}“` : kind === "leben" ? `${scene.titel}\n${short(scene.text)}` : kind === "ich" ? me.text : kind === "werk" ? `${werk.text}\n${werk.satz}` : kind === "uhr" ? new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "";
        const later = this.eye.turn({ first, want: first ? what.gewollt : want, kind, quick: what.flott, draw, words }); if (later === null) { if (first) draw(); else { this.$("stageIn").classList.add("weg"); this.fade = setTimeout(draw, 700); } }
        // Es entsteht erst, wenn das Bild wirklich zu sehen ist. Der Titel kommt danach
        if (neu) this.malt = setTimeout(() => { const b = this.$("stageWerk"), t = this.$("stageText"); if (!b) return; const n = entsteht(b, werk); if (t && t.animate) t.animate([{ opacity: 0 }, { opacity: 1 }], { delay: n * 1000, duration: 1400, fill: "backwards" }); }, later || (later === null && !first ? 701 : 0));
        const born = later || 0; this.timer = setTimeout(() => this.show(), born + stays(c, kind, c.uhr > 0 && kind !== "uhr" ? this.clockAt + c.uhr * 60000 - Date.now() - born : Infinity));
    }
    // Worauf sich eine Rückfrage beziehen kann, solange dieses Bild steht
    about(kind, { th, say, scene, me, werk }) {
        if (kind === "werk") return { art: "werk", id: werk.id, text: erzaehlen(werk) };
        if (kind === "gedanke") return { art: /^Geträumt/.test(th[2]) ? "traum" : /^Gelernt/.test(th[2]) ? "gelernt" : "gedanke", id: th[0], text: clean(th[1], 900), bild: th[3] };
        if (kind === "spruch") return { art: "spruch", id: say.id, text: say.text }; if (kind === "leben") return { art: "leben", id: scene.key, text: scene.text, bild: scene.bild, ...scene.bezug };
        return kind === "ich" ? { art: "ich", id: "ich", text: me.text, bild: me.bild } : kind === "zeichen" && this.drawn ? { art: "bild", id: this.drawn, text: "", bild: this.drawn } : null;
    }
    // Texte entschlüsseln sich: vorn steht schon der Satz, dahinter flackern Zeichen. Dauert zwei Sekunden und verschiebt nichts.
    decode(c) {
        clearInterval(this.code); const e = this.$("stageIn").querySelector("#stageText p"), t = e ? e.textContent : ""; if (!c.decode || t.length < 4 || t.length > 700 || this.still() || this.$("stage").dataset.auge === "frei") return;
        let n = 0; const steps = 22, step = () => { n++; if (n >= steps || !e.isConnected) { e.textContent = t; clearInterval(this.code); return; } const till = Math.ceil((t.length * n) / steps), rest = this.el("span", "spaeter", t.slice(till + 14)); e.replaceChildren(t.slice(0, till) + t.slice(till, till + 14).replace(/\S/g, () => any([..."01<>/#+="])), rest); }; step(); this.code = setInterval(step, 85);
    }
    // Ein Stil aus den erlaubten, möglichst ein anderer als zuletzt
    style(key, list, want) { const s = want && list.includes(want) ? want : one(fond(list.length ? list : Object.keys(STILE), this.likes("stile")), this.form[key]); this.form[key] = s; return s; }
    sign(id, stil) { const b = this.el("div"), lib = this.pictures.lib; b.setAttribute("aria-hidden", "true"); if (lib) b.innerHTML = lib.moving(id, any(lib.enters(stil)), stil); const up = b.querySelector(".gm-auf"); if (up) setTimeout(() => { up.className = "gm-auf"; const st = up.querySelector(".st"); if (st) st.className = st.className.replace(/ gm-\w+/, ""); }, 4200); return b; }
    scene(c, kind, { th, say, scene, me, what, werk }) {
        const { el } = this, box = (id, ...kids) => { const b = el("div"); b.id = id; b.append(...kids); return b; }, small = (id) => { const b = this.sign(id, this.style("stile", c.stile)); b.className = "klein"; return b; }, lib = this.pictures.lib && this.big(); this.drawn = "";
        if (kind === "uhr") {
            const face = what.uhr || one(c.uhren.length ? c.uhren : Object.keys(FACES), this.form.uhr), day = () => el("small", "", new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })); this.form.uhr = face;
            if (face === "schrift") { const t = el("p"); t.id = "stageTime"; return [t, day()]; }
            const b = box("stageClock"), n = new Date(); b.setAttribute("role", "img"); b.dataset.uhr = face; b.dataset.stil = this.style("uhrStile", c.uhrStile, what.stil); b.innerHTML = clockSvg(face, [n.getHours(), n.getMinutes(), n.getSeconds()], c.sekunden, b.dataset.stil, true, this.weite()); return [b, day()];
        }
        if (kind === "gedanke") return [...(th[3] && lib ? [small(th[3])] : []), box("stageText", el("p", "", short(clean(th[1], 4000))), el("small", "", th[2]))];
        if (kind === "spruch") { const b = box("stageText", el("p", "", `„${say.text}“`), el("small", "", sayingBy(say, this.mind.soul.soul.name))); b.className = "spruch"; return [b]; }
        if (kind === "leben") return [...(scene.bild && lib ? [small(scene.bild)] : []), box("stageText", el("small", "oben", scene.titel), el("p", "", short(scene.text)))];
        if (kind === "ich") { const b = this.sign(me.bild, this.style("stile", c.stile, what.stil)); b.id = "stageSign"; return [b, box("stageText", el("small", "oben", "Das bin ich"), el("p", "", me.text))]; }
        if (kind === "zeichen") { const b = this.sign(this.pictures.now, this.style("stile", c.stile, what.stil)); b.id = "stageSign"; b.dataset.stil = this.form.stile; b.dataset.motif = this.drawn = this.pictures.now; return [b]; }
        if (kind === "werk") { const b = box("stageWerk"); b.dataset.format = werk.format; b.setAttribute("role", "img"); b.setAttribute("aria-label", `Gemaltes Bild „${werk.text}“`); b.innerHTML = gemalt(werk); return [b, box("stageText", el("p", "", werk.text), ...(werk.satz ? [el("small", "", werk.satz)] : []))]; }
        if (kind === "musik") return this.music();
        const b = box("stageGrow"), l = this.data().gelernt.at(-1); b.dataset.stil = this.style("wuchsStile", c.wuchsStile, what.stil); b.innerHTML = growWorld(...this.mind.growth(), b.dataset.stil); return l ? [b, el("small", "", `Zuletzt gelernt: ${l.thema}`)] : [b];
    }
    // Die Musik als Form rund um den Kreis, mit Zeit, Länge und Titel
    music() {
        const { el } = this, ring = el("canvas"), low = el("canvas", "unten"), disc = el("div"), id = (e, i) => { e.id = i; return e; }; disc.id = "stageMusic"; disc.innerHTML = '<svg viewBox="0 0 290 290" aria-hidden="true"><circle cx="145" cy="145" r="141" fill="none" stroke="#38383D" stroke-width="7"/><circle id="stageArc" cx="145" cy="145" r="141" fill="none" class="arc" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 145 145)"/></svg>';
        const mid = el("div", "zeit"); mid.append(id(el("b"), "stageSongTime"), id(el("small"), "stageSongAll")); disc.prepend(ring); disc.append(mid); if (this.cfg().farben !== "aus") this.$("stageBack").append(low);
        this.pulse = new Pulse(ring, low.isConnected ? low : null, () => { const s = this.song() || {}, m = this.cfg().musik; return { cfg: m, colors: this.colors(m), song: s.titel || "", on: Boolean(s.playing), hear: this.hear }; }, this.still);
        return [disc, id(el("small"), "stageLine"), id(el("p"), "stageSong"), id(el("small"), "stageWho")];
    }
    clock() {
        if (!this.on) return; const n = new Date(), t = this.$("stageTime"), d = this.$("stageClock"), m = this.$("stageSong"), put = (id, x) => { const e = this.$(id); if (e.textContent !== x) e.textContent = x; };
        if (t) put("stageTime", n.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }));
        if (d) { tick(d, n); const l = n.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); if (d.getAttribute("aria-label") !== l) d.setAttribute("aria-label", l); }
        if (m) { const s = this.song(); if (!s || !s.playing) return this.show(); put("stageSong", s.titel); put("stageWho", s.wer); put("stageSongTime", s.zeit); put("stageSongAll", s.laenge); put("stageLine", [s.zeit, s.laenge].filter(Boolean).join("  ")); this.$("stageArc").setAttribute("stroke-dasharray", `${s.teil.toFixed(2)} 100`); if (this.pulse) this.pulse.start(); }
        // Beginnt Musik, während das Bild offen ist, gehört ihr der nächste Auftritt
        else if (this.playing && !this.was) this.show("musik"); this.was = this.playing;
    }
    // Ein ganz neuer Gedanke kommt sofort
    fresh() { const n = showable(this.data()).at(-1); if (this.on && n && n.id !== this.newest && this.cfg().gedanken) { this.seen.delete(n.id); this.show("gedanke"); } }
}
