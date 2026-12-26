// Die Seite „Innenleben“ und das Seelenbild im Vollbild
import { clean, remove, STYLES, SHAPES } from "./data.js";
import { FORMS, growSvg } from "./grow.js";
import { moodView } from "./home.js";
const STYLE_NAMES = { normal: "Normal", laune: "Nach Laune", zufall: "Zufällig", verrueckt: "Verrückt", witzig: "Witzig", philosophisch: "Philosophisch", poetisch: "Poetisch", staunend: "Staunend", mystisch: "Mystisch" };
const SHAPE_NAMES = { selbst: "Artemis entscheidet", zufall: "Zufall", wechsel: "Jeden Tag anders", ...FORMS }, PER_DAY = [1, 2, 3, 4, 6, 8, 12, 16, 24, 36, 48];
const SAMPLE = Array.from({ length: 24 }, (_, i) => ({ id: "beispiel" + i, depth: 1 + ((i * 7) % 6) }));
const clock = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const date = (t) => { const d = new Date(t), days = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(d).setHours(12, 0, 0, 0)) / 86400000); return `${days === 0 ? "Heute" : days === 1 ? "Gestern" : d.toLocaleDateString("de-DE", { day: "numeric", month: "long" })}, ${clock(t)}`; };

export class Inner {
    constructor(state, mind, tools) {
        Object.assign(this, { state, mind, ...tools, shown: { gedanken: 8, traeume: 5, gelernt: 10, meinungen: 10, vorhaben: 10 }, signs: {}, spot: 0 });
        const { $ } = this, f = $("mindForm").elements;
        for (const n of PER_DAY) f.proTag.append(new Option(n, n));
        for (const s of STYLES) f.denkart.append(new Option(STYLE_NAMES[s], s));
        for (const s of SHAPES) f.gestalt.append(new Option(SHAPE_NAMES[s], s));
        for (const s in FORMS) { const b = this.el("button", ""); b.type = "button"; b.dataset.form = s; b.innerHTML = growSvg(s, SAMPLE, 3); b.append(FORMS[s]); b.onclick = () => { f.gestalt.value = s; this.saveForm(); }; $("shapes").append(b); }
        $("mindForm").onsubmit = (e) => e.preventDefault();
        $("mindForm").onchange = () => this.saveForm();
        $("seedForm").onsubmit = (e) => { e.preventDefault(); const seed = clean($("seed").value, 300); this.run(e.submitter, async () => { const g = await this.mind.think({ seed }); $("seed").value = ""; if (!g) throw Object.assign(new Error("Diesmal kam nur ein alter Gedanke. Versuch es noch einmal."), { friendly: true }); }); };
        $("growBox").onclick = $("orb").onclick = () => this.open();
        $("stage").onclick = () => this.close();
        $("stage").onkeydown = (e) => { if (["Escape", "Enter", " "].includes(e.key)) { e.preventDefault(); this.close(); } };
    }
    get d() { return this.state.data; }

    saveForm() {
        const f = this.$("mindForm").elements, v = { at: new Date().toISOString(), proTag: Number(f.proTag.value), von: f.von.value || this.d.denken.von, bis: f.bis.value || this.d.denken.bis, denkart: f.denkart.value, gestalt: f.gestalt.value };
        for (const k of ["an", "traeume", "lernen", "meinungen", "vorhaben"]) v[k] = f[k].checked;
        // Beim Einschalten zählt es ab jetzt
        if (v.an && !this.d.denken.an) this.d.stand = v.at;
        this.d.denken = v; this.mind.random = "";
        this.draw();
        return this.run(null, this.save);
    }

    draw(all) {
        const { $, d, mind } = this;
        if (!$("stage").hidden) this.paintStage();
        if ($("inner").hidden) return;
        if (all) this.signs = {};
        const once = (k, v, job) => { const s = JSON.stringify(v); if (this.signs[k] !== s) { this.signs[k] = s; job(); } }, g = mind.growth();
        once("bild", g, () => { $("growBox").innerHTML = growSvg(...g); });
        const n = d.gelernt.length;
        $("growText").textContent = !d.denken.lernen && !n ? "Lernen ist ausgeschaltet." : n ? `${FORMS[g[0]]} aus ${n === 1 ? "einem gelernten Thema" : n + " gelernten Themen"}. Tippe für das Vollbild.${d.denken.gestalt === "selbst" && d.gestalt.warum ? ` Artemis hat die Gestalt gewählt: ${d.gestalt.warum}` : ""}` : "Noch ein Keim. Mit jedem gelernten Thema wächst er.";
        const next = mind.next();
        $("mindState").textContent = mind.busy ? `Es ${mind.busy} …` : mind.error ? mind.error : next ? `Nächster Gedanke gegen ${clock(next)}, wenn die App offen ist` : "Es denkt nur, wenn du es bittest";
        $("seedForm").querySelector("button").disabled = Boolean(mind.busy);
        once("form", d.denken, () => {
            const f = $("mindForm").elements, c = d.denken;
            if (![...f.proTag.options].some((o) => Number(o.value) === c.proTag)) f.proTag.append(new Option(c.proTag, c.proTag));
            for (const k of ["proTag", "von", "bis", "denkart", "gestalt"]) if (f[k].value !== String(c[k])) f[k].value = c[k];
            for (const k of ["an", "traeume", "lernen", "meinungen", "vorhaben"]) f[k].checked = c[k];
            $("cost").textContent = `Höchstens ${c.proTag + (c.traeume ? 1 : 0)} Anfragen an Gemini am Tag, wenn alles beim ersten Mal klappt.`;
            for (const b of $("shapes").children) b.setAttribute("aria-pressed", b.dataset.form === c.gestalt);
        });
        const m = mind.soul.mood();
        once("laune", [m, d.launen], () => {
            const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), l = document.createElementNS(s.namespaceURI, "path"), w = d.launen.slice(-40), view = moodView(this.el, m, d.launen.slice(-6).reverse());
            s.id = "curve"; s.setAttribute("viewBox", "0 0 100 100"); s.setAttribute("preserveAspectRatio", "none"); s.setAttribute("aria-hidden", "true"); l.setAttribute("d", w.map((x, i) => `${i ? "L" : "M"}${((i / Math.max(1, w.length - 1)) * 100).toFixed(1)} ${100 - x.wert}`).join("")); s.append(l);
            if (w.length > 2) view.splice(3, 0, s);
            $("moodBox").replaceChildren(...view);
        });
        const small = (t) => this.el("small", "", t);
        this.list("gedanken", "listThoughts", "Noch keine Gedanken.", (g) => [this.el("p", "", g.text), small(date(g.at) + (g.zu ? ` · zu „${g.zu}“` : ""))], (g) => [["Darüber reden", () => this.talkAbout(`Du hast gedacht: „${g.text}“ `)]]);
        this.list("traeume", "listDreams", "Noch keine Träume.", (t) => this.dream(t), (t) => [[t.deutung ? "Neu deuten" : "Deuten", () => this.mind.interpret(t.id)], ["Darüber reden", () => this.talkAbout(`Du hast geträumt: „${t.titel}“ `)]]);
        this.list("gelernt", "listLearned", "Noch nichts gelernt.", (g) => [this.el("h4", "", g.thema), this.el("p", "", g.text), small(g.tiefe > 1 ? `${g.tiefe}-mal vertieft, zuletzt ${date(g.neu || g.at)}` : date(g.at))]);
        this.list("meinungen", "listOpinions", "Noch keine Meinungen.", (m) => [this.el("h4", "", m.thema), this.el("p", "", m.text), small(date(m.neu || m.at))]);
        this.list("vorhaben", "listGoals", "Noch keine Vorhaben.", (v) => [this.el("p", "", v.text), ...(v.notiz ? [small(v.notiz)] : []), small(`${{ offen: "Offen", geschafft: "Geschafft", verworfen: "Verworfen" }[v.stand]} · ${date(v.neu || v.at)}`)]);
    }

    list(key, box, none, body, acts = () => []) {
        const b = this.$(box), all = this.d[key], items = all.slice(-this.shown[key]).reverse(), s = JSON.stringify([items, all.length, Boolean(this.mind.busy), new Date().getDate()]);
        // Nicht neu zeichnen, solange dort gerade jemand schreibt
        if (this.signs[key] === s || (b.contains(document.activeElement) && document.activeElement.tagName === "TEXTAREA")) return;
        this.signs[key] = s;
        b.replaceChildren(...items.map((e) => {
            const i = this.el("div", "item"), a = this.el("div", "acts");
            for (const [name, job] of [...acts(e), ["Löschen", async () => { remove(this.d, key, e.id); await this.save(); this.draw(); }]]) { const x = this.el("button", "", name); x.type = "button"; x.disabled = Boolean(this.mind.busy) && /euten$/.test(name); x.onclick = () => this.run(x, async () => job()); a.append(x); }
            i.append(...body(e), a); return i;
        }));
        if (!all.length) b.append(this.el("p", "hint", none));
        if (all.length > items.length) { const m = this.el("button", "", "Ältere zeigen"); m.type = "button"; m.onclick = () => { this.shown[key] += 20; this.draw(); }; b.append(m); }
    }

    dream(t) {
        const out = [this.el("h4", "", t.titel), this.el("p", "", t.text), this.el("small", "", date(t.at))];
        if (t.deutung) out.push(this.el("p", "hint", "Seine Deutung: " + t.deutung));
        const x = this.el("textarea"); x.rows = 2; x.maxLength = 600; x.placeholder = "Was siehst du darin?"; x.setAttribute("aria-label", `Deine Sicht auf den Traum „${t.titel}“`); x.value = t.sicht || "";
        x.onchange = () => { const e = this.d.traeume.find((y) => y.id === t.id); if (!e) return; const v = clean(x.value, 600); if (v) e.sicht = v; else delete e.sicht; e.neu = new Date().toISOString(); this.run(null, this.save); };
        out.push(x);
        return out;
    }

    // ---- Seelenbild im Vollbild. Der Bildschirm bleibt an, damit Artemis dabei weiterdenken kann.
    open() {
        const s = this.$("stage"); s.hidden = false; this.signs.stage = ""; this.spot = 0; this.turn = 0; this.picture(); this.back = document.activeElement;
        this.paintStage(); this.clock(); this.say(); s.focus(); this.awake();
        this.timer = setInterval(() => { this.turn++; if (this.turn % 3 === 2 && this.big() && this.pictures.lib) this.pictures.next(); this.picture(); this.say(); }, 20000);
    }
    close() { this.$("stage").hidden = true; clearInterval(this.timer); if (this.lock) this.lock.release().catch(() => {}); this.lock = null; if (this.back) this.back.focus({ preventScroll: true }); this.draw(); }
    async awake() {
        if (this.$("stage").hidden || !navigator.wakeLock || (this.lock && !this.lock.released)) return;
        try { const l = await navigator.wakeLock.request("screen"); if (this.$("stage").hidden) l.release(); else this.lock = l; } catch (e) { /* Im Stromsparmodus erlaubt das iPhone es nicht */ }
    }
    clock() { if (!this.$("stage").hidden) this.$("stageTime").textContent = clock(Date.now()); }
    paintStage() { const g = this.mind.growth(), s = JSON.stringify(g); if (this.signs.stage !== s) { this.signs.stage = s; this.$("stageGrow").innerHTML = growSvg(...g); } const n = this.d.gedanken.at(-1); if (n && this.newest && n.id !== this.newest) { this.spot = 0; this.say(); } }
    // Jedes dritte Bild ist ein großes Symbol, sonst das wachsende Bild
    picture() {
        const { $ } = this, s = $("stage"); if (s.hidden) return;
        s.classList.toggle("zeichen", this.big() && this.turn % 3 === 2 && this.pictures.paint($("stageSign")));
    }
    // Reihum: die letzten zwölf Gedanken, der letzte Traum und das zuletzt Gelernte
    say() {
        const d = this.d, t = d.traeume.at(-1), l = d.gelernt.at(-1), all = d.gedanken.slice(-12).reverse().map((g) => [g.text, date(g.at)]);
        if (t) all.splice(1, 0, [clean(t.text, 260) + (t.text.length > 260 ? " …" : ""), `Geträumt: ${t.titel}`]);
        if (l) all.splice(2, 0, [l.text, `Gelernt: ${l.thema}`]);
        const [text, under] = all.length ? all[this.spot++ % all.length] : ["Ich bin noch ganz neu. Lass mir ein wenig Zeit zum Nachdenken.", ""], box = this.$("stageText");
        this.newest = d.gedanken.length ? d.gedanken.at(-1).id : "-";
        box.classList.add("weg"); clearTimeout(this.fade);
        this.fade = setTimeout(() => { box.children[0].textContent = text; box.children[1].textContent = under; box.classList.remove("weg"); }, 800);
    }
}
