// Nachschlagen in der deutschen Wikipedia, ohne KI und ohne Schlüssel. Hinaus geht nur das Stichwort.
const API = "https://de.wikipedia.org/w/api.php?format=json&origin=*&action=query";
// frage dient zum Aussuchen der passenden Absätze und wird nicht verschickt. Liefert { text, quellen, von } oder null.
export async function lookup(frage, stichwort = "", wait = 800) {
    const all = [...new Set(String(frage || "").replace(/^\s*\S+/, "").match(/[A-Za-zÄÖÜäöüß][A-Za-zÄÖÜäöüß-]{3,}/g) || [])], nouns = all.filter((w) => /^[A-ZÄÖÜ]/.test(w)).slice(0, 4), w = nouns.length ? nouns : [...all].sort((a, b) => b.length - a.length).slice(0, 2);
    const tries = [...new Set([String(stichwort || "").trim(), w.slice(0, 2).join(" "), w[0], w[1]].filter(Boolean))];
    for (const [i, t] of tries.entries()) {
        if (i) await new Promise((r) => setTimeout(r, wait));
        const r = await fetch(`${API}&generator=search&gsrlimit=1&prop=extracts&explaintext=1&exlimit=1&gsrsearch=${encodeURIComponent(t.slice(0, 80))}`, { signal: AbortSignal.timeout(8000), referrerPolicy: "no-referrer" }).catch(() => null), d = r && r.ok ? await r.json().catch(() => null) : null;
        const hit = Object.values((d && d.query && d.query.pages) || {})[0]; if (!hit || !hit.title) continue;
        const parts = String(hit.extract || "").split(/\n+/).map((x) => x.trim()).filter((x) => x.length > 60 && !/^=/.test(x)); if (!parts.length) continue;
        const stems = all.map((x) => x.toLowerCase().slice(0, 6)), worth = (x) => stems.filter((y) => x.toLowerCase().includes(y)).length;
        const best = parts.slice(1).map((x, n) => ({ x, n, p: worth(x) })).filter((o) => o.p).sort((a, b) => b.p - a.p || a.n - b.n).slice(0, 3).sort((a, b) => a.n - b.n).map((o) => o.x.slice(0, 650));
        return { text: [`Aus dem Wikipedia-Artikel „${hit.title}“:`, parts[0].slice(0, 500), ...best].join("\n"), quellen: [{ t: `Wikipedia: ${hit.title}`.slice(0, 80), u: `https://de.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, "_"))}` }], von: "Wikipedia" };
    }
    return null;
}
