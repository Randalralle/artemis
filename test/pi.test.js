import test from "node:test";
import assert from "node:assert";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn } from "node:child_process";
import { parsePi, validPi } from "../js/pi.js";
import { pack, unpack } from "../js/safe.js";
const KEY = "0123456789abcdef".repeat(3);
test("Pi-Code: Umbrüche egal, Fremdes abgelehnt, zieht mit um", () => {
    const x = parsePi(`https://artemis-musik.tail1234.ts.net#${KEY.slice(0, 20)}\n ${KEY.slice(20)} `); assert.deepEqual(x, { host: "artemis-musik.tail1234.ts.net", key: KEY });
    for (const t of ["", "a.ts.net", `böse.de#${KEY}`, `a.b.ts.net.evil.com#${KEY}`, `a.b.ts.net/x#${KEY}`, `u@a.b.ts.net#${KEY}`, "a.b.ts.net#kurz"]) assert.equal(parsePi(t), null, t);
    assert.deepEqual(unpack(pack({ pi: x }, null), {}).teil.pi, x); assert.ok(!("pi" in unpack({ pi: { host: "x.de", key: KEY } }, {}).teil)); assert.ok(!validPi(null));
});
test("Musikdienst: nur mit Schlüssel, Teilabruf, Liste, Fehler", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "artemis-")), port = 20000 + Math.floor(Math.random() * 20000); fs.writeFileSync(path.join(dir, "schluessel"), KEY + "\n");
    // Ein gespieltes yt-dlp: ein Lied geht, eines nicht
    fs.writeFileSync(path.join(dir, "yt-dlp"), `#!/bin/bash
case "$*" in *--help*) echo --js-runtimes; exit;; *--flat-playlist*) echo '{"id":"abcdefghij1","title":"Eins","uploader":"Wer - Topic","duration":9}'; echo '{"id":"abcdefghij2","title":"[Private video]"}'; exit;; *kaputt*) echo "ERROR: Video unavailable" >&2; exit 1;; esac
echo x >> "${dir}/aufrufe"; while [ $# -gt 0 ]; do [ "$1" = -o ] && O="$2"; shift; done; sleep .3; printf 0123456789 > "\${O/\\%(ext)s/m4a}"
`, { mode: 0o700 });
    const p = spawn(process.execPath, [new URL("../pi/musik.cjs", import.meta.url).pathname], { env: { ...process.env, ARTEMIS_MUSIK: dir, PORT: port } }), get = (u, h) => fetch(`http://127.0.0.1:${port}/${u}${u.includes("?") ? "&" : "?"}k=${KEY}`, { headers: h });
    try {
        await new Promise((ok) => p.stdout.once("data", ok));
        assert.equal((await fetch(`http://127.0.0.1:${port}/hallo?k=falsch`)).status, 403); assert.equal((await fetch(`http://127.0.0.1:${port}/ton/abcdefghij1`)).status, 403);
        const h = await get("hallo"); assert.equal(h.headers.get("access-control-allow-origin"), "https://randalralle.github.io"); assert.equal((await h.json()).ok, true);
        const two = await Promise.all([get("ton/abcdefghij1", { range: "bytes=0-1" }), get("ton/abcdefghij1")]); assert.equal(two[0].status, 206); assert.equal(two[0].headers.get("content-range"), "bytes 0-1/10"); assert.equal(await two[0].text(), "01"); assert.equal(await two[1].text(), "0123456789");
        assert.equal(fs.readFileSync(path.join(dir, "aufrufe"), "utf8"), "x\n"); assert.equal(await (await get("ton/abcdefghij1", { range: "bytes=-3" })).text(), "789"); assert.equal((await get("ton/abcdefghij1", { range: "bytes=50-" })).status, 416);
        const b = await get("ton/kaputtkaput"); assert.equal(b.status, 502); assert.match((await b.json()).fehler, /unavailable/);
        assert.deepEqual((await (await get("liste/PL1234567890")).json()).lieder, [{ id: "abcdefghij1", titel: "Eins", wer: "Wer", dauer: 9 }]);
        for (const u of ["ton/..%2fschluessel", "schluessel", "ton/", "liste/a;b"]) assert.equal((await get(u)).status, 404, u); assert.equal((await fetch(`http://127.0.0.1:${port}/hallo?k=${KEY}`, { method: "POST" })).status, 405);
        assert.deepEqual(fs.readdirSync(path.join(dir, "lieder")), ["v_abcdefghij1.m4a"]);
    } finally { p.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
});
