/** ZYKLUS-LISTE-FREMD: fremde Lebensmittelliste je Zyklusphase. NUR DIESE DATEI enthält sie.
 *  Quelle: PDF „Feed your inner cyclic nature“, Seite 19. Laut Jakob gekauft und die Nutzung erlaubt (30.12.2026).
 *
 *  BEI EINER BESCHWERDE: in der nächsten Zeile „an“ durch „aus“ ersetzen, bauen, veröffentlichen. Dann steht kein Eintrag der Liste mehr in der App.
 *  ZYKLUS-LISTE-SCHALTER: an
 *  Alternativ diese Datei löschen, das wirkt genauso. tools/build-app.js setzt dann „null“ ein. Kalender, Phasen und Löschen laufen weiter, alle Vorschläge und die Frage „Wie stark“ verschwinden.
 *  Achtung: In der Git-Geschichte bleibt sie sichtbar, und schon installierte Apps entfernen sie erst mit dem nächsten Öffnen im Netz. Prüfung mit und ohne Liste: node tools/zyklus-test.js
 *
 *  Nur Zuordnung zu den Zutatenschlüsseln der App (K.einkaufsSchluessel), keine fachliche Bewertung. Eintrag: { name, schluessel, muster?, ober?, alltag?, ungenau?, fehlt? }
 *    muster  = zusätzlich jeder Schlüssel, der darauf passt   ober = Oberbegriff: jeder Schlüssel zählt einzeln   alltag = steckt in fast jedem Rezept (Zwiebeln, Knoblauch, Zitronen) und zählt nicht
 *    ungenau = die App kennt nur etwas Allgemeineres   fehlt = kein Eintrag in den Tabellen der App */
(function (root) {
  "use strict";
  function e(name, schluessel, mehr) { var x = { name: name, schluessel: schluessel }; Object.keys(mehr || {}).forEach(function (k) { x[k] = mehr[k]; }); return x; }
  var ALLTAG = { alltag: true }, OBER = { ober: true }, OHNE = { fehlt: true };

  // ---- Bausteine
  var LINSEN = ["linse", "rote linse", "grüne linse", "braune linse", "schwarze linse", "belugalinse", "berglinse", "tellerlinse", "puy-linse"];
  var KIDNEY = ["kidneybohne"], KICHER = ["kichererbse"], ERBSEN = ["erbse", "tk-erbse", "schälerbse", "spalterbse"];
  var BOHNEN = ["bohne", "kidneybohne", "schwarze bohne", "weiße bohne", "butterbohne", "riesenbohne", "weiße riesenbohne", "limabohne", "ackerbohne", "dicke bohne", "borlottibohne", "wachtelbohne", "pintobohne", "cannellini-bohne", "mungbohne", "sojabohne"]; // ohne grüne Bohnen: im Kompass Gemüse
  var TOFU = ["tofu", "räuchertofu", "seidentofu", "fester tofu"];
  // Sojasoße und Miso sind Würzmittel und stehen bewusst nicht dabei
  var SOJA = TOFU.concat(["tempeh", "edamame", "sojabohne", "sojamilch", "sojajoghurt", "soja-skyr", "sojaschnetzel", "soja schnetzel", "sojahack", "veganes soja hack", "sojamehl", "sojasahne", "sojasahne light", "sojakochcreme", "soja cuisine"]);
  var HAFER = ["haferflocken", "haferflocke", "zarte haferflocken", "kernige haferflocken"];
  // Vollkorn wie die Gruppe „vollkorn“ in ausgewogen-kern.js, aber ohne Quinoa, Amaranth, Buchweizen (stehen in der Liste eigens oder gar nicht)
  var VOLLKORN = ["vollkornmehl", "roggenvollkornmehl", "vollkornbrot", "vollkornnudel", "vollkornreis", "naturreis", "wildreis", "grünker", "freekeh", "pumpernickel", "hafermehl", "haferkleie"], VK = { ober: true, muster: /vollkorn/ };
  var BLATT = ["spinat", "babyspinat", "blattspinat", "grünkohl", "schwarzkohl", "palmkohl", "cavolo nero", "mangold", "rucola", "feldsalat", "wirsing", "pak choi"]; // Gruppe „blatt“ des Kompasses ohne Brokkoli
  var SPINAT = ["spinat", "babyspinat", "blattspinat"], KAKAO = ["kakao", "kakaopulver", "rohkakao", "rohkakaopulver", "kakaonibs"], KAKAO_U = { ungenau: "App kennt nur Kakao, nicht Rohkakao" };
  var LEIN = ["leinsamen", "geschrotete leinsamen", "leinsamen geschrotet"], WALNUSS = ["walnuss", "walnusskerne", "walnusskern"], HANF = ["hanfsamen", "hanfherze"], SESAM = ["sesam", "schwarzer sesam", "sesamsamen"], KKERNE = ["kürbiskerne", "kürbiskern"], SKERNE = ["sonnenblumenkerne", "sonnenblumenkern"];
  var SPARGEL = ["spargel", "grüner spargel", "weißer spargel"], ALGENOEL = ["algenöl", "mikroalgenöl"];

  var PHASEN = {
    menstruation: [
      e("Rohkakao", KAKAO, KAKAO_U), e("Kidneybohnen", KIDNEY), e("Linsen", LINSEN), e("Kichererbsen", KICHER), e("Sojaprodukte", SOJA, OBER),
      e("Haferflocken", HAFER), e("Vollkorngetreide", VOLLKORN, VK), e("Kürbiskerne", KKERNE), e("Sonnenblumenkerne", SKERNE), e("Hanfsamen", HANF), e("Sesam", SESAM),
      e("Leinsamen", LEIN), e("Chiasamen", ["chiasamen"]), e("Walnüsse", WALNUSS), // steht im PDF doppelt
      e("Mikroalgen(-öle)", ALGENOEL.concat(["spirulina", "spirulinapulver", "chlorella"]), OHNE), e("Feldsalat", ["feldsalat"]), e("Grünkohl", ["grünkohl"]),
      e("Rote Beete", ["rote bete", "rote beete", "vorgekochte rote bete"]), e("Champignons", ["champignon"]), e("Austernpilze", ["austernpilze", "austernpilz"]), e("Shiitake", ["shiitake", "shiitakepilze", "shiitakepilz"]), e("Kräuterseitlinge", ["kräuterseitlinge", "kräuterseitling"])
    ],
    follikel: [
      e("Salate", ["salat", "eisbergsalat", "romanasalat", "römersalatherze", "salatherze", "minirömersalate", "salatherz", "kopfsalat", "blattsalat", "pflücksalat", "lollo rosso", "feldsalat", "rucola", "radicchio", "endivie", "endiviensalat"], OBER),
      e("Karotten", ["möhre"]), e("Zucchini", ["zucchini"]), e("Spargel", SPARGEL), e("Zitronen", ["zitrone", "bio-zitrone", "zitronensaft", "zitronenschale", "zitronenabrieb"], ALLTAG), e("Orangen", ["orange", "blutorange", "orangensaft", "orangenschale"]),
      e("Limonen", ["limette", "limettensaft", "limettenschale"]), e("Grapefruit", ["grapefruit"]), e("Brombeeren", ["brombeere"]), e("Heidelbeeren", ["heidelbeere", "blaubeere"]), e("Himbeeren", ["himbeere"]),
      e("Sprossen", ["sprosse", "mungbohnensprosse", "sojasprosse", "brokkolisprosse", "alfalfasprosse"]), e("Brokkoli", ["brokkoli"]), e("Tofu", TOFU), e("Tempeh", ["tempeh"]), e("Linsen", LINSEN), e("Bohnen", BOHNEN), e("Erbsen", ERBSEN), e("Kichererbsen", KICHER),
      e("Haferflocken", HAFER), e("Vollkorngetreide", VOLLKORN, VK), e("Kürbiskerne", KKERNE), e("Leinsamen", LEIN), e("Knoblauch", ["knoblauch"], ALLTAG), e("Zwiebeln", ["zwiebel", "rote zwiebel", "gemüsezwiebel", "weiße zwiebel", "schalotte", "frühlingszwiebel"], ALLTAG),
      e("Lauch", ["lauch"]), e("Chicoree", ["chicorée"]), e("Bananen", ["banane"]), e("Artischocken", ["artischocke", "artischockenherze"]), e("pflanzlicher Joghurt", ["pflanzlicher joghurt", "sojajoghurt", "soja-skyr", "veganer joghurt", "haferjoghurt", "mandeljoghurt"]),
      e("rohfermentiertes Sauerkraut", ["sauerkraut"], { ungenau: "App unterscheidet roh und pasteurisiert nicht" }), e("Kimchi", ["kimchi"]), e("Miso", ["miso", "misopaste", "weiße misopaste", "helle misopaste", "dunkle misopaste"]), e("Hopfen", [], OHNE),
      e("Anis", ["anis", "anissamen"], OHNE), e("Basilikum", ["basilikum", "thai-basilikum"]), e("Dill", ["dill"]), e("Ingwer", ["ingwer"]), e("Koriander", ["koriander", "koriandersamen", "korianderpulver"], { ungenau: "App trennt Blätter und gemahlene Samen nicht" }), e("Liebstöckel", ["liebstöckel"], OHNE), e("Salbei", ["salbei", "salbeiblätter"], OHNE)
    ],
    mitte: [
      e("Kreuzblütler wie Brokkoli(-sprossen)", ["brokkoli", "brokkolisprosse", "weißkohl", "rotkohl", "wirsing", "spitzkohl", "chinakohl", "pak choi", "grünkohl", "schwarzkohl", "palmkohl", "cavolo nero", "kohlrabi", "radiesche", "rettich", "daikon", "steckrübe"], OBER),
      e("Blumenkohl", ["blumenkohl"]), e("Meerrettich", ["meerrettich"]), e("Rosenkohl", ["rosenkohl"]), e("Rucola", ["rucola"]), e("Okraschoten", ["okra", "okraschote"]), e("Spargel", SPARGEL), e("Mangold", ["mangold"]), e("Chicoree", ["chicorée"]),
      e("Endiviensalat", ["endivie", "endiviensalat"]), e("Spinat", SPINAT), e("Lauch", ["lauch"]), e("Vollkorngetreide", VOLLKORN.concat(HAFER), VK), e("Quinoa", ["quinoa"]), e("Amaranth", ["amaranth"]), e("Tofu", TOFU), e("Tempeh", ["tempeh"]),
      e("Kidneybohnen", KIDNEY), e("Linsen", LINSEN), e("Kichererbsen", KICHER), e("Paprika", ["paprika", "rote paprika", "rote paprikaschote"]), e("Tomate", ["tomate", "cherrytomate", "cherry-tomate", "dosentomaten", "gehackte tomate", "gestückelte tomate", "stückige tomate", "passierte tomate"]), // ohne Tomatenmark
      e("Ananas", ["ananas"]), e("Mango", ["mango"]), e("Granatapfel", ["granatapfel", "granatapfelkerne"]), e("Walnüsse", WALNUSS), e("Leinsamen", LEIN), e("Hanfsamen", HANF), e("Mikroalgenöl", ALGENOEL, OHNE), e("Kürbiskerne", KKERNE)
    ],
    luteal: [
      e("Kartoffeln", ["kartoffel"]), e("Süßkartoffeln", ["süßkartoffel"]), e("Pastinake", ["pastinake"]), e("Kürbis", ["kürbis", "hokkaido", "butternutkürbis", "muskatkürbis", "kürbispüree"]),
      e("Vollkorn", VOLLKORN.concat(HAFER).filter(function (k) { return k !== "naturreis" && k !== "vollkornreis"; }), VK), e("Naturreis", ["naturreis", "vollkornreis"]), e("Hirse", ["hirse", "hirseflocke"]),
      e("Rohkakao", KAKAO, KAKAO_U), e("dunkelgrünes Blattgemüse", BLATT, OBER), e("Sesam bzw. Tahini", SESAM.concat(["tahin", "sesammus"])), e("Sonnenblumenkerne", SKERNE),
      e("Hülsenfrüchte", LINSEN.concat(KICHER, ERBSEN, BOHNEN, ["edamame"]), OBER), e("Äpfel", ["apfel"]), e("Birnen", ["birne"]), e("Flohsamenschalen", ["flohsamenschale", "flohsamen"], OHNE),
      e("Trockenfrüchte wie Datteln, Rosinen, Dörrpflaumen", ["dattel", "medjool-dattel", "entsteinte dattel", "rosine", "trockenpflaume", "trockenfrüchte"], { ober: true, ungenau: "getrocknete Feigen und Aprikosen haben denselben Schlüssel wie frische, deshalb nicht dabei" }),
      e("Walnüsse", WALNUSS), e("Hanfsamen", HANF), e("Chiasamen", ["chiasamen"]), e("Leinsamen", LEIN)
    ]
  };

  function sauber(k) { return String(k || "").toLowerCase().replace(/@.*$/, "").replace(/ getrocknet$/, ""); }
  function finden(liste, k) { return liste.filter(function (y) { return y.schluessel.indexOf(k) !== -1; })[0] || liste.filter(function (y) { return y.muster && y.muster.test(k); })[0]; }
  // „grüner apfel“, „handvoll babyspinat“: K.normName lässt manche Vorsätze stehen. Dann von links kürzen, bis ein Schlüssel passt. Nicht bei anderen Lebensmitteln
  var NICHT = /^(grüne[rsn]? bohne|vegane?|pflanzlich|eingelegte)|(ohne|statt|mit|ersatz)/;
  function stamm(k) { var t = k.split(" "); if (t.length < 2 || NICHT.test(k)) return k; for (var i = 0; i < t.length; i++) { var r = t.slice(i).join(" "); if (KENNT["=" + r]) return r; } return k; }
  var KENNT = {}; Object.keys(PHASEN).forEach(function (p) { PHASEN[p].forEach(function (x) { x.schluessel.forEach(function (k) { KENNT["=" + k] = 1; }); }); });
  /** zutatenschluessel: Liste von Schlüsseln (K.einkaufsSchluessel(i) für jede Zutat mit K.zaehltMit(i)).
   *  → { anzahl, namen, markant, markanteNamen }. Jede Zutat zählt höchstens einmal; mehrere Formen desselben Lebensmittels (Zitronensaft + Zitronenschale) auch nur einmal.
   *  markant = ohne Alltagszutaten wie Zwiebel und Knoblauch. */
  function passt(zutatenschluessel, phase) {
    var liste = PHASEN[phase], schon = {}, namen = [], markant = []; if (!liste) throw new Error("Unbekannte Phase: " + phase);
    (zutatenschluessel || []).map(function (k) { return stamm(sauber(k)); }).forEach(function (k) {
      var x = finden(liste, k); if (!x) return;
      var id = x.ober ? k : x.name; if (schon["=" + id]) return; schon["=" + id] = 1;
      namen.push(id); if (!x.alltag) markant.push(id);
    });
    return { anzahl: namen.length, namen: namen, markant: markant.length, markanteNamen: markant };
  }
  var api = { menstruation: PHASEN.menstruation, follikel: PHASEN.follikel, mitte: PHASEN.mitte, luteal: PHASEN.luteal, passt: passt };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ZyklusListe = api;
})(typeof window !== "undefined" ? window : this);
