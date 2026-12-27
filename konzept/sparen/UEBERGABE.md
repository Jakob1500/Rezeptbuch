# Sparpotenzial: Übergabe

Stand 27.12.2026. Zweig `sparpotenzial`. **In der Test-App ist nichts davon.** Einbau erst nach Jakobs Antworten im Artefakt „Sparpotenzial Einkauf“.

## Ziel
Die Einkaufsliste zeigt, was sie in welchem Laden kostet, was für und gegen jeden Laden spricht, wohin es sich heute lohnt und was ein Laden, zwei oder „egal“ ausmachen.

## Ablauf
1. **Liste:** `K.shoppingList`, Vorhandenes ist abgezogen. Bleibt auf dem Gerät.
2. **Preise:** eigene Bons, Handeingabe, geteilter Prospekt, später eine Wochendatei. Kommen aufs Gerät, nie umgekehrt.
3. **Vergleich:** `SparenKern.vergleichen()`, ganze Packungen, Kartenpreise, Mehrkauf, Weg.
4. **Rat:** ein Satz, oder „fast gleich“, oder „zu wenig Preise“.

## Dateien
| Datei | Aufgabe |
|---|---|
| `kern/sparen-kern.js` | Vergleich, Preisspeicher, Prüfer der Wochendatei. Kein Netz, keine Oberfläche, keine Sätze |
| `kern/angebote-kern.js` | Produktname ↔ Zutat, Packungen, Leser für ALDI Nord |
| `kern/prospekt-kern.js` | Prospektseite (Wörter mit Lage) → Angebote |
| `tools/sparen-test.js` | Prüfungen samt Zufallslisten gegen stumpfes Durchprobieren |
| `tools/zuordnung-messen.js` | misst die Zuordnung an getrennten Paaren |
| `konzept/sparen/` | dieses Dokument und der bedienbare Entwurf (`seite/`) |

## Schnittstelle in Kurzform
`vergleichen({ liste, preise, laeden:[{id,name,km}], lieblingsladen, hoechstens:1|2|3|"egal", centProKm, mindestJeLaden, karten, marken, heute })`

Ein Preis: `{ laden, key|name, art:"angebot"|"eigen"|"schaetzung", preisCent, packung:{g|ml|stk|lose}, von, bis, datum, karte, mehrkauf }`. Alles in ganzen Cent. Minus bedeutet billiger.

Status der Empfehlung: `empfehlung`, `zu-knapp`, `zu-wenig-preise`, `lieblingsladen-ohne-preise`, `nur-ein-laden`, `liste-leer`.

## Entscheidungen und Gründe
- **Nur gleiche Sachen vergleichen.** Sonst wirkt der Laden mit den meisten Lücken am billigsten.
- **Rat erst ab der Hälfte echter Preise, „fast gleich“ unter 50 Cent.** Gesetzte Werte, nicht gemessen, oben im Kern änderbar.
- **Streichpreise zählen nicht.** Ersparnis ist der Unterschied zwischen Läden heute.
- **Schätzungen gelten für alle Läden gleich** und begründen nie einen Rat.
- **Eine Datei für ganz Deutschland** statt je Region: Sonst verrät der Abruf den Wohnort.
- **Keine Logos, keine Prospektbilder.** Name als Text, Prospekt nur verlinken.

## Hürden
| Hürde | Probiert | Ausweg |
|---|---|---|
| Keine offene Schnittstelle | Händler, Portale, offene Daten, Statistikamt | Bons und geteilte Prospekte zuerst, Partner später |
| Auslesen rechtlich offen | Urteile und Bedingungen über Suche | nur mit Erlaubnis; Sperren nie umgehen; Anwalt vor einem Geschäft |
| Projekt ist öffentlich | – | keine echten Händlerpreise in Git oder `docs/` |
| Offene Preisdaten dünn | Datensatz geladen und ausgezählt: 18.589 Preise in Deutschland, 1.716 in 90 Tagen | nur als Hilfe für Strichcodes |
| Bon-Leser wirft Beträge weg | `bonLesen` merkt nur `preis = true` | `24-kassenbon.js` muss den Bontext an `bonPreise` geben |
| Händlerseiten hier gesperrt | direkter Abruf, Lesewerkzeug, Suche | Bedingungen je Kette von Hand lesen, bevor etwas automatisch läuft |

## Werte, die berührt werden
- **`SICHERHEIT.md`: „Kein Datum zu einem Laden speichern.“** Preise müssen altern können. Gespeichert würden nur Kette und Montag der Woche. Braucht Jakobs Ja und dann eine Änderung in `SICHERHEIT.md`.
- **Offizielle Quellen:** Bons und Fotos sind eigene Belege. Herkunft und Alter stehen an jedem Preis.
- **Wenig Text:** Stand und Lücken bleiben trotzdem sichtbar („13 von 15 Preisen bekannt“).

## Einbau in die Test-App (nach Freigabe)
1. `git merge sparpotenzial` in den Stand der Test-App, Tests laufen lassen.
2. `app/js/21c-sparen.js`: Karte im Einkauf und Ansicht wie im Entwurf. Texte über `esc()`, Erklärungen über `erklaer()`.
3. `24-kassenbon.js`: Bontext an `bonPreise`, Preise bestätigen lassen, `preiseMerken`.
4. Einstellungen, Seite „Einkauf“: an/aus, Lieblingsladen, Zahl der Läden, Weg, „Preise löschen“.
5. `S.preise` in `28-sicherung.js` und `tools/umzug-test.js`; `SICHERHEIT.md`; `tools/unveroeffentlicht.json`; `textmenge-test`.
6. Am iPhone mit echten Bons testen, bevor ein Rat angezeigt wird.

## Später
Wochendatei über Jakobs Server (nur erlaubte Quellen, je Kette ein Schalter), dann Vertrag mit einem Prospekt-Partner. Die Rechercheberichte mit allen Quellen hat Jakob als Datei; sie liegen absichtlich nicht im öffentlichen Projekt.
