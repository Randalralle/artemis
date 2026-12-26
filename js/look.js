// Das Aussehen: Schriften, Farben und Zeichen für Artemis
export const FONTS = { "poiret-one": "Poiret", "josefin-sans": "Josefin", raleway: "Raleway", quicksand: "Quicksand", figtree: "Figtree", comfortaa: "Comfortaa", orbitron: "Orbitron", audiowide: "Audiowide", cinzel: "Cinzel", megrim: "Megrim" };
export const SYMBOLS = { punkt: "Leuchtpunkt", herz: "Herz", stern: "Stern", mond: "Mond", auge: "Auge", kristall: "Kristall", puls: "Herzschlag", buchstabe: "Buchstabe" };
const PATH = { herz: "M12 20C4 14 3 10.5 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5c0 2-1 5.5-9 11.5z", stern: "M12 2.5l2.3 7.2 7.2 2.3-7.2 2.300L12 21.5l-2.3-7.200L2.5 12l7.2-2.300z", mond: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z", auge: "M2 12c4-6 16-6 20 0-4 6-16 6-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", kristall: "M12 2l6 7-6 13L6 9zM6 9h12M12 2v20", puls: "M1 12h6l2-4 3 10 3-14 2 8h6" };
export function symbol(box, kind, name) {
    const key = kind + (kind === "buchstabe" ? name[0] : ""); if (box.dataset.key === key) return;
    box.dataset.key = key; box.dataset.symbol = kind; box.replaceChildren();
    if (kind === "punkt") return;
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    const e = document.createElementNS(s.namespaceURI, kind === "buchstabe" ? "text" : "path");
    if (kind === "buchstabe") { e.setAttribute("x", 12); e.setAttribute("y", 19); e.setAttribute("text-anchor", "middle"); e.textContent = [...name][0].toUpperCase(); } else { e.setAttribute("d", PATH[kind]); if (kind === "puls") e.setAttribute("pathLength", 100); }
    s.append(e); box.append(s);
}
