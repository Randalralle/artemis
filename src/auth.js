"use strict";
// Anmeldung: ein Passwort, beim ersten Start mit einem Code eingerichtet, den nur sieht, wer Zugriff auf den Raspberry Pi hat.
const crypto = require("crypto"), fs = require("fs"), path = require("path");
const DAYS = 90, MAX_FAILS = 8, WINDOW = 15 * 60000;
const fail = (status, message) => Object.assign(new Error(message), { status });
const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(String(a))), Buffer.from(sha(String(b))));
const scrypt = (password, salt) => new Promise((resolve, reject) => crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? reject(e) : resolve(k.toString("hex")))));

class Auth {
    constructor(store) {
        this.store = store;
        this.fails = new Map();
        this.data = store.load("anmeldung", () => ({ salt: "", hash: "", sessions: [] }));
        this.codeFile = path.join(store.dir, "einrichtungscode.txt");
        if (!this.ready()) {
            this.code = fs.existsSync(this.codeFile) ? fs.readFileSync(this.codeFile, "utf8").trim() : "";
            if (!/^\d{8}$/.test(this.code)) {
                this.code = String(crypto.randomInt(10000000, 100000000));
                fs.writeFileSync(this.codeFile, this.code + "\n", { mode: 0o600 });
            }
        }
    }

    ready() { return Boolean(this.data.hash); }

    guard(ip) {
        const now = Date.now(), list = (this.fails.get(ip) || []).filter((t) => now - t < WINDOW);
        if (this.fails.size > 1000) this.fails.clear();
        this.fails.set(ip, list);
        if (list.length >= MAX_FAILS) throw fail(429, "Zu viele Versuche. Warte bitte eine Viertelstunde.");
        // Schon vor der Prüfung zählen, damit gleichzeitige Versuche die Grenze nicht umgehen
        list.push(now);
    }

    async setup(ip, code, password) {
        if (this.ready()) throw fail(409, "Artemis ist schon eingerichtet.");
        this.guard(ip);
        if (!same(String(code || "").trim(), this.code)) throw fail(403, "Der Einrichtungscode stimmt nicht.");
        await this.setPassword(password, true);
        this.fails.delete(ip);
        fs.rmSync(this.codeFile, { force: true });
        return this.open();
    }

    async setPassword(password, first) {
        if (typeof password !== "string" || password.length < 10 || password.length > 200) throw fail(400, "Das Passwort braucht mindestens 10 Zeichen.");
        const salt = crypto.randomBytes(16).toString("hex"), hash = await scrypt(password, salt);
        if (first && this.ready()) throw fail(409, "Artemis ist schon eingerichtet.");
        Object.assign(this.data, { salt, hash, sessions: [] });
        this.store.save("anmeldung");
    }

    async check(ip, password) {
        this.guard(ip);
        if (!this.ready() || typeof password !== "string" || password.length > 200 || !same(await scrypt(password, this.data.salt), this.data.hash)) throw fail(403, "Das Passwort stimmt nicht.");
        this.fails.delete(ip);
    }

    async login(ip, password) { await this.check(ip, password); return this.open(); }

    async change(ip, old, password) { await this.check(ip, old); await this.setPassword(password); return this.open(); }

    open() {
        const token = crypto.randomBytes(32).toString("hex"), now = Date.now();
        this.data.sessions = this.data.sessions.filter((s) => s.until > now).slice(-19).concat({ id: sha(token), until: now + DAYS * 86400000 });
        this.store.save("anmeldung");
        return { token, maxAge: DAYS * 86400 };
    }

    valid(token) { return Boolean(token) && this.data.sessions.some((s) => s.id === sha(token) && s.until > Date.now()); }

    close(token) { this.data.sessions = this.data.sessions.filter((s) => s.id !== sha(token || "")); this.store.save("anmeldung"); }
}

module.exports = { Auth, fail };
