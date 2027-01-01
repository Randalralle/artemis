// Zeigt immer die neueste Fassung und startet auch ohne Netz. Anfragen an Google gehen hier nicht durch.
const CACHE = "artemis-63", FILES = ["./", "app.css", "icon.png", "icon.svg", "app.webmanifest", ...["poiret-one", "josefin-sans", "raleway", "quicksand", "figtree", "comfortaa", "orbitron", "audiowide", "cinzel", "megrim"].map((n) => `font/${n}.woff2`), "widget/Artemis.js", "spiele.css", ...["start", "kern", "seite", "teile", "welten", "hoeren", "takt-worker"].map((n) => `js/spiele/${n}.js`), ...["agenten", "app", "areas", "einkauf", "einkaufen", "kochen", "haushalt", "gemeinsam", "auge", "bau", "bezug", "blick", "einfall", "bericht", "brains", "chat", "choice", "clocks", "data", "drive", "eye", "find", "gehoer", "gemini", "github", "grow", "helpers", "home", "inner", "ketten", "abgleich", "ganzelieder", "hoerprobe", "nachschlagen", "echo", "erlebt", "malen", "pinsel", "galerie", "lied", "life", "look", "looks", "mensch", "mind", "motifs", "music", "ohr", "palette", "patterns", "pdf", "player", "pulse", "regeln", "rueckruf", "safe", "schau", "wege", "witz", "skizzen", "skizzenbuch", "soul", "stage", "stageform", "stellen", "strom", "takt", "store", "tavily", "styles", "tanz", "termin", "tools", "voice", "wiki", "will", "world"].map((n) => `js/${n}.js`)];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "no-cache" }))))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("artemis-") && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
    const url = new URL(e.request.url);
    if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(new URL("./", location).pathname)) return;
    e.respondWith((async () => {
        const c = await caches.open(CACHE), key = url.origin + url.pathname;
        try {
            const r = await fetch(key, { cache: "no-cache", signal: AbortSignal.timeout(6000) });
            if (r.ok) await c.put(key, r.clone());
            return r;
        } catch (x) { return (await c.match(key)) || Response.error(); }
    })());
});
