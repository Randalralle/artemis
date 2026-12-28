// Die Farben aller Zeichnungen an einer Stelle. „blau“ ist die Hauptfarbe, ein Look kann alle fünf ändern.
export const TONES5 = ["blau", "rosa", "gelb", "flieder", "tuerkis"], PLAIN = { blau: "#8AB4F8", rosa: "#F28BB8", gelb: "#FDD663", flieder: "#C5A3F5", tuerkis: "#78D9C6", weiss: "#F5F5F4" };
export const COL = { blau: "var(--accent)", rosa: "var(--p-rosa)", gelb: "var(--p-gelb)", flieder: "var(--p-flieder)", tuerkis: "var(--p-tuerkis)", weiss: "#F5F5F4" };
// Feste Farben für ein Bild, das außerhalb der Seite gebraucht wird
export const solid = (svg, p = PLAIN) => svg.replace(/var\(--(?:p-)?(\w+)\)/g, (_, k) => p[k === "accent" ? "blau" : k] || PLAIN.blau);
