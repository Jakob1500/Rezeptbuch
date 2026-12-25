#!/usr/bin/env python3
"""Baut „Kombüse Laden“ (25.12.2026) – VORBEREITUNG, erst mit laufendem server/laden-melder.js nutzbar.

Die Automation „Ankunft“ am iPhone startet ihn, je Laden eine. Er ruft nur die geheime Adresse auf:
kein Standort, kein Ladenname, keine Artikel. Die Adresse fragt das iPhone beim Hinzufügen einmal ab.
Aufruf: python3 tools/kurzbefehl/laden-bauen.py [ziel.shortcut]
Signieren am Mac: shortcuts sign -m anyone -i <ziel> -o "Kombüse Laden.shortcut"
Am iPhone noch zu bestätigen: die Abfrage beim Hinzufügen und der Aufruf bei gesperrtem Gerät.
"""
import os, plistlib, sys

HIER = os.path.dirname(os.path.abspath(__file__))
TEXT, ADR, LADEN = "7B0E3C52-6B1D-4E0B-9B57-0C6B6B1F5A01", "7B0E3C52-6B1D-4E0B-9B57-0C6B6B1F5A02", "7B0E3C52-6B1D-4E0B-9B57-0C6B6B1F5A03"


def aus(name, uid):
    return {"Value": {"string": "\ufffc", "attachmentsByRange": {"{0, 1}": {"OutputName": name, "OutputUUID": uid, "Type": "ActionOutput"}}},
            "WFSerializationType": "WFTextTokenString"}


def aktion(art, **p):
    return {"WFWorkflowActionIdentifier": "is.workflow.actions." + art, "WFWorkflowActionParameters": p}


d = plistlib.load(open(os.path.join(HIER, "In-die-Kombuese-unsigniert.shortcut"), "rb"))
d["WFWorkflowActions"] = [aktion("gettext", UUID=TEXT, WFTextActionText=""),
                          aktion("url", UUID=ADR, WFURLActionURL=aus("Text", TEXT)),
                          aktion("downloadurl", UUID=LADEN, WFURL=aus("URL", ADR))]
d["WFWorkflowImportQuestions"] = [{"ActionIndex": 0, "Category": "Parameter", "DefaultValue": "", "ParameterKey": "WFTextActionText",
                                   "Text": "Füge hier deine Adresse aus der Kombüse ein."}]
d["WFWorkflowTypes"], d["WFWorkflowInputContentItemClasses"] = [], []
d["WFWorkflowHasShortcutInputVariables"] = False
d.pop("WFWorkflowNoInputBehavior", None)
ziel = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, "Kombuese-Laden-unsigniert.shortcut")
plistlib.dump(d, open(ziel, "wb"), fmt=plistlib.FMT_BINARY)
print(ziel)
