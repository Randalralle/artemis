// Rechnet in einem eigenen Faden, damit die Seite dabei nicht ruckelt
import { taktHoeren, taktRiff, taktTrennen } from "./hoeren.js";
const F = { taktHoeren, taktRiff, taktTrennen };
onmessage = (e) => { const [nr, name, x] = e.data; let r; try { r = F[name](...x); } catch (f) { return postMessage([nr, null, String(f)]); } postMessage([nr, r], ["rl", "rr", "sl", "sr"].filter((k) => r[k]).map((k) => r[k].buffer)); };
