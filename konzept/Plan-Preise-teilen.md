# Plan: Preise gemeinsam sammeln, ohne dass du etwas über Personen erfährst

Stand 27.12.2026. Nur ein Plan. **Heute verschickt die App keine Preise.**

## Das Wichtigste zuerst
„Ich kann gar nichts lesen“ und „alle sehen eine gemeinsame Preisliste“ schließen sich aus: Was in der Liste steht, muss jemand lesen können. Möglich ist: **Du siehst Preise, aber nie, von wem sie kommen.**

| | Lesbar für dich? | Weg |
|---|---|---|
| Vorrat, Einkaufsliste, Rezepte (später: Haushalt teilen) | Nein | auf dem Gerät verschlüsselt, der Schlüssel verlässt die Geräte nicht |
| Gemeldeter Preis | Ja, aber ohne Person | siehe unten |

## Was ein gemeldeter Preis enthält
„REWE, Tofu 200 g, 1,99 €, dieser Monat.“ Mehr nicht.

Nie dabei: Name, Kennung des Geräts, Filiale, Ort, Tag, Uhrzeit, Bonfoto, Bonsumme, was sonst noch auf dem Bon stand.

## Schutz auf dem Weg
1. **Nur nach Zustimmung**, abschaltbar. Vor dem Senden zeigt die App genau, was rausgeht.
2. **Jeder Preis einzeln** und zeitversetzt, damit niemand einen ganzen Einkauf wieder zusammensetzt.
3. **Zwischenstelle:** Sie sieht die Internetadresse, aber nicht den Inhalt. Dein Server sieht den Inhalt, aber nicht die Internetadresse. Dafür gibt es einen offenen Standard (Oblivious HTTP, RFC 9458). Beide Stellen dürfen nicht dir allein gehören, sonst nützt es nichts.
4. **Keine Protokolle** auf dem Server.
5. **Erst ab drei gleichen Meldungen** erscheint ein Preis für alle. Das hilft auch gegen Fehler und Scherze.

## Was offen bleibt
- Ohne Kennung ist Missbrauch schwerer zu stoppen. Die Drei-Meldungen-Regel hilft, löst es aber nicht ganz.
- Seltene Waren könnten trotzdem etwas verraten. Darum zählen nur Zutaten, die viele kaufen.
- Die Internetadresse gilt rechtlich meist als persönliche Angabe. Datenschutztext und Vertrag mit der Zwischenstelle sollte vor dem Start jemand Fachkundiges prüfen.

## Entscheidungen, die nur du triffst
Server und Zwischenstelle (Kosten), Start des Sammelns, Text der Zustimmung.
