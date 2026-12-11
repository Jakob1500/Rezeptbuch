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
  4  Ton-Hinweis nur, wenn die Beschreibung kein vollständiges Rezept enthält.
  3  Beschreibung wird sofort gesichert; Blog und Ton werden einzeln gemeldet (1/3, 2/3, Schluss = 3/3).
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
p50["WFNotificationActionTitle"] = "Kombüse 3/3 – fertig"
p50["WFNotificationActionBody"]["Value"] = {
    "string": s + "￼\nBlog: ￼",
    "attachmentsByRange": {"{%d, 1}" % len(s): zaehl, "{%d, 1}" % (len(s) + len("￼\nBlog: ")): blog}}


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

# 4  Ton nur bei Bedarf (Jakob, 11.12.): grobe Prüfung, ob die Beschreibung ein vollständiges Rezept enthält
#    (mind. 3 Zeilen mit Mengen und ein Hinweis auf Schritte). Fehlt etwas und gibt es noch keinen Ton,
#    bittet eine Meldung: Reel in Instagram herunterladen und den Beitrag noch einmal teilen.
#    Beim zweiten Teilen findet der Ton-Teil das frische Video; Kombüse ergänzt das schon gespeicherte Rezept.
def aktion(ident, params, uid=None):
    p = dict(params)
    if uid: p["UUID"] = uid
    return {"WFWorkflowActionIdentifier": "is.workflow.actions." + ident, "WFWorkflowActionParameters": p}
def neu(): return str(uuid.uuid4()).upper()
def ausgabe(u, n): return {"Value": {"Type": "ActionOutput", "OutputUUID": u, "OutputName": n}, "WFSerializationType": "WFTextTokenAttachment"}
def wenn(g, bed, eingabe, **extra):
    p = {"GroupingIdentifier": g, "WFControlFlowMode": 0, "WFCondition": bed, "WFInput": {"Type": "Variable", "Variable": eingabe}}
    p.update(extra); return aktion("conditional", p)
def ende(g): return aktion("conditional", {"GroupingIdentifier": g, "WFControlFlowMode": 2})
def setze(name, wert):
    u = neu()
    return [aktion("gettext", {"WFTextActionText": text(wert)}, u),
            aktion("setvariable", {"WFVariableName": name, "WFInput": ausgabe(u, "Text")})]

MENGEN = r"(?m)^\W{0,4}(\d+([.,/–-]\d+)?|½|¼|¾)\s?[A-Za-zÄÖÜäöüß]"
SCHRITTE = r"(?i)(zubereitung|anleitung|so geht|schritt|method|instructions|directions|preparation|(^|\n)\W{0,4}1[.)] )"
u_m, u_n, u_s, g1, g2 = neu(), neu(), neu(), neu(), neu()
pruefung = setze("TonNoetig", "nein") + [
    aktion("text.match", {"WFMatchTextPattern": MENGEN, "WFMatchTextCaseSensitive": False, "text": text(var("Inhalt"))}, u_m),
    aktion("count", {"WFCountType": "Items", "Input": ausgabe(u_m, "Matches")}, u_n),
    wenn(g1, 0, ausgabe(u_n, "Count"), WFNumberValue="3")] + setze("TonNoetig", "ja") + [ende(g1),
    aktion("text.match", {"WFMatchTextPattern": SCHRITTE, "WFMatchTextCaseSensitive": False, "text": text(var("Inhalt"))}, u_s),
    wenn(g2, 101, ausgabe(u_s, "Matches"))] + setze("TonNoetig", "ja") + [ende(g2)]

u_j, u_t, g3, g4 = neu(), neu(), neu(), neu()
hinweis = [
    aktion("text.match", {"WFMatchTextPattern": "ja", "WFMatchTextCaseSensitive": False, "text": text(var("TonNoetig"))}, u_j),
    wenn(g3, 100, ausgabe(u_j, "Matches")),
    aktion("text.match", {"WFMatchTextPattern": r"\w{20,}|\w+\s+\w+\s+\w+", "WFMatchTextCaseSensitive": False, "text": text(var("Ton"))}, u_t),
    wenn(g4, 101, ausgabe(u_t, "Matches")),
    aktion("alert", {"WFAlertActionTitle": "Rezept unvollständig – Ton holen?",
                     "WFAlertActionMessage": "Beschreibung und Blog sind schon kopiert. Für den Ton: Tippe in Instagram beim Reel auf Teilen → „Herunterladen“ und teile den Beitrag danach noch einmal mit „Kombuese Komplett“. Kombüse ergänzt dann das Rezept.",
                     "WFAlertActionCancelButtonShown": False}),
    ende(g4), ende(g3)]

i_video = next(i for i, a in enumerate(A) if a["WFWorkflowActionIdentifier"].endswith("getlastvideo"))
i_schluss = next(i for i, a in enumerate(A) if i > i_video and a["WFWorkflowActionIdentifier"].endswith("gettext"))
A[i_schluss:i_schluss] = hinweis      # nach dem Ton-Teil, vor der Schluss-Übergabe
A[i_video:i_video] = pruefung         # vor dem Ton-Teil

ziel = sys.argv[1] if len(sys.argv) > 1 else "Kombuese-Komplett-unsigniert.shortcut"
plistlib.dump(d, open(ziel, "wb"), fmt=plistlib.FMT_BINARY)
print(ziel, len(A), "Aktionen")
