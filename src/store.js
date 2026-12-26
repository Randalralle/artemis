"use strict";
// Speichert JSON-Dateien so, dass ein Stromausfall sie nicht zerstört. Nur der eigene Benutzer darf sie lesen.
const fs = require("fs"), path = require("path");

class Store {
    constructor(dir) {
        this.dir = dir;
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
        fs.chmodSync(dir, 0o700);
        this.cache = {};
    }

    file(name) { return path.join(this.dir, `${name}.json`); }

    load(name, fallback) {
        if (this.cache[name] !== undefined) return this.cache[name];
        const file = this.file(name);
        let value = fallback();
        if (fs.existsSync(file)) {
            try { value = JSON.parse(fs.readFileSync(file, "utf8")); }
            catch (e) {
                if (!(e instanceof SyntaxError)) throw e;
                // Nie überschreiben, was sich vielleicht noch retten lässt
                const aside = `${file}.defekt-${Date.now()}`;
                fs.renameSync(file, aside);
                console.error(`[Speicher] ${name} war beschädigt und liegt jetzt unter ${aside}`);
            }
        }
        return (this.cache[name] = value);
    }

    save(name, value) {
        if (value !== undefined) this.cache[name] = value;
        const file = this.file(name), tmp = `${file}.neu`;
        const fd = fs.openSync(tmp, "w", 0o600);
        try { fs.writeFileSync(fd, JSON.stringify(this.cache[name], null, 1)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
        fs.renameSync(tmp, file);
    }
}

module.exports = { Store };
