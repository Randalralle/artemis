// Artemis-Widget für die kostenlose App „Scriptable“. Das Skript muss dort „Artemis“ heißen.
// Zeigt Uhr, Datum, Wetter, den nächsten Termin des iPhones und Gedanken, die du aus der App schickst.
const APP = "https://randalralle.github.io/artemis/";
const PINK = new Color("#ff8ec6"), WHITE = new Color("#f4f3f6"), DIM = new Color("#a5a2ad");
const fm = FileManager.local(), path = fm.joinPath(fm.documentsDirectory(), "artemis-widget.json"), now = new Date();
let store = {};
try { if (fm.fileExists(path)) store = JSON.parse(fm.readString(path)) || {}; } catch (e) {}
const keep = () => { try { fm.writeString(path, JSON.stringify(store)); } catch (e) {} };
const cut = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };

// Gedanken aus der App übernehmen
let got = false;
try {
    const q = args.queryParameters || {};
    if (q.gedanken) { const g = JSON.parse(q.gedanken); if (Array.isArray(g)) { store.gedanken = g.slice(0, 12).map((x) => cut(x, 240)); store.name = cut(q.name, 40); got = true; keep(); } }
} catch (e) {}

const SKY = [[0, "klar", "sun.max.fill", "moon.stars.fill"], [2, "leicht bewölkt", "cloud.sun.fill", "cloud.moon.fill"], [3, "bewölkt", "cloud.fill"], [48, "neblig", "cloud.fog.fill"], [57, "Nieselregen", "cloud.drizzle.fill"], [67, "Regen", "cloud.rain.fill"], [77, "Schnee", "cloud.snow.fill"], [82, "Schauer", "cloud.rain.fill"], [86, "Schneeschauer", "cloud.snow.fill"], [99, "Gewitter", "cloud.bolt.rain.fill"]];
async function weather() {
    const old = store.wetter;
    if (old && now - old.at < 20 * 60000) return old;
    try {
        let ort = store.ort;
        try { Location.setAccuracyToKilometer(); const p = await Location.current(); ort = store.ort = { lat: p.latitude.toFixed(2), lon: p.longitude.toFixed(2) }; } catch (e) {}
        if (!ort) return null;
        const r = new Request(`https://api.open-meteo.com/v1/forecast?latitude=${ort.lat}&longitude=${ort.lon}&timezone=auto&forecast_days=1&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min`);
        r.timeoutInterval = 10;
        const d = await r.loadJSON(), k = SKY.find((x) => d.current.weather_code <= x[0]) || SKY[2];
        store.wetter = { at: now.getTime(), grad: Math.round(d.current.temperature_2m), text: k[1], bild: (!d.current.is_day && k[3]) || k[2], max: Math.round(d.daily.temperature_2m_max[0]), min: Math.round(d.daily.temperature_2m_min[0]) };
        keep();
        return store.wetter;
    } catch (e) { return old && now - old.at < 3 * 3600000 ? old : null; }
}
async function events() {
    try {
        const end = new Date(now); end.setDate(end.getDate() + 7);
        return (await CalendarEvent.between(now, end)).filter((e) => e.endDate > now).sort((a, b) => a.startDate - b.startDate).slice(0, 4);
    } catch (e) { return []; }
}
const text = (box, t, size, color, lines) => { const x = box.addText(String(t)); x.font = Font.systemFont(size); x.textColor = color || WHITE; x.lineLimit = lines || 1; x.minimumScaleFactor = 0.7; return x; };
const fmt = (f, d) => { const x = new DateFormatter(); x.locale = "de_DE"; x.dateFormat = f; return x.string(d); };
const when = (e) => { const a = fmt("yyyyMMdd", e.startDate < now ? now : e.startDate), m = new Date(now); m.setDate(m.getDate() + 1); const day = a === fmt("yyyyMMdd", now) ? "Heute" : a === fmt("yyyyMMdd", m) ? "Morgen" : fmt("EEEE", e.startDate); return e.isAllDay ? day : `${day}, ${fmt("HH:mm", e.startDate)}`; };

// Der Tagesring: So viel vom Tag ist schon vorbei
function ring(size) {
    const c = new DrawContext(), m = size / 2, part = (now.getHours() * 60 + now.getMinutes()) / 1440, col = ["#f28bb8", "#c5a3f5", "#8ab4f8", "#78d9c6"];
    c.size = new Size(size, size); c.opaque = false; c.respectScreenScale = true;
    for (let i = 0; i < 48; i++) {
        const a = (i / 48) * 2 * Math.PI - Math.PI / 2, p = new Path(), big = i % 4 === 0 ? 0.98 : 0.88;
        p.move(new Point(m + Math.cos(a) * m * 0.74, m + Math.sin(a) * m * 0.74)); p.addLine(new Point(m + Math.cos(a) * m * big, m + Math.sin(a) * m * big));
        c.addPath(p); c.setLineWidth(size / 45); c.setStrokeColor(new Color(col[Math.floor(i / 12)], i / 48 <= part ? 1 : 0.25)); c.strokePath();
    }
    for (const [r, o] of [[0.42, 0.16], [0.3, 0.35], [0.17, 1]]) { c.setFillColor(new Color("#ff8ec6", o)); c.fillEllipse(new Rect(m - m * r, m - m * r, m * r * 2, m * r * 2)); }
    return c.getImage();
}
function clock(box, size) {
    // Ein Zeitgeber ab Mitternacht läuft von selbst weiter, auch wenn das Widget nicht neu geladen wird
    const d = box.addDate(new Date(now.getTime() - (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) * 1000));
    d.applyTimerStyle(); d.font = Font.thinSystemFont(size); d.textColor = PINK; d.lineLimit = 1; d.minimumScaleFactor = 0.5;
}

async function build(family) {
    const w = new ListWidget(), [we, ev] = await Promise.all([weather(), events()]), th = store.gedanken || [], thought = th.length ? th[Math.floor(now / 1800000) % th.length] : "";
    w.url = APP;
    const night = new Date(now); night.setHours(24, 0, 20, 0);
    w.refreshAfterDate = new Date(Math.min(now.getTime() + 20 * 60000, night.getTime()));
    if (/^accessory/.test(family)) {
        const line = we ? `${we.grad}° ${we.text}` : fmt("EEEE, d. MMMM", now);
        if (family === "accessoryCircular") { const i = w.addImage(ring(120)); i.centerAlignImage(); return w; }
        if (family === "accessoryInline") { w.addText(ev[0] ? `${cut(ev[0].title, 18)} ${when(ev[0])}` : line); return w; }
        text(w, line, 13); text(w, ev[0] ? `${when(ev[0])}: ${ev[0].title}` : cut(thought, 80) || store.name || "Artemis", 12, null, 2);
        return w;
    }
    const g = new LinearGradient(); g.colors = [new Color("#000000"), new Color("#0b0b14"), new Color("#251a38")]; g.locations = [0, 0.55, 1]; w.backgroundGradient = g;
    w.setPadding(14, 16, 14, 16);
    const small = family === "small", large = family === "large" || family === "extraLarge";
    const top = w.addStack(); top.centerAlignContent();
    const l = top.addStack(); l.layoutVertically(); clock(l, small ? 26 : 38); text(l, fmt(small ? "EE, d. MMM" : "EEEE, d. MMMM", now), small ? 12 : 14, DIM);
    top.addSpacer();
    const i = top.addImage(ring(180)), s = small ? 36 : 58; i.imageSize = new Size(s, s);
    w.addSpacer(small ? 6 : 8);
    if (we) { const r = w.addStack(); r.centerAlignContent(); try { const y = r.addImage(SFSymbol.named(we.bild).image); y.imageSize = new Size(17, 17); y.tintColor = PINK; r.addSpacer(6); } catch (e) {} text(r, small ? `${we.grad}° ${we.text}` : `${we.grad}°, ${we.text}, ${we.min}° bis ${we.max}°`, 13); if (!small) r.addSpacer(); if (!small) r.url = APP; }
    for (const e of ev.slice(0, large ? 4 : 1)) { w.addSpacer(4); const r = w.addStack(); text(r, `${when(e)}  `, 13, PINK); text(r, e.title, 13); }
    if (thought && !(small && ev.length)) { w.addSpacer(large ? 14 : 5); const r = w.addStack(); if (!small) r.url = APP + "?seite=inner"; text(r, thought, large ? 17 : 12, large ? WHITE : DIM, large ? 7 : 2); }
    w.addSpacer();
    if (large) { const r = w.addStack(), b = r.addStack(); b.url = APP + "?seite=chat"; b.backgroundColor = PINK; b.cornerRadius = 14; b.setPadding(8, 16, 8, 16); text(b, `Mit ${store.name || "Artemis"} reden`, 14, new Color("#1c0a14")); }
    return w;
}

if (config.runsInWidget) Script.setWidget(await build(config.widgetFamily || "medium"));
else {
    const w = await build("large");
    if (got) { const a = new Alert(); a.title = "Angekommen"; a.message = `${store.gedanken.length} Gedanken sind jetzt im Widget. Das iPhone zeigt sie beim nächsten Erneuern.`; a.addAction("Gut"); await a.present(); }
    else await w.presentLarge();
}
Script.complete();
