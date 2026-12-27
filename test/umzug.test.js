import test from "node:test";
import assert from "node:assert";
import { isSafe, lock, unlock, pack, unpack } from "../js/safe.js";
import { normalize } from "../js/data.js";
const KEY = "beispiel-schluessel-0123456789", local = { apiKey: KEY, model: "gemini-3.6-flash", optik: { grund: "sterne", stand: 1 }, musik: { herz: [{ titel: "a" }] }, kalender: { x: 1 }, drive: { client: "1-a.apps.googleusercontent.com", mail: "a@example.com", kal: true, token: "geheim", until: 9e15, stand: 5 } };
test("Umzugsdatei: verschlüsselt hin und zurück", async () => {
    const x = JSON.parse(JSON.stringify(await lock(pack(local, normalize({ seele: { name: "Luna" }, erinnerungen: [], gespraech: [] })), "ein Päßwort"))), t = JSON.stringify(x);
    assert.ok(isSafe(x) && !isSafe({ seele: {} }) && !isSafe(null)); for (const w of [KEY, "geheim", "Luna", "example.com"]) assert.ok(!t.includes(w));
    const raw = await unlock(x, "ein Päßwort"); assert.ok(!JSON.stringify(raw).includes("geheim"));
    const { teil, daten } = unpack(raw, {}); assert.equal(teil.apiKey, KEY); assert.deepEqual(teil.drive, { client: "1-a.apps.googleusercontent.com", mail: "a@example.com", kal: true, schreib: false }); assert.equal(daten.seele.name, "Luna"); assert.ok(!("kalender" in teil));
    await assert.rejects(unlock(x, "falsches Wort"), /passt nicht/); await assert.rejects(unlock({ ...x, daten: "AAAA" }, "ein Päßwort"), /passt nicht/); await assert.rejects(unlock({ ...x, version: 9 }, "x"), /kennt/); await assert.rejects(lock({}, "kurz"), /8 Zeichen/);
});
test("Umzugsdatei: nur gültige Teile, bestehendes Drive bleibt", () => {
    assert.deepEqual(unpack({ apiKey: "x y", model: "<b>", drive: { client: "böse.de" }, wetter: { lat: "1" }, halt: [], optik: 3 }, {}).teil, {});
    assert.ok(!("drive" in unpack(pack(local, null), { drive: { client: "2", mail: "b@example.com" } }).teil));
});
