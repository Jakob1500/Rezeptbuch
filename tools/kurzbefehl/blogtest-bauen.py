#!/usr/bin/env python3
"""Diagnose „Kombuese Blogtest“ (14.12.2026): prüft am Mac, was Kurzbefehle beim Blogweg wirklich liefert.
Ergebnis landet in der Zwischenablage. Aufruf am Mac: shortcuts run "Kombuese Blogtest"; pbpaste > ergebnis.txt"""
import plistlib, uuid, sys, os, copy
HIER = os.path.dirname(os.path.abspath(__file__))
basis = plistlib.load(open(os.path.join(HIER, "basis-test3.shortcut"), "rb"))
OBJ = "￼"
A = []
def nu(): return str(uuid.uuid4()).upper()
def aus(u, n): return {"Type": "ActionOutput", "OutputUUID": u, "OutputName": n}
def anh(x): return {"Value": x, "WFSerializationType": "WFTextTokenAttachment"}
def text(*teile):
    s, an = "", {}
    for t in teile:
        if isinstance(t, str): s += t
        else: an["{%d, 1}" % len(s)] = t; s += OBJ
    return {"Value": {"string": s, "attachmentsByRange": an}, "WFSerializationType": "WFTextTokenString"}
def akt(ident, **p):
    u = nu(); p["UUID"] = u; A.append({"WFWorkflowActionIdentifier": "is.workflow.actions." + ident, "WFWorkflowActionParameters": p}); return u
def laden(url): return akt("downloadurl", WFURL=text(url))
def zaehl(x): return akt("count", Input=anh(x), WFCountType="Characters")
def finde(muster, x): return akt("text.match", WFMatchTextPattern=muster, WFMatchTextCaseSensitive=False, text=text(x))
def erstes(u): return akt("getitemfromlist", WFInput=anh(aus(u, "Matches")), WFItemSpecifier="First Item")
def txt(x): return akt("gettext", WFTextActionText=text(x))

BLOCK = r'<script[^>]*application/ld\+json[^>]*>(?=(?:(?!</script>)[\s\S])*?recipeIngredient)(?=(?:(?!</script>)[\s\S])*?recipeInstructions)(?:(?!</script>)[\s\S])*?</script>'
zeilen = []
SEITE = "https://drveganblog.com/crispy-potato-stacks/"
# A: Seite so wie bisher (Inhalt als Text)
d = laden(SEITE)
tA = txt(aus(d, "Contents of URL")); cA = zaehl(aus(tA, "Text")); mA = finde(r"ld\+json", aus(tA, "Text")); fA = erstes(mA)
zeilen += ["A Seite als Text: ", aus(cA, "Count"), " Zeichen, ld+json: ", aus(fA, "Item from List"), "\n"]
# B: umbenannt in .txt
r = akt("setitemname", WFInput=anh(aus(d, "Contents of URL")), WFName="seite.txt", WFDontIncludeFileExtension=False)
tB = txt(aus(r, "Renamed Item")); cB = zaehl(aus(tB, "Text")); mB = finde(r"ld\+json", aus(tB, "Text")); fB = erstes(mB)
bB = finde(BLOCK, aus(tB, "Text")); bB1 = erstes(bB); cBB = zaehl(aus(bB1, "Item from List"))
zeilen += ["B als seite.txt: ", aus(cB, "Count"), " Zeichen, ld+json: ", aus(fB, "Item from List"), ", Rezeptblock: ", aus(cBB, "Count"), " Zeichen\n"]
# C: „Text aus Eingabe“
c = akt("detect.text", WFInput=anh(aus(d, "Contents of URL"))); cC = zaehl(aus(c, "Text")); mC = finde(r"ld\+json", aus(c, "Text")); fC = erstes(mC)
zeilen += ["C Text aus Eingabe: ", aus(cC, "Count"), " Zeichen, ld+json: ", aus(fC, "Item from List"), "\n"]
# D: „HTML aus formatiertem Text“
h = akt("gethtmlfromrichtext", WFInput=anh(aus(d, "Contents of URL"))); cD = zaehl(aus(h, "HTML")); mD = finde(r"ld\+json", aus(h, "HTML")); fD = erstes(mD)
zeilen += ["D HTML aus formatiertem Text: ", aus(cD, "Count"), " Zeichen, ld+json: ", aus(fD, "Item from List"), "\n"]
# E: WordPress-Schnittstelle (Yoast-Daten) statt Seite
e = laden("https://drveganblog.com/wp-json/wp/v2/posts?slug=crispy-potato-stacks&_fields=yoast_head_json.schema")
tE = txt(aus(e, "Contents of URL")); cE = zaehl(aus(tE, "Text")); mE = finde(r"recipeIngredient", aus(tE, "Text")); fE = erstes(mE)
zeilen += ["E WP-Schnittstelle: ", aus(cE, "Count"), " Zeichen, recipeIngredient: ", aus(fE, "Item from List"), "\n"]
# F: Suche (JSON) wie im Kurzbefehl
s = laden("https://drveganblog.com/wp-json/wp/v2/posts?search=Garlic%20Mayo&search_columns=post_title&orderby=relevance&per_page=1&_fields=link")
tF = txt(aus(s, "Contents of URL")); mF = finde(r'https?:\\?/\\?/[^"]+', aus(tF, "Text")); fF = erstes(mF)
zeilen += ["F Suche Text: ", aus(tF, "Text"), "\n  Link gefunden: ", aus(fF, "Item from List"), "\n"]
# H: WordPress-Schnittstelle mit Beitragsinhalt (Rezeptkarte von WP Recipe Maker steckt darin)
hh = laden("https://drveganblog.com/wp-json/wp/v2/posts?search=Crispy%20Potato%20Stacks&search_columns=post_title&orderby=relevance&per_page=1&_fields=link,content")
tH = txt(aus(hh, "Contents of URL")); cH = zaehl(aus(tH, "Text")); mH = finde(r"wprm-recipe-ingredient-name", aus(tH, "Text")); nH = akt("count", Input=anh(aus(mH, "Matches")), WFCountType="Items")
zeilen += ["H WP-Inhalt per Suche: ", aus(cH, "Count"), " Zeichen, Zutaten-Felder: ", aus(nH, "Count"), "\n"]
# G: Adresse und Suchwort aus einer Beispiel-Vorschau, genau mit den Mustern des Kurzbefehls
probe = "Gefällt mir\nKommentieren\nTeilen\nSpeichern\nGefällt 32.412 Mal\ndr.vegan\n\nGarlic Mayo 🧄\n\nFULL RECIPE ON MY BLOG\nDrveganblog dot com (LINK IN MY BIO)\nInstagram"
tG = akt("gettext", WFTextActionText=probe)
DOMAIN = r'\b(?!(?:instagram|facebook|tiktok|youtube|youtu|gmail|amazon|linktr|stan|beacons|threads|twitter|pinterest)\b)[a-z0-9][a-z0-9-]{2,}(?:\s*\.\s*|\s+dot\s+|\s*[(\[]dot[)\]]\s*)(?:com|de|net|org|blog|at|ch|co\.uk|io|eu)\b'
ERSTE = r'(?m)^[ \t]*(?:Speichern|Save|Sichern)[ \t]*\n(?:[ \t]*(?:Gefällt|Liked by|[\d.,]+\s*(?:k|Tsd\.?|Mio\.?)?\s*(?:likes?|Mal)).*\n)?[ \t]*[A-Za-z0-9._]{2,30}[ \t]*\n(?:[ \t]*\n)*[ \t]*\S.*'
mG = finde(DOMAIN, aus(tG, "Text")); fG = erstes(mG)
rG = akt("text.replace", WFInput=text(aus(fG, "Item from List")), WFReplaceTextFind=r'\s*(?:\.|\bdot\b|[(\[]dot[)\]])\s*', WFReplaceTextReplace=".", WFReplaceTextRegularExpression=True, WFReplaceTextCaseSensitive=False)
mZ = finde(ERSTE, aus(tG, "Text")); fZ = erstes(mZ)
sp = akt("text.split", text=text(aus(fZ, "Item from List")), WFTextSeparator="New Lines")
la = akt("getitemfromlist", WFInput=anh(aus(sp, "Split Text")), WFItemSpecifier="Last Item")
k1 = akt("text.replace", WFInput=text(aus(la, "Item from List")), WFReplaceTextFind=r"[^\p{L}\p{N} '’&-]+", WFReplaceTextReplace=" ", WFReplaceTextRegularExpression=True, WFReplaceTextCaseSensitive=False)
k2 = akt("text.replace", WFInput=text(aus(k1, "Updated Text")), WFReplaceTextFind=r'^\s*((?:\S+\s+){0,4}\S+).*$', WFReplaceTextReplace="$1", WFReplaceTextRegularExpression=True, WFReplaceTextCaseSensitive=False)
en = akt("urlencode", WFInput=text(aus(k2, "Updated Text")), WFEncodeMode="Encode")
zeilen += ["G Adresse: [", aus(fG, "Item from List"), "] → [", aus(rG, "Updated Text"), "]\n  erste Zeilen: [", aus(fZ, "Item from List"), "]\n  Suchwort: [", aus(k2, "Updated Text"), "] kodiert: [", aus(en, "URL Encoded Text"), "]\n"]
ende = akt("gettext", WFTextActionText=text("KOMBUESE BLOGTEST\n", *zeilen))
akt("setclipboard", WFInput=anh(aus(ende, "Text")))
d2 = copy.deepcopy(basis); d2["WFWorkflowActions"] = A
ziel = sys.argv[1] if len(sys.argv) > 1 else "Blogtest-unsigniert.shortcut"
plistlib.dump(d2, open(ziel, "wb"), fmt=plistlib.FMT_BINARY); print(ziel, len(A), "Aktionen")
