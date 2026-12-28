import test from "node:test";
import assert from "node:assert";
import { entries, forget, problem, record, scrub, write } from "../js/bericht.js";
import { askJson, probe, search, watch } from "../js/gemini.js";
test("Bericht: Geheimes und Persönliches bleibt draußen", () => {
    const key = "geheimgeheimgeheim", t = scrub(`x ${key} AIzaSyA1234567890abc AQ.Ab8RN6abcdefghijk sk-ant-api03-abcdefghij https://a.de/?key=abc123&x=1 mira@example.com 12-ab.apps.googleusercontent.com project 123456789012 ya29.a0Af_x-y`, [key, undefined, ""]);
    for (const w of [key, "AIza", "AQ.", "sk-ant", "abc123", "mira", "12-ab", "123456789012", "a0Af"]) assert.ok(!t.includes(w), w);
    forget(); problem(Object.assign(new Error("„Zahnarzt“ fehlt"), { friendly: true })); let bad; try { JSON.parse("Liebes Tagebuch"); } catch (e) { bad = e; } problem(bad, "Seite"); problem(new TypeError("a is undefined")); for (let i = 0; i < 100; i++) record("ki", { kind: "Suche", modell: "m" + i, status: 200, ms: 5 });
    assert.equal(entries().length, 80); forget(); problem(bad); problem(Object.assign(new Error("„Zahnarzt“ fehlt"), { friendly: true })); const r = write([["Teil", ["a", key]], ["Leer", []]], [key]); assert.ok(!/Tagebuch|Zahnarzt/.test(r) && !r.includes(key)); assert.match(r, /== Teil\na\n\[entfernt\]\n\n== Leer\n-/); assert.match(r, /FEHLER SyntaxError: unlesbare Daten/);
});
test("Protokoll: Googles Antwort wörtlich, nie Frage oder Antwort", async (t) => {
    const got = []; watch.on = (x) => got.push(x); let res; t.mock.method(globalThis, "fetch", async () => res());
    res = () => Response.json({ error: { status: "RESOURCE_EXHAUSTED", message: "Quota exceeded for metric: search, limit: 0", details: [{ violations: [{ quotaId: "SearchPerDay-FreeTier", quotaValue: "0", quotaDimensions: { model: "gemini-x" } }] }] } }, { status: 429 });
    await assert.rejects(probe({ apiKey: "k" }, "gemini-x", "suche"), (e) => /nicht enthalten/.test(e.message) && e.tag); assert.deepEqual([got[0].kind, got[0].modell, got[0].status], ["Suche", "gemini-x", 429]); assert.match(got[0].grund, /limit: 0 ; SearchPerDay-FreeTier Grenze 0 gemini-x/);
    res = () => Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: '{"a":"privat"}' }] } }] }); await askJson({ apiKey: "k" }, "s", [{ role: "user", parts: [{ text: "Geheimnis" }] }], {}); await search({ apiKey: "k" }, "Geheimnis"); assert.match(got[2].info, /ohne Suchdaten/); assert.ok(!/privat|Geheimnis/.test(JSON.stringify(got)));
    res = () => { throw new TypeError("Load failed"); }; await assert.rejects(search({ apiKey: "k" }, "x")); assert.match(got[3].grund, /Load failed/); watch.on = null;
});
