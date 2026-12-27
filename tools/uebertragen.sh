#!/bin/bash
# Test-App → echte App. NUR nach Jakobs „Übertragen“.  Aufruf: bash tools/uebertragen.sh <main-Ordner> <neue Version> [los]
# Ohne „los“: Probe in einer Kopie, es wird nichts hochgeladen und main nicht verändert.
set -eo pipefail   # pipefail: sonst schluckt „| tail“ einen roten Umzugstest und es ginge trotzdem weiter
Q=$(cd "$(dirname "$0")/.." && pwd); H=$(cd "$1" && pwd); V=$2; LOS=$3; A=$(mktemp -d); trap 'rm -rf "$A"' EXIT
[ "$(sed -n 's/.*APP_VERSION = "\([^"]*\)".*/\1/p' "$Q/app/js/01-grundlagen.js")" = "$V" ] || { echo "APP_VERSION ist nicht $V"; exit 1; }
[ -z "$(git -C "$Q" status --porcelain)" ] || { echo "Quelle hat offene Änderungen"; exit 1; }
(cd "$Q"; node tools/build-app.js | tail -1); grep -q "APP_VERSION = \"$V\"" "$Q/docs/index.html" || { echo "Gebaute App ist nicht $V"; exit 1; }   # docs/ liegt nicht in Git: immer frisch bauen
cd "$H"; git fetch -q origin main; [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || { echo "main ist nicht aktuell"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "main-Ordner hat offene Änderungen"; exit 1; }
echo "Rückweg: git revert auf $(git rev-parse --short HEAD) folgenden Commit"
cp -r docs "$A/alt"; cp -r docs "$A/neu"; cp -r "$Q/docs/." "$A/neu/"   # kein Löschen: Test-App und alte Dateien bleiben
cmp "$A/neu/kurzbefehl/In-die-Kombuese.shortcut" "$Q/tools/kurzbefehl/signiert/In-die-Kombuese.shortcut"
diff -rq "$A/alt/test" "$A/neu/test" || { echo "Test-App würde verändert"; exit 1; }; echo "Test-App unverändert"
cd "$Q"; node tools/umzug-test.js "$A/alt" "$A/neu" | tail -2; node tools/umzug-hart-test.js "$A/alt" "$A/neu" | tail -2
if [ "$LOS" != "los" ]; then echo "Probe gut. Größe neu: $(du -sh "$A/neu" | cut -f1). Es wurde nichts hochgeladen."; exit 0; fi
cd "$H"; cp -r "$A/neu/." docs/; git add docs; [ -z "$(git diff --cached --name-only | grep -v '^docs/')" ] || { echo "Änderung außerhalb docs"; exit 1; }
git commit -q -m "Echte App $V: alles aus der Test-App

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01TtrLX8qryHxW5tU66JRWKA"
git push -q origin HEAD:main; echo "Hochgeladen. In etwa zehn Minuten live prüfen: Version, Rezeptzahl, Flugmodus."
