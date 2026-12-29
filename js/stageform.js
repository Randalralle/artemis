// Die Einstellungen des Seelenbilds. Fast alles lässt sich selbst wählen, dem Zufall überlassen oder Artemis.
import { EYE, eyePreview } from "./auge.js";
import { PLAYS } from "./einfall.js";
import { clockSvg } from "./clocks.js";
import { AMOUNT, amount, OPEN, told } from "./choice.js";
import { growSvg } from "./grow.js";
import { PATTERNS, PREVIEW } from "./patterns.js";
import { EVERY, paintRing, PULSE, Pulse, RINGS, SETS } from "./pulse.js";
import { STILE } from "./styles.js";
import { BACKDROP, CHOICE, DIGITAL, FACES, MOVE } from "./stage.js";
const SOUL = "Artemis entscheidet", SAMPLE = Array.from({ length: 24 }, (_, i) => ({ id: "beispiel" + i, depth: 1 + ((i * 7) % 6) })), names = (o) => Object.entries(o).map(([k, n]) => [k, n.name || n]), same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const DRAWN = Object.keys(FACES).filter((k) => !DIGITAL.includes(k));
// [Überschrift, was „Ansehen“ zeigt, Felder]. Feld: [Art, Name, Text, Werte, Hinweis]
const GROUPS = [
    ["Gedanken und Leben", "gedanke", [["an", "gedanken", "Eigene Gedanken zeigen"], ["wahl", "gedankeSek", "Text erlischt nach", CHOICE.gedankeSek], ["an", "leben", "Eigenes Leben zeigen", null, "Die große Frage, Vermutungen und der Monatsrückblick. Gemeinsame Momente erscheinen nur, wenn du es im Innenleben erlaubst."], ["wahl", "spruchMin", "Sprüche zeigen", CHOICE.spruchMin], ["an", "decode", "Texte entschlüsseln sich", null, "Vorn steht schon der Satz, dahinter flackern noch Zeichen, wie im Film."]]],
    ["Symbole", "zeichen", [["liste", "stile", "Zeichenstil", STILE], ["wahl", "bewegung", "Symbole bewegen", Object.entries(MOVE)], ["gern", "gern", "Lieblingsarten"], ["wahl", "zeichenMin", "Sein eigenes Zeichen zeigen", CHOICE.zeichenMin], ["wahl", "wechsel", "Symbole und wachsendes Bild bleiben", CHOICE.wechsel]]],
    ["Wachsendes Bild", "wachsen", [["an", "wachsen", "Wachsendes Bild zeigen"], ["liste", "wuchsStile", "Zeichenstil", STILE]]],
    ["Uhr", "uhr", [["wahl", "uhr", "Uhr einblenden", CHOICE.uhr], ["wahl", "uhrSek", "Uhr bleibt", CHOICE.uhrSek], ["liste", "uhren", "Welche Uhren", FACES], ["an", "sekunden", "Sekundenzeiger"], ["liste", "uhrStile", "Zeichenstil der Uhren", STILE], ["wahl", "uhrMuster", "Muster hinter der Uhr", [["", "Wie sonst auch"], ...Object.entries(PATTERNS)]]]],
    ["Auge", "", [["schau"], ["awahl", "modus", "Artemis zeigt sich als Auge", EYE.modus, "Es schwebt, schaut umher und blinzelt. Auf der Startseite und im Vollbild werden seine Linien zu Symbolen und zur Uhrzeit, bei Musik sitzt es im Ring."], ["awahl", "art", "Aussehen", EYE.art], ["awahl", "groesse", "Größe", EYE.groesse], ["awahl", "start", "Auf der Startseite", EYE.start], ["awahl", "zeigt", "Daraus entstehen auf der Startseite", EYE.zeigt], ["awahl", "sekunden", "So lange bleibt das Auge", EYE.sekunden], ["awahl", "halten", "So lange bleiben Uhrzeit und Bilder auf der Startseite", EYE.halten], ["awahl", "tempo", "Schweben", EYE.tempo], ["aan", "musik", "Im Musikbild in der Mitte"], ["aan", "tanz", "Tanzt zur Musik", null, "Sanft, wenn die Musik ruhig ist, und wild, wenn sie abgeht. Dabei ist es etwas kleiner."], ["awahl", "spiel", "Kleine Einfälle", EYE.spiel, "Es versteckt sich, hüpft, kullert, niest oder bekommt Besuch von einem Schmetterling."], ["vor"], ["aan", "funke", "Jagt ab und zu einem Lichtfunken nach"], ["aan", "spar", "Sparsamer zeichnen", null, "Schont den Akku."]]],
    ["Hintergrund", "", [["wahl", "farben", "Hintergrundfarben", Object.entries(BACKDROP)], ["liste", "muster", "Muster", PATTERNS]]],
    ["Musikbild", "musik", [["an", "musikbild", "Zeigen, solange Musik läuft"], ["probe"], ["mwahl", "gehoer", "Artemis hört mit", Object.entries(PULSE.gehoer), "Freie Musik lädt es dafür ein zweites Mal, das kostet etwas Datenvolumen. Mit Mikrofon hört es auch YouTube und Radio aus dem Lautsprecher, nicht aus Kopfhörern. Der Ton bleibt im Gerät. Manche iPhones machen die Musik dabei leiser oder halten sie an, dann schaltet es das Mikrofon wieder aus."], ["liste", "formen", "Form", RINGS], ["mwahl", "wechsel", "Neue Form", EVERY], ["mwahl", "kraft", "Ausschlag", Object.entries(PULSE.kraft)], ["mwahl", "dicke", "Dicke", Object.entries(PULSE.dicke)], ["mwahl", "farbart", "Farben verteilen", Object.entries(PULSE.farbart)], ["bunt"], ["mwahl", "drehen", "Drehen", Object.entries(PULSE.drehen)], ["man", "ringe", "Ringe beim Schlag"], ["mwahl", "rand", "Unten am Rand", Object.entries(PULSE.rand)]]]
];
const EYES = { modus: "augeModus", art: "augeArt", groesse: "augeGroesse", spiel: "augeSpiel", tempo: "augeTempo" };
const MUSIC = new Set(["formen", "kraft", "dicke", "farbart", "drehen", "rand"]);

export class StageForm {
    // tools: { form, el, cfg() roh, wahl(), colors(musik), still(), lib(), shape() Gestalt, now() wirksam, weite(), save(part), show(kind) }
    constructor(tools) {
        Object.assign(this, tools, { kept: {}, boxes: {} }); const { el, form } = this;
        form.append(el("p", "hint", "Das Vollbild, das du mit einem Tipp auf die Uhr öffnest. Wischen zeigt das nächste Bild, Tippen schließt es. Bei „Artemis entscheidet“ wählt es beim Nachdenken selbst, ohne eigene Anfrage."));
        for (const [title, kind, fields] of GROUPS) {
            const d = el("details"), s = el("summary", "", title); d.append(s, ...fields.flatMap((f) => this.field(...f)));
            if (kind) { const b = el("button", "", "Ansehen"); b.type = "button"; b.dataset.zeige = kind; b.onclick = () => this.show(kind); d.append(b); }
            d.ontoggle = () => this.view(); form.append(d);
        }
        const b = el("button", "", "Seelenbild ansehen"); b.type = "button"; b.id = "stageShow"; b.onclick = () => this.show(""); form.append(b);
        form.onsubmit = (e) => e.preventDefault(); form.onchange = (e) => this.changed(e.target);
    }
    field(type, key, text, list, hint) {
        const { el } = this, lab = (t, e, cls) => { const l = el("label", cls, t); l.append(e); return l; }, pick = (name, l) => { const s = el("select"); s.name = name; s.append(...l.map(([v, n]) => new Option(n, v))); return s; }, note = () => { const n = el("small", "wahltext"); n.dataset.fuer = key; return n; };
        if (type === "schau") { const b = el("div", "augenprobe"), c = el("canvas"); c.width = c.height = 420; c.setAttribute("aria-hidden", "true"); b.append(c); this.eye = c; return [b]; }
        if (type === "vor") { const s = pick("vor", [["", "Aussuchen …"], ...Object.entries(PLAYS).map(([k, x]) => [k, x[2]])]); this.demo = lab("Einfall auf der Startseite vorführen", s); return [this.demo]; }
        if (type === "aan") { const i = el("input"); i.type = "checkbox"; i.name = "a_" + key; return [lab(text, i, "switch"), ...(hint ? [el("p", "hint", hint)] : [])]; }
        if (type === "awahl") { const o = EYES[key], l = lab(text, pick("a_" + key, o ? [...list, ["seele", SOUL]] : list)); if (o) { const n = el("small", "wahltext"); n.dataset.fuer = o; l.append(n); } return [l, ...(hint ? [el("p", "hint", hint)] : [])]; }
        if (type === "an" || type === "man") { const i = el("input"); i.type = "checkbox"; i.name = type === "man" ? "m_" + key : key; return [lab(text, i, "switch"), ...(hint ? [el("p", "hint", hint)] : [])]; }
        if (type === "wahl" || type === "mwahl") { const k = OPEN[key] && (type === "wahl" || MUSIC.has(key)), l = lab(text, pick(type === "mwahl" ? "m_" + key : key, k ? [...list, ["seele", SOUL]] : list)); if (k) l.append(note()); return [l, ...(hint ? [el("p", "hint", hint)] : [])]; }
        if (type === "gern") { const l = lab(text, pick("w_gern", [["", "Wie bei den großen Symbolen eingestellt"], ["seele", SOUL]])); l.append(note()); const n = lab("Wie viele", pick("n_gern", Object.entries(AMOUNT))); return [l, n]; }
        if (type === "liste") {
            const extra = key === "uhren" ? [["digital", "Zufällig, nur Ziffern"], ["gezeichnet", "Zufällig, nur Zeiger und Bilder"]] : [], l = lab(text, pick("w_" + key, [["", key === "muster" ? "Zufällig, passend zu Wetter und Laune" : "Zufällig aus allen"], ...extra, ["eigen", "Ich wähle aus"], ["seele", SOUL]])); l.append(note());
            const n = lab("Wie viele", pick("n_" + key, Object.entries(AMOUNT))), t = el("div", "tiles"); t.setAttribute("role", "group"); t.setAttribute("aria-label", text); if (key === "muster") t.id = "patterns"; this.boxes[key] = t;
            for (const [k, name] of names(list)) { const b = el("button"); b.type = "button"; b.dataset.wert = k; b.append(el("i", "prob"), el("span", "", name)); b.onclick = () => { const now = this.list(key), x = now.includes(k) ? now.filter((y) => y !== k) : [...now, k]; if (x.length) this.put(key, x); }; t.append(b); }
            return [l, n, t, ...(key === "muster" ? [Object.assign(el("p", "hint", "Die Hintergrundfarben stehen auf „Aus“, deshalb ist kein Muster zu sehen."), { id: "patternHint" })] : [])];
        }
        if (type === "probe") { const b = el("div", "musikprobe"), c = el("canvas"), l = el("canvas", "unten"); this.probe = [c, l]; b.append(c, l); return [b, el("p", "hint", "Freie Musik kann Artemis wirklich hören. YouTube und Radio darf eine Webseite nicht mithören, dort schlägt das Bild zu einem eigenen Takt.")]; }
        const sets = el("div", "tiles"), row = el("div", "farben4"), l = lab("Farben", pick("w_musikFarben", [["", "Wie die App"], ["eigen", "Ich wähle aus"], ["seele", SOUL]])), n = el("small", "wahltext"); n.dataset.fuer = "musikFarben"; l.append(n); this.sets = sets; this.four = row;
        for (const k in SETS) { const b = el("button"), i = el("i", "prob streifen"); b.type = "button"; b.dataset.wert = k; for (const f of SETS[k].slice(1)) { const u = el("u"); u.style.background = f; i.append(u); } b.append(i, el("span", "", SETS[k][0])); b.onclick = () => this.music({ farben: SETS[k].slice(1) }); sets.append(b); }
        for (let i = 0; i < 4; i++) { const c = el("input"); c.type = "color"; c.name = "f_" + i; c.setAttribute("aria-label", `Farbe ${i + 1}`); row.append(c); } return [l, sets, row];
    }
    list(k) { const c = this.cfg(); return k === "formen" ? c.musik.formen : c[k]; }
    put(k, l) { this.kept[k] = l; return k === "formen" ? this.music({ formen: l }) : this.save({ [k]: l }); }
    music(part) { return this.save({ musik: { ...this.cfg().musik, ...part } }); }
    // Artemis entscheiden lassen oder die Wahl zurücknehmen
    free(k, on) { const l = this.cfg().frei.filter((x) => x !== k); return on ? [...l, k] : l; }
    changed(t) {
        if (t.name === "vor") { const k = t.value; t.value = ""; return k && this.play(k); }
        const [, pre, name] = /^(?:([wnmfa])_)?(\w+)$/.exec(t.name) || []; if (!name) return; const c = this.cfg(), key = pre === "f" ? "" : name;
        if (pre === "a") { const o = EYES[key], frei = o ? this.free(o, t.value === "seele") : c.frei, v = t.type === "checkbox" ? t.checked : ["groesse", "sekunden", "halten"].includes(key) ? Number(t.value) : t.value; return this.save({ frei, ...(t.value === "seele" ? {} : { auge: { ...c.auge, [key]: v } }) }); }
        if (pre === "n") return this.save({ menge: { ...c.menge, [key]: t.value } });
        if (pre === "f") return this.music({ farben: [...this.four.children].map((x) => x.value.toUpperCase()) });
        if (pre === "w") {
            const frei = this.free(key, t.value === "seele"); if (t.value === "seele" || key === "gern") return this.save({ frei });
            if (key === "musikFarben") return this.save({ frei, musik: { ...c.musik, farben: t.value ? (c.musik.farben.length ? c.musik.farben : this.colors({ farben: [] }).map((x) => x.toUpperCase())) : [] } });
            const now = this.list(key), first = key === "muster" ? ["wellen", "aurora", "linien", "kreise", "sterne"] : key === "stile" || key === "uhrStile" || key === "wuchsStile" ? ["klassisch"] : key === "formen" ? ["spitzen"] : ["schrift", "schlicht", "mondpfeil"];
            const l = { digital: DIGITAL, gezeichnet: DRAWN, eigen: this.kept[key] || (now.length && !this.group(key, now) ? now : first) }[t.value] || []; return this.save(key === "formen" ? { frei, musik: { ...c.musik, formen: l } } : { frei, [key]: l });
        }
        const v = t.type === "checkbox" ? t.checked : t.value, num = pre === "m" ? key === "wechsel" : Object.hasOwn(CHOICE, key);
        if (OPEN[key] && t.type !== "checkbox" && (pre !== "m" || MUSIC.has(key))) { const frei = this.free(key, v === "seele"); if (v === "seele") return this.save({ frei }); return this.save(pre === "m" ? { frei, musik: { ...c.musik, [key]: v } } : { frei, [key]: num ? Number(v) : v }); }
        return pre === "m" ? this.music({ [key]: num ? Number(v) : v }) : this.save({ [key]: num ? Number(v) : v });
    }
    group(k, l) { return k !== "uhren" ? "" : same(l, DIGITAL) ? "digital" : same(l, DRAWN) ? "gezeichnet" : ""; }
    async preview(key, box) {
        const stil = this.cfg().uhrStile, sig = key + (key === "wuchsStile" ? this.shape() : key === "uhren" ? stil.join() + this.weite() : key === "formen" ? this.colors(this.cfg().musik).join() : ""); if (box.dataset.gemalt === sig) return; box.dataset.gemalt = sig;
        const lib = key === "stile" ? await this.lib() : null, H = 'viewBox="0 0 60 40" fill="none" stroke-linecap="round" aria-hidden="true"';
        for (const b of box.children) {
            const k = b.dataset.wert, i = b.firstChild;
            if (key === "formen") { const c = this.el("canvas"); i.replaceChildren(c); paintRing(c, k, this.colors(this.cfg().musik)); continue; }
            i.innerHTML = key === "muster" ? `<svg ${H}>${PREVIEW[k]}</svg>` : key === "stile" ? lib.motif("lotus", k) : key === "wuchsStile" ? growSvg(this.shape(), SAMPLE, 3, k, "kachel") : key === "uhrStile" ? clockSvg("mondpfeil", [10, 9, 36], true, k, false) : k === "schrift" ? "<b>10:09</b>" : clockSvg(k, [10, 9, 36], true, stil.length === 1 ? stil[0] : "klassisch", false, this.weite());
        }
    }
    view() {
        const c = this.cfg(), f = this.form.elements, w = this.wahl(), hide = (name, on) => { const e = f[name]; e.closest("label").hidden = on; };
        for (const g of GROUPS) for (const [type, key] of g[2]) {
            if (type === "aan") { f["a_" + key].checked = c.auge[key]; continue; } if (type === "awahl") { f["a_" + key].value = EYES[key] && c.frei.includes(EYES[key]) ? "seele" : c.auge[key]; continue; }
            const free = c.frei.includes(key), from = type[0] === "m" ? c.musik : c;
            if (type === "an" || type === "man") f[type === "man" ? "m_" + key : key].checked = from[key];
            else if (type === "wahl" || type === "mwahl") f[type === "mwahl" ? "m_" + key : key].value = free && (type === "wahl" || MUSIC.has(key)) ? "seele" : from[key];
            else if (type === "gern") { f.w_gern.value = free ? "seele" : ""; f.n_gern.value = amount(c, key); hide("n_gern", !free); }
            else if (type === "liste") {
                const l = this.list(key), box = this.boxes[key]; f["w_" + key].value = free ? "seele" : !l.length ? "" : this.group(key, l) || "eigen"; f["n_" + key].value = amount(c, key); hide("n_" + key, !free);
                box.hidden = f["w_" + key].value !== "eigen"; for (const b of box.children) b.setAttribute("aria-pressed", l.includes(b.dataset.wert)); if (!box.hidden && box.closest("details").open) this.preview(key, box).catch((e) => console.error(e));
            }
        }
        const mf = c.frei.includes("musikFarben"), own = c.musik.farben; f.w_musikFarben.value = mf ? "seele" : own.length ? "eigen" : ""; this.sets.hidden = this.four.hidden = mf || !own.length;
        for (const b of this.sets.children) b.setAttribute("aria-pressed", same(SETS[b.dataset.wert].slice(1), own)); own.forEach((x, i) => { f["f_" + i].value = x.toLowerCase(); });
        for (const n of this.form.querySelectorAll(".wahltext")) { const k = n.dataset.fuer; n.hidden = !c.frei.includes(k); n.textContent = n.hidden ? "" : told(c, w, k); }
        const off = c.auge.modus === "aus" && !c.frei.includes("augeModus"); for (const k of ["art", "groesse", "sekunden", "tempo", "spiel", "musik", "tanz", "funke", "spar"]) hide("a_" + k, off || (k === "sekunden" && f.a_modus.value === "immer") || (k === "tanz" && !c.auge.musik)); f.a_tanz.closest("label").nextElementSibling.hidden = f.a_tanz.closest("label").hidden; for (const k of ["start", "zeigt", "halten"]) hide("a_" + k, c.auge.modus !== "zwischen" && !c.frei.includes("augeModus"));
        this.demo.hidden = off; if (this.eye.closest("details").open) { if (!this.look) this.look = eyePreview(this.eye, () => ({ c: this.now().auge, colors: this.tones() }), this.still); this.look(); }
        hide("uhrSek", !(c.uhr > 0) || c.frei.includes("uhr")); hide("uhrMuster", c.uhr < 0); hide("gedankeSek", !c.gedanken && !c.leben && !c.spruchMin); hide("m_wechsel", c.musik.formen.length === 1 && !c.frei.includes("formen"));
        this.form.querySelector("#patternHint").hidden = c.farben !== "aus";
        if (this.probe[0].closest("details").open) { if (!this.pulse) this.pulse = new Pulse(...this.probe, () => { const m = this.now().musik; return { cfg: m, colors: this.colors(m), song: "Probe" + Math.floor(Date.now() / 8000), on: Boolean(this.probe[0].offsetParent) }; }, this.still); this.pulse.once(); }
    }
}
