#!/usr/bin/env bash
# Stellt die gebaute und geprüfte Test-App online: docs/test → main, Quelle → kurzbefehl-download.
# Aufruf aus dem Quellordner:  bash tools/test-app-hochladen.sh <main-Klon> <gebauter docs-Ordner> "<Text>"
# Bricht ab, wenn ein anderer Chat inzwischen etwas hochgeladen hat, und fasst die echte App nie an. Zusatzzeilen für Commits: Umgebung ZUSATZ.
set -euo pipefail
HAUPT=$(cd "$1" && pwd); GEBAUT=$(cd "$2" && pwd); QUELLE=$(cd "$(dirname "$0")/.." && pwd)
V=$(grep -o 'APP_VERSION = "[^"]*"' "$QUELLE/app/js/01-grundlagen.js" | cut -d'"' -f2)
grep -q "APP_VERSION = \"$V\"" "$GEBAUT/test/index.html" || { echo "Test-App ist nicht mit Version $V gebaut"; exit 1; }
MSG="Test-App $V: $3"; [ -n "${ZUSATZ:-}" ] && MSG="$MSG"$'\n\n'"$ZUSATZ"
cd "$HAUPT"; git fetch -q origin main; [ "$(git rev-parse HEAD)" = "$(git rev-parse FETCH_HEAD)" ] || { echo "main ist weiter: erst holen und neu bauen"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "main-Klon ist nicht sauber"; exit 1; }
cd "$QUELLE"; git fetch -q origin kurzbefehl-download; git merge-base --is-ancestor FETCH_HEAD HEAD || { echo "Quelle ist weiter: erst holen, neu bauen und prüfen"; exit 1; }
git add -A; git diff --cached --quiet || git commit -q -m "$MSG"; git push -q origin HEAD:kurzbefehl-download
cd "$HAUPT"; cp -r "$GEBAUT/test/." docs/test/; git add docs/test
[ -z "$(git diff --cached --name-only | grep -v '^docs/test/' || true)" ] || { echo "Es wären Dateien außerhalb docs/test betroffen"; exit 1; }
git diff --cached --quiet || git commit -q -m "$MSG"; git push -q origin HEAD:main; echo "hochgeladen: $V"
