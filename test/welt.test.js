import test from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { World, sky } from "../js/world.js";
import { wav, base64, pieces } from "../js/voice.js";
import * as drive from "../js/drive.js";
import { transcribe } from "../js/chat.js";

const setup = (local) => { const w = new World(() => local, async (p) => Object.assign(local, p)); return [w, local]; };
test("Kalender: mehrere Kalender, ganztägig, abgesagt, doppelt, einer fällt aus", async (t) => {
    const day = (n, h) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d; }, iso = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const item = { id: "1", summary: "Zahnarzt", start: { dateTime: day(1, 9).toISOString() }, end: { dateTime: day(1, 10).toISOString() }, location: "Mitte" };
    const urls = []; t.mock.method(globalThis, "fetch", async (u) => { urls.push(u); return u.includes("calendarList") ? Response.json({ items: [{ id: "a@x", primary: true }, { id: "b", selected: true }, { id: "c", selected: true }, { id: "aus" }] }) : u.includes("/c/") ? new Response("{}", { status: 404 }) : u.includes("/b/") ? Response.json({ items: [item] }) : Response.json({ items: [item, { summary: "Weg", status: "cancelled", start: {}, end: {} }, { summary: "Urlaub", start: { date: iso(day(0, 12)) }, end: { date: iso(day(2, 12)) } }, { start: { dateTime: day(-1, 1).toISOString() }, end: { dateTime: day(-1, 2).toISOString() } }] }); });
    const [w, l] = setup({ drive: { token: "t", until: Date.now() + 3e6, kal: true } }); await w.calendar(true);
    assert.equal(urls.length, 4); assert.ok(urls[1].includes("a%40x")); assert.deepEqual(w.events.map((e) => e.titel), ["Urlaub", "Zahnarzt"]); assert.equal(w.day(w.events[0]), "Heute"); assert.equal(w.time(w.events[0]), "ganztägig");
    assert.match(w.lines().join("\n"), /- Morgen 09:00: Zahnarzt \(Mitte\)/);
    l.drive.kal = false; assert.deepEqual(w.lines(), []); await w.calendar(true); assert.equal(urls.length, 4);
});
test("Wetter: lesen, veralten, Zeichen", async (t) => {
    const d = new Date(), key = (n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12); return new Date(x - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
    t.mock.method(globalThis, "fetch", async () => Response.json({ current: { temperature_2m: 10.5, weather_code: 0, is_day: 0, wind_speed_10m: 9.3 }, daily: { time: [key(-1), key(0), key(1)], weather_code: [1, 80, 3], temperature_2m_max: [1, 2, 3], temperature_2m_min: [0, 0, 1], precipitation_probability_max: [0, null, 28], sunrise: Array(3).fill("2026-12-26T08:16"), sunset: Array(3).fill("2026-12-26T15:57") } }));
    const [w, l] = setup({ wetter: { lat: 1, lon: 2, at: 0, data: null } }); await w.weather(true);
    assert.equal(w.now.grad, 11); assert.equal(w.days.length, 2); assert.match(w.weatherLine(), /11 Grad, klar.*Heute 0 bis 2 Grad, Regenschauer, Regen 0 %/); assert.equal(sky(0, false).icon, "mond"); assert.equal(sky(99).text, "Gewitter"); assert.equal(sky(45).text, "neblig");
    l.wetter.at -= 4 * 3600000; assert.equal(w.now, null); assert.equal(w.weatherLine(), "");
});
test("Aufnahme und Vorlesen", async () => {
    const b = wav(new Float32Array([0, 1, -1, 2])); assert.equal(b.length, 52); assert.equal(new DataView(b.buffer).getInt16(46, true), 32767); assert.deepEqual(Buffer.from(base64(new Uint8Array(20000).fill(7)), "base64"), Buffer.alloc(20000, 7));
    assert.deepEqual(pieces("Hallo! Wie geht es? 😊\n*Gut*."), ["Hallo!", "Wie geht es?", "Gut."]); const long = pieces("wort ".repeat(200)); assert.ok(long.every((p) => p.length <= 220)); assert.equal(long.join(" ").split(" ").length, 200); assert.ok(pieces("x".repeat(500)).length === 3);
    assert.equal(await transcribe(async (s, c) => { assert.equal(c[0].parts[0].inlineData.data, "AA"); return { text: " Hallo " }; }, "AA"), "Hallo"); assert.equal(await transcribe(async () => null, ""), "");
});
test("Anmeldung: Kalender nur auf Wunsch", () => {
    assert.ok(!drive.loginUrl({ client: "c" }, "h", "s", false).includes("calendar")); assert.ok(drive.loginUrl({ client: "c" }, "h", "s", false, { kal: true }).includes("calendar.readonly"));
    const f = "https://www.googleapis.com/auth/"; assert.equal(drive.readReturn(`#state=s&access_token=t&scope=${f}drive.file`, "s").kal, false); assert.equal(drive.readReturn(`#state=s&access_token=t&scope=${f}drive.file+${f}calendar.readonly`, "s").kal, true); assert.equal(drive.readReturn(`#state=s&access_token=t&scope=${f}calendar.readonly`, "s").error, "scope");
});
test("Widget läuft in jeder Größe, auch ohne Rechte und ohne Netz", async () => {
    const code = readFileSync(new URL("../widget/Artemis.js", import.meta.url), "utf8"), Run = Object.getPrototypeOf(async function () {}).constructor, files = {};
    const any = () => new Proxy(function () {}, { get: (t, k) => (k === "then" || k === Symbol.toPrimitive ? undefined : any()), set: () => true, apply: any, construct: any });
    const run = async (family, broken, query) => {
        const texts = [], box = () => ({ addText: (t) => (texts.push(t), {}), addDate: (d) => (texts.push(d), { applyTimerStyle() {} }), addImage: () => ({ centerAlignImage() {} }), addStack: box, addSpacer() {}, setPadding() {}, layoutVertically() {}, centerAlignContent() {}, presentLarge: async () => {} });
        let shown = 0; const d = new Date(Date.now() + 3600000), no = () => { throw new Error("nein"); };
        class DF { string(x) { return this.dateFormat === "HH:mm" ? "09:00" : this.dateFormat === "yyyyMMdd" ? x.toISOString().slice(0, 10) : "Samstag"; } }
        const env = { ListWidget: function () { return box(); }, DrawContext: function () { return any(); }, Path: function () { return any(); }, Point: function () {}, Size: function () {}, Rect: function () {}, Color: function () {}, LinearGradient: function () {}, Font: any(), SFSymbol: any(), Script: { setWidget: () => shown++, complete() {} }, Alert: function () { return any(); }, DateFormatter: DF, config: { runsInWidget: Boolean(family), widgetFamily: family }, args: { queryParameters: query },
            FileManager: { local: () => ({ joinPath: (a, b) => a + b, documentsDirectory: () => "/", fileExists: (p) => p in files, readString: (p) => files[p], writeString: (p, t) => { files[p] = t; } }) },
            Location: { setAccuracyToKilometer() {}, current: async () => (broken ? no() : { latitude: 52.123, longitude: 13.4 }) }, CalendarEvent: { between: async () => (broken ? no() : [{ title: "Zahnarzt", startDate: d, endDate: new Date(+d + 1e6) }]) },
            Request: function (u) { assert.match(u, /latitude=52\.12&/); this.loadJSON = async () => ({ current: { temperature_2m: 10.4, weather_code: 3, is_day: 1 }, daily: { temperature_2m_max: [11], temperature_2m_min: [6] } }); } };
        await new Run(...Object.keys(env), code)(...Object.values(env)); return { texts: texts.join("|"), shown };
    };
    for (const f of ["small", "medium", "large"]) assert.ok((await run(f, true)).shown);
    await run(null, false, { gedanken: JSON.stringify(["Zeit ist weich."]), name: "Nova" });
    for (const f of ["medium", "large"]) { const r = await run(f); assert.match(r.texts, /10°, bewölkt, 6° bis 11°/); assert.match(r.texts, /Zahnarzt/); assert.match(r.texts, /Zeit ist weich/); }
    for (const f of ["small", "accessoryCircular", "accessoryInline", "accessoryRectangular"]) assert.equal((await run(f)).shown, 1);
    await run(null, false, { gedanken: "{kaputt" });
});
