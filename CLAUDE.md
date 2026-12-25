# Kombüse
- Neue Funktionen zuerst nur in der Test-App (`docs/test` auf `main`); die echte App erst nach ausdrücklicher Freigabe von Jakob.
- Laufende Tests und Stand: `UEBERGABE.md`. Aufbau und Bau: `README.md`. Sicherheit: `SICHERHEIT.md` (vor jeder Funktion mit Daten von außen lesen). Bewegung, Drücken, Wischen, Fenster: `BEWEGUNG.md`.
- Farben kommen aus `FARBWELT`, wählbare Bausteine aus `app/js/06-aussehen.js`; keine eigenen Farben oder festen Werte erfinden.
- Neuer Bereich = neue Datei in `app/js/` (Nummer bestimmt die Reihenfolge) + Rechenteil ohne Oberfläche und Netz in `kern/`.
- Muss in Safari, Ecosia, Chrome und Firefox laufen (`tools/browser-test.js`).
- Vor dem Veröffentlichen: `node tools/build-app.js`, `python3 tools/test-app-bauen.py <main>/docs/test`, `node tools/alle-tests.js <main>/docs`; neue Punkte in `tools/unveroeffentlicht.json`.
- Unbenutztes gleich löschen, nicht auskommentieren. Git merkt sich alles.
- Neue Option: betrifft sie Menschen oder Küche → „Ich & Haushalt“ (`profilSheet`); betrifft sie die App → passende Seite in `EINSTELL` (`27-fenster.js`). Jede Option nur einmal, `app-rauchtest` prüft das.
- `ingredient.weg` = im Rezept durchgestrichen. Jede neue Stelle, die Zutaten zählt oder auflistet, überspringt sie.

## Vor der Übertragung in die echte App
`tools/umzug-test.js` füllt die heutige echte App, spielt die neue Fassung darüber und prüft Rezepte, Vorrat, Liste, Woche, Profil, Sicherung, Offline-Start und den Rückweg. Muss grün sein. Neue gespeicherte Felder: dort und in `persoenlichesUebernehmen` (28-sicherung.js) ergänzen.
