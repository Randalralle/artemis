// Artemis sieht: Fotos aus der Mediathek und die Kamera dieses Geräts. Bilder werden verkleinert, gehen nur an die gewählte KI und werden nicht gespeichert.
const fail = (m) => Object.assign(new Error(m), { friendly: true }), EDGE = 1024;
export const fit = (w, h, edge = EDGE) => { const k = Math.min(1, edge / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
function shrink(source, w, h, edge) {
    const canvas = document.createElement("canvas"); [canvas.width, canvas.height] = fit(w, h, edge); canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.82).split(",")[1] || ""; if (data.length < 500) throw fail("Das Bild ist leer. Versuch es noch einmal."); return { data, canvas };
}
export async function photo(file, edge) {
    let b; try { b = await createImageBitmap(file); } catch (e) { throw fail("Dieses Bild kann ich nicht öffnen. Nimm ein Foto als JPEG oder PNG."); }
    try { return shrink(b, b.width, b.height, edge); } finally { b.close(); }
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
