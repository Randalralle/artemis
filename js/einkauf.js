// Der Einkaufskreis: Kassenzettel → Rhythmus → Zettel → Einkauf → Vergleich → besserer Zettel. Alles hier rechnet das Gerät selbst, ohne KI.
import { clean } from "./data.js";
import { add, buy, drop, edit, key, store, today } from "./areas.js";
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []), cent = (n) => Math.round(n * 100) / 100;
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000), median = (l) => { const s = l.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const plus = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
export const extra = (n) => /pfand|leergut|tüte|tasche|rabatt|gutschein|coupon/i.test(n);
export const nameOf = (p) => p.art || p.n;

// „2 x 500 g“ → 1 kg, „1,5 l“ → 1,5 l, „3“ → 3 Stück, nichts → 1 Stück
export function amount(t) {
    const s = String(t || "").toLowerCase().replace(/(\d),(\d)/g, "$1.$2"), m = /(?:(\d+(?:\.\d+)?)\s*[x×*]\s*)?(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|l|liter)?(?![a-zäöü])/.exec(s); if (!m || !(Number(m[2]) > 0)) return { n: 1, u: "st" };
    const f = { kg: ["kg", 1], g: ["kg", 0.001], l: ["l", 1], liter: ["l", 1], cl: ["l", 0.01], ml: ["l", 0.001] }[m[3]] || ["st", 1]; return { n: (Number(m[1]) || 1) * Number(m[2]) * f[1], u: f[0] };
}

// ---- Was wann gekauft wurde: jeder Kassenzettel, dazu Einkäufe ohne Zettel und Abgehaktes, das du bestätigt hast
export function purchases(d) {
    const out = d.belege.filter((b) => b.am).map((b) => ({ am: b.am, laden: b.text, posten: b.posten.filter((p) => !extra(p.n)).map((p) => ({ n: nameOf(p), menge: p.menge, preis: p.preis })) }));
    for (const t of d.einkaeufe) { const p = t.posten.filter((x) => (t.bons.length ? x.ja : x.ab)); if (p.length) out.push({ am: t.am, laden: t.text, posten: p.map((x) => ({ n: x.n, menge: x.menge, preis: 0 })) }); }
    return out;
}
// Eine feste Kennung je Artikel, damit zwei Geräte dasselbe meinen
const mark = (n) => { let a = 5381, b = 52711; for (const c of key(n)) { a = (a * 33 ^ c.charCodeAt(0)) >>> 0; b = (b * 31 ^ c.charCodeAt(0)) >>> 0; } return `b${a.toString(36)}${b.toString(36)}`; };
const known = (d, n) => d.bedarf.find((x) => x.id === mark(n));
export function note(d, n, part) { const i = mark(n), old = known(d, n), neu = new Date(Math.max(Date.now(), Date.parse((old && old.neu) || 0) + 1, Date.parse(d.weg[i] || 0) + 1)).toISOString(); if (!old) add(d, "bedarf", { id: i, text: clean(n, 80), neu, ...part }); else edit(d, "bedarf", i, part); return known(d, n); }
// Der Rhythmus je Artikel. Wer doppelt so viel kauft, kommt doppelt so lange aus.
export function habits(d, now = today()) {
    const m = new Map(), vorrat = new Map(d.vorrat.map((v) => [key(v.text), v]));
    for (const b of purchases(d)) for (const p of b.posten) { const k = key(p.n); if (!k) continue; const e = m.get(k) || { n: p.n, zuletzt: "", tage: new Map(), preise: [], mengen: [] }, q = amount(p.menge), t = e.tage.get(b.am); if (b.am >= e.zuletzt) { e.n = p.n; e.zuletzt = b.am; } if (!t) e.tage.set(b.am, q); else if (t.u === q.u) t.n += q.n; if (p.menge) e.mengen.push([b.am, p.menge]); if (p.preis > 0) e.preise.push([b.am, p.preis, q.n, q.u]); m.set(k, e); }
    return [...m].filter(([, e]) => e.tage.size > 1).map(([k, e]) => {
        const t = [...e.tage].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-9), gaps = t.slice(1).map((x, i) => Math.max(1, days(t[i][0], x[0]))), alle = Math.max(1, Math.round(median(gaps))), last = t.at(-1)[1], eq = t.every((x) => x[1].u === last.u), typical = eq ? median(t.map((x) => x[1].n)) : 1;
        const w = known(d, e.n) || { frueh: 0, spaet: 0, takt: 0, ruhe: "", leer: "" }, takt = w.takt > 0 ? w.takt : median(gaps.map((g, i) => (eq ? g / Math.max(0.5, Math.min(3, t[i][1].n / typical)) : g))) * Math.max(0.5, Math.min(2.5, 1.15 ** (w.frueh - w.spaet)));
        const reicht = Math.max(1, takt * (eq && !(w.takt > 0) ? Math.max(0.5, Math.min(3, last.n / typical)) : 1)), seit = Math.max(0, days(e.zuletzt, now)), v = vorrat.get(k), since = v && v.am ? Math.min(seit, Math.max(0, days(v.am, now))) : seit, q = v && /\d/.test(v.menge) && eq ? amount(v.menge) : null, open = q && q.u === last.u && q.n < last.n ? reicht * (1 - q.n / last.n) : 0, her = !v && w.leer && w.leer >= e.zuletzt ? reicht : Math.max(since, open), rest = Math.round(reicht - her), p = e.preise.sort((a, b) => (a[0] < b[0] ? -1 : 1));
        const l = e.mengen.sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 5).map((x) => x[1]), menge = l.slice().sort((a, b) => l.filter((x) => x === b).length - l.filter((x) => x === a).length)[0] || "";
        return { n: e.n, mal: e.tage.size, alle: w.takt > 0 ? w.takt : alle, seit, rest, reicht: Math.round(reicht), faellig: her >= reicht * 0.8, ruht: seit > Math.max(60, reicht * 4), nie: w.takt < 0, takt: w.takt, pause: w.ruhe > now, gelernt: w.frueh - w.spaet, menge: /^1(\s*(x|st|stk|stück)\.?)?$/i.test(menge) ? "" : menge, preis: p.length ? p.at(-1)[1] : 0, vorher: p.length > 1 && p.at(-1)[3] === p.at(-2)[3] ? cent(p.at(-2)[1] / p.at(-2)[2] * p.at(-1)[2]) : 0 };
    }).sort((a, b) => b.mal - a.mal || a.alle - b.alle);
}
// Was fehlt oder in den nächsten Tagen ausgeht und noch nicht auf dem Zettel steht
export const due = (d, tage = 0, now = today()) => habits(d, now).filter((h) => !h.nie && !h.pause && !h.ruht && (h.faellig || h.rest <= tage) && !d.einkauf.some((e) => key(e.text) === key(h.n)));
export const why = (h) => (h.rest > 1 ? `reicht noch etwa ${h.rest} Tage` : h.rest === 1 ? "reicht noch etwa einen Tag" : h.rest === 0 ? "geht heute zu Ende" : "müsste leer sein");
// Was ihr schon einmal gekauft habt und warum es gerade nicht auf dem Zettel steht
export function others(d, now = today()) {
    const h = new Map(habits(d, now).map((x) => [key(x.n), x])), soon = new Set(due(d, 2, now).map((x) => key(x.n))), m = new Map(); for (const b of purchases(d)) for (const p of b.posten) { const k = key(p.n), o = m.get(k); if (k && (!o || b.am >= o.am)) m.set(k, { n: p.n, menge: p.menge, am: b.am }); }
    return [...m].filter(([k]) => !soon.has(k) && !d.einkauf.some((e) => key(e.text) === k)).map(([k, x]) => { const y = h.get(k); return { n: x.n, menge: y ? y.menge : "", mal: y ? y.mal : 1, grund: !y ? "erst einmal gekauft, der Abstand ist noch unbekannt" : y.nie ? "du wolltest keine Vorschläge" : y.pause ? "du hast es vor Kurzem weggetippt" : y.ruht ? "schon lange nicht mehr gekauft" : y.rest > 0 ? why(y) : "" }; }).sort((a, b) => b.mal - a.mal || a.n.localeCompare(b.n, "de"));
}
const suggest = (d, l) => { for (const h of l) add(d, "einkauf", { text: h.n, menge: h.menge, ab: false, von: "artemis" }); return l.length; };
export const plan = (d, tage = 7) => suggest(d, due(d, tage));
// Füllt den Zettel von selbst. Nur was mindestens dreimal gekauft wurde, alles andere bleibt ein Vorschlag.
export function fill(d, now = today()) {
    let n = 0; const seen = new Set(), all = new Map(habits(d, now).map((h) => [key(h.n), h]));
    for (const e of d.einkauf.slice().sort((a, b) => a.von.length - b.von.length || (a.at < b.at ? -1 : 1))) { const k = key(e.text), h = all.get(k); if (e.von && !e.ab && (seen.has(k) || (h && !h.faellig && h.rest > 3 && plus(now, -h.seit) >= e.at.slice(0, 10)))) { drop(d, "einkauf", e.id); n++; } seen.add(k); }
    return n + suggest(d, due(d, 1, now).filter((h) => h.mal > 2));
}
// Ein Vorschlag war zu früh: erst einmal Ruhe geben und künftig später fragen
export function early(d, i, now = today()) { const e = d.einkauf.find((x) => x.id === i); if (!e) return; if (e.von) { const h = habits(d, now).find((x) => key(x.n) === key(e.text)), w = known(d, e.text); note(d, e.text, { frueh: Math.min(6, ((w && w.frueh) || 0) + 1), ruhe: plus(now, Math.max(2, Math.round((h ? h.reicht : 7) * 0.3))) }); } drop(d, "einkauf", i); }
// Noch da, obwohl es leer sein müsste: künftig später
export function late(d, n) { const w = known(d, n); note(d, n, { frueh: Math.min(6, ((w && w.frueh) || 0) + 1) }); }
// Etwas ist leer, bevor es dran war: künftig früher vorschlagen
export function empty(d, i) { const v = d.vorrat.find((x) => x.id === i); if (!v) return; const h = habits(d).find((x) => key(x.n) === key(v.text)), w = known(d, v.text); note(d, v.text, { leer: today(), ruhe: "", ...(h && h.rest > h.reicht * 0.25 ? { spaet: Math.min(6, ((w && w.spaet) || 0) + 1) } : {}) }); drop(d, "vorrat", i); buy(d, [{ text: v.text, menge: h ? h.menge : "" }]); }

// ---- Einkaufen und vergleichen
const FILL = /^(?:\d.*|bio|ca|kg|g|ml|cl|l|stück|stk|st|x|packung|pack|fett|frisch\w*|die|der|das)$/i, words = (t) => clean(t, 80).toLowerCase().split(/[^a-zäöüß0-9,.%]+/).filter((w) => w && !FILL.test(w)).map(key).filter(Boolean);
// Ob ein Posten zu einem Eintrag gehört. „Cherry Tomaten“ sind Tomaten, „Buttermilch“ ist keine Milch.
export function fits(a, b) { if (key(a) === key(b)) return true; const [x, y] = [words(a), words(b)].sort((p, q) => p.length - q.length); return x.length > 0 && x.every((w, i) => w === y[y.length - x.length + i]); }
const snap = (l) => l.map((e) => ({ n: e.text, menge: e.menge, ab: e.ab, von: e.von }));
// „Eingekauft“ ohne Kassenzettel: der Zettel wird gespeichert, Abgehaktes kommt in den Vorrat, Offenes bleibt stehen
export function finish(d, am = today(), laden = "") {
    if (!d.einkauf.some((e) => e.ab)) return null; const t = add(d, "einkaeufe", { text: laden || "Einkauf", am, posten: snap(d.einkauf).map((x) => (d.vorrat.some((v) => key(v.text) === key(x.n)) ? { ...x, hatte: true } : x)), bons: [] });
    store(d, d.einkauf.filter((e) => e.ab).map((e) => ({ ...e, am }))); for (const e of d.einkauf.slice()) if (e.ab) { settle(d, e.text); drop(d, "einkauf", e.id); } return t;
}
// „Eingekauft“ war zu früh getippt: Abgehaktes steht wieder im Wagen, frisch in den Vorrat Gelegtes kommt heraus
export function reopen(d, i) {
    const t = d.einkaeufe.find((x) => x.id === i); if (!t || t.bons.length) return; for (const x of t.posten.filter((y) => y.ab)) { buy(d, [{ text: x.n, menge: x.menge }]); const e = d.einkauf.find((y) => key(y.text) === key(x.n)); if (e) edit(d, "einkauf", e.id, { ab: true, von: x.von }); const v = !x.hatte && d.vorrat.find((y) => key(y.text) === key(x.n) && y.am === t.am); if (v) drop(d, "vorrat", v.id); } drop(d, "einkaeufe", i);
}
// Gekauft: Die Korrektur steckt jetzt im echten Abstand und verblasst
const settle = (d, n) => { const w = known(d, n); if (w && (w.frueh || w.spaet || w.ruhe || w.leer)) note(d, n, { frueh: Math.floor(w.frueh / 2), spaet: Math.floor(w.spaet / 2), ruhe: "", leer: "" }); };
// Der Einkauf, zu dem ein Kassenzettel gehört: höchstens drei Tage entfernt und noch ohne Zettel. Ein zweiter Laden zählt dazu, wenn dort etwas Abgehaktes auftaucht.
const tripFor = (d, am, posten) => d.einkaeufe.slice().sort((a, b) => (a.am < b.am ? 1 : a.am > b.am ? -1 : a.at < b.at ? 1 : -1)).find((t) => Math.abs(days(t.am, am)) <= 3 && (!t.bons.length || t.posten.some((x) => x.ab && !x.bon && !x.ja && posten.some((p) => belongs(p, x.n)))));
const belongs = (p, n) => (p.zettel ? key(p.zettel) === key(n) : fits(nameOf(p), n) || fits(p.n, n));
// Speichert einen gelesenen Kassenzettel und gleicht ihn mit dem Einkaufszettel ab. posten: { n, art, menge, preis, zettel }
export function book(d, b) {
    const food = b.posten.filter((p) => !extra(p.n)); let t = tripFor(d, b.am, food); const list = d.einkauf.slice(), direct = !t && list.some((e) => e.ab || food.some((p) => belongs(p, e.text)));
    if (direct) t = add(d, "einkaeufe", { text: b.text, am: b.am, posten: snap(list), bons: [] });
    const posten = t ? t.posten.map((x) => ({ ...x })) : []; if (t && !direct) for (const e of list) if (e.at > t.at && food.some((p) => belongs(p, e.text)) && !posten.some((x) => key(x.n) === key(e.text))) posten.push(...snap([e]));
    const got = b.posten.map((p) => { const x = !extra(p.n) && (posten.find((y) => !y.bon && belongs(p, y.n)) || posten.find((y) => belongs(p, y.n))); if (x && !x.bon) x.bon = p.n; const { zettel, ...rest } = p; return x ? { ...rest, zettel: x.n } : rest; });
    const beleg = add(d, "belege", { text: b.text, am: b.am, summe: b.summe, posten: got });
    if (t) t = edit(d, "einkaeufe", t.id, { posten, bons: [...t.bons, beleg.id], text: t.bons.length || t.text !== "Einkauf" ? t.text : b.text });
    store(d, food.map((p) => ({ text: nameOf(p), menge: p.menge, am: b.am }))); for (const p of food) settle(d, nameOf(p));
    for (const e of list) if ((direct && e.ab) || food.some((p) => belongs(p, e.text))) drop(d, "einkauf", e.id);
    return { beleg, trip: t || null };
}
// Geplant, abgehakt, bezahlt: was passt und was nicht
export function compare(d, t) {
    const l = d.belege.filter((b) => t.bons.includes(b.id)), more = l.flatMap((b) => b.posten.filter((p) => !p.zettel && !extra(p.n)).map((p) => ({ n: p.n, preis: p.preis, laden: b.text }))), names = (f) => t.posten.filter(f).map((x) => x.n);
    return { bon: l.length > 0, laden: l.map((b) => b.text).join(" und "), summe: cent(l.reduce((s, b) => s + b.summe, 0)), passt: names((x) => x.ab && (x.bon || x.ja)), doch: names((x) => !x.ab && x.bon), fehlt: l.length ? names((x) => x.ab && !x.bon && !x.ja) : [], offen: names((x) => !x.ab && !x.bon), dazu: more, dazuSumme: cent(more.reduce((s, p) => s + p.preis, 0)) };
}
// Abgehakt, aber nicht auf dem Zettel: woanders gekauft oder doch vergessen
export function answer(d, i, n, bought) {
    const t = d.einkaeufe.find((x) => x.id === i); if (!t) return; edit(d, "einkaeufe", i, { posten: t.posten.map((x) => (x.n === n ? { ...x, ja: bought, ab: bought } : x)) }); if (bought) return;
    const v = d.vorrat.find((x) => key(x.text) === key(n) && x.am === t.am); if (v) drop(d, "vorrat", v.id); buy(d, [{ text: n, menge: (t.posten.find((x) => x.n === n) || {}).menge }]);
}
// Was die letzten zehn verglichenen Einkäufe zeigen
export function learned(d) {
    const l = d.einkaeufe.filter((t) => t.bons.length).slice(-10), plans = l.flatMap((t) => t.posten.filter((x) => x.von)), c = l.map((t) => compare(d, t)), often = new Map(); for (const x of c) for (const n of new Set(x.dazu.map((p) => p.n))) often.set(n, (often.get(n) || 0) + 1);
    return { mal: l.length, plan: plans.length, gekauft: plans.filter((x) => x.bon || x.ja).length, dazu: l.length ? cent(c.reduce((s, x) => s + x.dazuSumme, 0) / l.length) : 0, oft: [...often].filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 5).map((x) => x[0]) };
}

// ---- Preise aus den eigenen Kassenzetteln
export const shop = (t) => clean(t, 80).toLowerCase().replace(/[^a-zäöüß ]/g, " ").split(/\s+/).filter((w) => w && !/^(markt|gmbh|kg|co|ohg|ag|e|k|discount|supermarkt|center|city|filiale|stiftung)$/.test(w)).slice(0, 2).join(" ");
export function prices(d, now = today()) {
    const m = new Map(); for (const b of d.belege.slice().sort((x, y) => (x.am < y.am ? -1 : 1))) if (b.am && shop(b.text) && days(b.am, now) <= 180) for (const p of b.posten) if (p.preis > 0 && !extra(p.n)) { const k = key(nameOf(p)), q = amount(p.menge), e = m.get(k) || new Map(); e.set(shop(b.text), { laden: b.text, preis: p.preis, menge: p.menge, je: p.preis / q.n, u: q.u, am: b.am }); m.set(k, e); }
    return m;
}
const newest = (e) => [...e.values()].sort((a, b) => (a.am < b.am ? 1 : -1))[0];
// Was der Zettel etwa kostet und was in einem anderen deiner Läden weniger kostet als dort, wo du es zuletzt geholt hast
export function costs(d, items, now = today()) {
    const m = prices(d, now), l = items.map((x) => { const e = m.get(key(x.text)); if (!e) return { n: x.text }; const last = newest(e), q = amount(x.menge), num = x.menge && q.u === last.u ? q.n : last.preis / last.je, best = [...e.values()].filter((p) => p.u === last.u).sort((a, b) => a.je - b.je)[0]; return { n: x.text, etwa: cent(last.je * num), last, ...(best !== last && cent((last.je - best.je) * num) >= 0.05 ? { best, spart: cent((last.je - best.je) * num) } : {}) }; });
    return { l, bekannt: l.filter((x) => x.last).length, summe: cent(l.reduce((s, x) => s + (x.etwa || 0), 0)), tipps: l.filter((x) => x.best).sort((a, b) => b.spart - a.spart) };
}
// Angebote aus dem Netz: nur was zu einem Artikel gehört und dessen Preis wirklich in der Quelle steht
export function offers(d, raw, items, text, now = today()) {
    const m = prices(d, now), has = (n) => { const [e, c] = n.toFixed(2).split("."); return new RegExp(`(?<![\\d.,])${e === "0" ? "(?:0|-)?" : e}[.,]${c}(?!\\d)`).test(text) || (c === "00" && new RegExp(`(?<![\\d.,])${e}(?:[.,]-|[.,]–|\\s*(?:€|Euro))`).test(text)); };
    return arr(raw).map((o) => { const x = items.find((i) => key(i.text) === key(clean(o.artikel, 80))), preis = cent(Number(o.preis)), bis = /^20\d\d-\d\d-\d\d$/.test(o.bis) ? o.bis : ""; if (!x || !(preis > 0) || !has(preis) || !clean(o.laden, 60) || (bis && bis < now)) return null;
        const e = m.get(key(x.text)), last = e && newest(e), q = amount(o.menge), sameUnit = last && q.u !== "st" && q.u === last.u, diff = sameUnit ? cent((last.je - preis / q.n) * q.n) : 0; return { artikel: x.text, id: x.id || "", t: clean(o.name, 100) || x.text, menge: clean(o.menge, 40), laden: clean(o.laden, 60), preis, bis, last, sicher: Boolean(sameUnit), spart: diff }; })
        .filter(Boolean).sort((a, b) => b.spart - a.spart).slice(0, 20);
}
// Alte Posten bekommen nachträglich einen gemeinsamen Namen: „Weidemilch 3,8 %“ und „H-Milch“ zählen als Milch
export const unsorted = (d) => [...new Set(d.belege.flatMap((b) => b.posten.filter((p) => !p.art && !extra(p.n)).map((p) => p.n)))].slice(0, 250);
export function sorted(d, pairs) { const m = new Map(arr(pairs).map((x) => [clean(x.name, 80), clean(x.art, 80)]).filter((x) => x[0] && x[1])); let n = 0; for (const b of d.belege.slice()) if (b.posten.some((p) => !p.art && m.has(p.n))) { edit(d, "belege", b.id, { posten: b.posten.map((p) => (!p.art && m.has(p.n) ? (n++, { ...p, art: m.get(p.n) }) : p)) }); } return n; }
export const names = (d) => [...new Set([...habits(d).map((h) => h.n), ...d.belege.flatMap((b) => b.posten.filter((p) => p.art).map((p) => p.art))])].slice(0, 200);
