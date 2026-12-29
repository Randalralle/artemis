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
const DIRECT = { CAR: "Auto", BIKE: "Fahrrad", WALK: "Zu Fuß" };
export const span = (m) => (m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std.${m % 60 ? ` ${m % 60} Min.` : ""}`);
const far = (a, b) => { const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r; return Math.sqrt(x * x + y * y) * 6371; };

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
    // Der schnellste Weg: Bus und Bahn neben Auto, Rad und zu Fuß. when: „ab 2026-01-31T08:00“ oder „an …“
    async plan(from, to, when) {
        const place = async (t) => { if (!t || /^(hier|(mein |dein )?standort)$/i.test(t)) return { ...(await this.here()), name: "hier" }; const p = (await this.find(t))[0]; if (!p) throw fail(`„${clean(t, 80)}“ habe ich nicht gefunden.`); return p; };
        if (!clean(to, 100)) throw fail("Wohin soll es gehen?");
        const a = await place(clean(from, 100)), b = await place(clean(to, 100)), m = /^(an|ab)?\s*(\d{4}-\d\d-\d\dT\d\d:\d\d)/.exec(when || ""), d = m ? new Date(m[2]) : null, at = d && Date.parse(d) > 0 && Date.parse(d) > Date.now() - 60000 ? d : null, there = Boolean(at) && m[1] === "an", km = far(a, b);
        const base = { fromPlace: `${a.lat},${a.lon}`, toPlace: `${b.lat},${b.lon}`, language: "de", ...(at ? { time: at.toISOString(), arriveBy: String(there) } : {}) }, get = (more) => json(`${BAHN}/v5/plan?${new URLSearchParams({ ...base, ...more })}`, "Die Fahrplanauskunft");
        const [x, y] = await Promise.allSettled([get({ numItineraries: "4" }), get({ transitModes: "", directModes: ["CAR", ...(km < 60 ? ["BIKE"] : []), ...(km < 12 ? ["WALK"] : [])].join(","), maxDirectTime: "36000" })]);
        if (x.status === "rejected" && y.status === "rejected") throw x.reason;
        const bahn = ((x.value || {}).itineraries || []).slice(0, 4).map((i) => ({ ab: i.startTime, an: i.endTime, min: Math.round(i.duration / 60), um: i.transfers || 0, aus: i.legs.some((l) => l.cancelled), teile: i.legs.filter((l) => l.mode !== "WALK" || late(l.endTime, l.startTime) > 4).map((l) => l.mode === "WALK" ? { fuss: late(l.endTime, l.startTime) } : { linie: line(l), von: clean(l.from.name, 60), nach: clean(l.to.name, 60), ab: l.startTime, an: l.endTime, spaet: l.realTime ? Math.max(0, late(l.startTime, l.scheduledStartTime)) : 0, aus: Boolean(l.cancelled) }) }));
        const direkt = ((y.value || {}).direct || []).filter((i) => DIRECT[i.legs[0] && i.legs.at(-1).mode] || i.legs.some((l) => DIRECT[l.mode])).map((i) => { const l = i.legs.find((q) => q.mode === "CAR" || q.mode === "BIKE") || i.legs[0]; return { art: DIRECT[l.mode], min: Math.round(i.duration / 60), km: Math.round(i.legs.reduce((n, q) => n + (q.distance || 0), 0) / 100) / 10 }; }).filter((i) => i.art).sort((p, q) => p.min - q.min);
        // Ohne Zeitwunsch zählt, wer zuerst da ist, sonst die kürzere Fahrt
        const cost = (i) => (i.ab && !at ? (Date.parse(i.an) - Date.now()) / 60000 : i.min); let best = [...bahn.filter((i) => !i.aus), ...direkt].sort((p, q) => cost(p) - cost(q))[0];
        // Um die Ecke lohnt kein Auto
        const walk = direkt.find((i) => i.art === "Zu Fuß"); if (walk && walk.min <= 10) best = walk;
        for (const i of [...bahn, ...direkt]) i.best = i === best;
        return { von: a.name, nach: b.name, ort: b.ort && b.ort !== b.name ? b.ort : "", lat: b.lat, lon: b.lon, bahn, direkt, zeit: at ? at.toISOString() : "", da: there };
    }
    static way(w) {
        if (!w.bahn.length && !w.direkt.length) return `Von ${w.von} nach ${w.nach} gibt es laut Auskunft gerade keine Verbindung.`;
        const leg = (l) => l.fuss ? `${l.fuss} Min. zu Fuß` : `${l.linie} ab ${l.von} ${hm(l.ab)}${l.spaet ? ` (${l.spaet} Min. später)` : ""}${l.aus ? " (fällt aus)" : ""} bis ${l.nach} ${hm(l.an)}`, all = [...w.bahn, ...w.direkt], b = all.find((i) => i.best);
        return [`Verbindungen von ${w.von} nach ${w.nach}${w.ort ? ` (${w.ort})` : ""}${w.zeit ? `, ${w.da ? "Ankunft bis" : "ab"} ${new Date(w.zeit).toLocaleString("de-DE", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}` : ", ab jetzt"}:`,
            ...w.bahn.map((i) => `- ${hm(i.ab)} bis ${hm(i.an)}, ${span(i.min)}, ${i.um} Umstiege: ${i.teile.map(leg).join(", dann ")}`), ...w.direkt.map((i) => `- ${i.art}: ${span(i.min)}, ${String(i.km).replace(".", ",")} km${i.art === "Auto" ? ", ohne Stau gerechnet" : ""}`),
            ...(b ? [`${b.art === "Zu Fuß" && b.min <= 10 ? "Am einfachsten" : "Am schnellsten"}: ${b.art || `Bus und Bahn, Abfahrt ${hm(b.ab)}, Ankunft ${hm(b.an)}`}.`] : [])].join("\n");
    }
    async route(from, to, when) { return Transit.way(await this.plan(from, to, when)); }
}
export const departed = (x) => { const m = Math.max(0, Math.round((Date.parse(x.ab) - Date.now()) / 60000)); return x.aus ? "fällt aus" : m < 1 ? "jetzt" : m < 60 ? `${m} Min.` : hm(x.ab); };

// Freie Musik von Audius: reiner Ton ohne Anmeldung. Ohne Suchwort kommt, was dort gerade beliebt ist.
const FREI = "https://api.audius.co/v1/tracks/";
export async function frei(text) {
    const t = clean(text, 60), x = await json(FREI + (t ? "search?" : "trending?") + new URLSearchParams({ ...(t ? { query: t } : {}), limit: "30", app_name: "Artemis" }), "Die freie Musik");
    const list = (Array.isArray(x.data) ? x.data : []).filter((s) => s && /^\w{3,20}$/.test(s.id) && s.title && s.is_streamable !== false && !s.is_stream_gated && !(s.access && s.access.stream === false) && s.duration > 45).slice(0, 25).map((s) => ({ art: "frei", titel: clean(s.title, 100), wer: clean(s.user && s.user.name, 80), url: `${FREI}${s.id}/stream?app_name=Artemis` }));
    if (list.length) return list;
    throw fail(`Freie Musik zu „${t}“ habe ich nicht gefunden. Versuch eine Richtung wie Rock oder Lofi.`);
}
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
// Freie YouTube-Suche ohne Schlüssel und Anmeldung, betrieben von Freiwilligen
// Rohe Treffer mit Dauer, um weitere Lieder eines Interpreten auszusuchen
export const hits = (text) => free(clean(text, 120), false, true);
async function free(text, many, raw) {
    const r = await fetch(`https://api.piped.private.coffee/search?${new URLSearchParams({ q: text, filter: many ? "playlists" : "videos" })}`, { signal: AbortSignal.timeout(12000), referrerPolicy: "no-referrer" });
    if (!r.ok) throw fail("Die Musiksuche antwortet nicht.");
    const all = ((await r.json()).items || []).filter((x) => x && !x.isShort).map((x) => ({ ...link("https://www.youtube.com" + x.url), titel: clean(x.name || x.title, 100), wer: clean(x.uploaderName, 80).replace(/ - Topic$/, ""), lang: x.duration > 1200 || x.duration < 0, ...(raw ? { dauer: Number(x.duration) || 0 } : {}) })).filter((x) => x.titel && x.art === (many ? "liste" : "lied"));
    if (raw) return all.map(({ lang, ...x }) => x);
    // Stundenlange Zusammenschnitte nur vorn, wenn danach gefragt ist
    const long = /\b(mix|stunden?|hours?|live|konzert|concert|album|set)\b/i.test(text);
    return [...all.filter((x) => long || !x.lang), ...all.filter((x) => !long && x.lang)].slice(0, 20).map(({ lang, ...x }) => x);
}
// Reserve: Gemini mit der Google-Suche. YouTube bestätigt danach, dass es die Lieder gibt.
async function asked(search, t, many) {
    const r = await search(`Finde auf YouTube ${many ? "Musik-Playlists" : "Musikvideos oder Audio-Uploads"} zu: „${t}“. Suche dafür mit site:youtube.com. Ein genau genanntes Lied steht zuerst, danach passende weitere. Nenne bis zu 10. Je Zeile genau: Titel | Interpret | vollständige YouTube-Adresse. Nimm nur Adressen aus den Suchergebnissen, denk dir keine aus. Sonst nichts schreiben.`);
    const seen = new Set(), list = [];
    for (const z of r.text.split("\n")) {
        const u = /https?:\/\/\S+|youtu\.be\/\S+/.exec(z), x = u && link(u[0]), k = x && (many ? x.list : x.id);
        if (!k || seen.has(k)) continue; seen.add(k);
        const [a, b] = z.replace(/^[-•*\d.\s]+/, "").replace(u[0], "").split("|").map((y) => y.replace(/[*[\]()]/g, "").trim());
        list.push({ ...x, art: many ? "liste" : "lied", titel: clean(a, 100) || x.titel, wer: clean(b, 80) });
    }
    const real = await Promise.all(list.map((x) => fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(many ? `https://www.youtube.com/playlist?list=${x.list}` : `https://www.youtube.com/watch?v=${x.id}`), { signal: AbortSignal.timeout(8000) }).then((q) => q.ok, () => true)));
    return list.filter((x, i) => real[i]);
}
export async function songs(search, text, kind = "lied") {
    const own = link(text); if (own) return [own];
    const t = clean(text, 120), many = kind === "liste"; let list = [], down = false;
    try { list = await free(t, many); } catch (e) { down = true; }
    if (!list.length) try { list = await asked(search, t, many); } catch (e) { if (down) throw fail("Die Musiksuche ist gerade nicht erreichbar. Versuch es gleich noch einmal, füge einen YouTube-Link ein oder nimm Radio."); }
    if (!list.length) throw fail(`Zu „${t.slice(0, 60)}“ habe ich nichts gefunden, das sich abspielen lässt.`);
    return list;
}
