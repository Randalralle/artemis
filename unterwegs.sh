#!/bin/bash
# Privater Zugang für unterwegs über Tailscale. Jeder Aufruf macht den nächsten Schritt, er lässt sich gefahrlos wiederholen.
exec 2>&1
LOG="$HOME/.artemis/unterwegs"; mkdir -p "$LOG"; chmod 700 "$LOG"
NOCHMAL="Starte danach diesen Befehl noch einmal."
if ! sudo -n true 2>/dev/null; then echo "Dafür braucht es sudo-Rechte ohne Passwortabfrage. Starte am Raspberry Pi selbst: sudo -v && bash $0"; exit 1; fi
# Läuft im Hintergrund weiter, auch wenn das Web-Terminal nach 30 Sekunden abbricht
# Nummer und Startzeit eines Prozesses, leer wenn er beendet ist. Nach einem Neustart kann die Nummer etwas anderem gehören.
kennung() { sed 's/.*) //' "/proc/$1/stat" 2>/dev/null | awk -v p="$1" '$1 != "Z" { print p, $20 }'; }
laeuft() { local k; k="$(cat "$LOG/$1.pid" 2>/dev/null)"; [ -n "$k" ] && [ "$(kennung "${k%% *}")" = "$k" ]; }
starte() { local n="$1"; shift; laeuft "$n" && return; : > "$LOG/$n.log"; setsid "$@" > "$LOG/$n.log" 2>&1 < /dev/null & kennung $! > "$LOG/$n.pid"; }
link() { grep -oE 'https://login\.tailscale\.com/[A-Za-z0-9/_?=&.-]+' "$LOG/$1.log" 2>/dev/null | tail -1; }
# Wartet, bis der Schritt fertig ist oder nach einem Link fragt
warte() { local i; for i in $(seq 1 "$2"); do laeuft "$1" || return 0; [ -n "$(link "$1")" ] && return 0; sleep 1; done; return 1; }
feld() { sudo -n tailscale status --json 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);console.log(process.argv[1]==="name"?String((j.Self||{}).DNSName||"").replace(/\.$/,""):j.BackendState||"")}catch(e){}})' "$1"; }

if ! command -v tailscale >/dev/null || laeuft install; then
  starte install bash -c 'set -o pipefail; curl -fsSL https://tailscale.com/install.sh | sh'
  if ! warte install 24; then echo "Tailscale wird gerade installiert. Das dauert ein bis zwei Minuten. $NOCHMAL"; exit 0; fi
  hash -r
  if ! command -v tailscale >/dev/null; then echo "Die Installation von Tailscale hat nicht geklappt:"; tail -5 "$LOG/install.log"; exit 1; fi
fi

if [ "$(feld state)" != Running ]; then
  starte up sudo -n tailscale up
  warte up 20
  if [ "$(feld state)" != Running ]; then
    L="$(link up)"
    if [ -z "$L" ]; then echo "Tailscale startet noch. $NOCHMAL"; tail -3 "$LOG/up.log"; exit 0; fi
    echo "Schritt 1 von 2: Verbinde den Raspberry Pi mit deinem Tailscale-Konto. Öffne diesen Link und melde dich an:"; echo "$L"; echo "$NOCHMAL"; exit 0
  fi
fi

PORT="$(cat /etc/systemd/system/artemis.service "$HOME/.config/systemd/user/artemis.service" 2>/dev/null | sed -n 's/^Environment=PORT=//p' | head -1)"; PORT="${PORT:-8090}"
status() { sudo -n tailscale serve status 2>/dev/null; }
if ! status | grep -qE "(127\.0\.0\.1|localhost):$PORT\b"; then
  # Eine vorhandene Freigabe von etwas anderem bleibt unangetastet
  if status | grep -q 'https://'; then AUSSEN=8443; else AUSSEN=443; fi
  if [ "$AUSSEN" = 8443 ] && status | grep -q ':8443'; then echo "Tailscale gibt schon andere Dienste frei. Ich ändere daran nichts:"; status; exit 1; fi
  starte serve sudo -n tailscale serve --bg --https=$AUSSEN "http://127.0.0.1:$PORT"
  warte serve 15
  if ! status | grep -qE "(127\.0\.0\.1|localhost):$PORT\b"; then
    L="$(link serve)"
    if [ -n "$L" ]; then echo "Schritt 2 von 2: Erlaube den verschlüsselten Zugang. Öffne diesen Link und bestätige:"; echo "$L"; echo "$NOCHMAL"; exit 0; fi
    echo "Der Zugang ließ sich nicht einrichten:"; tail -5 "$LOG/serve.log"; exit 1
  fi
fi
NAME="$(feld name)"
if status | grep -B3 -E "(127\.0\.0\.1|localhost):$PORT\b" | grep -q ':8443'; then NAME="$NAME:8443"; fi
echo "Fertig. Von unterwegs erreichst du Artemis hier:"
echo "https://$NAME/"
echo "Installiere dazu auf dem Handy die App Tailscale, melde dich mit demselben Konto an und schalte sie ein."
