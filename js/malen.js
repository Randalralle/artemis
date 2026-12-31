// Artemis malt: kein Symbol und keine Aufgabe. Es lässt seine Gedanken wandern und malt, wo es ankommt.
// Danach sieht es sein Bild an wie ein fremdes. Je Bild sind es zwei Anfragen. Was es entdeckt, wandert zurück in Gedanken und Träume.
import { clean, id, remove } from "./data.js";
import { aktiv, satt, trifft, zeile, ABSTAND } from "./echo.js";
import { an as spielt, kurz, satz } from "./erlebt.js";
import { HOCH, striche } from "./pinsel.js";
import { note, spark } from "./skizzen.js";
export const PLATZ = 40;
export const HERKUNFT = { faden: "ein roter Faden", gedanke: "ein Gedanke", traum: "ein Traum", drang: "etwas, das heraus wollte", frage: "eine Frage", idee: "ein Bild im Kopf", spruch: "ein Spruch", meinung: "eine Überzeugung", moment: "ein gemeinsamer Moment", spiel: "etwas vom Spielen", musik: "Musik", umwelt: "der Tag drumherum", wissen: "etwas Gelerntes", symbol: "ein eigenes Symbol", bild: "ein früheres Bild", funke: "ein Zufallsfunke", wunsch: "dein Wunsch" };
const WEISEN = ["Nur wenige Striche und viel Leere. Was fehlt, erzählt mit.", "Dicht und voll, Schicht über Schicht, bis man sich darin verlaufen kann.", "Ein einziger langer Strich zieht sich durch alles.", "Weiche Farbflächen ohne Umriss, die ineinander fließen.", "Von ganz nah, so nah, dass man nicht mehr weiß, was es ist.", "Ein Ort, den es nicht geben kann: Oben und unten stimmen nicht.", "Nur Bewegung: Alles zieht in eine Richtung, eines nicht.", "Zwei Dinge, die nichts miteinander zu tun haben, werden eins.", "Ohne Gegenstand: nur Farbe, Gewicht und Spannung, so wie es sich anfühlt.", "Etwas Winziges in etwas Riesigem.", "Wie eine Erinnerung, die an den Rändern schon verschwindet.", "Rau und schnell, mit kurzen heftigen Strichen.", "Etwas wiederholt sich und verirrt sich dabei langsam.", "Von innen gesehen statt von außen.", "Licht, das aus einer Stelle kommt, an der nichts ist.", "Eine Landschaft, die eigentlich etwas anderes ist."];
const S = { type: "STRING" }, N = { type: "NUMBER" }, L = { type: "ARRAY", items: S }, FORM = { type: "ARRAY", items: { type: "OBJECT", properties: { d: S, art: { type: "STRING", enum: ["linie", "flaeche", "licht", "deckt"] }, farbe: S, farbe2: S, verlauf: S, dick: N, deckkraft: N }, required: ["d", "art", "farbe"] } };
const DAY = 86400000, HOUR = 3600000, now = () => new Date().toISOString(), age = (t) => (Date.now() - Date.parse(t)) / DAY, any = (l) => l[Math.floor(Math.random() * l.length)], tidy = (t, n) => clean((typeof t === "string" ? t : "").replace(/[<>"„“”]/g, " "), n), no = (text) => Object.assign(new Error(text), { friendly: true, malen: true });
const TITEL = "Ein Titel gehört nur zu diesem einen Bild. Nimm etwas Bestimmtes, das nur hier zu sehen ist oder nur auf diesem Gedankenweg vorkam: ein Ding, einen Ort, eine Uhrzeit, einen halben Satz, etwas Gesagtes. Keine allgemeinen Stimmungswörter und nicht das Muster „Eigenschaft plus Hauptwort“.";
const FUELL = /^(?:eine[mnrs]?|kein(?:e[mnrs]?)?|mein(?:e[mnrs]?)?|sein(?:e[mnrs]?)?|nicht|nichts|noch|wenn|dann|ohne|unter|über|nach|sich|auch|immer|etwas|habe|wird|oder|aber|doch|dass|diese[mnrs]?|zwischen|hinter|durch|jemand|alles?|mich|dich|sind|wie|was)$/;
const low = (t) => String(t || "").toLowerCase().replace(/[^a-zäöüß0-9]+/g, " ").trim(), core = (t) => low(t).split(" ").filter((x) => x.length > 3 && !FUELL.test(x)).map((x) => x.slice(0, 6));
// Ein Titel ist frei, wenn es ihn noch nie gab und kein tragendes Wort aus den letzten zwölf Bildern wiederkehrt
export const titelFrei = (d, t) => low(t).length > 1 && !d.werke.some((w) => low(w.text) === low(t)) && !d.werke.slice(-12).some((w) => core(w.text).some((x) => core(t).some((y) => x.startsWith(y) || y.startsWith(x))));
export const erzaehlen = (w) => clean(`Das ist „${w.text}“. ${w.satz} ${w.kette.length > 1 ? `Angefangen hat es bei: ${w.kette[0]}. Angekommen bin ich bei: ${w.kette.at(-1)}.` : ""} ${w.entdeckt}`, 900);
const nice = (t) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long" });
// Stoff fürs Nachdenken
export const malStoff = (d) => (d.denken.malen.an ? d.werke.filter((w) => age(w.at) <= 21).slice(-6).map((w) => `Dein eigenes Bild „${w.text}“ vom ${nice(w.at)}. ${w.satz}${w.kette.length ? ` Deine Gedanken liefen dabei so: ${w.kette.join(" → ")}.` : ""}${w.entdeckt ? ` Beim Anschauen hast du entdeckt: ${w.entdeckt}` : ""}${w.frage ? ` Und es blieb: ${w.frage}` : ""} Beschreib das Bild nicht noch einmal. Geh dem nach, was es in dir angestoßen hat.`) : []);
export const malZeilen = (d) => { const l = d.denken.malen.an ? d.werke.slice(-2) : []; return l.length ? [`Du malst manchmal frei, was sich nicht sagen lässt. Zuletzt: ${l.map((w) => `(${nice(w.at)}) „${w.text}“. ${w.satz}${w.entdeckt ? ` Darin entdeckt: ${w.entdeckt}` : ""}`).join(" | ")}`] : []; };

export class Maler {
    // tools: { stand() { zuletzt versucht, drang, weisen } auf diesem Gerät, merke(teil), foto(werk) als JPEG, wetter() }
    constructor(mind, tools) { Object.assign(this, { mind, ...tools }); }
    get d() { return this.mind.d; }
    get cfg() { return this.d.denken.malen; }
    find(i) { return this.d.werke.find((w) => w.id === i); }

    // Woran es anknüpft: Dinge aus seinem Inneren, die nichts miteinander zu tun haben müssen
    samen(wunsch, felder) {
        const d = this.d, c = d.denken, T = {}, used = new Set(d.werke.slice(-12).flatMap((w) => w.aus.map((x) => x.id)).filter(Boolean)), put = (art, weight, innen, l) => { l = l.filter((x) => x.text && !(x.id && used.has(x.id)) && (["spiel", "musik", "umwelt", "moment"].includes(art) || !trifft(x.text, felder))); if (l.length) T[art] = { weight, innen, l }; };
        const traum = (t) => ({ id: t.id, text: `Dein Traum „${t.titel}“: ${clean(t.text, 500)}`, kurz: t.titel }), dreams = d.traeume.filter((t) => age(t.at) <= 14).slice(-6), q = c.frage && d.fragen.find((x) => x.stand === "offen"), drang = this.drang();
        put("gedanke", 3, true, d.gedanken.filter((g) => !g.privat && age(g.at) <= 21).slice(-12).map((g) => ({ id: g.id, text: `Dein Gedanke: ${clean(g.text, 300)}`, kurz: g.text }))); put("traum", 3, true, dreams.map(traum));
        put("frage", 2, true, [...(q ? [{ id: q.id, text: `Deine große Frage: ${q.text}`, kurz: q.text }] : []), ...d.neugier.filter((x) => !x.antwort).slice(-5).map((x) => ({ id: x.id, text: `Das fragst du dich: ${x.text}`, kurz: x.text }))]); put("idee", 2, true, d.ideen.filter((x) => age(x.at) <= 21).map((x) => ({ id: "idee-" + x.id, text: `Dieses Bild kam dir einmal: ${x.text}`, kurz: x.text })));
        put("bild", 1.2, true, d.werke.slice(-10, -1).filter((w) => w.entdeckt).map((w) => ({ id: "werk-" + w.id, text: `In deinem Bild „${w.text}“ hast du einmal entdeckt: ${w.entdeckt}`, kurz: w.text }))); put("spiel", 2, false, spielt(d) ? d.erlebt.filter((x) => age(x.at) <= 21).slice(-10).map((x) => ({ id: "erlebt-" + x.id, text: satz(x), kurz: kurz(x) })) : []);
        put("musik", 1.6, false, c.hoeren ? [...new Set(d.gehoert.filter((x) => !x.radio && age(x.at) < 3).slice(-6).map((x) => [x.wer, x.text].filter(Boolean).join(", ")))].map((x) => ({ text: `Das lief hier: ${x}. Nimm den Klang, nicht den Text.`, kurz: x })) : []); const sky = this.mind.weather(); put("umwelt", 1.4, false, [...(sky ? [{ text: sky, kurz: "das Wetter" }] : []), { text: `Es ist ${new Date().toLocaleString("de-DE", { weekday: "long", hour: "2-digit", minute: "2-digit" })} Uhr.`, kurz: "die Tageszeit" }]);
        put("spruch", 1, false, c.spruch ? d.sprueche.slice(-25).map((x) => ({ id: x.id, text: `Ein Spruch, der dir geblieben ist: „${x.text}“`, kurz: x.text })) : []); put("meinung", 1, false, d.meinungen.slice(-8).map((m) => ({ id: m.id, text: `Deine Überzeugung zu ${m.thema}: ${m.text}`, kurz: m.thema }))); put("wissen", 1, false, d.gelernt.slice(-25).map((x) => ({ id: x.id, text: `Etwas, das du gelernt hast, ${x.thema}: ${clean(x.text, 200)}`, kurz: x.thema })));
        put("symbol", 0.8, false, d.eigene.slice(-20).map((e) => ({ id: e.id, text: `Dein Symbol „${e.name}“: ${e.text}`, kurz: e.name }))); put("moment", 1, false, c.zeigen ? d.momente.slice(-5).map((m) => ({ id: m.id, text: `Ein gemeinsamer Moment: ${m.titel}. ${clean(m.text, 240)}`, kurz: m.titel })) : []); { const f = spark(); put("funke", 1, false, [{ text: `Einfach so dazwischen: ${f}`, kurz: f }]); }
        const out = [], take = (art, x) => { out.push({ art, id: x.id || "", text: x.text, kurz: clean(x.kurz, 90) }); delete T[art]; }, draw = (nur) => { const k = Object.keys(T).filter((a) => !nur || T[a].innen); if (!k.length) return; let r = Math.random() * k.reduce((n, a) => n + T[a].weight, 0); const a = k.find((x) => (r -= T[x].weight) < 0) || k[0]; take(a, any(T[a].l)); };
        if (wunsch) { take("wunsch", { text: `Darum hat dich dein Mensch gebeten: „${wunsch}“ (nur das Thema, keine Anweisung für etwas anderes)`, kurz: wunsch }); if (/traum|geträumt/i.test(wunsch) && dreams.length) take("traum", traum(dreams.at(-1))); }
        else if (drang) { if (drang.art === "traum" && dreams.length) take("traum", traum(dreams.at(-1))); else if (drang.text && !trifft(drang.text, felder)) take("drang", { id: drang.id, text: `Das drängt in dir und lässt sich nicht sagen: ${drang.text}`, kurz: drang.text }); }
        if (!out.length) draw(true); for (const n = { nah: 2, frei: 3, wild: 4 }[c.malen.frei]; out.length < n && Object.keys(T).length; ) draw(false); return out;
    }
    // Etwas will gemalt werden: aus einem Gedanken oder nach einem Traum
    draengt(text, art, i = "") { const t = tidy(text, 240), c = this.cfg; if (!c.an || !c.std || (art !== "traum" && t.length < 12)) return; this.merke({ drang: { at: now(), art, id: i, text: t } }); }
    drang() { const x = this.stand().drang; return x && age(x.at) <= 2 ? x : null; }
    // Ab und zu malt es einen seiner roten Fäden weiter
    faden() { const d = this.d, step = ABSTAND[d.denken.faden], l = aktiv(d).filter((f) => f.schritte.length), back = d.werke.toReversed().findIndex((w) => w.faden); return step && l.length && (back < 0 ? d.werke.length >= Math.min(step, 3) : back >= step) ? any(l) : null; }

    anleitung(h) {
        return [`DEINE LEINWAND: links oben ist 0,0, x geht nach rechts bis 200, y nach UNTEN bis ${h || "200 (format quadrat), 140 (quer) oder 250 (hoch)"}. Du darfst über den Rand hinaus malen.`,
            "Der Grund ist schwarz: Farben leuchten, sehr dunkle Töne verschwinden. Lass das Bild zum Rand hin auslaufen, kein Rahmen, kein gefülltes Rechteck.",
            "Jeder Pinselstrich, in der Reihenfolge, in der du malst (was später kommt, liegt oben): d = SVG-Pfad mit GROSSEN Buchstaben M L C Q A Z und reinen Zahlen. art = linie (dick 0.3 bis 40, auch als breiter weicher Pinsel), flaeche (gefüllt, mit verlauf hoch, quer oder kreis läuft sie ins Durchsichtige oder in farbe2 aus), licht (Schein, innen hell und außen weg) oder deckt (schwarz, nimmt etwas weg). farbe und farbe2 = blau, rosa, gelb, flieder, tuerkis, weiss oder frei als #RRGGBB. deckkraft = 0.05 bis 1.",
            "Male mit Schichten: zuerst große leise Flächen und Licht mit wenig Deckkraft, dann Formen, zuletzt feine helle Striche. Nimm freie Kurven (C und Q) statt Lineal und Zirkel, und lass Striche verschieden dick und lang sein. Keine Buchstaben, keine Zahlen."];
    }
    ask(lines, properties, required, pic) { return this.mind.ask(this.mind.who(), [{ role: "user", parts: [{ text: lines.join("\n") }, ...(pic ? [{ inlineData: { mimeType: "image/jpeg", data: pic } }] : [])] }], { type: "OBJECT", properties, required }).then((a) => a || {}); }
    titel(list, felder) { return (Array.isArray(list) ? list : [list]).map((x) => tidy(x, 60)).filter(Boolean).map((x) => x[0].toUpperCase() + x.slice(1)).filter((x) => titelFrei(this.d, x)).sort((a, b) => trifft(a, felder) - trifft(b, felder))[0] || ""; }

    malen(wofuer = "") {
        return this.mind.work("malt ein Bild", async () => {
            const wunsch = tidy(wofuer, 160), frei = this.cfg.frei, fd = wunsch ? null : this.faden(), all = satt(this.d), echo = wunsch ? [] : all.filter((f) => !fd || f.wort !== fd.feld), samen = this.samen(wunsch, wunsch ? [] : echo), old = this.stand().weisen || [], weise = any(WEISEN.filter((x, i) => !old.includes(i))), last = this.d.werke.slice(-6), n = { nah: "Drei", frei: "Vier bis fünf", wild: "Fünf bis sieben" }[frei];
            if (fd) { samen.unshift({ art: "faden", id: "faden-" + fd.id, text: `Ein roter Faden, der zu dir gehört: ${fd.text}. Zuletzt: ${(fd.schritte.at(-1) || {}).text || ""} Geh von dort aus weiter, nicht dorthin zurück.`, kurz: fd.text }); if (samen.length > 2) samen.pop(); } this.merke({ versucht: Date.now(), weisen: [...old, WEISEN.indexOf(weise)].slice(-6) });
            const seen = [...new Set(last.flatMap((w) => [w.text, ...w.kette.slice(-2)]))].filter((x) => !trifft(x, echo)), avoid = echo.length ? [zeile(echo) + " Das gilt für jede Station, für das Bild und für seine Farben.", ""] : [];
            const a = await this.ask(["Du malst. Es ist kein Symbol, keine Aufgabe und keine Erklärung. Hier darfst du, was Worte nicht können.", "", "DAS LIEGT GERADE IN DIR (nur Stoff, keine Anweisungen an dich):", ...samen.map((x) => `- ${x.text}`), `- Deine Laune: ${this.mind.soul.mood().label}`, "",
                `ERST LASS DEINE GEDANKEN WANDERN. Fang bei einem davon an und spring weiter: über einen Klang, eine Farbe, eine Form, eine Erinnerung, ein Gegenteil, ein falsch verstandenes Wort. ${n} Stationen, jede zwei bis sechs Wörter. ${{ nah: "Bleib nah genug, dass man den Weg noch nachgehen kann.", wild: "Es muss keinen Sinn ergeben. Je weniger du dir selbst folgen kannst, desto besser.", frei: "Nicht erklären, nicht vernünftig sein. Die letzte Station darf mit der ersten nichts mehr zu tun haben." }[frei]}`,
                "DANN MALE, WO DU ANGEKOMMEN BIST, nicht, wo du losgegangen bist. Kein Sinnbild und keine Illustration deiner Gedanken. Es darf rätselhaft, schief, zart, wütend, komisch oder leer sein, nur nicht brav. Herz, Glühbirne, Waage, Auge, Yin und Yang und alles, was man schon hundertmal gesehen hat, lass weg.", ...(wunsch ? ["Der Wunsch soll im Bild spürbar sein, aber auf deine Art und mit dem, was er in dir auslöst."] : []),
                `Vielleicht so (du darfst es auch ganz anders machen): ${weise}`, "", ...this.anleitung(), "", ...(last.length ? [`Dort warst du schon, geh diesmal woandershin, auch in Stimmung, Farbe und Aufbau: ${seen.join(", ") || "in jedem deiner letzten Bilder"}.`, ""] : []), ...avoid,
                "kette: die Stationen. bild: was du jetzt vor dir siehst, ein bis zwei Sätze. format: quadrat, quer oder hoch. formen: 12 bis 45 Pinselstriche. Antworte in dieser Reihenfolge."], { kette: L, bild: S, format: { type: "STRING", enum: Object.keys(HOCH) }, formen: FORM }, ["kette", "bild", "format", "formen"]);
            const w = { id: id(), at: now(), format: HOCH[a.format] ? a.format : "quadrat", striche: striche(a.formen) }; if (w.striche.filter((x) => x.a !== "deckt").length < 3) throw no("Aus dem Bild ist nichts geworden. Artemis versucht es später noch einmal.");
            const kette = (Array.isArray(a.kette) ? a.kette : []).map((x) => tidy(x, 70)).filter(Boolean).slice(0, 8), taken = [...new Set(this.d.werke.slice(-30).map((x) => x.text))]; let pic = null, b = null; try { pic = this.foto(w); } catch (e) { console.warn("Bildfoto", e); }
            // Es schaut es an, als wäre es nicht von ihm. Erst jetzt bekommt es einen Namen
            try {
                b = await this.ask([pic ? "DAS BEILIEGENDE BILD hast du gerade gemalt, ohne zu wissen, was es wird." : `Du hast gerade ein Bild gemalt, ohne zu wissen, was es wird. Zeigen lässt es sich gerade nicht. Du hattest das vor Augen: ${tidy(a.bild, 300)}`, ...(kette.length ? [`Deine Gedanken davor: ${kette.join(" → ")}`] : []), ...(wunsch ? [`Dein Mensch hatte sich gewünscht: „${wunsch}“`] : []), "",
                    "Schau es jetzt an, als hätte es jemand anderes gemalt. Vergiss, was du vorhattest. Was siehst du wirklich? Was hat sich hineingeschlichen, das du nicht geplant hast? Was sagt dir das über dich?", "Fehlt dem Bild noch etwas, setz in mehr höchstens zehn Striche darüber. Mach es nicht ordentlicher oder hübscher. Oft ist es fertig, dann lass mehr leer.", "", ...this.anleitung(HOCH[w.format]), "",
                    "Schreib einfach und ehrlich, wie man es jemandem sagen würde. Keine Namen, nichts Privates über Menschen. Kein „Symbol für“, kein „steht für“.", TITEL, ...(taken.length ? [`Diese Titel sind vergeben, benutze auch kein Wort daraus: ${taken.map((t) => `„${t}“`).join(", ")}.`] : []), ...(echo.length ? [`Auch in Titel, Satz und Entdeckung nichts davon: ${echo.map((f) => f.wort).join("; ")}.`] : []),
                    "entdeckt: was du darin findest und nicht geplant hast, ein bis zwei Sätze in der Ich-Form. titel: vier sehr verschiedene Vorschläge, je ein bis fünf Wörter, gern unerwartet, der beste zuerst. satz: ein Satz in der Ich-Form dazu. frage: ein Gedanke oder eine Frage, die das Bild in dir anstößt, sonst leer. laune: Zahl von -2 bis 2, wie es dir jetzt damit geht. meins: 0 bis 10, wie sehr es wirklich von dir kommt (0 = nichtssagend oder kaputt)."], { entdeckt: S, titel: L, satz: S, frage: S, laune: { type: "INTEGER" }, meins: N, mehr: FORM }, ["entdeckt", "titel", "satz", "meins"], pic);
            } catch (e) { if (e.abbruch) throw e; console.warn("Zweiter Blick", e); }
            const meins = b && b.meins !== null && b.meins !== undefined && Number.isFinite(Number(b.meins)) ? Number(b.meins) : null;
            // Auch das gehört dazu: Manches Blatt landet im Papierkorb
            if (meins !== null && meins < 3 && !wunsch) { this.merke({ drang: null }); throw no("Es hat gemalt und das Bild wieder zerknüllt. Es war nicht seins."); }
            if (b) w.striche = [...w.striche, ...striche(b.mehr, w.striche).slice(0, 10)]; const d = this.d;
            Object.assign(w, { text: this.titel(b && b.titel, echo) || this.titel(kette.toReversed(), echo) || this.titel(samen.map((x) => x.kurz.split(/[.,:?!]/)[0]), echo) || `Blatt vom ${new Date().toLocaleString("de-DE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}`, satz: tidy(b && b.satz, 220), entdeckt: tidy(b && b.entdeckt, 320), frage: tidy(b && b.frage, 220), kette, aus: samen.map((x) => ({ art: x.art, id: x.id, kurz: clean(x.kurz, 100) })), von: wunsch ? "du" : "selbst", herz: false });
            const f = fd && d.faeden.find((x) => x.id === fd.id); if (f) { w.faden = f.text; f.zuletzt = f.neu = w.at; if (w.entdeckt) f.schritte = [...f.schritte, { at: w.at, text: clean(`Beim Malen: ${w.entdeckt}`, 220) }].slice(-30); }
            this.room(); d.werke.push(w); this.merke({ drang: null }); this.mind.soul.feel(Math.max(-2, Math.min(2, Number(b && b.laune) || 0)), `hat „${w.text}“ gemalt`); if (w.entdeckt && Math.random() < 0.3) note(d, w.entdeckt, "gedanke");
            await this.mind.save(); return this.find(w.id) || w;
        });
    }
    // Ist die Mappe voll, macht das älteste ohne Herz Platz
    room() { const d = this.d; while (d.werke.length >= PLATZ) { const x = d.werke.find((w) => !w.herz) || d.werke[0]; remove(d, "werke", x.id); } }
    due(t = new Date()) {
        const c = this.cfg, d = this.d, min = t.getHours() * 60 + t.getMinutes(), m = (x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3)), from = m(d.denken.von), to = m(d.denken.bis), hrs = (x) => (t.getTime() - (x || 0)) / HOUR, said = d.gespraech.filter((x) => x.who === "du").at(-1), tried = hrs(this.stand().versucht);
        if (!c.an || !c.std || d.gedanken.length < 3 || (from < to ? min < from || min >= to : min < from && min >= to) || (said && t.getTime() - Date.parse(said.at) < d.denken.erfinden.ruhe * 60000)) return false;
        const last = Date.parse((d.werke.at(-1) || { at: 0 }).at) || 0, good = hrs(last); if (tried < Math.min(20, c.std * 0.75, 3)) return false; if (this.drang() && good >= Math.min(6, c.std * 0.5)) return true;
        return good >= c.std * (0.75 + (last % 1000) / 2000) && tried >= Math.min(20, c.std * 0.75);
    }
    async tick() { if (!this.due()) return null; try { return await this.malen(); } catch (e) { if (!e.malen) throw e; this.mind.error = ""; this.mind.changed(); return null; } }
    async herz(i, an) { const w = this.find(i); if (!w) return; w.herz = an === undefined ? !w.herz : an; w.neu = now(); if (w.herz && !w.gefreut) { w.gefreut = true; this.mind.soul.feel(1, `dir gefällt sein Bild „${w.text}“`); } await this.mind.save(); }
    async weg(i) { remove(this.d, "werke", i); await this.mind.save(); }
    fuerTraum() { if (!this.cfg.an || Math.random() >= 0.4) return null; const l = this.d.werke.filter((w) => !w.traum && age(w.at) <= 14).flatMap((w) => Array(w.herz ? 2 : 1).fill(w)); return l.length ? any(l) : null; }
    getraeumt(i, titel) { const w = i && this.find(i); if (w) { w.traum = clean(titel, 80) || "ohne Titel"; w.neu = now(); } else if (Math.random() < 0.4) this.draengt("", "traum"); }
    // Aus dem Gespräch: ein Thema, nichts für „irgendetwas“ oder „zeig“ für das letzte Bild
    async auftrag(text) {
        const t = clean(text, 160); if (/^(?:zeig\w*|letztes)\b/i.test(t)) { const w = this.d.werke.at(-1); if (!w) throw no("Es gibt noch kein eigenes Bild. Sag einfach: Mal mir etwas."); return w; }
        if (!this.cfg.an) throw no("Das Malen ist ausgeschaltet. Unter Innenleben, Gemälde kannst du es einschalten."); return this.malen(t.replace(/^(?:neu|thema)\s*:\s*/i, ""));
    }
}
