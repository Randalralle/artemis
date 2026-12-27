// Suche in den Einstellungen. Verzeiht Umlaute, doppelte Buchstaben und „Stiel“ statt „Stil“.
export const plain = (t) => String(t || "").toLowerCase().replace(/\u00ad/g, "").replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "s").replace(/ie/g, "i").replace(/ph/g, "f").replace(/([a-z])\1+/g, "$1").replace(/[^a-z0-9%]+/g, " ").trim();
// list: [{ name, wo, a, b, bild }], a ist der Name, b alles dazu, beides schon durch plain(). Name vor einzelnen Bildern vor Erklärung.
export function match(list, text) {
    const w = plain(text).split(" ").filter(Boolean), seen = new Set(), out = []; if (!w.length) return out;
    for (const fits of [(x) => !x.bild && w.every((y) => ` ${x.a}`.includes(` ${y}`)), (x) => !x.bild && w.every((y) => x.a.includes(y)), (x) => w.every((y) => x.a.includes(y)), (x) => w.every((y) => x.b.includes(y))]) for (const x of list) { const k = `${x.name}|${x.wo}`; if (!seen.has(k) && fits(x)) { seen.add(k); out.push(x); } }
    return out.slice(0, 30);
}
const words = (e) => (e ? e.textContent : "").replace(/\u00ad/g, "").replace(/\s+/g, " ").trim();
const title = (e) => { const c = e.cloneNode(true); c.querySelectorAll("small, select, input, textarea, button, svg, .wert b").forEach((x) => x.remove()); return words(c); };

export class Finder {
    // tools: { el, input, hits, views: [[id, Name]], show(id) }
    constructor(tools) { Object.assign(this, tools); this.input.oninput = () => this.draw(); }
    // Alles Einstellbare, auch in zugeklappten Bereichen
    list() {
        const out = [];
        for (const [id, view] of this.views) {
            const root = document.getElementById(id);
            for (const e of root.querySelectorAll("summary, label, input[aria-label], textarea[aria-label], .tiles button, #colors button, details.sec button[id], details.sec button[data-zeige]")) {
                if (e.closest(".suche, .item, .spuren, #motifs, #setupList")) continue;
                if (e.matches("input, textarea") && (e.closest("label") || e.name.startsWith("f_"))) continue;
                // Im Seelenbild erscheinen Felder erst nach einer Auswahl. Anderes Verstecktes passt gerade nicht.
                const off = e.closest("[hidden]"); if (off && off !== root && !off.closest("#stageForm")) continue;
                const path = [view]; for (let d = e.closest("details"); d; d = d.parentElement.closest("details")) { const s = title(d.firstElementChild); if (d.firstElementChild !== e && s) path.splice(1, 0, s); }
                const tile = e.matches(".tiles button, #colors button"), group = e.closest("[role=group]"); if (tile && group) path.push(group.getAttribute("aria-label"));
                const name = e.matches("input, textarea") ? e.getAttribute("aria-label") : e.matches("button") ? (tile && e.lastElementChild ? words(e.lastElementChild) : words(e) || e.getAttribute("aria-label") || "") : title(e), input = e.querySelector("input[aria-label]"); if (!name) continue;
                const wo = path.filter((x, i) => x && path.indexOf(x) === i).join(" → ") + (off && off !== root ? ", erscheint nach passender Auswahl" : ""), more = [...e.querySelectorAll("small, option")].map(words).join(" ");
                out.push({ e, id, name, wo, bild: tile, a: plain(name + (input ? ` ${input.getAttribute("aria-label")}` : "")), b: plain(`${name} ${more} ${wo}`) });
            }
        }
        return out;
    }
    draw() {
        const { el, input, hits } = this, on = plain(input.value) !== "", l = on ? match(this.list(), input.value) : [];
        input.closest(".view").classList.toggle("sucht", on);
        hits.replaceChildren(...l.map((x) => { const b = el("button", "", x.name); b.type = "button"; b.append(el("small", "", x.wo)); b.onclick = () => this.go(x); return b; }), ...(on && !l.length ? [el("p", "hint", "Nichts gefunden. Versuch es mit einem kürzeren Wort.")] : []));
    }
    // Hinspringen: Bereiche öffnen, in die Mitte rollen, kurz hervorheben
    go(x) {
        this.input.blur(); this.input.value = ""; this.draw(); this.show(x.id);
        for (let d = x.e.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
        document.querySelectorAll(".gefunden").forEach((e) => e.classList.remove("gefunden"));
        let z = x.e; for (let h = z.closest("[hidden]"); h; h = z.closest("[hidden]")) z = h.previousElementSibling || h.parentElement;
        setTimeout(() => { z.scrollIntoView({ block: "center" }); z.classList.add("gefunden"); setTimeout(() => z.classList.remove("gefunden"), 2200); }, 120);
    }
}
