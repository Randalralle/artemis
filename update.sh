#!/bin/bash
# Holt Artemis von GitHub, zum ersten Mal oder als Aktualisierung. Seele, Gedächtnis und Schlüssel in ~/.artemis bleiben unberührt.
main() {
  exec 2>&1
  local URL="${ARTEMIS_QUELLE:-https://codeload.github.com/Randalralle/artemis/tar.gz/refs/heads/main}" ZIEL="$HOME/artemis" T
  if [ -e "$ZIEL" ] && ! grep -qs '"name": "artemis"' "$ZIEL/package.json"; then echo "Den Ordner $ZIEL gibt es schon mit anderem Inhalt. Ich habe nichts geändert."; exit 1; fi
  T="$(mktemp -d)"; trap "rm -rf '$T'" EXIT
  if ! curl -fsSL --max-time 20 "$URL" -o "$T/a.tgz" 2>/dev/null; then echo "GitHub gibt den Code nicht heraus. Entweder fehlt das Internet, oder das Projekt ist privat."; exit 1; fi
  mkdir "$T/neu"
  if ! tar xzf "$T/a.tgz" -C "$T/neu" --strip-components=1 || [ ! -f "$T/neu/install.sh" ] || [ ! -f "$T/neu/server.js" ]; then echo "Der Download ist unvollständig. Ich habe nichts geändert."; exit 1; fi
  mkdir -p "$ZIEL" && cp -r "$T/neu/." "$ZIEL/" || exit 1
  bash "$ZIEL/install.sh"
}
main "$@"; exit $?
