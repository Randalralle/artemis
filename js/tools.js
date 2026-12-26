// Fähigkeiten: Nachsehen im Internet, Bus und Bahn, Radio und YouTube. Artemis nutzt sie im Gespräch von selbst.
import { clean } from "./data.js";
const fail = (m) => Object.assign(new Error(m), { friendly: true }), BAHN = "https://api.transitous.org/api", RADIO = "https://de1.api.radio-browser.info/json/stations/search?";
async function json(url, what) {
    let r; try { r = await fetch(url, { signal: AbortSignal.timeout(20000), referrerPolicy: "strict-origin-when-cross-origin" }); } catch (e) { throw fail(`${what} ist gerade nicht zu erreichen.`); }
    if (!r.ok) throw fail(`${what} antwortet gerade nicht richtig.`);
    return r.json().catch(() => { throw fail(`${what} antwortet gerade nicht richtig.`); });
}
const hm = (t) => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), late = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 60000);
const line = (l) => clean(String(l.displayName || l.routeShortName || l.routeLongName || "").replace(/\s*\(.*\)$/, ""), 20) || "Zug";
const bus = (m) => /BUS|COACH/.test(m || "") ? "Bus" : /TRAM/.test(m || "") ? "Tram" : /SUBWAY/.test(m || "") ? "U-Bahn" : /FERRY/.test(m || "") ? "Fähre" : "Bahn";

export class Transit {
    // here() liefert { lat, lon }, home() die eigene Haltestelle { id, name, lat, lon } oder null
    constructor(here, home) { this.here = here; this.home = home; }
    async find(text) {
        const p = await this.here(true).catch(() => null), q = new URLSearchParams({ text, language: "de" });
        if (p) { q.set("place", `${p.lat},${p.lon}`); q.set("placeBias", "2"); }
        return (await json(`${BAHN}/v1/geocode?${q}`, "Die Fahrplanauskunft")).filter((x) => x.id || x.lat).map((x) => ({ id: x.type === "STOP" ? x.id : "", name: clean(x.name, 80), ort: clean(((x.areas || []).find((a) => a.default) || {}).name, 60), lat: x.lat, lon: x.lon }));
    }
    async stop(text) {
        const t = clean(text, 100);
        if (t && !/^(hier|zuhause|zu hause|da|standort)$/i.test(t)) { const s = (await this.find(t)).find((x) => x.id); if (!s) throw fail(`Eine Haltestelle „${t}“ habe ich nicht gefunden.`); return s; }
        if (this.home() && !/^(hier|standort)$/i.test(t)) return this.home();
        const p = await this.here(), s = (await json(`${BAHN}/v1/reverse-geocode?place=${p.lat},${p.lon}&type=STOP&language=de`, "Die Fahrplanauskunft"))[0];
        if (!s) throw fail("In deiner Nähe habe ich keine Haltestelle gefunden.");
        return { id: s.id, name: clean(s.name, 80), lat: s.lat, lon: s.lon };
    }
    async departures(text) {
        const s = await this.stop(text), q = new URLSearchParams({ stopId: s.id, n: "14", radius: "150", language: "de" }), seen = new Set();
        const list = ((await json(`${BAHN}/v5/stoptimes?${q}`, "Die Fahrplanauskunft")).stopTimes || []).map((x) => ({ linie: line(x), art: bus(x.mode), ziel: clean(x.headsign, 60), ab: x.place.departure, plan: x.place.scheduledDeparture, live: Boolean(x.realTime), aus: Boolean(x.cancelled || x.place.cancelled || x.tripCancelled), gleis: clean(x.place.track, 12) }))
            .filter((x) => x.ab && Date.parse(x.ab) > Date.now() - 60000).filter((x) => { const k = x.linie + x.ziel + x.plan; return !seen.has(k) && seen.add(k); }).slice(0, 10);
        return { name: s.name, list };
    }
    static text(d) { return d.list.length ? [`Abfahrten ab ${d.name}:`, ...d.list.map((x) => `- ${hm(x.ab)} ${x.linie} nach ${x.ziel}${x.gleis ? `, Gleis ${x.gleis.replace(/^Gl\.?\s*/, "")}` : ""}${x.aus ? ", fällt aus" : x.live ? (late(x.ab, x.plan) > 0 ? `, ${late(x.ab, x.plan)} Min. später` : ", pünktlich") : ", laut Fahrplan"}`)].join("\n") : `Ab ${d.name} fährt laut Auskunft gerade nichts.`; }
    async route(from, to) {
        const place = async (t) => { if (!t || /^(hier|standort)$/i.test(t)) return { ...(await this.here()), name: "hier" }; const p = (await this.find(t))[0]; if (!p) throw fail(`„${clean(t, 80)}“ habe ich nicht gefunden.`); return p; };
        const a = await place(clean(from, 100)), b = await place(clean(to, 100)), q = new URLSearchParams({ fromPlace: `${a.lat},${a.lon}`, toPlace: `${b.lat},${b.lon}`, numItineraries: "3", language: "de" });
        const list = ((await json(`${BAHN}/v5/plan?${q}`, "Die Fahrplanauskunft")).itineraries || []).slice(0, 4);
        if (!list.length) return `Von ${a.name} nach ${b.name} gibt es laut Auskunft gerade keine Verbindung.`;
        return [`Verbindungen von ${a.name} nach ${b.name}${b.ort && b.ort !== b.name ? ` (${b.ort})` : ""}:`, ...list.map((i) => `- ${hm(i.startTime)} bis ${hm(i.endTime)}, ${Math.round(i.duration / 60)} Min., ${i.transfers || 0} Umstiege: ${i.legs.filter((l) => l.mode !== "WALK" || late(l.endTime, l.startTime) > 4).map((l) => l.mode === "WALK" ? `${late(l.endTime, l.startTime)} Min. zu Fuß` : `${line(l)} ab ${clean(l.from.name, 60)} ${hm(l.startTime)}${l.realTime && late(l.startTime, l.scheduledStartTime) > 0 ? ` (${late(l.startTime, l.scheduledStartTime)} Min. später)` : ""}${l.cancelled ? " (fällt aus)" : ""} bis ${clean(l.to.name, 60)} ${hm(l.endTime)}`).join(", dann ")}`)].join("\n");
    }
}
export const departed = (x) => { const m = Math.max(0, Math.round((Date.parse(x.ab) - Date.now()) / 60000)); return x.aus ? "fällt aus" : m < 1 ? "jetzt" : m < 60 ? `${m} Min.` : hm(x.ab); };

export async function radio(text) {
    const t = clean(text, 60), base = { hidebroken: "true", is_https: "true", order: "clickcount", reverse: "true", limit: "12" }, tries = [{ name: t, countrycode: "DE" }, { name: t }, { tag: t.toLowerCase(), countrycode: "DE" }, { tag: t.toLowerCase() }];
    for (const q of t ? tries : [{ countrycode: "DE" }]) {
        const list = (await json(RADIO + new URLSearchParams({ ...base, ...q }), "Das Radioverzeichnis")).map((s) => ({ art: "radio", titel: clean(s.name, 60), wer: clean(s.tags, 200).split(",").slice(0, 3).join(", "), url: s.url_resolved || s.url })).filter((s) => /^https:/.test(s.url) && s.titel);
        if (list.length) return list;
    }
    throw fail(`Einen Radiosender zu „${t}“ habe ich nicht gefunden.`);
}
// Liest YouTube-Adressen, auch aus eingefügten Links
export function link(text) {
    const l = /[?&]list=([\w-]{10,64})/.exec(text), v = /(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})(?![\w-])/.exec(text);
    if (l && /youtu/.test(text)) return { art: "liste", list: l[1], id: v && v[1], titel: "Playlist", wer: "" };
    return v && /youtu/.test(text) ? { art: "lied", id: v[1], titel: "Lied", wer: "" } : null;
}
// Sucht Lieder oder Playlists mit Gemini und der Google-Suche. Ob es ein Lied wirklich gibt, merkt danach der Player.
export async function songs(search, text, kind = "lied") {
    const own = link(text); if (own) return [own];
    const t = clean(text, 120), many = kind === "liste", r = await search(`Finde auf YouTube ${many ? "Musik-Playlists" : "Musikvideos oder Audio-Uploads"} zu: „${t}“. Suche dafür mit site:youtube.com ${many ? "playlist" : "watch"}. ${many ? "Nenne bis zu 6 Playlists." : "Ist ein bestimmtes Lied gemeint, steht es zuerst, danach passende weitere Lieder. Bei Interpret oder Stil: seine bekanntesten Lieder. Nenne 10 verschiedene Lieder."} Je Zeile genau: Titel | Interpret | vollständige YouTube-Adresse. Nimm nur Adressen, die in den Suchergebnissen stehen, denk dir keine aus. Sonst nichts schreiben.`);
    const seen = new Set(), list = [];
    const add = (url, titel, wer) => { const x = link(url); if (!x || (many && x.art !== "liste")) return; const y = many ? x : { ...x, art: "lied" }, k = many ? y.list : y.id; if (!k || seen.has(k)) return; seen.add(k); list.push({ ...y, titel: clean(titel, 100) || y.titel, wer: clean(wer, 80) }); };
    for (const z of r.text.split("\n")) { const u = /https?:\/\/\S+|youtu\.be\/\S+/.exec(z); if (u) { const [a, b] = z.replace(/^[-•*\d.\s]+/, "").replace(u[0], "").split("|").map((x) => x.replace(/[*[\]()]/g, "").trim()); add(u[0], a, b); } }
    for (const q of r.quellen) if (/youtube\.com|youtu\.be/.test(q.u)) add(q.u, q.t.replace(/ - YouTube$/, ""), "");
    if (!list.length) throw fail(`Zu „${t.slice(0, 60)}“ habe ich nichts gefunden, das sich abspielen lässt.`);
    return list;
}
