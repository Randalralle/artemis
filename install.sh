#!/bin/bash
# Richtet Artemis als Dienst ein, der mit dem Raspberry Pi startet. Den Spiegel fasst es nicht an.
set -e
exec 2>&1
cd "$(dirname "$0")"
DIR="$PWD"; WHO="$(id -un)"; PORT="${ARTEMIS_PORT:-8090}"
if [ "$WHO" = root ]; then echo "Bitte nicht als root und ohne sudo starten: bash install.sh"; exit 1; fi
NODE="$(command -v node || true)"
if [ -z "$NODE" ] || [ "$("$NODE" -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then echo "Artemis braucht Node.js 20 oder neuer. Gefunden: $([ -n "$NODE" ] && "$NODE" -v || echo keins)"; exit 1; fi

# Ohne sudo-Rechte läuft Artemis als Dienst des Benutzers und startet mit dessen Anmeldung
if sudo -n true 2>/dev/null; then
  CTL="sudo -n systemctl"; UNIT=/etc/systemd/system/artemis.service; WRITE="sudo -n tee"; TARGET=multi-user.target; USERLINE="User=$WHO"
else
  CTL="systemctl --user"; UNIT="$HOME/.config/systemd/user/artemis.service"; WRITE=tee; TARGET=default.target; USERLINE=""; mkdir -p "$(dirname "$UNIT")"
fi
if ! $CTL is-active --quiet artemis && ! "$NODE" -e 'const s=require("net").createServer();s.on("error",()=>process.exit(1));s.listen(+process.argv[1],()=>s.close())' "$PORT"; then echo "Port $PORT ist schon belegt. Versuch es mit: ARTEMIS_PORT=8091 bash $DIR/install.sh"; exit 1; fi
$WRITE "$UNIT" >/dev/null <<UNIT
[Unit]
Description=Artemis
After=network.target

[Service]
$USERLINE
WorkingDirectory=$DIR
Environment=PORT=$PORT
ExecStart="$NODE" "$DIR/server.js"
Restart=on-failure
RestartSec=5
NoNewPrivileges=true

[Install]
WantedBy=$TARGET
UNIT
$CTL daemon-reload
$CTL enable --quiet artemis
$CTL restart artemis
READY=""
for i in $(seq 1 12); do
  if "$NODE" -e 'fetch("http://127.0.0.1:"+process.argv[1]+"/api/hello").then(r=>process.exit(r.ok?0:1),()=>process.exit(1))' "$PORT"; then READY=1; break; fi
  sleep 1
done
if [ -z "$READY" ]; then echo "Artemis startet nicht. Die letzten Meldungen:"; $CTL status artemis --no-pager -n 20 || true; exit 1; fi
URL="http://$(hostname -I | awk '{print $1}'):$PORT/"; VERSION="$("$NODE" -p 'require("./package.json").version')"
echo
if [ -f "$HOME/.artemis/einrichtungscode.txt" ]; then
  echo "Artemis $VERSION läuft. Öffne diesen Link im WLAN und leg dein Passwort fest:"
  echo "$URL#code=$(cat "$HOME/.artemis/einrichtungscode.txt")"
else
  echo "Artemis $VERSION läuft: $URL"
fi
if [ "$TARGET" = default.target ]; then echo "Hinweis: Ohne sudo-Rechte startet Artemis erst, wenn $WHO am Raspberry Pi angemeldet ist."; fi
