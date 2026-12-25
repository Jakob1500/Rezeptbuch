# Bewegung und Berührung in der Kombüse

Gilt für jede neue Funktion (Jakob, 25.12.2026; Auswahl aus den Skills von Emil Kowalski). Zuerst in der Test-App, erst nach Freigabe in der echten App.
Prüfen: `node tools/bewegung-test.js docs`

## Soll es sich überhaupt bewegen?
- Reiter wechseln, Rezept öffnen, Kochschritt weiter, alles per Tastatur: **nein**, sofort.
- Fenster, Meldung, Menü, Baukasten, Einführung: **ja**, wenn es zeigt, woher etwas kommt oder dass der Tipp ankam.
- Nur schmücken ist kein Grund. Zwei Dinge gleichzeitig pulsieren lassen auch nicht.

## Werte (nichts Eigenes erfinden)
| Was | Fachwort | Werte | Im Code |
| --- | --- | --- | --- |
| Knopf drücken | Press feedback | `scale: .97` (Kacheln .98), 160 ms, `--raus` | gilt von selbst für jeden `button` |
| Zeile drücken | Highlight | Hintergrund 6 % dunkler | gilt von selbst für `.row` |
| Fenster herein / hinaus | Slide in / out | 400 / 260 ms, `--fenster` | `sheet()`, `closeSheet()` |
| Fenster ziehen | Drag to dismiss | 1:1; zu ab 25 % (max. 140 px) oder 0,4 px/ms | `fensterZug()` |
| Meldung | Slide in, Swipe to dismiss | 400 / 200 ms `ease`; weg ab 45 px oder 0,11 px/ms | `toast()`, `toastZurueck()` |
| Plus-Menü | Origin-aware pop in | aus dem Knopf, `scale(.95)`, 180 / 120 ms | `renderFab()` |
| Eingeblendetes | Pop in | `rein(el, "scale(.97)", 160)` | `rein()` |
| Zeile wischen | Swipe action | ab 70 px, oder 45 px mit Schwung; Innehalten löst nicht aus | `weit()` |

`--raus` = `cubic-bezier(.23,1,.32,1)`, `--fenster` = `cubic-bezier(.32,.72,0,1)`

## Regeln
1. Nur `transform`, `scale` und `opacity` bewegen, nie Höhe, Breite oder Abstände. Nie aus `scale(0)`, nie `ease-in`, nie `transition: all`.
2. Alles ist unterbrechbar: Neu tippen oder greifen übernimmt den sichtbaren Stand (`hoeheJetzt()`), nichts springt. Die App ist nie blockiert.
3. Fenster nur über `sheet()` / `closeSheet()`. Fenster → Fenster tauscht nur den Inhalt.
4. „Bewegung reduzieren“: nur einblenden (`ruhig.matches`; `rein()` macht das von selbst).
5. Lange Wörter brechen um. Neue Ansichten bei 320 px Breite mit langem Wort ansehen.
6. Platz für Nachladendes vorher freihalten, damit nichts springt.
7. Beim Drücken schrumpft der Knopf. Langes Drücken deshalb nie über `pointerleave` eines inneren Elements abbrechen.
