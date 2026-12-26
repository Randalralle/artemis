#!/bin/bash
# Musik vom Raspberry Pi für Artemis. Jeder Aufruf macht den nächsten Schritt und lässt sich gefahrlos wiederholen.
#   curl -fsSL https://randalralle.github.io/artemis/pi/start.sh | bash
# Alles liegt in ~/.artemis-musik. Es braucht keine Administratorrechte und ändert nichts am Spiegel.
# Entfernen:  bash ~/.artemis-musik/start.sh weg
main() {
exec 2>&1
QUELLE="${ARTEMIS_QUELLE:-https://randalralle.github.io/artemis/pi}"; D="${ARTEMIS_MUSIK:-$HOME/.artemis-musik}"; NOCHMAL="Starte dann denselben Befehl noch einmal."
umask 077; mkdir -p "$D" || exit 1; cd "$D" || exit 1
# Das Web-Terminal bricht nach 30 Sekunden ab. Langes läuft deshalb im Hintergrund weiter.
laeuft() { [ -s "$1.pid" ] && kill -0 "$(cat "$1.pid")" 2>/dev/null && tr '\0' ' ' < "/proc/$(cat "$1.pid")/cmdline" 2>/dev/null | grep -qF "$D"; }
starte() { local n="$1"; shift; laeuft "$n" && return; : > "$n.log"; setsid "$@" > "$n.log" 2>&1 < /dev/null & echo $! > "$n.pid"; }
adresse() { grep -oE 'https://login\.tailscale\.com/[A-Za-z0-9/_?=&.-]+' "$1.log" 2>/dev/null | tail -1; }
warte() { local i; for i in $(seq 1 "$2"); do laeuft "$1" || return 0; [ -n "$(adresse "$1")" ] && return 0; sleep 1; done; return 1; }
ts() { timeout 15 "$D/tailscale" --socket="$D/zugang.sock" "$@"; }
status() { ts status --json 2>/dev/null | "$NODE" -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);console.log(process.argv[1]==="name"?String((j.Self||{}).DNSName||"").replace(/\.$/,""):j.BackendState||"")}catch(e){}})' "$1"; }
halt() { local p; for p in $(pgrep -u "$(id -u)" -f "$D/(musik.cjs|tailscaled)"); do kill "$p" 2>/dev/null; done; }
NODE="$(command -v node || ls -t "$HOME"/.nvm/versions/node/*/bin/node /usr/local/bin/node /opt/nodejs/bin/node 2>/dev/null | head -1)"

if [ "$1" = weg ]; then
  command -v crontab >/dev/null && crontab -l 2>/dev/null | grep -vF "$D/" | crontab -; [ -S zugang.sock ] && ts logout >/dev/null 2>&1; halt; sleep 1; cd "$HOME" && rm -rf "$D"
  echo "Die Musik für Artemis ist vom Pi entfernt. Der Spiegel ist unverändert."; exit 0
fi
if ! [ -x "$NODE" ] || ! "$NODE" -e 'process.exit(parseInt(process.versions.node)>=18?0:1)'; then echo "Dafür braucht der Pi Node.js ab Version 18. Gefunden: $("$NODE" -v 2>/dev/null || echo keins)"; exit 1; fi

if [ "$1" = holen ]; then
  hol() { curl -fsSL --retry 2 -m 300 -o "$2.neu" "$1" && mv "$2.neu" "$2"; }
  echo "Musikdienst"; hol "$QUELLE/musik.cjs" musik.cjs && "$NODE" --check musik.cjs || exit 1
  if ! [ -x yt-dlp ]; then
    echo "yt-dlp"; Y=https://github.com/yt-dlp/yt-dlp/releases/latest/download; A=yt-dlp
    python3 -c 'import sys;sys.exit(sys.version_info<(3,10))' 2>/dev/null || { [ "$(uname -m)" = aarch64 ] && [ "$(getconf LONG_BIT)" = 64 ] && A=yt-dlp_linux_aarch64; }
    hol "$Y/$A" yt-dlp.test && chmod 700 yt-dlp.test && ./yt-dlp.test --version >/dev/null 2>&1 && mv yt-dlp.test yt-dlp || rm -f yt-dlp.test
    [ -x yt-dlp ] || command -v yt-dlp >/dev/null || { echo "yt-dlp ließ sich nicht laden"; exit 1; }
  fi
  if ! [ -x tailscaled ]; then
    echo "Tailscale"; case "$(uname -m)" in aarch64) [ "$(getconf LONG_BIT)" = 64 ] && A=arm64 || A=arm;; armv*) A=arm;; x86_64) A=amd64;; *) echo "Unbekannter Prozessor $(uname -m)"; exit 1;; esac
    T="$(curl -fsSL -m 30 'https://pkgs.tailscale.com/stable/?mode=json' | "$NODE" -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).Tarballs[process.argv[1]]))' "$A")"
    [[ "$T" =~ ^tailscale_[0-9.]+_[a-z0-9]+\.tgz$ ]] && hol "https://pkgs.tailscale.com/stable/$T" ts.tgz && S="$(curl -fsSL -m 30 "https://pkgs.tailscale.com/stable/$T.sha256")" && echo "${S%% *}  ts.tgz" | sha256sum -c --quiet && tar xzf ts.tgz --strip-components=1 --no-same-owner "${T%.tgz}/tailscale" "${T%.tgz}/tailscaled" || { rm -f ts.tgz; echo "Tailscale ließ sich nicht laden"; exit 1; }
    rm -f ts.tgz
  fi
  date > geholt; exit 0
fi

# Schritt 1: Programme holen
[ -s schluessel ] || "$NODE" -e 'console.log(require("crypto").randomBytes(24).toString("hex"))' > schluessel
if ! laeuft holen && { ! [ -s geholt ] || [ -n "$(find geholt -mmin +10)" ]; }; then
  curl -fsSL -m 20 -o start.neu "$QUELLE/start.sh" && bash -n start.neu && mv start.neu start.sh || { echo "GitHub ist gerade nicht erreichbar. Versuch es gleich noch einmal."; exit 1; }
  rm -f geholt; starte holen bash "$D/start.sh" holen; NEU=1
fi
if laeuft holen && ! warte holen 24; then echo "Schritt 1 von 3: Der Pi lädt gerade die Programme ($(tail -1 holen.log)). Warte eine Minute. $NOCHMAL"; exit 0; fi
[ -s geholt ] || { echo "Das Laden hat nicht geklappt:"; tail -5 holen.log; exit 1; }

# Dienst starten, auch nach jedem Neustart des Pi
LAUF="flock -n -o $D/lauf.lock $NODE $D/musik.cjs"
if command -v crontab >/dev/null; then
  Z="ARTEMIS_MUSIK=$D PATH=$PATH $LAUF > $D/musik.log 2>&1"
  [ "$(crontab -l 2>/dev/null | grep -cF "$Z")" = 2 ] || { crontab -l 2>/dev/null | grep -vF "$D/"; echo "@reboot $Z"; echo "*/5 * * * * $Z"; } | crontab -
else echo "Hinweis: Ohne cron startet die Musik nach einem Neustart nicht von selbst."; fi
if [ -n "$NEU" ]; then halt; sleep 2; fi
export ARTEMIS_MUSIK="$D"; pgrep -u "$(id -u)" -f "$D/musik.cjs" >/dev/null || { setsid $LAUF > musik.log 2>&1 < /dev/null & }
K="$(cat schluessel)"; for i in 1 2 3 4 5 6 7 8; do curl -fs -m 3 "http://127.0.0.1:${PORT:-8787}/hallo?k=$K" >/dev/null && ts status --json >/dev/null 2>&1 && break; sleep 1; done
curl -fs -m 3 "http://127.0.0.1:${PORT:-8787}/hallo?k=$K" >/dev/null || { echo "Der Musikdienst startet nicht:"; tail -5 musik.log; exit 1; }

# Schritt 2: bei Tailscale anmelden
if [ "$(status state)" != Running ]; then
  L="$(adresse login)"; if ! laeuft login; then starte login "$D/tailscale" --socket="$D/zugang.sock" up --hostname=artemis-musik; warte login 15; L="$(adresse login)"; fi
  sleep 1; if [ "$(status state)" != Running ]; then
    [ -n "$L" ] && printf 'Schritt 2 von 3: Öffne diese Adresse und melde dich an, zum Beispiel mit Google:\n\n%s\n\n%s\n' "$L" "$NOCHMAL" || { echo "Tailscale antwortet noch nicht. $NOCHMAL"; tail -3 login.log; }; exit 0
  fi
fi
# Schritt 3: sicheren Zugang aus dem Internet freischalten
if ! ts funnel status 2>/dev/null | grep -q "127.0.0.1:${PORT:-8787}"; then
  laeuft funnel || starte funnel "$D/tailscale" --socket="$D/zugang.sock" funnel --bg "${PORT:-8787}"; warte funnel 15; sleep 1
  if ! ts funnel status 2>/dev/null | grep -q "127.0.0.1:${PORT:-8787}"; then
    L="$(adresse funnel)"; [ -n "$L" ] && printf 'Schritt 3 von 3: Öffne diese Adresse und erlaube „Funnel“:\n\n%s\n\n%s\n' "$L" "$NOCHMAL" || { echo "Der Zugang ist noch nicht frei. $NOCHMAL"; tail -3 funnel.log; }; exit 0
  fi
fi
N="$(status name)"; [ -n "$N" ] || { echo "Der Name fehlt noch. $NOCHMAL"; exit 0; }
printf 'Fertig! Kopiere diesen Code in Artemis, unter Mehr, Musik vom Raspberry Pi:\n\n%s#%s\n\nBehalte ihn für dich. Der erste Aufruf kann eine Minute dauern.\n' "$N" "$K"
}
main "$@"
