// Die Musikseite: suchen, Lieblingslieder, Playlists und zuletzt Gehörtes. Alles bleibt auf diesem Gerät.
import { rowOf, same } from "./player.js";
import { songs, radio, frei, hits, link } from "./tools.js";
import { artist, fill, lastWish, others } from "./lied.js";
const TABS = { herz: ["Lieblinge", "Tippe bei einem Lied auf das Herz, dann steht es hier."], listen: ["Playlists", "Füge oben einen Playlist-Link von YouTube ein oder such eine Playlist und merk sie dir."], zuletzt: ["Zuletzt", "Noch nichts gehört."] };
const items = (l) => (Array.isArray(l) ? l.filter((x) => x && typeof x.titel === "string") : []);
export const stored = (m) => ({ herz: items(m && m.herz), listen: items(m && m.listen), zuletzt: items(m && m.zuletzt), letzte: (Array.isArray(m && m.letzte) ? m.letzte : []).filter((x) => x && Array.isArray(x.items) && x.items.length).slice(0, 2) });
export class Music {
    // tools: { $, el, run, toast, player, cfg(), keep(teil), search(frage) }
    constructor(tools) {
        Object.assign(this, tools, { kind: "lied", tab: "herz", found: null });
        const { $, el } = this;
        for (const b of $("musicKind").children) b.onclick = () => { this.kind = b.value; this.draw(); };
        for (const k in TABS) { const b = el("button", "", TABS[k][0]); b.type = "button"; b.value = k; b.onclick = () => { this.tab = k; this.draw(); }; $("musicTabs").append(b); }
        $("musicForm").onsubmit = (e) => { e.preventDefault(); const t = $("musicText").value.trim(); if (t || this.kind === "frei") this.run(e.submitter, () => this.find(t)); };
    }
    async look(kind, text) { const own = link(text || ""); return own ? [own] : kind === "frei" ? frei(text) : kind === "radio" || !(text || "").trim() ? radio(text) : songs(this.search, text, kind); }
    async find(text) {
        this.player.unlock(); this.$("musicFound").replaceChildren(this.el("li", "hint", "Artemis sucht …")); this.$("musicFoundBox").hidden = false;
        try { this.found = await this.look(this.kind, text); } catch (e) { this.found = null; this.draw(); throw e; }
        this.draw(); this.player.warm(this.found[0]);
        // Ein eingefügter Link spielt sofort
        if (this.found.length === 1 && link(text)) this.player.start(this.found);
    }
    // Für das Gespräch: suchen und gleich spielen
    async play(kind, text) {
        const again = kind !== "radio" && lastWish(text); if (again) return this.again(again.vorn);
        const l = await this.look(kind === "radio" ? "radio" : "lied", text), run = this.player.start(l); if (l[0].art === "lied" && l.length > 1) this.after(run, l[0], text, l); return `Musik: ${l[0].titel}`;
    }
    // Nach dem gewünschten Lied kommen andere Lieder desselben Interpreten. Es spielt schon, während das gesucht wird.
    async after(run, first, wish, found) {
        try { const { wer, kern } = artist(first, `${wish} ${first.wer}`), more = wer ? others(await hits(wer).catch(() => []), wer, [kern]) : [], rest = (more.length < 3 ? fill(more, found, wer, kern) : more).filter((x) => x.id !== first.id).map(({ dauer, ...x }) => x); this.player.follow(run, rest, wer && more.length > 2 ? `Lieder von ${wer}` : `Lieder zu ${wish || first.titel}`.slice(0, 80)); } catch (e) { console.error(e); }
    }
    // Läuft die letzte Playlist gerade selbst, ist die davor gemeint, außer sie soll von vorne beginnen
    last(vorn) { const l = this.cfg().letzte; return this.player.now && l[0] && l[0].run === this.player.run && !vorn ? l[1] : l[0]; }
    again(vorn) {
        const x = this.last(vorn); if (!x) throw Object.assign(new Error(this.cfg().letzte.length ? "Die letzte Playlist läuft gerade schon." : "Ich habe mir noch keine Playlist gemerkt. Das passiert von selbst, sobald eine läuft."), { friendly: true });
        const l = vorn && x.items[0].art === "liste" ? [{ ...x.items[0], ab: 0, id: "" }] : x.items; this.player.mix = Boolean(x.mix); this.player.start(l, vorn ? 0 : Math.min(x.pos || 0, l.length - 1), x.titel, x.run); return `Playlist: ${x.titel}${vorn ? ", von vorne" : ""}`;
    }
    draw() {
        const { $, el, player, found } = this, m = this.cfg(), l = m[this.tab];
        for (const b of $("musicKind").children) b.setAttribute("aria-pressed", b.value === this.kind);
        for (const b of $("musicTabs").children) b.setAttribute("aria-pressed", b.value === this.tab);
        $("musicText").placeholder = { lied: "Lied, Künstler oder YouTube-Link", liste: "Playlist oder YouTube-Link", radio: "Sender oder Musikrichtung", frei: "Richtung wie Rock, oder leer lassen" }[this.kind];
        $("musicHint").textContent = this.kind === "radio" || this.kind === "frei" ? "Läuft weiter, wenn du Artemis minimierst." : "YouTube hält an, wenn du Artemis minimierst.";
        const row = (x, i, list, drop) => {
            const r = rowOf(el, x, () => { if (x.art === "liste") player.start([x]); else { const songsOnly = list.filter((y) => y.art === x.art); const run = player.start(songsOnly, songsOnly.indexOf(x), list === found ? "" : TABS[this.tab][0]); if (list === found && x.art === "lied") this.after(run, x, $("musicText").value.trim(), songsOnly); } }, same(x, player.now), drop);
            if (x.art === "liste" && !drop) { const b = el("button", "drop", "Merken"); b.type = "button"; b.disabled = m.listen.some((y) => same(y, x)); b.onclick = () => { this.keep({ listen: [x, ...this.cfg().listen].slice(0, 60) }); this.tab = "listen"; this.draw(); this.toast("Playlist gemerkt"); }; r.append(b); }
            return r;
        };
        const la = this.last(false), lb = $("musicLast"); lb.hidden = !la; if (la) { lb.replaceChildren("Letzte Playlist weiterhören", el("small", "", [la.titel, la.bei].filter(Boolean).join(", weiter bei "))); lb.onclick = () => this.run(null, async () => this.again(false)); }
        $("musicFoundBox").hidden = !found; if (found) $("musicFound").replaceChildren(...found.map((x, i) => row(x, i, found)));
        $("musicList").replaceChildren(...(l.length ? l.map((x, i) => row(x, i, l, () => { this.keep({ [this.tab]: this.cfg()[this.tab].filter((y) => !same(y, x)) }); this.draw(); player.draw(); })) : [el("li", "hint", TABS[this.tab][1])]));
    }
}
