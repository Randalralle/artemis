// Speicher auf dem Gerät (IndexedDB). Daten werden beim Speichern mit dem vorhandenen Stand zusammengeführt,
// damit sich zwei offene Fenster nicht gegenseitig überschreiben.
import { normalize, merge } from "./data.js";
let db;

function open() {
    return db || (db = new Promise((resolve, reject) => {
        const r = indexedDB.open("artemis", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("fach");
        r.onsuccess = () => { r.result.onclose = () => { db = null; }; resolve(r.result); };
        r.onerror = () => { db = null; reject(r.error); };
    }));
}
async function change(key, make) {
    const base = await open();
    return new Promise((resolve, reject) => {
        const t = base.transaction("fach", "readwrite", { durability: "strict" }), s = t.objectStore("fach"), g = s.get(key);
        let value;
        g.onsuccess = () => { try { value = make(g.result); s.put(value, key); } catch (e) { t.abort(); reject(e); } };
        t.oncomplete = () => resolve(value);
        t.onerror = t.onabort = () => reject(t.error || new Error("Speichern hat nicht geklappt."));
    });
}
export const saveData = (data) => change("daten", (old) => (old ? merge(normalize(old), data) : data));
export const loadData = () => change("daten", (old) => normalize(old));
export const changeLocal = (part) => change("lokal", (old) => ({ ...(old || {}), ...part }));
// Anzeigentexte und noch nicht ausgewertete Suchergebnisse. Sie bleiben auf dem Gerät.
export const loadFinds = () => change("funde", (old) => old || {});
// Die amtliche Rückrufliste, damit sie auch ohne Netz da ist
export const loadRecalls = () => change("rueckrufe", (old) => old || {});
export const saveRecalls = (x) => change("rueckrufe", () => x);
// Sicherungen auf dem Gerät: die letzten zehn Stände von Gedächtnis und Seele
export const loadSaves = () => change("sicherungen", (old) => old || []);
export const changeSaves = (make) => change("sicherungen", (old) => make(old || []).slice(-10));
export const changeFinds = (make) => change("funde", (old) => make(old || {}));
