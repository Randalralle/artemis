// Ganze Lieder für den Takt-Tipper: von Audius, wo Künstler ihre Musik selbst zum freien Hören anbieten. Der Ton kommt als Datei,
// deshalb kann das Spiel das ganze Lied durchhören. Bekannte Bands gibt es dort kaum, die bleiben bei den Hörproben.
import { get } from "./hoerprobe.js";
const URLS = "https://api.audius.co/v1/tracks/", APP = "Artemis", merk = new Map(), rein = (t, n) => String(t || "").replace(/[\u0000-\u001f<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, n), plain = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
const gut = (x) => x && /^\w{3,20}$/.test(x.id) && x.title && x.is_streamable !== false && !x.is_stream_gated && !x.is_unlisted && !(x.access && x.access.stream === false) && x.duration >= 100 && x.duration <= 270 && !/podcast|audiobook|spoken|comedy|kids/i.test(x.genre || "") && !/\b(?:podcast|mixtape|dj set|live set|snippet|teaser|interview|full album|loop|karaoke)\b/i.test(x.title);
async function laden(pfad, p, hol) {
    const u = `${URLS}${pfad}?${new URLSearchParams({ ...p, app_name: APP })}`; if (merk.has(u)) return merk.get(u);
    const r = await hol(u); if (!r.ok) throw new Error(`Audius ${r.status}`); const j = await r.json(), l = (Array.isArray(j.data) ? j.data : []).filter(gut).map((x) => ({ t: rein(x.title, 60), a: rein(x.user && x.user.name, 50), s: x.duration, url: `${URLS}${x.id}/stream?app_name=${APP}` })).filter((x) => x.t);
    if (l.length) { merk.set(u, l); if (merk.size > 40) merk.delete(merk.keys().next().value); } return l;
}
// Beliebte Lieder einer Richtung, oder zu einem Wunsch nur, was wirklich alle Wörter trägt
export async function ganze({ richtung, wunsch }, hol = get) {
    if (!wunsch) return laden("trending", { ...(richtung ? { genre: richtung } : {}), time: "allTime", limit: "100" }, hol);
    const w = plain(wunsch).split(" ").filter(Boolean); if (!w.length) return []; return (await laden("search", { query: wunsch.slice(0, 80), limit: "50" }, hol)).filter((x) => { const t = ` ${plain(`${x.t} ${x.a}`)} `; return w.every((y) => t.includes(` ${y} `)); });
}
