#!/usr/bin/env python3
"""Nächste Fassung des Kurzbefehls „In die Kombüse“ (26.12.2026), gebaut aus der ausgelieferten Fassung.
  1  Blog-Link ohne Satzzeichen am Ende: „https://blog.de/rezept.“ und „(https://blog.de/rezept/)“ luden bisher eine falsche Adresse.
  2  „www.blog.de/rezept“ und „blog.de/rezept“ bekommen https:// davor, sonst wurde der Blog nicht geladen.
  3  Shop-, Video- und Sammel-Links (Amazon, YouTube, TikTok, Linktree …) zählen nicht als Blog; der nächste Link kommt dran.
  4  Videos in Fotos bleiben unberührt, wenn Zutaten und Schritte schon im Beitrag oder als Rezeptblock im Blog stehen
     (Aufnahme von Jakob, 26.12.2026: sonst nahm der Kurzbefehl irgendein Video der letzten 10 Minuten und löschte es).
  5  Gelöscht wird nur nach der Frage „Behalten / Löschen“, ganz am Schluss, wenn das Rezept schon kopiert ist.
  6  Mitteilung 2/3 sagt, was zu tun ist, wenn kein „fertig“ kommt (Video ohne Sprache beendet den Kurzbefehl).
  8  Nachrichten (28.12.2026, ganz unten): Der Link wird aus dem Text herausgezogen, egal was drumherum steht. Reihenfolge:
     schon Fertiges (REZEPTBUCH, Kombüse-Link) → Instagram-Beitrag → anderer Link → Rezepttext ohne Link → Profil → klare Mitteilung.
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
SCHEMA = r"^(?:https://)?(?!http://)"  # ohne Anfang oder „HTTPS://“ → https://, http:// bleibt
muster = next(copy.deepcopy(a) for a in A if a["WFWorkflowActionIdentifier"].endswith("text.replace")); setzen = copy.deepcopy(A[s]); u = str(uuid.uuid5(uuid.NAMESPACE_URL, "kombuese-www")).upper()
muster["WFWorkflowActionParameters"].update(UUID=u, WFInput={"Value": {"attachmentsByRange": {"{0, 1}": {"Type": "Variable", "VariableName": "BlogLink"}}, "string": "\ufffc"}, "WFSerializationType": "WFTextTokenString"}, WFReplaceTextFind=SCHEMA, WFReplaceTextReplace="https://")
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
VOLL = r"^\s*Rezeptblock|\x22recipeIngredient\x22|^(?=(?:[\s\S]*?" + ZUTAT + r"){4})(?=(?:[\s\S]*?" + NUMMER + r"){3}|[\s\S]*?" + KOPF + r")\s*\S"  # das Zeichen am Ende zählt: ein leerer Treffer gilt auf dem iPhone womöglich nicht als „hat einen Wert“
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
# --- 8  Nachrichten verstehen. Alle Muster gelten in ICU (iPhone) und in JavaScript: eckige Klammern maskiert, Lookbehind mit fester Länge, kein \b und \w neben Umlauten.
nimm = lambda name, u, var: [akt("getitemfromlist", UUID=uid("erstes-" + name), WFInput=aus(u, "Matches"), WFItemSpecifier="First Item"), akt("setvariable", UUID=uid("nimm-" + name), WFInput=aus(uid("erstes-" + name), "Item from List"), WFVariableName=var)]
def ersetze(name, var, find, durch): u = uid("ersetze-" + name); return [akt("text.replace", UUID=u, WFInput=tok("①", a=var), WFReplaceTextCaseSensitive=False, WFReplaceTextFind=find, WFReplaceTextRegularExpression=True, WFReplaceTextReplace=durch), akt("setvariable", UUID=uid("setze-" + name), WFInput=aus(u, "Updated Text"), WFVariableName=var)]
def falls(name, muster, text, ja, nein=None, bed=100):  # Prüfen, Wenn, Sonst, Ende
    w = wenn(name, uid("passt-" + name)); w["WFWorkflowActionParameters"]["WFCondition"] = bed
    return [passt(name, muster, text), w] + ja + ([zweig(name, 1)] + nein if nein else []) + [zweig(name, 2)]
def melde(titel, text): return akt("notification", WFNotificationActionBody=text, WFNotificationActionSound=False, WFNotificationActionTitle=titel)
def kopiere(name, text): u = uid("kopie-" + name); return [akt("gettext", UUID=u, WFTextActionText=text), akt("setclipboard", WFInput=aus(u, "Text"))]
davor = r"(?<![\p{L}\p{N}@._-])"; IG = davor + r"(?:https?://)?(?:(?:www|m)\.)?(?:instagram\.com|instagr\.am)/"
BEITRAG = IG + r"(?!(?:share|stories|explore|accounts)/)(?:[A-Za-z0-9._]+/)?(?:p|reel|reels|tv)/(?!audio/)[A-Za-z0-9_-]+"
KURZ = IG + r"share/(?:(?:p|reel|reels|tv)/)?[A-Za-z0-9_-]+"
PROFIL = IG + r"(?!(?:share|explore|accounts)(?:/|$))[A-Za-z0-9._]+"
# Fertig ist nur, was die App wirklich liest: REZEPTBUCH mit Link oder Text, oder ein Kombüse-Link (geteiltVerarbeiten und payloadHash in app/js/30-teilen.js)
FERTIG = r"^\s*REZEPTBUCH[^\S\n]*\n(?=[\s\S]*?(?:https?://\S|###TEXT###\s*[^\s#]))|#z=[lwk]\.[A-Za-z0-9_-]|/t/(?:index\.html)?#[lwk]\.[A-Za-z0-9_-]|/Rezeptbuch/[^\s#]*(?:#|%23)(?:[lwk]=[A-Za-z0-9_-]|u(?:=|%3D)http)"
# Kein Rezept hinter: Netzwerke, Videos, Karten, Shops, Termine, Chats. Ganze Rechnernamen, damit „meinsport.me“ oder „pineapple.com“ nicht mitfallen.
KEINE = ("instagram.com instagr.am facebook.com fb.me fb.com fb.watch fbcdn.net fbsbx.com cdninstagram.com w3.org schema.org ogp.me youtube.com youtube-nocookie.com youtu.be tiktok.com vimeo.com twitch.tv threads.net threads.com "
         "twitter.com x.com t.co snapchat.com reddit.com pinterest.* pin.it whatsapp.com wa.me t.me telegram.me telegram.org discord.gg discord.com signal.org signal.group zoom.us doodle.com spotify.com spotify.link apple.com netflix.com "
         "google.* goo.gl g.co g.page openstreetmap.org waze.com what3words.com tripadvisor.* booking.com airbnb.* opentable.* amazon.* amzn.to amzn.eu a.co ebay.* ebay-kleinanzeigen.de kleinanzeigen.de etsy.com temu.com shein.com "
         "paypal.com paypal.me linktr.ee beacons.ai stan.store shopltk.com ltk.app github.io").split()
host = lambda h: h.replace(".", r"\.").replace("*", r"(?:[a-z]{2,3}\.)?[a-z]{2,3}")
i = next(n for n in range(len(A)) if "fbcdn" in str(P(n).get("WFMatchTextPattern", ""))); m = P(i)["WFMatchTextPattern"]; t = m.index(r'(?![^/\s"<>]*(instagram')
WEBLINK = m[:t] + r"(?!(?:[a-z0-9_-]+\.)*(?:" + "|".join(map(host, KEINE)) + r')(?![a-z0-9.-]))[^\s"<>\p{Cf}\p{So}\p{Sk}\ufe0f]*' + r"""[^\s"<>\p{Cf}\p{So}\p{Sk}\ufe0f.,;:!?)\]}'“”„‘’«»…*|]"""
P(i).update(WFMatchTextPattern=WEBLINK, text=tok("①\n②", a="Inhalt", b="Umfeld"))  # der Blog-Link steht manchmal nur in der Nachricht
# Rezepttext: „voll“ = Zutatenliste und Schritte, „rezept“ = mit Kürzerem als Mindestmaß. Einkaufsbitten („kauf bitte 500 g Mehl …“) zählen nicht.
MENGE = r"(?<![\p{L}\p{N}.,:])(?:\d+(?:[.,/]\d+)?|[½¼¾⅓⅔])\s*(?:g|kg|ml|cl|dl|l|liter|gramm|el|tl|esslöffel|teelöffel|prisen?|zehen?|dosen?|bund|becher|pck|päckchen|packung|tassen?|scheiben?|cups?|tbsp|tsp|oz|lbs?|cloves?)(?![\p{L}\p{N}])"
LISTE = r"(?=(?:[\s\S]*?" + ZUTAT + r"){4})(?=(?:[\s\S]*?" + NUMMER + r"){3}|[\s\S]*?" + KOPF + ")"; assert LISTE in VOLL
WORT = r"(?<!\p{L})(?:zutaten|ingredients|ingrédients|ingredientes|ingrediënten|ingredienti|zubereitung)(?!\p{L})"
TUN = r"(?<!\p{L})(?:an|auf|ver|unter|zer)?(?:koch|köchel|back|brat|rühr|misch|schneid|würfel|hack|knet|dünst|röst|raspel|pürier|bake|cook|fry|stir|mix|whisk|chop|simmer|boil)"
KAUF = r"(?<!\p{L})(?:(?:ein)?kauf(?:e|en|st)?(?!\p{L})|besorg|mitbring|bringst?\s+(?:bitte|mir|mal|noch))"
REZEPT = r"^(?:(?=[\s\S]*?" + WORT + r")(?=(?:[\s\S]*?(?:" + MENGE + "|" + ZUTAT + r")){2})|(?![\s\S]*?" + KAUF + r")(?=(?:[\s\S]*?" + MENGE + r"){3})(?=[\s\S]*?" + TUN + r"))\s*\S"
# Hat die geladene Seite weniger als die Nachricht (privates Konto, Bezahlseite, nur Startseite), gilt die Nachricht.
BESSER = r"^(?![\s\S]*?recipeIngredient)(?:voll(?!" + LISTE + r")|rezept(?![\s\S]*?" + MENGE + "))"
setze = lambda name, var, quelle: akt("setvariable", UUID=uid("setze-" + name), WFInput={"Value": {"Type": "Variable", "VariableName": quelle}, "WFSerializationType": "WFTextTokenAttachment"}, WFVariableName=var)
sicher = lambda name: falls("sicher-" + name, "^(?:voll|rezept)$", tok("①", a="Nachricht"), kopiere("sicher-" + name, tok("REZEPTBUCH\n①\n###TEXT###\n②", a="Link", b="Eingang")))  # reißt das Netz ab, ist der Text schon da
besser = lambda name: falls("besser-" + name, BESSER, tok("①\n②", a="Nachricht", b="Inhalt"), [setze("besser-" + name, "Inhalt", "Eingang")])
fertig = lambda name, titel, text: kopiere("fertig-" + name, tok("REZEPTBUCH\n①\n###TEXT###\n②", a="Link", b="Inhalt")) + [melde(titel, text)]
# Links aus der Nachricht (Umfeld) und Bio-Link aus der Zwischenablage nur, wenn der Beitrag nicht schon das ganze Rezept enthält
b = next(n for n in range(len(A)) if "beacons" in str(P(n).get("WFMatchTextPattern", "")) and "Ablage" in str(P(n).get("text", ""))); P(b)["text"] = tok("①", a="BioQuelle")
b = next(n for n in range(len(A)) if P(n).get("WFMatchTextPattern") == WEBLINK)
A[b:b] = [setze("bio", "BioQuelle", "Ablage"), setze("umfeld", "Umfeld", "Eingang")] + falls("bio-noetig", VOLL, tok("\n①", a="Inhalt"), merke("BioQuelle", " ") + merke("Umfeld", " "))
# Aufteilen: Anfang | Kurzlink (entfällt, neu gebaut) | Instagram-Zweig | anderer Link | Schluss (Blog, Ton, Frage) gehört nur zu Instagram
e = next(n for n in range(len(A)) if P(n).get("WFVariableName") == "Eingang"); j = next(n for n in range(e, len(A)) if "(p|reel|reels|tv)" in str(P(n).get("WFMatchTextPattern", "")))
paar = lambda n: next(x for x in range(n + 1, len(A)) if P(x).get("GroupingIdentifier") == P(n)["GroupingIdentifier"] and P(x)["WFControlFlowMode"] == 2)
ende_ig = paar(j + 1); sonst = ende_ig + 1; assert P(sonst)["WFCondition"] == 101; ende_sonst = paar(sonst)
P(j).update(WFMatchTextPattern=BEITRAG, text=tok("①", a="Suche"))
ig = A[j:ende_ig]; ig[4:4] = ersetze("beitrag", "Link", r"^.*?/(?:[A-Za-z0-9._]+/)?(p|reel|tv)s?/([A-Za-z0-9_-]+)$", "https://www.instagram.com/$1/$2") + sicher("ig")
n = next(x for x, a in enumerate(ig) if a["WFWorkflowActionParameters"].get("WFVariableName") == "Inhalt"); ig[n + 1:n + 1] = besser("ig")
web = A[sonst + 1:ende_sonst]; w0 = web[0]["WFWorkflowActionParameters"]; w0.update(WFMatchTextPattern=WEBLINK, text=tok("①", a="Eingang")); assert web[3]["WFWorkflowActionParameters"]["WFVariableName"] == "Link"
gr = web[1]["WFWorkflowActionParameters"]["GroupingIdentifier"]; schluss = web.pop(); assert schluss["WFWorkflowActionParameters"]["GroupingIdentifier"] == gr
web[4:4] = ersetze("weblink", "Link", SCHEMA, "https://") + sicher("web") + [melde("Kombüse – Link erkannt", tok("①\nKommt gleich kein „fertig“? Dann war die Seite nicht erreichbar.", a="Link"))]
web += besser("web") + fertig("web", "Kombüse – Seite kopiert", tok("Öffne jetzt die Kombüse, sie sucht das Rezept heraus.\n①", a="Link"))
web += [akt("conditional", GroupingIdentifier=gr, UUID=uid("zweig1-weblink"), WFControlFlowMode=1)] + falls("text", "^(?:voll|rezept)$", tok("①", a="Nachricht"),
    [setze("text", "Inhalt", "Eingang")] + fertig("text", "Kombüse – fertig", tok("Rezepttext aus der Nachricht kopiert – jetzt Kombüse öffnen.")),
    falls("profil", PROFIL, tok("①", a="Eingang"), nimm("profil", uid("passt-profil"), "Link") + ersetze("profil", "Link", SCHEMA, "https://") + fertig("profil", "Kombüse – kein Beitrag", tok("Das ist ein Profil oder eine Story. Teile den Beitrag mit dem Rezept.")),
        [melde("Kombüse – kein Rezept gefunden", tok("Kopiere den Link zum Beitrag oder das ganze Rezept und starte noch einmal. Deine Zwischenablage ist unverändert."))])) + [schluss]
kurz = falls("beitrag-da", BEITRAG, tok("①", a="Eingang"), falls("kurzlink", KURZ, tok("①", a="Eingang"), nimm("kurzlink", uid("passt-kurzlink"), "Suche") + ersetze("kurzlink", "Suche", SCHEMA, "https://")
    + [akt("url.expand", UUID=uid("aufloesen"), URL=tok("①", a="Suche")), akt("setvariable", UUID=uid("setze-aufloesen"), WFInput=aus(uid("aufloesen"), "Expanded URL"), WFVariableName="Suche")]), bed=101)
# „[28.12.26, 14:03] Name: “ (iPhone) und „28.12.26, 14:03 - Name: “ (Android) gehören nicht ins Rezept
KOPFZEILE = r"(?m)^\p{Cf}*(?:\[\d{1,4}[./-]\d{1,2}[./-]\d{2,4},?\s\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AP]M)?\]\s|\d{1,2}[./]\d{1,2}[./]\d{2,4},\s\d{1,2}:\d{2}(?:\s?[AP]M)?\s-\s)[^\n:]{1,60}:(?!//)[^\S\n]*"
leer = falls("leer", r"^\s*\S", tok("①", a="Eingang"), [setze("leer", "Eingang", "Ablage")], bed=101)
arbeit = ersetze("kopfzeile", "Eingang", KOPFZEILE, "") + [setze("suche", "Suche", "Eingang")] + falls("voll-text", "^" + LISTE + r"\s*\S", tok("\n①", a="Eingang"), merke("Nachricht", "voll"), falls("rezept-text", REZEPT, tok("\n①", a="Eingang"), merke("Nachricht", "rezept")))
arbeit += kurz + ig + A[ende_sonst + 1:] + [A[ende_ig], A[sonst]] + web + [A[ende_sonst]]
A[e + 1:] = leer + falls("fertig", FERTIG, tok("①", a="Eingang"), kopiere("schon-fertig", tok("①", a="Eingang")) + [melde("Kombüse – liegt schon bereit", tok("Öffne jetzt die Kombüse. Für ein neues Rezept kopiere zuerst den neuen Link."))], arbeit)
A[e:e] = merke("Nachricht", "nein")
assert len({x["WFWorkflowActionParameters"]["UUID"] for x in A if "UUID" in x["WFWorkflowActionParameters"]}) == sum("UUID" in x["WFWorkflowActionParameters"] for x in A), "UUID doppelt"
d["WFWorkflowName"] = "In die Kombüse"  # so startet ihn die App (SC_NAME in app/js/27-fenster.js)
ziel = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, "In-die-Kombuese-naechste-unsigniert.shortcut")
plistlib.dump(d, open(ziel, "wb"), fmt=plistlib.FMT_BINARY); print(ziel, len(A), "Aktionen")
