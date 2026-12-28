/**
 * Vorrat-Kern (24.12.2026): schätzt, was zu Hause noch da ist, liest Kassenbons und Barcodes. Reine Rechenlogik ohne Netz und Oberfläche.
 * Eintrag im Vorrat: { have, at, kauf, g, pack, stufe, name, gang, quelle, fix } – alte Einträge { have, at } bleiben lesbar.
 * Rechenweg (Simulation und Entscheidung Jakob 23./24.12.): übliche Packung dazu, Rezeptmenge ab, 10 % Schwund pro Woche,
 * Haltbarkeit bei Frischem, und die Frage „reicht es fürs Rezept?“ mit 1,3-facher Reserve.
 */
(function (root) {
  "use strict";
  var TAG = 86400000, RESERVE = 1.3, SCHWUND = 0.10, FRAGE_TAGE = 30;
  var K = null;
  function mit(kern) { K = kern; PACK = api.PACK = kern.PACK; PACK_GANG = kern.PACK_GANG; return api; }
  function low(s) { return String(s || "").toLowerCase(); }

  // ------------------------------------------------------------------ Sorten: was zählt als dasselbe?
  var NUDELN = /^(nudel|nudeln|pasta|spaghetti|penne|fusilli|rigatoni|farfalle|tagliatelle|linguine|makkaroni|capellini|orecchiette|bandnudel|spirelli|conchiglie|vollkornnudel|pasta nach wahl|kurze nudel|suppennudel)$/;
  var REIS = /^(reis|basmatireis|jasminreis|langkornreis|parboiled reis|duftreis|basmati)$/;
  var ZWIEBEL = /^(zwiebel|rote zwiebel|weiße zwiebel|gelbe zwiebel|gemüsezwiebel|speisezwiebel)$/;
  var HUELSE = /(kichererbse|bohne|linse|erbse)$/;
  function istDose(i) {
    var t = low((i.raw || "") + " " + (i.note || "") + " " + (i.name || ""));
    return i.unit === "Dose" || i.unit === "Glas" || /\b(dose|dosen|konserve|aus dem glas|canned|tinned|tins?|cans?|blik|stückige?n?|passierte?n?|gehackte tomaten|geschälte tomaten|dosentomaten?)\b/.test(t);
  }
  /** Vorratsschlüssel einer Zutat (Objekt aus dem Rezept-Kern) oder eines Schlüssels (Text). */
  function schluessel(i) {
    if (typeof i === "string") i = { key: i };
    var k = i.key || (i.name ? K.normName(i.name) : "");
    k = k.replace(/@.*$/, "");
    if (/^(dosentomate|geschälte tomate|stückige tomate|stückige tomaten|gehackte tomate|gehackte tomaten|tomaten aus der dose)$/.test(k) || (k === "tomate" && (istDose(i) || /gehackt|diced|chopped/.test(low((i.raw || "")) ) && i.unit === "Dose"))) return "dosentomaten";
    if (NUDELN.test(k)) return "nudel";
    if (REIS.test(k)) return "reis";
    if (ZWIEBEL.test(k)) return "zwiebel";
    if (HUELSE.test(k) && !istDose(i) && /getrocknet|trocken\b|\bdried\b|\bdry\b|gedroogd/.test(low((i.raw || "") + " " + (i.note || "")))) return k + " getrocknet";
    return K.vorratsSchluessel(k) || k;
  }
  var ANZEIGE = { "nudel": "Nudeln", "reis": "Reis", "zwiebel": "Zwiebeln", "dosentomaten": "Tomaten (Dose)", "möhre": "Möhren", "kartoffel": "Kartoffeln", "kichererbse": "Kichererbsen", "linse": "Linsen", "rote linse": "Rote Linsen", "ei": "Eier",
    "tomate": "Tomaten", "champignon": "Champignons", "pilz": "Pilze", "erbse": "Erbsen", "kidneybohne": "Kidneybohnen", "süßkartoffel": "Süßkartoffeln", "banane": "Bananen", "apfel": "Äpfel", "zitrone": "Zitronen", "limette": "Limetten", "orange": "Orangen", "birne": "Birnen", "haferflocke": "Haferflocken", "hefeflocke": "Hefeflocken", "chiliflocke": "Chiliflocken",
    "frühlingszwiebel": "Frühlingszwiebeln", "schalotte": "Schalotten", "mandel": "Mandeln", "dattel": "Datteln", "rosine": "Rosinen", "walnuss": "Walnüsse", "haselnuss": "Haselnüsse", "erdnuss": "Erdnüsse", "pekannuss": "Pekannüsse", "cherrytomate": "Kirschtomaten", "olive": "Oliven", "kaper": "Kapern", "öl": "Neutrales Öl", "pastinake": "Pastinaken", "aubergine": "Auberginen", "paprika": "Paprika" };
  function anzeige(key, name) {
    if (ANZEIGE[key]) return ANZEIGE[key];
    var basis = key.replace(/ getrocknet$/, ""); if (basis !== key) return anzeige(basis, name) + " (getrocknet)";
    if (name) return name;
    var t = /e$/.test(key) && !/(käse|sauce|soße|brühe|sahne|butter|creme|paste|hefe|minze|petersilie|margarine|stärke|melasse|kresse|mayonnaise|vanille|schokolade|marmelade|konfitüre|remoulade|grütze|hirse|rauke|tapenade|bouillabaisse|bolognese|kurkumawurzel)$/.test(key) ? key + "n" : key;
    t = t.replace(/ ([a-zäöü][^ ()]+)$/, function (x, w) { return /(?:et|elt|ert|ckt|cht|ig|isch)$/.test(w) && !/gericht$|frucht$|hecht$/.test(w) ? x : " " + w.charAt(0).toUpperCase() + w.slice(1); }); // „Italienische Kräuter“
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  // ------------------------------------------------------------------ Packungsgrößen: Tabelle im Rezept-Kern (PACK), damit „1 Packung Reis“ am Rezept und im Vorrat gleich viel ist
  var PACK = {}, PACK_GANG = {};
  function packung(key, gang) { return PACK[key] || PACK_GANG[gang] || 300; }

  // ------------------------------------------------------------------ Haltbarkeit in Tagen. Obst/Gemüse: Lagerungs-ABC der Verbraucherzentrale NRW (Obergrenze der Spanne, unangeschnitten);
  // Übriges ohne genaue Quelle = vorsichtige Schätzung (⁓). Nur für die Frage „eher noch da?“, keine Aussage zur Genießbarkeit.
  var TAGE = { "apfel": 60, "ananas": 5, "artischocke": 2, "aubergine": 10, "banane": 7, "brombeere": 21, "himbeere": 3, "erdbeere": 2, "grüne bohne": 3, "feige": 2, "granatapfel": 14, "grapefruit": 21, "ingwer": 30, "möhre": 28, "blumenkohl": 3, "wirsing": 7, "rotkohl": 14, "spitzkohl": 2, "weißkohl": 28, "brokkoli": 2, "chinakohl": 7, "grünkohl": 5, "rosenkohl": 7, "kohlrabi": 8, "kürbis": 90, "lauch": 7, "mandarine": 14, "orange": 28, "mango": 2, "paprika": 7, "pfirsich": 7, "aprikose": 7, "pflaume": 7, "champignon": 2, "pilz": 2, "radieschen": 8, "rhabarber": 2, "spargel": 2, "spinat": 2, "babyspinat": 2, "tomate": 5, "cherrytomate": 7, "traube": 7, "zitrone": 28, "limette": 28, "zucchini": 7, "zwiebel": 60, "knoblauch": 45, "kartoffel": 45,
    "salat": 4, "feldsalat": 3, "rucola": 3, "gurke": 7, "frühlingszwiebel": 7, "avocado": 5, "süßkartoffel": 21, "pastinake": 21, "knollensellerie": 21, "staudensellerie": 10, "rote bete": 21, "petersilie": 5, "basilikum": 5, "koriander": 5, "minze": 5, "dill": 5, "schnittlauch": 5,
    "milch": 7, "sahne": 14, "joghurt": 14, "tofu": 21, "räuchertofu": 21, "ei": 21, "butter": 40, "brot": 5, "hackfleisch": 1, "rinderhackfleisch": 1, "hähnchenbrust": 2, "lachs": 2, "hefe": 14 };
  var TAGE_GANG = { "Obst & Gemüse": 7, "Kühlregal": 21, "Fleisch & Fisch": 3, "Brot & Backwaren": 6, "Trockenware & Konserven": 365, "Gewürze, Öle & Saucen": 365, "Tiefkühl": 180, "Getränke": 90, "Süßes & Snacks": 120, "Sonstiges": 120 };
  function haltbar(key, gang) { return TAGE[key] || TAGE_GANG[gang] || 120; }

  // Gewürze, Salz, Öl, Essig, Saucen: Verbrauch lässt sich kaum berechnen → nie beim Kochen abziehen, nur Monatsfrage (Empfehlung 23.12.)
  function istDauer(key, gang) {
    if (gang === "Drogerie & Haushalt") return true; // Putzmittel und Drogerie: nur da/wenig/leer, keine Mengen (Jakob, 24.12.2026)
    if (/tomatenmark|passierte|brühe$/.test(key) && !/pulver/.test(key)) return /brühe$/.test(key);
    if (gang === "Gewürze, Öle & Saucen") return true;
    return /(öl|essig|salz|pfeffer|pulver|gewürz|senf|sauce|soße|natron|backpulver|vanillezucker|kreuzkümmel|kurkuma|zimt|oregano|muskat|chiliflocke|kardamom|nelke|lorbeer|thymian|rosmarin|majoran|currypaste|honig|ahornsirup|agavendicksaft)$/.test(key) && gang !== "Kühlregal";
  }

  // ------------------------------------------------------------------ Schätzen
  // Schwund neben den App-Rezepten, Anteil einer Packung je Woche für 2 Personen, wenn die Hälfte ohne App gekocht wird
  // (Destatis, EVS 2013, Fachserie 15 Heft 3, Tab. 1.1.2; Ja von Jakob 24.12.2026). Alles andere: SCHWUND. Wächst mit der Personenzahl.
  var SCHWUND_JE = { reis: 0.03, mehl: 0.10, zucker: 0.10, nudel: 0.20, kartoffel: 0.30, tomate: 0.35, butter: 0.40 }, PERSONEN = 2;
  function personen(n) { if (n) PERSONEN = Math.max(1, Math.min(12, +n || 2)); return PERSONEN; }
  function schwund(key, v) { return Math.max(0.03 * Math.min(1, PERSONEN / 2), Math.min(0.6, (SCHWUND_JE[key] || SCHWUND) * PERSONEN / 2 + (v || 0))); }
  function alt(e) { return e && e.g == null && !e.stufe; }
  /** Geschätzter Rest in g (null = keine Mengenrechnung, z. B. Gewürze). */
  function rest(e, key, jetzt) {
    if (!e || e.g == null) return null;
    var kauf = e.kauf || e.at || jetzt, tage = Math.max(0, (jetzt - (e.stand || kauf)) / TAG);
    if (e.genau) return (jetzt - kauf) / TAG > 2 * (e.halt || haltbar(key, e.gang)) ? 0 : Math.max(0, e.g); // Menge bekannt: Es geht nur ab, was wirklich gekocht oder gesagt wurde (28.12.2026)
    if ((jetzt - kauf) / TAG > (e.halt || haltbar(key, e.gang))) return 0;
    return Math.max(0, e.g - schwund(key, e.v) * (e.pack || packung(key, e.gang)) * tage / 7);
  }
  /** Stufe für die Anzeige: "da" | "wenig" | "leer" */
  function stufe(e, key, jetzt) {
    if (!e) return "leer";
    if (e.stufe) return e.stufe;
    if (e.g == null) return e.have ? "da" : "leer";
    var r = rest(e, key, jetzt), p = e.pack || packung(key, e.gang);
    return r <= p * 0.05 ? "leer" : r < p * 0.35 ? "wenig" : "da";
  }
  /** Reicht der Vorrat für diese Menge? bedarf in g oder null (unbekannt). → { da, wohlLeer } ; wohlLeer = war im Vorrat, reicht aber wohl nicht mehr */
  function reicht(e, key, bedarf, jetzt) {
    if (!e) return { da: false, wohlLeer: false };
    var s = stufe(e, key, jetzt);
    if (e.g == null || e.stufe) return { da: s !== "leer", wohlLeer: false };
    if (bedarf != null && e.bestaetigt && jetzt - e.bestaetigt < 2 * TAG && s !== "leer") return { da: true, wohlLeer: false };
    var r = rest(e, key, jetzt), da = bedarf ? r >= bedarf * (e.genau ? 0.98 : RESERVE) : s !== "leer";
    // genau passend gekauft (z. B. 1 Dose für 1 Dose): kurz nach dem Einkauf gilt der Kauf, nicht die Reserve
    if (!da && bedarf && jetzt - (e.kauf || 0) < 3 * TAG && r >= bedarf * 0.9) da = true;
    return { da: da, wohlLeer: !da && !!(e.kauf || e.have) };
  }
  function kopie(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  /** Eingekauft: legt mindestens eine Packung dazu. Gibt den alten Eintrag zurück (zum Rückgängigmachen). */
  function kaufen(pantry, key, o) {
    o = o || {}; var jetzt = o.jetzt || Date.now(), a = pantry[key], vorher = kopie(a) || null, gang = o.gang || (a && a.gang) || "";
    if (istDauer(key, gang)) { pantry[key] = { have: true, stufe: "da", at: jetzt, kauf: jetzt, name: o.name || (a && a.name), gang: gang, quelle: o.quelle }; if (o.genau && o.g) pantry[key].inhalt = o.g; else if (a && a.inhalt) pantry[key].inhalt = a.inhalt; return vorher; }
    var p = o.pack || (a && a.packEcht && a.pack) || packung(key, gang), da = a ? rest(a, key, jetzt) || 0 : 0, dazu = o.g || Math.max(1, Math.ceil(((o.bedarf || 0) - da) / p)) * p;
    // Echte Menge (Barcode, Bon mit Gewicht) ersetzt eine frische Schätzung vom Abhaken, statt sich dazuzuzählen (Jakob, 24.12.)
    if (o.g && a && a.gs && jetzt - (a.kauf || 0) < 3 * TAG) da = Math.max(-o.g, a.gs.v - Math.max(0, a.gs.v + a.gs.d - da));
    pantry[key] = { have: true, at: jetzt, kauf: jetzt, stand: jetzt, g: Math.round(da + dazu), pack: p, name: o.name || (a && a.name), gang: gang, quelle: o.quelle };
    if (da >= dazu * 0.1 && a && a.kauf && jetzt - a.kauf > TAG) pantry[key].alt = { k: kaufVon(a, key, jetzt), neu: Math.round(dazu) }; /* Rest vom letzten Mal bleibt alt, bis er rechnerisch aufgebraucht ist */
    if (!o.g) pantry[key].gs = { v: Math.round(da), d: Math.round(dazu) }; // gs = Menge geschätzt: v vorher, d dazu
    if (o.genau && o.g && (da <= p * 0.05 || a && a.genau)) { // genau bleibt es nur, wenn auch der Rest davor genau war
      var n = pantry[key]; n.genau = 1; var alt1 = da > p * 0.05 ? a : null; if (o.stk && (!alt1 || alt1.stk === o.stk && alt1.einh === o.einh)) { n.stk = o.stk; if (o.einh) n.einh = o.einh; if (o.einh) n.pack = o.stk; }
    }
    if (a && a.v) pantry[key].v = a.v; // gelernter Verbrauch bleibt
    if (o.pack) pantry[key].packEcht = true;
    return vorher;
  }
  /** Kaufdatum der ältesten Ware, die noch da ist: zuerst Gekauftes wird zuerst verbraucht */
  function kaufVon(e, key, jetzt) { return e.alt && e.alt.k < e.kauf && rest(e, key, jetzt) > e.alt.neu ? e.alt.k : e.kauf; }
  /** Von Hand gesetzt (Antippen, „Habe ich zu Hause“, „ist noch da“) */
  function setzen(pantry, key, st, o) {
    o = o || {}; var jetzt = o.jetzt || Date.now(), a = pantry[key] || {}, gang = o.gang || a.gang || "", vorher = kopie(pantry[key]) || null, gelernt = lernen("basis" in o ? o.basis : pantry[key], key, st, jetzt);
    if (istDauer(key, gang)) { pantry[key] = { have: st !== "leer", stufe: st, at: jetzt, kauf: a.kauf, name: o.name || a.name, gang: gang }; if (a.inhalt) pantry[key].inhalt = a.inhalt; return vorher; }
    var p = a.pack || packung(key, gang), g = st === "leer" ? 0 : st === "wenig" ? p * 0.25 : Math.max(p, (o.bedarf || 0) * RESERVE);
    pantry[key] = { have: st !== "leer", at: jetzt, kauf: jetzt, stand: jetzt, g: Math.round(g), pack: p, name: o.name || a.name, gang: gang, bestaetigt: st === "leer" ? 0 : jetzt };
    if (gelernt) pantry[key].v = gelernt;
    if (a.packEcht) pantry[key].packEcht = true;
    return vorher;
  }
  /** Nach dem Kochen: Mengen abziehen. zutaten = [{ key, g, gang }]; gibt { vorher, namen } zurück, vorher zum Rückgängigmachen */
  function lernen(vor, key, st, jetzt) { // Korrektur von Hand zeigt, ob eine Zutat schneller oder langsamer verschwindet als gedacht → neuer Aufschlag je Woche (Anteil einer Packung)
    if (!vor || vor.g == null || vor.stufe) return vor && vor.v || 0; jetzt = jetzt || Date.now();
    var v = vor.v || 0, kauf = vor.kauf || vor.at || jetzt; if ((jetzt - kauf) / TAG > (vor.halt || haltbar(key, vor.gang))) return v; // verdorben ist kein Verbrauch
    var a = rest(vor, key, jetzt) / (vor.pack || packung(key, vor.gang)), w = Math.max(1, (jetzt - kauf) / TAG / 7), ziel = st === "leer" ? 0 : st === "wenig" ? 0.25 : null;
    if (ziel != null && a > ziel + 0.05) v += 0.5 * Math.min(1, a - ziel) / w; else if ((st === "da" && a < 0.35) || (st === "wenig" && a < 0.05)) v -= 0.04;
    return Math.round(Math.max(Math.min(-0.07, 0.03 - schwund(key)), Math.min(0.5, v)) * 1000) / 1000;
  }
  // Tippt die Person „Gekocht“? t = getippt, u = erwartete, aber nicht getippte Gerichte; ältere zählen immer weniger (24.12.2026, Simulation s. Konzept)
  function tippQuote(q) { return q ? q.t / (q.t + q.u) : 0.6; }
  function tippMerken(q, getippt, gekocht) { q = q || { t: 1.5, u: 1, n: 0 }; return { t: Math.round((q.t * 0.9 + (getippt ? 1 : 0)) * 1000) / 1000, u: Math.round((q.u * 0.9 + (getippt ? 0 : gekocht)) * 1000) / 1000, n: (q.n || 0) + 1 }; }
  // Gericht war geplant oder eingekauft, der Tag ist vorbei, niemand hat getippt: vermutlich gekocht? spur = "koch" (Kochmodus), "offen" (Rezept an dem Tag geöffnet), "" (nichts)
  function vermutlichGekocht(q, spur) { var c = spur === "koch" ? 0.97 : spur === "offen" ? 0.9 : 0.5, r = tippQuote(q), p = c * (1 - r) / (c * (1 - r) + 1 - c); return { ja: p > 0.5, p: p, c: c }; }
  function kochen(pantry, zutaten, jetzt) {
    jetzt = jetzt || Date.now(); var vorher = {}, namen = [];
    zutaten.forEach(function (z) {
      var e = pantry[z.key]; if (!e || e.g == null || e.stufe || !z.g || istDauer(z.key, e.gang || z.gang)) return;
      var r = rest(e, z.key, jetzt); if (r <= 0) return;
      if (!(z.key in vorher)) { vorher[z.key] = kopie(e); namen.push(anzeige(z.key, e.name)); }
      e.g = Math.max(0, Math.round(r - z.g)); e.stand = jetzt; e.at = jetzt; e.have = e.g > 0; delete e.bestaetigt;
    });
    return { vorher: vorher, namen: namen };
  }
  function zurueck(pantry, vorher) { Object.keys(vorher).forEach(function (k) { if (vorher[k]) pantry[k] = kopie(vorher[k]); else delete pantry[k]; }); }
  /** Alte Einträge (nur an/aus) einmalig umstellen: „habe ich“ = eine übliche Packung ab heute, „habe ich nicht“ = leer. */
  function umstellen(pantry, gangFuer, jetzt) {
    var n = 0; jetzt = jetzt || Date.now();
    Object.keys(pantry).forEach(function (k) {
      var e = pantry[k]; if (!alt(e)) return;
      var neu = schluessel(k), gang = gangFuer ? gangFuer(k) : "";
      var x = {}; setzen(x, neu, e.have ? "da" : "leer", { gang: gang, jetzt: e.have ? jetzt : e.at || jetzt }); delete x[neu].bestaetigt;
      if (neu !== k) { delete pantry[k]; if (pantry[neu] && !alt(pantry[neu]) && pantry[neu].have) return; }
      pantry[neu] = x[neu]; n++;
    });
    return n;
  }
  /** Monatsfrage: höchstens fünf Einträge, die am längsten nicht bestätigt wurden. Dauerhafte (Gewürze, Öle) zuerst. */
  function monatsfrage(pantry, standard, letzte, jetzt) {
    jetzt = jetzt || Date.now(); if (letzte && jetzt - letzte < FRAGE_TAGE * TAG) return [];
    var l = [];
    Object.keys(standard || {}).forEach(function (k) { if (standard[k].have && !pantry[k]) l.push({ key: k, at: 0, dauer: istDauer(k, "") }); });
    Object.keys(pantry).forEach(function (k) {
      var e = pantry[k], g = e.gang; if (stufe(e, k, jetzt) === "leer" || haltbar(k, g) < 28) return;
      if (jetzt - (e.at || 0) >= FRAGE_TAGE * TAG) l.push({ key: k, at: e.at || 0, dauer: istDauer(k, g) });
    });
    l = l.filter(function (x) { return !/^(wasser|salz)$/.test(x.key); });
    l.sort(function (a, b) { return (b.dauer - a.dauer) || a.at - b.at || (a.key < b.key ? -1 : 1); });
    return l.slice(0, 5).map(function (x) { return x.key; });
  }

  // ------------------------------------------------------------------ Kassenbon: Text (Live Text) → Einkäufe
  var BON_ENDE = /^\W*(summe|gesamt(betrag|summe)?|total|zu zahlen|zwischensumme|se-summe|betrag)\b/i;
  var BON_KEIN = /\b(pfand|leergut|einweg|mehrweg|rabatt|coupon|payback|bonus|punkte|gutschein|tragetasche|tüte|beutel gross|papiertasche|steuer|mwst|ust|netto|brutto|bar|geg\.|gegeben|rückgeld|wechselgeld|girocard|visa|mastercard|ec-?karte|kartenzahlung|kreditkarte|terminal|beleg|bon-?nr|kasse|bediener|markt|filiale|datum|uhrzeit|uhr|tse|signatur|seriennummer|transaktion|trace|vielen dank|danke|tel\.?|telefon|straße|str\.|www\.|öffnungszeiten|kundenbeleg|uid|steuer-?nr|preisvorteil|ersparnis|autorisierung|contactless|kontaktlos)\b/i;
  var MARKEN = /\b(ja!?|rewe|bio|beste wahl|feine welt|k-?bio|k-?classic|k-?take|gut ?& ?günstig|g ?& ?g|edeka|alnatura|dennree|demeter|naturland|bioland|milbona|vemondo|my vay|mein veggie tag|milsani|gutbio|gut bio|penny|food for future|barilla|de cecco|oatly|alpro|vly|simply v|rügenw(alder)?|taifun|dmbio|dm bio|enerbio|mutti|oro di parma|bonduelle|iglo|frosta|dr\.? ?oetker|ostmann|fuchs|hela|kühne|knorr|maggi|san lucar|chiquita|vegan[a-z]*|vegetar[a-z]*|veggie|natur|naturell|frisch[a-z]*|lose|stück|stk|st|kl\.?\s*[i1]+|qs|xxl|xl|sb|vlog|fair ?trade|mild|classic|klassisch|original|premium|ital(ienisch)?|deutsch(land)?|spanien|holland|niederlande)\b\.?/gi;
  var KURZ = [[/\bmarkenbutter\b/i, "Butter"], [/\bbr(ö|oe)t(c|ch|chen)?\b\.?|\bsemmel\w*/i, "Brötchen"], [/\b(cherry|cocktail|kirsch|mini|romana?|datt?el|strauch)?[\s-]?rispen[\s-]?tom\w*\.?|\b(cherry|cocktail|datt?el)[\s-]?tom\w*\.?/i, "Tomaten"], [/\blinsen?\s+rot\w*/i, "Rote Linsen"], [/\bs(ü|ue)(ß|ss)kart\w*\.?/i, "Süßkartoffeln"], [/\bveg\w*\.?\b.*\bhack\w*|\bhack\w*\b.*\bveg\w*/i, "Veganes Hack"], [/\bsp\.?\s*kart(off?|offeln?)?\b\.?/i, "Kartoffeln"], [/\b(speise)?kart(off?|offeln?|\.)(?![a-zäöüß])\.?/i, "Kartoffeln"], [/\bkaro?tt\b\.?/i, "Karotten"], [/\bzwieb\b\.?/i, "Zwiebeln"], [/\btom\.?\s*(pass|passiert)\w*\.?|\bpass\w*\.?\s*tom\w*\.?|\bpassata\b/i, "passierte Tomaten"], [/\btom(at)?\.?\s*(st(ü|u)?(ck)?|stückig|gehackt|geh)\w*\.?/i, "stückige Tomaten"], [/\btomatenm\w*\.?/i, "Tomatenmark"], [/\b(rispen|strauch|cherry|cocktail|kirsch)[\s-]*tom\w*\.?/i, "Tomaten"], [/\btom\b\.?/i, "Tomaten"], [/\bchamp(ig)?\b\.?/i, "Champignons"], [/\bjogh?\b\.?/i, "Joghurt"], [/\bh-?milch\b|\bvollm(ilch)?\b\.?|\bfrischm(ilch)?\b\.?/i, "Milch"], [/\bhafer(dr(ink)?|milch)\b\.?|\bhafer\s+(barista|drink|voll)\b/i, "Hafermilch"], [/\bsoja(dr(ink)?|milch)\b\.?|\bsoya\s+(drink)?/i, "Sojamilch"], [/\bkicher(erb?|erbs)?\b\.?/i, "Kichererbsen"], [/\bkidn(ey)?(b|bohn)?\b\.?/i, "Kidneybohnen"], [/\bhaferfl(ock)?\b\.?/i, "Haferflocken"], [/\bspagh?(etti)?\b\.?/i, "Spaghetti"], [/\bbasm(ati)?\b\.?(\s*reis)?/i, "Basmatireis"], [/\bweizenm(ehl)?\b\.?/i, "Weizenmehl"], [/\bsal(at)?\s*gurken?\b|\bschlangeng\w*/i, "Gurke"], [/\bpaprika\s*(rot|gelb|grün|mix|tricolor|ampel)\b/i, "Paprika"], [/\bknobl\b\.?/i, "Knoblauch"], [/\bbana?n?\b\.?/i, "Bananen"], [/\bzitr\b\.?/i, "Zitronen"], [/\bblattsp(inat)?\b\.?/i, "Spinat"], [/\bkokosm(ilch)?\b\.?/i, "Kokosmilch"], [/\brapsö?l?\b/i, "Rapsöl"], [/\boliven(ö|oe|o|0)l?(?![a-zäöüß0-9])\.?/i, "Olivenöl"], [/\bparmigiano\b/i, "Parmesan"], [/\b(freiland|boden|bio|land|hühner)eier\b.*$/i, "Eier"], [/\bsonnenbl\w*\.?\s*öl\b/i, "Sonnenblumenöl"], [/\bräucherto?f?u?\b/i, "Räuchertofu"], [/\bmozz(arella)?\b\.?/i, "Mozzarella"], [/\beier\b.*$/i, "Eier"], [/\bschlags(ahne)?\b\.?/i, "Schlagsahne"], [/\bkichererb\w*/i, "Kichererbsen"], [/\bsüßkart\w*\.?/i, "Süßkartoffeln"]];
  function titel(s) { return s.toLowerCase().replace(/(^|[\s-])([a-zäöü])/g, function (_, a, b) { return a + b.toUpperCase(); }); }
  function mengeText(s) {
    var m = String(s || "").match(/(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|cl|l|liter)\b/i); if (!m) return null;
    var v = parseFloat(m[2].replace(",", ".")), u = m[3].toLowerCase(); if (u === "kg" || u === "l" || u === "liter") v *= 1000; else if (u === "cl") v *= 10;
    v *= m[1] ? +m[1] : 1; return v >= 5 && v <= 20000 ? Math.round(v) : null;
  }
  /** Inhalt einer Packung in g/ml: „500 g“, „75 cl“, „10 Eier“, „6 Stück“ (Stückgewicht der Zutat), „500“; Dosen Hülsenfrüchte zählen abgetropft (27.12.2026) */
  function stueckGramm(key, tabelle) { if (key === "ei") return 55; var i = K.parseIngredientLine("1 " + anzeige(key)), g = i && !i.unit && i.qty === 1 && K.zutatGramm(i, tabelle); return g >= 3 && g <= 5000 ? Math.round(g) : null; }
  var ZAHLWORT = { ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, "fünf": 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, "zwölf": 12, "½": 0.5, halbe: 0.5, halber: 0.5, halbes: 0.5, halben: 0.5, anderthalb: 1.5, eineinhalb: 1.5 };
  var GEBINDE = [[/^(?:dosen?|konserven?)$/, "Dose"], [/^(?:gläser|glas)$/, "Glas"], [/^(?:packung(?:en)?|pck|pkg|pack|päckchen|pakete?)$/, "Packung"], [/^(?:beutel|tüten?)$/, "Beutel"], [/^becher$/, "Becher"], [/^flaschen?$/, "Flasche"], [/^bunde?$/, "Bund"], [/^netze?$/, "Netz"], [/^(?:strauch|sträuche|sträucher|hand)$/, "Strauch"], [/^schalen?$/, "Schale"]];
  /** Was jemand über die Menge sagt: „10 Eier“ → { g: 550, stk: 55 }, „2 Dosen Mais“ → { g, stk: Dose, einh: "Dose" }, „halber Liter“ → { g: 500 }; ohne Menge null (28.12.2026) */
  function gezaehlt(text, key, gang, tabelle) {
    var t = String(text || "").toLowerCase().replace(/^(?:ein(?:en?)?\s+)?halbe[srn]?\s/, "halber ").replace(/\s+/g, " ").trim(), g = mengeText(t); if (g) return { g: abgetropft(key, g), genau: true };
    var w = t.match(/^([a-zäöüß]+|½)\s/); if (w && ZAHLWORT[w[1]]) t = ZAHLWORT[w[1]] + t.slice(w[1].length);
    var m = t.match(/^(?:ca\.?\s*)?(\d+\/\d+|\d+(?:[.,]\d+)?)(?![a-zäöüß]*\d)(er\b)?\s*(?:x\s+|×\s*)?([a-zäöüß]+)?/); if (!m) return null;
    if (/^\d[a-zäöüß]/.test(t) && !m[2] && !GEBINDE.some(function (x) { return x[0].test(m[3]); }) && !/^\d+x\s/.test(t)) return null; // „7up“ ist ein Name
    var n = m[1].indexOf("/") > 0 ? m[1].split("/")[0] / m[1].split("/")[1] : parseFloat(m[1].replace(",", ".")), u = m[3] || ""; if (!(n > 0)) return null;
    if (/^(?:kilo|kilogramm|liter|pfund|gramm|milliliter)$/.test(u)) return { g: Math.round(n * { kilo: 1000, kilogramm: 1000, liter: 1000, pfund: 500, gramm: 1, milliliter: 1 }[u]), genau: true };
    if (n > 99) return null; var b = GEBINDE.filter(function (x) { return x[0].test(u); })[0]; if (b) { var p = b[1] === "Strauch" && key === "banane" ? 600 : packung(key, gang); return { g: Math.round(n * p), stk: p, einh: b[1], genau: true }; }
    var s = stueckGramm(key, tabelle); if (s) return { g: Math.round(n * s), stk: s, genau: true }; var q = packung(key, gang); return n <= 20 ? { g: Math.round(n * q), stk: q, einh: "Packung", genau: true } : null;
  }
  var MEHRZAHL = { Dose: "Dosen", Glas: "Gläser", Packung: "Packungen", Flasche: "Flaschen", Netz: "Netze", Strauch: "Sträuche", Schale: "Schalen" };
  // Übliche Mengen zum Antippen auf der Einkaufsliste. Sonst: Stückzahl, wenn man die Ware einzeln nimmt, oder eine und zwei Packungen (28.12.2026)
  var UEBLICH = { banane: ["2", "3", "5", "1 Strauch"], champignon: ["250 g", "400 g", "500 g"], pilz: ["250 g", "400 g", "500 g"], ei: ["6", "10", "12"], kartoffel: ["1 kg", "2 kg", "2,5 kg"], tomate: ["3", "250 g", "500 g"], "möhre": ["3", "500 g", "1 kg"], zwiebel: ["3", "500 g", "1 kg"], milch: ["1 l", "2 l", "3 l"], hackfleisch: ["250 g", "400 g", "500 g"], apfel: ["3", "6", "1 kg"], spinat: ["125 g", "250 g", "500 g"], knoblauch: ["1 Netz"], traube: ["250 g", "500 g"], erdbeere: ["250 g", "500 g"], "hähnchenbrust": ["300 g", "400 g", "600 g"], mineralwasser: ["1,5 l", "9 l"] };
  function mengenVorschlag(key, gang, tabelle) {
    if (!key || istDauer(key, gang)) return []; if (UEBLICH[key]) return UEBLICH[key]; if (gang === "Obst & Gemüse" && stueckGramm(key, tabelle) >= 40) return ["1", "2", "3", "5"];
    var p = packung(key, gang), t = function (g) { return g >= 1000 ? String(g / 1000).replace(".", ",") + " kg" : g + " g"; }, fl = gang === "Getränke" || /(?:milch|drink|sahne|saft|joghurtdrink|kefir)$/.test(key), f = function (g) { return fl ? t(g).replace("kg", "l").replace(" g", " ml") : t(g); }; return [f(p), f(2 * p), f(3 * p)];
  }
  /** Menge in der Einheit, in der sie im Vorrat steht: „8 Stück“, „1½ Dosen“; ohne Stückzahl null */
  function stueckText(e, g) {
    if (!e || !e.genau || !e.stk) return null; var n = Math.round(g / e.stk * 4) / 4; if (!n) return null; var ganz = Math.floor(n), r = n - ganz, z = (ganz || (r ? "" : "0")) + ({ 0.25: "¼", 0.5: "½", 0.75: "¾" }[r] || "");
    return z + " " + (e.einh ? n > 1 ? MEHRZAHL[e.einh] || e.einh : e.einh : "Stück");
  }
  function packMenge(text, key, tabelle) {
    var t = String(text || "").trim(), g = mengeText(t), m; if (!g && (m = t.match(/^(\d{1,3})(?:er)?[\s-]*(?:stück|stk|st|eier|ei|eggs?|pieces?|pcs|x)?\.?(?:[\s-]*(?:packung|pack))?$/i)) && (tabelle && !/^\d+$/.test(t))) { var i = K.parseIngredientLine(m[1] + " " + anzeige(key)); g = i && i.key ? Math.round(K.zutatGramm(i, tabelle)) || null : null; }
    if (!g && /^\d{2,5}$/.test(t) && +t >= 50) g = +t; /* „10“ allein könnte Stück heißen */ if (!(g >= 5 && g <= 20000)) return null; return abgetropft(key, g);
  }
  function abgetropft(key, g) { return g && PACK[key] === 240 && g >= 350 && g <= 450 ? 240 : g; }
  var DROGERIE = /(spül|wasch|reiniger|toilettenp|küchenrolle|\bzahn(?!brasse)|shampoo|duschgel|seife(?!nkraut)|\bdeo\b|\bdeo[\s-]?(spray|roller|stick|dorant)|windel|müllb|alufolie|backpapier|frischhalte|taschent|batterie|\b(schnitt)?blumen(?!kohl)|rosen\b|kerze|zeitung|zeitschrift|zigaret|tabak|\bkatzen|\bhunde(?!rt)|servietten)/i; // nicht: Sonnenblumenöl, Blumenkohl, Löwenzahn, Zahnbrasse, Fideo
  // Putzmittel und Drogerie auf dem Bon (Jakob, 24.12.2026): Abkürzungen und Marken → üblicher Name. Reihenfolge zählt: Genaues zuerst.
  var HAUSHALT = [[/klopapier|toi(l|\.|letten|let)*[\s.-]*pap|toipa\b|\btopa\b/, "Toilettenpapier"], [/küchen(rolle|tüch|papier|krepp)|kü\.?[\s-]?rolle|\bzewa\b/, "Küchenrolle"], [/taschent(uch|üch)|\btempo\b/, "Taschentücher"], [/feuchttüch|feuchtes toil/, "Feuchttücher"], [/serviette/, "Servietten"],
    [/spül(masch\w*)?[\s.-]*tab|(maschinen|geschirr)[\s-]?tabs|\b(somat|finish)\b.*\btabs?\b|\btabs\b.*(all[\s-]?in|\bin 1\b)/, "Spülmaschinentabs"], [/klarspül/, "Klarspüler"], [/regenerier|spülmaschinensalz|spezialsalz/, "Spülmaschinensalz"], [/spül(schw|tuch|tüch|lapp|bürst)|topfreiniger|putzschw|schwamm(tuch|tüch)|schwämme\b/, "Spülschwämme"],
    [/weichspül|\blenor\b/, "Weichspüler"], [/waschm|vollwasch|colorwasch|feinwasch|wollwasch|waschpulver|\b(persil|ariel|spee|weißer riese)\b/, "Waschmittel"], [/spülm|spüli\b|handspül|geschirrspülm|\b(pril|fairy)\b/, "Spülmittel"], [/fleck(en)?(entf|salz|tuch|tüch)/, "Fleckenentferner"], [/entkalk/, "Entkalker"], [/rohrrein|abflussrein|abflussfrei/, "Rohrreiniger"],
    [/glasrein|fensterrein/, "Glasreiniger"], [/\bwc\b.*(rein|gel|stein|stick|tab|frisch)|wc-?rein|toilettenrein|\bwc[\s-]?ente\b/, "WC-Reiniger"], [/bad(ezimmer)?[\s.-]*rein/, "Badreiniger"], [/sche(ue|ü)rm/, "Scheuermilch"], [/essig(rein|essenz)/, null], [/allzweck|reiniger|\brein\.|\b(domestos|swiffer|meister proper|sagrotan|cillit)\b/, "Reiniger"],
    [/müll(b|s|t)|abfall(b|s)|bio-?beutel/, "Müllbeutel"], [/gefrierb|allzweckb/, "Gefrierbeutel"], [/frischhalt|klarsichtf/, "Frischhaltefolie"], [/alu(minium)?[\s.-]?fol/, "Alufolie"], [/backpap/, "Backpapier"], [/(putz|mikrofaser|boden|staub)[\s-]?(tuch|tüch|lapp)/, "Putztücher"], [/(haushalts|gummi|einmal)handsch/, "Haushaltshandschuhe"], [/staubsaugerb|staubb/, "Staubsaugerbeutel"],
    [/zahnbürst|zahnb\b/, "Zahnbürste"], [/zahnseid|interdental/, "Zahnseide"], [/mundsp|mundwass|\blisterine\b/, "Mundspülung"], [/zahn(p|c|g|w)|\b(elmex|aronal|colgate|meridol|sensodyne|blend-?a-?med|dentalux)\b/, "Zahnpasta"], [/shampoo|shamp\b|schampoo/, "Shampoo"], [/haarsp|pflegesp|conditioner|haarkur/, "Haarspülung"], [/haarspray|haargel|haarwachs|stylinggel/, "Haarstyling"],
    [/dusch|\bd-?gel\b/, "Duschgel"], [/seife(?!nkraut)|handwasch|waschlotion/, "Seife"], [/\bdeo(s|rant|spray|roller|stick|creme)?\b/, "Deo"], [/sonnen(creme|milch|spray|schutz|lotion)|aftersun/, "Sonnencreme"], [/handcreme|gesichtscreme|tagescreme|nachtcreme|bodylot|body lot|körperm|körperlot|reinigungsmilch|\bnivea\b/, "Creme"], [/lippenpfl|labello/, "Lippenpflege"],
    [/rasier|\bgillette\b/, "Rasierer"], [/tampon/, "Tampons"], [/slipeinl|damenbind|\bbinden\b|\balways\b/, "Binden"], [/windel|\bpampers\b/, "Windeln"], [/wattest(ä|a)b/, "Wattestäbchen"], [/wattep|\bwatte\b/, "Wattepads"], [/pflaster\b/, "Pflaster"], [/desinf/, "Desinfektionsmittel"], [/batterie/, "Batterien"], [/teelicht|kerze/, "Kerzen"], [/streichh/, "Streichhölzer"],
    [/katzenstr/, "Katzenstreu"], [/katzenf|\b(whiskas|felix|sheba)\b/, "Katzenfutter"], [/hundef|\bpedigree\b/, "Hundefutter"]];
  var KEIN_VORRAT = /(\b(schnitt)?blumen(?!kohl)|rosen\b|zeitung|zeitschrift|zigaret|tabak)/i;
  function haushalt(text) {
    var t = String(text || "").toLowerCase().replace(/ue/g, "ü").replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/weiss/g, "weiß");
    for (var i = 0; i < HAUSHALT.length; i++) if (HAUSHALT[i][0].test(t)) return HAUSHALT[i][1] ? { key: schluessel({ name: HAUSHALT[i][1] }), name: HAUSHALT[i][1], gang: "Drogerie & Haushalt", g: null, haushalt: true } : null;
    return null;
  }
  // Bons schreiben oft ohne Umlaute: RAEUCHERTOFU, SUESSKARTOFFELN, OLIVENOEL
  function umlaute(t) {
    return t.replace(/oel\b/gi, "öl").replace(/\b(ae)(?=pf|hr)/gi, "Ä").replace(/br(oe)t/gi, "bröt").replace(/\b(r|kn|h|k|m|br|w|s|gem|gew|t|f|b|kr|sch|gr|g|d|sp|st)(ae|oe|ue)(?=[a-z]{2})/gi, function (_, a, u) { return a + { ae: "ä", oe: "ö", ue: "ü" }[u.toLowerCase()]; })
      .replace(/süss/gi, "süß").replace(/gem(ue)se/gi, "gemüse").replace(/gew(ue)rz/gi, "gewürz").replace(/weiss/gi, "weiß").replace(/k(ae)se/gi, "käse").replace(/br(ue)he/gi, "brühe").replace(/p(ue)ree/gi, "püree").replace(/st(ae)rke/gi, "stärke").replace(/n(ue)sse/gi, "nüsse").replace(/m(ue)sli/gi, "müsli").replace(/gr(ue)n/gi, "grün").replace(/ger(ae)uch/gi, "geräuch").replace(/m(oe)hren/gi, "möhren").replace(/\b(soja|hafer|mandel|kokos|vollkorn|dinkel|weizen|roggen|reis|erdnuss|kräuter|tomaten)\s+(joghurt|milch|drink|nudeln|mehl|flocken|öl|butter|mus|quark|mark)\b/gi, function (_, a, b) { return a + b.toLowerCase(); });
  }
  /** Artikelname (Bon oder Produktname) → { key, name, gang, g } oder null, wenn kein bekanntes Lebensmittel. */
  var profil = null; function mitProfil(fn) { profil = fn; } // liefert [zentral Gelerntes, eigenes Profil]
  function artikel(text, tabelle) {
    var a = DROGERIE.test(String(text || "")) || !K.allgemein ? null : K.allgemein(umlaute(String(text || "")), profil ? profil() : []); if (!a) return artikelSuche(text, tabelle);
    var b = artikelSuche(a.name, tabelle), g = mengeText(text), name = a.name.charAt(0).toUpperCase() + a.name.slice(1); if (b && b.drogerie) b = null; if (!b && a.art === "hersteller") return artikelSuche(text, tabelle);
    // nur übernehmen, wenn die Suche wirklich diesen Begriff traf („Schokoriegel“ ist nicht „Riegel“)
    if (!b || (a.art !== "hersteller" && b.key !== schluessel({ name: a.name }))) b = { key: schluessel({ name: a.name }), name: name, gang: a.gang || (K.einkaufsGang ? K.einkaufsGang(a.name) : "Sonstiges") };
    b.g = g; if (a.gang) b.gang = a.gang; if (a.art !== "hersteller") { b.allgemein = b.name; b.name = produktName(text); } return b;
  }
  function produktName(t) { t = String(t || "").replace(/\b\d+(?:[.,]\d+)?\s*(x|kg|g|ml|l|cl|er|stk|stück)?\b\.?/gi, " ").replace(/\s+/g, " ").trim(); return t === t.toUpperCase() || t === t.toLowerCase() ? titel(t) : t; }
  /** Lebensmittel, das niemand kennt: trotzdem annehmen (Name = Schlüssel) */
  function eigenes(text, gang) { var n = produktName(text); return { key: schluessel({ name: n }), name: n, gang: gang || (K.einkaufsGang ? K.einkaufsGang(n) : "Sonstiges"), g: mengeText(text), eigen: true }; }
  function artikelSuche(text, tabelle) {
    var roh = umlaute(String(text || "").replace(/(\d{2,3}0)6(?=\s|$)/g, "$1g").replace(/\b(\d)\s?[kK]6(?=\s|$)/g, "$1kg").replace(/\b[Ii1l][Kk][Gg]\b/g, "1kg").replace(/\bt[o0]+m+\.\s*pass?\.?/i, "Tom.Pass.").replace(/\btofu\s+(ger(ä|ae)uchert|r(ä|ae)ucher)\w*/i, "Räuchertofu")), g = mengeText(roh);
    if (DROGERIE.test(roh)) return { drogerie: true };
    var n = roh.replace(/(\d+\s*[x×]\s*)?\d+(?:[.,]\d+)?\s*(kg|g|gr|ml|cl|l|liter|er|stk|stück|%)(?![a-zäöüß])\.?/gi, " ").replace(/\b\d+(?:[.,]\d+)?\b/g, " ").replace(/[*#_|]+/g, " ");
    var kurz = null; for (var a = 0; a < KURZ.length && !kurz; a++) if (KURZ[a][0].test(n)) kurz = KURZ[a][1];
    // zusammengesetzte Namen („Kokosmilch“, „Paprikapulver“) gehen vor der Abkürzung
    var kandidaten = [n.replace(MARKEN, " "), n].map(function (x) { return x.replace(/[^A-Za-zÄÖÜäöüßéèêàâ\s.'-]/g, " ").replace(/\s+/g, " ").trim(); });
    // „ZWIEBELN ROT“, „LINSEN ROT“, „CHAMPIGNONS BRAUN“: Farbe steht auf Bons hinten
    kandidaten.slice().forEach(function (x) { var m = x.match(/^(.*?)\s+(rot|braun|gelb|grün|gruen|weiß|weiss|schwarz)e?\b\.?(.*)$/i); if (m) kandidaten.unshift({ rot: "rote", braun: "braune", gelb: "gelbe", "grün": "grüne", gruen: "grüne", "weiß": "weiße", weiss: "weiße", schwarz: "schwarze" }[m[2].toLowerCase()] + " " + m[1], m[1]); });
    // „VEGANE BUTTER“ ist nicht Butter, wenn die Tabelle beides kennt
    if (tabelle && /\bvegan/i.test(n)) { var veg = ["vegane ", "veganer ", "veganes "].map(function (v) { return v + kandidaten[0].toLowerCase(); }).filter(function (v) { return tabelle[v]; })[0]; if (veg) return { key: schluessel(K.parseIngredientLine("100 g " + veg) || veg), name: titel(veg), gang: K.einkaufsGang ? K.einkaufsGang(veg) : "Sonstiges", g: g }; }
    if (tabelle && tabelle["getrocknete tomate"] && /\bgetr(\.|ocknete)\s*tom/i.test(n)) return { key: "getrocknete tomate", name: "Getrocknete Tomaten", gang: "Trockenware & Konserven", g: g };
    if (kurz) kandidaten.unshift(kurz);
    for (var genau = 1; genau >= 0; genau--) for (var c = 0; c < kandidaten.length; c++) { // erst genau bekannte Namen, dann ähnliche
      var t = titel(kandidaten[c]); if (t.replace(/[^a-zäöü]/gi, "").length < 3) continue;
      var w = t.split(" ");
      var formen = [t]; for (var l = w.length - 1; l >= 1; l--) for (var s = 0; s + l <= w.length; s++) formen.push(w.slice(s, s + l).join(" "));
      for (var f = 0; f < formen.length && f < 30; f++) {
        if (formen[f].replace(/[^a-zäöüß]/gi, "").length < 3) continue;
        var i = K.parseIngredientLine((/^(rote |gelbe |grüne )?paprika$/i.test(formen[f]) ? "1 " : "") + formen[f].replace(/\.$/, "")); if (!i) continue;
        if (genau && !(tabelle && tabelle[i.key]) && !(f === 0 && c === 0 && kurz)) continue;
        var bekannt = (tabelle && tabelle[i.key]) || K.vorratsSchluessel(i.key) || i.staple || i.nameOriginal || (f === 0 && c === 0 && kurz) || (tabelle && formen[f].length >= 5 && K.findNutrientEntry(i.key, tabelle) && i.aisle !== "Sonstiges");
        if (!bekannt) continue;
        if (/^(natur|bio|rot|mix)$/i.test(i.name)) continue;
        if (/^(kartoffel|tomate|süßkartoffel|paprika|paprikapulver)$/.test(i.key) && /chips|püree|stärke|salat\b|aufstrich|suppe|klöße|knödel|puffer/i.test(roh)) continue; // Verarbeitetes ist nicht das Gemüse
        i.raw = roh; if (/\b(dose|konserve|stückig|gehackt|geschält)/i.test(roh + " " + i.name)) i.unit = "Dose";
        var key = schluessel(i), gang = /(keks|kekse|riegel)$/i.test(i.name) ? "Süßes & Snacks" : /laugen|brezel|brötchen|croissant|baguette|ciabatta/i.test(i.name) ? "Brot & Backwaren" : i.aisle !== "Sonstiges" ? i.aisle : (K.einkaufsGang ? K.einkaufsGang(i.name) : "Sonstiges");
        var er = !g && key === "ei" && roh.match(/\b(\d{1,2})\s*(?:er|stk|stück|st)\b/i); if (er) g = packMenge(er[1] + " Stück", key, tabelle); // „EIER 10ER“
        g = abgetropft(key, g); // Dose: auf dem Bon steht das Füllgewicht, gerechnet wird abgetropft
        return { key: key, name: anzeige(key, i.name), gang: gang, g: g };
      }
    }
    return null;
  }
  /** Ganzer Bontext → { artikel: [{key,name,gang,g,anzahl,zeile}], unbekannt: [Zeilen], uebersprungen } */
  // Von welchem Laden ist der Bon? Kopf zuerst, dann der ganze Text; ein Lesefehler im Namen ist erlaubt.
  var LAEDEN = [["REWE", /\brewe\b/], ["EDEKA", /\b(edeka|e ?center|e ?neukauf|nah ?und ?gut|marktkauf)\b/], ["ALDI", /\baldi\b/], ["Lidl", /\blidl\b/], ["PENNY", /\bpenny\b/], ["Netto", /\bnetto (marken|markt|discount|city)|\bnetto[- ]online|^\W*netto\W*$/m], ["Kaufland", /\bkaufland\b/], ["dm", /\bdm[- ]?(drogerie|markt)|^\W*dm\W*$/m], ["Rossmann", /\brossmann\b/], ["denns BioMarkt", /\bdenn'?s\b|\bbiomarkt\b/], ["Alnatura", /\balnatura\b/], ["famila", /\bfamila\b/], ["tegut", /\btegut\b/], ["BUDNI", /\bbudni(kowsky)?\b/], ["Norma", /\bnorma\b/], ["GLOBUS", /\bglobus\b/], ["Bio Company", /\bbio ?company\b/], ["HIT", /\bhit[- ]?(markt|handelsgruppe)/], ["nahkauf", /\bnahkauf\b/], ["Müller", /\bmüller (gmbh|handels|drogerie|ltd)/], ["Combi", /\bcombi[- ]?(markt|verbraucher)/], ["Metro", /\bmetro (cash|deutschland)/]];
  function abstand1(a, b) { if (Math.abs(a.length - b.length) > 1) return false; var i = 0, j = 0, f = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (f++) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } } return f + (a.length - i) + (b.length - j) <= 1; }
  function ladenErkennen(text) {
    var t = String(text || "").toLowerCase(), kopf = t.split("\n").filter(function (z) { return z.trim(); }).slice(0, 7).join("\n");
    for (var r = 0; r < 2; r++) for (var i = 0; i < LAEDEN.length; i++) if (LAEDEN[i][1].test(r ? t : kopf)) return LAEDEN[i][0];
    var w = kopf.split(/[^a-zäöüß0-9]+/); for (i = 0; i < LAEDEN.length; i++) { var n = LAEDEN[i][0].toLowerCase(); if (n.length < 4 || / /.test(n) || n === "netto" || n === "norma") continue; if (w.some(function (x) { return x.length >= 4 && abstand1(x.replace(/0/g, "o").replace(/1/g, "l"), n); })) return LAEDEN[i][0]; }
    return "";
  }
  // Zweites Foto desselben Bons: Doppeltes aus der Überlappung nicht noch einmal zählen
  function bonDazu(a, b, gleich) { if (gleich && (a.stimmt || b.stimmt)) return a.stimmt ? a : b; /* gleiches Foto, Summe geht auf: diese Lesung ist vollständig */ var da = {}; a.artikel.forEach(function (x) { da[x.key] = 1; }); return { artikel: a.artikel.concat(b.artikel.filter(function (x) { return !da[x.key]; })), unbekannt: a.unbekannt.concat(b.unbekannt.filter(function (x) { return a.unbekannt.indexOf(x) === -1; })), kein: (a.kein || []).concat((b.kein || []).filter(function (x) { return (a.kein || []).indexOf(x) === -1; })), uebersprungen: a.uebersprungen + b.uebersprungen, laden: a.laden || b.laden, stimmt: null, liste: (a.liste || []).concat(b.liste || []) }; }
  // Einzeln verkauft (eine Avocado, drei Kiwis, ein Brötchen): Stückgewicht statt ganzer Packung; bei Netz-Ware entscheidet der Preis je Stück (Cent)
  function einzeln(a, je, tabelle) {
    if (/laugen|brezel|brötche|croissant/.test(a.key)) return je <= 120 ? packMenge("1 Stück", a.key, tabelle) || 80 : null;
    if (/^(avocado|mango|gurke|aubergine|kohlrabi|blumenkohl|brokkoli|ananas|granatapfel|kopfsalat|eisbergsalat|grapefruit)$/.test(a.key) || /\b(stück|stk)\b/i.test(a.zeile) || /^(kiwi|zitrone|limette|orange|paprika|zucchini)$/.test(a.key) && je <= 80) return packMenge("1 Stück", a.key, tabelle);
    return null;
  }
  /** Mehrere Lesungen eines Fotos → Text; siehe bon-kern.js */
  function bonVereinen(listen, tabelle) { return BK.vereinen(listen, function (n) { return !!(haushalt(n) || artikel(n, tabelle)); }); }
  var BK = null; function mitBon(b) { BK = b; return api; } // bon-kern.js: ordnet Mengen, Rabatte und Storno den richtigen Zeilen zu
  function bonLesen(text, tabelle, foto) {
    var g = BK ? BK.glaetten(text) : null, laden = ladenErkennen(text); if (g && g.posten.length) text = g.text; else g = null;
    var out = [], unbekannt = [], idx = {}, letzte = null, fertig = false, skip = 0;
    String(text || "").replace(/\r/g, "").split("\n").forEach(function (z) {
      z = z.replace(/\s+/g, " ").trim(); if (!z || fertig) return;
      if (foto) { // Lesefehler am Rand abschneiden: „: © BANANEN 6,32 A |“ → „BANANEN 6,32 A“
        z = z.replace(/^(?:[^A-Za-zÄÖÜäöüß0-9]+|[A-Za-zÄÖÜäöüß]{1,2}[.,:;]?\s+(?=[^\d]*[A-Za-zÄÖÜäöüß]{3}))+/, "").replace(/(\d{1,3}[.,]\s?\d{2})\s*([AB]\b)?(?!\s*(?:€|EUR|x|\*|\d)).{0,12}$/i, "$1 $2").trim();
        if (!z) return;
        if (!/\d[.,]\s?\d{2}/.test(z) && !BON_ENDE.test(z) && !/\bstk\b|^\W*eur\W*$/i.test(z) && !z.split(/\s+/).some(function (x) { return x.replace(/[^A-Za-zÄÖÜäöüß]/g, "").length >= 4; })) return;
      }
      if (/^\W*(eur|€|preis eur|eur\s+mwst)\W*$/i.test(z) && !fertig && out.length + unbekannt.length <= 6 && !out.some(function (x) { return x.preis; })) { out.length = 0; unbekannt.length = 0; idx = {}; letzte = null; return; } // Kopf des Bons endet mit „EUR“
      if (/^\d{5}\s+[A-ZÄÖÜ]/i.test(z) || /(straße|strasse|str\.|weg|platz|allee)\s*\d+/i.test(z)) return;
      if (BON_ENDE.test(z) && (out.length || unbekannt.length)) { fertig = !/^\W*zwischensumme/i.test(z); return; }
      // Folgezeile: „2 Stk x 0,99“, „0,532 kg x 2,99 EUR/kg“, „2 x 1,19“
      if (/\s-\d{1,3}[.,]\d{2}\s*(€|EUR)?\s*[A-F0-9]?\s?\*?$/i.test(z)) { skip++; return; } // Abzug, kein Artikel
      var folge = z.match(/^(\d+(?:[.,]\d+)?)\s*(stk\.?|st\.?|stück|kg|g)?\s*(?:[x×*]|à)\s*\d+[.,]\d{2}\b/i);
      if (folge) {
        var v = parseFloat(folge[1].replace(",", ".")); if (letzte) { if (/kg/i.test(folge[2] || "")) letzte.g = Math.round(v * 1000); else if (/^g$/i.test(folge[2] || "")) letzte.g = Math.round(v); else if (v >= 1 && v <= 30) letzte.anzahl = Math.round(v); } return;
      }
      var gewicht = z.match(/^(?:handeingabe\s*(?:e-bon)?\s*)?(\d+[.,]\d{3})\s*kg\b/i); if (gewicht) { if (letzte) letzte.g = Math.round(parseFloat(gewicht[1].replace(",", ".")) * 1000); return; }
      if (BON_KEIN.test(z) || /^\W*(eur|€)\W*$/i.test(z) || /^[-\d.,:\/\s€%*A-Fx=]+$/.test(z) || /\d{2}[.:]\d{2}[.:]\d{2,4}/.test(z)) { skip++; if (/pfand|leergut|rabatt/i.test(z)) letzte = null; return; }
      if (/^\W*\d[\s.]*[s5z][a-z0-9]{0,4}\s*[x×k]*\b[\s\d.,x×]*$/i.test(z)) { var st = z.match(/^\W*(\d)/); if (letzte && +st[1] > 1) letzte.anzahl = +st[1]; return; } // „2 Stk x 0,99“, auch schlecht gelesen
      var name = z.replace(/\s+-?\d{1,3}[.,:]{1,2}\s?\d{1,3}[.:,\s]*(€|EUR)?\s*[A-F0-9*]{0,3}\s*[A-F*]?$/i, "").replace(/\s+[AB]\s*\*?$/, "").trim();
      var anz = name.match(/^(\d{1,2})\s*[x×]\s+(?=\D)/i), n = 1; if (anz) { n = +anz[1]; name = name.slice(anz[0].length); }
      name = name.replace(/^\d{4,}\s+/, ""); if (name.replace(/[^A-Za-zÄÖÜäöüß]/g, "").length < 3) return;
      var gel = K.allgemein && profil ? K.allgemein(umlaute(name), profil()) : null, a = gel && gel.art === "gelernt" ? null : haushalt(name); a = a || artikel(name, tabelle);
      if (a && a.drogerie && !KEIN_VORRAT.test(name)) { a = eigenes(name, "Drogerie & Haushalt"); a.g = null; a.haushalt = true; }
      if (foto && a && !/\d[.,]\s?\d{2}/.test(z) && /^(ei|bier|knochen|rum)$/.test(a.key)) return;
      if (!a) { if (name.replace(/[^A-Za-zÄÖÜäöüß]/g, "").length > 4 && !/\sx$/i.test(name)) unbekannt.push(name); letzte = null; return; } if (a.drogerie) { skip++; letzte = null; return; }
      if (idx[a.key]) { var vor = idx[a.key]; if (vor.zeile !== name) { if (vor.allgemein) vor.name = vor.allgemein; if (!name.match(/^\W*$/) && vor.zeile.indexOf(name) < 0) vor.auch = (vor.auch || []).concat(name); } if (a.g && vor.g && a.g !== vor.g) { vor.g = vor.g * vor.anzahl + a.g * n; vor.anzahl = 1; } else { vor.anzahl += n; if (a.g) vor.g = a.g; } letzte = null; return; } // zwei Größen derselben Ware: zusammenzählen
      a.anzahl = n; a.zeile = name; if (/\d[.,]\s?\d{2}\s*(€|EUR)?\s*[A-F0-9*]{0,3}\s*[A-F*]?$/i.test(z)) a.preis = true; idx[a.key] = a; out.push(a); letzte = a;
    });
    if (g) out.forEach(function (a) {
      var alle = g.posten.filter(function (x) { return [a.zeile].concat(a.auch || []).some(function (n) { return x.name.indexOf(n) !== -1; }); });
      if (alle.length > 1 && alle.every(function (x) { return x.kg; })) { a.g = Math.round(alle.reduce(function (s, x) { return s + x.kg; }, 0) * 1000); a.anzahl = 1; return; } // zweimal gewogen: Gewichte zusammenzählen
      if (a.g || a.haushalt) return; var p = g.posten.filter(function (x) { return x.name.indexOf(a.zeile) !== -1 && !x.kg; })[0], s = p && einzeln(a, p.c / p.n, tabelle); if (s) { a.g = s; a.stueck = true; } });
    var kein = g && g.steuer ? unbekannt.filter(function (u) { return g.posten.some(function (p) { return p.st.toUpperCase() === g.steuer && p.name.indexOf(u) !== -1; }); }) : []; // voller Steuersatz: vermutlich kein Lebensmittel
    return { artikel: out, unbekannt: unbekannt.filter(function (u) { return kein.indexOf(u) === -1 && !(g && g.kopf.some(function (k) { return k.indexOf(u) !== -1; })); }), kein: kein, uebersprungen: skip, laden: laden, posten: g ? g.posten.reduce(function (n, p) { return n + p.n; }, 0) : null, zeilen: g ? g.posten.length : null, summe: g ? g.summe : null, stimmt: g ? g.stimmt : null, liste: g ? g.posten : [] };
  }

  // ------------------------------------------------------------------ Barcode (EAN-13, EAN-8, UPC-A) aus einem Graustufenbild – eigener kleiner Leser, keine fremde Bibliothek
  var L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
  var PAR = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
  function laufe(p) { var o = [], c = p[0], n = 0; for (var i = 0; i < p.length; i++) { if (p[i] === c) n++; else { o.push(n); c = p[i]; n = 1; } } o.push(n); return o; }
  var LL = L.map(laufe), GL = LL.map(function (x) { return x.slice().reverse(); });
  function ziffer(w, start, sets) { // w = Balkenbreiten, vier ab start
    var s = w[start] + w[start + 1] + w[start + 2] + w[start + 3], best = 9, zw = 9, r = null; if (!s) return null;
    sets.forEach(function (S2, si) { S2.forEach(function (m, d) { var f = 0; for (var i = 0; i < 4; i++) { var ab = Math.abs(w[start + i] / s * 7 - m[i]); f += ab; } if (f < best) { zw = best; best = f; r = { d: d, s: si }; } else if (f < zw) zw = f; }); });
    return best < 1.45 && zw - best > 0.08 ? r : null;
  }
  function pruefziffer(c) { var s = 0, a = c.split("").map(Number), n = a.length; for (var i = 0; i < n - 1; i++) s += a[i] * ((n - i) % 2 === 0 ? 3 : 1); return (10 - s % 10) % 10 === a[n - 1]; }
  function balken(zeile) { // adaptive Schwelle, Kantenposition auf Bruchteile genau
    var n = zeile.length, w = Math.max(12, Math.round(n / 24)), pre = new Float64Array(n + 1); for (var i = 0; i < n; i++) pre[i + 1] = pre[i] + zeile[i];
    var diff = new Float64Array(n); for (i = 0; i < n; i++) { var a = Math.max(0, i - w), b = Math.min(n, i + w + 1); diff[i] = zeile[i] - (pre[b] - pre[a]) / (b - a); }
    var out = [], pos = 0, dunkel = diff[0] < 0; for (i = 1; i < n; i++) { var d = diff[i] < 0; if (d !== dunkel) { var t = i - 1 + Math.abs(diff[i - 1]) / (Math.abs(diff[i - 1]) + Math.abs(diff[i]) + 1e-9); out.push({ w: t - pos, d: dunkel }); pos = t; dunkel = d; } } out.push({ w: n - pos, d: dunkel }); return out;
  }
  function zeileLesen(zeile) {
    var b = balken(zeile), w = b.map(function (x) { return x.w; });
    for (var i = 0; i + 42 < b.length; i++) {
      if (!b[i].d) continue; var m = (w[i] + w[i + 1] + w[i + 2]) / 3; if (m < 0.8 || Math.abs(w[i] - m) > m * 0.6 || Math.abs(w[i + 1] - m) > m * 0.6 || Math.abs(w[i + 2] - m) > m * 0.6) continue;
      if (i > 0 && w[i - 1] < m * 4) continue;
      var c = lesen13(b, w, i) || lesen8(b, w, i); if (c) return c;
    }
    return null;
  }
  function lesen13(b, w, i) {
    if (i + 58 >= b.length) return null; var p = i + 3, links = "", par = "";
    for (var k = 0; k < 6; k++, p += 4) { var z = ziffer(w, p, [LL, GL]); if (!z) return null; links += z.d; par += z.s ? "G" : "L"; }
    var erste = PAR.indexOf(par); if (erste < 0) return null; p += 5; var rechts = "";
    for (k = 0; k < 6; k++, p += 4) { z = ziffer(w, p, [LL]); if (!z) return null; rechts += z.d; }
    var c = erste + links + rechts; return pruefziffer(c) ? c : null;
  }
  function lesen8(b, w, i) {
    if (i + 42 >= b.length) return null; var p = i + 3, c = "", k, z;
    for (k = 0; k < 4; k++, p += 4) { z = ziffer(w, p, [LL]); if (!z) return null; c += z.d; } p += 5;
    for (k = 0; k < 4; k++, p += 4) { z = ziffer(w, p, [LL]); if (!z) return null; c += z.d; }
    var m = (w[i] + w[i + 1] + w[i + 2]) / 3; if (p + 3 < w.length && w[p + 3] < m * 4) return null; // Ruhezone rechts
    return pruefziffer(c) ? c : null;
  }
  /** grau: Uint8Array (Breite×Höhe). Liest in vielen Zeilen, Spalten und leicht schräg; verlangt zwei gleiche Lesungen. */
  function barcodeLesen(grau, breite, hoehe) {
    var stimmen = {}, sieger = null;
    var probe = function (x0, y0, x1, y1) {
      var len = Math.round(Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0))); if (len < 90) return false; var z = new Float64Array(len), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      for (var i = 0; i < len; i++) { var x = x0 + (x1 - x0) * i / len, y = y0 + (y1 - y0) * i / len, s = 0, c = 0; for (var q = -1; q <= 1; q++) { var X = Math.round(x + nx * q), Y = Math.round(y + ny * q); if (X >= 0 && Y >= 0 && X < breite && Y < hoehe) { s += grau[Y * breite + X]; c++; } } z[i] = c ? s / c : 255; }
      var code = zeileLesen(z) || zeileLesen(z.slice().reverse()); if (code) { stimmen[code] = (stimmen[code] || 0) + 1; if (stimmen[code] >= 2) { sieger = code; return true; } } return false;
    };
    var winkel = [0, 6, -6, 12, -12, 20, -20], n = 24, mitte = function (i) { return (i % 2 ? 1 : -1) * Math.ceil(i / 2) / n + 0.5; };
    for (var a = 0; a < winkel.length; a++) { var t = Math.tan(winkel[a] * Math.PI / 180);
      for (var i = 0; i < n; i++) { var y = mitte(i) * hoehe; if (probe(0, y - t * breite / 2, breite - 1, y + t * breite / 2)) return sieger; }
      for (i = 0; i < n; i++) { var x = mitte(i) * breite; if (probe(x - t * hoehe / 2, 0, x + t * hoehe / 2, hoehe - 1)) return sieger; } }
    return null;
  }
  /** Antwort von Open Food Facts → Artikel (oder null) */
  function produkt(j, tabelle) {
    var p = j && j.product; if (!p) return null; var namen = [p.generic_name_de, p.product_name_de, p.product_name, p.generic_name].filter(Boolean), g = null;
    if (p.product_quantity && /^(g|ml|)$/i.test(p.product_quantity_unit || "") && +p.product_quantity >= (p.product_quantity_unit ? 5 : 50)) g = Math.round(+p.product_quantity) || null; if (!g) g = mengeText(p.quantity);
    for (var i = 0; i < namen.length; i++) { var a = artikel(namen[i], tabelle); if (a && !a.drogerie) { a.g = g ? abgetropft(a.key, g) : a.g || packMenge(p.quantity, a.key, tabelle); a.produkt = p.product_name_de || p.product_name || namen[i]; return a; } }
    return namen.length ? { key: null, produkt: namen[0], g: g } : null;
  }

  var api = { VERSION: "0.1.0", gezaehlt: gezaehlt, mengenVorschlag: mengenVorschlag, stueckGramm: stueckGramm, stueckText: stueckText, mit: mit, schluessel: schluessel, anzeige: anzeige, packung: packung, haltbar: haltbar, istDauer: istDauer, rest: rest, stufe: stufe, reicht: reicht, kaufen: kaufen, kaufVon: kaufVon, setzen: setzen, kochen: kochen, zurueck: zurueck, umstellen: umstellen, monatsfrage: monatsfrage,
    artikel: artikel, eigenes: eigenes, haushalt: haushalt, mitProfil: mitProfil, mitBon: mitBon, bonVereinen: bonVereinen, personen: personen, schwund: schwund, lernen: lernen, tippQuote: tippQuote, tippMerken: tippMerken, vermutlichGekocht: vermutlichGekocht, bonLesen: bonLesen, bonDazu: bonDazu, ladenErkennen: ladenErkennen, mengeText: mengeText, packMenge: packMenge, abgetropft: abgetropft, barcodeLesen: barcodeLesen, pruefziffer: pruefziffer, produkt: produkt, PACK: PACK, TAGE: TAGE, RESERVE: RESERVE };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; try { mit(require("./rezept-kern.js")); } catch (e) { /* im Browser über mit() */ } }
  root.VorratKern = api; if (root.RezeptKern) mit(root.RezeptKern); if (root.BonKern) mitBon(root.BonKern);
})(typeof globalThis !== "undefined" ? globalThis : this);
