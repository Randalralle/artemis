// Zuhören und Sprechen. Aufgenommen wird nur nach einem Tippen, das Aufschreiben übernimmt Gemini, das Vorlesen das Gerät.
const fail = (m) => Object.assign(new Error(m), { friendly: true }), RATE = 16000, QUIET = 1600, MAX = 60000;

// Fertige Aufnahme als WAV mit 16 kHz, das versteht Gemini von jedem Gerät
export function wav(f, rate = RATE) {
    const b = new DataView(new ArrayBuffer(44 + f.length * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    s(0, "RIFF"); b.setUint32(4, 36 + f.length * 2, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, f.length * 2, true);
    f.forEach((x, i) => b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
    return new Uint8Array(b.buffer);
}
// Sind in der Aufnahme mindestens zehn Stücke zu 20 ms deutlich lauter als Stille?
export function spoken(f) { const w = RATE / 50; let n = 0; for (let i = 0; i + w <= f.length; i += w) { let e = 0; for (let k = i; k < i + w; k++) e += f[k] * f[k]; if (Math.sqrt(e / w) > 0.015) n++; } return n >= 10; }
export function base64(u) { let s = ""; for (let i = 0; i < u.length; i += 8190) s += btoa(String.fromCharCode(...u.subarray(i, i + 8190))); return s; }
// Kurze Stücke, denn sehr lange Texte brechen manche Geräte ab
export const plain = (t) => String(t).replace(/\s*\[[^\]\d]{2,40}\]\s*/g, " ").trim();
export function pieces(text) {
    const out = [];
    for (const s of String(text).replace(/[*#_`]/g, "").replace(/https?:\S+/g, "Link").match(/[^.!?…\n]+[.!?…]*\s*/g) || []) {
        let r = s.trim();
        while (r.length > 220) { const i = r.lastIndexOf(" ", 220), n = i > 50 ? i : 220; out.push(r.slice(0, n)); r = r.slice(n).trim(); }
        if (/[\p{L}\p{N}]/u.test(r)) out.push(r);
    }
    return out;
}

// Macht aus der Antwort saubere Töne: Dateikopf weg, Rauschen nach dem letzten Wort weg, weiche Ränder
export function sound(raw, rate) {
    if (raw.startsWith("RIFF")) {
        const u = (o, n) => { let x = 0; while (n--) x = x * 256 + raw.charCodeAt(o + n); return x; };
        let o = 12, data = "";
        while (o + 8 <= raw.length) { const id = raw.slice(o, o + 4), n = u(o + 4, 4); if (id === "fmt ") rate = u(o + 12, 4) || rate; if (id === "data") { data = raw.slice(o + 8, o + 8 + n); break; } o += 8 + n + (n % 2); }
        raw = data;
    }
    const n = raw.length >> 1, f = new Float32Array(n);
    for (let i = 0; i < n; i++) f[i] = (((raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8)) << 16) >> 16) / 32768;
    // Stücke zu 20 ms: still, Rauschen (sehr viele Nulldurchgänge) oder Stimme
    const w = Math.round(rate / 50), kind = (k) => { let e = 0, z = 0; for (let i = k * w; i < (k + 1) * w; i++) { e += f[i] * f[i]; if (i && f[i] < 0 !== f[i - 1] < 0) z++; } return Math.sqrt(e / w) < 0.006 ? 0 : z / w > 0.28 ? 1 : 2; };
    let k = Math.floor(n / w), last = k, noise = 0, gap = 0;
    while (last > 0 && kind(last - 1) !== 2) last--;
    // Zischlaute wie in „selbst“ gehören zum Wort. Rauschen ist lang oder kommt erst nach einer Pause.
    let end = last; for (let i = last; i < k; i++) { if (kind(i) === 1) { if (gap > 6) break; noise++; end = i + 1; } else gap++; if (noise > 20) { end = last; break; } }
    const cut = last ? Math.min(n, (end + 6) * w) : n, g = f.slice(0, cut), m = Math.min(cut, Math.round(rate / 40));
    for (let i = 0; i < m; i++) { g[cut - 1 - i] *= i / m; if (i < m / 4) g[i] *= i / (m / 4); }
    return { f: g, rate };
}

export class Voice {
    // changed() meldet: "" bereit, "Mikrofon startet", "hört zu", "schreibt mit", "spricht"
    constructor(changed) { this.changed = changed; this.state = ""; this.quiet = null; this.level = 0; }
    set(s) { this.state = s; if (!s) this.level = 0; this.changed(); }
    get voices() { return window.speechSynthesis ? speechSynthesis.getVoices().filter((v) => /^de/i.test(v.lang)) : []; }
    // Das iPhone erlaubt Ton nur, wenn beim Tippen einmal gesprochen wurde
    unlock() {
        if (this.open) return; this.open = true; const wait = [];
        if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; wait.push(new Promise((ok) => { u.onend = u.onerror = ok; })); speechSynthesis.speak(u); }
        const a = this.out = new Audio(); a.src = this.url = URL.createObjectURL(new Blob([wav(new Float32Array(800))], { type: "audio/wav" }));
        wait.push(new Promise((ok) => { a.onended = a.onerror = ok; a.play().catch(ok); }));
        this.quiet = Promise.all(wait);
    }
    // Sagt dem iPhone, wofür der Ton gerade da ist. Nach dem Mikrofon hängen Kopfhörer sonst im Telefonmodus fest.
    way(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} }

    // Spielt die Aufnahme von Gemini als normale Tondatei, denn die folgt Kopfhörern und Lautsprechern von selbst
    async play(got) {
        const { f, rate } = sound(got.raw, got.rate), n = f.length, a = this.out; if (!n) return;
        URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(new Blob([wav(f, rate)], { type: "audio/wav" }));
        let timer, limit;
        try {
            await new Promise((ok, no) => {
                const locked = () => no(fail("Der Ton ist gesperrt.")); let begun = false;
                this.halt = () => { a.pause(); ok(); }; a.onended = ok; a.onerror = locked;
                // Zieht jemand die Kopfhörer ab, hält das iPhone an. Dann soll es nicht laut weiterreden.
                a.onpause = () => { if (begun && !a.ended && this.stop) this.stop(); };
                limit = setTimeout(locked, 4000); a.src = this.url;
                a.play().then(() => { begun = true; clearTimeout(limit); limit = setTimeout(ok, (n / rate) * 1000 + 3000); }, locked);
                timer = setInterval(() => { const o = Math.floor(a.currentTime * rate), v = f.subarray(o, o + 512); this.level = v.length ? Math.min(1, Math.sqrt(v.reduce((x, y) => x + y * y, 0) / v.length) * 5) : 0; }, 80);
            });
        } finally { clearInterval(timer); clearTimeout(limit); a.onpause = a.onended = a.onerror = null; this.halt = null; }
    }

    async listen() {
        if (!navigator.mediaDevices || !window.MediaRecorder) throw fail("Dieser Browser kann nicht zuhören.");
        let ctx = new AudioContext(), stream, rec, parts, an, done, cancelled = false, live = false; ctx.resume().catch(() => {});
        const buf = new Float32Array(1024), pause = (ms) => new Promise((ok) => setTimeout(ok, ms)), release = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); };
        const read = () => { an.getFloatTimeDomainData(buf); if (buf.some((x) => x !== 0)) live = true; };
        // „hört zu“ erscheint erst, wenn wirklich Ton ankommt. Beim ersten Mal braucht das iPhone dafür einen Moment.
        this.stop = () => { cancelled = true; }; this.set("Mikrofon startet");
        try {
            await Promise.race([this.quiet, pause(700)]); this.quiet = null; this.way("play-and-record");
            for (let n = 0; n < 2 && !live && !cancelled; n++) {
                // Bleibt das Mikrofon stumm, wird es einmal frisch geöffnet
                if (n) { release(); await pause(150); ctx = new AudioContext(); ctx.resume().catch(() => {}); }
                try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
                catch (e) { throw fail(e.name === "NotAllowedError" ? "Das Mikrofon ist nicht erlaubt. Schalte es in den Einstellungen des Browsers für Artemis frei." : "Es ist kein Mikrofon zu finden."); }
                const mine = parts = []; rec = new MediaRecorder(stream); an = ctx.createAnalyser(); an.fftSize = 1024; done = new Promise((ok) => { rec.onstop = ok; });
                ctx.createMediaStreamSource(stream).connect(an); rec.ondataavailable = (e) => mine.push(e.data); rec.start();
                for (const t = Date.now(); !live && !cancelled && Date.now() - t < 1000;) { if (ctx.state !== "running") ctx.resume().catch(() => {}); await pause(50); read(); }
            }
            if (cancelled) return null;
            this.set("hört zu");
            const start = Date.now(); let floor = 0.01, heard = 0, last = start;
            this.stop = (drop) => { cancelled = cancelled || Boolean(drop); if (rec.state !== "inactive") rec.stop(); };
            const timer = setInterval(() => {
                read();
                const v = Math.sqrt(buf.reduce((n, x) => n + x * x, 0) / buf.length), t = Date.now();
                // Der Grundpegel folgt dem Raum, damit auch neben einem Lüfter Schluss erkannt wird
                floor = v < floor ? v * 0.5 + floor * 0.5 : floor + (v - floor) * 0.004;
                this.level = Math.min(1, v * 8);
                if (v > Math.max(0.012, floor * 2.5)) { heard++; last = t; }
                if ((heard > 3 && t - last > QUIET) || (heard <= 3 && t - start > (live ? 8000 : 15000)) || t - start > MAX) this.stop();
            }, 80);
            stream.getTracks()[0].onended = () => this.stop();
            await done; clearInterval(timer); this.level = 0;
            stream.getTracks().forEach((t) => t.stop());
            if (cancelled) return null;
            this.set("schreibt mit");
            const mute = () => fail("Vom Mikrofon kam kein Ton. Tippe bitte noch einmal.");
            const a = await ctx.decodeAudioData(await new Blob(parts, { type: rec.mimeType }).arrayBuffer()).catch((e) => { throw live ? e : mute(); }), off = new OfflineAudioContext(1, Math.max(1, Math.ceil(a.duration * RATE)), RATE), src = off.createBufferSource();
            src.buffer = a; src.connect(off.destination); src.start();
            const f = (await off.startRendering()).getChannelData(0);
            // Der Pegel kann auf dem iPhone ausfallen, dann entscheidet die Aufnahme selbst: mindestens 0,2 Sekunden Stimme
            if (!heard && !spoken(f)) { if (live) return null; throw mute(); }
            return base64(wav(f));
        } catch (e) { throw e.friendly ? e : (console.error(e), fail("Die Aufnahme hat nicht geklappt.")); }
        finally { this.stop = null; release(); this.way("auto"); this.set(""); }
    }

    // natural(stück) holt eine Aufnahme mit natürlicher Stimme. Klappt das nicht, liest das Gerät weiter.
    // Es spricht immer nur eine Ansage. Eine neue beendet die alte.
    async speak(...all) {
        const mine = this.turn = {}; if (this.state === "spricht" && this.stop) this.stop();
        while (this.busy) await this.busy;
        if (this.turn !== mine) return false;
        const job = this.say(...all); this.busy = job.catch(() => {}).then(() => { this.busy = null; });
        return job;
    }
    async say(text, { stimme, tempo } = {}, natural, note) {
        if (!window.speechSynthesis && !natural) return;
        const voice = this.voices.find((v) => v.voiceURI === stimme) || this.voices[0];
        if (window.speechSynthesis) speechSynthesis.cancel(); this.way("playback"); this.set("spricht");
        let go = true; this.stop = () => { go = false; if (window.speechSynthesis) speechSynthesis.cancel(); if (this.halt) this.halt(); if (this.leave) this.leave(); };
        try {
            let rest = pieces(text);
            if (natural && this.out) try {
                while (go && rest.length) {
                    let n = 0, size = 0; while (n < rest.length && (size += rest[n].length) < 900) n++;
                    const sound = await Promise.race([natural(rest.slice(0, n || 1).join(" ")), new Promise((ok) => { this.leave = ok; })]); this.leave = null;
                    if (!go) break;
                    await this.play(sound); rest = rest.slice(n || 1);
                }
            } catch (e) { if (!e.friendly) console.error(e); if (note) note(e); }
            if (!window.speechSynthesis) rest = [];
            for (const p of rest.map(plain).filter((x) => /[\p{L}\p{N}]/u.test(x))) {
                if (!go) break;
                await new Promise((ok) => {
                    const u = this.u = new SpeechSynthesisUtterance(p); u.lang = "de-DE"; if (voice) u.voice = voice; u.rate = tempo || 1;
                    // Falls das Gerät nie meldet, dass es fertig ist
                    let t = setTimeout(ok, 5000); const end = () => { clearTimeout(t); ok(); };
                    u.onstart = () => { clearTimeout(t); t = setTimeout(ok, 6000 + p.length * 160); }; u.onend = u.onerror = end;
                    speechSynthesis.speak(u);
                });
            }
        } finally { this.stop = null; this.way("auto"); this.set(""); }
        return go;
    }
}
