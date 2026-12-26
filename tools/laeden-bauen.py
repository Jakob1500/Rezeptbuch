#!/usr/bin/env python3
"""Baut daten/laeden-de.json: Supermärkte, Großmärkte und Drogerien bekannter Ketten und kleine Märkte in Deutschland, damit die App Läden in der Nähe
ohne Anfrage im Netz findet (der Standort bleibt auf dem iPhone).
Quelle: Overture Maps Foundation, Places (CDLA-Permissive 2.0, Teile Apache 2.0 und CC0). Übernommen werden nur Kette oder Ladenname, Lage, Straße und Postleitzahl; Inhabernamen hinter „Inh.“ fallen weg.
Aufruf: python3 tools/laeden-bauen.py <auszug.parquet>   (Auszug: theme=places, Deutschland, Spalten names, brand, taxonomy, basic_category, confidence, addresses, bbox, operating_status)
"""
import collections, json, math, os, re, sys
import pyarrow.parquet as pq

# Reihenfolge zählt: der erste Treffer gilt. Muster gegen den Namen am Wortanfang, sonst gegen die Marke
KETTEN = [("cundc", "EDEKA Foodservice", r"edeka (c ?(\+|&) ?c|foodservice)"), ("rewe", "REWE", r"rewe\b(?! (reisen|group|digital|zentral|logistik|dortmund|markt gmbh$))|nahkauf\b"), ("marktkauf", "Marktkauf", r"(dein )?marktkauf\b"),
          ("edeka", "EDEKA", r"(e ?center|e ?neukauf|edeka|e aktiv ?markt|e xpress|nah ?(&|und|\+) ?gut|np[- ]markt)\b"), ("aldi", "ALDI", r"aldi\b(?! (talk|reisen|einkauf|international|life))"),
          ("lidl", "Lidl", r"lidl\b(?! (reisen|connect|stiftung|dienst|e-?commerce|digital))"), ("penny", "PENNY", r"penny\b(?! (reisen|board|lane|black))"),
          ("netto", "Netto", r"netto\b(?! (bank|gmbh$))"), ("kaufland", "Kaufland", r"kaufland\b"), ("norma", "NORMA", r"norma\b(?=$|[- ](lebensmittel|markt|filiale|discount|dein|supermarkt))"),
          ("tegut", "tegut", r"tegut\b"), ("globus", "Globus", r"globus\b(?! (bau|reise|fach|garten|drive|holz|elektro))"), ("famila", "famila", r"famila\b"), ("combi", "Combi", r"combi\b(?=$|[- ](verbraucher|markt|city|supermarkt))"),
          ("hit", "HIT", r"hit\b(?=$|[- ](markt|verbraucher|supermarkt|ullrich))"), ("denns", "denns BioMarkt", r"(denn.?s ?bio|denn.?s\b|biomarkt\b)"), ("alnatura", "Alnatura", r"alnatura\b"), ("biocompany", "BIO COMPANY", r"bio ?company\b"),
          ("wasgau", "WASGAU", r"wasgau\b"), ("feneberg", "Feneberg", r"feneberg\b"), ("vmarkt", "V-Markt", r"v-?markt\b"), ("diska", "diska", r"diska\b"), ("konsum", "Konsum", r"konsum (dresden|leipzig|markt)"),
          ("dm", "dm", r"dm[- ]drogerie"), ("rossmann", "Rossmann", r"rossmann\b"), ("mueller", "Müller Drogerie", r"müller( drogerie| deutschland|$)"),
          ("kk", "K+K", r"k ?(\+|&|und) ?k( |$)(?!schuh)"), ("spar", "SPAR", r"spar([- ]?(express|markt|supermarkt)|$)"), ("markant", "Markant", r"markant([- ]markt|$)"), ("jibi", "jibi", r"jibi\b"), ("cap", "CAP-Markt", r"cap[- ]markt"), ("mixmarkt", "Mix Markt", r"mix[- ]?mar(kt|ket)\b"), ("goasia", "Go Asia", r"go ?asia\b"),
          ("metro", "METRO", r"metro( gastro| cash| deutschland|[- ]markt|[- ]großmarkt|$)"), ("selgros", "Selgros", r"(fegro[ /-]*)?selgros\b"), ("handelshof", "Handelshof", r"handelshof( |$)(?!neba)"), ("hamberger", "Hamberger", r"hamberger (großmarkt|c)")]
GROSS = {"metro", "selgros", "handelshof", "cundc", "hamberger"}
# Kleine Märkte ohne Kette (Jakob, 26.12.2026: orientalische Märkte, Feinkost …). „Lebensmittel“ enthält in der Quelle viel Fremdes, deshalb muss der Name nach Laden klingen
KLEIN_ART = {"grocery_store", "organic_grocery_store", "international_grocery_store", "asian_grocery_store", "indian_grocery_store", "russian_grocery_store", "japanese_grocery_store", "korean_grocery_store", "mexican_grocery_store", "kosher_grocery_store", "imported_food_store", "delicatessen", "specialty_foods_store", "produce_store", "health_food_store", "food_and_beverage_store", "wholesale_grocer"}
FREMDLAND = {a for a in KLEIN_ART if a.split("_")[0] in ("international", "asian", "indian", "russian", "japanese", "korean", "mexican", "kosher", "imported")}
KLEIN = re.compile(r"(?i)markt\b|market\b|märkte\b|lebensmittel|feinkost|delikatess|ba[sz]aa?r|asia|afro|orient|halal|dorfladen|hofladen|bioladen|naturkost|reformhaus|unverpackt|spezialitäten|gemüse|obst\b|alimentari|bakkal|frischecenter|frische[- ]center|großhandel|cash ?(&|and|und|\+)? ?carry|weltladen")
KLEIN_WEG = re.compile(r"(?i)tchibo|rollend|christmas|kantine|räucherei|wochenmarkt|flohmarkt|tengelmann|kaiser.?s\b|\breal\b|\bsky\b|minimal|\bhl[- ]markt|\bplus markt|treff|extra markt|reichelt|raiffeisen|getr(ä|ae)nk|trink|\bbier|wein|back|bäcker|konditor|metzger|fleischer|döner|kebap|pizza|imbiss|restaurant|bistro|catering|partyservice|party-service|heimservice|tiefkühl|automat|kiosk|lotto|shisha|tabak|handy|mobile|blume|garten|elektro|media|möbel|futter|fress|zoo|tier|baumarkt|teppich|textil|schuh|paket|hermes|dhl|\bpost\b|gemüsebau|obstbau|import|export|vertrieb|logistik|\blager|international gmbh|online|versand|\.de\b|\.com\b|consult|agentur|werbung|marketing|event|veranstalt|weihnacht|erdbeer|markthalle|marktplatz|marktschwärmer|gebäudereinig|bank\b|tankstelle|\baral\b|\bshell\b|karstadt|galeria")
def kleiner_name(n):
    n = re.sub(r"(?i)[ ,(|–-]+(inh(aber(in)?)?\b\.?|by |filiale|zweigstelle).*$", "", re.sub(r"\s+", " ", n)); n = re.split(r" [|–—:-] | ?\| ?|\(|, ", n)[0]
    n = re.sub(r"(?i)[ ,]+(gmbh|ug|gbr|ohg|kg|e\. ?k|e\.k|ek|co|haftungsbeschränkt)\b.*$", "", n); n = re.sub(r"(?i)[ .-]*((einzel|groß)?handels)?[- .]*(gmbh|gesellschaft mbh|\binhaber\b|\binh\b)", " ", n); n = re.sub(r" +", " ", n); n = re.sub(r"[^\w\s&+'’.!-]", "", n).strip(" .-&+")
    return n if 3 < len(n) <= 40 and not n.isdigit() else ""
WEG = re.compile(r"(?i)packstation|poststation|getränke|reise|bank\b|tankstelle|foto|\batm\b|geldautomat|bäckerei|café|cafe\b|verwaltung|zentrale|logistik|lager\b|immobil|e\.? ?k\.?$|parkplatz|ladestation|lade(säule|park)|charging|apotheke|blumen|metzgerei|friseur|baumarkt|to go|stiftung|holding|vertrieb|regional|service|akademie|karriere|kantine|imbiss|ehemalig|geschlossen|abholservice")
ART = {"warehouse_club_store", "wholesaler", "superstore", "food_and_beverage_store", "discount_store", "convenience_store", "shopping", "pharmacy_and_drug_store", "department_store", None}
funde = []
for x in pq.read_table(sys.argv[1]).to_pylist():
    a = (x["addresses"] or [{}])[0] or {}; name = (x["names"]["primary"] or "").strip()
    if a.get("country") != "DE" or x["operating_status"] in ("permanently_closed", "temporarily_closed"): continue
    art = (x.get("taxonomy") or {}).get("primary")
    if (x["basic_category"] not in ART and art not in KLEIN_ART) or WEG.search(name): continue
    marke = (((x["brand"] or {}).get("names") or {}).get("primary") or "").strip(); kette = None
    for i, (k, _, m) in enumerate(KETTEN):
        if re.match("(?i)" + m, name): kette = i; break
    if kette is not None and KETTEN[kette][0] not in GROSS and x["basic_category"] in ("wholesaler", "superstore", "warehouse_club_store"): continue
    if kette is None:
        for i, (k, _, m) in enumerate(KETTEN):
            if marke and re.match("(?i)" + m, marke): kette = i; break
    klein = ""
    if kette is None and art in KLEIN_ART and x["confidence"] >= .5 and not marke and not KLEIN_WEG.search(name) and (art in FREMDLAND or KLEIN.search(name)): klein = kleiner_name(name)
    if kette is None and not klein or not klein and x["confidence"] < .6: continue
    if klein: kette = len(KETTEN)
    elif KETTEN[kette][0] == "mueller" and (x["basic_category"] != "pharmacy_and_drug_store" and not marke.startswith("Müller")): continue
    b = x["bbox"]; strasse = re.sub(r"\s+", " ", (a.get("freeform") or "").split(",")[0]).strip(); strasse = re.sub(r"(?i)stra(ß|ss)e\b", lambda m: "Str." if m.group(0)[0] == "S" else "str.", strasse)
    strasse = re.sub(r"^(\d+ ?[a-zA-Z]?(?: ?[-/] ?\d+ ?[a-zA-Z]?)?) (?!\.)(\D{4,})$", r"\2 \1", strasse)  # „12 Hauptstr.“ → „Hauptstr. 12“
    if not 3 < len(strasse) <= 45 or not re.search(r"\d|str|weg|platz|allee|ring|gasse|markt$", strasse.lower()) or re.search(r"(?i)edeka|rewe |inh\.|inhaber|kaufhaus|gmbh|\be\.? ?k\b", strasse): strasse = ""
    plz = a.get("postcode") if re.fullmatch(r"\d{5}", a.get("postcode") or "") else ""
    funde.append((-bool(marke) - x["confidence"] - .2 * bool(strasse), kette, round((b["ymin"] + b["ymax"]) / 2 * 1e4), round((b["xmin"] + b["xmax"]) / 2 * 1e4), plz, strasse.replace(";", " ").replace("\n", " "), klein))
# Dieselbe Kette in 150 m Umkreis = derselbe Markt, bei gleicher Adresse auch bis 600 m; der sicherste Eintrag bleibt
funde.sort(); netz = collections.defaultdict(list); gut = []; norm = lambda s: re.sub(r"[^a-zäöüß0-9]", "", s.lower()); kern = lambda s: norm(re.sub(r"(?i)super|markt|market|lebensmittel|feinkost|shop|laden|store", "", s)) or norm(s)
for f in funde:
    _, k, la, lo, plz, st, kl = f; z = (la // 60, lo // 90); doppelt = False
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            for g in netz[(z[0] + dy, z[1] + dx)]:
                if g[1] != k: continue
                if kl and kern(kl) != kern(g[6]) and not (st and norm(g[5]) == norm(st)): continue  # zwei kleine Läden nebeneinander dürfen beide bleiben
                m = math.hypot((g[2] - la) * 11.13, (g[3] - lo) * 11.13 * math.cos(math.radians(la / 1e4)))
                if m < 150 or m < 600 and st and norm(g[5]) == norm(st): doppelt = True
    if not doppelt: netz[z].append(f); gut.append(f)
gut.sort(key=lambda f: (f[2] // 500, f[3], f[2])); zeilen, la0, lo0 = [], 0, 0
for _, k, la, lo, plz, st, kl in gut:
    zeilen.append(f"{k};{la - la0};{lo - lo0};{plz};{st}" + (";" + kl.replace(";", " ") if kl else "")); la0, lo0 = la, lo
ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "daten", "laeden-de.json")
json.dump({"quelle": "Overture Maps Foundation, Places 2026-12-16", "ketten": [[k, n] for k, n, _ in KETTEN] + [["klein", ""]], "l": "\n".join(zeilen)}, open(ziel, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(funde), "→", len(gut), {(KETTEN[k][0] if k < len(KETTEN) else "klein"): n for k, n in collections.Counter(f[1] for f in gut).most_common()}, "ohne Straße", sum(not f[5] for f in gut), "ohne PLZ", sum(not f[4] for f in gut))
