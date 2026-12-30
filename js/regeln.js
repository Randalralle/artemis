// Beigebracht: „Wenn es dunkel wird, spiel ruhige Musik“. Uhrzeit, Sonnenstand und Wetter lösen von selbst aus, solange Artemis offen ist.
// Alles andere („Wenn ich nach Hause komme …“) gilt, sobald du es im Gespräch sagst.
import { clean, entry, id, remove } from "./data.js";
const TAGE = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"], fail = (m) => Object.assign(new Error(m), { friendly: true });
const ZAHL = { ein: 1, eins: 1, eine: 1, einer: 1, zwei: 2, drei: 3, vier: 4, "fünf": 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, "zwölf": 12, "fünfzehn": 15, zwanzig: 20, einundzwanzig: 21, zweiundzwanzig: 22, dreiundzwanzig: 23, "dreißig": 30, "fünfundvierzig": 45 };
export const jetzt = (d = new Date()) => ({ date: d.toLocaleDateString("sv-SE"), minutes: d.getHours() * 60 + d.getMinutes() });
const datumIn = (now, plus) => new Date(Date.parse(now.date + "T12:00:00Z") + plus * 86400000).toISOString().slice(0, 10);

// Liest aus „jeden Abend um halb acht“, „es dunkel wird“ oder „es draußen regnet“ den Auslöser. null = kein eigener Auslöser, dann zählt nur Gesagtes
// gesagt: der ganze Satz aus dem Gespräch. Steht darin nichts von „jeden“ oder „wenn“, gilt eine Uhrzeit nur einmal
export function lesen(wenn, gesagt, satz, now = jetzt()) {
    let t = ` ${String(wenn || "").toLowerCase().replace(/[„“"!?;,]+/g, " ").replace(/\s+/g, " ").trim()} `;
    const G = "(?![a-zäöüß])", A = "(?:^|[^a-zäöüß])", hat = (w) => new RegExp(`${A}(?:${w})${G}`).test(t), Z = Object.keys(ZAHL).sort((a, b) => b.length - a.length).join("|"), zahl = (x) => /^\d+$/.test(x) ? Number(x) : ZAHL[x];
    if (t.length < 5 || hat("sage?|sagst|sagt|sagen|rufe?|rufen|frage?|fragen|erzähle?")  && !satz) return null;
    if (hat("ich|wir|jemand|du|man") && !satz || /(?:^|[^a-zäöüß])(?:wenn|sobald|falls) (?:ich|wir|jemand|du|man)(?![a-zäöüß])/.test(t)) return null;
    const a = {};
    // Datum und Tage
    const monate = "januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember".split("|");
    let m = t.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) { a.datum = m[0]; t = t.replace(m[0], " "); }
    else if ((m = t.match(new RegExp(`${A}(\\d{1,2})\\. ?(?:(\\d{1,2})\\.(\\d{4})?|(${monate.join("|")})${G}(?: (\\d{4}))?)`)))) {
        const mo = m[2] ? Number(m[2]) : monate.indexOf(m[4]) + 1, tag = Number(m[1]), jahr = m[3] || m[5];
        if (mo < 1 || mo > 12 || tag < 1 || tag > 31) return null;
        const s = `-${String(mo).padStart(2, "0")}-${String(tag).padStart(2, "0")}`, j = Number(now.date.slice(0, 4));
        a.datum = jahr ? jahr + s : j + s >= now.date ? j + s : (j + 1) + s;
        t = t.replace(m[0], " ");
    }
    const tage = TAGE.map((n, i) => new RegExp(`${A}${n}(?:s|${["früh", "morgen", "mittag", "nachmittag", "abend", "nacht"].join("|")})?${G}`).test(t) || (i === 6 && hat("sonnabends?")) ? i : -1).filter(i => i >= 0);
    if (hat("werktags?|werktagen|wochentags|arbeitstags?|arbeitstagen|unter der woche")) tage.push(1, 2, 3, 4, 5);
    if (hat("wochenendes?|wochenenden")) tage.push(0, 6);
    if (tage.length) a.tage = [...new Set(tage)].sort();
    const abend = /abend/.test(t), mittagN = /nachmittag/.test(t), nacht = hat("nachts?|in der nacht");
    if (hat("übermorgen")) a.datum = datumIn(now, 2);
    else if (/(?:^|[^a-zäöüß])morgen(?![a-zäöüß])/.test(t.replace(/(?:jeden|jedem|am|guten|heute) morgen(?![a-zäöüß])/g, " "))) a.datum = datumIn(now, 1);
    else if (hat("heute")) a.datum = now.date;

    // Wetter zuerst herauslesen, damit „unter 5 Grad“ keine Uhrzeit wird
    const w = {};
    m = t.match(new RegExp(`${A}(kälter als|unter|weniger als|wärmer als|heißer als|über|mehr als) (minus )?(-?\\d{1,2}|${Z}|null) grad`));
    if (m) { const n = m[3] === "null" ? 0 : zahl(m[3].replace("-", "")); Object.assign(w, { art: /^(?:kälter|unter|weniger)/.test(m[1]) ? "kalt" : "warm", grad: m[2] || /^-/.test(m[3]) ? -n : n }); t = t.replace(m[0], " "); }
    else if (hat("friert|frost|frostig|gefriert")) Object.assign(w, { art: "kalt", grad: 0 });
    else if (hat("gewitter\\w*|gewittert|blitzt|donnert")) w.art = "gewitter";
    else if (hat("schneit|schnee|schneien|schneefall")) w.art = "schnee";
    else if (hat("regnet|regen|regnen|regnerisch")) w.art = "regen";
    else if (hat("stürmt|sturm|stürmisch|stürmen")) w.art = "sturm";
    if (w.art && hat("nicht|kein\\w*|aufhört|aufgehört|vorbei")) w.nicht = true;

    // In zehn Minuten, in einer halben Stunde
    m = t.match(new RegExp(`${A}in (?:(\\d{1,3}|${Z}) (minuten?|stunden?)|(einer halben stunde))${G}`));
    if (m) {
        const min = m[3] ? 30 : zahl(m[1]) * (/^stunde/.test(m[2]) ? 60 : 1), z = now.minutes + min;
        return { art: "zeit", um: z % 1440, datum: datumIn(now, Math.floor(z / 1440)), einmal: true };
    }
    // Sonnenstand
    const dunkel = hat("dunkel|dunkelt|dämmert"), hell = hat("hell"), unter = hat("sonnenuntergang\\w*") || (hat("sonne") && hat("untergeht|unter")), auf = hat("sonnenaufgang\\w*") || (hat("sonne") && hat("aufgeht|auf"));
    if (dunkel || hell || unter || auf) {
        m = t.match(new RegExp(`${A}(?:(\\d{1,3}|${Z}) (minuten?|stunden?)|((?:eine )?halbe stunde)) (vor|nach|bevor|nachdem)${G}`));
        const min = m ? (m[3] ? 30 : zahl(m[1]) * (/^stunde/.test(m[2]) ? 60 : 1)) * (/^(?:vor|bevor)$/.test(m[4]) ? -1 : 1) : dunkel ? 20 : hell ? -15 : 0;
        Object.assign(a, { art: "sonne", was: dunkel || unter ? "unter" : "auf", plus: Math.max(-180, Math.min(180, min)) });
    } else {
        // Uhrzeit
        let h = null, mi = 0;
        const S = `(\\d{1,2}|${Z})`, T = (re) => (m = t.match(new RegExp(A + re + G)));
        if (T("(\\d{1,2})[:.](\\d{2})")) { h = Number(m[1]); mi = Number(m[2]); }
        else if (T(`halb ${S}`)) { h = zahl(m[1]) - 1; mi = 30; }
        else if (T(`viertel (vor|nach) ${S}`)) { h = zahl(m[2]) - (m[1] === "vor" ? 1 : 0); mi = m[1] === "vor" ? 45 : 15; }
        else if (T(`(?:dreiviertel|drei viertel) ${S}`)) { h = zahl(m[1]) - 1; mi = 45; }
        else if (T(`(\\d{1,3}|${Z}) (?:minuten )?(vor|nach) ${S}`) && zahl(m[1]) < 60) { const d = zahl(m[1]); h = zahl(m[3]) - (m[2] === "vor" ? 1 : 0); mi = m[2] === "vor" ? 60 - d : d; }
        else if (T(`${S} uhr(?: ${S})?`)) { h = zahl(m[1]); mi = m[2] ? zahl(m[2]) : 0; }
        else if (T(`um ${S}`)) h = zahl(m[1]);
        else if (hat("mitternacht")) h = 0;
        else if (hat("mittags?") && !w.art) h = 12;
        if (h !== null) {
            if (h < 0) h += 12;
            if (h > 24 || mi > 59) return null;
            if (h === 12 && (abend || nacht)) h = 0;
            else if (h < 12 && (abend && h >= 4 || mittagN || nacht && h >= 8 || hat("mittags") && h < 4)) h += 12;
            Object.assign(a, { art: "zeit", um: (h % 24) * 60 + mi });
        }
    }
    if (!a.art) {
        // Nur Wetter. „Morgen regnet es“ ist eine Vorhersage und kein Auslöser
        if (!w.art || a.datum) return null;
        return Object.assign({ art: "wetter", wetter: w }, a.tage ? { tage: a.tage } : {});
    }
    if (w.art) a.wetter = w;
    if (a.datum) { delete a.tage; a.einmal = true; }
    else if (gesagt && !a.tage && a.art === "zeit" && !/(?:^|[^a-zäöüß])(?:wenn|sobald|falls|jede\w*|täglich|immer|ab jetzt|ab sofort|künftig|abends|morgens|mittags|nachts|nachmittags|vormittags|alle\w*)(?![a-zäöüß])/i.test(gesagt)) { a.datum = datumIn(now, a.um > now.minutes ? 0 : 1); a.einmal = true; }
    if (a.einmal && (a.datum < now.date || a.datum === now.date && a.art === "zeit" && a.um <= now.minutes)) return { vorbei: true };
    return a;
}

export function wannText(a, now = jetzt()) {
    if (!a) return "";
    const uhr = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")} Uhr`, T = TAGE, tg = (a.tage || []).join();
    const wann = a.datum ? a.datum === now.date ? "einmal heute" : a.datum === datumIn(now, 1) ? "einmal morgen" : `einmal am ${new Date(a.datum + "T12:00:00Z").toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`
        : !tg ? "jeden Tag" : tg === "1,2,3,4,5" ? "Montag bis Freitag" : tg === "0,6" ? "am Wochenende" : "jeden " + a.tage.slice().sort((x, y) => (x || 7) - (y || 7)).map(i => T[i][0].toUpperCase() + T[i].slice(1)).join(" und ");
    const w = a.wetter, wt = !w ? "" : w.art === "kalt" ? `es draußen ${w.nicht ? "nicht mehr " : ""}kälter als ${w.grad} Grad ist` : w.art === "warm" ? `es draußen ${w.nicht ? "nicht mehr " : ""}wärmer als ${w.grad} Grad ist`
        : ({ regen: ["es regnet", "es nicht mehr regnet"], schnee: ["es schneit", "es nicht mehr schneit"], gewitter: ["es gewittert", "das Gewitter vorbei ist"], sturm: ["es stürmt", "es nicht mehr stürmt"] }[w.art] || ["", ""])[w.nicht ? 1 : 0];
    if (a.art === "wetter") return `sobald ${wt}${tg ? `, ${wann}` : ""}`;
    const s = a.art === "zeit" ? `um ${uhr(a.um)}` : `${a.plus ? `${Math.abs(a.plus)} Minuten ${a.plus < 0 ? "vor" : "nach"}` : "bei"} Sonnen${a.was === "unter" ? "untergang" : "aufgang"}`;
    return `${wann} ${s}${wt ? `, wenn ${wt}` : ""}`;
}

// Auf- und Untergang hier, selbst gerechnet: braucht kein Internet. Rückgabe: Minuten seit Mitternacht, null in Polargebieten
export function sonne(datum, was, ort) {
    const o = ort || {}, lat = Number(o.lat), lon = Number(o.lon), r = Math.PI / 180;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    const tag = Date.parse(datum + "T12:00:00Z") / 86400000 + 2440587.5, n = Math.round(tag - 2451545 + lon / 360), J = n - lon / 360, M = (357.5291 + 0.98560028 * J) % 360;
    const C = 1.9148 * Math.sin(M * r) + 0.02 * Math.sin(2 * M * r) + 0.0003 * Math.sin(3 * M * r), L = (M + C + 282.9372) % 360, mittag = 2451545 + J + 0.0053 * Math.sin(M * r) - 0.0069 * Math.sin(2 * L * r);
    const d = Math.asin(Math.sin(L * r) * Math.sin(23.44 * r)), c = (Math.sin(-0.833 * r) - Math.sin(lat * r) * Math.sin(d)) / (Math.cos(lat * r) * Math.cos(d));
    if (Math.abs(c) > 1) return null;
    const wann = new Date((mittag + (was === "auf" ? -1 : 1) * Math.acos(c) / r / 360 - 2440587.5) * 86400000);
    return wann.getHours() * 60 + wann.getMinutes();
}

// true, false oder null (unklar). war: bisheriger Zustand, damit es um die Grenze herum nicht flattert
export function wetterGilt(w, c, war) {
    if (!c) return null;
    const code = Number(c.weather_code), an = w.nicht ? war === false : war === true;
    const ist = w.art === "kalt" ? c.temperature_2m < w.grad + (an ? 1 : 0) : w.art === "warm" ? c.temperature_2m > w.grad - (an ? 1 : 0)
        : w.art === "regen" ? Number(c.rain || 0) + Number(c.showers || 0) > 0 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95
        : w.art === "schnee" ? Number(c.snowfall || 0) > 0 || (code >= 71 && code <= 77) || code === 85 || code === 86
        : w.art === "gewitter" ? code >= 95 : Number(c.wind_gusts_10m || 0) >= (an ? 50 : 62);
    return w.nicht ? !ist : ist;
}

// „Spiel ruhige Musik“, „Musik aus“ und „zeig das Wetter“ gehen ohne KI. Alles andere: null
export function einfach(then) {
    const out = [];
    for (const teil of String(then || "").split(/\s*[,;.!]+\s*|\s+(?:und|dann)\s+/i).map((x) => x.trim()).filter(Boolean)) {
        const m = teil.match(/^spiele?\s+(?:(?:bitte|mal|uns|mir|dann|etwas)\s+)*(.{3,100})$/i), z = teil.match(/^(?:zeige?|blende?)\s+(?:(?:bitte|mal|uns|mir|dann|das|die|den|meine)\s+)*(wetter|termine|nachrichten|abfahrten)(?:\s+(?:an|ein))?$/i);
        if (/^(?:(?:mache?|schalte?|stelle?)\s+)?(?:die\s+)?musik\s+aus(?:schalten|machen)?$/i.test(teil)) out.push(["musik_aus", ""]);
        else if (m && !/(?:^|[^a-zäöüß])(?:quiz|spiel|letzte\w*)(?![a-zäöüß])/i.test(m[1])) out.push([/(?:^|\s)radio(?:\s|$)/i.test(m[1]) ? "radio" : "musik", m[1].replace(/^radio\s+/i, "")]);
        else if (z) out.push(["zeigen", z[1].toLowerCase()]);
        else return null;
    }
    return out.length ? out : null;
}

// „Wenn es dunkel wird: spiel Klavier“, aber „Jeden Abend um acht: spiel Jazz“
export const satz = (r) => (r.auto && r.auto.art === "zeit" ? r.wenn[0].toUpperCase() + r.wenn.slice(1) : `Wenn ${r.wenn}`) + `: ${r.text}`;

export class Regeln {
    // tools: { ort() → { lat, lon } oder null, stand() was dieses Gerät sich dazu gemerkt hat, merke(stand), save(), act(art, text), own(auftrag) lässt die KI handeln, frei() ob gerade Ruhe ist, notiz(text), wetter(ort) }
    constructor(state, tools) { Object.assign(this, { state, busy: false, luft: null }, tools); }
    get list() { return this.state.data.regeln; }

    // Liefert die Regel und ob sie von selbst auslöst
    add(wenn, dann, gesagt) {
        const w = clean(wenn, 160).replace(/^(?:immer\s+)?(?:wenn|sobald|falls)\s+/i, "").replace(/[,.\s]+$/, ""), d = clean(dann, 300);
        if (w.length < 3 || d.length < 3) throw fail("Ich brauche beides: wann es gilt und was ich dann tun soll.");
        const a = lesen(w, gesagt || (/^(?:wenn|sobald|falls)\s/i.test(clean(wenn, 160)) ? wenn : ""));
        if (a && a.vorbei) throw fail("Dieser Zeitpunkt ist schon vorbei.");
        const old = this.list.find((r) => r.wenn.toLowerCase() === w.toLowerCase() && r.text.toLowerCase() === d.toLowerCase()); if (old) return old;
        if (this.list.length >= 60) throw fail("Mehr als 60 kann ich mir nicht merken. Lösche erst etwas.");
        const r = entry("regeln", { id: id(), at: new Date().toISOString(), text: d, wenn: w, an: true, auto: a }); this.list.push(r); return r;
    }
    toggle(r) { Object.assign(r, { an: !r.an, neu: new Date().toISOString() }); }
    drop(r) { remove(this.state.data, "regeln", r.id); }
    find(text) { const w = clean(text, 200).toLowerCase().split(/[^a-zäöüß0-9]+/).filter((x) => x.length > 2), hit = this.list.map((r) => [r, w.filter((x) => `${r.wenn} ${r.text}`.toLowerCase().includes(x)).length]).sort((a, b) => b[1] - a[1])[0]; return hit && hit[1] > 0 && hit[1] >= w.length / 2 ? hit[0] : null; }
    // Was im Gespräch gilt
    lines() { const l = this.list.filter((r) => r.an); return l.length ? ["", "DAS HAT DIR DEIN MENSCH BEIGEBRACHT (halte dich daran, wenn der Moment da ist. Was von selbst auslöst, tust du nicht zusätzlich)", ...l.slice(-40).map((r) => (r.auto ? `- von selbst ${wannText(r.auto)}: ${r.text}` : `- Wenn ${r.wenn}: ${r.text}`)), ""] : []; }
    braucht(r) { return r.auto && (r.auto.art === "sonne" || r.auto.wetter) && !this.ort() ? "Dafür brauche ich deinen Ort. Schalte unter „Mehr“ das Wetter ein." : ""; }

    async wetterJetzt() {
        if (this.luft && Date.now() - this.luft.at < 600000) return this.luft.w;
        const o = this.ort(); if (!o) return null; let c = null;
        try { c = await this.wetter(o); } catch (e) { /* lieber nichts tun als raten, in zwei Minuten noch einmal */ }
        this.luft = { at: Date.now() - (c ? 0 : 480000), w: c && typeof c.temperature_2m === "number" ? c : null }; return this.luft.w;
    }

    async tick(d = new Date()) {
        const l = this.list.filter((r) => r.an && r.auto); if (this.busy || !l.length) return [];
        this.busy = true;
        try {
            const now = jetzt(d), tag = d.getDay(), s = this.stand(), due = []; let neu = false, weg = false;
            for (const r of l) {
                const a = r.auto, m = s[r.id] || (s[r.id] = {});
                if (a.art === "wetter") {
                    const g = wetterGilt(a.wetter, await this.wetterJetzt(), m.war); if (g === null || g === m.war) continue;
                    const erst = m.war === undefined; m.war = g; neu = true;
                    // Beim Einrichten nur merken, wie es gerade ist. Danach zählt der Wechsel, höchstens alle drei Stunden
                    if (g && !erst && (!a.tage || a.tage.includes(tag)) && !(d - (m.at || 0) < 10800000)) due.push(r);
                    continue;
                }
                const rise = a.art === "sonne" ? sonne(now.date, a.was, this.ort()) : 0, um = a.art === "zeit" ? a.um : rise === null ? null : rise + a.plus;
                // Vergangenes „einmal“ aufräumen, etwa wenn Artemis zu war
                if (a.einmal && (a.datum < now.date || (a.datum === now.date && um !== null && now.minutes > um + 5))) { this.drop(r); delete s[r.id]; this.notiz(`„${r.text}“ habe ich verpasst, weil ich nicht offen war.`); neu = weg = true; continue; }
                if (um === null || now.minutes < um || now.minutes > um + 4 || m.tag === now.date || (a.datum && a.datum !== now.date) || (a.tage && !a.tage.includes(tag))) continue;
                const seit = new Date(r.at), da = seit.toLocaleDateString("sv-SE") === now.date ? now.minutes - Math.round((d - seit) / 60000) : -1; if (da > um) continue;
                if (a.wetter) { const g = wetterGilt(a.wetter, await this.wetterJetzt()); if (g === null) continue; if (!g) { m.tag = now.date; neu = true; continue; } }
                m.tag = now.date; neu = true; due.push(r);
            }
            for (const k of Object.keys(s)) if (!this.list.some((r) => r.id === k)) { delete s[k]; neu = true; }
            for (const r of due) { s[r.id].at = Number(d); if (r.auto.einmal) { this.drop(r); weg = true; } }
            if (neu) await this.merke(s); if (weg) await this.save();
            // Nicht darauf warten, sonst verpasst die nächste Regel ihren Moment
            for (const r of due) this.tun(r).catch((e) => this.notiz(e.friendly ? e.message : "Eine Regel hat nicht geklappt."));
            return due;
        } finally { this.busy = false; }
    }

    async tun(r) {
        const l = einfach(r.text);
        if (l) { const t = []; for (const [k, x] of l) t.push(await this.act(k, x)); this.notiz(`${r.auto ? wannText(r.auto) : r.wenn}: ${t.join(", ")}`); return; }
        // Nicht mitten ins Gespräch platzen, höchstens zehn Minuten warten
        for (let i = 0; i < 300 && !this.frei(); i++) await new Promise((ok) => setTimeout(ok, this.wartet || 2000));
        const m = this.frei() && await this.own(`Dein Mensch hat dir beigebracht: „${satz(r)}“. Der Moment ist jetzt gekommen${r.auto ? ` (${wannText(r.auto)})` : ""}. Tu genau das. Was du nicht kannst, sag ehrlich.`);
        if (!m) throw fail(`„${r.text}“ hat gerade nicht geklappt.`);
    }
}
