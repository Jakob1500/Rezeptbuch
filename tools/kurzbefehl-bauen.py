#!/usr/bin/env python3
"""Baut den Kurzbefehl „In die Kombüse“ (Grundweg: nur Beschreibung, ohne Ton und Blog) als unsignierte Datei.

Aufruf:  python3 tools/kurzbefehl-bauen.py [ausgabe.shortcut]
Danach am Mac signieren (nur dort möglich):
  shortcuts sign -m anyone -i "In die Kombuese 2-unsigniert.shortcut" -o "In die Kombuese 2.shortcut"

Ablauf des Kurzbefehls (Stand 08.12.2026):
  1  Eingabe aus dem Teilen-Menü, sonst Zwischenablage
  2  Links aus der Eingabe holen, ersten nehmen
  3  „URL erweitern“ – macht aus instagram.com/share/… den echten Beitrags-Link (F7)
  4  Beitrags-Link per Muster herausschneiden; keiner da → Mitteilung + Ende (I2)
  5  Adresse …/embed/captioned/ als echte URL bauen (behebt „Keine Konvertierung von Formatierter Text in URL“)
  6  Vorschau-Seite laden
  7  REZEPTBUCH / Link / ###TEXT### / Inhalt → Zwischenablage, Mitteilung „Kopiert“
Ton und Blog kommen später in einer eigenen, getesteten Erweiterung dazu.
"""
import plistlib, sys, uuid

OBJ = "￼"  # Platzhalter für eine Variable im Text
acts = []


def u():
    return str(uuid.uuid4()).upper()


def out(uid, name):
    return {"Type": "ActionOutput", "OutputUUID": uid, "OutputName": name}


def att(v):
    return {"Value": v, "WFSerializationType": "WFTextTokenAttachment"}


def text(*teile):
    """Text mit Variablen: teile sind Strings oder Variablen-Dicts."""
    s, an = "", {}
    for t in teile:
        if isinstance(t, str):
            s += t
        else:
            an["{%d, 1}" % len(s)] = t
            s += OBJ
    return {"Value": {"string": s, "attachmentsByRange": an}, "WFSerializationType": "WFTextTokenString"}


def act(ident, params, uid=None):
    p = dict(params)
    if uid:
        p["UUID"] = uid
    acts.append({"WFWorkflowActionIdentifier": ident, "WFWorkflowActionParameters": p})


def mitteilung(titel, body):
    act("is.workflow.actions.notification", {"WFNotificationActionTitle": titel, "WFNotificationActionBody": body, "WFNotificationActionSound": False})


EINGABE = {"Type": "ExtensionInput"}

# 2 Links aus der Eingabe
u_links = u(); act("is.workflow.actions.detect.link", {"WFInput": att(EINGABE)}, u_links)
u_erst = u(); act("is.workflow.actions.getitemfromlist", {"WFInput": att(out(u_links, "URLs")), "WFItemSpecifier": "First Item"}, u_erst)
# 3 share-Links auflösen
u_exp = u(); act("is.workflow.actions.url.expand", {"WFURL": att(out(u_erst, "Objekt aus Liste"))}, u_exp)
# 4 Beitrags-Link herausschneiden
u_match = u(); act("is.workflow.actions.text.match", {
    "WFMatchTextPattern": r"https?://(www\.)?instagram\.com/(p|reel|reels|tv)/[A-Za-z0-9_-]+",
    "WFMatchTextCaseSensitive": False,
    "text": text(out(u_exp, "Erweiterte URL"))}, u_match)
u_link = u(); act("is.workflow.actions.getitemfromlist", {"WFInput": att(out(u_match, "Treffer")), "WFItemSpecifier": "First Item"}, u_link)
LINK = out(u_link, "Beitrags-Link")
# kein Link → Mitteilung und Ende
g = u()
act("is.workflow.actions.conditional", {"GroupingIdentifier": g, "WFControlFlowMode": 0, "WFCondition": 101, "WFInput": {"Type": "Variable", "Variable": att(LINK)}})
mitteilung("Kombüse", "Kein Instagram-Beitrag erkannt. Bitte in Instagram bei einem Beitrag auf „Teilen“ tippen und „In die Kombüse“ wählen.")
act("is.workflow.actions.exit", {})
act("is.workflow.actions.conditional", {"GroupingIdentifier": g, "WFControlFlowMode": 2})
# 5 echte URL bauen
u_url = u(); act("is.workflow.actions.url", {"WFURLActionURL": text(LINK, "/embed/captioned/")}, u_url)
# 6 Vorschau-Seite laden
u_dl = u(); act("is.workflow.actions.downloadurl", {"WFURL": text(out(u_url, "URL")), "WFHTTPMethod": "GET"}, u_dl)
# 7 Übergabe an die App
u_txt = u(); act("is.workflow.actions.gettext", {"WFTextActionText": text("REZEPTBUCH\n", LINK, "\n###TEXT###\n", out(u_dl, "Inhalt der URL"))}, u_txt)
act("is.workflow.actions.setclipboard", {"WFInput": att(out(u_txt, "Text"))})
mitteilung("Kombüse", "Rezept kopiert – jetzt Kombüse öffnen.")

wf = {
    "WFWorkflowActions": acts,
    "WFWorkflowClientVersion": "2607.0.2",
    "WFWorkflowMinimumClientVersion": 900,
    "WFWorkflowMinimumClientVersionString": "900",
    "WFWorkflowIcon": {"WFWorkflowIconStartColor": 4282601983, "WFWorkflowIconGlyphNumber": 59511},
    "WFWorkflowImportQuestions": [],
    "WFWorkflowInputContentItemClasses": ["WFURLContentItem", "WFStringContentItem", "WFRichTextContentItem"],
    "WFWorkflowOutputContentItemClasses": [],
    "WFWorkflowTypes": ["ActionExtension"],
    "WFWorkflowHasShortcutInputVariables": True,
    "WFWorkflowNoInputBehavior": {"Name": "WFWorkflowNoInputBehaviorGetClipboard", "Parameters": {}},
    "WFQuickActionSurfaces": [],
}

ziel = sys.argv[1] if len(sys.argv) > 1 else "In die Kombuese 2-unsigniert.shortcut"
with open(ziel, "wb") as f:
    plistlib.dump(wf, f, fmt=plistlib.FMT_BINARY)
print(f"{ziel}: {len(acts)} Aktionen")
