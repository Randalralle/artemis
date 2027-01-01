// Die Gemälde auf der Seite „Innenleben“: ansehen, malen lassen, beim Entstehen zusehen, einstellen
import { PAINT } from "./data.js";
import { HERKUNFT } from "./malen.js";
import { entsteht, gemalt } from "./pinsel.js";
import { besprochen, bezogen } from "./schau.js";
const day = (t) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
const NAMES = { std: { 0: "Nur wenn ich es bitte", 6: "Etwa alle 6 Stunden", 12: "Etwa zweimal am Tag", 24: "Etwa einmal am Tag", 48: "Etwa alle 2 Tage", 72: "Etwa alle 3 Tage", 168: "Etwa einmal in der Woche" }, frei: { nah: "Nah am Anlass", frei: "Frei", wild: "Ganz frei" } }, ORDER = { std: [0, 6, 12, 24, 48, 72, 168], frei: ["nah", "frei", "wild"] };

export class Galerie {
    // tools: { $, el, run, toast, save, state, paint, still(), show(id) im Vollbild, talk(w) }
    constructor(tools) {
        Object.assign(this, tools, { sign: "", shown: 12 }); const { $, run } = this, f = $("artForm").elements; for (const k in NAMES) for (const v of ORDER[k]) if (PAINT[k].includes(v)) f[k].append(new Option(NAMES[k][v], v));
        $("artForm").onsubmit = (e) => e.preventDefault(); $("artForm").onchange = () => { const d = this.d.denken; d.malen = { an: f.an.checked, std: Number(f.std.value), frei: f.frei.value, zeigen: f.zeigen.checked }; d.at = new Date().toISOString(); run(null, async () => { await this.save(); this.draw(true); }); };
        $("artWish").onsubmit = (e) => { e.preventDefault(); run(e.submitter, async () => { this.toast("Es malt. Das dauert etwa eine Minute."); const w = await this.paint.malen($("artWant").value); $("artWant").value = ""; this.draw(true); this.detail(w.id, true); }); };
        $("artMore").onclick = () => { this.shown += 24; this.draw(true); }; $("artSheet").onclose = () => $("artBody").replaceChildren(); $("artClose").onclick = () => $("artSheet").close();
    }
    get d() { return this.state.data; }
    pic(w, cls = "bildnis") { const i = this.el("div", cls); i.dataset.format = w.format; i.setAttribute("role", "img"); i.setAttribute("aria-label", `Bild „${w.text}“`); i.innerHTML = gemalt(w); return i; }
    draw(force) {
        const { $, el, d } = this; if (!$("art").open || $("inner").hidden) return; const c = d.denken.malen, busy = Boolean(this.paint.mind.busy), f = $("artForm").elements; $("artWish").querySelector("button").disabled = busy || !c.an;
        const s = JSON.stringify([d.werke.map((w) => [w.id, w.neu]), c, this.shown]); if (s === this.sign && !force) return; this.sign = s;
        const all = d.werke.toReversed(), list = all.slice(0, this.shown); $("artGrid").replaceChildren(...list.map((w) => { const b = el("button"); b.type = "button"; b.append(this.pic(w), el("span", "", w.text + (w.herz ? " ♥" : ""))); b.onclick = () => this.detail(w.id); return b; }));
        $("artEmpty").hidden = all.length > 0; $("artMore").hidden = all.length <= list.length; for (const k in NAMES) { f[k].value = String(c[k]); f[k].disabled = !c.an; } f.an.checked = c.an; f.zeigen.checked = c.zeigen; f.zeigen.disabled = !c.an;
        $("artCost").textContent = !c.an ? "Ausgeschaltet. Vorhandene Bilder bleiben." : `Je Bild sind es zwei Anfragen an die KI${c.std ? `, also ${c.std >= 24 ? "höchstens etwa zwei" : `etwa ${Math.round(48 / c.std)}`} ${c.std > 24 ? `alle ${c.std / 24} Tage` : "am Tag"}` : ""}. Von selbst malt es nur, solange die App offen ist und nichts anderes zu tun ist.`;
    }
    detail(i, neu) {
        const { $, el, d } = this, w = this.paint.find(i), sheet = $("artSheet"); if (!w) return sheet.open && sheet.close(); const big = this.pic(w, "bildnis gross"), acts = el("div", "acts"), btn = (t, job, on) => { const b = el("button", "", t); b.type = "button"; if (on !== undefined) b.setAttribute("aria-pressed", on); b.onclick = () => this.run(b, job); acts.append(b); }, again = async () => { this.draw(true); this.detail(i); };
        btn(w.herz ? "♥ Gefällt mir" : "♡ Gefällt mir", async () => { await this.paint.herz(i); await again(); }, w.herz); btn("Entstehen sehen", async () => { sheet.scrollTo({ top: 0 }); entsteht(big, w); }); btn("Im Vollbild", async () => { sheet.close(); this.show(i); }); btn("Darüber reden", async () => { sheet.close(); this.talk(w); }); btn("Löschen", async () => { if (!confirm(`„${w.text}“ löschen?`)) return; await this.paint.weg(i); sheet.close(); this.draw(true); });
        const zu = d.gedanken.some((g) => g.text.includes(`„${w.text}“`)), row = (t, x) => (x ? [el("p", "hint", `${t}: ${x}`)] : []); $("artTitle").textContent = w.text;
        $("artBody").replaceChildren(big, ...(w.satz ? [el("p", "", w.satz)] : []), acts, ...row("Darin entdeckt", w.entdeckt), ...row("Es blieb", w.frage), ...row("Der Weg der Gedanken", w.kette.join(" → ")), ...row("Angefangen hat es bei", w.aus.map((x) => `${HERKUNFT[x.art] || "etwas"} (${x.kurz})`).join(", ")), ...row("Davon geträumt", w.traum && `„${w.traum}“`), ...(zu ? [el("p", "hint", "Es hat später noch darüber nachgedacht.")] : []), ...this.more("Ihr habt darüber gesprochen", besprochen(d, i)), ...this.more("Was es damit verbindet", bezogen(d, i)), el("small", "", `Gemalt am ${day(w.at)}${w.von === "du" ? ", auf deinen Wunsch" : ""}`));
        if (!sheet.open) sheet.showModal(); if (neu && !this.still()) entsteht(big, w);
    }
}
