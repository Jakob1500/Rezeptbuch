# Rezeptbuch

Persönliches Rezeptbuch für Rezepte aus Instagram. Web-App per Link, läuft auf dem iPhone ab iPhone 12,
alles bleibt auf dem Gerät (kein Server, kein Tracking, keine fremden Schriften oder Skripte).

## Aufbau

| Ordner | Inhalt |
|---|---|
| `app/js/` | Oberfläche in kleinen Dateien, eine je Bereich; die Nummer bestimmt die Reihenfolge |
| `app/js/03a-sicherheit.js`, `03b-netz.js` | Prüfung aller fremden Daten, einziger Weg ins Netz |
| `app/js/06-aussehen.js`, `app/stil.css` | Farbwelten, Baukasten, Gestaltung |
| `app/seite.html` | Gerüst der Seite |
| `kern/` | Rechnen ohne Oberfläche und Netz: Rezepte, Vorrat; vorbereitet: `angebote-kern` und `sparen-kern` (Sparen), `haushalt-kern` (Server) |
| `server/` | Vorbereitet, nicht gestartet: `laden-melder` (Mitteilung in der Nähe eines Ladens) |
| `daten/` | Nährwerte, Suchliste, Zutaten-Verzeichnis |
| `tools/` | Bauen und Prüfen |
| `tests/` | Tests der Kerne |
| `docs/` | Ausgabe für GitHub Pages. Fest liegen hier nur Übersetzer (`bergamot`), Bon-Leser (`lesen`), Kurzbefehl, Logos, `teilen.html`; den Rest erzeugt der Bau |

## Bauen und prüfen

```
node tools/build-app.js
python3 tools/test-app-bauen.py <main>/docs/test
node tools/alle-tests.js <main>/docs
```

## Datenquelle

Nährwerte: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS), Version 4.0, Karlsruhe,
DOI 10.25826/Data20251217-134202-0. Lizenz: CC BY 4.0. Werte im Rezeptbuch sind daraus berechnet; Stück- und Löffelgewichte sind Richtwerte.

## Datenschutz

Rezepte, Vorrat und Einkaufsliste werden nur im Speicher des Geräts abgelegt. Sicherungen sind eine Datei,
die der Nutzer selbst speichert (z. B. in iCloud Drive). Private Instagram-Exporte gehören nicht in dieses Projekt (siehe `.gitignore`).

## Lizenzen der Daten
- Nährwerte: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS) 4.0, CC BY 4.0.
- Einträge in `daten/gelernt-zentral.json` mit `"art": "off"`: Enthält Daten von Open Food Facts (https://openfoodfacts.org), verfügbar unter der Open Database License (ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/). Diese Einträge (der aus Open Food Facts abgeleitete Teil) stehen ebenfalls unter der ODbL.
