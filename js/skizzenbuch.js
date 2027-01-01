// Das Skizzenbuch auf der Seite „Innenleben“: ansehen, erfinden lassen, weiterentwickeln, einstellen
import { besprochen, bezogen } from "./schau.js";
import { experience, group, groups, level, MOTION, SOURCE } from "./skizzen.js";
import { remove, SKETCH } from "./data.js";
const day = (t) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" }), PACES = { ruhig: "Ruhig", mittel: "Mittel", lebhaft: "Lebhaft" };
const NAMES = {
    std: { "-1": "Nach Laune", 0: "Nur wenn ich es bitte", 1: "Etwa jede Stunde", 2: "Etwa alle 2 Stunden", 3: "Etwa alle 3 Stunden", 6: "Etwa alle 6 Stunden", 12: "Etwa zweimal am Tag", 24: "Etwa einmal am Tag", 72: "Etwa alle 3 Tage", 168: "Etwa einmal in der Woche" },
    mut: { schlicht: "Schlicht und klar", ausgewogen: "Ausgewogen", wild: "Mutig und wild", laune: "Nach Laune" }, frei: { 0: "Nie", 7: "Selten", 15: "Ab und zu", 35: "Oft", 100: "Immer" }, ruhe: { 0: "Sofort", 10: "10 Minuten", 30: "30 Minuten", 60: "1 Stunde", 120: "2 Stunden" },
    platz: { 30: "30 Symbole", 50: "50 Symbole", 100: "100 Symbole", 200: "200 Symbole", 300: "300 Symbole" }, antwort: { nie: "Nie", passend: "Wenn es passt", gern: "Gern und oft" }
};
const ORDER = { std: [0, -1, 1, 2, 3, 6, 12, 24, 72, 168], mut: ["schlicht", "ausgewogen", "wild", "laune"], antwort: ["nie", "passend", "gern"] }, SWITCHES = ["an", "praegt", "wachsen", "bewegung", "traum"];
const NUMBERS = new Set(["std", "frei", "ruhe", "platz"]);

export class Buch {
    // tools: { $, el, run, toast, save, state, sketch, pictures, show(id) im Vollbild }
    constructor(tools) {
        Object.assign(this, tools, { kat: "", shown: 24, open: "", sign: "" }); const { $, run } = this, f = $("bookForm").elements;
        for (const k in NAMES) for (const v of ORDER[k] || SKETCH[k]) f[k].append(new Option(NAMES[k][v], v));
        $("bookForm").onsubmit = (e) => e.preventDefault();
        $("bookForm").onchange = () => { const d = this.d.denken, c = { ...d.erfinden }; for (const k in NAMES) c[k] = NUMBERS.has(k) ? Number(f[k].value) : f[k].value; for (const k of SWITCHES) c[k] = f[k].checked; d.erfinden = c; d.at = new Date().toISOString(); run(null, async () => { await this.save(); this.draw(); }); };
        const make = (b, job, note) => run(b, async () => { this.toast(note || "Es zeichnet. Das dauert etwa eine halbe Minute."); const e = await job(); $("wish").value = ""; this.draw(); this.detail(e.id); });
        $("wishForm").onsubmit = (e) => { e.preventDefault(); make(e.submitter, () => this.sketch.invent($("wish").value)); };
        $("bookFree").onclick = (e) => make(e.currentTarget, () => this.sketch.invent("", true)); $("bookMood").onclick = (e) => make(e.currentTarget, () => this.sketch.create());
        $("bookKat").onchange = () => { this.kat = $("bookKat").value; this.shown = 24; this.draw(); };
        $("bookSheet").onclose = () => { this.open = ""; $("sheetBody").replaceChildren(); }; $("sheetClose").onclick = () => $("bookSheet").close();
    }
    get d() { return this.state.data; }
    button(text, job, on) { const b = this.el("button", "", text); b.type = "button"; if (on !== undefined) b.setAttribute("aria-pressed", on); b.onclick = () => this.run(b, async () => { await job(); this.draw(true); if (this.open) this.detail(this.open); }); return b; }
    pic(id) { const i = this.el("i", "pic"), lib = this.pictures.lib; i.setAttribute("aria-hidden", "true"); if (lib) i.innerHTML = lib.motif(id); return i; }

    draw(force) {
        const { $, el, d } = this; if (!$("book").open || $("inner").hidden) return; if (!this.pictures.lib) { this.pictures.load().then(() => this.draw(true)).catch((e) => console.error(e)); return; }
        const c = d.denken.erfinden, busy = Boolean(this.sketch.mind.busy); for (const b of [$("bookFree"), $("bookMood"), $("wishForm").querySelector("button")]) b.disabled = busy || !c.an;
        const s = JSON.stringify([d.eigene.map((e) => e.neu), d.bausteine.map((b) => b.neu), d.lehren.length, d.ideen.length, d.noten.length, c, this.kat, this.shown]); if (s === this.sign && !force) return; this.sign = s;
        const st = level(d), f = $("bookForm").elements; $("bookLevel").textContent = `Können: ${st.name}. Bilder aus bis zu ${st.max} Teilen. Noch ${Math.max(1, Math.ceil(st.bis))} gelungene ${Math.ceil(st.bis) > 1 ? "Entwürfe" : "Entwurf"} bis ${st.danach}.`; $("bookBar").value = Math.max(0, 100 - (100 * st.bis) / Math.max(st.bis, st.punkte + st.bis));
        const all = d.eigene.filter((e) => !this.kat || group(e) === this.kat).reverse(), list = all.slice(0, this.shown), have = groups(d).filter((k) => d.eigene.some((e) => group(e) === k)); if (this.kat && !have.includes(this.kat)) { this.kat = ""; return this.draw(true); }
        $("bookKat").replaceChildren(new Option(`Alle (${d.eigene.length})`, ""), ...have.map((k) => new Option(`${k} (${d.eigene.filter((e) => group(e) === k).length})`, k))); $("bookKat").value = this.kat; $("bookKat").closest("label").hidden = have.length < 2;
        $("bookGrid").replaceChildren(...list.map((e) => { const b = el("button"); b.type = "button"; b.append(this.pic(e.id), el("span", "", e.name + (e.herz ? " ♥" : ""))); b.onclick = () => this.detail(e.id); return b; }));
        $("bookEmpty").hidden = d.eigene.length > 0; $("bookMore").hidden = all.length <= list.length; $("bookMore").onclick = () => { this.shown += 48; this.draw(); };
        const x = experience(d), pair = (l) => l.map((p) => `${p.paar.join(" mit ")} (Note ${p.note.toFixed(1).replace(".", ",")})`).join(", "), del = (key, e, text) => { const i = el("div", "item"), a = el("div", "acts"), b = el("button", "", "Löschen"); b.type = "button"; b.onclick = () => this.run(b, async () => { remove(d, key, e.id); remove(this.d, key, e.id); await this.save(); this.draw(true); }); a.append(b); i.append(el("p", "", text), a); return i; };
        $("bookLearned").replaceChildren(...(x.gut.length ? [el("p", "hint", `Gelingt zusammen: ${pair(x.gut)}`)] : []), ...(x.schlecht.length ? [el("p", "hint", `Gelingt selten: ${pair(x.schlecht)}`)] : []), ...d.lehren.slice(-12).reverse().map((l) => del("lehren", l, l.text))); if (!$("bookLearned").children.length) $("bookLearned").append(el("p", "hint", "Noch nichts. Nach jedem Bild schaut es hin und merkt sich, was gelungen ist."));
        const kit = d.bausteine.filter((b) => !b.weg); $("bookKit").replaceChildren(...kit.map((b) => { const i = el("div", "item"), p = el("i", "bildchen"); p.innerHTML = this.pictures.lib.sheetOf(b.teile, d.bausteine); i.append(p, el("h4", "", b.text), el("small", "", `aus „${b.von}“, ${b.zahl ? `${b.zahl}-mal benutzt` : "noch nicht benutzt"}`)); return i; })); if (!kit.length) $("bookKit").append(el("p", "hint", "Noch keine. Gelingt ihm eine Zusammenstellung besonders gut, legt es sie hier ab und baut damit weiter."));
        $("bookIdeas").replaceChildren(...d.ideen.slice().reverse().map((i) => del("ideen", i, i.text))); if (!d.ideen.length) $("bookIdeas").append(el("p", "hint", "Gerade keine. Sie entstehen beim Nachdenken, Träumen und im Gespräch."));
        for (const k in NAMES) f[k].value = String(c[k]); for (const k of SWITCHES) f[k].checked = c[k]; for (const e of f) if (e.name && e.name !== "an") e.disabled = !c.an;
        const per = c.std > 0 ? 24 / c.std : 0; $("bookCost").textContent = !c.an ? "Ausgeschaltet. Vorhandene Symbole bleiben." : `Je Symbol sind es zwei Anfragen an die KI${per >= 1 ? `, also höchstens etwa ${Math.round(per * 2)} am Tag` : ""}. Von selbst zeichnet es nur, solange die App offen ist und nichts anderes zu tun ist.`;
    }

    detail(id) {
        const { $, el, d } = this, e = this.sketch.find(id), lib = this.pictures.lib; if (!e || !lib) return $("bookSheet").open && $("bookSheet").close(); this.open = id; this.pictures.mine(lib);
        const big = el("div", "bookBig"), at = (n) => `${n + 1}. Stufe, ${day(e.stufen[n].at)}${e.stufen[n].wunsch ? `: „${e.stufen[n].wunsch}“` : ""}`, box = d.bausteine, live = () => { big.innerHTML = lib.moving(id, "zeichnen"); }; live();
        const steps = el("div", "bookSteps"), says = el("small", "", ""); if (e.stufen.length > 1) e.stufen.forEach((s, n) => { const b = el("button"); b.type = "button"; b.setAttribute("aria-label", at(n)); b.innerHTML = lib.sheetOf(s.teile, box); b.onclick = () => { if (n === e.stufen.length - 1) live(); else big.innerHTML = lib.sheetOf(s.teile, box); says.textContent = at(n); }; steps.append(b); });
        const pick = (text, list, value, job) => { const l = el("label", "", text), s = el("select"); for (const [k, n] of list) s.append(new Option(n, k)); s.value = value; s.onchange = () => this.run(null, async () => { await job(s.value); this.draw(true); this.detail(id); }); l.append(s); return l; };
        const move = e.bewegung || { art: "stil", tempo: "mittel" }, form = el("form", "row"), wish = el("input"), go = el("button", "", "Weiterentwickeln"); wish.maxLength = 160; wish.placeholder = "Wohin? Leer: es entscheidet"; wish.setAttribute("aria-label", "Wohin soll es sich entwickeln?"); go.type = "submit"; go.disabled = e.schutz || Boolean(this.sketch.mind.busy); wish.disabled = e.schutz; form.append(wish, go);
        form.onsubmit = (x) => { x.preventDefault(); this.run(go, async () => { this.toast("Es zeichnet weiter. Das dauert etwa eine halbe Minute."); await this.sketch.grow(id, wish.value); this.draw(true); if ($("bookSheet").open) this.detail(id); }); };
        const acts = el("div", "acts"), t = e.traeume.at(-1), old = this.button("Löschen", async () => { if (!confirm(`„${e.name}“ löschen?`)) return; await this.sketch.drop(id); $("bookSheet").close(); });
        acts.append(this.button(e.herz ? "♥ Gefällt mir" : "♡ Gefällt mir", () => this.sketch.love(id), e.herz), this.button(e.schutz ? "Geschützt" : "Schützen", () => this.sketch.guard(id), e.schutz), this.button("Im Vollbild", () => { $("bookSheet").close(); this.show(id); }), this.button("Darüber reden", () => { $("bookSheet").close(); this.talk(e); }), old);
        $("sheetTitle").textContent = e.name; $("sheetBody").replaceChildren(big, ...(e.stufen.length > 1 ? [steps, says] : []), el("p", "", e.text), ...(e.wirkung ? [el("p", "hint", `Was es verändert hat: ${e.wirkung}`)] : []), ...(t ? [el("p", "hint", `Davon geträumt (${t.titel}): ${t.text}`)] : []),
            ...this.more("Ihr habt darüber gesprochen", besprochen(d, id)), ...this.more("Was es damit verbindet", bezogen(d, id)), el("small", "", `Entstanden ${SOURCE[e.art] || ""} am ${day(e.at)}${e.anlass ? `: ${e.anlass}` : ""}${e.eltern ? `. Kind von ${e.eltern.join(" und ")}` : ""}${e.note !== null ? `. Eigene Note: ${String(e.note).replace(".", ",")} von 10` : ""}`), acts, form,
            pick("Bewegung", [["stil", "Wie der Zeichenstil"], ...Object.entries(MOTION).map(([k, m]) => [k, m[0][0].toUpperCase() + m[0].slice(1)])], move.art, (v) => this.sketch.set(id, { bewegung: { ...move, art: v } })), ...(move.art === "stil" ? [] : [pick("Tempo der Bewegung", Object.entries(PACES), move.tempo, (v) => this.sketch.set(id, { bewegung: { ...move, tempo: v } }))]),
            pick("Gruppe", groups(d).map((k) => [k, k]), group(e), (v) => this.sketch.set(id, { kat: v })));
        if (!$("bookSheet").open) $("bookSheet").showModal();
    }
}
