#!/usr/bin/env python3
"""Nächste Fassung des Kurzbefehls „In die Kombüse“ (26.12.2026), gebaut aus der ausgelieferten Fassung.
  1  Blog-Link ohne Satzzeichen am Ende: „https://blog.de/rezept.“ und „(https://blog.de/rezept/)“ luden bisher eine falsche Adresse.
  2  „www.blog.de/rezept“ bekommt https:// davor, sonst wurde der Blog nicht geladen.
  3  Shop-, Video- und Sammel-Links (Amazon, YouTube, TikTok, Linktree …) zählen nicht als Blog; der nächste Link kommt dran.
Aufruf: python3 tools/kurzbefehl/naechste-bauen.py [ziel]   Signieren am Mac: shortcuts sign -m anyone -i <ziel> -o "In die Kombüse.shortcut"
Prüfen: node tools/kurzbefehl-wege-test.js docs --naechste. Erst nach dem Signieren und einem Test am iPhone ersetzt sie die alte Datei."""
import copy, os, plistlib, sys, uuid
HIER = os.path.dirname(os.path.abspath(__file__))
d = plistlib.load(open(os.path.join(HIER, "In-die-Kombuese-unsigniert.shortcut"), "rb")); A = d["WFWorkflowActions"]
P = lambda i: A[i]["WFWorkflowActionParameters"]
i = next(n for n, a in enumerate(A) if "fbcdn" in str(a["WFWorkflowActionParameters"].get("WFMatchTextPattern", "")))
alt = P(i)["WFMatchTextPattern"]
assert alt.endswith(r'|ogp\.me))[^\s"<>\p{Cf}]+'), alt
P(i)["WFMatchTextPattern"] = alt.replace(r'|ogp\.me))[^\s"<>\p{Cf}]+', r"""|ogp\.me|youtube\.com|youtu\.be|tiktok\.com|amazon\.|amzn\.|linktr\.ee|beacons\.ai|stan\.store|pinterest\.|pin\.it|threads\.net|spotify\.|apple\.com|paypal\.|shopltk\.|ltk\.app))[^\s"<>\p{Cf}]*[^\s"<>\p{Cf}.,;:!?)\]}'“”…]""")
s = next(n for n in range(i, len(A)) if P(n).get("WFVariableName") == "BlogLink")
muster = next(copy.deepcopy(a) for a in A if a["WFWorkflowActionIdentifier"].endswith("text.replace")); setzen = copy.deepcopy(A[s]); u = str(uuid.uuid5(uuid.NAMESPACE_URL, "kombuese-www")).upper()
muster["WFWorkflowActionParameters"].update(UUID=u, WFInput={"Value": {"attachmentsByRange": {"{0, 1}": {"Type": "Variable", "VariableName": "BlogLink"}}, "string": "\ufffc"}, "WFSerializationType": "WFTextTokenString"}, WFReplaceTextFind=r"^www\.", WFReplaceTextReplace="https://www.")
setzen["WFWorkflowActionParameters"]["WFInput"] = {"Value": {"Type": "ActionOutput", "OutputUUID": u, "OutputName": "Updated Text"}, "WFSerializationType": "WFTextTokenAttachment"}
if "UUID" in setzen["WFWorkflowActionParameters"]: setzen["WFWorkflowActionParameters"]["UUID"] = str(uuid.uuid5(uuid.NAMESPACE_URL, "kombuese-www-setzen")).upper()
A[s + 1:s + 1] = [muster, setzen]
ziel = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, "In-die-Kombuese-naechste-unsigniert.shortcut")
plistlib.dump(d, open(ziel, "wb"), fmt=plistlib.FMT_BINARY); print(ziel, len(A), "Aktionen")
