/**
 * Vorratssatz-Kern (28.12.2026) – „zwei Liter Milch gekauft und das Chili gekocht“ wird zu einzelnen Posten für den Vorrat. Nur Rechnen: kein Mikrofon, kein Netz, kein Speicher.
 * lesen(satz, { K, V, MK, NW, woerter, rezepte }) → [{ art, name, key, g, menge, gehoert, sicher, rezepte }]   art = gekauft | gekocht | verbraucht | leer | da
 * Ablauf: Wörter und Zahlen → Stücke zwischen Komma, „und“ und Tätigkeit → jedes Stück bekommt seine Tätigkeit → erst dann wird gelesen, was darin steckt (Lebensmittel oder Gericht).
 * sicher = false heißt: nur vermutet, die App fragt nach. Lieber nachfragen oder weglassen als falsch buchen.
 */
(function (root) {
  "use strict";
  var HOECHSTENS = 1200, POSTEN = 60; // Zeichen je Satz, Posten je Satz: hält auch bei unsinnig langen Eingaben still
  function menge(liste) { var o = Object.create(null); liste.split(" ").forEach(function (w) { o[w] = 1; }); return o; }
  function gross(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ------------------------------------------------------------------ Wörter
  var BINDE = menge("und sowie plus oder & +"), PAUSE = menge("ich wir er sie es man du ihr mir uns mich sich dann danach anschließend außerdem ausserdem zusätzlich aber sondern stattdessen dafür dazu davon daraus damit darin später nachher zuerst erst zuletzt schließlich alles welche welchen welches was dass weil denn daraufhin heute gestern vorgestern morgens mittags abends nachmittags vormittags mittag abend früh nachmittag vormittag da hier wieder jemand niemand montag dienstag mittwoch donnerstag freitag samstag sonnabend sonntag hallo hey okay ok danke bitte");
  var HILF = menge("habe hab haben hat habt hast hatte hatten hattest ist sind war waren wurde wurden worden bin sein gewesen sei wird werden gibt");
  var FUELL = menge("der die das den dem des mein meine meinen meinem meiner unser unsere unseren unserem deren dessen auch ja schon mal halt eben so etwa circa ca ungefähr rund genau insgesamt äh ähm ehm öhm hm hmm mhm also eigentlich natürlich nochmal nochmals noch einmal jetzt nun gerade eben leider bereits sogar gleich nur bloß wohl vielleicht wirklich komplett vollständig jeweils extra zusammen gemeinsam selbst selber diese dieser dieses diesen diesem dies wie sehr ganz endlich schnell direkt lecker übrigens knapp gut gute guten guter gutes frische frischer frisches frischen frisch große großer großes großen grosse grossen kleine kleiner kleines kleinen neue neuer neues neuen leckere leckeres leckeren leckerer eigene eigenen selbstgemachte normale normalen bio");
  var VAGE = menge("paar einige einigen etwas bisschen bissel bisserl wenig wenige viel viele vielen mehrere mehreren genug reichlich massenhaft hälfte teil"), REST = menge("rest restliche restlichen restlicher restliches übrige übrigen letzte letzten letzter letztes ganze ganzen ganzer ganzes sämtliche sämtlichen gesamte gesamten");
  var NEIN = menge("nein nee ne nö quatsch korrektur vielmehr falsch moment stopp"), VERNEINT = menge("kein keine keinen keinem keiner keines keins nichts nie niemals ohne"), WOLLEN = menge("muss müssen musst müsste müssten will wollen wollte wollten möchte möchten soll sollen sollte sollten könnte könnten kann können würde würden darf dürfen lass lasst"), WENN = menge("wenn falls ob");
  var VOR = menge("bei beim im in ins am an auf zum zur für fürs nach vom von aus mit um vor seit über unter gegen durch wegen statt anstatt anstelle neben hinter per samt inklusive"), ZEIT = menge("woche wochen monat jahr tag tage tagen tages stunde stunden minute minuten uhr mal nacht wochenende male monate jahre sekunden");
  var LAGER = /^(kühlschrank|tiefkühl(er|schrank|fach|truhe)?|gefrier(fach|schrank|truhe|er)|vorrat|vorratsschrank|vorratskammer|keller|speisekammer|schrank|haus|regal)$/;
  // Dinge, die nie in den Vorrat gehören, auch wenn der Name danach klingt („Computer“ enthält „pute“)
  var KEIN = menge("computer kinder kind wäsche auto fahrrad hund katze euro cent geschenk geschenke zeitung schuhe schuh benzin haus tisch hausaufgaben hausaufgabe sport einkauf einkäufe einkaufen supermarkt laden markt wochenmarkt discounter bäcker bäckerei metzger metzgerei fleischer drogerie restaurant kantine urlaub mutter vater papa mama oma opa frau mann freund freundin freunde nachbar nachbarin nachbarn tochter sohn schwester bruder familie leute gäste besuch küche kühlschrank tonne müll biotonne regen kasse tasche tüte handy buch bücher stift pflanze pflanzen spiel film arbeit garten zettel rezept rezepte messer teller backofen ofen herd topf pfanne regal eimer leiter kleider kleidung klamotten hose jacke termin reise reifen lampe möbel sofa ding dinge sache sachen zeug kram essen trinken frühstück mittagessen abendessen abendbrot mittag abend snack imbiss vorrat liste einkaufsliste ahnung hunger durst lust zeit pause spaß angebot sonderangebot geld karte ordnung sauber montag dienstag mittwoch donnerstag freitag samstag sonntag januar februar märz april mai juni juli august september oktober november dezember lebensmittel zutaten zutat gericht gerichte kochen hallo danke bitte rewe edeka aldi lidl penny netto kaufland norma tegut alnatura rossmann dm budni famila globus müller denns bioladen großmarkt hofladen tankstelle kiosk stadt schule büro bahn bus zug yoga foto fotos video problem test foto alles nichts untertitel zuschauen video zdf ard kinderwagen eisenbahn fischernetz bierdeckel butterdose wassermann reste blumen strom schrank keller packung packungen boden fenster bett bad dusche toilette badezimmer wohnzimmer musik paket post brief spaziergang party geburtstag weihnachten ostern dank zuschauen zuschauer auftrag fernsehen redaktion copyright abonnieren ruhe schluss fertig");
  var FREMD = menge("euro cent uhr minute minuten stunde stunden sekunden person personen leute tag tage tagen woche wochen monat monate jahr jahre grad prozent kilometer meter kinder gäste freunde mann leuten kindern gästen freunden uhr stufe watt kalorien schritte mark dollar");
  var SORTE = /^(rot|grün|gelb|weiß|weiss|schwarz|braun|passiert|gehackt|stückig|geschält|getrocknet|geräuchert|gefroren|tiefgekühlt|vegan|vegetarisch|griechisch|sauer|saur|süß|gemahlen|gekörnt|laktosefrei|pflanzlich|glutenfrei|italienisch|körnig|dunkl|dunkel|hell|scharf|mild)(e|en|er|es|em)?$/;

  // ------------------------------------------------------------------ Tätigkeiten
  var TUN = {};
  function tun(art, liste, mehr) { liste.split(" ").forEach(function (w) { var o = { art: art }; if (mehr) for (var k in mehr) o[k] = mehr[k]; TUN[w] = o; }); }
  tun("gekauft", "gekauft eingekauft nachgekauft dazugekauft zugekauft besorgt geholt abgeholt nachgeholt mitgebracht mitgenommen gebracht geliefert bekommen gekriegt geshoppt geerntet gepflückt aufgefüllt nachgefüllt aufgestockt angeschafft reingeholt eingesammelt ergattert");
  tun("gekauft", "kaufte kauften holte holten besorgte besorgten brachte brachten", { vorn: 1 });
  tun("gekauft", "bestellt geschenkt", { vage: 1 });
  tun("gekocht", "gekocht gebacken zubereitet gebraten gegrillt gezaubert vorgekocht gebrutzelt geköchelt nachgekocht frittiert");
  tun("gekocht", "gemacht", { schwach: 1 });
  tun("gekocht", "gab kochte kochten backte backten", { vorn: 1 }); tun("gekocht", "machte machten", { vorn: 1, schwach: 1 }); tun("gekocht", "koche backe", { vorn: 1, vage: 1 });
  tun("verbraucht", "verbraucht benutzt verwendet genutzt gegessen getrunken genommen gebraucht verarbeitet verkocht verbacken gefuttert verspeist gefrühstückt genascht vernascht geknabbert reingetan verfüttert verschenkt verputzt gelöffelt verschüttet hergegeben entnommen rausgenommen", {});
  tun("verbraucht", "aß aßen trank tranken nahm nahmen verbrauchte verbrauchten benutzte benutzten", { vorn: 1 });
  ["gegessen", "getrunken", "gefuttert", "verspeist", "verputzt", "gefrühstückt", "aß", "aßen", "trank", "tranken"].forEach(function (w) { TUN[w].mund = 1; });
  tun("leer", "leer aufgebraucht leergemacht leergegessen leergetrunken aufgegessen ausgetrunken ausgegangen weggeworfen weggeschmissen entsorgt rausgeworfen verschimmelt verdorben vergammelt schimmelig weggekippt ausgekippt weggetan aussortiert vergriffen weg alle");
  tun("leer", "abgelaufen", { vage: 1 });
  tun("da", "da übrig vorhanden vorrätig übriggeblieben");
  tun("nix", "vergessen kaufen holen besorgen kochen backen einkaufen mitbringen nachkaufen machen fehlt fehlen brauchen brauche braucht brauch benötige benötigen benötigt bräuchte bräuchten essen trinken eingefroren aufgetaut geöffnet aufgemacht angebrochen verkauft gesucht gesehen gefunden geschnitten gewaschen geschnippelt eingeräumt ausgeräumt weggeräumt umgefüllt gestellt gelegt gelesen gespült geputzt geplant überlegt kaufe holt hole besorge probiert gekostet kostet kosteten gezählt aufgeschrieben notiert verwechselt gespielt gefahren gegangen gearbeitet geschlafen telefoniert repariert gewesen gegeben geschaut geguckt getroffen gesagt gefragt gemocht geschmeckt geputzt gegossen gefüttert schmeckt mag liebe lieben isst esse esst trinkt trinke kocht kauft");
  var LEITET = menge("brauchen brauche braucht brauch benötige benötigen fehlt fehlen bräuchte bräuchten kaufe hole besorge mag liebe lieben kostet isst esse esst trinkt trinke kocht kauft"), FERTIG = menge("wegwerfen wegschmeißen entsorgen"), TRENN = menge("ein auf mit weg leer aus nach ab ver be dazu übrig raus rein vor zu"), ZUSTAND = menge("ist sind war waren auch jetzt nun schon leider wieder bereits komplett ganz eben gerade mittlerweile inzwischen"), FAST = menge("fast beinahe bald halb ziemlich langsam nahezu demnächst");
  var EIGEN_GE = /^ge(räuchert|mahlen|hackt|rieben|trocknet|schält|mischt|kühlt|froren|salzen|zuckert|würzt|flügel|müse|tränk|bäck|würz|lee|meinsam|rade|nug|nau|stern|gen|samt|körnt|dämpft|röstet|schnitten|raspelt|würfelt|presst|schlagen)/;

  // ------------------------------------------------------------------ Zahlen
  var EINER = { null: 0, ein: 1, eine: 1, einen: 1, einem: 1, einer: 1, eines: 1, eins: 1, "'ne": 1, "'nen": 1, ne: 1, nen: 1, zwei: 2, zwo: 2, zweier: 2, drei: 3, vier: 4, "fünf": 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, "zwölf": 12, dreizehn: 13, vierzehn: 14, "fünfzehn": 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 };
  var ZEHNER = { zwanzig: 20, "dreißig": 30, dreissig: 30, vierzig: 40, "fünfzig": 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 }, BRUCH = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, halb: 0.5, halbe: 0.5, halben: 0.5, halber: 0.5, halbes: 0.5, viertel: 0.25, dreiviertel: 0.75, drittel: 1 / 3 };
  function zahlwort(w) { // „zweihundertfünfzig“, „fünfundzwanzig“, „zweieinhalb“, „anderthalb“ → Zahl oder null
    if (Object.prototype.hasOwnProperty.call(EINER, w)) return EINER[w]; if (Object.prototype.hasOwnProperty.call(ZEHNER, w)) return ZEHNER[w];
    if (w === "anderthalb" || w === "eineinhalb" || w === "einundhalb") return 1.5; if (w === "dutzend") return 12; if (w.length < 6 || w.length > 40) return null;
    var m, a, b; if ((m = /^(.+?)(?:und)?(?:ein)?halb$/.exec(w))) { a = hat(EINER, m[1]) ? EINER[m[1]] : null; return a ? a + 0.5 : null; }
    if ((m = /^(.*?)tausend(?:und)?(.*)$/.exec(w))) { a = m[1] ? zahlwort(m[1]) : 1; b = m[2] ? zahlwort(m[2]) : 0; return a == null || b == null ? null : a * 1000 + b; }
    if ((m = /^(.*?)hundert(?:und)?(.*)$/.exec(w))) { a = m[1] ? zahlwort(m[1]) : 1; b = m[2] ? zahlwort(m[2]) : 0; return a == null || b == null || a > 19 ? null : a * 100 + b; }
    if ((m = /^(.+?)und(.+)$/.exec(w)) && hat(ZEHNER, m[2]) && hat(EINER, m[1]) && EINER[m[1]] < 10 && EINER[m[1]] > 0) return ZEHNER[m[2]] + EINER[m[1]];
    return null;
  }
  // Einheit: gesprochen → [für den Rezept-Kern, Einzahl, Mehrzahl]
  var EINHEIT = {};
  [["kg", "kg", "kg", "kg kilo kilos kilogramm"], ["g", "g", "g", "g gr gramm gram"], ["l", "Liter", "Liter", "l liter litern ltr"], ["ml", "ml", "ml", "ml milliliter millilitern"], ["cl", "cl", "cl", "cl zentiliter"], ["Pfund", "Pfund", "Pfund", "pfund"], ["EL", "EL", "EL", "el esslöffel esslöffeln"], ["TL", "TL", "TL", "tl teelöffel teelöffeln"],
    ["Packung", "Packung", "Packungen", "packung packungen pck päckchen pack packen paket pakete schachtel schachteln karton kartons pckg päckle"], ["Tüte", "Tüte", "Tüten", "tüte tüten tütchen"], ["Beutel", "Beutel", "Beutel", "beutel beuteln"], ["Dose", "Dose", "Dosen", "dose dosen büchse büchsen"], ["Glas", "Glas", "Gläser", "glas gläser gläsern gläschen"], ["Flasche", "Flasche", "Flaschen", "flasche flaschen"], ["Becher", "Becher", "Becher", "becher bechern"], ["Bund", "Bund", "Bund", "bund bünde"], ["Netz", "Netz", "Netze", "netz netze"], ["Schale", "Schale", "Schalen", "schale schalen schälchen"],
    ["Stk", "Stück", "Stück", "stück stücke stk stücken stücker"], ["Scheibe", "Scheibe", "Scheiben", "scheibe scheiben"], ["Zehe", "Zehe", "Zehen", "zehe zehen"], ["Tasse", "Tasse", "Tassen", "tasse tassen"], ["Würfel", "Würfel", "Würfel", "würfel"], ["Kugel", "Kugel", "Kugeln", "kugel kugeln"], ["Stange", "Stange", "Stangen", "stange stangen"], ["Block", "Block", "Blöcke", "block blöcke"], ["Prise", "Prise", "Prisen", "prise prisen"], ["Handvoll", "Handvoll", "Handvoll", "handvoll"], ["Zweig", "Zweig", "Zweige", "zweig zweige stängel"], ["Kopf", "Kopf", "Köpfe", "kopf köpfe köpfen"], ["Knolle", "Knolle", "Knollen", "knolle knollen"],
    ["-", "Kasten", "Kästen", "kasten kästen kiste kisten träger"], ["-", "Sack", "Säcke", "sack säcke"], ["-", "Tafel", "Tafeln", "tafel tafeln"], ["-", "Riegel", "Riegel", "riegel"], ["-", "Laib", "Laibe", "laib laibe"], ["-", "Schuss", "Schuss", "schuss spritzer"], ["-", "Portion", "Portionen", "portion portionen"], ["-", "Topf", "Töpfe", "topf töpfe"], ["-", "Teller", "Teller", "teller"], ["-", "Blech", "Bleche", "blech bleche"], ["-", "Schüssel", "Schüsseln", "schüssel schüsseln"], ["-", "Pfanne", "Pfannen", "pfanne pfannen"], ["-", "Rolle", "Rollen", "rolle rollen"], ["-", "Tube", "Tuben", "tube tuben"], ["-", "Karaffe", "Karaffen", "karaffe kanne kannen"]
  ].forEach(function (e) { e[3].split(" ").forEach(function (w) { EINHEIT[w] = e; }); });
  function hat(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function einheit(k) { return hat(EINHEIT, k) ? EINHEIT[k] : null; }
  var GERICHT_EINHEIT = menge("Portion Topf Teller Blech Schüssel Pfanne"), GEBINDE = menge("Packung Tüte Beutel Dose Glas Flasche Becher Netz Schale Block Würfel Tube");

  // ------------------------------------------------------------------ Schritt 1: Wörter. { w, k, a, e } a/e = Stelle im Text; Zahl: n; Zeichen: z
  function teilen(text) {
    var roh = [], re = /\d+(?:[.,]\d+)*|[½¼¾⅓⅔]|'?[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[-’'][A-Za-zÀ-ÖØ-öø-ÿ]+)*|[.,!?;:\n+&\/×–]/g, m;
    while ((m = re.exec(text))) {
      var w = m[0], st = w.indexOf("-"); if (st > 0 && /^[a-zäöüß]/i.test(w) && zahlwort(w.slice(0, st).toLowerCase()) != null && !/er$/i.test(w.slice(0, st))) { w = w.slice(0, st); re.lastIndex = m.index + st + 1; } // „Zwei-Paprika“
      var t = { w: w, k: w.toLowerCase().replace(/’/g, "'"), a: m.index, e: m.index + w.length };
      if (/^\d/.test(w)) t.n = /^\d{1,3}(\.\d{3})+$/.test(w) ? +w.replace(/\./g, "") : parseFloat(w.replace(",", ".")); else if (/^[.,!?;:\n\/×–]$/.test(w)) t.z = w === "–" || w === "\n" ? "," : w;
      if (t.z === "." && roh.length && /^(ca|stk|pck|bzw|evtl|ggf|usw|z|b|kg|g|ml|l|gr|tk)$/.test(roh[roh.length - 1].k)) continue;
      roh.push(t);
    }
    // Zahlen zusammenziehen: „zwei hundert fünfzig“, „1 1/2“, „drei viertel“, „zwei Komma fünf“, „zwei ein halb“
    var aus = [], i = 0;
    function wert(x) { return !x || x.z ? null : x.n != null ? x.n : hat(BRUCH, x.k) ? BRUCH[x.k] : zahlwort(x.k); }
    while (i < roh.length) {
      var x = roh[i], v = x.k === "ne" && !(roh[i + 1] && !roh[i + 1].z && wert(roh[i + 1]) == null) ? null : wert(x), j = i + 1, y, u;
      if (v == null) { // „Zehnerpack“, „6er-Träger“, „zweimal“
        var p = /^([a-zäöüß]+?)er-?(pack|packung|träger|karton)$/.exec(x.k) || /^(doppel)-?(pack|packung)$/.exec(x.k), pm = /^([a-zäöüß]+)mal$/.exec(x.k); v = p ? p[1] === "doppel" ? 2 : zahlwort(p[1]) : pm ? zahlwort(pm[1]) : null;
        if (v != null && v > 1) { aus.push({ w: x.w, k: x.k, a: x.a, e: x.e, n: v, er: !!p }); i++; continue; } aus.push(x); i++; continue;
      }
      var artikel = /^(ein|eine|einen|einem|einer|eines|'?ne|'?nen)$/.test(x.k), z = { w: x.w, k: x.k, a: x.a, n: v, artikel: artikel };
      if (hat(BRUCH, x.k) && /^halb/.test(x.k) && roh[j] && /^(leer|voll|alle|dutzend|so|weg)$/.test(roh[j].k) && roh[j].k !== "dutzend") { aus.push({ w: x.w, k: "halb", a: x.a, e: x.e }); i++; continue; }
      for (var runde = 0; runde < 8 && roh[j]; runde++) {
        y = roh[j]; u = wert(y);
        if (y.z === "/" && roh[j + 1] && roh[j + 1].n && x.n != null && y.a === roh[j - 1].e) { var br = roh[j - 1].n / roh[j + 1].n; z.n = j - 1 > i ? z.n - roh[j - 1].n + br : br; j += 2; artikel = false; continue; }
        if (y.k === "komma" && roh[j + 1] && wert(roh[j + 1]) != null && wert(roh[j + 1]) < 100) { u = wert(roh[j + 1]); z.n += u / (u < 10 ? 10 : 100); j += 2; artikel = false; continue; }
        if (y.k === "und" && roh[j + 1]) { var q = wert(roh[j + 1]); if (z.n < 10 && z.n > 0 && hat(ZEHNER, roh[j + 1].k) || z.n >= 1 && z.n < 20 && /^(einhalb|halb)$/.test(roh[j + 1].k)) { z.n = hat(ZEHNER, roh[j + 1].k) ? z.n + q : z.n + 0.5; j += 2; artikel = false; continue; } break; }
        if (y.k === "einhalb" && z.n % 1 === 0) { z.n += 0.5; j++; artikel = false; continue; }
        if (y.k === "ein" && z.n >= 1 && z.n < 20 && !artikel && roh[j + 1] && roh[j + 1].k === "halb") { z.n += 0.5; j += 2; continue; }
        if (u == null) break;
        if (/^(hundert|tausend)$/.test(y.k)) break;
        if (artikel && !y.artikel && (hat(BRUCH, y.k) || y.k === "dutzend" || y.n == null && u >= 1 && !hat(EINER, y.k))) { z.n = u; j++; artikel = false; continue; } // „eine halbe“, „ein viertel“, „ein Dutzend“
        if (y.k === "dutzend") { z.n *= 12; j++; artikel = false; continue; }
        if (y.k === "viertel" && z.n === 3) { z.n = 0.75; j++; continue; }
        if (/^[½¼¾⅓⅔]$/.test(y.w) || y.n != null && y.n < 10 && roh[j + 1] && roh[j + 1].z === "/" && roh[j + 1].a === y.e && x.n != null) { z.n += u; j++; continue; }
        if (z.n >= 100 && z.n % 100 === 0 && u < 100 && y.n == null && u >= 10 && x.n == null) { z.n += u; j++; continue; } // „zweihundert fünfzig“
        break;
      }
      while (roh[j] && /^(hundert|tausend)$/.test(roh[j].k)) { z.n *= roh[j].k === "hundert" ? 100 : 1000; j++; artikel = false; if (roh[j] && !roh[j].z && roh[j].n == null && (u = wert(roh[j])) >= 10 && u < 100) { z.n += u; j++; } }
      z.artikel = artikel; z.e = roh[j - 1].e; z.w = text.slice(z.a, z.e);
      if (roh[j] && roh[j].k === "er" && z.n > 1 && x.n != null) { z.er = true; j++; if (roh[j] && /^(pack|packung|träger|karton)$/.test(roh[j].k)) j++; z.e = roh[j - 1].e; }
      aus.push(z); i = j;
    }
    // „ein gekauft“, „auf gebraucht“, „leer gemacht“, „kauft“ ohne „ge“: getrennt oder verhört Geschriebenes zusammenführen
    var fertig = [];
    for (i = 0; i < aus.length; i++) {
      var t0 = aus[i], t1 = aus[i + 1], ve = t1 && !t1.z && t0.k + t1.k;
      if (ve && (hat(TRENN, t0.k) || t0.artikel && t0.k === "ein") && hat(TUN, ve) || ve && t0.k === "leer" && /^(gemacht|gegessen|getrunken|geworden|gegangen)$/.test(t1.k)) { fertig.push({ w: text.slice(t0.a, t1.e), k: t0.k === "leer" ? "leer" : ve, a: t0.a, e: t1.e }); i++; continue; }
      if (t0.k === "hand" && t1 && t1.k === "voll") { fertig.push({ w: "Handvoll", k: "handvoll", a: t0.a, e: t1.e }); i++; continue; }
      fertig.push(t0);
    }
    return fertig;
  }

  // ------------------------------------------------------------------ Wortschatz: was die App kennt
  var MEHR = "Hack Hackfleisch Gehacktes Mett Cola Kaffee Espresso Tee Limo Limonade Eistee Apfelsaft Orangensaft Saft Multivitaminsaft Traubensaft Apfelschorle Sprudel Mineralwasser Wasser Bier Radler Wein Weißwein Rotwein Sekt Chips Kekse Gummibärchen Schokolade Schokoriegel Eis Pudding Cornflakes Müsli Toast Toastbrot Baguette Croissant Brötchen Brezeln Knäckebrot Zwieback Aufschnitt Wurst Leberwurst Salami Schinken Bratwurst Würstchen Käse Scheibenkäse Reibekäse Camembert Fisch Fischstäbchen Lachs Fleisch Rindfleisch Schweinefleisch Schnitzel Steak Hähnchen Hähnchenbrust Pommes Tiefkühlpizza Pizza Obst Gemüse Salat Kopfsalat Kräuter Basilikum Petersilie Schnittlauch Dill Koriander Minze Rosmarin Thymian Oregano Zimt Pfeffer Salz Currypulver Paprikapulver Curry Chili Honig Marmelade Nutella Senf Ketchup Mayonnaise Remoulade Apfelmus Buttermilch Kefir Margarine Kondensmilch Babybrei Popcorn Salzstangen Nüsse Studentenfutter Tomatensoße Bohnen Weintrauben Trauben Pfirsiche Nektarinen Melone Wassermelone Ingwer Knoblauch Radieschen Sellerie Lauch Porree Kohl Kürbis Lauchzwiebeln Rinderhack Hähnchenschenkel Putenschnitzel Essig Öl Mehl Zucker Brühe Hefe Backpulver Vanillezucker Tomaten Eier Milch Butter Quark Joghurt Skyr Sahne Schmand Tofu Aubergine Kapern Oliven Maultaschen Tortellini Kaugummi Bonbons Lasagneplatten Haferdrink Spinat Rucola".split(" ");
  var MARKE = { hack: "Hackfleisch", gehacktes: "Hackfleisch", hackfleich: "Hackfleisch", rinderhack: "Rinderhackfleisch", rinderhacks: "Rinderhackfleisch", porree: "Lauch", schlagsahne: "Sahne", sprudelwasser: "Mineralwasser", sprudel: "Mineralwasser", haferdrink: "Hafermilch", lauchzwiebel: "Frühlingszwiebeln", lauchzwiebeln: "Frühlingszwiebeln", chilis: "Chilischote", chillies: "Chilischote", chilischoten: "Chilischote", chilli: "Chili", tomatensauce: "Tomatensoße", möhrchen: "Möhren", brot: "Brot", brote: "Brot", broten: "Brot", brötchen: "Brötchen", eier: "Eier", ei: "Eier", ofenkartoffeln: "Kartoffeln", "rote beete": "Rote Bete", "rote beten": "Rote Bete", radischen: "Radieschen", nüße: "Nüsse", gurken: "Gurke", klopapier: "Toilettenpapier" };
  var VORSILBE = menge("hafer soja mandel kokos reis dinkel erbsen butter vollkorn weizen roggen toast tiefkühl schafs ziegen erdnuss apfel orangen tomaten kartoffel zitronen kräuter frisch hüttn hütten hack rind schweine"), TROPFEN = /^(milch|butter|drink|joghurt|jogurt|sahne|mehl|flocken|nudeln|brot|öl|saft|mark|soße|sauce|suppe|püree|käse|pizza|mus|essig|salat|schorle|creme|quark|fleisch)/;
  var GERICHT = /(suppe|eintopf|auflauf|pfanne|curry|gratin|risotto|lasagne|lasagna|pizza|pizzen|burger|kuchen|torte|muffins?|ragout|gulasch|bolognese|carbonara|püree|porridge|smoothie|knödel|klöße|waffeln?|pfannkuchen|pfannenkuchen|tarte|quiche|frikadellen?|buletten?|braten|spieße|rouladen?|plätzchen|chili|bowl|döner|sushi|paella|ratatouille|shakshuka|omelett|rührei|spiegeleier|spiegelei|milchreis|grießbrei|flammkuchen|kaiserschmarrn|salat|geschnetzeltes|stroganoff|tikka masala|dal|ramen|falafel|crumble|soße|sauce|brot|brötchen|kekse|spätzle|wraps?|tacos?|burritos?|quesadillas?|pfannengemüse|ofengemüse|schnitzel|nudeln)$/;
  // „Chili“ ist im Einkauf ein Gewürz, auf dem Teller ein Gericht. Was gekocht UND vorrätig sein kann, entscheidet die Tätigkeit
  var BEIDES = menge("chili curry");
  var SCHATZ = null;
  /** Einmal gebaut je Wortliste: Form → Name */
  function schatzBauen(o) {
    if (SCHATZ && SCHATZ.woerter === o.woerter && SCHATZ.NW === o.NW && SCHATZ.K === o.K && SCHATZ.rezepte === o.rezepte && SCHATZ.rn === (o.rezepte || []).length) return SCHATZ;
    var S = SCHATZ = { woerter: o.woerter, rezepte: o.rezepte, rn: (o.rezepte || []).length, NW: o.NW, K: o.K, form: Object.create(null), namen: [], memo: Object.create(null), hoer: Object.create(null), stk: Object.create(null), n: 0, h: 0 }, Z = o.NW && (o.NW.zutaten || o.NW) || {};
    function dazu(n) { n = String(n || "").replace(/@.*$/, "").trim(); var k = n.toLowerCase(); if (k.length < 2 || k.length > 40 || hat(KEIN, k) || /^[\d(]/.test(k)) return; n = gross(n); if (!S.form[k]) { S.form[k] = n; S.namen.push(n); } var kn = o.K.normName(n); if (kn && !S.form[kn]) S.form[kn] = n; }
    Object.keys(Z).forEach(dazu); Object.keys(o.K.PACK || {}).forEach(dazu); MEHR.forEach(dazu); (o.woerter || []).slice(0, 4000).forEach(dazu);
    delete S.form.rest; S.hoerliste = S.namen.slice(); (o.rezepte || []).slice(0, 2000).forEach(function (r) { String(r && r.titel || "").split(/[^A-Za-zÀ-ÿ]+/).forEach(function (w) { if (w.length > 5 && /^[A-ZÄÖÜ]/.test(w)) S.hoerliste.push(w); }); }); return S;
  }
  var VORN = /^(tief(kühl|gefrorene)|bio|mini|voll|vollkorn|frisch|ofen|wein|brat|back|schmelz|sauer|süß|bitter|edel|grill|koch|roh|land|bauern|haus|fertig|misch|mehrkorn|dreikorn|weiß|schwarz|grau|rot|grün|gelb|braun|schaf|schafs|ziegen|kuh|rinder|schweine|kalbs|puten|hähnchen|hühner|enten|lamm|wild|vanille|schoko|frucht|obst|gemüse|kinder|baby|sport|energie|multi(vitamin)?|kräuter|curry|soja|hafer|mandel|kokos|frischei|eier|fein|doppel|sandwich|scheiben|streu|reibe|hütten|körner|sonnenblumen|kürbiskern|leber|blut|tee|fleisch|jagd|gewürz|salz|essig|suppen|brüh|cocktail|kirsch|party|strauch|rispen|fleischer|drillings|speise|winter|sommer)$/;
  function vornKlar(v, S) { return VORN.test(v) || !!(S.form[v] || S.form[v + "e"] || S.form[v + "n"] || S.form[v + "en"] || S.form[v.replace(/(en|n|s)$/, "")]); } // „Erdbeerjoghurt“ ja, „Siskartoffel“ und „Fundbutter“ nur mit Nachfrage
  /** Name → { n: Name, w: 2 sicher | 1 wahrscheinlich } oder null */
  function kennt(name, o, S) { var r = nachsehen(name, o, S); return r && r.zus && o.gross && /^[a-zäöüß]/.test(name) ? null : r; } // „stressig“ endet auf „essig“: Zusammengesetztes nur, wenn großgeschrieben
  function nachsehen(name, o, S) {
    var k = name.toLowerCase(); if (k in S.memo) return S.memo[k]; if (S.neu-- <= 0) return S.form[k] ? { n: gross(name), w: 2 } : null; if (S.n++ > 4000) { S.memo = Object.create(null); S.n = 0; } var r = null;
    if (k.length >= 2 && k.length <= 40 && !hat(KEIN, k)) {
      if (hat(MARKE, k)) r = { n: MARKE[k], w: 2 };
      else if (S.form[k]) r = { n: gross(name), w: 2 };
      else {
        var kn = o.K.normName(gross(name)); if (kn && S.form[kn]) r = { n: S.form[schluessel(gross(name), o).key] ? gross(name) : S.form[kn], w: 2 }; // „Linzen“ kennt der Rezept-Kern, der Vorrat nicht
        if (!r && k.length > 4) { var enden = ["n", "s", "en", "e", "er"]; for (var i = 0; i < enden.length && !r; i++) if (k.slice(-enden[i].length) === enden[i]) { var kurz = k.slice(0, -enden[i].length); if (kurz.length > 2 && S.form[kurz]) r = { n: gross(name.slice(0, -enden[i].length)), w: 2 }; } }
        var hh = !r && o.V.haushalt && !/^(messer|teller|topf|rosen?|watte)$/.test(k) && o.V.haushalt(name); if (hh) r = { n: hh.name, w: 2 };
        if (!r && k.indexOf(" ") < 0 && k.length > 3) { var gang = o.K.einkaufsGang ? o.K.einkaufsGang(gross(name)) : "Sonstiges"; if (gang !== "Sonstiges" && gang !== "Drogerie & Haushalt") { var ganz = false; for (var c = 3; c <= k.length - 3 && !ganz; c++) { var hinten = k.slice(c); if (k.indexOf("-") < 0 && hinten.length > 3 && (S.form[hinten] || S.form[hinten.replace(/(en|n|s|e)$/, "")])) ganz = vornKlar(k.slice(0, c), S); } r = { n: gross(name), w: ganz ? 2 : 1, zus: 1 }; } }
      }
    }
    return S.memo[k] = r;
  }
  function verhoert(name, o, S) { // „Prokoli“ → { n: "Brokkoli", w } über den Klang; gemerkt, weil es das Teuerste ist
    var k = name.toLowerCase(); if (k in S.hoer) return S.hoer[k]; if (S.budget-- <= 0) return null; if (S.h++ > 3000) { S.hoer = Object.create(null); S.h = 0; }
    var r = null; if (k.length > 3 && k.length < 25 && o.MK && !hat(KEIN, k)) { var l = o.MK.verstehen(name, S.hoerliste).liste; if (l.length === 1 && l[0].gehoert.replace(/[^a-zäöüß]/gi, "").length >= k.length - 1) { var da = kennt(l[0].n, o, S), gleich = o.MK.klang(k) === o.MK.klang(l[0].n); if (l[0].w < 1 && l[0].w >= 0.66) r = { n: "", roh: l[0].n, w: 0 }; if (da && l[0].w < 1) da = { n: da.n, roh: l[0].n, w: l[0].w >= 0.9 || gleich && l[0].w >= 0.86 ? 2 : l[0].w >= (gleich ? 0.66 : 0.72) ? 1 : 0 }; if (da && da.w && da.roh) r = da; } }
    return S.hoer[k] = r;
  }

  var KLEBT = /^(kilo|gramm|liter|dosen?|becher|packung(?:en)?|flaschen?|gläser|tüten?|netz|stück|scheiben?|pfund|tafel)([a-zäöüß]{4,})$/;
  function loesen(tok, o, S) { // „Kilomehl“, „Dosenkichererbsen“: Einheit und Name getrennt
    var l = []; tok.forEach(function (t, i) { var st = t.z ? -1 : t.w.indexOf("-"), kg = st > 0 && kennt(t.w, o, S); if (st > 0 && t.n == null && !(kg && kg.w === 2) && !hat(TUN, t.k)) { t.w.split("-").reduce(function (a, w) { if (w) l.push({ w: w, k: w.toLowerCase(), a: a, e: a + w.length }); return a + w.length + 1; }, t.a); return; } // „Bio-Milch“
      var m = !t.z && t.n == null && KLEBT.exec(t.k), r; if (!m || kennt(t.w, o, S) && (kennt(t.w, o, S).w === 2 && !kennt(t.w, o, S).zus || !(tok[i - 1] && tok[i - 1].n != null)) || einheit(m[2])) return l.push(t); r = m[1].length; l.push({ w: t.w.slice(0, r), k: m[1], a: t.a, e: t.a + r }, { w: gross(t.w.slice(r)), k: m[2], a: t.a + r, e: t.e }); });
    // „mich“ mitten in einer Aufzählung ist fast immer verhörte „Milch“ – wird immer nachgefragt
    l.forEach(function (t, i) { if (t.k !== "mich") return; var v = l[i - 1], n = l[i + 1]; if (v && (v.z === "," || v.z === ":" || einheit(v.k) || v.k === "und") && (!n || n.z || n.k === "und" || hat(TUN, n.k))) { t.w = "Milch"; t.k = "milch"; t.vermutet = 1; } });
    return l;
  }

  // ------------------------------------------------------------------ Schritt 2: Stücke und Tätigkeiten
  function taetigkeit(k, o) {
    if (hat(TUN, k)) return TUN[k]; if (k.length < 5 || !/^(ge|ein|auf|be|ver|mit|weg|aus|nach|ab)/.test(k) || EIGEN_GE.test(k)) return null;
    if (/^(ge\w{3,}|\w+ge\w{3,})/.test(k) || /^(be|ver)/.test(k)) for (var v in TUN) if (v.length > 5 && /ge|^(be|ver)/.test(v) && TUN[v].art !== "nix" && Math.abs(v.length - k.length) < 2 && v[0] === k[0] && v.slice(-1) === k.slice(-1) && v.slice(0, 3) === k.slice(0, 3) && o.MK && o.MK.klang(v) === o.MK.klang(k)) return TUN[v]; // „gehohlt“, „gekaufft“
    if (!/^(ge|auf|ein|weg|aus|ab|vor|um|an|zu|mit)?ge[a-zäöüß]{3,}(t|en)$|^be[a-zäöüß]{3,}t$/.test(k)) return null;
    // verhört: „gekroft“, „bemutzt“ → die ähnlichste häufige Tätigkeit, aber nur mit Nachfrage
    var best = null; ["gekauft", "eingekauft", "geholt", "besorgt", "mitgebracht", "gekocht", "gebacken", "gemacht", "verbraucht", "benutzt", "gegessen", "getrunken", "weggeworfen", "aufgebraucht"].forEach(function (w) { var n = 1 - weite(k, w) / Math.max(k.length, w.length); if (n >= 0.7 && (!best || n > best.n)) best = { n: n, w: w }; });
    return best ? { art: TUN[best.w].art, vage: 1, schwach: TUN[best.w].schwach, mund: TUN[best.w].mund } : { art: "nix", fremd: 1 };
  }
  function weite(a, b) { var v = [], i, j, d, t; for (j = 0; j <= b.length; j++) v[j] = j; for (i = 1; i <= a.length; i++) { d = v[0]; v[0] = i; for (j = 1; j <= b.length; j++) { t = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } } return v[b.length]; }
  function nurMenge(c) { var z = false; for (var i = 0; i < c.t.length; i++) { var t = c.t[i]; if (t.n != null) z = true; else if (!einheit(t.k) && !hat(FUELL, t.k)) return false; } return z; }

  function gliedern(tok, o) { // → Sätze: [{ el: [{ typ, … }], frage, … }]
    var saetze = [], s = null, c = null, i;
    function neu() { s = { el: [], frage: false, noch: false, nochVorn: false, haben: false, hatte: false, ist: false, wollen: false, wenn: false, morgen: false, lager: false, auswaerts: false, erstes: "" }; c = null; saetze.push(s); }
    function zu() { c = null; }
    function el(x) { zu(); s.el.push(x); }
    neu();
    for (i = 0; i < tok.length; i++) {
      var t = tok[i], k = t.k, n = tok[i + 1], v = tok[i - 1], nk = n && !n.z ? n.k : "", vk = v && !v.z ? v.k : "";
      if (t.z) {
        if (t.z === "," || t.z === "/" || t.z === "×") { if (c) c.komma = true; zu(); if (t.z === ",") s.el.push({ typ: "komma" }); continue; }
        if (t.z === ":" && c && n && n.n != null) { zu(); s.el.push({ typ: "komma" }); continue; } // „Tomaten: 500 g“
        if (t.z === ":") { zu(); s.el.push({ typ: "doppel" }); continue; }
        s.frage = t.z === "?"; if (s.el.length) neu(); continue;
      }
      if (!s.erstes) s.erstes = k;
      if (t.n != null && !t.artikel) { stueck(t); continue; }
      if (t.artikel) { if (n && n.n != null && n.artikel) continue; stueck(t); continue; }
      if (hat(NEIN, k) || k === "doch" && nk === "nicht" || (k === "ich" || k === "besser") && /^(mein|meine|meinte|gesagt)$/.test(nk)) { if (k === "doch") { el({ typ: "zurueck" }); i++; } else { el({ typ: "nein" }); if (k === "ich" || k === "besser") i++; } continue; }
      if (k === "ach" || k === "doch" || k === "sorry" || k === "stimmt") { if (k === "stimmt" && nk === "nicht") { el({ typ: "nein" }); i++; } continue; }
      if (hat(BINDE, k)) { zu(); s.el.push({ typ: "und", oder: k === "oder" }); if (nk === "noch") i++; continue; }
      if (hat(WOLLEN, k)) { s.wollen = true; s.musste = false; el({ typ: "grenze" }); continue; } if (k === "musste" || k === "mussten") { s.wollen = true; s.musste = true; el({ typ: "grenze" }); continue; }
      if (hat(WENN, k)) { s.wenn = true; el({ typ: "grenze" }); continue; }
      if (k === "morgen" || k === "übermorgen") { if (k === "übermorgen" || !/^(heute|gestern)$/.test(vk)) s.morgen = true; el({ typ: "grenze" }); continue; }
      if (k === "nicht" || k === "nie" || k === "niemals") { if (nk === "nur") { i++; continue; } if (nk === "mehr") { el({ typ: "nichtmehr" }); i++; } else el({ typ: "nicht" }); continue; }
      if (k === "nichts") { el({ typ: "nichts", mehr: nk === "mehr" }); if (nk === "mehr") i++; continue; }
      if (hat(VERNEINT, k)) { zu(); if (k === "ohne") { stueck({ w: t.w, k: "ohne", a: t.a, e: t.e, vor: 1 }); continue; } var kc = { typ: "stueck", t: [], kein: true, a: t.a }; s.el.push(kc); c = kc; continue; }
      if (k === "mehr") { if (c && c.kein) c.mehr = true; continue; }
      if (k === "geworden" || k === "geblieben" || k === "gelassen") continue;
      if (k === "schlecht" && /^(geworden|gewesen)$/.test(nk)) { el({ typ: "tun", v: TUN.leer, ende: true }); i++; continue; }
      if (hat(FAST, k) || k === "neige") { s.fast = true; continue; }
      if (k === "einkaufen" || k === "einkauf" || k === "einkäufe" || k === "shoppen") { // „wir waren einkaufen“, „vom Einkauf“, aber nicht „ich muss einkaufen“
        if (s.wollen && !s.musste) el({ typ: "tun", v: TUN.kaufen }); else if (s.ist || /^(gegangen|gewesen|erledigt|gemacht)$/.test(nk) || /^(vom|beim|großer|der|den)$/.test(vk) || nk === "" || n && n.z === ":") { el({ typ: "tun", v: TUN.gekauft, leitet: true }); if (/^(gegangen|gewesen|erledigt|gemacht)$/.test(nk)) i++; } continue;
      }
      if (/^einkaufs(liste|zettel)$/.test(k) || k === "liste") { s.liste = true; continue; }
      if (k === "alle") { var ausrede = c && c.t.length && !c.t[c.t.length - 1].vor && (hat(ZUSTAND, vk) || !n || n.z || hat(BINDE, nk) || hat(HILF, nk)) || !c && hat(ZUSTAND, vk) && letztesStueck(s) && (/^(ist|war)$/.test(vk) || !n || n.z || hat(BINDE, nk) || hat(PAUSE, nk)) || (!n || n.z) && letztesStueck(s); if (ausrede) el({ typ: "tun", v: TUN.leer, ende: true }); else { stueck({ w: t.w, k: "alle", a: t.a, e: t.e, rest: 1 }); } continue; }
      if (k === "aus" && hat(ZUSTAND, vk) && (!n || n.z || hat(BINDE, nk) || hat(HILF, nk) || hat(PAUSE, nk))) { el({ typ: "tun", v: TUN.leer, ende: true }); continue; }
      if (k === "da" && !((!n || n.z || hat(BINDE, nk) || /^(aber|doch|nur)$/.test(nk)) && (s.noch || letztesStueck(s)))) { if (/^(ist|sind)$/.test(nk)) s.daIst = true; el({ typ: "grenze" }); continue; }
      if (hat(HILF, k)) { if (/^(ist|sind|war|waren|bin|gibt)$/.test(k)) { s.ist = true; if (/^(ist|sind)$/.test(k)) s.jetztIst = true; } else if (/^hatte/.test(k)) s.hatte = true; else if (/^hab|^hat$/.test(k)) s.haben = true; el({ typ: "grenze", hilf: true }); continue; }
      if (k === "noch") { s.noch = true; if (!s.el.length) s.nochVorn = true; if (nk === "mal") i++; continue; }
      if (/^(kauft|kocht)$/.test(k) && (!n || n.z) && letztesStueck(s)) { el({ typ: "tun", v: { art: k === "kauft" ? "gekauft" : "gekocht", vage: 1 }, ende: true }); continue; }
      if (/^(kauft|kocht)$/.test(k) && !s.el.length && /^(habe|haben|hab)$/.test(nk)) k = "ge" + k; // „Kauft habe ich …“: der Anfang ging verloren
      var ta = (t.w === k || hat(TUN, k)) && taetigkeit(k, o); if (ta && ta.fremd && !(!n || n.z || hat(BINDE, nk) || hat(HILF, nk))) ta = null;
      if (ta && /^[A-ZÄÖÜ]/.test(t.w) && ta.art === "nix" && /^(essen|trinken|liebe|mag)$/.test(k)) ta = null;
      if (ta && k === "verbraucht" && /^(ist|sind)$/.test(vk)) ta = TUN.leer; // „das Hack ist verbraucht“
      if (ta) { if (k === "gab" && /^(es|uns|mir)$/.test(nk)) i++; if (ta.vorn && nk === "ein") i++; el({ typ: "tun", v: hat(FERTIG, k) ? TUN.leer : ta, k: k, ende: !n || !!n.z, vorEs: vk === "es" }); if (LAGER.test(k)) s.lager = true; continue; }
      if (hat(FERTIG, k) && s.musste) { el({ typ: "tun", v: TUN.leer, ende: true }); continue; }
      if (hat(PAUSE, k)) { el({ typ: "grenze", aber: k === "aber" || k === "sondern" || k === "dafür" || k === "stattdessen" }); continue; }
      if (/^(letzte[nrs]?|nächste[nrs]?|vorige[nrs]?|jede[nrs]?)$/.test(k) && hat(ZEIT, nk)) { if (/^nächste/.test(k)) s.morgen = true; i++; el({ typ: "grenze" }); continue; }
      if (/^(restaurant|kantine|mensa|italiener|griechen|chinesen|imbiss|lieferdienst|café)$/.test(k)) s.auswaerts = true;
      if (LAGER.test(k)) s.lager = true;
      if (hat(FUELL, k)) { if (c) c.t.push({ w: t.w, k: k, a: t.a, e: t.e, fuell: 1 }); continue; }
      if (hat(REST, k)) { stueck({ w: t.w, k: k, a: t.a, e: t.e, rest: 1 }); continue; }
      if (hat(VAGE, k)) { stueck({ w: t.w, k: k, a: t.a, e: t.e, vage: 1 }); continue; }
      if (hat(VOR, k)) { stueck({ w: t.w, k: k, a: t.a, e: t.e, vor: 1 }); continue; }
      stueck(t);
    }
    function stueck(t) { if (!c) { c = { typ: "stueck", t: [], a: t.a }; s.el.push(c); } c.t.push(t); }
    function letztesStueck(s) { for (var j = s.el.length - 1; j >= 0; j--) { if (s.el[j].typ === "stueck") return s.el[j].t.length ? s.el[j] : null; if (s.el[j].typ === "tun") return null; } return null; }
    return saetze;
  }

  /** „zwei, nein drei Liter“: das Spätere gilt. Gibt true, wenn b in a aufgegangen ist */
  function verbessern(a, b, o, S) {
    if (nurMenge(a)) { a.weg = true; return false; }
    var neu = b.t.filter(function (t) { return !t.fuell; }), i;
    if (nurMenge(b)) { // nur die Menge war falsch
      for (i = a.t.length - 1; i >= 0; i--) if (a.t[i].n != null) { var u = a.t[i + 1] && einheit(a.t[i + 1].k); a.t.splice.apply(a.t, [i, u && neu.length > 1 ? 2 : 1].concat(neu)); return true; }
      for (i = a.t.length - 1; i > 0 && !kennt(a.t[i].w, o, S); i--); a.t.splice.apply(a.t, [i, 0].concat(neu)); return true;
    }
    var la = lebensmittel(a, o, S), lb = lebensmittel(b, o, S); if (!la.length || !lb.length) { if (!lb.length) return false; a.weg = true; return false; }
    var x = la[la.length - 1], y = lb[0]; if (y.q == null && x.q != null) { b.t.unshift.apply(b.t, a.t.slice(x.i0, x.iN)); } a.t = a.t.slice(0, x.i0); if (!a.t.length) a.weg = true; b.zweifel = b.zweifel || y.q != null && x.key !== y.key; return false;
  }

  function zuordnen(saetze, o, S) { // jedes Stück bekommt eine Art
    var alle = [], offenVorher = [], leitet = null, letzte = null, vorSatzTun = false;
    function gib(l, v, sicher) { l.forEach(function (c) { if (c.art) return; c.art = c.kein && v.art === "da" ? "leer" : v.art; c.v = v; if (!sicher || v.vage) c.zweifel = true; if (c.kein && v.art !== "da") c.weg = true; }); }
    saetze.forEach(function (s) {
      var offen = [], vorn = null, i, e, tunHier = false, nicht = false, nein = false, letztesC = alle[alle.length - 1] || null, letztesV = null, g = 0;
      s.auswaerts = s.auswaerts || false;
      var los = s.wenn || s.liste || s.frage && /^(hast|hat|habt|haben|ist|sind|gibt|was|wie|wo|wann|welche|welches|welcher|warum|wer|soll|sollen|kann|können|brauchen|muss|noch|war|waren)$/.test(s.erstes); if (los) { offenVorher = []; return; }
      for (i = 0; i < s.el.length; i++) {
        e = s.el[i];
        if (e.typ === "nein") { nein = true; continue; }
        if (e.typ === "zurueck") { if (letztesC) letztesC.weg = true; continue; }
        if (e.typ === "grenze") { g = i; if (e.aber) nicht = false; continue; }
        if (e.typ === "nicht") { // gehört zum nächsten Wort: Tätigkeit oder Lebensmittel; am Ende zum letzten
          var j = i + 1; while (s.el[j] && (s.el[j].typ === "grenze" && !s.el[j].aber)) j++; var f = s.el[j];
          if (f && f.typ === "tun") f.nicht = true; else if (f && f.typ === "stueck") nicht = true; else if (letztesC) letztesC.weg = true; continue;
        }
        if (e.typ === "nichtmehr") { var f2 = s.el[i + 1]; while (f2 && f2.typ === "grenze") f2 = s.el[s.el.indexOf(f2) + 1]; if (f2 && f2.typ === "tun" && f2.v.art === "da") f2.v = TUN.leer; else if (f2 && f2.typ === "tun") f2.nicht = true; else { gib(offen, TUN.leer, s.haben || s.ist); offen = []; } continue; }
        if (e.typ === "nichts") { if (e.mehr) { var f3 = s.el[i + 1]; if (f3 && f3.typ === "tun" && f3.v.art === "da") f3.v = TUN.leer; else if (!f3) { gib(offen, TUN.leer, true); offen = []; } } else nichts(s, i); continue; }
        if (e.typ === "stueck" && !e.kein && e.t[0] && (e.t[0].vor && !/^(mit|aus)$/.test(e.t[0].k) || e.t.every(function (t) { return t.fuell || t.vor || hat(KEIN, t.k); })) && !lebensmittel({ t: e.t.slice() }, o, S).length) { g = i; continue; } // „zum Abendessen“, „im Supermarkt“
        if (e.typ === "stueck" && !offen.length && !e.kein && s.el[i + 1] && s.el[i + 1].hilf && !e.t.some(function (t) { return t.n != null || einheit(t.k); }) && s.el.slice(i + 1).some(function (x) { return x.typ === "stueck"; }) && lebensmittel({ t: e.t.slice() }, o, S).every(function (x) { return x.unbekannt; })) { g = i; continue; } // „Anna hat Milch gekauft“
        if (e.typ === "stueck") {
          e.liste = !!(s.el[i - 1] && /^(komma|und)$/.test(s.el[i - 1].typ) || s.el[i + 1] && /^(komma|und)$/.test(s.el[i + 1].typ)); e.nachUnd = !!s.el[i - 1] && s.el[i - 1].typ === "und" && s.el[i - 2] === letztesC;
          e.auswaerts = s.auswaerts; if (s.frage) e.zweifel = true; if (nicht) { e.weg = true; }
          if (nein && letztesC && !letztesC.kein) { if (verbessern(letztesC, e, o, S)) { nein = false; continue; } if (letztesC.art && !e.art && letztesC.weg) { var nachTun = false; for (j = i + 1; s.el[j]; j++) if (s.el[j].typ === "tun") nachTun = true; if (!nachTun) { e.art = letztesC.art; e.v = letztesC.v; alle.push(e); letztesC = e; nein = false; continue; } } }
          else if (letztesC && s.el[i - 1] && (s.el[i - 1].typ === "komma" || s.el[i - 1].oder) && s.el[i - 2] === letztesC && nurMenge(letztesC) && e.t[0] && e.t[0].n != null && !nurMenge(e)) { letztesC.weg = true; e.zweifel = true; } // „zwei, drei Zwiebeln“
          else if (letztesC && nurMenge(e) && !(e.t.length === 1 && folgt(s, i)) && (offen[offen.length - 1] === letztesC && nurDazwischen(s, i, letztesC) || !offen.length && s.el[i - 1] && s.el[i - 1].typ === "tun" && s.el[i - 2] === letztesC) && !letztesC.t.some(function (t) { return t.n != null; })) { letztesC.t = letztesC.t.concat(e.t); continue; } // „Milch, zwei Liter“
          else if (letztesC && offen[offen.length - 1] === letztesC && s.el[i - 1].typ === "komma" && s.el[i - 2] === letztesC && nurMenge(letztesC) && letztesC.t.some(function (t) { return einheit(t.k); }) && !e.t.some(function (t) { return t.n != null; })) { letztesC.weg = true; e.t = letztesC.t.concat(e.t); e.zweifel = true; } // „ein Liter, Milch“
          else if (letztesC && letztesC.kein && s.el[i - 1] && s.el[i - 1].typ !== "grenze") e.zweifel = true;
          nein = false; if (e.kein && e.mehr) { var fo = s.el[i + 1]; if (!e.t.length && offen.length) { gib(offen, TUN.leer, true); offen = []; continue; } if (!(fo && fo.typ === "tun" && !/^(da|leer|nix)$/.test(fo.v.art))) { e.art = "leer"; e.v = TUN.leer; } }
          if (e.kein && !e.t.length) { if (offen.length) offen[offen.length - 1].kein = true; continue; }
          alle.push(e); letztesC = e; if (!e.art) offen.push(e); if (vorn) e.vorl = vorn; e.g = g; continue;
        }
        if (e.typ !== "tun") continue;
        var v = e.v, ziel; tunHier = true;
        if (nein && letztesV && !offen.length) { letztesV.ziele.forEach(function (c) { c.art = ""; }); gib(letztesV.ziele, v, true); nein = false; continue; } nein = false;
        if (s.fast && v.art === "leer") { v = { art: "da", vage: 1 }; s.fast = false; }
        if (v.art === "nix") {
          if (s.musste && /^(kaufen|holen|besorgen)$/.test(e.k)) v = { art: "gekauft", vage: 1 };
          else if (!offen.length && hat(LEITET, e.k)) { vorn = v; continue; } else { offen.forEach(function (c) { if (!(c.vorl && c.vorl.art !== "nix" && c.g < g)) { c.weg = true; } }); offen = offen.filter(function (c) { return !c.weg; }); s.wollen = false; continue; }
        }
        s.wollen = false; ziel = offen;
        if (e.leitet || !offen.length || v.vorn && s.el[i - 1] && s.el[i - 1].typ !== "stueck" && !(offen.length === 1 && !vorn) || offen[0].vorl && s.el[i + 1] && s.el[i + 1].hilf && s.el[i + 2]) { // Tätigkeit steht vorn und gilt für das Folgende
          if (offen.length) gib(offen, vorn || letzteArt() || TUN.gekauft, !!(vorn || e.leitet)); offen = []; if (e.nicht) v = TUN.vergessen; if (!e.ende || e.leitet) vorn = v; else if (offenVorher.length) { gib(offenVorher, v, true); offenVorher = []; }
          letzte = v; if (e.leitet || !hatStueckNach(s, i)) leitet = e.nicht ? null : v; continue;
        }
        if (vorn && vorn.art !== v.art) { var nah = offen.filter(function (c) { return c.g === g; }); ziel = nah.length < offen.length ? nah : offen.slice(-1); if (!ziel.length) ziel = offen.slice(-1); var restl = offen.filter(function (c) { return ziel.indexOf(c) < 0; }); gib(restl, vorn, true); }
        if (offenVorher.length) { gib(offenVorher, v, s.el[0].typ === "und"); offenVorher = []; }
        if (v.art === "da" && /^(ist|sind|haben|hast|habt|gibt)$/.test(s.erstes)) v = { art: "da", vage: 1 }; // „Ist noch Butter da“ kann eine Frage sein, deren Zeichen fehlt
        if (e.nicht) ziel.forEach(function (c) { c.weg = true; }); else gib(ziel, v, true); letztesV = { ziele: ziel }; letzte = v; leitet = null; offen = []; vorn = null;
      }
      function letzteArt() { return letzte && letzte.art !== "nix" ? letzte : null; }
      // Was am Satzende noch keine Tätigkeit hat
      if (!offen.length) { vorSatzTun = vorSatzTun || tunHier; return; }
      if (offenVorher.length && (tunHier || vorn)) { gib(offenVorher, TUN.gekauft, false); offenVorher = []; }
      if (vorn) { gib(offen, vorn, true); return; }
      if (s.wollen || s.morgen) { offen.forEach(function (c) { c.weg = true; }); return; }
      if (s.noch && (s.haben || s.ist || s.daIst || s.lager)) return gib(offen, TUN.da, !/^(haben|ist|sind|hast|hat)$/.test(s.erstes));
      if (s.lager && (s.haben || s.ist)) return gib(offen, TUN.da, false);
      if (s.fast) return gib(offen, { art: "da", vage: 1 }, false);
      if (tunHier) { var la = letzteArt(); if (la && la.art === "gekocht") offen.forEach(function (c) { c.nachKochen = true; }); return gib(offen, la || TUN.gekauft, !!la && la.art === "gekauft"); }
      if (s.nochVorn && !vorSatzTun && !leitet) return gib(offen, TUN.da, false);
      if (leitet) return gib(offen, leitet, true);
      if (s.haben && !s.hatte && !s.noch) { offen.forEach(function (c) { if (c.kein) { c.art = "leer"; c.v = TUN.leer; c.zweifel = true; } }); return gib(offen, TUN.da, false); }
      if (s.jetztIst && !s.haben && !s.hatte) { offen.forEach(function (c) { c.weg = true; }); return; } // „die Tomaten sind aus der Dose“ sagt nichts über den Bestand
      if (s.hatte) return gib(offen, TUN.gegessen, false);
      if (letzteArt()) { if (letzte.art === "gekocht") offen.forEach(function (c) { c.nachKochen = true; }); return gib(offen, letzte, s.el[0].typ === "und" && letzte.art === "gekauft"); }
      offenVorher = offenVorher.concat(offen);
    });
    offenVorher.forEach(function (c) { c.ohneTun = true; }); gib(offenVorher, TUN.gekauft, false); return alle;
    function folgt(s, i) { while (s.el[++i] && /^(komma|und)$/.test(s.el[i].typ)); return !!s.el[i] && (s.el[i].typ === "nein" || s.el[i].typ === "stueck"); }
    function nurDazwischen(s, i, c) { while (--i >= 0 && /^(komma|grenze)$/.test(s.el[i].typ)); return s.el[i] === c; }
    function hatStueckNach(s, i) { for (i++; s.el[i]; i++) if (s.el[i].typ === "stueck") return true; return false; }
    function nichts(s, i) { for (i++; s.el[i]; i++) { if (s.el[i].typ === "stueck") return; if (s.el[i].typ === "tun") { s.el[i].nicht = true; return; } } }
  }

  // ------------------------------------------------------------------ Schritt 3: Was steckt im Stück?
  function schluessel(n, o, u) { var p = o.K.parseIngredientLine("1 " + (u ? u + " " : "") + n); if (u) return { key: p && p.name ? o.V.schluessel(p) : o.V.schluessel({ name: n }), p: p }; return { key: p && p.name ? o.V.schluessel(p) : o.V.schluessel({ name: n }), p: p }; }
  /** Stück → [{ n, w: 2|1|0, q, u, vage, rest, i0, iN, i1, key, unbekannt }] */
  function lebensmittel(c, o, S) {
    var t = c.t.filter(function (x) { return !x.fuell; }), l = [], i = 0, q = null, u = null, a0 = -1, iN = 0, vage = false, rest = false, sorte = null, mitte = "", fremd = false, grossDa = o.gross; if (!c.gelesen) t = umdrehen(t); c.gelesen = true; c.t = t;
    function weg() { q = u = sorte = null; vage = false; a0 = -1; }
    function dazu(x, bis) { x.q = q; x.u = u; x.vage = vage; x.rest = rest; x.i0 = a0 >= 0 ? a0 : i; x.iN = a0 >= 0 && q != null ? iN : x.i0; x.i1 = bis; x.ein = q != null && t[x.i0] && t[x.i0].artikel; x.mit = mitte === "mit"; x.aus = mitte === "aus"; if (x.aus) mitte = ""; if (sorte) { x.sorte = sorte; } for (var z = x.i0; z < bis; z++) if (t[z].vermutet) x.w = Math.min(x.w, 1); var vorher = l[l.length - 1]; if (fremd || vorher && vorher.w < 2 && vorher.i1 === x.i0 && q == null) { x.w = Math.min(x.w, 1); fremd = false; } l.push(x); weg(); rest = false; }
    while (i < t.length && l.length < POSTEN) {
      var x = t[i], e = !x.vor && x.n == null && einheit(x.k);
      if (x.rest) { rest = true; if (a0 < 0) a0 = i; i++; continue; }
      if (x.vage) { vage = true; q = null; if (a0 < 0) a0 = i; i++; continue; }
      if (x.n != null) {
        var y = t[i + 1], z = t[i + 2]; if (a0 < 0) a0 = i;
        if (y && hat(FREMD, y.k)) { weg(); i += 2; continue; }
        if (y && (y.k === "mal" || y.k === "x" || y.k === "à" || y.k === "a")) { i += 2; if (t[i] && t[i].n != null) t[i] = { n: x.n * t[i].n, w: t[i].w, k: t[i].k, a: x.a, e: t[i].e }; else { q = x.n; iN = i; } continue; }
        if (q != null && u == null && !(l.length && y && einheit(y.k))) { q = q * x.n; } else if (q != null && u && l.length && l[l.length - 1].q == null) { l[l.length - 1].q = q; l[l.length - 1].u = u; q = x.n; u = null; a0 = i; } else if (q != null && u && GEBINDE[u[1]] && y && einheit(y.k)) { q = q * x.n; u = null; } else { q = x.n; u = null; }
        vage = false; i++; iN = i;
        if (z && y && einheit(y.k) && /^(g|kg|ml|l)$/.test(einheit(y.k)[0]) && einheit(z.k) && hat(GEBINDE, einheit(z.k)[1])) { u = einheit(y.k); i += 2; iN = i; } // „eine 500 Gramm Packung Nudeln“
        continue;
      }
      if (e && (q != null || vage || x.k.length > 2)) {
        if (u && hat(GEBINDE, u[1]) && /^(g|kg|ml|l)$/.test(e[0])) { i++; continue; } if (a0 < 0) a0 = i; if (q == null && !vage) { q = 1; x.still = true; c.still = true; } u = e; i++; iN = i;
        if (t[i] && /^(à|a|mit|von|zu)$/.test(t[i].k) && t[i + 1] && t[i + 1].n != null && t[i + 2] && einheit(t[i + 2].k)) { q *= t[i + 1].n; u = einheit(t[i + 2].k); i += 3; iN = i; } else if (t[i] && /^(mit|zu)$/.test(t[i].k) && t[i + 1] && t[i + 1].n > 1) { q *= t[i + 1].n; u = null; i += 2; iN = i; }
        continue;
      }
      if (x.vor) {
        if (x.k === "ohne" || /^(statt|anstatt|anstelle)$/.test(x.k)) { i = hinterNomen(i + 1); weg(); continue; }
        if (/^(mit|samt|inklusive)$/.test(x.k)) { mitte = "mit"; weg(); i++; continue; }
        if (x.k === "aus" && l.length && t[i + 1] && /^(dose|glas|packung|tüte|büchse)$/.test(t[i + 1].k)) { if (!l[l.length - 1].u && !/^(packung|tüte)$/.test(t[i + 1].k)) { l[l.length - 1].dose = einheit(t[i + 1].k); } i += 2; continue; }
        if (/^(von|vom|aus)$/.test(x.k)) { var f = fund(i + 1) || t[i + 1] && t[i + 1].n != null && { ok: 1 }; if (f) { mitte = x.k === "aus" ? "aus" : mitte; if (q == null) weg(); i++; continue; } }
        i = hinterNomen(i + 1); weg(); continue;
      }
      var r = fund(i), nr; if (r && r.w < 2 && r.l === 1 && a0 >= 0 && q != null && u == null && (nr = fund(i + 1)) && nr.w === 2) r = null; // „zwei Bäche Sahne“: verhörte Einheit, Menge unklar
      if (!r && a0 >= 0 && q != null && u == null && !SORTE.test(x.k) && (nr = nr || fund(i + 1)) && nr.w === 2) { var ue = klangEinheit(x.k); fremd = true; if (ue) { u = ue; iN = i + 1; } else q = null; i++; continue; }
      if (r) { var bis = i + r.l; dazu({ n: r.n, w: r.w, wort: r.wort }, bis); i = bis; continue; }
      if (SORTE.test(x.k)) { sorte = x.w; if (a0 < 0) a0 = i; i++; continue; }
      // unbekannt: nur Hauptwörter (oder wenn eine Menge davorsteht), nie Dinge, die kein Lebensmittel sind
      if (hat(KEIN, x.k) || hat(FREMD, x.k) || LAGER.test(x.k)) { weg(); i++; continue; }
      if (x.k.length > 2 && x.k.length < 30 && (grossDa && /^[A-ZÄÖÜ]/.test(x.w) || q != null || c.liste && t.length === 1 && x.k.length > 3) ) { var bis2 = i + 1; while (t[bis2] && t[bis2].n == null && !t[bis2].vor && !t[bis2].rest && !t[bis2].vage && bis2 < i + 3 && /^[A-ZÄÖÜ]/.test(t[bis2].w) && !hat(KEIN, t[bis2].k) && !fund(bis2)) bis2++; if (q == null && fund(bis2) && fund(bis2).w === 2) { if (a0 < 0) a0 = i; fremd = true; i = bis2; continue; } /* „Zien Eier“: Unverstandenes vor Bekanntem, wird mit angezeigt */ fremd = false; dazu({ n: gross(t.slice(i, bis2).map(function (y) { return y.w; }).join(" ")), w: 0, unbekannt: true }, bis2); i = bis2; fremd = !!fund(i); continue; }
      if (x.k.length > 3 && !/(e|en|er|es|em|lich|ig|isch)$/.test(x.k)) fremd = true; if (grossDa && /^[a-zäöüß]/.test(x.w)) { i++; continue; } weg(); i++;
    }
    if (rest && l.length && t[t.length - 1].rest) l[l.length - 1].rest = true; // „die Eier alle verbraucht“
    if (q != null && l.length && l[l.length - 1].q == null && !l[l.length - 1].vage) { l[l.length - 1].q = q; l[l.length - 1].u = u; } // „Milch zwei Liter“
    l.forEach(function (x) { if (x.dose) x.u = x.dose; var name = x.n; if (x.sorte && !x.unbekannt) { var mit = gross(x.sorte) + " "; name = mit + x.n; if (!S.form[schluessel(name, o).key]) { var schoen = mit + o.V.anzeige(schluessel(x.n, o).key, x.n); if (S.form[schluessel(schoen, o).key]) name = schoen; } } if (hat(MARKE, x.n.toLowerCase())) name = x.sorte ? gross(x.sorte) + " " + MARKE[x.n.toLowerCase()] : MARKE[x.n.toLowerCase()]; x.n = name; x.key = schluessel(name, o, x.u && /^(Dose|Glas)$/.test(x.u[0]) ? x.u[0] : "").key; });
    return l;
    function umdrehen(t) { // Einkaufszettel „Milch 2 Liter Eier 10 Stück“: Menge steht hinter dem Namen
      var n = t.filter(function (y) { return y.n != null; }).length, ende = t.length - 1; if (n < 2 || t[0].n != null || t.some(function (y) { return y.vor; }) || !(t[ende].n != null || einheit(t[ende].k) && t[ende - 1].n != null)) return t;
      var neu = [], namen = []; for (var j = 0; j < t.length; j++) { if (t[j].n == null) { namen.push(t[j]); continue; } neu.push(t[j]); if (t[j + 1] && einheit(t[j + 1].k)) neu.push(t[++j]); neu = neu.concat(namen); namen = []; } return neu.concat(namen);
    }
    function klangEinheit(k) { if (!o.MK || k.length < 4) return null; var p = o.klang(k); for (var w in EINHEIT) if (w.length > 3 && EINHEIT[w][0] !== "-" && w[0] === k[0] && Math.abs(w.length - k.length) < 2 && o.klang(w) === p) return EINHEIT[w]; return null; }
    function hinterNomen(j) { while (t[j]) { if (t[j].n != null && !t[j].artikel) { j++; continue; } var y = t[j]; if (y.n != null || y.rest || y.vage || grossDa && /^[a-zäöüß]/.test(y.w) && !hat(KEIN, y.k)) { j++; continue; } return j + 1; } return j; }
    function fund(j) { // längster Treffer: „rote Linsen“, „Hafer Milch“, „linzen Suppe“
      var best = null, n, teil, r; if (!t[j] || t[j].n != null || t[j].vor || t[j].rest || t[j].vage) return null;
      for (n = Math.min(4, t.length - j); n >= 1; n--) { teil = t.slice(j, j + n); if (teil.some(function (y) { return y.n != null || y.vor || y.rest || y.vage || y.w.length > 30; })) continue; r = kennt(teil.map(function (y) { return y.w; }).join(" "), o, S); if (r && r.w === 2) { return { n: r.n, w: 2, l: n, wort: teil.map(function (y) { return y.w; }).join(" ") }; } if (r && !best) best = { n: r.n, w: r.w, l: n };
        if (n > 1 && n < 4) { var zus = teil.map(function (y) { return y.k; }).join(""), rz = kennt(zus, o, S), alleEinzeln = teil.every(function (y) { var a = kennt(y.w, o, S); return a && a.w === 2; }); if (rz && !rz.zus && (rz.w === 2 || !kennt(teil[0].w, o, S)) && (!alleEinzeln || hat(VORSILBE, teil[0].k) && TROPFEN.test(teil[1].k) && !(teil[0].k === "butter" && /^[A-ZÄÖÜ]/.test(teil[1].w)))) return { n: rz.n, w: rz.w, l: n }; } }
      if (hat(KEIN, t[j].k) || einheit(t[j].k)) return best; if (best) { r = best.l === 1 ? verhoert(t[j].k, o, S) : null; return r && r.n ? { n: r.n, w: r.w, l: 1 } : best; } if (grossDa && /^[a-zäöüß]/.test(t[j].w) && !(t[j + 1] && /^[A-ZÄÖÜ]/.test(t[j + 1].w)) && t[j].w.length < 5) return null;
      if (SORTE.test(t[j].k)) return null;
      for (n = Math.min(3, t.length - j); n >= 1; n--) { teil = t.slice(j, j + n); if (teil.some(function (y, z) { return y.n != null || y.vor || y.rest || y.vage || einheit(y.k) || hat(KEIN, y.k) || z && kennt(y.w, o, S) && kennt(y.w, o, S).w === 2 && (n > 2 || teil[0].w.length < 3); })) continue; r = verhoert(teil.map(function (y) { return y.k; }).join(""), o, S); if (r && r.n && (n === 1 || r.w === 2 || teil[1].w === teil[1].k || !kennt(teil[0].w, o, S)) && (!best || r.w > best.w)) best = { n: r.n, w: n > 1 ? Math.min(r.w, 1) : r.w, l: n }; }
      if (best && grossDa && /^[a-zäöüß]/.test(t[j].w)) best.w = Math.min(best.w, 1); return best;
    }
  }
  function zahl(n) { var g = Math.floor(n + 1e-9), r = n - g, b = Math.abs(r - 0.5) < 0.001 ? "½" : Math.abs(r - 0.25) < 0.001 ? "¼" : Math.abs(r - 0.75) < 0.001 ? "¾" : ""; return b ? (g ? g : "") + b : r < 0.001 ? String(g) : String(Math.round(n * 100) / 100).replace(".", ","); }
  function mengeText(q, u) { if (u && q >= 1000 && (u[0] === "g" || u[0] === "ml")) { q /= 1000; u = EINHEIT[u[0] === "g" ? "kg" : "l"]; } return q == null ? "" : zahl(q) + " " + (u ? q > 1 ? u[2] : u[1] : "Stück"); }
  var TRINK = /(milch|saft|wasser|tee|kaffee|cola|limo|limonade|wein|bier|drink|schorle|sprudel|kakao|smoothie)$/;
  /** Gramm oder Milliliter; unsicher = üblich angenommen („zwei Milch“ = zwei Packungen) */
  function gewicht(x, art, o) {
    if (x.q == null) return { g: null }; var ohneGramm = !x.u && x.q >= 50; if (ohneGramm) x.u = EINHEIT.g; // „600 Lachs“: „Gramm“ ging beim Hören verloren
    var K = o.K, u = x.u, P = K.PACK || {}, pack = P[x.key], n = x.n.toLowerCase(), g = null, vermutet = ohneGramm, text = mengeText(x.q, u), stk = !u || u[0] === "Stk";
    if (u && u[1] === "Glas" && TRINK.test(n) && /^(verbraucht|leer|gekocht)$/.test(art)) return { g: Math.round(200 * x.q), text: text, vermutet: true };
    if (stk && /^(brot|vollkornbrot|toast|toastbrot|knoblauch)$/.test(x.key) && !(x.key === "knoblauch" && art !== "gekauft")) { g = x.key === "knoblauch" ? 50 * x.q : (pack || 500) * x.q; return { g: Math.round(g), text: text, vermutet: art !== "gekauft" || x.key === "knoblauch" }; }
    if (u && u[1] === "Laib") return { g: Math.round((pack || 500) * x.q), text: text }; if (u && u[1] === "Knolle" && x.key === "knoblauch") return { g: Math.round(50 * x.q), text: text }; if (u && u[1] === "Tafel" && /schoko/.test(n)) return { g: Math.round(100 * x.q), text: text };
    var eh = !u ? "" : u[0] === "-" ? null : u[0] === "Kopf" || u[0] === "Knolle" ? "Stk" : u[0] === "Tüte" || u[0] === "Beutel" ? "Pck" : u[0], z = String(Math.round(x.q * 1000) / 1000).replace(".", ",");
    if (eh != null) { var p = K.parseIngredientLine((eh === "Pfund" ? String(x.q * 500).replace(".", ",") + " g" : z + (eh ? " " + eh : "")) + " " + x.n); if (p && p.qty != null) g = K.zutatGramm(p, o.NW); }
    if (g == null && u && hat(GEBINDE, u[1]) && pack) g = pack * x.q; if (g == null && stk && pack && !x.ein) { g = pack * x.q; vermutet = true; } else if (g == null && stk && pack) { g = pack * x.q; vermutet = true; }
    if (g != null) { g = Math.round(g); if (!(g > 0)) g = null; if (g > 25000) vermutet = true; } return { g: g, text: text, vermutet: vermutet };
  }

  // ------------------------------------------------------------------ Gerichte und Rezepte
  var STUMM = menge("mit und in im an auf à a la al alla con sin the der die das den dem ein eine einen einem einer von vom aus zum zur nach art für ohne & i ohne");
  function stamm(w) { w = w.toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss").replace(/é|è/g, "e").replace(/[^a-z0-9]/g, "").replace(/sauce/g, "sosse").replace(/chilli/g, "chili"); return w.length > 4 ? w.replace(/(en|er|es|n|e|s)$/, "") : w; }
  function titelBauen(rezepte) { return (rezepte || []).slice(0, 5000).map(function (r) { var w = String(r && r.titel || "").slice(0, 200).split(/[\s,;:()\/–|-]+/).filter(function (x) { return x && !hat(STUMM, x.toLowerCase()); }), s = w.map(stamm).filter(Boolean), p = s.slice(); for (var i = 0; i + 1 < w.length; i++) p.push(stamm(w[i] + w[i + 1])); return { id: r.id, titel: r.titel, w: w, s: s, p: p }; }); }
  /** Wörter → [{ id, wert }], bester zuerst; genau = alle Wörter stehen im Titel */
  function rezeptSuche(woerter, o) {
    var T = o.titel || (o.titel = titelBauen(o.rezepte)), w = woerter.filter(function (x) { return !hat(STUMM, x.toLowerCase()); }).slice(0, 8), s = w.map(stamm), l = [], roher = woerter.join(" ").toLowerCase(); if (!w.length || !T.length) return { l: [], genau: false };
    var paare = [w.join("")]; [true, false].some(function (streng) {
      T.forEach(function (r, nr) {
        var sum = 0, voll = 0; s.forEach(function (x, i) { var b = 0; if (x.length < 2) return; r.p.forEach(function (y) { if (b === 1) return; if (x === y) b = 1; else if (x.length > 3 && y.length > x.length && y.slice(-x.length) === x) b = Math.max(b, 0.9); }); if (!b && !streng && o.MK && x.length > 3) { var kl = o.klang(w[i]); r.w.forEach(function (y) { if (Math.abs(y.length - w[i].length) < 3 && kl.length > 1 && o.klang(y) === kl) b = Math.max(b, 0.7); }); } sum += b; if (b) voll++; });
        if (voll < s.length && w.length > 1 && w.length < 4) { var ganz = stamm(paare[0]), kg = o.klang(paare[0]); if (r.p.indexOf(ganz) >= 0) { voll = s.length; sum = s.length; } else if (!streng && kg.length > 2 && r.w.some(function (y) { return o.klang(y) === kg; })) { voll = s.length; sum = s.length * 0.7; } }
        var anteil = voll / s.length; if (anteil === 1 || !streng && anteil >= 0.5 && s.length > 1 && sum / voll > 0.85 && r.s.length <= voll + 1) l.push({ id: r.id, titel: r.titel, voll: anteil === 1, teil: sum < s.length, wert: anteil * 10 + sum / s.length * 3 + s.length / Math.max(s.length, r.s.length) * 2 + (roher && String(r.titel).toLowerCase() === roher ? 5 : 0) - nr / 1e6, klang: !streng });
      }); return l.length;
    });
    l.sort(function (a, b) { return b.wert - a.wert; }); var gut = l.filter(function (x) { return x.voll; }); return { l: gut.length ? gut : l, genau: !!gut.length && !gut[0].klang && !gut[0].teil };
  }
  function istGericht(n, o) { var k = n.toLowerCase(); return !!(o.MK && o.MK.GERICHTE && hat(o.MK.GERICHTE, gross(n))) && !/^(Fleisch|Obst|Gemüse|Nüsse)$/.test(gross(n)) || GERICHT.test(k); }
  /** „Tomatensuppe“ ist klar, „Köpysuppe“ endet nur so */
  function klar(w, o, S) { var k = kennt(w, o, S), m; if (k && k.w === 2 && !k.zus || o.MK && o.MK.GERICHTE && hat(o.MK.GERICHTE, gross(w))) return true; m = GERICHT.exec(w.toLowerCase()); if (!m) return false; var vorn = w.slice(0, m.index); if (!vorn) return true; k = kennt(gross(vorn), o, S) || vorn.length > 3 && kennt(gross(vorn.replace(/(en|n|s|er)$/, "")), o, S); return !!k && k.w === 2; }
  function gerichte(c, o, S, sag) {
    var t = c.t.filter(function (x) { return !x.fuell; }), l = lebensmittel({ t: t.slice() }, o, S), i, voll = false;
    // „500 Gramm Nudeln gekocht“, „mit zwei Dosen Bohnen“, „aus drei Zucchini“ ist Verbrauch
    var weg = []; l.forEach(function (x, nr) { var mengeDa = x.q != null && !x.ein && !(x.u && hat(GERICHT_EINHEIT, x.u[1])) || x.q != null && x.u && !hat(GERICHT_EINHEIT, x.u[1]); if (x.unbekannt || !mengeDa) { if (x.aus && !x.unbekannt) weg.push([x, false]); return; } if (x.mit || x.aus) weg.push([x, false]); else if (!istGericht(x.n, o) || x.u && /^(g|kg|ml|l)$/.test(x.u[0])) weg.push([x, !rezeptSuche([x.n], o).genau]); });
    weg.forEach(function (p) { sag(p[0], "verbraucht", p[1] && !c.zweifel); }); var nutz = t.slice(); weg.forEach(function (p) { for (i = p[0].i0; i < p[0].i1; i++) nutz[i] = null; });
    // Übrig bleibt der Name des Gerichts; Menge nur, wenn sie zum Gericht gehört („zwei Portionen“)
    var teile = [[]], q = null, u = null; for (i = 0; i < nutz.length; i++) { var x = nutz[i]; if (!x) { if (teile[teile.length - 1].length) teile.push([]); continue; } if (x.n != null) { if (teile[teile.length - 1].length && !nutz[i - 1].vor) teile.push([]); if (nutz[i + 1] && hat(FREMD, nutz[i + 1].k)) { nutz[i + 1] = null; continue; } if (!x.artikel || nutz[i + 1] && einheit(nutz[i + 1].k)) q = x.n; continue; } if (einheit(x.k)) { u = einheit(x.k); continue; } if (x.rest || x.vage) continue; teile[teile.length - 1].push(x); }
    teile.forEach(function (tl) {
      while (tl.length && tl[0].vor && /^(zum|zur|für|fürs|bei|beim|im|in|am|an|nach|um|vor|seit|auf|ins|wegen|per|über|unter)$/.test(tl[0].k)) { var j = 1; while (tl[j] && o.gross && /^[a-zäöüß]/.test(tl[j].w)) j++; tl = tl.slice(j + 1); } // „zum Abendessen“, „in der Pfanne“
      while (tl.length && (tl[0].vor || tl[0].k === "mit")) tl = tl.slice(1); while (tl.length && tl[tl.length - 1].vor) tl = tl.slice(0, -1);
      for (var p = 1; p < tl.length; p++) if (/^(bei|beim|für|zum|am|um|im|nach|von|vom)$/.test(tl[p].k) && !rezeptSuche(tl.map(function (y) { return y.w; }), o).genau) { tl = tl.slice(0, p); break; }
      if (o.gross) while (tl.length && /^[a-zäöüß]/.test(tl[0].w) && !SORTE.test(tl[0].k) && !kennt(tl[0].w, o, S) && !istGericht(tl[0].w, o) && !rezeptSuche([tl[0].w], o).l.length) tl = tl.slice(1);
      if (!tl.length) return; var stuecke = [tl];
      if (tl.length > 1 && !tl.some(function (y, z) { return y.vor || z && /^(bolognese|carbonara|napoli|arrabbiata|arrabiata|stroganoff|alfredo|pesto|spezial|art)$/.test(y.k); }) && !rezeptSuche(tl.map(function (y) { return y.w; }), o).genau && tl.every(function (y) { var ky = kennt(y.w, o, S); return istGericht(y.w, o) || ky && ky.w === 2; }) && !kennt(tl.map(function (y) { return y.k; }).join(""), o, S)) stuecke = tl.map(function (y) { return [y]; }); // „Reis Salat“ ohne Komma
      stuecke.forEach(function (st) { gericht(st, stuecke.length === 1 ? q : null, u); }); q = u = null;
    });
    function gericht(st, q, u) {
      var w = st.map(function (y) { return y.w; }), n = gross(w.join(" ")), zusammen = gross(w.map(function (y) { return y.toLowerCase(); }).join("")), r = rezeptSuche(w, o), kennich = false, k = kennt(n, o, S) || w.length < 4 && kennt(zusammen, o, S), schlicht = !!k && !istGericht(n, o), alt = null;
      if (w.length === 1 && hat(KEIN, w[0].toLowerCase()) || w.every(function (y) { return hat(KEIN, y.toLowerCase()) || hat(STUMM, y.toLowerCase()); })) return;
      if (/^(kaffee|tee|espresso|cappuccino)$/i.test(n)) return sag({ n: n, w: 1, key: schluessel(n, o).key, q: q, u: u, von: st[0].a, bis: st[st.length - 1].e }, "verbraucht", false);
      if (!r.genau && o.MK && w.join("").length < 25 && (w.length > 1 && w.length < 4 || !r.l.length && !(k && k.w === 2 && !k.zus)) && !istGericht(w.length > 1 ? zusammen + "x" : "x", o)) { var vh = verhoert(w.join("").toLowerCase(), o, S), rv = vh && rezeptSuche([vh.roh], o); if (rv && rv.genau && !(r.l.length && r.l[0].voll && w.length === 1)) { r = rv; c.zweifel = true; n = vh.roh; w = [vh.roh]; } } // „Linseln Suppe“, „Köpysuppe“
      kennich = istGericht(n, o) || w.length > 1 && w.length < 4 && istGericht(zusammen, o) || w.some(function (y) { return istGericht(y, o) || !!kennt(y, o, S); });
      if (!r.l.length && !kennich) { alt = w.length < 4 && verhoert(w.join("").toLowerCase(), o, S); var ohr = !alt && o.MK && S.budget-- > 0 && o.MK.verstehen(w.join(" "), S.hoerliste).liste[0]; if (alt || ohr && ohr.w >= 0.72) { n = alt ? alt.roh : ohr.n; r = rezeptSuche([n], o); schlicht = !istGericht(n, o); } else if (c.v && (c.v.schwach || c.v.mund) || !st.some(function (y) { return y.w.length > 3 && (/^[A-ZÄÖÜ]/.test(y.w) || !o.gross); })) return; }
      if (w.length > 1 && w.length < 4 && !r.genau && kennt(zusammen, o, S) && !st.some(function (y) { return y.vor; })) n = kennt(zusammen, o, S).n; else if (r.l.length && r.l[0].klang && !kennich) n = r.l[0].titel;
      // Schlichte Zutat („Nudeln gekocht“) nur mit gleichnamigem Rezept sicher
      var gleich = r.l.length && stamm(String(r.l[0].titel)) === stamm(w.join("")); sag({ n: n, q: q, u: u && hat(GERICHT_EINHEIT, u[1]) ? u : u && q != null ? u : null, von: st[0].a, bis: st[st.length - 1].e, rezepte: r.l.slice(0, 50).map(function (y) { return y.id; }) }, "gekocht", r.genau && (!schlicht || gleich) || !alt && kennich && !schlicht && !r.l.length && w.every(function (y) { return hat(STUMM, y.toLowerCase()) || klar(y, o, S); }));
    }
  }

  // ------------------------------------------------------------------ Alles zusammen
  function lesen(satz, opt) {
    opt = opt || {}; if (!opt.K || !opt.V || typeof satz !== "string") return [];
    // Klammern wie <b> fallen weg, der Rest bleibt gewöhnlicher Text
    var text = satz.slice(0, HOECHSTENS).replace(/<[^<>]{0,200}>/g, function (m) { return new Array(m.length + 1).join(" "); }).replace(/[<>]/g, " "), aus = [], schon = {};
    if (!/[A-Za-zÀ-ÿ]/.test(text)) return [];
    var o = { K: opt.K, V: opt.V, MK: opt.MK, NW: opt.NW, woerter: opt.woerter, rezepte: opt.rezepte }, S = schatzBauen(o), kl = Object.create(null); S.neu = 120; S.budget = 24; // so viele neue Wörter und Klangvergleiche je Satz
    o.klang = function (w) { return w in kl ? kl[w] : kl[w] = opt.MK ? opt.MK.klang(w) : ""; };
    var tok; o.gross = /(^|[^.!?\s]\s+)[A-ZÄÖÜ][a-zäöüß]/.test(text.replace(/^\s*[A-ZÄÖÜ]/, "x")); // wird hier überhaupt groß geschrieben?
    tok = loesen(teilen(text), o, S);
    var stuecke = zuordnen(gliedern(tok, o), o, S); stuecke.forEach(function (c, nr) { // „Lachs mit Brokkoli und Kartoffeln“ ist ein Gericht
      var v = stuecke[nr - 1]; if (v && c.nachUnd && c.art === "gekocht" && v.t[0] && v.t[0].k === "aus" && c.t.length > 2) c.t = [v.t[0]].concat(c.t); // „aus zwei Zucchini und einer Aubergine eine Lasagne“
      if (!v || c.weg || v.weg || c.art !== "gekocht" || v.art !== "gekocht" || c.v !== v.v || !c.nachUnd || !v.t.some(function (t) { return t.k === "mit"; }) || c.t.some(function (t) { return t.n != null || t.vor || istGericht(t.w, o); }) || rezeptSuche(c.t.map(function (t) { return t.w; }), o).genau) return;
      c.t = v.t.concat([{ w: "und", k: "und", a: c.t[0].a, e: c.t[0].a, vor: 1 }], c.t); c.zweifel = c.zweifel || v.zweifel; v.weg = true;
    });
    stuecke.forEach(function (c) {
      if (c.nachKochen && !c.t.some(function (t) { return t.n != null || einheit(t.k); })) { c.nachKochen = false; c.zweifel = true; }
      if (c.weg || !c.art || c.art === "nix" || !c.t.length || aus.length >= POSTEN) return;
      function sag(x, art, sicher) {
        if (aus.length >= POSTEN) return; var t0 = c.t[x.i0], t1 = c.t[x.i1 - 1], g = art === "gekocht" ? { g: null, text: x.q != null ? mengeText(x.q, x.u) : "" } : gewicht(x, art, o), a = x.von != null ? x.von : t0 ? t0.a : 0, b = x.bis != null ? x.bis : t1 ? t1.e : a, name = art === "gekocht" ? x.n : x.w ? o.V.anzeige(x.key, x.n) : x.n;
        if (art !== "gekocht" && !x.key) return; if (g.vermutet) sicher = false; var p = { art: art, name: name, key: art === "gekocht" ? "" : x.key, g: g.g == null ? null : g.g, menge: x.q == null ? "" : g.text || "", gehoert: text.slice(Math.min(a, b), Math.max(a, b)).replace(/\s+/g, " ").trim(), sicher: !!sicher, rezepte: x.rezepte || [] };
        var id = art + "|" + (p.key || p.name.toLowerCase()) + "|" + p.g + "|" + p.menge; if (schon[id]) return; schon[id] = 1; aus.push(p);
      }
      if (c.art === "gekocht" && !c.nachKochen) { if (!c.auswaerts) gerichte(c, o, S, function (x, art, sicher) { sag(x, art, sicher && !c.zweifel); }); return; }
      var l = lebensmittel(c, o, S);
      if (c.v && c.v.mund && c.auswaerts) return;
      // Gegessenes Gericht („Linsensuppe gegessen“) steht nicht im Vorrat: als gekocht fragen
      if (c.art === "verbraucht" && c.v && c.v.mund && l.length) { var eins = l[0], nw = c.t.filter(function (t) { return t.n == null && !einheit(t.k) && !t.rest && !t.vage; }), nn = nw.map(function (t) { return t.w; }), Z = o.NW && (o.NW.zutaten || o.NW) || {}; if (nn.length && !(eins.u && /^(g|kg|ml|l)$/.test(eins.u[0])) && !Z[eins.key] && !(o.K.PACK || {})[eins.key] && (hat(BEIDES, eins.n.toLowerCase()) || nn.some(function (y) { return istGericht(y, o); }) && !/(brot|brötchen|kekse|wurst)$/i.test(nn.join("")) || rezeptSuche(nn, o).genau && eins.w < 2)) { gerichte(c, o, S, function (x, art) { sag(x, art, false); }); return; } }
      l.forEach(function (x) {
        var art = c.art, sicher = x.w === 2 && !c.zweifel && !(art !== "gekauft" && x.q == null && hat(BEIDES, x.key)); if (c.nachKochen) { if (x.q == null) { if (x.unbekannt) return; return sag({ n: x.n, i0: x.i0, i1: x.i1, rezepte: rezeptSuche([x.n], o).l.map(function (y) { return y.id; }) }, "gekocht", false); } art = "verbraucht"; sicher = false; }
        if (x.unbekannt) { if (c.ohneTun && x.q == null || art !== "gekauft" && x.q == null && art !== "leer" && art !== "da" || x.mit) return; sicher = false; if (x.q == null && c.t.length > 3 && c.art !== "gekauft") return; }
        if (x.mit && x.q == null && c.art !== "verbraucht") return; // „Joghurt mit Erdbeeren gekauft“ ist ein Ding
        if (art === "leer") { if (x.q != null && !x.rest && !(c.still && x.q === 1 && !x.ein)) art = "verbraucht"; else x.q = null; }
        else if (art === "verbraucht" && x.rest && !x.vage) { art = "leer"; x.q = null; }
        else if (art === "da" && x.q == null) { if (x.rest || x.vage) sicher = false; }
        sag(x, art, sicher);
      });
    });
    return aus;
  }
  var api = { VERSION: "0.1.0", lesen: lesen };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VorratssatzKern = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
