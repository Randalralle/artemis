// Verbindet die Spiele mit der App: Stimmung, KI, Musik, Farben und der Stand auf diesem Gerät. Wird erst geladen, wenn du spielst.
import { neuesSpiel } from "./kern.js";
import { seite } from "./seite.js";
import { photo as bildVon } from "../skizzen.js";
import { an as erinnert, merken } from "../erlebt.js";
import { likes, point } from "../life.js";
const S = { type: "STRING" }, B = { type: "BOOLEAN" }, I = { type: "INTEGER" }, N = { type: "NUMBER" }, L = { type: "ARRAY", items: S };
const FELD = { plan: S, wort: S, falsch: L, note: N, satz: S, woerter: L, text: S, rat: B, antwort: S, erraten: B, nr: I, aussagen: L, luege: I, erklaerung: S, wahl: L, bild: S, passt: B,
    formen: { type: "ARRAY", items: { type: "OBJECT", properties: { d: S, farbe: S, art: S, dick: N }, required: ["d", "farbe", "art"] } } };
// Die Fragen im Kern beschreiben ihre Antwort als JSON-Muster. Daraus entsteht das genaue Schema, das jede KI verlangt
export function schema(text) {
    const teil = text.slice(Math.max(0, text.lastIndexOf("JSON:"))), keys = [...new Set([...teil.matchAll(/"([a-z]+)"\s*:/g)].map((m) => m[1]))], fremd = keys.filter((k) => !Object.hasOwn(FELD, k));
    if (!keys.length || fremd.length) throw new Error(`Kein Schema für ${fremd.join(", ") || "diese Frage"}`);
    return { type: "OBJECT", properties: Object.fromEntries(keys.map((k) => [k, FELD[k]])), required: keys };
}
const fail = (m) => Object.assign(new Error(m), { friendly: true });

// app: { ask, soul, save, get() Stand auf diesem Gerät, set(stand), daten(), pictures, player, sprich(text), schweig(), musik() läuft gerade Musik, palette, malfarben, augenFarben, titel, augenArt, ruhig, photo, schrift }
export async function starte(host, app) {
    const lib = await app.pictures.load(), merk = { ...(app.get() || {}) }, sichere = () => app.set({ ...merk });
    const kern = neuesSpiel({
        geladen: () => merk.stand, sichern: (s) => { merk.stand = s; return sichere(); }, heute: () => new Date().toLocaleDateString("sv-SE"),
        STAGE_MOTIFS: lib.MOTIFS, stageMotif: (k) => lib.motif(k), mirrorColors: app.malfarben, augenArt: app.augenArt,
        lebenListen: () => ({ eigene: app.daten().eigene, gehoert: app.daten().gehoert.map((x) => ({ t: x.text, a: x.wer, r: x.radio })) }),
        // Was hängen bleibt, gehört zum Innenleben und nicht zum Stand der Spiele
        erlebtAn: () => erinnert(app.daten()), erlebtMerken: (art, was, amTag) => { if (merken(app.daten(), art, was, amTag)) app.save().catch((e) => console.error(e)); },
        geschmackPunkt: (art, name, n, warum) => point(app.daten(), art, name, n, warum), geschmackLieb: (art) => likes(app.daten(), art).map((x) => x.text),
        thinkScore: () => app.soul.mood().score,
        // Gibt zurück, um wie viel sich die Zufriedenheit wirklich geändert hat
        thinkSetScore: (d, warum) => { const da = app.soul.shift(d, warum); if (da) app.save().catch((e) => console.error(e)); return da; },
        fragen: async (rolle, text, jpg, ms) => {
            if (!navigator.onLine) throw new Error("Dafür braucht Artemis Internet.");
            const parts = [{ text }]; if (jpg) parts.unshift({ inlineData: { mimeType: "image/jpeg", data: jpg } });
            try { return await app.ask(`Du bist ${app.soul.soul.name}. ${rolle} Antworte nur als JSON.`, [{ role: "user", parts }], schema(text), { einzeln: true, signal: AbortSignal.timeout(ms) }); }
            catch (e) { if (!e.friendly) console.warn("[Spiele]", e.message); throw new Error(e.friendly ? e.message : "Die KI antwortet gerade nicht."); }
        },
        foto: (svg) => { try { return { img: bildVon(svg) }; } catch (e) { return null; } },
        apple: async (suche) => {
            const r = await fetch(`https://itunes.apple.com/search?${new URLSearchParams({ media: "music", entity: "song", country: "DE", ...suche })}`, { signal: AbortSignal.timeout(12000), referrerPolicy: "no-referrer", credentials: "omit" });
            if (!r.ok) throw new Error(`Apple ${r.status}`); return r.json();
        },
        klang: async (url) => {
            const r = await fetch(url, { signal: AbortSignal.timeout(20000), referrerPolicy: "no-referrer", credentials: "omit" }); if (!r.ok) throw new Error(`Ausschnitt ${r.status}`);
            const b = await r.arrayBuffer(); if (b.byteLength < 1000 || b.byteLength > 9e6) throw new Error("Ausschnitt unbrauchbar"); return b;
        },
        musikStill: (an) => app.player.hush(an), sagen: app.sprich, schweig: app.schweig
    });
    const root = host.shadowRoot || host.attachShadow({ mode: "open" }), css = document.createElement("link"); css.rel = "stylesheet"; css.href = new URL("../../spiele.css", import.meta.url).href;
    // Erst zeigen, wenn das Aussehen da ist
    await new Promise((ok, no) => { css.onload = ok; css.onerror = () => no(fail("Die Spiele konnten nicht geladen werden. Bist du online?")); root.replaceChildren(css); });
    const ui = seite(root, kern, { palette: app.palette, malfarben: app.malfarben, augenFarben: app.augenFarben, titel: app.titel, art: app.augenArt(), ruhig: app.ruhig, musik: app.musik, schrift: app.schrift, photo: app.photo, merk: merk.klein || {}, merke: (t) => { merk.klein = { ...merk.klein, ...t }; sichere(); } });
    return { kern, ui, weg() { try { kern.spielZu(); } catch (e) { console.error(e); } ui.weg(); } };
}
// Welches Spiel gemeint ist, wenn du es sagst
const NAMEN = { malenalle: /alle/, malen: /montagsmaler|ich male|du r[aä]tst|du malst|artemis malt|ich rate/, ttt: /tic|tac|drei in/, vier: /vier/, flipper: /flipper/, jagd: /sternenjagd|asteroid/, wer: /wer bin ich/, luege: /l[uü]ge/, abenteuer: /abenteuer|geschichte/, lied: /lied|musikr/, takt: /takt/, bloecke: /kristall/, schlange: /komet|schlange|snake/, memory: /memory/, folge: /farbfolge|senso/, schiffe: /schiff/, foto: /foto/, sudoku: /sudoku/, kreuz: /kreuzwort/, suche: /wortsuche|suchsel/, rechnen: /rechen/, zahlen: /zahlen/, ssp: /schere|papier/, tetris: /tetris|sternenbl/, mond: /pac.?man|mondhunger/, invasion: /invasion|space.?invader/, pong: /pong|lichtball/, strasse: /frogger|sternenstra/, zwei: /2048|zweitausendachtundvierzig/ };
export const gemeint = (text) => { const t = String(text || "").toLowerCase(); return NAMEN[t.trim()] ? t.trim() : Object.keys(NAMEN).find((k) => (k === "malenalle" ? /montagsmaler.*alle/.test(t) : NAMEN[k].test(t))) || ""; };
