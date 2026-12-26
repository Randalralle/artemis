# Artemis

Eine KI mit Seele, Gedächtnis und eigener Weboberfläche. Artemis wohnt auf einem Raspberry Pi und spricht über Gemini.

## Installation auf dem Raspberry Pi

Voraussetzung ist Node.js ab Version 20. Weitere Pakete sind nicht nötig.

```bash
bash ~/artemis/install.sh
```

Ist Port 8090 belegt: `ARTEMIS_PORT=8091 bash ~/artemis/install.sh`

Am Ende steht ein Link. Am Handy im WLAN öffnen, Passwort festlegen und unter „Mehr“ den Gemini-Schlüssel eintragen. In Safari legt „Teilen“ → „Zum Home-Bildschirm“ ein App-Symbol an.

## Wo die Daten liegen

Schlüssel, Gedächtnis und Gespräche liegen in `~/.artemis`, getrennt von diesem Projekt. Sie gehören nicht auf GitHub. An Gemini gehen bei jeder Nachricht die Seele, passende Erinnerungen und der letzte Teil des Gesprächs.

## Zugriff von unterwegs

Den Port nicht im Router freigeben, denn die Verbindung ist im Heimnetz unverschlüsselt. Für unterwegs gibt es einen privaten, verschlüsselten Zugang über Tailscale:

```bash
bash ~/artemis/unterwegs.sh
```

Das Skript führt Schritt für Schritt durch die Einrichtung und lässt sich beliebig oft starten. Auf dem Handy kommt die App Tailscale dazu, angemeldet mit demselben Konto.

## Aktualisieren

```bash
bash ~/artemis/update.sh
```

Holt den neuesten Stand von GitHub. Das klappt nur, solange das Projekt öffentlich ist. Die Daten in `~/.artemis` bleiben unberührt.

## Nützliche Befehle

```bash
sudo systemctl restart artemis    # neu starten
journalctl -u artemis -n 50       # letzte Meldungen
npm test                          # Prüfungen
```

Passwort vergessen: `rm ~/.artemis/anmeldung.json`, neu starten, dann steht der neue Code in `~/.artemis/einrichtungscode.txt`. Gedächtnis und Gespräche bleiben erhalten.

## Stand

1. Seele, Gedächtnis und Chat (fertig)
2. Denken, Träume, Lernen und Seelenbild
3. Sprache, Standort, Wetter und Kalender
4. Umzug vom Spiegel
