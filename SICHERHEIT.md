# Sicherheit

Gilt für jede neue Funktion. `tools/sicherheit-test.js` greift die App an (präparierte Sicherung, Links, Texte) und muss grün sein.

## Immer
1. **Alles von außen prüfen.** Sicherung, geteilte Links, Kurzbefehl, Export, Open Food Facts, Blogs, später Server und Angebote laufen durch `app/js/03a-sicherheit.js` (`jsonLesen`, `sichereUrl`, `sicheresBild`, `rezeptSichern`, `paketSichern`). Neue Datenart = neue Prüfung dort + neuer Angriff im Test.
2. **Text ins HTML nur mit `esc()`.** Adressen zusätzlich mit `sichereUrl()`. Kein `onclick="…"`, kein `eval`.
3. **Fremde Server nur über `netzHolen()`** (`app/js/03b-netz.js`): feste Liste, ohne Cookies, ohne Absenderadresse, mit Zeit- und Größengrenze. Derselbe Server muss in `tools/schutzregel.js` stehen, sonst sperrt ihn der Browser.
4. **Schutzregel (CSP)** setzt der Bau automatisch: nur unsere Skripte laufen, eingeschleuste nicht.
5. **Keine Schlüssel, Passwörter oder privaten Daten** im Code oder auf GitHub. Alles in diesem Repository ist öffentlich.
6. **Keine fremden Skripte zur Laufzeit.** Bibliotheken liegen fest im Repository. Neue nur mit fester Version und Prüfsumme.

## Server (Haushalt teilen) – Pflicht vor dem Start
- `kern/haushalt-kern.js` führt Geräte zusammen; der Server kann nur `holen` und `schicken` und versteht den Inhalt nicht.
- Inhalt auf dem Gerät verschlüsseln (WebCrypto, AES-GCM). Der Schlüssel steht nur im Einladungslink hinter `#` und geht nie an den Server.
- Der Server prüft bei **jeder** Anfrage, ob das Gerät zu diesem Haushalt gehört. Eine Nummer zu kennen reicht nicht.
- Größe und Anzahl der Anfragen begrenzen, Einladungen laufen ab, Gerät entfernen und alles löschen möglich.
- Zugangsschlüssel des Servers nur in den Einstellungen des Anbieters. Standort EU.
- Empfangenes wie eine fremde Sicherungsdatei behandeln: `sicherungPruefen()`.

## Hintergrundprogramme (Bon, Sprache, PDF, Übersetzer)
- Die Schutzregel der Seite gilt für sie nicht von selbst. Jedes lädt deshalb als Erstes `app/werk-schutz.js`: nur Dateien aus dem eigenen Ordner, nur lesen, kein anderer Weg ins Netz. Neues Hintergrundprogramm = dieselbe erste Zeile und ein Fall in `tools/kamera-test.js`.

## Mikrofon und Stimme
- Die Spracherkennung des Browsers (`SpeechRecognition`) wird nie benutzt, sie schickt Ton an Apple oder Google. Kompass und Kochmodus nutzen Whisper auf dem Gerät (`18c-sprache.js`, `18d-zuhoeren.js`). Prüfung: `tools/kochen-hoeren-test.js`, `tools/kochen-sprechen-test.js`.
- Vorlesen nur mit Stimmen, die auf dem Gerät liegen (`localService`). Fehlt so eine Stimme, steht die Antwort nur da.
- Gehörtes wird nicht gespeichert. Endgültiges nie auf Zuruf allein: „Kochmodus beenden“ fragt nach, Timer und Mengen lassen sich mit „Rückgängig“ zurückholen.
- Vorrat erzählen (`23a-vorrat-erzaehlen.js`): Der Satz steht nur im offenen Fenster, wird nicht gespeichert und nicht gelernt. Verhörtes darf nie nach `S.lernen`. Gebucht wird nur nach „Übernehmen“.
- Mikrofon aus, sobald Zuhören aus, der Kochmodus zu oder die App im Hintergrund ist. Ton wird nie gespeichert.

## Einbetten
- Steckt die App in einer fremden Seite, zeigt sie nur einen Hinweis (`33-start.js`).

## Kamera (Bon, Barcode)
- Vor der ersten Nutzung erklärt `24d-kamera.js`, was mit dem Bild passiert. Jeder Satz dort muss stimmen; `tools/kamera-test.js` prüft es.
- Das Bild läuft nur im Fenster und wird im Speicher gelesen: kein Ton, kein Speichern, kein Versand. Nur die erkannte Nummer geht an Open Food Facts.
- Kamera sofort aus, wenn der Code erkannt, das Fenster zu oder die App im Hintergrund ist. `tools/barcode-live-test.js` prüft das.

## Bon und Einkaufsliste
- `24e-bon-abgleich.js` merkt sich höchstens zwei geleerte Listen (`S.shopping.letzte`), sieben Tage lang: Schlüssel, Name, gebuchte Menge, abgehakt. Nie zusammen mit einem Laden, auch nicht am Vorratseintrag.
- Wo etwas zuletzt gekauft wurde, steht getrennt in `S.meta.ladenVon` (Ware → Laden, ohne Datum): nur auf dem Gerät, nicht in Sicherung, Links, Protokoll oder Gelerntem. Dasselbe gilt für `S.meta.wuerze`.
- „An Jakob schicken“ enthält weder Produkte noch Verbrauch, Haushalt oder Laden. Fremder Text aus der Zwischenablage wird nicht gespeichert, nur seine Länge (`fehlerSauber`).
- Was heute vom Bon gebucht wurde, trägt den Zeitpunkt (`S.shopping.buch[…].b`), damit ein Barcode danach nicht doppelt zählt. Nach einem Tag bleibt nur „ja“.
- Fingerabdruck eines Bons (`S.shopping.bons`, höchstens fünf): je Artikel eine Prüfzahl aus Ware, Anzahl und Betrag. Laden, Datum und Summe gehen nicht ein. Text und Foto vom Bon werden nicht gespeichert.
- Aus einer Sicherung kommt beides nur durch `AbgleichKern.sauber`. Prüfung: `tests/abgleich.test.js`, `tools/bon-abgleich-test.js`.

## Meine Läden (Suche in der Nähe)
- `daten/laeden-de.json` wird als Ganzes geladen, gesucht wird auf dem Gerät. Standort, Postleitzahl und Suchwort nie an einen Kartendienst oder Server geben.
- Der eigene Standort wird nie gespeichert, auch nicht gerundet. Einzige Ausnahme: „Mein Laden ist nicht dabei“ → „Merken“ legt den Ort des Ladens auf dem Gerät ab, das Fenster sagt es. Kein Datum und keine Uhrzeit zu einem Laden speichern: Es darf keinen Verlauf geben. `einfuehrung-test` prüft das.
- Gemerkte Läden (`S.meta.laeden`, mit Kette und Zahl der Besuche) bleiben auf dem Gerät und kommen nicht in die Sicherung.
- Ladennamen stammen aus einer fremden Quelle: nur mit `esc()` anzeigen.

## Laden-Melder (Mitteilung in der Nähe eines Ladens) – Vorbereitung
- `server/laden-melder.js` ist fertig geprüft, aber nirgends eingebaut oder gestartet. Ohne Signal vom iPhone (Kurzbefehle → Ankunft) kann auch ein Server nichts melden.
- Der Server bekommt keinen Standort, keinen Ladennamen und keine Artikel, nur „angekommen“ und die Anzahl offener Artikel. Die Zeitpunkte sind trotzdem persönlich: keine Zugriffsprotokolle speichern.
- Nur hinter HTTPS starten. Die geheime Adresse ist wie ein Passwort: nie teilen, nie protokollieren.
- Dahinter begrenzt der Vorschaltserver die Anfragen je Adresse, sonst zählen alle Geräte zusammen.

## Preise vergleichen (auf dem Gerät)
- Stand 0.20.96: nur in der Test-App (`fnAn("sparen")` hängt an `TESTPROTOKOLL`), in der echten App gesperrt, bis Jakob es freigibt. Prüfung: `tools/sparen-gesperrt-test.js`.
- Gespeichert (`S.preise`, `kern/preise-kern.js`): nur Kette, Zutat, Warenname, Preis, Packung, Herkunft und Alter in Monaten. Nie Tag, Woche, Uhrzeit, Filiale, Straße, Bonsumme oder Bonfoto (Jakob: „Ja, aber ohne Woche“).
- Nichts davon geht ins Netz, auch nicht ins Testprotokoll. In die eigene Sicherungsdatei kommt es mit; beim Einlesen prüft `PreiseKern.pruefen` jedes Feld.
- Preislisten aus Dateien zählen immer als „liste“ und überschreiben keine eigenen Preise. Echte Händlerpreise liegen nie im Repo.
- Das Wochenbudget wird nur mit der Einkaufsliste verglichen; Ausgaben werden nicht mitgeschrieben.
- Prospekt als PDF: Die Datei wird im Gerät gelesen und nicht gespeichert. pdf.js 6.5.438 (Apache-2.0) liegt fest in `app/pdf` (Prüfsumme beim Bauen), wird erst beim Auswählen einer PDF geladen und läuft unter der normalen Schutzregel; nur Textauslesen, kein Zeichnen, kein Skript aus der PDF. Kommt nur in die Test-App.
- Angebote (`S.preise.o`) brauchen ihren letzten Tag, sonst wären sie später falsch. Er stammt aus dem Prospekt, nicht aus einem Einkauf, und wird mit dem Angebot nach Ablauf gelöscht.
- Shop-Text einfügen gibt es nur in der Test-App (`TESTPROTOKOLL`). Die App ruft keine Händlerseite ab.

## Sparen (Angebote) – Pflicht vor dem Start
- `kern/angebote-kern.js` rechnet und hat kein Netz. Angebote kommen vom Gerät oder über `netzHolen()`.
- Preise müssen Zahlen in sinnvollem Bereich sein, Ladennamen und Produkte nur mit `esc()`.
- Einkaufsliste und Standort nicht mitschicken: Angebote holen, auf dem Gerät vergleichen.

## Grenzen
- GitHub Pages erlaubt keine eigenen Server-Kopfzeilen: Schutz gegen Einbetten gibt es deshalb nur im Programm (siehe „Einbetten“).
- Test-App und echte App liegen auf derselben Adresse. Technisch könnte die eine an den Speicher der anderen; getrennt sind sie nur durch verschiedene Namen.
- Die Sicherungsdatei ist nur mit Code verschlüsselt; wer „Ohne Code sichern“ wählt, bekommt Klartext. Der Speicher im Gerät selbst ist nicht extra verschlüsselt.

## Sicherung mit Code (1.1.2027)
- `kern/tresor-kern.js`: Code mit 100 Bit Zufall → PBKDF2-SHA256 (600.000 Runden) → Hauptschlüssel (nicht auslesbar) → AES-256-GCM. Jede Datei hat einen neuen IV, der Kopf ist mitgeprüft.
- Der Code wird einmal gezeigt, einmal abgefragt und nie gespeichert. Im Gerät liegt unter „tresor“ nur der nicht auslesbare Schlüssel.
- Auf Apple-Geräten (Safari, App vom Home-Bildschirm) lässt sich der Code im Passwort-Manager des Geräts sichern, wenn der Mensch zustimmt. Chrome, Edge, Firefox und andere bekommen kein Passwortfeld. Jeder Code ist ein eigener Eintrag. Nicht auf einem echten iPhone geprüft, „Kopieren“ bleibt deshalb.
- Ist der Code an, der Schlüssel aber nicht lesbar, sichert die App gar nicht, statt offen zu sichern.
- Ordner am Rechner (Chrome, Edge): gleiche Verschlüsselung. Eigene ältere Dateien ohne Code löscht ein Knopf, nie von selbst.

## Späterer Server-Abgleich: gleich so geplant (Jakob, 1.1.2027)
- Derselbe Code. Aus dem Hauptschlüssel entsteht mit `fuer("abgleich")` ein eigener Schlüssel; verschlüsselt wird auf dem Gerät, der Server speichert nur Unlesbares.
- Nie an den Server: Code, Hauptschlüssel, Salz zusammen mit einem Namen, E-Mail-Adresse. Auch der Betreiber kann nichts lesen und nichts wiederherstellen.
- Weitere Geräte bekommen den Zugang nur über den Code oder den Einladungslink (Schlüssel hinter `#`).

## Zyklus und Geschlecht (30.12.2026)
Liegen nur in `S.zyklus` (eigener Eintrag „zyklus“). Nie in `prefs`, offener Sicherung, Gelerntem, Testprotokoll, Zählung oder Links; `tools/zyklus-test.js` prüft das. Kein Eisprung-Datum, Vorhersage nur als Zeitraum, keine Phasen mit Pille, in Schwangerschaft und Stillzeit. In die Sicherung nur, wenn sie mit Code verschlüsselt ist (Jakob, „Nächste Schritte“).
Die fremde Lebensmittelliste steht nur in `kern/zyklus-liste.js`. Bei einer Beschwerde dort den Schalter auf „aus“ stellen, bauen, veröffentlichen.
