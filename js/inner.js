// Die Seite „Innenleben“ und das Seelenbild im Vollbild
import { ABSTAND } from "./echo.js";
import { satz as gespielt, SPIELE, titel as spieltitel } from "./erlebt.js";
import { Galerie } from "./galerie.js";
import { erzaehlen } from "./malen.js";
import { clean, DREAMS, LIFE, remove, STYLES, SHAPES } from "./data.js";
import { FORMS, FULL, growSvg, growWorld } from "./grow.js";
import { addSaying, ago, dayOf, form, hits, material, monthName, monthOf, own, sayingBy, TASTE } from "./life.js";
import { habits } from "./lied.js";
import { moodView } from "./home.js";
import { Buch } from "./skizzenbuch.js";
import { Stage } from "./stage.js";
import { besprochen, bezogen, bezugAuf, finde, WIE } from "./schau.js";
const STYLE_NAMES = { normal: "Normal", laune: "Nach Laune", zufall: "Zufällig", verrueckt: "Verrückt", witzig: "Witzig", philosophisch: "Philosophisch", poetisch: "Poetisch", staunend: "Staunend", mystisch: "Mystisch", frech: "Frech", wissenschaftlich: "Wissenschaftlich", traeumerisch: "Verträumt", seele: "Artemis entscheidet" }, DREAM_NAMES = { neutral: "Neutral", verrueckt: "Verrückt", ernst: "Ernst", realistisch: "Realistisch", assoziativ: "Assoziativ", seele: "Artemis entscheidet" };
const LIFE_NAMES = { verbinden: ["Dinge verbinden", "Denkt bei manchem Gedanken über zwei eigene Dinge zugleich nach, ohne zusätzliche Anfrage"], wege: ["Eigene Denkwerkzeuge", "Lernt, wie es am besten nachdenkt. Alle paar Tage eine zusätzliche Anfrage"], mensch: ["Menschlicher denken", "Lässt Gedanken auch offen, grübelt tagelang an etwas, nimmt Meinungen zurück und spricht einfacher"], zeichen: ["Eigene Zeichensprache", "Zu jedem Gedanken ein gezeichnetes Bild"], neugier: ["Eigene Fragen nachschlagen", "In der Wikipedia, ohne KI-Anfrage"], momente: ["Buch der Momente", "Hält fest, was euch verbindet"], frage: ["Eine große Frage"], vermutung: ["Vermutungen anstellen"], tagesform: ["Tagesform", "An stillen Tagen denkt es weniger"], geschmack: ["Eigener Geschmack"], monat: ["Monatsrückblick", "Eine Anfrage am Monatsanfang"], spruch: ["Sprüche sammeln"], klang: ["Musik färbt es", "Ruhige Musik macht Gedanken, Ton und Bilder sanfter, treibende macht sie wacher"], hoeren: ["Musiktagebuch", "Merkt sich, was wann läuft, und erkennt eure Gewohnheiten"], lied: ["Lieder werden Momente", "Erzählst du, was ein Lied dir bedeutet, kommt es ins Buch der Momente"], spielen: ["Erinnert sich ans Spielen", "Was ihm dabei auffiel, fließt in Gedanken, Träume und Bilder ein"], liedzeigen: ["„Unser Lied“ einblenden", "Läuft es wieder, erscheint über dem Musikkreis euer Symbol. Sonst erinnert es sich nur still"] }, DAYS = { wach: "Wach und neugierig", verspielt: "Verspielt", nachdenklich: "Nachdenklich", still: "Ein stiller Tag" };
const SHAPE_NAMES = { selbst: "Artemis entscheidet", zufall: "Zufall", wechsel: "Jeden Tag anders", ...FORMS }, PER_DAY = [1, 2, 3, 4, 6, 8, 12, 16, 24, 36, 48];
const SAMPLE = Array.from({ length: 24 }, (_, i) => ({ id: "beispiel" + i, depth: 1 + ((i * 7) % 6) }));
const SWITCHES = ["an", "traeume", "lernen", "meinungen", "vorhaben", "zeigen", ...LIFE];
const clock = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const date = (t) => { const d = new Date(t), days = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(d).setHours(12, 0, 0, 0)) / 86400000); return `${days === 0 ? "Heute" : days === 1 ? "Gestern" : d.toLocaleDateString("de-DE", { day: "numeric", month: "long" })}, ${clock(t)}`; };

export class Inner {
    constructor(state, mind, tools) {
        const stage = new Stage({ mind, data: () => state.data, date, ...tools });
        Object.assign(this, { state, mind, stage, ...tools, shown: { gedanken: 8, traeume: 5, gelernt: 10, meinungen: 10, vorhaben: 10, fragen: 4, nagt: 3, momente: 10, sprueche: 10, vermutungen: 8, zeichen: 12, geschmack: 20, neugier: 8, monate: 3, lieder: 8, gehoert: 6, erlebt: 6, verbindungen: 6, witze: 6, wege: 8, faeden: 6, frueher: 6 }, signs: {}, spot: 0 });
        const { $ } = this, f = $("mindForm").elements;
        this.book = new Buch({ $, el: this.el, run: this.run, toast: this.toast, save: () => this.save(), state, sketch: this.sketch, pictures: this.pictures, show: (id) => { this.pictures.pin(id); this.open("zeichen", id); }, more: (t, l) => this.more(t, l), talk: (e) => this.talkAbout(`Zu deinem Symbol „${e.name}“: `, bezugAuf(this.d, finde(this.d, "symbol", e.id))) }); $("book").ontoggle = () => this.book.draw(true);
        this.art = new Galerie({ $, el: this.el, run: this.run, toast: this.toast, save: () => this.save(), state, paint: this.paint, still: this.still, more: (t, l) => this.more(t, l), show: (i) => this.open("werk", "", { werk: i }), talk: (w) => this.talkAbout(`Zu deinem Bild „${w.text}“: `, { art: "werk", id: w.id, text: erzaehlen(w) }) }); $("art").ontoggle = () => this.art.draw(true); for (const [k, n] of [["aus", "Gar nicht"], ["wenig", "Selten"], ["mittel", "Ab und zu"], ["stark", "Oft"]]) if (k in ABSTAND) f.faden.append(new Option(n, k)); for (const [k, n] of [["aus", "Aus"], ["leise", "Ab und zu"], ["gern", "Gern"]]) f.humor.append(new Option(n, k));
        for (const n of PER_DAY) f.proTag.append(new Option(n, n));
        for (const s of STYLES) f.denkart.append(new Option(STYLE_NAMES[s], s));
        for (const s of DREAMS) f.traumart.append(new Option(DREAM_NAMES[s], s));
        for (const k of LIFE) { const l = this.el("label", "switch"), n = this.el("span", "", LIFE_NAMES[k][0]), i = this.el("input"); i.type = "checkbox"; i.name = k; if (LIFE_NAMES[k][1]) n.append(this.el("small", "", LIFE_NAMES[k][1])); l.append(n, i); $("lifeList").append(l); }
        for (const s of SHAPES) f.gestalt.append(new Option(SHAPE_NAMES[s], s));
        for (const s in FORMS) { const b = this.el("button", ""); b.type = "button"; b.dataset.form = s; b.innerHTML = growSvg(s, SAMPLE, 3); b.append(FORMS[s]); b.onclick = () => { f.gestalt.value = s; this.saveForm(); }; $("shapes").append(b); }
        $("mindForm").onsubmit = (e) => e.preventDefault();
        $("mindForm").onchange = () => this.saveForm();
        $("seedForm").onsubmit = (e) => { e.preventDefault(); const seed = clean($("seed").value, 300); this.run(e.submitter, async () => { const g = await this.mind.think({ seed }); $("seed").value = ""; if (!g) throw Object.assign(new Error("Diesmal kam nur ein alter Gedanke. Versuch es noch einmal."), { friendly: true }); }); };
        const w = $("sayForm").elements, stop = () => { this.editing = ""; $("sayForm").reset(); $("sayStop").hidden = true; $("sayForm").querySelector("[type=submit]").textContent = "Aufschreiben"; }; $("sayStop").onclick = stop;
        $("sayForm").onsubmit = (e) => { e.preventDefault(); this.run(e.submitter, async () => { addSaying(this.d, w.text.value, clean(w.von.value, 60) || "du", { edit: this.editing }); stop(); await this.save(); this.draw(); }); };
        this.edit = (x) => { this.editing = x.id; w.text.value = x.text; w.von.value = x.von === "du" ? "" : x.von === "es" ? mind.soul.soul.name : x.von; $("sayStop").hidden = false; $("sayForm").querySelector("[type=submit]").textContent = "Ändern"; w.text.focus(); };
        $("songsClear").onclick = (e) => this.run(e.currentTarget, async () => { if (!confirm("Alle Einträge im Musiktagebuch löschen?")) return; for (const x of [...this.d.gehoert]) remove(this.d, "gehoert", x.id); await this.save(); this.draw(); });
        $("monthNow").onclick = (e) => this.run(e.currentTarget, () => mind.review(monthOf(), true));
        $("growBox").onclick = $("orb").onclick = () => this.open();
        // Tippen schließt, zur Seite wischen zeigt das nächste Bild
        let x = 0, swiped = false;
        $("stage").ontouchstart = (e) => { x = e.touches[0].clientX; swiped = false; };
        $("stage").ontouchend = (e) => { swiped = Math.abs(e.changedTouches[0].clientX - x) > 45; if (swiped) this.stage.show("", false, { flott: true }); };
        $("stage").onclick = () => { if (swiped) swiped = false; else this.close(); };
        $("stage").onkeydown = (e) => { if (e.key === "ArrowRight") return this.stage.show("", false, { flott: true });  if (["Escape", "Enter", " "].includes(e.key)) { e.preventDefault(); this.close(); } };
    }
    get d() { return this.state.data; }

    saveForm() {
        const f = this.$("mindForm").elements, v = { at: new Date().toISOString(), proTag: Number(f.proTag.value), von: f.von.value || this.d.denken.von, bis: f.bis.value || this.d.denken.bis, denkart: f.denkart.value, traumart: f.traumart.value, gestalt: f.gestalt.value };
        for (const k of SWITCHES) v[k] = f[k].checked; v.erfinden = this.d.denken.erfinden; v.malen = this.d.denken.malen; v.faden = f.faden.value; v.humor = f.humor.value;
        // Beim Einschalten zählt es ab jetzt
        if (v.an && !this.d.denken.an) this.d.stand = v.at;
        this.d.denken = v; this.mind.random = "";
        this.draw();
        return this.run(null, this.save);
    }

    draw(all) {
        const { $, d, mind } = this;
        if (!$("stage").hidden) this.stage.fresh();
        if ($("inner").hidden) return;
        if (all) this.signs = {}; this.book.draw(all); this.art.draw(all);
        const once = (k, v, job) => { const s = JSON.stringify(v); if (this.signs[k] !== s) { this.signs[k] = s; job(); } }, g = mind.growth();
        const look = this.cfg().wuchsStile, stil = look.length ? look[new Date().getDate() % look.length] : "klassisch", old = g[1].length - 1; if (!this.pictures.lib) this.pictures.load().then(() => this.draw(true)).catch((e) => console.error(e));
        once("bild", [g, stil], () => { $("growBox").innerHTML = growWorld(...g, stil); });
        const day = form(d), z = own(d); $("dayState").hidden = !day; if (day) $("dayState").textContent = `Heute: ${DAYS[day.form]} (${day.warum})`;
        once("ich", [z, Boolean(this.pictures.lib)], () => { $("selfBox").hidden = !z; if (z) $("selfBox").replaceChildren(this.pic(z.bild), Object.assign(this.el("p"), { textContent: z.text }), this.el("small", "", "Sein eigenes Zeichen")); });
        const n = d.gelernt.length;
        $("growText").textContent = !d.denken.lernen && !n ? "Lernen ist ausgeschaltet." : n ? `${FORMS[g[0]]} aus ${n === 1 ? "einem gelernten Thema" : n + " gelernten Themen"}. Tippe für das Vollbild.${old ? ` ${old === 1 ? "Ein volles Bild steht" : `${old} volle Bilder stehen`} im Hintergrund, nach je ${FULL} Themen beginnt ein neues.` : ""}${d.denken.gestalt === "selbst" && d.gestalt.warum ? ` Artemis hat die Gestalt gewählt: ${d.gestalt.warum}` : ""}` : "Noch ein Keim. Mit jedem gelernten Thema wächst er.";
        const next = mind.next();
        $("mindState").textContent = mind.busy ? `Es ${mind.busy} …` : mind.error ? mind.error : next ? `Nächster Gedanke gegen ${clock(next)}, wenn die App offen ist` : "Es denkt nur, wenn du es bittest";
        $("seedForm").querySelector("button").disabled = Boolean(mind.busy);
        once("form", d.denken, () => {
            const f = $("mindForm").elements, c = d.denken;
            if (![...f.proTag.options].some((o) => Number(o.value) === c.proTag)) f.proTag.append(new Option(c.proTag, c.proTag));
            for (const k of ["proTag", "von", "bis", "denkart", "gestalt", "traumart", "faden", "humor"]) if (f[k].value !== String(c[k])) f[k].value = c[k];
            for (const k of SWITCHES) f[k].checked = c[k];
            $("cost").textContent = `Höchstens ${c.proTag + (c.traeume ? 1 : 0)} Anfragen an die KI am Tag, wenn alles beim ersten Mal klappt.${c.monat ? " Dazu eine am Monatsanfang." : ""} Bilder und Symbole zählen extra${c.humor === "aus" ? "" : ", ein Witz sind zwei Anfragen, höchstens einmal am Tag von selbst"}.`;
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
        this.list("gedanken", "listThoughts", "Noch keine Gedanken.", (g) => [...(g.bild ? [this.pic(g.bild)] : []), this.el("p", "", g.text), ...(g.sinn ? [small(`${this.names("symbole", g.bild)}: ${g.sinn}${g.ausbild ? " (angeregt vom Seelenbild)" : ""}`)] : []), ...[g.unfertig && "Noch nicht zu Ende gedacht", g.nagt && `${g.nagtende === "geklaert" ? "Hat sich geklärt" : g.nagtende ? "Lässt es jetzt ruhen" : "Lässt es nicht los"}: ${g.nagt}`, g.faden && `Roter Faden: ${g.faden}`, g.nagtneu && `Lässt es ab jetzt nicht los: ${g.nagtneu}`, g.geprueft && `${g.umgestimmt ? "Dachte vorher" : "Geprüft und geblieben bei"}: ${g.geprueft}`, g.umgestimmt && `Denkt jetzt: ${g.umgestimmt}`, g.verbindung && `Verbunden: ${g.verbindung}`, g.weg && `Gedacht mit: ${g.weg}`].filter(Boolean).map((t) => this.el("p", "hint", t)), ...this.more("Ihr habt darüber gesprochen", besprochen(d, g.id)), small(date(g.at) + (g.zu ? ` · zu „${g.zu}“` : g.moment ? ` · erinnert an „${g.moment}“` : g.frage ? ` · nachgesehen: ${g.frage}` : ""))], (g) => [["Darüber reden", () => this.talkAbout(`Du hast gedacht: „${g.text}“ `, { art: "gedanke", id: g.id, text: g.text, bild: g.bild || "", privat: g.privat })]]);
        this.list("traeume", "listDreams", "Noch keine Träume.", (t) => this.dream(t), (t) => [[t.deutung ? "Neu deuten" : "Deuten", () => this.mind.interpret(t.id)], ["Darüber reden", () => this.talkAbout(`Du hast geträumt: „${t.titel}“ `, { art: "traum", id: t.id, text: t.text })]]);
        this.list("gelernt", "listLearned", "Noch nichts gelernt.", (g) => [this.el("h4", "", g.thema), this.el("p", "", g.text), small(g.tiefe > 1 ? `${g.tiefe}-mal vertieft, zuletzt ${date(g.neu || g.at)}` : date(g.at))]);
        this.list("meinungen", "listOpinions", "Noch keine Meinungen.", (m) => [this.el("h4", "", m.thema), this.el("p", "", m.text), ...(m.vorher ? [this.el("p", "hint", `Dachte vorher: ${m.vorher}${m.warum ? ` Umgestimmt hat es: ${m.warum}` : ""}`)] : []), small(date(m.neu || m.at) + (m.geprueft ? ` · geprüft ${ago(m.geprueft)}` : ""))]);
        this.list("frueher", "listFormer", "Noch keine. Ändert es eine Meinung, steht die alte hier.", (m) => [this.el("h4", "", m.thema), this.el("p", "", m.text), small(date(m.at))]);
        this.list("faeden", "listThreads", "Noch keine. Kehrt ein Thema oft wieder, wird daraus vielleicht einer.", (n) => [this.el("h4", "", n.text), ...(n.schritte.length ? [this.el("p", "", n.schritte.at(-1).text)] : []), ...this.more("Der Weg bisher", n.schritte.slice().reverse().map((s) => `${date(s.at)}: ${s.text}`)), small(n.ende ? `${n.ende === "losgelassen" ? "Losgelassen" : "Von selbst verblasst"} · ${date(n.fertig)}` : `Seit ${date(n.at)}`)], (n) => [["Darüber reden", () => this.talkAbout(`Zu deinem roten Faden „${n.text}“: `, { art: "gedanke", id: n.id, text: `${n.text}: ${(n.schritte.at(-1) || { text: "" }).text}` })]]);
        this.list("verbindungen", "listLinks", "Noch keine. Beim Nachdenken fällt ihm manchmal auf, was zusammengehört.", (v) => [this.el("h4", "", `${v.a.name} und ${v.b.name}`), this.el("p", "", v.text), small(`${WIE[v.wie] || WIE.aehnlich}${v.oft > 1 ? ` · ${v.oft}-mal darauf gekommen` : ""} · ${date(v.neu || v.at)}`)], (v) => [["Darüber reden", () => this.talkAbout(`Du hast ${v.a.name} und ${v.b.name} verbunden: `, { art: "gedanke", id: v.id, text: `${v.a.name} und ${v.b.name}: ${v.text}` })]]);
        const lacht = (w, gut) => async () => { this.witze.note(w.id, gut); await this.save(); this.draw(); };
        this.list("witze", "listJokes", "Noch keiner. Sag im Gespräch: „Erzähl mir einen Witz.“", (w) => [this.el("p", "", w.text), small(`${date(w.erzaehlt)}${w.gut === true ? " · kam gut an" : w.gut === false ? " · kam nicht an" : ""}`)], (w) => [...(w.gut === true ? [] : [["Lustig", lacht(w, true)]]), ...(w.gut === false ? [] : [["Nicht lustig", lacht(w, false)]])], (w) => w.erzaehlt);
        $("wayNote").textContent = this.einsicht() || ""; $("wayNote").hidden = !this.einsicht();
        this.list("wege", "listWays", "Noch keine. Nach zehn neuen Gedanken sieht es sich an, wie es denkt, und entwickelt das erste.", (w) => [this.el("h4", "", w.name), this.el("p", "", w.text), ...this.more("Was es gebracht hat", w.notiz.slice().reverse()), small(`${w.ende ? `Abgelegt: ${w.warum}` : w.n ? `${w.n}-mal benutzt, Ertrag ${Math.round((w.punkte / w.n) * 100)} %` : "Noch nicht benutzt"}${w.eltern.length ? ` · aus ${w.eltern.map((t) => `„${t}“`).join(" und ")}` : ""} · ${date(w.at)}`)]);
        this.list("erlebt", "listPlayed", "Noch nichts. Spielt etwas zusammen, dann bleibt manchmal etwas hängen.", (x) => [this.el("h4", "", spieltitel(x)), this.el("p", "", gespielt(x, true)), ...(x.traum ? [this.el("p", "hint", `Davon geträumt: „${x.traum}“`)] : []), ...(SPIELE[x.spiel] ? [small(SPIELE[x.spiel])] : [])], (x) => [["Darüber reden", () => this.talkAbout("Weißt du noch, beim Spielen? ", { art: "leben", id: x.id, text: gespielt(x) })]]);
        this.list("vorhaben", "listGoals", "Noch keine Vorhaben.", (v) => [this.el("p", "", v.text), ...(v.notiz ? [small(v.notiz)] : []), small(`${{ offen: "Offen", geschafft: "Geschafft", verworfen: "Verworfen" }[v.stand]} · ${date(v.neu || v.at)}`)]);
        // Eigenes Leben
        const day2 = (t) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }), pics = (x) => (x.bild ? [this.pic(x.bild)] : []), name = mind.soul.soul.name;
        this.list("nagt", "listNags", "Gerade nichts. Es ergibt sich aus seinen Gedanken.", (n) => [this.el("p", "", n.text), ...(n.ende ? [this.el("p", "hint", n.ende === "geklaert" ? `Hat sich geklärt: ${n.schluss}` : `Ist verblasst.${n.schluss ? ` ${n.schluss}` : ""}`)] : n.stand.length ? [this.el("p", "hint", n.stand.at(-1).text)] : []), ...this.more("Wie es darüber dachte", n.stand.slice().reverse().map((s) => `${day2(s.at)}: ${s.text}`)), small(n.ende ? `${day2(n.at)} bis ${day2(n.fertig)}` : `Seit ${day2(n.at)}`)], (n) => [["Darüber reden", () => this.talkAbout(`Zu dem, was dich nicht loslässt, „${n.text}“: `, { art: "gedanke", id: n.id, text: n.text })]]);
        this.list("fragen", "listQuestions", "Noch keine. Nach ein paar Gedanken wählt es eine.", (q) => [...pics(q), this.el("h4", "", q.text), ...(q.warum ? [this.el("p", "", q.warum)] : []), ...(q.antwort ? [this.el("p", "hint", `${q.stand === "geklaert" ? "Seine Antwort" : "Losgelassen"}: ${q.antwort}`)] : []), ...(q.meinung ? [this.el("p", "hint", `Deine Ansicht: ${q.meinung}`)] : []), ...this.more(`${q.spuren.length} ${q.spuren.length === 1 ? "Spur" : "Spuren"}`, q.spuren.slice().reverse().map((s) => `${day2(s.at)}: ${s.text}`)), small(`${q.stand === "offen" ? "Begleitet es seit" : "Gestellt am"} ${day2(q.at)}`)], (q) => [["Darüber reden", () => this.talkAbout(`Zu deiner großen Frage „${q.text}“: `, { art: "frage", id: q.id, text: q.text })]]);
        this.list("momente", "listMoments", "Noch keine gemeinsamen Momente.", (m) => [...pics(m), this.el("h4", "", m.titel), this.el("p", "", m.text), small(`${day2(m.war)}, ${ago(m.war)}${m.zurueck ? ` · ${m.zurueck}-mal daran zurückgedacht` : ""}`)], (m) => [["Darüber reden", () => this.talkAbout(`Weißt du noch, „${m.titel}“? `, { art: "moment", id: m.id, text: m.text, privat: true })]]);
        once("musik", [d.gehoert, dayOf(Date.now()), d.denken.hoeren], () => { const h = habits(d), week = h.stunden ? `In den letzten sieben Tagen: ${String(h.stunden).replace(".", ",")} Stunden Musik.` : ""; $("songSum").replaceChildren(...(!d.denken.hoeren && !h.anzahl ? ["Das Musiktagebuch ist aus."] : !h.anzahl ? ["Noch leer. Ein Lied zählt, sobald es eine Minute lief."] : [...(h.saetze.length ? h.saetze : ["Das Tagebuch hat begonnen. Gewohnheiten erkennt es nach etwa ein bis drei Wochen."]), week]).filter(Boolean).map((x) => this.el("p", "hint", x))); $("songsClear").hidden = !h.anzahl; });
        this.list("lieder", "listSongs", "Noch keins. Sag beim Hören zum Beispiel „Was meinst du zu diesem Lied?“", (x) => [this.el("h4", "", x.titel), ...(x.wer ? [small(x.wer)] : []), this.el("p", "", `${x.mag === true ? "Magst du" : x.mag === false ? "Magst du nicht" : "Du sagtest"}: ${x.text}`), small(date(x.neu || x.at))]);
        this.list("gehoert", "listHeard", "Noch leer.", (x) => [this.el("p", "", [x.text, x.wer].filter(Boolean).join(", ")), small(`${date(x.at)} · ${Math.max(1, Math.round(x.sek / 60))} Min.${x.radio ? " · Radio" : ""}${{ sanft: " · ruhig", treibend: " · treibend" }[x.klang] || ""}`)]);
        this.list("sprueche", "listSayings", "Noch keine Sprüche.", (s) => [this.el("p", "", `„${s.text}“`), small(sayingBy(s, name) + (s.selbst ? " · von sich aus notiert" : ""))], (s) => [["Ändern", () => this.edit(s)]]);
        const r = hits(d); $("guessSum").textContent = Object.keys(r).length ? `Bisher richtig: ${Object.entries(r).map(([k, x]) => `${k} ${x[0]} von ${x[1]}`).join(", ")}` : ""; $("guessSum").hidden = !Object.keys(r).length;
        this.list("vermutungen", "listGuesses", "Noch keine Vermutungen.", (v) => [...pics(v), this.el("p", "", v.text), ...(v.ergebnis ? [this.el("p", "hint", v.ergebnis)] : []), small(`${{ offen: `Offen bis ${day2(v.bis + "T12:00:00")}`, richtig: "Lag richtig", falsch: "Lag falsch", unklar: "Ließ sich nicht klären" }[v.stand]} · ${v.thema}, zu ${v.sicher} % sicher`)]);
        this.list("zeichen", "listSigns", "Noch keine Zeichen.", (s) => [this.pic(s.bild), this.el("h4", "", this.names("symbole", s.bild)), this.el("p", "", s.text), small(s.zahl === 1 ? "einmal gezeichnet" : `${s.zahl}-mal gezeichnet`)]);
        this.list("geschmack", "listTaste", "Noch hat es keine Vorlieben.", (g) => [...(g.art === "symbole" ? [this.pic(g.text)] : []), this.el("h4", "", this.names(g.art, g.text)), ...(g.warum ? [this.el("p", "", g.warum)] : []), small(g.seit ? `${TASTE[g.art]} · mag es seit ${day2(g.seit)}` : `${TASTE[g.art]} · hat sich daran sattgesehen`)], () => [], (g) => g.seit || g.satt);
        this.list("neugier", "listCurious", "Noch keine eigenen Fragen.", (q) => [this.el("h4", "", q.text), ...(q.antwort && q.von !== "du" ? [this.el("p", "", q.antwort)] : []), ...(q.meinung ? [this.el("p", "hint", `${q.von === "du" ? "Deine Antwort" : "Deine Ansicht"}: ${q.meinung}`)] : []), small(q.von === "du" ? "Mit dir geklärt" : q.antwort ? q.quelle || "" : q.versuche < 3 ? "Schlägt es bei einem der nächsten Gedanken nach" : q.meinung ? "Denkt noch darüber nach" : "Nichts dazu gefunden")], (q) => [[q.antwort ? "Darüber reden" : "Antworten", () => this.talkAbout(`Zu deiner Frage „${q.text}“: `, { art: "offen", id: q.id, text: q.text })]]);
        this.list("monate", "listMonths", "Noch kein Rückblick.", (m) => [...pics(m), this.el("h4", "", monthName(m.monat) + (m.teil ? ", bisher" : "")), this.el("p", "", m.text), small(date(m.neu || m.at))], (m) => [["Darüber reden", () => this.talkAbout(`Zu deinem Rückblick auf ${monthName(m.monat)}: `)]]);
        $("monthNow").disabled = Boolean(mind.busy) || material(d, monthOf()).n < 3; $("monthNow").hidden = !d.denken.monat;
    }

    pic(id) { const i = this.el("i", "bildchen"), lib = this.pictures.lib; i.setAttribute("aria-hidden", "true"); if (lib) i.innerHTML = lib.motif(id); return i; }
    more(title, lines) { if (!lines.length) return []; const d = this.el("details", "spuren"); d.append(this.el("summary", "", title), ...lines.map((x) => this.el("p", "hint", x))); return [d]; }

    list(key, box, none, body, acts = () => [], keep = () => true) {
        const b = this.$(box), all = this.d[key].filter(keep), items = all.slice(-this.shown[key]).reverse(), s = JSON.stringify([items, all.length, Boolean(this.mind.busy), new Date().getDate(), Boolean(this.pictures.lib), ["gedanken", "traeume"].includes(key) ? this.d.austausch.map((x) => x.neu || x.at) : 0]);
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
        const out = [this.el("h4", "", t.titel), this.el("p", "", t.text), this.el("small", "", date(t.at) + (t.art ? ` · ${DREAM_NAMES[t.art]}${t.artwarum ? `: ${t.artwarum}` : ""}` : ""))];
        if (t.deutung) out.push(this.el("p", "hint", "Seine Deutung: " + t.deutung));
        out.push(...this.more("Ihr habt darüber gesprochen", besprochen(this.d, t.id)), ...this.more("Was es damit verbindet", bezogen(this.d, t.id)));
        const x = this.el("textarea"); x.rows = 2; x.maxLength = 600; x.placeholder = "Was siehst du darin?"; x.setAttribute("aria-label", `Deine Sicht auf den Traum „${t.titel}“`); x.value = t.sicht || "";
        x.onchange = () => { const e = this.d.traeume.find((y) => y.id === t.id); if (!e) return; const v = clean(x.value, 600); if (v) e.sicht = v; else delete e.sicht; e.neu = new Date().toISOString(); this.run(null, this.save); };
        out.push(x);
        return out;
    }

    // ---- Seelenbild im Vollbild. Der Bildschirm bleibt an, damit Artemis dabei weiterdenken kann.
    open(want = "", sign = "", what = {}) { this.stage.fixed = sign; const s = this.$("stage"); if (!s.hidden) return; s.hidden = false; this.back = document.activeElement; this.stage.open(want, what); s.focus(); this.awake(); }
    close() { this.$("stage").hidden = true; this.stage.close(); if (this.lock) this.lock.release().catch(() => {}); this.lock = null; if (this.back) this.back.focus({ preventScroll: true }); this.draw(); }
    async awake() {
        if (this.$("stage").hidden || !navigator.wakeLock || (this.lock && !this.lock.released)) return;
        try { const l = await navigator.wakeLock.request("screen"); if (this.$("stage").hidden) l.release(); else this.lock = l; } catch (e) { /* Im Stromsparmodus erlaubt das iPhone es nicht */ }
    }
    clock() { if (!this.$("stage").hidden) this.stage.clock(); }
}
