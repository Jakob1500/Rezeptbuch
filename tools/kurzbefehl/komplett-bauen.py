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
  4  Ob Ton nötig ist, prüft Kombüse nach dem Einfügen mit allen Regeln des Kerns und zeigt dann die Anleitung.
  3  Beschreibung wird sofort gesichert; Blog und Ton werden einzeln gemeldet (1/3, 2/3, Schluss = 3/3).
Aufruf: python3 tools/kurzbefehl/komplett-bauen.py [ziel.shortcut]
Signieren am Mac: shortcuts sign -m anyone -i <ziel> -o "In die Kombüse.shortcut"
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
# 2b (Pasta-Test 11.12.): statt „Ton-Zeichen: 1“ klar „Ton: keiner“ / „Ton: übernommen“ – Wenn Anzahl < 2 … Sonst … Ende
import copy, uuid as _u
gruppe = str(_u.uuid4()).upper()
def schluss(tontext):
    n = copy.deepcopy(A[50]); q = n["WFWorkflowActionParameters"]; q["UUID"] = str(_u.uuid4()).upper()
    s = "Rezept kopiert – jetzt Kombüse öffnen.\nTon: " + tontext + "\nBlog: "
    q["WFNotificationActionTitle"] = "Kombüse 3/3 – fertig"
    q["WFNotificationActionBody"]["Value"] = {"string": s + "￼", "attachmentsByRange": {"{%d, 1}" % len(s): blog}}
    return n
wenn = {"WFWorkflowActionIdentifier": "is.workflow.actions.conditional", "WFWorkflowActionParameters": {
    "GroupingIdentifier": gruppe, "UUID": str(_u.uuid4()).upper(), "WFCondition": 0, "WFControlFlowMode": 0, "WFNumberValue": "2",
    "WFInput": {"Type": "Variable", "Variable": {"Value": dict(zaehl), "WFSerializationType": "WFTextTokenAttachment"}}}}
sonst = {"WFWorkflowActionIdentifier": "is.workflow.actions.conditional", "WFWorkflowActionParameters": {"GroupingIdentifier": gruppe, "UUID": str(_u.uuid4()).upper(), "WFControlFlowMode": 1}}
ende = {"WFWorkflowActionIdentifier": "is.workflow.actions.conditional", "WFWorkflowActionParameters": {"GroupingIdentifier": gruppe, "UUID": str(_u.uuid4()).upper(), "WFControlFlowMode": 2}}
A[50:51] = [wenn, schluss("keiner"), sonst, schluss("übernommen"), ende]


# 3  Robust (Jakob, 11.12.): Die Beschreibung ist sofort gesichert; Blog und Ton werden danach einzeln
#    versucht und gemeldet. Scheitert ein späterer Teil, liegt die Beschreibung trotzdem in der Zwischenablage.
import uuid
OBJ = "\ufffc"
def var(n): return {"Type": "Variable", "VariableName": n}
def text(*teile):
    s, an = "", {}
    for t in teile:
        if isinstance(t, str): s += t
        else: an["{%d, 1}" % len(s)] = t; s += OBJ
    return {"Value": {"string": s, "attachmentsByRange": an}, "WFSerializationType": "WFTextTokenString"}
def kopieren(*teile):
    u = str(uuid.uuid4()).upper()
    return [{"WFWorkflowActionIdentifier": "is.workflow.actions.gettext", "WFWorkflowActionParameters": {"UUID": u, "WFTextActionText": text(*teile)}},
            {"WFWorkflowActionIdentifier": "is.workflow.actions.setclipboard", "WFWorkflowActionParameters": {"WFInput": {"Value": {"Type": "ActionOutput", "OutputUUID": u, "OutputName": "Text"}, "WFSerializationType": "WFTextTokenAttachment"}}}]
def melden(titel, *teile):
    return [{"WFWorkflowActionIdentifier": "is.workflow.actions.notification", "WFWorkflowActionParameters": {"WFNotificationActionTitle": titel, "WFNotificationActionBody": text(*teile), "WFNotificationActionSound": False}}]

assert ident(25) == "is.workflow.actions.conditional" and ident(18) == "is.workflow.actions.setvariable" and ident(36) == "is.workflow.actions.getlastvideo"
# vor dem Ton (Index 36): Beschreibung + Blog sichern und melden
A[36:36] = kopieren("REZEPTBUCH\n", var("Link"), "\n###TEXT###\n", var("Inhalt"), "\n###BLOG###\n", var("BlogLink"), "\n", var("Blog")) + \
           melden("Kombüse 2/3 – Blog", "Blog-Link: ", var("BlogLink"), "\n(leer = kein Blog in der Beschreibung)")
# nach dem Laden der Beschreibung (Index 18): sofort sichern und melden
A[19:19] = kopieren("REZEPTBUCH\n", var("Link"), "\n###TEXT###\n", var("Inhalt")) + \
           melden("Kombüse 1/3 – Beschreibung", "Beschreibung ist kopiert. Jetzt folgen Blog und Ton.")

# 4  Ob Ton nötig ist, entscheidet Kombüse selbst mit den Regeln des Kerns (App 0.20.32), nicht der Kurzbefehl.


ziel = sys.argv[1] if len(sys.argv) > 1 else "In-die-Kombuese-unsigniert.shortcut"
plistlib.dump(d, open(ziel, "wb"), fmt=plistlib.FMT_BINARY)
print(ziel, len(A), "Aktionen")
