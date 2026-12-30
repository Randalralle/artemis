// Rechnet in einem eigenen Faden, damit die Seite dabei nicht ruckelt
import { taktHoeren } from "./hoeren.js";
onmessage = (e) => postMessage(taktHoeren(...e.data));
