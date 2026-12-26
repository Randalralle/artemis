// Die Musikseite: suchen, Lieblingslieder, Playlists und zuletzt Gehörtes. Alles bleibt auf diesem Gerät.
import { rowOf, same } from "./player.js";
import { songs, radio, frei, link } from "./tools.js";
const TABS = { herz: ["Lieblinge", "Tippe bei einem Lied auf das Herz, dann steht es hier."], listen: ["Playlists", "Füge oben einen Playlist-Link von YouTube ein oder such eine Playlist und merk sie dir."], zuletzt: ["Zuletzt", "Noch nichts gehört."] };
const items = (l) => (Array.isArray(l) ? l.filter((x) => x && typeof x.titel === "string") : []);
export const stored = (m) => ({ herz: items(m && m.herz), listen: items(m && m.listen), zuletzt: items(m && m.zuletzt) });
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
    async play(kind, text) { const l = await this.look(kind === "radio" ? "radio" : "lied", text); this.player.start(l); return `Musik: ${l[0].titel}`; }
    draw() {
        const { $, el, player, found } = this, m = this.cfg(), l = m[this.tab];
        for (const b of $("musicKind").children) b.setAttribute("aria-pressed", b.value === this.kind);
        for (const b of $("musicTabs").children) b.setAttribute("aria-pressed", b.value === this.tab);
        $("musicText").placeholder = { lied: "Lied, Künstler oder YouTube-Link", liste: "Playlist oder YouTube-Link", radio: "Sender oder Musikrichtung", frei: "Richtung wie Rock, oder leer lassen" }[this.kind];
        $("musicHint").textContent = this.kind === "radio" || this.kind === "frei" ? "Läuft weiter, wenn du Artemis minimierst." : "YouTube hält an, wenn du Artemis minimierst.";
        const row = (x, i, list, drop) => {
            const r = rowOf(el, x, () => { if (x.art === "liste") player.start([x]); else { const songsOnly = list.filter((y) => y.art === x.art); player.start(songsOnly, songsOnly.indexOf(x)); } }, same(x, player.now), drop);
            if (x.art === "liste" && !drop) { const b = el("button", "drop", "Merken"); b.type = "button"; b.disabled = m.listen.some((y) => same(y, x)); b.onclick = () => { this.keep({ listen: [x, ...this.cfg().listen].slice(0, 60) }); this.tab = "listen"; this.draw(); this.toast("Playlist gemerkt"); }; r.append(b); }
            return r;
        };
        $("musicFoundBox").hidden = !found; if (found) $("musicFound").replaceChildren(...found.map((x, i) => row(x, i, found)));
        $("musicList").replaceChildren(...(l.length ? l.map((x, i) => row(x, i, l, () => { this.keep({ [this.tab]: this.cfg()[this.tab].filter((y) => !same(y, x)) }); this.draw(); player.draw(); })) : [el("li", "hint", TABS[this.tab][1])]));
    }
}
