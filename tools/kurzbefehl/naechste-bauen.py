#!/usr/bin/env python3
"""Nächste Fassung des Kurzbefehls „In die Kombüse“ (26.12.2026), gebaut aus der ausgelieferten Fassung.
  1  Blog-Link ohne Satzzeichen am Ende: „https://blog.de/rezept.“ und „(https://blog.de/rezept/)“ luden bisher eine falsche Adresse.
  2  „www.blog.de/rezept“ und „blog.de/rezept“ bekommen https:// davor, sonst wurde der Blog nicht geladen.
  3  Shop-, Video- und Sammel-Links (Amazon, YouTube, TikTok, Linktree …) zählen nicht als Blog; der nächste Link kommt dran.
  4  Videos in Fotos bleiben unberührt, wenn Zutaten und Schritte schon im Beitrag oder als Rezeptblock im Blog stehen
     (Aufnahme von Jakob, 26.12.2026: sonst nahm der Kurzbefehl irgendein Video der letzten 10 Minuten und löschte es).
  5  Gelöscht wird nur nach der Frage „Behalten / Löschen“, ganz am Schluss, wenn das Rezept schon kopiert ist.
  6  Mitteilung 2/3 sagt, was zu tun ist, wenn kein „fertig“ kommt (Video ohne Sprache beendet den Kurzbefehl).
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
# 7  „blog.de/rezept“ ganz ohne https:// und www. ist auch ein Blog-Link (nur mit etwas hinter dem Schrägstrich; E-Mail-Adressen nicht)
start = r"(https?://|www\.)"; assert P(i)["WFMatchTextPattern"].startswith(start)
P(i)["WFMatchTextPattern"] = r"(https?://|www\.|(?<![\p{L}\p{N}@./_-])(?=[a-z0-9][a-z0-9-]{1,60}(?:\.[a-z0-9-]{2,60}){0,2}\.(?:com|de|net|org|blog|at|ch|co\.uk|io|eu|info|me|app|nl|fr|es|it)/[^\s/]))" + P(i)["WFMatchTextPattern"][len(start):]
s = next(n for n in range(i, len(A)) if P(n).get("WFVariableName") == "BlogLink")
muster = next(copy.deepcopy(a) for a in A if a["WFWorkflowActionIdentifier"].endswith("text.replace")); setzen = copy.deepcopy(A[s]); u = str(uuid.uuid5(uuid.NAMESPACE_URL, "kombuese-www")).upper()
muster["WFWorkflowActionParameters"].update(UUID=u, WFInput={"Value": {"attachmentsByRange": {"{0, 1}": {"Type": "Variable", "VariableName": "BlogLink"}}, "string": "\ufffc"}, "WFSerializationType": "WFTextTokenString"}, WFReplaceTextFind=r"^(?!https?://)", WFReplaceTextReplace="https://")
setzen["WFWorkflowActionParameters"]["WFInput"] = {"Value": {"Type": "ActionOutput", "OutputUUID": u, "OutputName": "Updated Text"}, "WFSerializationType": "WFTextTokenAttachment"}
if "UUID" in setzen["WFWorkflowActionParameters"]: setzen["WFWorkflowActionParameters"]["UUID"] = str(uuid.uuid5(uuid.NAMESPACE_URL, "kombuese-www-setzen")).upper()
A[s + 1:s + 1] = [muster, setzen]
# --- 4 bis 6
uid = lambda x: str(uuid.uuid5(uuid.NAMESPACE_URL, "kombuese-" + x)).upper()
akt = lambda k, **p: {"WFWorkflowActionIdentifier": "is.workflow.actions." + k, "WFWorkflowActionParameters": p}
tok = lambda text, **v: {"Value": {"attachmentsByRange": {"{%d, 1}" % n: {"Type": "Variable", "VariableName": v[k]} for n, k in _stellen(text)}, "string": "".join("\ufffc" if c in "①②③" else c for c in text)}, "WFSerializationType": "WFTextTokenString"}
def _stellen(text): return [(n, {"①": "a", "②": "b", "③": "c"}[c]) for n, c in enumerate(text) if c in "①②③"]
aus = lambda u, name: {"Value": {"Type": "ActionOutput", "OutputUUID": u, "OutputName": name}, "WFSerializationType": "WFTextTokenAttachment"}
def merke(name, wert): u = uid("text-" + name + wert); return [akt("gettext", UUID=u, WFTextActionText=wert), akt("setvariable", UUID=uid("setze-" + name + wert), WFInput=aus(u, "Text"), WFVariableName=name)]
def wenn(name, u): return akt("conditional", GroupingIdentifier=uid("gruppe-" + name), UUID=uid("wenn-" + name), WFCondition=100, WFControlFlowMode=0, WFInput={"Type": "Variable", "Variable": aus(u, "Matches")})
def zweig(name, m): return akt("conditional", GroupingIdentifier=uid("gruppe-" + name), UUID=uid("zweig%d-" % m + name), WFControlFlowMode=m)
def passt(name, muster, text): return akt("text.match", UUID=uid("passt-" + name), WFMatchTextCaseSensitive=False, WFMatchTextPattern=muster, text=text)
ZUTAT = r"\n[^\p{L}\p{N}\n]{0,8}(?:\d+(?:[.,/–-]\d+)*(?![\d.):])|[½¼¾⅓⅔])\s*(?:x\s)?\p{L}"
NUMMER = r"\n[^\p{L}\p{N}\n]{0,4}\d{1,2}(?:[.):]|\ufe0f?\u20e3)\s*\p{L}[^\n]{14,}"
SATZ = r"\n+(?![^\n]*(?:video|reel|folg|follow|speicher|save|link|kommentar|comment|[#@]))[^\n]{20,}"
KOPF = r"\n[^\p{L}\p{N}\n]{0,8}(?:zubereitung|anleitung|so geht|schritte|method|instructions|directions|steps|bereiding|préparation|preparación|preparazione)[^\n]{0,25}(?:" + SATZ + "){2}"
VOLL = r"^\s*Rezeptblock|\x22recipeIngredient\x22|^(?=(?:[\s\S]*?" + ZUTAT + r"){4})(?=(?:[\s\S]*?" + NUMMER + r"){3}|[\s\S]*?" + KOPF + ")"
wo = lambda k, ab=0: next(n for n in range(ab, len(A)) if A[n]["WFWorkflowActionIdentifier"].endswith("." + k))
v = wo("getlastvideo"); ende = max(n for n in range(len(A)) if A[n]["WFWorkflowActionIdentifier"].endswith("deletephotos")) + 2  # Video-Block mit beiden Enden
assert P(ende)["WFControlFlowMode"] == 2 and P(ende)["GroupingIdentifier"] == P(v + 1)["GroupingIdentifier"]
block = A[v:ende + 1]; weg = next(n for n, a in enumerate(block) if a["WFWorkflowActionIdentifier"].endswith("deletephotos")); loeschen = block[weg]
block[weg:weg + 1] = merke("Loeschen", "ja") + merke("TonArt", "übernommen")
A[v:ende + 1] = [passt("voll", VOLL, tok("①\n②", a="BlogArt", b="Inhalt")), wenn("voll", uid("passt-voll"))] + merke("TonArt", "nicht nötig, das Rezept steht schon da") + [zweig("voll", 1)] + block + [zweig("voll", 2)]
for a in A:
    q = a["WFWorkflowActionParameters"]; t = str(q.get("WFNotificationActionTitle", ""))
    if "2/3" in t: q["WFNotificationActionBody"] = tok("①②\nKommt gleich kein „fertig“? Dann öffne trotzdem die Kombüse.", a="BlogArt", b="BioArt")
    if "3/3" in t: q["WFNotificationActionBody"] = tok("Rezept kopiert – jetzt Kombüse öffnen.\nTon: ①\nBlog: ②", a="TonArt", b="BlogLink")
g = uid("gruppe-menue"); menue = lambda m, **p: akt("choosefrommenu", GroupingIdentifier=g, UUID=uid("menue%d" % m + p.get("WFMenuItemTitle", "")), WFControlFlowMode=m, **p)
A += [passt("loeschen", "^ja$", tok("①", a="Loeschen")), wenn("loeschen", uid("passt-loeschen")),
      menue(0, WFMenuPrompt="Für den Ton wurde das neueste Video aus deinen Fotos benutzt. War es das Reel? Dann kannst du es jetzt löschen.", WFMenuItems=["Behalten", "Löschen"]),
      menue(1, WFMenuItemTitle="Behalten"), menue(1, WFMenuItemTitle="Löschen"), loeschen, menue(2), zweig("loeschen", 2)]
e = next(n for n in range(len(A)) if P(n).get("WFVariableName") == "Link"); A[e + 1:e + 1] = merke("BlogArt", "kein Blog") + merke("TonArt", "keiner") + merke("Loeschen", "nein")
ziel = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, "In-die-Kombuese-naechste-unsigniert.shortcut")
plistlib.dump(d, open(ziel, "wb"), fmt=plistlib.FMT_BINARY); print(ziel, len(A), "Aktionen")
