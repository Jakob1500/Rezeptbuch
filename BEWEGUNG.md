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
| Knopf drücken | Press feedback | `scale` .86 (runde Symbole) · .93–.97 (je nach Breite) · .985 (Zeilen); 90 ms hinein, mind. 90 ms sichtbar, 240 ms zurück | gilt von selbst für jeden `button` und alles mit `data-a` (`31a-beruehrung.js`) |
| Zeile drücken | Highlight | Hintergrund 6 % dunkler | gilt von selbst für `.row` |
| Fenster herein / hinaus | Slide in / out | 400 / 260 ms, `--fenster` | `sheet()`, `closeSheet()` |
| Herunterwischen | Drag to dismiss | 1:1 auf der ganzen Fläche, sobald der Inhalt oben steht; am Griff und auf dem Abgedunkelten immer; zu ab 20 % (max. 110 px, Vollbild 140 px) oder 0,3 px/ms | `ziehbar()`; `sheet()` ruft es selbst auf |
| Meldung | Slide in, Swipe to dismiss | 400 / 200 ms `ease`; weg ab 45 px oder 0,11 px/ms | `toast()`, `toastZurueck()` |
| Plus-Menü | Origin-aware pop in | aus dem Knopf, `scale(.95)`, 180 / 120 ms | `renderFab()` |
| Eingeblendetes | Pop in | `rein(el, "scale(.97)", 160)` | `rein()` |
| Willkommen: Sanddorn wächst | Zeitraffer, Idle sway | auf Wunsch von Jakob: 5,6 s Wachsen, danach Wind mit Böen, nur solange die Seite offen ist; „Los geht’s“ geht sofort; wächst auch bei „Bewegung reduzieren“ (Jakob, 26.12.), dort hört der Wind nach einer Runde auf. Gemalt aus Blender (Bilderstrom mit Deckkraft), sonst gezeichnet | `dornLos()` in `16b-willkommen.js`, Modell in `tools/sanddorn/` |
| Laden nach Foto oder Scan | Progress, Zeitraffer | auf Wunsch von Jakob (27.12.): kleiner Sanddorn wächst mit dem Fortschritt, wird nie vorzeitig fertig; bei „Bewegung reduzieren“ ohne Wiegen | `ladeSheet()`, `ladeStand()` in `24c-laden.js` |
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
8. Jede neue Ebene (Fenster, Vollbild, Karte) lässt sich herunterwischen: `sheet()` benutzen oder `ziehbar(el, { zu })` aufrufen und in `tools/ziehen-test.js` eintragen. Der Test schlägt sonst fehl.
9. Hinweise, die von selbst kommen, warten auf `ebeneFrei()` (2,5 s nach dem letzten Schließen). Sonst wirkt es, als ginge ein Fenster nicht zu.
