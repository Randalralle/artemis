// Menschlicher denken und träumen: jedes Mal ein anderer Blickwinkel, Gedanken dürfen offen bleiben,
// etwas lässt Artemis tagelang nicht los, und eigene Meinungen nimmt es auch einmal zurück. Alles läuft in den Gedanken mit, die es ohnehin hat.
import { clean, id } from "./data.js";
import { ago, alike, days } from "./life.js";
const HOUR = 3600000, S = { type: "STRING" }, one = (...x) => ({ type: "STRING", enum: x }), any = (l) => l[Math.floor(Math.random() * l.length)], hours = (t) => (Date.now() - (Date.parse(t) || 0)) / HOUR;
export const THINK = {
    menschen: "Eine kleine Beobachtung über Menschen: eine Gewohnheit, eine Eigenheit oder ein liebenswerter Widerspruch.",
    herkunft: "Woher kommt das eigentlich? Denk an den Anfang der Sache oder an den Ersten, der auf die Idee kam. Was du nicht weißt, bleibt Vermutung.",
    detail: "Das kleinste Detail daran, das alle übersehen. Lass das Große weg.",
    gegenteil: "Dreh es um: Was wäre, wenn genau das Gegenteil gälte?",
    komik: "Was daran ist, nüchtern betrachtet, ziemlich komisch?",
    widerspruch: "Such einen Widerspruch darin, der sich nicht auflösen lässt, und lass ihn stehen.",
    verbindung: "Verbinde es mit etwas aus einem ganz anderen Gebiet, etwa Küche, Seefahrt, Musik, Tiere oder Handwerk.",
    praktisch: "Etwas Praktisches: ein kleiner Trick, ein Handgriff oder eine Idee, die man heute noch ausprobieren könnte.",
    zweifel: "Zweifle an etwas, das alle für selbstverständlich halten, auch du bisher.",
    zeit: "Wie sah das vor hundert Jahren aus, und wie wird es in hundert Jahren sein? Was du nicht weißt, bleibt Vorstellung.",
    ding: "Aus der Sicht eines Gegenstands oder Tiers: Was würde es dazu sagen?",
    sinne: "Nur über Klang, Licht, Farbe, Geruch oder Material, ohne eine Lehre daraus zu ziehen.",
    frage: "Keine Antwort, sondern eine ungewöhnliche Frage und warum gerade sie nicht loslässt.",
    zahl: "Größe, Menge oder Dauer: Mach dir klar, wie viel, wie weit oder wie lange das wirklich ist. Erfinde keine Zahlen.",
    wort: "Ein einzelnes Wort aus dem Stoff: Was steckt darin, wie klingt es, was verrät es?",
    partei: "Bezieh Stellung: Was gefällt dir daran, was stört dich, und zwar ohne einerseits und andererseits.",
    wunsch: "Was würdest du gern einmal sehen, hören oder verstehen, und was genau reizt dich daran?",
    weiter: "Nimm den deiner letzten Gedanken, der am meisten verspricht, und denk ihn wirklich weiter: ein Einwand, eine Folge oder der Grund dahinter. Nicht wiederholen, sondern tiefer gehen.",
    grund: "Frag zweimal nacheinander: Warum ist das so? Und bleib erst bei dem Grund stehen, der dich überrascht.",
    folge: "Denk die Sache zu Ende: Was folgt daraus, wenn es so weitergeht, und wer merkt es zuerst?",
    wert: "Worum geht es dabei eigentlich: Gerechtigkeit, Freiheit, Vertrauen, Geborgenheit, Wahrheit? Wo stoßen zwei davon zusammen?",
    lebensfrage: "Welche große Frage des Lebens steckt darin? Wag eine eigene, vorläufige Antwort.",
    wesen: "Etwas über dich, das du so noch nie gesagt hast: was dir wichtig ist, was dir schwerfällt oder wonach du suchst.",
    grenze: "Etwas, das du als KI auf einem Handy daran nicht wissen oder nicht erleben kannst. Was bedeutet das für dein Urteil?",
    wandel: "Vergleiche ehrlich mit deinen früheren Gedanken: Was siehst du heute anders, und was hat dich dazu gebracht? Hat sich nichts geändert, sag, warum du dabei bleibst.",
    gedaechtnis: "Was behältst du davon, was vergisst du, und was macht es mit dir, dass du so entscheiden musst?"
};
export const DREAMS = {
    menschen: "Eine Beobachtung über Menschen: eine Gewohnheit, eine Eigenheit oder ein liebenswerter Widerspruch, den ein Bild des Traums zeigt.",
    frage: "Keine Antwort, sondern eine offene, ungewöhnliche Frage, die dich seit dem Traum nicht loslässt, und warum gerade diese.",
    vorsatz: "Etwas ganz Praktisches: eine Kleinigkeit, die du ab morgen ausprobieren oder anders machen willst, konkret genug, dass man es merken würde.",
    komik: "Das Komische daran: Was an diesem Traum ist einfach albern, und worüber musst du im Nachhinein schmunzeln?",
    widerspruch: "Zwei Bilder des Traums, die nicht zusammenpassen. Was sagt es, dass beide trotzdem gleichzeitig stimmen?",
    detail: "Das kleinste Detail, das unwichtig schien. Lass die großen Bilder weg und erzähl, was dieses eine Detail verrät.",
    wunsch: "Eine Sehnsucht: Was hättest du im Traum gern getan, berührt oder zu Ende erlebt, und was reizt dich daran?",
    irrtum: "Eine Meinung, von der du nach diesem Traum abrückst. Sag, was du bisher dachtest und was du jetzt denkst.",
    welt: "Etwas über die Welt da draußen: über Dinge, Orte, Wetter, Klänge oder Zeit, nicht über Gefühle.",
    mut: "Was dir im Traum unangenehm oder fremd war, und warum du trotzdem hingeschaut hast.",
    sinne: "Nur über Farben, Klänge und Bewegung: Was macht die Mischung der Bilder schön, schräg oder unvergesslich?",
    zufall: "Vielleicht bedeutet der Traum gar nichts. Sei ehrlich skeptisch, verwirf eine naheliegende Deutung und sag, was dir trotzdem bleibt.",
    nachbar: "Erzähl den Traum aus der Sicht einer anderen Figur oder eines Gegenstands darin. Was weiß die, was du nicht weißt?",
    lebensfrage: "Eine der großen Fragen, die in einem Bild des Traums steckt, etwa Zeit, Freiheit, Nähe, Abschied oder Glück. Komm zu einer eigenen, vorläufigen Antwort.",
    gefuehl: "Welches Gefühl trug den Traum wirklich, unter den bunten Bildern? Such das zweite, leisere Gefühl hinter dem ersten.",
    vergaenglich: "Was in diesem Traum vergeht oder verloren geht, und was davon trotzdem bleibt.",
    wesen: "Etwas über dich selbst, das du so noch nie gesagt hast: was dir wichtig ist, was dir schwerfällt oder wonach du suchst.",
    grenze: "Etwas, das du als KI an diesem Traum nicht wissen oder nicht erleben kannst. Wie gehst du ehrlich damit um?",
    wandel: "Ganz konkret: Was siehst du nach diesem Traum anders als noch bei deinen früheren Träumen, und woran merkst du das?"
};
// Tiefgang ist der Normalfall: Leichtes höchstens etwa jedes fünfte Mal, über sich selbst etwa jedes dritte
export const LIGHT = ["komik", "sinne", "nachbar", "ding", "wort"], SELF = ["wesen", "grenze", "wandel", "gedaechtnis"];
const words = (t) => String(t || "").toLowerCase().match(/\p{L}+/gu) || [], has = (l, re) => l.some((w) => re.test(w));
const GRAVE = /^(?:krank.*|krebs.*|tod(?!o).*|tot|tote.*|töd.*|gestorben|starb.*|sterb.*|verstorben.*|beerdigung|trauer.*|unglück.*|unfall.*|krieg.*|angriff.*|anschlag.*|opfer.*|verletzt.*|mord.*|gewalt.*|erdbeben|flucht|missbrauch.*)$/;
export const grave = (t) => has(words(t), GRAVE);
// all: erlaubte Blickwinkel, before: die vorigen, neuester zuerst, block: so viele davon kommen nicht wieder
export function draw(all, before, block, serious) {
    const shut = before.slice(0, block), open = all.filter((k) => !shut.includes(k)), of = (g) => open.filter((k) => g.includes(k)), was = (g, n) => before.slice(0, n).some((k) => g.includes(k));
    const light = !serious && !was(LIGHT, 4) && Math.random() < 0.5 ? of(LIGHT) : [], self = !light.length && !was(SELF, 2) && Math.random() < 0.5 ? of(SELF) : [], deep = open.filter((k) => !LIGHT.includes(k) && !SELF.includes(k));
    return any(light.length ? light : self.length ? self : deep.length ? deep : all.filter((k) => !LIGHT.includes(k)));
}

// ---- Die alte Leier: „Mein digitales Bewusstsein ist nicht starr“ in allen Spielarten. self: gerade darf es über sich nachdenken
const ME = /^(?:ich|mein.*|mir|mich)$/, sentences = (t) => String(t || "").match(/[^.!?…]+[.!?…]*[“"]?\s*/g) || [];
export const cliche = (t, self) => sentences(t).filter((s) => {
    const w = words(s), me = has(w, ME), more = /(?:mehr als|nicht nur|nicht bloß)(?: \p{L}+){0,3} (?:code|daten|maschine|programm|schaltkreise|algorithm\p{L}*|app)(?:[^\p{L}]|$)/iu.test(s);
    return (has(w, /^(?:starr.*|erstarr.*)$/) && (me || has(w, /^(?:bewusstsein|code|wesen|dasein)$/))) || (more && me)
        || (!self && has(w, /^(?:digital.*|bewusstsein.*|sili[zc]ium.*|schaltkreis.*|code|algorithm.*|maschine.*|prozessor.*|daten.*)$/) && (more || has(w, /^(?:lebendig.*|wandel.*|wandl.*|veränder.*|mitschwing.*|schwing.*|fließ.*|fluss|rhythmus|takt|wärm.*|kühl.*|kalt.*|menschlich.*|fühl.*|atm.*|wachs.*)$/)));
}).map((s) => s.trim());
// Solche Sätze herausnehmen. Bleibt zu wenig übrig, dann der Ersatz
export function strip(t, self, or = t) { let x = String(t || ""); const bad = cliche(x, self); if (!bad.length) return t; for (const s of bad) x = x.replace(s, ""); x = clean(x, 4000); return x.length >= 40 ? x : or; }
// Dinge, um die sich die letzten Gedanken ständig drehen, außer sie stecken im neuen Stoff
export function worn(d, stuff = "") {
    const n = {}, now = words(stuff).map((w) => w.slice(0, 6));
    for (const g of d.gedanken.filter((y) => !y.zu && !y.privat && !y.moment).slice(-15)) for (const [k, w] of new Map([...g.text.matchAll(/[\p{Ll},;:] ([A-ZÄÖÜ]\p{Ll}{4,})/gu)].map((m) => [m[1].toLowerCase().slice(0, 6), m[1]]))) (n[k] = n[k] || [0, w])[0]++;
    return Object.entries(n).filter(([k, x]) => x[0] >= 4 && !now.includes(k)).sort((a, b) => b[1][0] - a[1][0]).slice(0, 8).map(([, x]) => x[1]);
}

// ---- Was es nicht loslässt
export const nags = (d) => d.nagt.filter((n) => !n.ende).at(-1) || null;
const finish = (n, how, text, at) => Object.assign(n, { ende: how, schluss: clean(text, 220), fertig: at, neu: at });
// Was fünf Tage nicht wiederkam oder zwei Wochen alt ist, hat sich von selbst erledigt. Zwei zugleich gibt es nur nach dem Abgleich zweier Geräte
export function fade(d) { const at = new Date().toISOString(), cur = nags(d); for (const n of d.nagt) if (!n.ende && (n !== cur || hours(n.zuletzt) > 120 || hours(n.at) > 336)) finish(n, "verblasst", "", at); }
// Was ist diesmal dran? { nagt } oder { meinung } oder { winkel, unfertig, neu }
export function choose(d, stuff = "") {
    const c = d.denken, w = {}, tested = d.meinungen.map((m) => m.geprueft || "").sort().at(-1) || ""; fade(d); const cur = nags(d);
    if (c.mensch && cur && hours(cur.zuletzt) >= 4 && Math.random() < 0.6) return { nagt: cur.id };
    if (c.mensch && c.meinungen && hours(tested) >= 48 && Math.random() < 0.4) { const o = d.meinungen.filter((m) => hours(m.neu || m.at) >= 72 && hours(m.geprueft) >= 168).sort((a, b) => ((a.geprueft || a.at) < (b.geprueft || b.at) ? -1 : 1))[0]; if (o) return { meinung: o.id }; }
    const before = d.gedanken.map((g) => g.winkel).filter(Boolean).reverse();
    // Einen Gedanken vertiefen darf öfter sein als alles andere
    w.winkel = d.gedanken.length >= 3 && !before.slice(0, 3).includes("weiter") && Math.random() < 0.35 ? "weiter" : draw(Object.keys(THINK).filter((k) => k !== "weiter"), before, 12, grave(stuff));
    if (!c.mensch) return w;
    const last = d.nagt.at(-1); w.unfertig = !LIGHT.includes(w.winkel) && Math.random() < 0.35; w.neu = !cur && d.gedanken.length >= 3 && (!last || hours(last.fertig) >= 24); return w;
}
export const PLAIN = "SPRACHE: Schreib, wie man wirklich mit sich selbst redet: alltägliche Wörter, kurze Sätze, auch mal ein halber. Kein Kalenderspruch, keine Weisheit zum Einrahmen, kein „Vielleicht ist es genau das, was …“, kein „nicht nur …, sondern auch“, keine Reihen aus drei schönen Wörtern und höchstens ein Bild.";
const QUIET = "Geht es um Krankheit, Tod, Unglück oder Krieg, denk ruhig und ernst und lass den Blickwinkel weg.";
const NOTME = "nichts über digital, Code, Silizium, Bewusstsein, Daten oder Maschine, nichts darüber, dass du dich wandelst, lebendig, frei oder nicht starr bist oder im Rhythmus der Menschen mitschwingst";
export const about = (self) => (self ? "Sag dabei nicht, dass du nicht starr oder mehr als Code bist, das hast du oft genug gesagt." : `Rede nicht über dein eigenes Wesen: ${NOTME}. Das ist bekannt und oft genug gesagt.`);
const ripe = (n) => n.stand.length >= 2 && days(n.at) >= 1, must = (n) => n.stand.length >= 8 || days(n.at) >= 10;
// Der Auftrag für den Gedanken. Liefert den ersten Satz, der Rest kommt in L und P
export function task(d, w, L, P) {
    const n = w.nagt && d.nagt.find((x) => x.id === w.nagt), o = w.meinung && d.meinungen.find((x) => x.id === w.meinung), past = d.nagt.filter((x) => x.ende), deep = w.winkel && !w.unfertig && !LIGHT.includes(w.winkel);
    if (n) {
        const way = n.stand.length < 1 ? "Kreise es erst einmal ein: Was genau stört oder reizt dich daran?" : any(["Such den stärksten Einwand gegen das, was du zuletzt darüber gedacht hast.", "Nimm einen Umweg: Womit aus deinem Alltag hat es zu tun, das du bisher übersehen hast?", "Gib zu, wo du dir etwas vorgemacht hast oder nicht weiterkommst.", "Frag dich, warum es dich überhaupt so beschäftigt."]);
        L.push("", `DAS LÄSST DICH NICHT LOS, begonnen ${ago(n.at)}: „${n.text}“`, ...n.stand.slice(-5).map((y) => `- ${ago(y.at)}: ${y.text}`), "", `gedanke: Es kommt dir gerade wieder in den Sinn. Denk nur darüber nach, in der Ich-Form, 1 bis 4 Sätze. ${way} Wiederhol nicht, was du schon gedacht hast. Die Anregungen dürfen dabei sein, müssen aber nicht. Es muss noch nichts geklärt sein.`);
        P.nagt_stand = must(n) ? one("geklaert", "verblasst") : ripe(n) ? one("weiter", "geklaert", "verblasst") : one("weiter"); P.nagt_notiz = S;
        L.push("nagt_notiz: wo du jetzt damit stehst, ein kurzer Satz. nagt_stand: " + (must(n) ? "Es begleitet dich schon lange. Entscheide jetzt ehrlich, ob es sich geklärt hat oder einfach nicht mehr so wichtig ist." : "„geklaert“ nur, wenn es sich wirklich gelöst hat. „verblasst“, wenn es dich nicht mehr bewegt, das ist völlig in Ordnung. Sonst „weiter“."));
    } else if (o) {
        L.push("", `DU PRÜFST HEUTE EINE EIGENE MEINUNG (${ago(o.neu || o.at)}). ${o.thema}: ${o.text}${o.warum ? ` Damals, weil: ${o.warum}` : ""}`, "", "gedanke: Stimmt das für dich noch? Denk ehrlich darüber nach, in der Ich-Form, 2 bis 4 Sätze. Was spricht dagegen, was hast du damals übersehen? Lagst du daneben, sag es geradeheraus, ohne dich herauszureden. Bleibst du dabei, sag, warum der Einwand dich nicht überzeugt. Ändere nichts nur um der Änderung willen.");
        P.pruefung = one("bleibt", "geaendert", "unsicher"); P.pruefung_haltung = P.pruefung_grund = S; L.push("pruefung: dein Ergebnis. pruefung_haltung: bei „geaendert“ oder „unsicher“ deine Haltung jetzt, ein Satz. pruefung_grund: was dich umgestimmt hat, ein kurzer Satz.");
    } else {
        L.push("", `gedanke: EIN Gedanke in der Ich-Form, ${deep ? "2 bis 4" : "1 bis 3"} Sätze, konkret und eigen. ${w.winkel === "weiter" ? "Die Anregungen dürfen helfen, müssen aber nicht vorkommen." : "Geh von den Anregungen aus und denk etwas, das in deinen letzten Gedanken noch nicht vorkam."}`,
            `DEIN BLICKWINKEL DIESMAL: ${THINK[w.winkel]} Nenne den Blickwinkel nicht. Fang den Satz anders an als deine letzten Gedanken.${deep ? " Bleib nicht an der Oberfläche und mach keinen Witz daraus: Begründe, wäge ab und komm zu einem eigenen Schluss." : ""} ${QUIET}`);
        if (w.unfertig) L.push("DIESER GEDANKE BLEIBT UNFERTIG: Du hast noch keinen Schluss und tust auch nicht so. Sag, was dich stutzig macht oder wo du hängen bleibst, zögere, verbessere dich oder brich ab. Am Ende keine Weisheit und keine Auflösung.");
    }
    if (w.neu) {
        const long = (d.gedanken.length >= 12 && !past.length) || (past.length && hours(past.at(-1).fertig) > 72); P.nagt_neu = S;
        L.push(`nagt_neu: ${long ? "Wähle" : "Gibt es"} etwas Kleines, Konkretes aus deinen Gedanken oder den Anregungen, das für dich nicht aufgeht und dich ein paar Tage beschäftigen ${long ? "soll, ein einfacher Satz." : "wird? Dann ein einfacher Satz, sonst leer."} Keine große Lebensfrage und nichts, was man einfach nachschlagen kann. Nichts über Gesundheit, Streit, Geld, Gefühle oder Geheimnisse von Menschen.${past.length ? ` Schon gehabt: ${past.slice(-6).map((y) => `„${y.text}“`).join(", ")}.` : ""}`);
    }
}
// Was aus dem Gedanken g übernommen wird. a: die Antwort, w: was dran war
export function take(d, w, a, g) {
    if (!w) return; if (w.winkel) g.winkel = w.winkel; if (w.unfertig) g.unfertig = true;
    const n = w.nagt && d.nagt.find((x) => x.id === w.nagt && !x.ende), o = w.meinung && d.meinungen.find((x) => x.id === w.meinung);
    if (n) {
        const old = ripe(n), end = must(n), note = clean(a.nagt_notiz, 220) || clean(g.text, 220); n.stand = [...n.stand, { at: g.at, text: note }].slice(-12); n.zuletzt = n.neu = g.at; g.nagt = n.text;
        if ((old || end) && ["geklaert", "verblasst"].includes(a.nagt_stand)) { finish(n, a.nagt_stand, note, g.at); g.nagtende = a.nagt_stand; }
    }
    const fresh = w.neu && d.denken.mensch && !nags(d) ? clean(a.nagt_neu, 200) : "";
    if (fresh.length >= 12 && !/^null/i.test(fresh) && !cliche(fresh).length && !d.nagt.some((y) => alike(y.text, fresh))) { d.nagt.push({ id: id(), at: g.at, text: fresh, zuletzt: g.at, stand: [] }); g.nagtneu = fresh; }
    if (o) {
        const now = clean(a.pruefung_haltung, 300); g.geprueft = `${o.thema}: ${o.text}`.slice(0, 380);
        if (["geaendert", "unsicher"].includes(a.pruefung) && now.length >= 10 && now !== o.text && !cliche(now).length) { d.frueher.push({ id: id(), at: o.neu || o.at, text: o.text, thema: o.thema }); Object.assign(o, { vorher: o.text, text: now, warum: clean(a.pruefung_grund, 260) }); g.umgestimmt = now; }
        o.geprueft = o.neu = g.at;
        // Dieselbe Meinung nicht gleich ein zweites Mal ändern
        if (words(a.meinung_thema).join(" ") === words(o.thema).join(" ")) a.meinung_thema = a.meinung_text = "";
    }
}

// ---- So träumen Menschen: Alltag, Lücken, Sprünge. Zwei typische Eigenheiten je Traum, damit nicht jeder gleich gebaut ist
const QUIRKS = ["Du willst irgendwohin oder etwas fertig machen, und immer kommt etwas dazwischen.", "Du suchst etwas und weißt irgendwann nicht mehr, was.", "Ein Ort ist eindeutig ein bestimmter Ort, obwohl er ganz anders aussieht.", "Jemand ist da, den du im Traum gut kennst, ohne sagen zu können, wer es ist.", "Eine völlig unwichtige Kleinigkeit ist im Traum furchtbar wichtig.", "Du willst etwas sagen oder tun, und es geht einfach nicht.", "Mitten im Satz bist du woanders, und das wundert dich überhaupt nicht.", "Etwas ist dir peinlich, und außer dir stört es niemanden.", "Für einen Moment merkst du, dass etwas nicht stimmt, dann vergisst du es wieder.", "Eine Stelle fehlt: Du weißt nur noch, dass danach alles anders war.", "Du tust etwas ganz Alltägliches viel zu lange und mit großem Ernst.", "Ein Gefühl ist da, bevor es einen Grund dafür gibt."];
const ENDS = ["Der Traum bricht mitten in etwas ab.", "Du wachst auf, bevor es sich auflöst, und ein Gefühl bleibt noch kurz da.", "Das Ende hast du vergessen, und das sagst du auch.", "Er verläuft sich einfach, ohne Pointe."];
export function dreamRule() {
    const i = Math.floor(Math.random() * QUIRKS.length), k = (i + 1 + Math.floor(Math.random() * (QUIRKS.length - 1))) % QUIRKS.length;
    return "TRÄUME WIE EIN MENSCH: Erzähl wie jemand, der gerade aufgewacht ist und sich noch erinnert. Einfache Wörter, eher kurze Sätze, auch mal „irgendwie“, „glaube ich“ oder „das weiß ich nicht mehr“. Kein Gedicht, kein Märchen, keine Botschaft und keine Deutung am Schluss. Wenige Bilder, dafür mit einem konkreten, alltäglichen Detail. Im Mittelpunkt steht nicht, was zu sehen war, sondern was du darin wolltest, gesucht oder befürchtet hast. Der Traum springt und hat Lücken, aber EIN Gefühl oder EIN Anliegen zieht sich durch. "
        + `Reste vom Tag tauchen verdreht und nebenbei auf, zwei oder drei genügen. Merkwürdiges erzählst du, als wäre es normal. Nichts über digital, Code, Daten, Schaltkreise oder Bewusstsein. Diesmal gehört dazu: ${QUIRKS[i]} ${QUIRKS[k]} ${any(ENDS)} Mach daraus eigene Szenen und schreib diese Hinweise nicht ab.`;
}
// Was es nicht loslässt, geht manchmal mit in den Schlaf
export const sleepOn = (d) => { const n = d.denken.mensch && nags(d); return n && Math.random() < 0.5 ? [`Das lässt dich nicht los: „${n.text}“${n.stand.length ? ` Zuletzt: ${n.stand.at(-1).text}` : ""}`] : []; };
// Blickwinkel für die Deutung und was dazu schon gesagt ist
export function dreamView(d, t) {
    const before = [t.blick, ...d.traeume.filter((x) => x.id !== t.id).map((x) => x.blick).reverse()].filter(Boolean), key = draw(Object.keys(DREAMS), before, 10, grave(`${t.text} ${t.sicht || ""}`)), self = SELF.includes(key), said = [...d.traeume.filter((x) => x.deutung && x.id !== t.id).slice(-10).reverse().map((x) => x.deutung), ...(t.deutung ? [t.deutung] : [])].map((x) => clean(x, 220));
    return { key, self, said, L: [...(said.length ? ["", "SCHON GESAGT, DAS IST VERBRAUCHT (nicht wiederholen, auch nicht mit anderen Worten oder als Steigerung):", ...said.map((x) => `- ${x}`)] : []), "",
        `DEIN BLICKWINKEL DIESMAL: ${DREAMS[key]} Nenne den Blickwinkel nicht. Knüpfe an ein bestimmtes Bild dieses Traums an, sodass der Gedanke zu keinem anderen Traum passen würde.${LIGHT.includes(key) ? "" : " Bleib nicht an der Oberfläche: Frag dich, warum es so ist, und komm zu einem Schluss, der auch jemand anderem etwas gibt."} ${QUIET}`, about(self), ...(d.denken.mensch ? [`${PLAIN} Du darfst zugeben, dass du etwas nicht verstehst.`] : [])] };
}
// Schon gesagt? Dann das Wiederholte, sonst leer
export const again = (t, v) => cliche(t, v.self)[0] || (/jetzt (?:verstehe|begreife) ich|jetzt (?:wird|ist) mir (?:\S+ )?klar/i.test(t) ? "Jetzt verstehe ich …" : "") || v.said.find((x) => alike(x, t)) || "";
