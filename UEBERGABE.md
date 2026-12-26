# Übergabe: Tests der Test-App (Stand 25.12.2026)

## Aufteilung
- **Test-Chat:** alle Tests aus dem Test-Dokument außer der Einführung, samt Fehlerbehebung.
- **Erster Chat:** Einführung (`app/js/16a-einfuehrung.js`, `tools/einfuehrung-test.js`) und das Video dazu. Der Test-Chat ändert diese Dateien nicht.
- Beide laden nach `kurzbefehl-download` und `main/docs/test` hoch. Vor jeder Änderung neu holen, die Versionsnummer um eins erhöhen, Änderungen des anderen nie überschreiben, kein Force-Push.

## Einrichten
Quelle liegt auf dem Zweig `kurzbefehl-download`, die Webseiten auf `main` (`docs/` = echte App, `docs/test/` = Test-App). Alles in einen Arbeitsordner außerhalb des Projekts:
```
git clone -b kurzbefehl-download --single-branch https://github.com/Jakob1500/Rezeptbuch quelle
git clone -b main --single-branch https://github.com/Jakob1500/Rezeptbuch haupt
cp -r haupt/docs gebaut
```

## Ändern, prüfen, hochladen
1. `CLAUDE.md`, `SICHERHEIT.md` und `BEWEGUNG.md` lesen. Ändern in `quelle/app/js/` oder `quelle/kern/`, dann `APP_VERSION` in `app/js/01-grundlagen.js` erhöhen.
2. In `quelle`: `node tools/build-app.js`, dann `python3 tools/test-app-bauen.py ../gebaut/test`.
3. `node tools/alle-tests.js ../gebaut` (etwa 4 Minuten, im Hintergrund starten, währenddessen nicht bauen). Muss „Alles grün“ melden.
4. `bash tools/test-app-hochladen.sh ../haupt ../gebaut "<Text>"`.
5. Live prüfen: `test/index.html` gleicht `gebaut/test/index.html`, die echte `index.html` gleicht `haupt/docs/index.html`.

## Feste Regeln
- Nur die Test-App ändern. Die echte App (0.20.38) erst nach ausdrücklicher Freigabe.
- Übersetzer, Bon-Leser und alle alten Zweige bleiben.
- Private Aufnahmen, Bons, Testprotokolle und fremde Instagram-Texte kommen nie ins öffentliche Projekt.
- Ladenverzeichnis: `daten/laeden-de.json` aus Overture Maps, neu bauen mit `tools/laeden-bauen.py`. Nicht lückenlos.
- Standort: bleibt auf dem Gerät. Meldung nur in Ladennähe, nie beim Verlassen des Hauses.
- Vorrat: nur echte, warme Fotos. Keine gezeichneten Symbole, keine KI-Bilder.

## Stand der Bereiche
| Bereich | Stand |
|---|---|
| Vorrat mit Fotos, „Selbst zusammenstellen“, „Von vorn beginnen“ | eingebaut, am iPhone noch nicht bestätigt |
| Vorlesen, Mikrofon, Standort, Kassenbon, Barcode, Teilen | nur am iPhone prüfbar |
| Französisch und Spanisch | eingebaut, lädt je einmal etwa 37 MB |
| Laden-Melder (`server/`, `tools/kurzbefehl/laden-bauen.py`) | vorbereitet, nicht eingebaut. Wartet auf den Test „Ankunft“ und den Server; Kurzbefehl muss am Mac signiert werden |
| Neues Feld `prefs.einf` | wird in der Sicherung übernommen, fehlt noch als Prüfpunkt in `tools/umzug-test.js` |
| Übertragung in die echte App | erst nach allen Tests und Freigabe |
