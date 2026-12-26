// Zuhören und Sprechen. Aufgenommen wird nur nach einem Tippen, das Aufschreiben übernimmt Gemini, das Vorlesen das Gerät.
const fail = (m) => Object.assign(new Error(m), { friendly: true }), RATE = 16000, QUIET = 1600, MAX = 60000;

// Fertige Aufnahme als WAV mit 16 kHz, das versteht Gemini von jedem Gerät
export function wav(f) {
    const b = new DataView(new ArrayBuffer(44 + f.length * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    s(0, "RIFF"); b.setUint32(4, 36 + f.length * 2, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, RATE, true); b.setUint32(28, RATE * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, f.length * 2, true);
    f.forEach((x, i) => b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
    return new Uint8Array(b.buffer);
}
export function base64(u) { let s = ""; for (let i = 0; i < u.length; i += 8190) s += btoa(String.fromCharCode(...u.subarray(i, i + 8190))); return s; }
// Kurze Stücke, denn sehr lange Texte brechen manche Geräte ab
export function pieces(text) {
    const out = [];
    for (const s of String(text).replace(/[*#_`]/g, "").replace(/https?:\S+/g, "Link").match(/[^.!?…\n]+[.!?…]*\s*/g) || []) {
        let r = s.trim();
        while (r.length > 220) { const i = r.lastIndexOf(" ", 220), n = i > 50 ? i : 220; out.push(r.slice(0, n)); r = r.slice(n).trim(); }
        if (/[\p{L}\p{N}]/u.test(r)) out.push(r);
    }
    return out;
}

export class Voice {
    // changed() meldet: "" bereit, "hört zu", "schreibt mit", "spricht"
    constructor(changed) { this.changed = changed; this.state = ""; this.level = 0; }
    set(s) { this.state = s; if (!s) this.level = 0; this.changed(); }
    get voices() { return window.speechSynthesis ? speechSynthesis.getVoices().filter((v) => /^de/i.test(v.lang)) : []; }
    // Das iPhone erlaubt Ton nur, wenn beim Tippen einmal gesprochen wurde
    unlock() { if (window.speechSynthesis && !this.open) { this.open = true; const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } }

    async listen() {
        if (!navigator.mediaDevices || !window.MediaRecorder) throw fail("Dieser Browser kann nicht zuhören.");
        const ctx = new AudioContext(); ctx.resume().catch(() => {});
        let stream;
        this.set("hört zu");
        try {
            try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
            catch (e) { throw fail(e.name === "NotAllowedError" ? "Das Mikrofon ist nicht erlaubt. Schalte es in den Einstellungen des Browsers für Artemis frei." : "Es ist kein Mikrofon zu finden."); }
            const rec = new MediaRecorder(stream), parts = [], an = ctx.createAnalyser(), buf = new Float32Array(an.fftSize = 1024), done = new Promise((ok) => { rec.onstop = ok; });
            ctx.createMediaStreamSource(stream).connect(an);
            rec.ondataavailable = (e) => parts.push(e.data);
            rec.start();
            const start = Date.now(); let floor = 0.01, heard = 0, last = start, cancelled = false;
            this.stop = (drop) => { cancelled = cancelled || Boolean(drop); if (rec.state !== "inactive") rec.stop(); };
            const timer = setInterval(() => {
                an.getFloatTimeDomainData(buf);
                const v = Math.sqrt(buf.reduce((n, x) => n + x * x, 0) / buf.length), t = Date.now();
                // Der Grundpegel folgt dem Raum, damit auch neben einem Lüfter Schluss erkannt wird
                floor = v < floor ? v * 0.5 + floor * 0.5 : floor + (v - floor) * 0.004;
                this.level = Math.min(1, v * 8);
                if (v > Math.max(0.012, floor * 2.5)) { heard++; last = t; }
                if ((heard > 3 && t - last > QUIET) || (heard <= 3 && t - start > 8000) || t - start > MAX) this.stop();
            }, 80);
            stream.getTracks()[0].onended = () => this.stop();
            await done; clearInterval(timer); this.level = 0;
            stream.getTracks().forEach((t) => t.stop());
            if (cancelled || !heard) return null;
            this.set("schreibt mit");
            const a = await ctx.decodeAudioData(await new Blob(parts, { type: rec.mimeType }).arrayBuffer()), off = new OfflineAudioContext(1, Math.max(1, Math.ceil(a.duration * RATE)), RATE), src = off.createBufferSource();
            src.buffer = a; src.connect(off.destination); src.start();
            return base64(wav((await off.startRendering()).getChannelData(0)));
        } catch (e) { throw e.friendly ? e : (console.error(e), fail("Die Aufnahme hat nicht geklappt.")); }
        finally { this.stop = null; if (stream) stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); this.set(""); }
    }

    async speak(text, { stimme, tempo } = {}) {
        if (!window.speechSynthesis) return;
        const voice = this.voices.find((v) => v.voiceURI === stimme) || this.voices[0];
        speechSynthesis.cancel(); this.set("spricht");
        let go = true; this.stop = () => { go = false; speechSynthesis.cancel(); };
        try {
            for (const p of pieces(text)) {
                if (!go) break;
                await new Promise((ok) => {
                    const u = this.u = new SpeechSynthesisUtterance(p); u.lang = "de-DE"; if (voice) u.voice = voice; u.rate = tempo || 1;
                    // Falls das Gerät nie meldet, dass es fertig ist
                    let t = setTimeout(ok, 5000); const end = () => { clearTimeout(t); ok(); };
                    u.onstart = () => { clearTimeout(t); t = setTimeout(ok, 6000 + p.length * 160); }; u.onend = u.onerror = end;
                    speechSynthesis.speak(u);
                });
            }
        } finally { this.stop = null; this.set(""); }
        return go;
    }
}
