import test from "node:test";
import assert from "node:assert";
import { frei } from "../js/tools.js";
test("Freie Musik: nur frei Abspielbares, ohne Wort das Beliebte", async () => {
    const old = globalThis.fetch, urls = [], gut = { id: "JajjkjY", title: "Body Rock", user: { name: "Coop" }, duration: 176, is_streamable: true, access: { stream: true } }; let data = [gut, { ...gut, id: "abc12", is_stream_gated: true }, { ...gut, id: "abc13", access: { stream: false } }, { ...gut, id: "abc14", duration: 20 }, { ...gut, id: "../x" }];
    globalThis.fetch = async (u) => { urls.push(String(u)); return new Response(JSON.stringify({ data })); };
    try {
        assert.deepEqual(await frei("Rock"), [{ art: "frei", titel: "Body Rock", wer: "Coop", url: "https://api.audius.co/v1/tracks/JajjkjY/stream?app_name=Artemis" }]); await frei("");
        assert.match(urls[0], /search\?query=Rock/); assert.match(urls[1], /trending\?/); data = []; await assert.rejects(frei("xyz"), /nicht gefunden/);
    } finally { globalThis.fetch = old; }
});
