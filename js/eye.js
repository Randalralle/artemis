// Artemis sieht: Fotos aus der Mediathek und die Kamera dieses Geräts. Bilder werden verkleinert, gehen nur an die gewählte KI und werden nicht gespeichert.
const fail = (m) => Object.assign(new Error(m), { friendly: true }), EDGE = 1024;
export const fit = (w, h, edge = EDGE) => { const k = Math.min(1, edge / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
function shrink(source, w, h, edge) {
    const canvas = document.createElement("canvas"); [canvas.width, canvas.height] = fit(w, h, edge); canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.82).split(",")[1] || ""; if (data.length < 500) throw fail("Das Bild ist leer. Versuch es noch einmal."); return { data, canvas };
}
export async function photo(file, edge) {
    let b; try { b = await createImageBitmap(file); } catch (e) { throw fail("Diese Datei kann ich nicht öffnen. Nimm ein Foto oder ein PDF."); }
    try { return shrink(b, b.width, b.height, edge); } finally { b.close(); }
}
// Eine angehängte Datei: Fotos werden verkleinert, ein PDF geht so weiter, wie es ist. Alle drei KIs lesen beides.
export const DATEIEN = "image/*,application/pdf,.pdf", GROSS = 10;
const isPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
// So geht ein Anhang an die KI
export const anhang = (p) => ({ inlineData: { mimeType: p.pdf ? "application/pdf" : "image/jpeg", data: p.data, ...(p.pdf ? { name: p.pdf } : {}) } });
// Zusammen passen etwa 14 MB in eine Anfrage
export const passt = (l) => { if (l.reduce((n, p) => n + p.data.length * 0.75, 0) > 14e6) throw fail("Zusammen sind die Dateien zu groß. Nimm weniger auf einmal."); return l; };
export async function datei(file, edge) {
    if (!isPdf(file)) return photo(file, edge);
    if (file.size > GROSS * 1e6) throw fail(`Dieses PDF ist zu groß. Bis ${GROSS} MB kann ich lesen.`);
    let b; try { b = new Uint8Array(await file.arrayBuffer()); } catch (e) { throw fail("Diese Datei lässt sich nicht öffnen. Liegt sie noch in der iCloud, lade sie erst in der App „Dateien“."); }
    let head = ""; for (const x of b.subarray(0, 1024)) head += String.fromCharCode(x); if (!head.includes("%PDF-")) throw fail("Das ist kein lesbares PDF.");
    let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    const name = String(file.name || "").replace(/[\u0000-\u001f<>[\]]/g, "").trim().slice(-60) || "Dokument.pdf"; return { data: btoa(s), pdf: name, canvas: blatt(name) };
}
// Ein gezeichnetes Blatt steht im Gespräch für das PDF
function blatt(name) {
    const c = document.createElement("canvas"), x = c.getContext("2d"), stil = getComputedStyle(document.documentElement), farbe = stil.getPropertyValue("--accent").trim() || "#ff8ec6"; c.width = c.height = 288; c.setAttribute("role", "img"); c.setAttribute("aria-label", `PDF: ${name}`);
    x.fillStyle = "#1a1a1e"; x.fillRect(0, 0, 288, 288); x.strokeStyle = x.fillStyle = farbe; x.lineWidth = 7; x.lineJoin = x.lineCap = "round"; x.beginPath(); x.moveTo(98, 40); x.lineTo(164, 40); x.lineTo(196, 72); x.lineTo(196, 172); x.lineTo(98, 172); x.closePath(); x.moveTo(164, 40); x.lineTo(164, 72); x.lineTo(196, 72); x.stroke();
    x.textAlign = "center"; x.font = "700 34px system-ui, sans-serif"; x.fillText("PDF", 147, 142); x.fillStyle = "#f4f3f6"; x.font = "30px system-ui, sans-serif"; const kurz = name.replace(/\.pdf$/i, ""), t = (n) => (kurz.length > n ? kurz.slice(0, n - 1) + "…" : kurz); let n = kurz.length; while (n > 3 && x.measureText(t(n)).width > 256) n--; x.fillText(t(n), 144, 236); return c;
}
export class Eye {
    constructor(box, video) { Object.assign(this, { box, video, stream: null, side: "environment" }); }
    get on() { return Boolean(this.stream); }
    async open(side = this.side) {
        if (this.on && side === this.side) return;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw fail("Dieses Gerät gibt mir keine Kamera.");
        this.close(); this.side = side; const turn = (this.turn = {});
        let s; try { s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: side }, width: { ideal: 1280 } }, audio: false }); }
        catch (e) { throw fail(e.name === "NotAllowedError" ? "Die Kamera ist nicht erlaubt. Erlaube sie in den iPhone-Einstellungen unter Apps, Safari, Kamera." : "Die Kamera ließ sich nicht öffnen."); }
        // Inzwischen geschlossen oder minimiert
        if (this.turn !== turn || document.hidden) { s.getTracks().forEach((t) => t.stop()); throw fail("Die Kamera ist wieder zu."); }
        this.stream = s; this.box.hidden = false; this.video.classList.toggle("spiegel", side === "user"); this.video.srcObject = s;
        s.getVideoTracks()[0].addEventListener("ended", () => { if (this.stream === s) this.close(); });
        try { await this.video.play(); } catch (e) { /* das erste Bild kommt gleich */ }
        for (let i = 0; i < 40 && !this.video.videoWidth; i++) await new Promise((ok) => setTimeout(ok, 100));
        // Kurz warten, bis die Helligkeit stimmt
        await new Promise((ok) => setTimeout(ok, 500));
    }
    flip() { return this.open(this.side === "user" ? "environment" : "user"); }
    frame() { if (!this.on || !this.video.videoWidth) throw fail("Die Kamera zeigt noch kein Bild."); return shrink(this.video, this.video.videoWidth, this.video.videoHeight); }
    close() { this.turn = null; if (this.stream) this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; this.video.srcObject = null; this.box.hidden = true; if (this.taken) this.taken(null); }
    // Kamera für ein einzelnes Bild: öffnet sie, wartet auf „Aufnehmen“ und schließt sie wieder. null, wenn doch nicht.
    async shoot() {
        this.box.classList.add("foto");
        try { await this.open("environment"); return await new Promise((ok) => { this.taken = ok; }); } finally { this.taken = null; this.box.classList.remove("foto"); this.close(); }
    }
}
