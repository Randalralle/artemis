# Artemis

Eine KI mit Seele und Gedächtnis als Web-App. Sie läuft vollständig im Browser und spricht direkt mit Gemini, auf Wunsch auch mit Claude und ChatGPT oder mit allen zusammen. Es gibt keinen eigenen Server.

**App:** https://randalralle.github.io/artemis/

## Loslegen auf dem iPhone

1. Die Adresse in Safari öffnen, auf Teilen tippen und „Zum Home-Bildschirm“ wählen.
2. Artemis vom Home-Bildschirm öffnen und unter „Mehr“ den Gemini-Schlüssel eintragen.
3. Wer möchte, verbindet dort Google Drive. Die Schritte stehen in der App.

## Helfer

- **Fotos und PDFs:** im Gespräch anhängen oder in den Helfern einlesen, PDFs bis 10 MB
- **Alltag:** Aufgaben, Einkaufszettel mit Fotoabgleich, Überblick mit Bestand und Prognose (`js/haushalt.js`), gemeinsamer Haushalt über eine geteilte Datei in Google Drive (`js/gemeinsam.js`), Vorrat aus dem Kühlschrankfoto, Menüs, deren Zutaten vom Vorrat abgehen (`js/kochen.js`), Kassenzettel. Aus ihnen entsteht der nächste Zettel, jeder Einkauf wird mit dem Bon verglichen, dazu Preise und Angebote (`js/einkauf.js`)
- **Freizeit:** was in der Umgebung los ist, mit Kosten und Weg
- **Job:** Profil, Stellensuche, Anschreiben und Lebenslauf als PDF, Übersicht der Bewerbungen
- **Gesundheit:** Werte mit Verlauf, Trainings- und Essensplan
- **Seele:** Tagebuch, Gespräch, Atemübungen und Meditation. Kein Ersatz für eine Therapie.
- **Agenten:** gespeicherte Suchaufträge für Jobs, Angebote, Ausflüge oder Eigenes, die nur Neues melden (`js/agenten.js`, Suche über `js/tavily.js`)
- **Rückruf-Wächter:** vergleicht die amtliche Liste von lebensmittelwarnung.de auf dem Gerät mit Vorrat und Kassenzetteln (`js/rueckruf.js`)
- **Suche bei GitHub:** `.github/workflows/suche.yml` sucht für die Agenten, auch wenn die App aus ist: Arbeitsagentur, Arbeitnow, GermanTechJobs, Himalayas, Jobicy, Remotive, Remote OK, auf Wunsch Adzuna und Tavily (`js/stellen.js`). Den Zeitplan hat jeder Agent selbst. Der Schlüssel liegt im Geheimnis `ARTEMIS_SUCHE`, Aufträge kommen verschlüsselt über den Startknopf (`js/github.js`, Zugang nur mit „Actions: write“), Ergebnisse liegen verschlüsselt im Zweig `suche`
- **Bewerben:** Aus einem Treffer entsteht mit Profil und Anzeigentext ein Anschreiben, fertig in einer E-Mail oder als PDF

## Wo die Daten liegen

- **Auf dem Gerät:** Seele, Gedächtnis, Gespräche, Innenleben, Profile und Einträge der Helfer und die Schlüssel der KIs, im Speicher des Browsers.
- **In Google Drive, nur wenn verbunden:** eine Datei „Artemis-Gedächtnis.json“, ohne den Schlüssel. Die App sieht nur diese Datei.
- **Bei der Wikipedia:** Nur Stichwort oder Suchfrage, wenn Artemis etwas nachschlägt.
- **Bei Gemini:** Mit jeder Nachricht gehen die Seele, passende Erinnerungen und der letzte Teil des Gesprächs mit. Denkt Artemis von selbst, gehen Auszüge aus Erinnerungen, Gesprächen und Innenleben mit. Das lässt sich abschalten.
- **Bei Claude und ChatGPT:** dasselbe, aber nur, wenn du dort einen Schlüssel einträgst und die KI auswählst.
- **Bei Tavily, nur wenn eingeschaltet:** Suchwörter und Ort.
- **In diesem Projekt:** nur der Programmcode.

Andere Seiten unter `randalralle.github.io` könnten denselben Browserspeicher lesen. Dort also nur eigene, vertrauenswürdige Seiten veröffentlichen.

## Entwickeln

```bash
npm test                    # Prüfungen
python3 -m http.server      # lokal ansehen
```

## Stand

1. Seele, Gedächtnis, Chat und Google Drive (fertig)
2. Denken, Grübeln und Umdenken, Träume, Lernen und Seelenbild
3. Sprache, Standort, Wetter, Kalender, Musik mit Tagebuch und „Unser Lied“, Wege, Sehen, eigenes Handeln und bewegtes Seelenbild
   Eigene Gemälde (`js/malen.js`, `js/pinsel.js`, `js/galerie.js`): Artemis lässt Gedanken wandern, malt Pinselstriche als SVG-Pfade und sieht sein Bild danach an, zwei Anfragen je Bild. `js/echo.js` bremst Wiederholungen und führt rote Fäden, `js/erlebt.js` merkt sich Momente vom Spielen
   `js/schau.js` zeigt eigene Symbole, Bilder, Gedanken und Träume auf Zuruf („Zeig mir deine Bilder“, „Nummer drei“) und merkt sich, was ihr darüber redet. `js/wege.js` verbindet Dinge aus verschiedenen Ecken und entwickelt Denkwerkzeuge, `js/witz.js` macht Witze aus Erlebtem, zwei Anfragen je Witz
4. Helfer für Alltag, Freizeit, Job, Gesundheit und Seele. `js/abgleich.js` hält den Vorrat aktuell: Schrankfoto, leere Packungen, „die Milch ist leer“ und ein kurzer Check. `js/nachschlagen.js` beantwortet Fragen zu gespeicherten Daten, `js/hoerprobe.js` holt Hörproben von Apple ohne die Umleitung am iPhone
5. Umzug vom Spiegel
6. Spiele (`js/spiele/`): 29 Spiele mit und gegen Artemis, einige auch zu zweit an einem iPhone. Quer gehalten bekommen die Geschicklichkeitsspiele ein Gamepad, die Musik dazu wird auf dem Gerät berechnet. Farbe, Schrift, Textgröße und Hintergrund kommen aus dem Design der App. `kern.js` kennt die Regeln, `seite.js` zeigt sie in einem eigenen Shadow Root, `start.js` verbindet sie mit KI, Musik und Stimmung
7. Beigebracht (`js/regeln.js`): „Wenn es dunkel wird, spiel ruhige Musik“. Uhrzeit, Sonne und Wetter lösen aus, solange die App offen ist

## Dienste
Gemini (Gespräch, Google-Suche, Stimme), Google Drive und Kalender (eigene Client-ID), YouTube-Player (ohne Anmeldung), Musiksuche über einen öffentlichen [Piped](https://github.com/TeamPiped/Piped)-Server, ersatzweise Gemini mit Google-Suche, [Open-Meteo](https://open-meteo.com/) (Wetter), [Transitous](https://transitous.org/) (Bus und Bahn), [Radio Browser](https://www.radio-browser.info/) (Radio), [Audius](https://audius.co/) (freie Musik). Damit Ring und Auge zur Musik tanzen, misst `js/ohr.js` freie Musik und Radio (`js/strom.js`) im Browser aus. Bei YouTube erkennt `js/takt.js` das Lied und holt dessen Schläge von [MusicBrainz](https://musicbrainz.org/) und [AcousticBrainz](https://acousticbrainz.org/), ersatzweise misst es das Tempo an der Hörprobe von Apple. Schriften unter der SIL Open Font License, siehe `font/LICENSE.txt`. Unter „Mehr“ lassen sich die Gemini-Modelle messen und zu je einer Kette für Gespräch und Suche ordnen (`js/ketten.js`).
