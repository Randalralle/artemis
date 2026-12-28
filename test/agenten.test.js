import test from "node:test";
import assert from "node:assert";
import { merge, normalize } from "../js/data.js";
import { add, buy, drop, lines, settings, setProfile } from "../js/areas.js";
import { file, fresh, isDue, mark, queries, task, work } from "../js/agenten.js";
import { asText, counted, ready, tavily, used } from "../js/tavily.js";
import { scrub } from "../js/bericht.js";
import { pack, unpack } from "../js/safe.js";
const leer = () => normalize(null), agent = (d, o) => add(d, "agenten", { text: "Jobagent", art: "job", was: "Lagerist", wo: "Leipzig", km: 30, takt: "tag", an: true, ...o }), KEY = "tvly-dev-1234567890abc", hit = (u, t = "Seite") => ({ t, u, text: "Inhalt", am: "" });
test("Tavily: Anfrage, Fehler und Zähler", async (t) => {
    const calls = [], logs = []; let res = () => Response.json({ results: [{ title: "Lagerist", url: "https://a.de/1", content: "Text ".repeat(900) }, { title: "x", url: "javascript:alert(1)" }, null] }); t.mock.method(globalThis, "fetch", async (u, o) => { calls.push([u, o]); return res(); });
    const l = await tavily({ key: KEY }, "x".repeat(900), { zeit: "week", nur: ["a.de"] }, (x) => logs.push(x)), b = JSON.parse(calls[0][1].body); assert.equal(l.length, 1); assert.ok(l[0].text.length <= 1200 && b.query.length <= 380); assert.equal(calls[0][1].headers.authorization, `Bearer ${KEY}`); assert.equal(b.time_range, "week"); assert.equal(b.country, "germany"); assert.ok(!JSON.stringify(logs).includes("xxx"));
    await tavily({ frei: true }, "x", { news: true }); assert.equal(calls[1][1].headers["x-tavily-access-mode"], "keyless"); assert.ok(!calls[1][1].headers.authorization && !JSON.parse(calls[1][1].body).country);
    await assert.rejects(tavily({}, "x"), /Mehr/); assert.equal(calls.length, 2); for (const [s, w] of [[401, /Schlüssel nicht/], [429, /zu viele/], [432, /aufgebraucht/], [500, /nicht angenommen/]]) { res = () => Response.json({ detail: { error: "x" } }, { status: s }); await assert.rejects(tavily({ key: KEY }, "x"), w); }
    res = () => { throw new TypeError("Load failed"); }; await assert.rejects(tavily({ key: KEY }, "x"), /nicht erreichbar/);
    assert.equal(used(counted(counted({ key: KEY }))), 2); assert.equal(used({ monat: "2020-01", n: 9 }), 0); assert.ok(!ready({ key: "falsch" }) && !ready(null)); assert.ok(!scrub(`a ${KEY}`).includes("1234567")); assert.equal(asText(l).quellen[0].u, "https://a.de/1");
    assert.deepEqual(unpack(JSON.parse(JSON.stringify(pack({ netz: { key: KEY, n: 5 } }, leer()))), {}).teil.netz, { key: KEY, frei: false });
});
test("Suchwörter: nur Was und Wo, beim Sparen der Einkaufszettel", () => {
    const d = leer(); setProfile(d, "job", { name: "Erika", koennen: "Stapler" }); const a = agent(d, { extra: "Schwerbehinderung" }), q = JSON.stringify(queries(a, d)); assert.ok(/Lagerist.*Leipzig/.test(q) && !/Erika|Stapler|Schwerbeh/.test(q));
    const s = agent(d, { art: "angebot", was: "" }); assert.throws(() => queries(s, d), /leer/); buy(d, [{ text: "Kaffee" }, { text: "Butter" }, { text: "Milch" }, { text: "Käse" }]); assert.equal(queries(s, d).length, 3); assert.match(queries(s, d)[0].q, /Kaffee/); assert.throws(() => queries(agent(d, { art: "frei", was: "" }), d)); assert.match(task(a, [hit("https://a.de/1")]), /\[1\] Seite \(a\.de\)/);
});
test("Durchgang: Adressen kommen aus der Suche, einmal nachfassen, nur Neues", async () => {
    const d = leer(), a = agent(d), asked = [], find = async (q) => { asked.push(q); return asked.length > 2 ? [hit("https://c.de/3")] : [hit("https://a.de/1"), hit("https://b.de/2")]; }; let n = 0;
    const think = async (k) => { assert.equal(k, "job"); return n++ ? { treffer: [{ nr: 1, t: "Staplerfahrer", wer: "C", ort: "", preis: "", info: "", liste: false }], satz: "Zwei Stellen.", weiter: "noch mehr" } : { treffer: [{ nr: 2, t: "Lagerist (m/w/d)", wer: "B GmbH", u: "https://boese.de" }, { nr: 9, t: "Erfunden", wer: "X" }, null], satz: "", weiter: "Staplerfahrer Leipzig" }; };
    const out = await work(a, d, find, think); assert.equal(asked.length, 3); assert.deepEqual(out.l.map((x) => x.u), ["https://b.de/2", "https://c.de/3"]); assert.equal(file(d, a.id, out), 2); assert.equal(fresh(d.agenten[0]), 2); assert.equal(file(d, a.id, out), 0); d.agenten[0].treffer = []; assert.equal(file(d, a.id, out), 0);
    assert.equal(mark({ t: "Lagerist (m/w/d)", wer: "B" }), mark({ t: "Lagerist", wer: "B" })); assert.notEqual(mark({ t: "Lagerist", wer: "B" }), mark({ t: "Lagerist", wer: "C" })); await assert.rejects(work(a, d, async () => { throw Object.assign(new Error("Limit"), { friendly: true }); }, think), /Limit/); assert.equal(file(d, "weg", out), 0);
});
test("Zeitplan", () => {
    const at = (h) => new Date(Date.now() - h * 3600000).toISOString(), a = { an: true, takt: "tag", zuletzt: "1970-01-01T00:00:00.000Z" }; assert.ok(isDue(a)); assert.ok(isDue({ ...a, zuletzt: at(25) })); assert.ok(!isDue({ ...a, zuletzt: at(0) })); assert.ok(!isDue({ ...a, an: false })); assert.ok(!isDue({ ...a, takt: "hand" })); assert.ok(!isDue({ ...a, takt: "woche", zuletzt: at(48) })); assert.ok(isDue({ ...a, takt: "woche", zuletzt: at(170) }));
});
test("Agenten: Form, Abgleich und was Artemis im Gespräch weiß", () => {
    const d = leer(), a = agent(d), out = { satz: "ok", l: [{ id: "a1", t: "Lagerist", wer: "B", ort: "", preis: "", info: "", u: "https://b.de/2" }, { id: "a2", t: "böse", u: "javascript:1" }] }; const old = normalize(structuredClone(d)); file(d, a.id, out); assert.equal(d.agenten[0].treffer.length, 1); assert.deepEqual(normalize(d), normalize(normalize(d)));
    assert.equal(merge(normalize(d), old).agenten[0].treffer.length, 1); assert.ok(lines(d, settings(null, [])).join().includes("Lagerist (B)")); assert.ok(!lines(d, settings({ job: { wissen: false } }, [])).join().includes("(B)")); drop(d, "agenten", a.id); assert.equal(merge(d, old).agenten.length, 0);
});
