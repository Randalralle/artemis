import test from "node:test";
import assert from "node:assert";
import { candidates, measure, noSearch, order, rank } from "../js/ketten.js";
import { askJson, probe, search } from "../js/gemini.js";
import { Brains } from "../js/brains.js";
const err = (o) => Object.assign(new Error(o.m || "x"), { friendly: true, ...o }), form = { type: "OBJECT", properties: {} };
const good = (t = '{"ok":"ja"}', more = {}) => Response.json({ candidates: [{ content: { parts: [{ text: t }] }, ...more }] });

test("Auswahl: eingestellte zuerst, neueste danach, keine Zweitnamen", () => {
    const l = candidates(["gemini-2.5-flash", "gemini-3.6-flash", "gemini-3.6-flash-001", "gemini-flash-latest", "gemini-3.6-flash-preview-09-2026", "gemini-4-pro-preview", "gemma-3", "gemini-3.5-flash-lite"], ["gemini-2.5-flash", "gemini-weg"]);
    assert.deepEqual(l, ["gemini-2.5-flash", "gemini-4-pro-preview", "gemini-3.6-flash", "gemini-3.6-flash-preview-09-2026", "gemini-3.5-flash-lite"]); assert.equal(candidates(Array.from({ length: 30 }, (_, i) => `gemini-${i}-flash`)).length, 30);
});
test("Reihenfolge: zuverlässig vor schnell, meist gescheiterte fallen weg", () => {
    assert.deepEqual(rank({ wackelig: { n: 3, ms: [500, 600] }, stabil: { n: 3, ms: [900, 1200, 1000] }, selten: { n: 3, ms: [100] }, nie: { n: 1, ms: [] } }).map((x) => [x.m, x.ms]), [["stabil", 1000], ["wackelig", 550]]);
});
test("Messung: zwei getrennte Ketten, Aussichtsloses wird nicht wiederholt", async () => {
    const n = {}, steps = [], speed = { a: 900, b: 300, c: 100, d: 500 }, k = await measure(["a", "b", "c", "d"].map((x) => "gemini-" + x), async (m, kind) => {
        const x = m.slice(7), i = (n[kind + x] = (n[kind + x] || 0) + 1); if (x === "c" && kind === "normal") throw err({ status: 429, tag: true, m: "Tageslimit" }); if (x === "b" && kind === "suche") throw err({ status: 400, m: "Kann nicht suchen" }); if (x === "d" && kind === "normal" && i === 1) throw err({ status: 503 }); return speed[x];
    }, (t, p) => steps.push(p));
    assert.deepEqual(k.normal.map((x) => x.m.slice(7)), ["b", "a", "d"]); assert.deepEqual(k.suche.map((x) => x.m.slice(7)), ["c", "d", "a"]); assert.deepEqual([n.normalc, n.normala, n.sucheb, n.suchea], [1, 3, 1, 2]);
    assert.deepEqual(k.raus, { normal: [{ m: "gemini-c", grund: "Tageslimit" }], suche: [{ m: "gemini-b", grund: "Kann nicht suchen" }] }); assert.ok(steps.every((x) => x >= 0 && x <= 1));
    await assert.rejects(measure(["gemini-a", "gemini-b"], async () => { throw err({ stop: true }); }));
    assert.deepEqual(order({ ...k, an: false }, "normal"), []); assert.deepEqual(order({ an: true, normal: [{ m: "gemini-a" }, { m: "../x" }, null] }, "normal"), ["gemini-a"]);
});
test("Ketten gelten je für Gespräch und Suche, Erschöpfte rücken nach hinten", async (t) => {
    const used = [], out = new Set(["gemini-n1"]); t.mock.method(globalThis, "fetch", async (u) => { const m = /models\/([^:]+)/.exec(u)[1]; used.push(m); return out.has(m) ? Response.json({ error: { message: "q", details: [{ quotaId: "PerDay" }] } }, { status: 429 }) : good(); });
    const cfg = { apiKey: "k", model: "gemini-alt", ketten: { an: true, normal: [{ m: "gemini-n1" }, { m: "gemini-n2" }], suche: [{ m: "gemini-s1" }] } };
    await askJson(cfg, "s", [], form); await askJson(cfg, "s", [], form); await search(cfg, "x"); assert.deepEqual(used, ["gemini-n1", "gemini-n2", "gemini-n2", "gemini-s1"]);
    used.length = 0; await askJson({ ...cfg, ketten: { ...cfg.ketten, an: false } }, "s", [], form); assert.deepEqual(used, ["gemini-alt"]);
    used.length = 0; let l = { apiKey: "k".repeat(30), ...cfg, ketten: { ...cfg.ketten, normal: [{ m: "gemini-n3" }] } }; const b = new Brains({ get: () => l, set: async (x) => { l = { ...l, ...x }; }, changed() {} }); await b.ask("s", [], form); assert.deepEqual(used, ["gemini-n3"]); await b.leave("gemini"); assert.equal(l.ketten, null);
});
test("Probefrage: richtig, falsch, ohne echte Suche, Abbruch", async (t) => {
    let res; t.mock.method(globalThis, "fetch", async () => res()); const p = (k) => probe({ apiKey: "k" }, "gemini-x", k);
    res = () => good('{"antwort":"Still.","summe":42}'); assert.ok((await p("normal")) >= 0); res = () => good('{"antwort":"Still.","summe":41}'); await assert.rejects(p("normal"), /Falsche/); res = () => good("Sonnig."); await assert.rejects(p("suche"), (e) => e.ohneSuche);
    res = () => good("Sonnig.", { groundingMetadata: { webSearchQueries: ["w"] } }); assert.ok((await p("suche")) >= 0); res = () => Response.json({}, { status: 503 }); await assert.rejects(p("normal"), (e) => e.message === "Überlastet" && !e.stop); res = () => { throw new TypeError("netz"); }; await assert.rejects(p("normal"), (e) => e.stop); res = () => Response.json({}, { status: 403 }); await assert.rejects(p("normal"), (e) => e.stop);
});
test("Netzfehler und Zeitüberschreitung sagen, was los ist", async (t) => {
    t.mock.method(globalThis, "fetch", async () => { throw new TypeError("netz"); }); await assert.rejects(askJson({ apiKey: "k" }, "s", [], form), (e) => e.friendly && /Keine Verbindung/.test(e.message)); await assert.rejects(askJson({}, "s", [], form), /Schlüssel/);
});
test("Viele Modelle: alle geprüft, alle bestandenen in der Kette, alle werden gefragt", async (t) => {
    const names = Array.from({ length: 14 }, (_, i) => "gemini-m" + i), k = await measure(names, async (m) => 100 + Number(m.slice(8))); assert.deepEqual([k.normal.length, k.suche.length], [14, 14]); assert.ok(k.suche.every((x) => x.n === 2));
    const used = []; t.mock.method(globalThis, "fetch", async (u) => { const m = /models\/([^:]+)/.exec(u)[1]; used.push(m); return m === "gemini-m13" ? good() : Response.json({}, { status: 503 }); }); assert.deepEqual(await askJson({ apiKey: "k", ketten: { ...k, an: true } }, "s", [], form), { ok: "ja" }); assert.equal(used.length, 14);
});
test("Suche nicht im Zugang: gleich sagen statt alle Modelle durchzuprobieren", async (t) => {
    let n = 0; t.mock.method(globalThis, "fetch", async () => { n++; return good("Text"); }); const no = { normal: [{ m: "gemini-a" }], suche: [], raus: { suche: [{ m: "gemini-a", grund: "Limit gerade erreicht" }] } };
    assert.ok(noSearch(no)); await assert.rejects(search({ apiKey: "k", ketten: no }, "x"), /nicht frei/); assert.equal(n, 0); for (const k of [null, {}, { ...no, suche: [{ m: "gemini-a" }] }, { ...no, normal: [] }, { ...no, raus: { suche: [{ m: "gemini-a", grund: "Zu langsam" }] } }]) assert.ok(!noSearch(k)); await search({ apiKey: "k" }, "x"); assert.equal(n, 1);
    assert.deepEqual(candidates(["gemini-nano-banana-3", "gemini-omni-1.2-flash", "gemini-transcribe-1", "gemini-3.1-pro-preview-customtools", "gemini-4-helium"]), ["gemini-4-helium"]);
});
