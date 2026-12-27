import test from "node:test";
import assert from "node:assert";
import { Dates, body, plan, say } from "../js/termin.js";
import * as drive from "../js/drive.js";
import { ALL, Chat } from "../js/chat.js";
import { Will } from "../js/will.js";
import { Soul } from "../js/soul.js";
import { normalize } from "../js/data.js";

test("Termin verstehen: Zeit, Dauer, ganztägig, Wiederholung", () => {
    let e = plan("Zahnarzt", "2027-01-04T14:00", "Leipzig"); assert.match(e.id, /^[0-9a-f]{32}$/); assert.equal(e.bis, "2027-01-04T15:00"); assert.equal(say(e), "Zahnarzt, Montag, 4. Januar 2027, 14:00 bis 15:00 Uhr, Leipzig");
    assert.equal(body(e).start.dateTime, "2027-01-04T14:00:00"); assert.ok(body(e).start.timeZone); assert.equal(body(e).location, "Leipzig");
    assert.equal(plan("Feier", "2026-12-31T23:30").bis, "2027-01-01T00:30");
    e = plan("Oma", "2027-02-28, jährlich"); assert.deepEqual([body(e).start, body(e).end, body(e).recurrence], [{ date: "2027-02-28" }, { date: "2027-03-01" }, ["RRULE:FREQ=YEARLY"]]); assert.match(say(e), /ganztägig, jährlich/);
    e = plan("Urlaub", "2027-07-01 bis 2027-07-14"); assert.equal(body(e).end.date, "2027-07-15");
    for (const z of ["", "morgen", "2027-02-30", "2027-01-04T25:00", "2027-01-04T14:00 bis 2027-01-04T13:00", "2027-01-04T14:00 bis 2027-01-05"]) assert.throws(() => plan("x", z), (x) => x.friendly); assert.throws(() => plan("", "2027-01-04"), (x) => x.friendly);
});
test("Eintragen: wartet ohne Erlaubnis, nie doppelt, rückgängig", async (t) => {
    let l = { drive: { client: "c", token: "t", until: Date.now() + 3e6, kal: true } }, job; const calls = []; t.mock.method(globalThis, "fetch", async (u, o) => { calls.push([o.method, u, o.body && JSON.parse(o.body)]); return job(); });
    const d = new Dates(() => l, async (x) => { l = { ...l, ...x }; }), at = "2027-01-04T14:00"; assert.equal((await d.add(plan("Zahnarzt", at))).stand, "wartet"); await d.add(plan("zahnarzt", at)); assert.equal(d.open.length, 1); assert.equal(calls.length, 0);
    l.drive.schreib = true; job = () => { throw new Error("weg"); }; await assert.rejects(d.flush()); assert.equal(d.open.length, 1);
    // Kam beim ersten Mal doch an: Google kennt die Kennung schon
    job = () => new Response("{}", { status: 409 }); await d.flush(); assert.equal(calls[0][2].id, calls[1][2].id); assert.deepEqual([d.open.length, d.fresh.length], [0, 1]);
    assert.equal((await d.add(plan("Zahnarzt", at))).stand, "schon"); assert.equal(calls.length, 2);
    job = () => new Response(null, { status: 204 }); await d.undo(d.fresh[0].id); assert.equal(calls[2][0], "DELETE"); assert.equal(d.fresh.length, 0);
    job = () => new Response('{"error":{"errors":[{"reason":"insufficientPermissions"}]}}', { status: 403 }); await assert.rejects(d.add(plan("B", at)), /Erlaubnis/); assert.equal(d.may, false); assert.equal(d.open.length, 1);
    l.drive.schreib = true; job = () => new Response("{}", { status: 401 }); await assert.rejects(d.flush()); assert.equal(d.ready, false); assert.equal(d.may, true);
});
test("Schreibrecht nur, wenn verlangt und erteilt", () => {
    const f = "https://www.googleapis.com/auth/", u = (x) => drive.loginUrl({ client: "c" }, "h", "s", false, x); assert.ok(!u({ kal: true }).includes("calendar.events")); assert.ok(u({ kal: true, schreib: true }).includes("calendar.events"));
    assert.equal(drive.readReturn(`#state=s&access_token=t&scope=${f}drive.file+${f}calendar.readonly`, "s").schreib, false); assert.equal(drive.readReturn(`#state=s&access_token=t&scope=${f}drive.file+${f}calendar.readonly+${f}calendar.events`, "s").schreib, true);
});
test("Im Gespräch: erst eintragen, dann antworten. Von selbst nie", async () => {
    const state = { data: normalize(null) }, replies = [{ antwort: "Moment", aktion: "termin", aktion_text: "Zahnarzt", aktion_ziel: "Leipzig", aktion_zeit: "2027-01-04T14:00 bis 2027-01-04T15:00, wöchentlich" }, { antwort: "Steht drin." }], chat = new Chat(state, new Soul(state), async () => replies.shift(), async () => {}); let asked;
    chat.tools = { design: "", changed() {}, look: async (...a) => { asked = a; return { text: "Eingetragen", tat: "Im Kalender: Zahnarzt" }; } }; await chat.send("Trag ein"); assert.deepEqual(asked, ["termin", "Zahnarzt", "Leipzig", "2027-01-04T14:00 bis 2027-01-04T15:00, wöchentlich"]); assert.deepEqual([chat.log.at(-1).text, chat.log.at(-1).tat], ["Steht drin.", "Im Kalender: Zahnarzt"]);
    assert.ok(ALL.includes("termin")); assert.ok(!new Will({ chat, get: () => ({}), set() {}, free: () => true, playing: () => false }).skills().includes("termin"));
});
