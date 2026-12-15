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
           melden("Kombüse 2/3 – Blog", "Blog-Link: ", var("BlogLink"), "\nGefunden: ", var("BlogArt"), var("BioArt"), "\n(leer = kein Blog gefunden)")
# nach dem Laden der Beschreibung (Index 18): sofort sichern und melden
A[19:19] = kopieren("REZEPTBUCH\n", var("Link"), "\n###TEXT###\n", var("Inhalt")) + \
           melden("Kombüse 1/3 – Beschreibung", "Beschreibung ist kopiert. Jetzt folgen Blog und Ton.")

# 4  Ob Ton nötig ist, entscheidet Kombüse selbst mit den Regeln des Kerns (App 0.20.32), nicht der Kurzbefehl.


# 5  Blogweg (Jakob, 14.12.2026, Nora Cooks und Dr. Vegan):
#    a) Statt der ganzen Seite nur den Rezeptblock des Blogs (schema.org/Recipe) weitergeben – aber nur, wenn darin
#       Zutaten UND Schritte stehen. Sonst wie bisher der Seitentext (Kombüse nimmt daraus nur die Rezeptkarte).
#       Den Quelltext liefert „Inhalte von URL“ erst, wenn die Datei als .txt benannt ist (sonst nur sichtbarer Text).
#    b) Kein Link in der Beschreibung, aber eine Adresse („Drveganblog dot com“, „zuckerjagdwurst.com“): Blog in den
#       Rezepttiteln nach der ersten Zeile der Beschreibung durchsuchen (WordPress-Suche), sonst normale Suche.
#       Den Bio-Link selbst gibt Instagram ohne Anmeldung nicht heraus (geprüft am 14.12.) – daher kein Zugriff darauf.
def neu_uuid(): return str(uuid.uuid4()).upper()
def aus(u, name): return {"Type": "ActionOutput", "OutputUUID": u, "OutputName": name}
def anh(x): return {"Value": x, "WFSerializationType": "WFTextTokenAttachment"}
def aktion(ident, **par):
    u = neu_uuid(); par["UUID"] = u
    return u, {"WFWorkflowActionIdentifier": "is.workflow.actions." + ident, "WFWorkflowActionParameters": par}
def wenn_wert(x):
    g = neu_uuid()
    return ({"WFWorkflowActionIdentifier": "is.workflow.actions.conditional", "WFWorkflowActionParameters": {"GroupingIdentifier": g, "UUID": neu_uuid(), "WFCondition": 100, "WFControlFlowMode": 0, "WFInput": {"Type": "Variable", "Variable": anh(x)}}},
            {"WFWorkflowActionIdentifier": "is.workflow.actions.conditional", "WFWorkflowActionParameters": {"GroupingIdentifier": g, "UUID": neu_uuid(), "WFControlFlowMode": 1}},
            {"WFWorkflowActionIdentifier": "is.workflow.actions.conditional", "WFWorkflowActionParameters": {"GroupingIdentifier": g, "UUID": neu_uuid(), "WFControlFlowMode": 2}})
def setzen(name, x): return {"WFWorkflowActionIdentifier": "is.workflow.actions.setvariable", "WFWorkflowActionParameters": {"WFInput": anh(x), "WFVariableName": name}}
def finden(muster, *quelle):
    return aktion("text.match", WFMatchTextPattern=muster, WFMatchTextCaseSensitive=False, text=text(*quelle))
def erstes(u, welches="First Item"): return aktion("getitemfromlist", WFInput=anh(aus(u, "Matches")), WFItemSpecifier=welches)
def ersetzen(quelle, suche, durch):
    return aktion("text.replace", WFInput=text(quelle), WFReplaceTextFind=suche, WFReplaceTextReplace=durch, WFReplaceTextRegularExpression=True, WFReplaceTextCaseSensitive=False)
def wort(name, w):
    u, a = aktion("gettext", WFTextActionText=w)
    return [a, setzen(name, aus(u, "Text"))]

BLOCK = r'<script[^>]*application/ld\+json[^>]*>(?=(?:(?!</script>)[\s\S])*?recipeIngredient)(?=(?:(?!</script>)[\s\S])*?recipeInstructions)(?:(?!</script>)[\s\S])*?</script>'
DOMAIN = r'\b(?!(?:instagram|facebook|tiktok|youtube|youtu|gmail|amazon|linktr|stan|beacons|threads|twitter|pinterest)\b)[a-z0-9][a-z0-9-]{2,}(?:\s*\.\s*|\s+dot\s+|\s*[(\[]dot[)\]]\s*)(?:com|de|net|org|blog|at|ch|co\.uk|io|eu)\b'
BIO = r'^\s*https?://(?!(?:[a-z0-9-]+\.)*(?:instagram\.com|instagr\.am|facebook\.com|fb\.me|tiktok\.com|youtube\.com|youtu\.be|threads\.net|amazon\.[a-z.]+|amzn\.to|linktr\.ee|beacons\.ai|stan\.store|apple\.com|google\.[a-z.]+)\b)[a-z0-9.-]+\.[a-z]{2,}(?:[/?#]\S*)?\s*$'
ERSTE_ZEILE = r'(?m)^[ \t]*(?:Speichern|Save|Sichern)[ \t]*\n(?:[ \t]*(?:Gefällt|Liked by|[\d.,]+\s*(?:k|Tsd\.?|Mio\.?)?\s*(?:likes?|Mal)).*\n)?[ \t]*[A-Za-z0-9._]{2,30}[ \t]*\n(?:[ \t]*\n)*[ \t]*\S.*'

def seite_laden(adresse_var, ziel_var, art_var):
    """Seite laden; Rezeptblock (mit Zutaten und Schritten) bevorzugt, sonst die Seite wie bisher."""
    out = []
    ul, laden = aktion("downloadurl", WFURL=text(var(adresse_var))); out.append(laden)
    ur, umbenennen = aktion("setitemname", WFInput=anh(aus(ul, "Contents of URL")), WFName="seite.txt", WFDontIncludeFileExtension=False); out.append(umbenennen)
    um, block = finden(BLOCK, aus(ur, "Renamed Item")); out.append(block)
    w, o, e = wenn_wert(aus(um, "Matches"))
    ue, erst = erstes(um)
    out += [w, erst, setzen(ziel_var, aus(ue, "Item from List"))] + (wort(art_var, "Rezeptblock") if art_var else []) + \
           [o, setzen(ziel_var, aus(ul, "Contents of URL"))] + (wort(art_var, "nur Seitentext") if art_var else []) + [e]
    return out

def such_link(adresse_teile, ziel_var):
    # WordPress-Suche: erster Treffer → Link (im JSON stehen die Schrägstriche als „\/“, sie werden zurückgesetzt)
    out = []
    ud, laden = aktion("downloadurl", WFURL=text(*adresse_teile)); out.append(laden)
    um, f = finden(r'https?:\\?/\\?/[^"]+', aus(ud, "Contents of URL")); out.append(f)
    w, o, e = wenn_wert(aus(um, "Matches"))
    ue, erst = erstes(um)
    ur, sauber = ersetzen(aus(ue, "Item from List"), r'\\/', "/")
    return out, (w, [erst, sauber, setzen(ziel_var, aus(ur, "Updated Text"))], o, e)

# a+b im Instagram-Weg: Block „Blog-Link aus der Beschreibung“ (Suche … Ende) ersetzen
ids = [x["WFWorkflowActionParameters"].get("UUID") for x in A]
i0 = ids.index("68595A51-88F0-4296-A7EC-8CB0C374BED3")            # Text abgleichen: Link in „Inhalt“
i1 = ids.index("9CDB93D0-1F64-417B-BE62-121E77B8E03F")            # Ende Wenn
assert A[i0]["WFWorkflowActionIdentifier"].endswith("text.match") and i1 - i0 == 6
alt_match = A[i0]
# Unsichtbare Zeichen (z. B. U+2060 hinter Noras Link, 14.12.2026) gehören nie zur Adresse
alt_match["WFWorkflowActionParameters"]["WFMatchTextPattern"] = alt_match["WFWorkflowActionParameters"]["WFMatchTextPattern"].replace('[^\\s"<>]+', '[^\\s"<>\\p{Cf}]+')
assert "\\p{Cf}" in alt_match["WFWorkflowActionParameters"]["WFMatchTextPattern"]
neu = wort("BlogArt", "kein Blog") + [alt_match]
w1, o1, e1 = wenn_wert(aus(alt_match["WFWorkflowActionParameters"]["UUID"], "Matches"))
u1, erst1 = erstes(alt_match["WFWorkflowActionParameters"]["UUID"])
neu += [w1, erst1, setzen("BlogLink", aus(u1, "Item from List")), o1]
#   kein Link: Adresse ohne https in der Beschreibung?
neu += wort("Domain", " ")
ud, dom = finden(DOMAIN, var("Inhalt")); neu.append(dom)
w2, o2, e2 = wenn_wert(aus(ud, "Matches"))
ud1, dom1 = erstes(ud)
ud2, dom2 = ersetzen(aus(ud1, "Item from List"), r'\s*(?:\.|\bdot\b|[(\[]dot[)\]])\s*', ".")
neu += [w2, dom1, dom2, setzen("Domain", aus(ud2, "Updated Text")), o2]
#   auch keine Adresse: Bio-Link aus der Zwischenablage (Jakob, 14.12.2026). Nutzerin kopiert vorher in Instagram den
#   Link aus der Bio; der Kurzbefehl liest die Zwischenablage ganz am Anfang (danach überschreibt er sie selbst).
#   Genommen wird nur die Adresse der Website; gesucht wird wie oben nach der ersten Zeile. Ob das gefundene Rezept
#   zum Beitrag passt, prüft Kombüse (Ampel „blog-passt-nicht“).
ub, bio = finden(BIO, var("Ablage")); neu.append(bio)
w5, o5, e5 = wenn_wert(aus(ub, "Matches"))
ub1, bio1 = erstes(ub)
ub2, bio2 = ersetzen(aus(ub1, "Item from List"), r'^\s*https?://(?:www\.)?([^/\s?#]+).*$', "$1")
neu += [w5, bio1, bio2, setzen("Domain", aus(ub2, "Updated Text"))] + wort("BioArt", " (aus Bio-Link)") + [o5, e5, e2]
#   Adresse bekannt → Suchwort = erste Zeile der Beschreibung (ohne Emojis, höchstens 5 Wörter)
uq, ist = finden(r'^[a-z0-9.-]+\.[a-z]{2,}$', var("Domain")); neu.append(ist)
w6, o6, e6 = wenn_wert(aus(uq, "Matches"))
neu.append(w6)
uz, zeile = finden(ERSTE_ZEILE, var("Inhalt")); neu.append(zeile)
w3, o3, e3 = wenn_wert(aus(uz, "Matches"))
uz1, z1 = erstes(uz)
us, teilen = aktion("text.split", text=text(aus(uz1, "Item from List")), WFTextSeparator="New Lines")
ul, letzte = aktion("getitemfromlist", WFInput=anh(aus(us, "Split Text")), WFItemSpecifier="Last Item")
uk, k1 = ersetzen(aus(ul, "Item from List"), r"[^\p{L}\p{N} '’&-]+", " ")
uk2, k2 = ersetzen(aus(uk, "Updated Text"), r'^\s*((?:\S+\s+){0,4}\S+).*$', "$1")
uenc, enc = aktion("urlencode", WFInput=text(aus(uk2, "Updated Text")), WFEncodeMode="Encode")
neu += [w3, z1, teilen, letzte, k1, k2, enc]
#       zuerst nur in Titeln suchen (trifft genau), sonst normale Suche – beide nach Relevanz, sonst gewinnt das neueste
#       Rezept („Vegan Waffles“ → „Vegan Pumpkin Waffles“, Loving It Vegan, 14.12.2026)
t_laden, (tw, t_dann, to, te) = such_link(["https://", var("Domain"), "/wp-json/wp/v2/posts?search=", aus(uenc, "URL Encoded Text"), "&search_columns=post_title&orderby=relevance&per_page=1&_fields=link"], "BlogLink")
n_laden, (nw, n_dann, no, ne) = such_link(["https://", var("Domain"), "/wp-json/wp/v2/posts?search=", aus(uenc, "URL Encoded Text"), "&orderby=relevance&per_page=1&_fields=link"], "BlogLink")
neu += t_laden + [tw] + t_dann + [to] + n_laden + [nw] + n_dann + [no, ne] + [te]
neu += [o3, e3, o6, e6, e1]
#   gefundenen Link laden (nur echte Adressen; BlogLink ist anfangs ein Leerzeichen)
uh, hat = finden(r'^https?://\S+$', var("BlogLink")); neu.append(hat)
w4, o4, e4 = wenn_wert(aus(uh, "Matches"))
neu += [w4] + seite_laden("BlogLink", "Blog", "BlogArt") + [o4, e4]
A[i0:i1 + 1] = neu

# a im Safari-Weg (Blog direkt geteilt): Seite → Rezeptblock, sonst wie bisher
ids = [x["WFWorkflowActionParameters"].get("UUID") for x in A]
j0 = ids.index("C5306547-222F-4056-8BAB-B1624E76A9DD"); j1 = ids.index("1C98619C-90A0-4269-B7D5-9E7827ECCC90")
assert j1 == j0 + 1
A[j0:j1 + 1] = seite_laden("Link", "Inhalt", None)


# Bio-Link: Zwischenablage ganz am Anfang lesen (Indexe oben sind ab hier egal)
ug, ablage = aktion("getclipboard")
A[0:0] = [ablage, setzen("Ablage", aus(ug, "Clipboard"))] + wort("BioArt", "")

ziel = sys.argv[1] if len(sys.argv) > 1 else "In-die-Kombuese-unsigniert.shortcut"
plistlib.dump(d, open(ziel, "wb"), fmt=plistlib.FMT_BINARY)
print(ziel, len(A), "Aktionen")
