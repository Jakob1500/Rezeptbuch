#!/usr/bin/env python3
"""Baut „Kombuese Komplett“ aus dem am iPhone erprobten „Kombuese Test 3“ (14.11.2026).

Ablauf: share-Links (nur instagram.com/share/…) auflösen → Beitrags-Link → Vorschau-Seite (Beschreibung)
→ Blog-Link aus der Beschreibung laden → Ton: neuestes Video aus Fotos, nur wenn jünger als 10 Min.,
nur Ton umwandeln, transkribieren, Video löschen → REZEPTBUCH/###TEXT###/###TON###/###BLOG### in die
Zwischenablage → Mitteilung.
Änderungen gegenüber Test 3 (11.12.2026):
  1  Vorschau-Adresse wird mit der Aktion „URL“ gebaut statt als Text (Fehler „Keine Konvertierung von
     Formatierter Text in URL“, gefunden am 08.12.).
  2  Verständliche Schluss-Mitteilung statt Prüfinfo.
Aufruf: python3 tools/kurzbefehl/komplett-bauen.py [ziel.shortcut]
Signieren am Mac: shortcuts sign -m anyone -i <ziel> -o "Kombuese Komplett.shortcut"
"""
import os, plistlib, sys

HIER = os.path.dirname(os.path.abspath(__file__))
d = plistlib.load(open(os.path.join(HIER, "basis-test3.shortcut"), "rb"))
A = d["WFWorkflowActions"]


def ident(i):
    return A[i]["WFWorkflowActionIdentifier"]


# 1  Schritt 16 (Text „<Link>/embed/captioned/“) → Aktion URL, Schritt 17 lädt deren Ausgabe
assert ident(16) == "is.workflow.actions.gettext" and ident(17) == "is.workflow.actions.downloadurl"
p16 = A[16]["WFWorkflowActionParameters"]
A[16] = {"WFWorkflowActionIdentifier": "is.workflow.actions.url",
         "WFWorkflowActionParameters": {"UUID": p16["UUID"], "WFURLActionURL": p16["WFTextActionText"]}}
A[17]["WFWorkflowActionParameters"]["WFURL"]["Value"]["attachmentsByRange"]["{0, 1}"]["OutputName"] = "URL"

# 2  Schluss-Mitteilung
assert ident(50) == "is.workflow.actions.notification"
p50 = A[50]["WFWorkflowActionParameters"]
an = p50["WFNotificationActionBody"]["Value"]["attachmentsByRange"]
zaehl, blog = an["{51, 1}"], an["{64, 1}"]
s = "Rezept kopiert – jetzt Kombüse öffnen.\nTon-Zeichen: "
p50["WFNotificationActionTitle"] = "Kombüse"
p50["WFNotificationActionBody"]["Value"] = {
    "string": s + "￼\nBlog: ￼",
    "attachmentsByRange": {"{%d, 1}" % len(s): zaehl, "{%d, 1}" % (len(s) + len("￼\nBlog: ")): blog}}

ziel = sys.argv[1] if len(sys.argv) > 1 else "Kombuese-Komplett-unsigniert.shortcut"
plistlib.dump(d, open(ziel, "wb"), fmt=plistlib.FMT_BINARY)
print(ziel, len(A), "Aktionen")
