// Der eigene Antrieb: Artemis meldet sich beim Öffnen und setzt um, was ihm beim Nachdenken einfällt. Alles einzeln abschaltbar.
const HOUR = 3600000, GAP = 20 * 60000;
export const RIGHTS = { melden: "Sich beim Öffnen melden", nachsehen: "Im Internet und im Fahrplan nachsehen", musik: "Radio anmachen", aussehen: "Sein Aussehen ändern", kamera: "Durch die Kamera sehen" };
const SKILLS = { nachsehen: ["suche", "nachrichten", "abfahrten", "verbindung"], musik: ["radio"], aussehen: ["design"], kamera: ["sehen"] };
export const will = (raw) => { const o = raw && typeof raw === "object" ? raw : {}, r = { an: o.an !== false, proTag: [3, 8, 15, 30].includes(o.proTag) ? o.proTag : 8 }; for (const k in RIGHTS) r[k] = k === "kamera" ? o[k] === true : o[k] !== false; return r; };
export class Will {
    // tools: { chat, get() Geräteangaben, set(teil), free() ob gerade Zeit ist, playing(), done(nachricht) }
    constructor(tools) { Object.assign(this, tools, { last: 0 }); }
    get cfg() { return will(this.get().eigen); }
    get today() { const t = new Date().toLocaleDateString("sv-SE"), h = this.get().eigenHeute; return h && h.tag === t ? h : { tag: t, n: 0 }; }
    skills() { const c = this.cfg; return ["zeigen", ...Object.keys(SKILLS).filter((k) => c[k] && !(k === "musik" && this.playing())).flatMap((k) => SKILLS[k])]; }
    ready() { return this.cfg.an && this.free() && this.today.n < this.cfg.proTag && Date.now() - this.before > GAP; }
    // Auch über einen Neustart hinweg, sonst käme es bei jedem Öffnen wieder
    get before() { return Math.max(this.last, Number((this.get().eigenHeute || {}).at) || 0); }
    async act(why) {
        if (!this.ready()) return null;
        this.last = Date.now(); const h = this.today; await this.set({ eigenHeute: { tag: h.tag, n: h.n + 1, at: this.last } });
        const m = await this.chat.own(why, this.skills()); if (m) this.done(m); return m;
    }
    // Beim Öffnen, aber nicht, wenn ihr gerade erst gesprochen habt
    greet() {
        const m = this.chat.log.at(-1), ago = m ? Date.now() - Date.parse(m.at) : 0; if (!this.cfg.melden || (m && ago < 3 * HOUR) || Date.now() - this.before < 3 * HOUR) return null;
        return this.act(`Dein Mensch hat dich gerade geöffnet. ${m ? `Zuletzt habt ihr vor ${ago < 48 * HOUR ? Math.round(ago / HOUR) + " Stunden" : Math.round(ago / HOUR / 24) + " Tagen"} gesprochen.` : "Ihr habt noch nie gesprochen."} Sieh auf Uhrzeit, Ort, Wetter, Termine, fällige Aufgaben und eure letzten Themen: Was hilft jetzt oder macht Freude? Steht bald ein Termin mit Ort an, sieh den Weg dorthin nach.`);
    }
    follow(thought, wish) { return this.act(`Du hast gerade gedacht: „${thought}“ Danach wolltest du: „${wish}“ Setz das jetzt um, wenn es zu Uhrzeit und Lage passt.`); }
}
