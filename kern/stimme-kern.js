/**
 * Stimme-Kern (25.12.2026) – Kochmodus vorlesen und Sprachbefehle verstehen. Nur Rechnen: kein Mikrofon, kein Ton, kein Netz.
 * vorlesen(text)  → Text, wie man ihn spricht („200 g“ → „200 Gramm“)
 * befehl(gehört)  → { art, … } oder null. Neuer Befehl: hier eine Zeile, in app/js/20a-kochstimme.js die Antwort, in tests/stimme.test.js ein Beispiel.
 */
(function (root) {
  "use strict";
  var EINHEIT = [["kg", "Kilogramm"], ["g", "Gramm"], ["ml", "Milliliter"], ["cl", "Zentiliter"], ["l", "Liter"], ["EL", "Esslöffel"], ["TL", "Teelöffel"], ["cm", "Zentimeter"], ["mm", "Millimeter"], ["Msp\\.?", "Messerspitze"], ["Pck\\.?", "Päckchen"], ["Stk\\.?", "Stück"], ["Min\\.?", "Minuten"], ["Std\\.?", "Stunden"], ["Sek\\.?", "Sekunden"]];
  var BRUCH = { "½": "einhalb", "¼": "einviertel", "¾": "dreiviertel", "⅓": "eindrittel", "⅔": "zweidrittel" }, ALLEIN = { "½": "halbe", "¼": "viertel", "¾": "dreiviertel", "⅓": "drittel", "⅔": "zweidrittel" };
  function vorlesen(text) {
    var t = String(text || "").replace(/^##\s*/, "").replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, " ");
    t = t.replace(/(\d)\s*([–-])\s*(?=\d)/g, "$1 bis ").replace(/\b(\d+)\s+1\/2\b/g, "$1½").replace(/(^|[^\d\/])1\/2\b/g, "$1½").replace(/(^|[^\d\/])1\/4\b/g, "$1¼").replace(/(^|[^\d\/])3\/4\b/g, "$1¾").replace(/(^|[^\d\/])1\/3\b/g, "$1⅓").replace(/(^|[^\d\/])2\/3\b/g, "$1⅔");
    t = t.replace(/\b1½/g, "eineinhalb").replace(/(\d)\s*([½¼¾⅓⅔])/g, function (_, d, b) { return b === "½" ? d + BRUCH[b] : d + " " + BRUCH[b]; }).replace(/[½¼¾⅓⅔]/g, function (b) { return ALLEIN[b]; });
    t = t.replace(/(\d)\s*°\s*C\b/g, "$1 Grad").replace(/(\d)\s*°(?!\s*F)/g, "$1 Grad").replace(/\bca\.\s*/g, "etwa ").replace(/\bz\.\s?B\./g, "zum Beispiel").replace(/\bevtl\./g, "eventuell").replace(/\bggf\./g, "gegebenenfalls").replace(/\bbzw\./g, "beziehungsweise").replace(/≈\s*/g, "etwa ");
    EINHEIT.forEach(function (e) { t = t.replace(new RegExp("(\\d|halbe|viertel|dreiviertel|einhalb|drittel)\\s*" + e[0] + "(?![A-Za-zÄÖÜäöüß])", "g"), "$1 " + e[1]); });
    return t.replace(/\b1 (Minute|Stunde|Sekunde)n\b/g, "1 $1").replace(/\s*[·•]\s*/g, ", ").replace(/\s*\/\s*/g, " oder ").replace(/\s+/g, " ").trim();
  }
  // iOS bricht lange Texte ab: in Sätze teilen, höchstens etwa 180 Zeichen; Kurzes („Schritt 2.“) bleibt beim Nächsten
  function haeppchen(text) {
    var out = []; String(text || "").split(/(?<=[.!?:;])\s+/).forEach(function (s) { while (s.length > 190) { var n = s.lastIndexOf(", ", 180); if (n < 60) n = s.lastIndexOf(" ", 180); if (n < 1) n = 180; out.push(s.slice(0, n + 1).trim()); s = s.slice(n + 1).trim(); } if (s) out.push(s); });
    return out.reduce(function (l, s) { var n = l.length - 1; if (n >= 0 && l[n].length < 40 && l[n].length + s.length < 180) l[n] += " " + s; else l.push(s); return l; }, []);
  }
  // ---- Laut sprechen: „1 Zwiebel“ → „eine Zwiebel“, „½ TL“ → „ein halber Teelöffel“, „2½ EL“ → „zweieinhalb Esslöffel“
  var WEIBLICH = /(?:^|[a-zäöüß])(?:zwiebel|kartoffel|paprika|zucchini|avocado|mango|kiwi|papaya|zucht|handvoll|packung|dose|nuss|wurst|wurzel|kugel|gurke|zehe|prise|stange|scheibe|flasche|knolle|schote|tasse|tüte|möhre|stunde|minute|sekunde|person|portion|sahne|butter|milch|messerspitze|muschel|chili|peperoni|aubergine|limette|zitrone|orange|frucht|brühe)$/i;
  var SAECHLICH = /(?:^|[a-zäöüß])(?:ei|glas|blatt|stück|brot|kilogramm|gramm|eigelb|eiweiß|filet|steak|schnitzel|netz|kilo|radieschen|blech|hähnchen)$|chen$|lein$/i, MAENNLICH = /(?:käse|löffel|liter|bund)$/i;
  function geschlecht(w) { return MAENNLICH.test(w) ? "m" : SAECHLICH.test(w) ? "n" : WEIBLICH.test(w) || /[a-zäöüß]{2}e$/i.test(w) ? "f" : "m"; }
  var WORT12 = ["", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];
  function sprechen(text) {
    var t = String(text || "").replace(/(^|[^\d\/½¼¾⅓⅔ ]|[^\d] )(½|¼|⅓|1\/[234])(?=\s+[A-Za-zÄÖÜäöü])/g, "$1§$2").replace(/Ober-?\s*\/\s*-?Unterhitze/gi, "Ober- und Unterhitze").replace(/\bO\/U\b/g, "Ober- und Unterhitze").replace(/(\d)\s*[x×]\s*(?=\d)/g, "$1 mal ").replace(/([a-zäöü])\((n|en|e|r|s)\)/g, "$1$2").replace(/\s&\s/g, " und ").replace(/\bmind\.\s*/g, "mindestens ").replace(/\bmax\.\s*/g, "höchstens ").replace(/\binkl\.\s*/g, "inklusive ").replace(/\bn\.\s?B\./g, "nach Bedarf").replace(/\bggfs\./g, "gegebenenfalls").replace(/\bd\.\s?h\./g, "das heißt").replace(/\bu\.\s?a\./g, "unter anderem");
    t = vorlesen(t);
    return t.replace(/§halbe ([A-Za-zÄÖÜäöüß-]+)/g, function (_, w) { var g = geschlecht(w); return g === "f" ? "eine halbe " + w : "ein halbe" + (g === "n" ? "s " : "r ") + w; }).replace(/§(viertel|drittel)/g, "ein $1").replace(/§/g, "")
      .replace(/\b(\d+)einhalb\b/g, function (_, n) { return (WORT12[+n] || n) + "einhalb"; })
      .replace(/(^|[^\wäöüß.,:-]|[^\d][.,:] ?)1 (?=([A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]*))/g, function (m, v, w, i, ganz) { return /(?:Schritt|Stufe|Nummer|Teil|bis|und|oder)\s*$/.test(ganz.slice(0, i + v.length)) && !/(?:und|oder)\s*$/.test(ganz.slice(0, i + v.length)) ? m : v + (geschlecht(w) === "f" ? "eine " : "ein "); });
  }
  // Lange Aufzählung: immer drei Teile, danach eine Pause. Jeder Eintrag wird einzeln gesprochen
  function gruppen(l, anfang) {
    var out = [], n = l.length <= 4 ? 4 : 3; for (var i = 0; i < l.length; i += n) { var g = l.slice(i, i + n), ende = i + n >= l.length; out.push((i ? "" : anfang || "") + (ende && g.length > 1 ? g.slice(0, -1).join(", ") + " und " + g[g.length - 1] : (ende && i ? "und " : "") + g.join(", ")) + (ende ? "." : ",")); } return out;
  }

  // ---- Zahlen und Zeiten
  var ZAHL = { ein: 1, eine: 1, einen: 1, einer: 1, eins: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, "fünf": 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, "zwölf": 12, dreizehn: 13, vierzehn: 14, "fünfzehn": 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 }, ZEHNER = { zwanzig: 20, "dreißig": 30, dreissig: 30, vierzig: 40, "fünfzig": 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 }, REIHE = {};
  ["erst", "zweit", "dritt", "viert", "fünft", "sechst", "siebt", "acht", "neunt", "zehnt", "elft", "zwölft"].forEach(function (x, i) { ["en", "er", "e", "em"].forEach(function (e) { REIHE[x + e] = i + 1; }); });
  function zahl(w) {
    if (/^\d+([.,]\d+)?$/.test(w)) return parseFloat(w.replace(",", ".")); if (w in ZAHL) return ZAHL[w]; if (w in ZEHNER) return ZEHNER[w]; if (w in REIHE) return REIHE[w];
    var m = /^(.+)und(.+)$/.exec(w); return m && ZEHNER[m[2]] && ZAHL[m[1]] < 10 ? ZEHNER[m[2]] + ZAHL[m[1]] : null;
  }
  // \b kennt keine Umlaute („heiß“ hätte dort kein Wortende): eigene Wortgrenze
  var RAND = "(?:(?<![\\wäöüß])(?=[\\wäöüß])|(?<=[\\wäöüß])(?![\\wäöüß]))"; function re(x) { return new RegExp(x.source.replace(/\\b/g, RAND), x.flags); }
  var STUNDEN = [[re(/\b(eineinhalb|anderthalb|einundhalb|1 ?½)\b/g), "1.5"], [re(/\bzweieinhalb\b/g), "2.5"], [re(/\b(?:einer |eine )?dreiviertelstunde\b/g), "45 minuten"], [re(/\b(?:einer |eine )?viertelstunde\b/g), "15 minuten"], [re(/\b(?:einer |eine )?(?:halbe|halben) ?stunde\b/g), "30 minuten"]];
  function zeitTeil(t) { // „eineinhalb Stunden“, „eine Stunde und zehn Minuten“ → { min, rest: Satz mit § an dieser Stelle }
    var s = 0, da = false; STUNDEN.forEach(function (x) { t = t.replace(x[0], x[1]); });
    t = t.replace(/([\wäöüß.,]+)[\s-]+(stunden?|std|minuten?|min|sekunden?|sek)(?![\wäöüß])/g, function (g, z, e) { var n = zahl(z.replace(/[.,]$/, "")); if (n == null) return g; da = true; s += n * (/^st/.test(e) ? 60 : /^m/.test(e) ? 1 : 1 / 60); return "§"; }).replace(/§(?: und)? §/g, "§");
    return { min: da && s > 0 && s <= 1440 ? Math.round(s * 100) / 100 : null, rest: t };
  }
  function minuten(t) { return zeitTeil(t).min; }

  // ---- Verstehen. Streng: Neben dem Kern des Befehls dürfen nur Wörter stehen, die dazugehören. So bleibt „Das habe ich gestern gekauft“ ein Gespräch
  var FUELL = /^(?:bitte|mal|jetzt|doch|eben|kurz|gerade|denn|eigentlich|also|äh|ähm|öh|hm|hmm|so|nun|ja|na|gut|okay|ok|einfach|bloß|nur|schnell|gleich|auch|super|prima|danke|hey|hallo|du|sofort|gerne?|nochmals?)$/;
  var VOR = /^(?:(?:und|aber|ey|ach|oh) |(?:kannst|könntest|würdest|kannste|magst|willst) (?:du )?(?:(?:mir|uns) )?|ich (?:möchte|will|würde|hätte|muss) (?:(?:wissen|hören) )?|(?:sag|sage|sagst|verrat|verrate|erzähl|erzähle|nenn|nenne|zeig|zeige|gib) (?:mir|uns) |weißt |ich weiß nicht (?:mehr )?|mich interessiert )/;
  var W = function (x) { var o = {}; x.split(" ").forEach(function (w) { o[w] = 1; }); return o; };
  var LIES = "lies liest lese les lesen vor vorlesen vorliest sag sage sagen mir uns zeig zeige nenn nenne nennen das die der den ", ART = "der die das den dem ein eine einen einer einem es er ich wir man da hier ist sind war und ";
  var TIMER = /(?:timer|wecker|stoppuhr|eieruhr|kurzzeitmesser)/, LOS = W(ART + "stell stelle stellen starte start starten setz setze setzen mach mache machen aktiviere auf für von mit über in an los noch neuen neuer weiteren weiterer zweiten zweiter dritten für zu läuft laufen lass lasse aktivieren einstellen"), AUS = W(ART + "stopp stop stoppe stoppen aus ausmachen ausschalten schalte schalt lösche lösch löschen beende beenden abbrechen brich ab weg abschalten mach mache machen alle alles läuft für laufenden timer klingelt still halte an anhalten wieder aufhören hör auf");
  var NUMMER = Object.keys(ZAHL).concat("zwanzig").join("|");
  // [Art, Kern, erlaubte Wörter daneben, ein Name erlaubt?] – Reihenfolge zählt: das Genauere zuerst
  var REGELN = [
    ["hilfe", /\bhilfe\b|\bbefehle\b|\bwas (?:kann|darf|soll) ich (?:dich |dir |zu dir )?(?:alles )?(?:sagen|fragen)\b|\bwas (?:kannst|verstehst)(?: du)?(?: alles)?\b|\bwie funktioniert (?:das|die sprachsteuerung)\b/, "welche gibt es alles kennst verstehst ich brauche gibt's die sprachbefehle"],
    ["mikro-aus", /\bmikro(?:fon)? (?:aus|ausmachen|ausschalten|abschalten|stumm)\b|\b(?:hör|höre) auf zu ?(?:zu ?)?hören\b|\b(?:hör|höre) (?:nicht|nicht mehr|auf) zu(?:zuhören)?\b|\bnicht mehr zu ?hören\b|\b(?:zuhören|sprachsteuerung) (?:beenden|aus|ausschalten|ausmachen)\b/, "mach mache schalte schalt das die den"],
    ["beenden", /\bkochmodus (?:beenden|schließen|aus|zu|verlassen|abbrechen|ausmachen)\b|\b(?:beende|schließe|schließ|verlasse|verlass) (?:den )?kochmodus\b|\b(?:kochen|rezept) (?:beenden|abbrechen|schließen)\b|\bbeende (?:das )?(?:kochen|rezept)\b/, "den das mach mache"],
    ["rueckgaengig", /\brückgängig\b|\bfalsch verstanden\b|\bdas war falsch\b|\bdas wollte ich nicht\b/, "mach mache machen das hast es war du mich letzte bitte"],
    ["fertig-um", /\b(?:wann|um wie ?viel uhr|bis wann|wie ?viel uhr)\b(?=.*\b(?:fertig|essen können|können wir essen|kann ich essen|gibt es essen|auf dem tisch)\b)/, ART + "gibt bin fertig essen können auf tisch gericht rezept alles ganze um uhr wird", 1],
    ["uhrzeit", /\bwie spät\b|\bwie ?viel uhr\b|\buhrzeit\b/, "ist es haben wir wir's die welche aktuelle wie"],
    ["vorheizen", /\bvorheizen\b|\b(?:ofen|backofen|herd|den ofen) (?:schon |wieder )?(?:an|anmachen|einschalten|anschalten|anstellen|anwerfen|vorgeheizt|vor)\b/, ART + "muss müssen soll sollen wann schon ofen backofen heizen heize sein werden an vor vorgeheizt anmachen"],
    ["temperatur", /\b(?:wie ?viele?|welche|bei wie viel|was für eine) (?:grad|temperatur|gradzahl)\b|\bwie (?:heiß|warm)\b|\btemperatur\b|\b(?:umluft|heißluft|oberhitze|ober- und unterhitze|unterhitze)\b(?=.*\boder\b)|\boder (?:umluft|oberhitze|heißluft)\b/, ART + "muss soll sein auf stellen stelle einstellen braucht brauche ofen backofen im in bei backen wird umluft heißluft oberhitze unterhitze ober oder welche welcher welches mit rein brauchen öl wasser fett pfanne herd"],
    ["geraete", /\b(?:küchen|koch)?(?:geräten?|utensilien|werkzeuge?|maschinen)\b/, ART + "dafür hierfür welche was brauche brauchen für dieses diesen rezept gericht alles an insgesamt küche muss haben bereitstellen"],
    ["gericht", /\bwas (?:koche ich|kochen wir|wird das|ist das für ein (?:rezept|gericht|essen))\b|\b(?:welches|was für ein) (?:rezept|gericht)\b|\bwie heißt (?:das|dieses|unser|mein) (?:gericht|rezept|essen)\b/, ART + "heute hier koche kochen heißt nochmal überhaupt"],
    ["ueberblick", /\büberblick\b|\bübersicht\b|\bzusammenfassung\b|\balle(?:n)? (?:einzelnen )?schritte(?:n)?\b|\b(?:ganzes?|gesamtes?|komplettes?|vollständige) (?:rezept|anleitung|zubereitung)\b|\bwas muss ich (?:insgesamt (?:alles )?|alles )(?:machen|tun)\b|\bfass\b(?=.*\bzusammen\b)/, LIES + "einen eine über rezept gib einmal fass zusammen gibt es welche brauche ganze insgesamt im dem"],
    ["wo", /\bwie ?viele? schritte?\b|\bwie weit (?:bin ich|sind wir)\b|\bwo (?:bin ich|sind wir|waren wir|stehen wir)\b|\bwelche[rmns]? schritt\b(?!.*\b(?:kommt|kommen|brauche|brauchen|gebe|muss|rein|dazu)\b)/, ART + "bei an in noch hat haben gibt rezept kommen bleiben bin sind dran insgesamt fehlen übrig stehengeblieben stehen geblieben waren schon es im"],
    ["ende", /\b(?:aller)?letzte[rn]? schritt\b(?!.*\bwar\b)|^(?:geh |gehe |spring )?(?:ganz )?(?:zum|ans) ende$/, LIES + "zum was ist wie lautet kommt geh gehe spring springe gehen springen im"],
    ["schritt", new RegExp("\\bschritt (?:nummer |nr )?(\\d+|" + NUMMER + ")\\b|\\b(\\d+|" + Object.keys(REIHE).join("|") + ") schritt\\b"), LIES + "geh gehe gehen zu zum zurück spring springe springen was war ist wie wieder lautet kommt in im bis muss ich machen bei wir sind ab von an blätter blättere"],
    ["weiter", /\bnächste[rnsm]? schritt\b|\b(?:einen|ein) schritt (?:weiter|vor)\b|\bnächster\b(?=$)/, LIES + "was ist war kommt wie lautet geht zum zu gehen geh gehe spring springe weiter im muss ich machen mache wäre jetzt soll tun beim steht an wir sind"],
    ["danach", /\bwas\b(?=.*\b(?:danach|als nächstes|nächstes|nachher|später|anschließend|hinterher|dann|nach diesem schritt)\b)|\bwie geht es danach\b|\bvorschau\b/, ART + "kommt kommen passiert mache machen muss müssen soll folgt steht an tun danach als nächstes nachher später anschließend hinterher dann nach diesem schritt weiter dran wird gemacht dem"],
    ["anfang", /\bvon vorne?\b|\b(?:zum|an den) anfang\b|\bneu (?:anfangen|starten|beginnen)\b/, LIES + "geh gehe gehen zurück ganz beginne beginnen fang fange an anfangen starte starten wieder wir ich rezept alles spring springe"],
    ["zurueck", /\bzurück\b|\bvor(?:her)?ige[rnsm]?\b|\bdavor\b|\bletzte[rn]? schritt\b/, LIES + "geh gehe gehen spring springe mach mache blätter blättere eins einen ein wieder zum schritt schritte vorigen vorherigen letzte letzter letzten was war ist wie wir kam kommt im"],
    ["weiterlesen", /\bweiter ?(?:vor)?lesen\b|\b(?:lies|lese|les) (?:mir |das )?weiter\b|\bweiter vorlesen\b|\b(?:lies|lese) (?:mir )?(?:das )?(?:zu ende|fertig)\b/, "vor mir das da"],
    ["langsamer", /\blangsamer\b|\bnicht so schnell\b|\bzu schnell\b/, LIES + "sprich sprechen rede reden etwas ein bisschen viel geht's geht es du bist ist war mach"],
    ["schneller", /\bschneller\b|\bnicht so langsam\b|\bzu langsam\b/, LIES + "sprich sprechen rede reden etwas ein bisschen viel geht's geht es du bist ist war"],
    ["lauter", /\blauter\b|\bzu leise\b|\bnicht so leise\b|\bich (?:höre|hör) dich (?:nicht|kaum|schlecht)\b/, LIES + "sprich sprechen rede reden etwas ein bisschen viel geht's geht es du bist ist war stell mach"],
    ["leiser", /\bleiser\b|\bzu laut\b|\bnicht so laut\b/, LIES + "sprich sprechen rede reden etwas ein bisschen viel geht's geht es du bist ist war stell mach"],
    ["still", /^(?:stopp?|halt|pause|ruhe|still|leise|psst|schluss|genug|reicht|warte|halt warte|stopp warte|sei (?:leise|still|ruhig)|hör auf(?: zu (?:reden|lesen|sprechen))?|auf ?hören|das reicht|(?:mach )?(?:eine |ne )?(?:kurze )?pause|warte (?:einen|nen) moment|nicht (?:mehr )?(?:vor)?lesen|lies nicht (?:mehr )?(?:weiter|vor))$/, ""]
  ];
  REGELN.forEach(function (r) { r[1] = re(r[1]); r[2] = W(r[2]); });
  var NOCHMAL = re(/^(?:wie bitte|was|wie war das|was (?:hast|hattest)(?: gesagt| gemeint)|was war das|was sagst|wiederhol\w*(?: (?:das|den schritt|diesen schritt|es))?|(?:das |den schritt |diesen schritt |es )?wiederholen|ich habe? (?:dich |das |es )?(?:nicht|nichts) (?:verstanden|gehört)|(?:das )?habe? ich nicht (?:verstanden|gehört|mitbekommen)|(?:lies|lese|les) (?:mir )?(?:das |es |den schritt |diesen schritt )?vor|(?:das |den schritt |diesen schritt |es )?vorlesen|was (?:muss|soll|mache|sollte) ich(?: (?:hier|in diesem schritt|bei diesem schritt))?(?: (?:machen|tun))?|was steht (?:da|hier)|was ist zu tun|was ist (?:dieser|der|der aktuelle|der jetzige) schritt|(?:lies|lese) (?:mir )?den (?:aktuellen|jetzigen) schritt(?: vor)?)$/);
  var WIEDER = W(LIES + "schritt diesen dieser dieses es ganze satz erklär erkläre erklären wiederhole wiederholen von eben aktuellen"), WEITER = W("weiter fertig erledigt gemacht geschafft mach mache machen geh gehe geht gehen wir ich bin habe hab das es wie soweit damit alles schritt zum nächsten geht's gehts können kann mit");
  function schau(regel, u) { var m = regel[1].exec(u); if (!m) return null; var rest = (u.slice(0, m.index) + " " + u.slice(m.index + m[0].length)).split(" ").filter(function (w) { return w && !regel[2][w]; }); return !rest.length ? { m: m } : regel[3] && rest.length <= 2 ? { m: m, name: rest.join(" ") } : null; }
  function wort(x) { return String(x || "").replace(re(/\b(?:der|die|das|den|dem|ein|eine|einen|noch|überhaupt|wirklich|etwas|frische[rnsm]?|irgendwo|irgendwas)\b/g), " ").replace(/\s+/g, " ").trim(); }
  function befehl(gehoert) {
    var t = String(gehoert || "").toLowerCase().replace(/[!?;:„“"»«()]/g, " ").replace(/[.,…](?!\d)/g, " ").replace(/\s[-–]\s/g, " ").replace(/\s+/g, " ").trim(); if (!t) return null;
    t = t.replace(/\bnoch ?(?:ein)?mals?\b/g, "nochmal").replace(re(/\bzu ?ende\b/g), "zu ende").replace(re(/\bwieviele?\b/g), function (x) { return x === "wieviel" ? "wie viel" : "wie viele"; });
    var ruf = /(^| )(?:hey |hallo |ok |okay )?(?:die )?[ck]omb[üui]e?s+en?(?= |$)/, gerufen = ruf.test(t); t = t.replace(ruf, " ").trim(); if (!t) return { art: "hilfe" }; if (NOCHMAL.test(t) || t === "nicht so schnell") return { art: t === "nicht so schnell" ? "langsamer" : "nochmal" };
    if (/^(?:ja|jo|jawohl|klar|genau|ja (?:genau|bitte|klar|gerne?|mach das))$/.test(t)) return { art: "ja" }; if (/^(?:nein|nee|ne|nö|nein (?:danke|nicht|lass)|abbrechen|lieber nicht|doch nicht)$/.test(t)) return { art: "nein" };
    if (/^(?:okay |so |gut )*und (?:jetzt|nun|dann)$|^(?:was|und was) jetzt$/.test(t)) return { art: "weiter" };
    var wieder = re(/\bnochmal\b/).test(t), u = t.replace(re(/\bnochmal\b/g), " ").replace(re(/\bdu\b/g), " ").split(/\s+/).filter(function (w) { return w && !FUELL.test(w); }).join(" "), alt; do { alt = u; u = u.replace(VOR, ""); } while (u !== alt);
    if (!u) return wieder ? { art: "nochmal" } : null;
    var b = deute(u, wieder); return b || (gerufen ? { art: "unklar", text: t } : null);
  }
  function rest(u, erlaubt) { return u.split(" ").filter(function (w) { return w && w !== "§" && !erlaubt[w]; }); }
  function deute(u, wieder) {
    var z = zeitTeil(u), v = z.rest, m, r, i;
    // Timer
    if ((m = /(?:^| )([\wäöüß-]*?)-?(?:timer|wecker|stoppuhr|eieruhr|kurzzeitmesser)s?(?= |$)/.exec(v))) {
      var name = m[1] === "küchen" ? "" : m[1], ohne = v.replace(m[0], " "); r = rest(ohne, AUS); var weg = re(/\b(?:stopp?e?n?|aus|ab|ausmachen|ausschalten|lösche?n?|beenden?|abbrechen|brich|weg|abschalten|still|anhalten|aufhören|hör auf|halte)\b/).test(ohne);
      if (weg && !z.min) return r.length > 2 ? null : mitName({ art: "timer-weg" }, name || r.join(" "), re(/\balle\b/).test(ohne));
      if (z.min && re(/\b(?:länger|verlängere?n?|mehr|dazu|drauf|zusätzlich|später)\b/).test(ohne)) return mitName({ art: "timer-plus", min: z.min }, name);
      if (re(/\b(?:wie|welche|läuft|laufen|rest|restzeit|stand|übrig|wann)\b/).test(ohne) && !z.min) { r = rest(ohne, W(ART + "wie lange viel viele zeit minuten sekunden welche läuft laufen noch geht hat dauert braucht gibt rest restzeit stand übrig wann klingelt fertig für alle aktuell überhaupt vom des bleibt bleiben")); return r.length > 1 ? null : mitName({ art: "timer-rest" }, name || r.join(" ")); }
      r = rest(ohne, LOS); return r.length > 2 || r.length && !z.min && !/(?:^| )für /.test(ohne) ? null : mitName({ art: "timer", min: z.min }, name || r.join(" "));
    }
    if (z.min) {
      if (/^(?:(?:sag|sage|gib|geb) )?(?:mir |uns )?(?:in |nach )?§ (?:bescheid|laut)$/.test(v) || /^(?:(?:sag|sage|gib) )?(?:mir |uns )?bescheid (?:in |nach )?§$/.test(v)) return { art: "timer", min: z.min };
      if (/^(?:auf |für )?§$/.test(v)) return { art: "zeit", min: z.min }; // nur „Zehn Minuten“: Antwort auf „Wie lange?“, sonst fragt die App nach
      if (re(/\b(?:länger|verlängere?n?|mehr|drauf)\b/).test(v) && !rest(v, W("noch länger verlängern verlängere mehr drauf um § gib")).length) return { art: "timer-plus", min: z.min };
      if ((m = /^(?:weck|wecke|erinner|erinnere|klingel|klingle|piep|piepe|bescheid|sag bescheid|stell|stelle|starte|start) ?(?:mich |bescheid |mir )?(?:in |nach |auf )?§(?: (?:ein|bescheid|an|sagen|geben))?(?: (?:an )?(?:die |den |das )?([\wäöüß]+))?$/.exec(v))) return mitName({ art: "timer", min: z.min }, m[1]);
      return null;
    }
    // Zutat: wie viel, ob, wann
    if ((m = re(/^(?:wann|(?:in|bei|ab) welchem schritt) (?:kommt|kommen|muss ich|müssen|muss|brauche ich|brauchen wir|gebe ich|tue ich|soll|sollen|soll ich) (.+?)(?: (?:rein|dazu|hinein|hinzu|dran|drauf|reintun|dazugeben|reingeben|zugeben|hinzufügen))?$/).exec(u)) && wort(m[1]) && !/ofen|essen|fertig|deine|meine|unsere|eure/.test(m[1])) return { art: "wann", zutat: wort(m[1].replace(re(/\b(?:da|ins rezept|in das rezept|ich)\b/g), " ")) };
    if (/^wie viele? (?!grad|minuten|zeit|schritte?|stunden|sekunden|uhr|personen|portionen|leute|timer)/.test(u + " ") || /^(?:welche menge|was für eine menge|menge)(?: |$)/.test(u)) {
      var w = u.replace(/^(?:wie viele?|welche menge|was für eine menge|menge) ?/, "").replace(re(/\b(?:brauche?n?|braucht|ich|wir|man|kommt|kommen|muss|müssen|soll|sollen|gehört|gehören|ihr|noch|da|rein|hinein|dazu|darin|drin|nehmen|nehme|war|waren|das|der|die|den|dem|von|vom|an|ist|sind|es|insgesamt|für|rezept|ins?|nötig|gramm|milliliter|liter|kilo|esslöffel|teelöffel|löffel|stück|tassen|gebe|tun|reintun|geben|hineingeben|jetzt|nochmal|gebraucht|werden|wird)\b/g), " ").replace(/\s+/g, " ").trim();
      if (re(/\b(?:hat|haben|hast|kostet|kosten|gekostet|willst|mal|bist|sie|er|geld|leute|gäste)\b/).test(w) || w.split(" ").length > 3) return null; return w ? { art: "menge", zutat: w } : re(/\b(?:brauche?n?|kommt|kommen|muss)\b/).test(u) || /^wie viele?$|^welche menge$/.test(u) ? { art: "zutaten" } : null;
    }
    if ((m = re(/^(?:ist|sind|war|waren|kommt|kommen|gehört|gehören|muss|müssen|soll|sollen) (?:(?:da|hier|darin|dort|in dem rezept|im rezept|in das rezept|ins rezept|in dem gericht) )*(.+?) (?:da |im rezept |in das rezept |ins rezept )?(?:drin|drinnen|drinne|rein|hinein|dazu|dabei|enthalten|im rezept|reintun)$/).exec(u)) || (m = re(/^(?:brauche ich|brauchen wir|braucht man|nehme ich) (?:(?:da|dafür|dazu|hier|für das rezept|im rezept) )*(.+?)(?: (?:dafür|dazu|für das rezept|im rezept))?$/).exec(u)) || (m = /^(?:enthält|hat|braucht) (?:das|dieses) (?:rezept|gericht) (.+)$/.exec(u))) { var y = wort(m[1]); return y && y.split(" ").length < 4 && !re(/\b(?:ich|wir|was|es|alle|mehr|nicht|zutaten|deine?|meine?|schon)\b/).test(y) ? { art: "drin", zutat: y } : null; }
    // Zutaten
    if (re(/\bzutaten\w*\b/).test(u) || re(/^was (?:brauchen?|kommt|kommen|muss|ist|gehört|tue|gebe)\b/).test(u) && re(/\b(?:brauchen?|rein|reintun|hinein|dazu|drin|dazugeben|reingeben)\b/).test(u)) {
      var hier = re(/\b(?:diesen|diesem|dieser|schritt|hier|hierfür|dafür|nächsten)\b/).test(u), alle = re(/\b(?:alle|alles|ganzen?|gesamten?|insgesamt|sämtliche|komplette|vollständige|zutatenliste|rezept|vor|vorlesen|aufzählen|zähl|gericht|vorliest)\b/).test(u);
      if (!rest(u, W(ART + LIES + "zutaten zutatenliste welche was brauche brauchen braucht kommt kommen muss müssen gehört gehören tue gebe rein reintun hinein dazu drin dazugeben reingeben für diesen diesem dieser schritt hier hierfür dafür alle alles ganze ganzen gesamte gesamten insgesamt sämtliche komplette vollständige rezept gericht aufzählen zähl zähle auf in im dem noch wieder einmal komplett von vom fürs liste nächsten bereitlegen bereitstellen gibt haben holen")).length) return { art: alle && !(hier && !re(/\b(?:insgesamt|ganze|rezept)\b/).test(u)) ? "alle-zutaten" : "zutaten" };
      if (re(/\bzutaten/).test(u)) return null;
    }
    // Personen
    if (re(/\b(?:personen|person|leute|portionen|portion)\b/).test(u)) {
      if (/(?:^| )wie viele? /.test(u)) return rest(u, W(ART + "für wie viel viele personen leute portionen portion rezept gericht reicht reichen gedacht gibt macht ergibt werden wird mengen menge angaben")).length ? null : { art: "portionen" };
      m = /([\wäöüß]+) (?:personen|person|leute|portionen|portion)/.exec(u); var n = m && zahl(m[1]); if (n >= 1 && n <= 50 && n % 1 === 0 && re(/\b(?:rechne|rechnen|umrechnen|mach|mache|machen|koche|kochen|ändere?|stelle?|umstellen|nimm|anpassen|passe?)\b/).test(u) && !rest(u.replace(m[0], " "), W(ART + "rechne rechnen umrechnen um mach mache machen koche kochen ändere änder stell stelle umstellen nimm anpassen passe pass an auf für rezept mengen zutaten")).length) return { art: "umrechnen", n: n }; return null;
    }
    if (re(/^(?:mach |mache |nimm |ich möchte |ich brauche )?(?:die |das )?(?:doppelte menge|doppelte|rezept verdoppeln|menge verdoppeln)(?: vom rezept)?$|^verdoppel?e?l?e? (?:das rezept|die mengen?|alles)$/).test(u)) return { art: "umrechnen", mal: 2 };
    if (re(/^(?:mach |mache |nimm )?(?:die )?halbe menge(?: vom rezept)?$|^halbiere? (?:das rezept|die mengen?|alles)$/).test(u)) return { art: "umrechnen", mal: 0.5 };
    // Dauer
    if ((m = re(/^(?:wie lange|wie viele? (?:minuten|stunden|zeit|sekunden))\b/).exec(u)) || re(/\bzeit\b.*\bübrig\b/).test(u)) {
      r = rest(m ? u.slice(m[0].length) : u, W(ART + "noch muss müssen soll sollen kochen backen braten köcheln dünsten schmoren ziehen ruhen garen rühren kneten quellen gehen kühlen in ofen backofen im topf pfanne dauert dauern bleiben bleibt rein drin braucht brauche brauchen dieser diesen diesem schritt insgesamt ganze ganzen gesamt gesamte rezept gericht alles hat habe haben übrig zeit läuft bis fertig kochzeit wie viel für zum zu denn auf herd so stehen lassen kommt zubereitung aus sein"));
      if (r.length > 1) return null; if (re(/\b(?:insgesamt|ganzen?|gesamte?|rezept|gericht|alles|zubereitung)\b/).test(u)) return { art: "dauer-gesamt" }; return mitName({ art: re(/\bnoch\b|\bübrig\b/).test(u) ? "timer-rest" : "dauer" }, r[0]);
    }
    for (i = 0; i < REGELN.length; i++) {
      var g = schau(REGELN[i], u), a = REGELN[i][0]; if (!g) continue;
      if (a === "schritt") { var s = zahl(g.m[1] || g.m[2]); if (!s || s > 60) continue; return { art: a, n: s }; }
      if (a === "weiter" && (wieder || re(/\bwar\b/).test(u))) a = "danach"; // „Was war noch mal der nächste Schritt?“ fragt nur nach
      return g.name ? mitName({ art: a }, g.name) : { art: a };
    }
    if (NOCHMAL.test(u) && (u !== "was" || wieder) || wieder && !rest(u, WIEDER).length) return { art: "nochmal" };
    if (/^(?:das )?(?:habe?|hätte|hätten) (?:ich|wir)(?: das)?$|^(?:das|es) (?:habe?) ich$/.test(u) || re(/\b(?:weiter|fertig|erledigt|gemacht|geschafft)\b/).test(u) && !rest(u.replace(/^das habe? ich /, ""), WEITER).length && !/^(?:wie|das) (?:ich|es|das)$/.test(u)) return { art: "weiter" };
    return null;
  }
  function mitName(b, name, alle) { name = wort(String(name || "").replace(/-/g, " ").replace(re(/\b(?:für|auf|mit|von|über|an)\b/g), " ")); if (name) b.name = name; if (alle) b.alle = true; return b; }

  // Sätze für die Spracherkennung auf dem Gerät, nach Bedeutung. Jeder muss von befehl() genau so verstanden werden (tests/stimme.test.js)
  var LISTE = {
    weiter: ["weiter", "okay weiter", "mach weiter", "geh weiter", "nächster schritt", "zum nächsten schritt", "was ist der nächste schritt", "was ist jetzt der nächste schritt", "lies mir den nächsten schritt vor", "wie geht es weiter", "fertig", "ich bin fertig", "erledigt", "hab ich"],
    zurueck: ["zurück", "einen schritt zurück", "geh zurück", "vorheriger schritt"], anfang: ["von vorne", "nochmal von vorne", "zum anfang"], ende: ["letzter schritt", "zum letzten schritt"],
    nochmal: ["nochmal", "noch einmal", "wie bitte", "lies vor", "lies das nochmal vor", "lies den schritt nochmal vor", "wiederholen", "wiederhole das", "sag das nochmal", "was hast du gesagt", "das habe ich nicht verstanden", "was muss ich jetzt machen", "was soll ich machen"],
    "alle-zutaten": ["alle zutaten", "zutatenliste", "lies alle zutaten vor", "lies mir alle zutaten vor", "lies mir nochmal alle zutaten vor", "lies mir die zutaten vor", "lies die zutaten vor", "was brauche ich alles", "welche zutaten brauche ich insgesamt"],
    zutaten: ["zutaten", "was brauche ich", "was brauche ich jetzt", "was kommt da rein", "welche zutaten", "welche zutaten brauche ich", "zutaten für diesen schritt"],
    danach: ["was kommt danach", "was kommt als nächstes", "was mache ich danach"], ueberblick: ["überblick", "gib mir einen überblick", "lies alle schritte vor", "lies das ganze rezept vor"], wo: ["welcher schritt", "wo bin ich", "wie viele schritte noch", "wie viele schritte sind es noch"],
    gericht: ["was koche ich gerade", "welches rezept ist das"], portionen: ["für wie viele personen", "für wie viele personen ist das", "wie viele portionen"], geraete: ["welche geräte brauche ich"],
    dauer: ["wie lange", "wie lange muss das kochen", "wie lange muss das in den ofen", "wie lange dauert das"], "dauer-gesamt": ["wie lange dauert das insgesamt"], "timer-rest": ["wie lange noch", "wie viele minuten noch", "wie lange läuft der timer noch", "welche timer laufen"], "fertig-um": ["wann ist das essen fertig"], uhrzeit: ["wie spät ist es", "wie viel uhr ist es"],
    temperatur: ["wie viel grad", "wie heiß", "wie heiß muss der ofen sein", "welche temperatur"], vorheizen: ["muss ich den ofen vorheizen"],
    timer: ["timer starten", "starte den timer", "stell einen timer"], "timer-weg": ["timer stopp", "timer aus", "stopp den timer", "timer löschen"],
    langsamer: ["langsamer", "nicht so schnell"], schneller: ["schneller"], lauter: ["lauter", "lauter bitte"], leiser: ["leiser", "leiser bitte"], still: ["stopp", "pause", "sei leise", "ruhe"], weiterlesen: ["lies weiter", "weiterlesen"], rueckgaengig: ["rückgängig", "mach das rückgängig"],
    beenden: ["kochmodus beenden"], "mikro-aus": ["mikrofon aus", "hör auf zuzuhören"], hilfe: ["hilfe", "was kann ich sagen", "welche befehle gibt es"]
  };
  function zutatWort(z) { var t = String(z || "").toLowerCase().replace(/\(.*?\)|,.*$/g, " ").replace(/[^a-zäöüß\s-]/g, " ").replace(/\s+/g, " ").trim(); return t.length > 40 ? "" : t; }
  function saetze(zutaten, frage) { // frage: Die App wartet gerade auf Ja oder Nein
    var l = frage ? ["ja", "ja bitte", "nein", "nein danke", "abbrechen"] : []; Object.keys(LISTE).forEach(function (a) { l = l.concat(LISTE[a]); });
    var w = Object.keys(ZAHL).filter(function (x) { return !/^(ein|einen|einer|eins|zwo)$/.test(x); }).concat(Object.keys(ZEHNER).filter(function (x) { return x !== "dreissig"; }), ["fünfundzwanzig", "fünfunddreißig", "fünfundvierzig"]);
    w.forEach(function (x) { l.push("timer " + x + (x === "eine" ? " minute" : " minuten"), "stell einen timer auf " + x + (x === "eine" ? " minute" : " minuten")); if (zahl(x) > 1 && zahl(x) < 16) l.push("schritt " + x); }); l.push("schritt eins", "timer eine stunde", "timer eine halbe stunde", "timer dreißig sekunden");
    [3, 5, 8, 10, 12, 15, 20, 25, 30, 40, 45].forEach(function (n) { l.push("timer " + n + " minuten"); }); for (var n = 1; n < 13; n++) l.push("schritt " + n);
    (zutaten || []).slice(0, 40).forEach(function (z) { var t = zutatWort(z), k = t.split(" "); if (!t) return; (k.length > 1 ? [t, k[k.length - 1]] : [t]).forEach(function (x) { l.push("wie viel " + x, "wie viel " + x + " brauche ich", "ist da " + x + " drin"); }); });
    l = l.concat(["weiter", "zurück", "nochmal", "stopp", "hilfe", "alle zutaten"].map(function (x) { return "kombüse " + x; }), ["kombüse", "hey kombüse"]); return l.filter(function (x, i) { return l.indexOf(x) === i; });
  }
  // Weitere Sätze, nur für den Vergleich nach Klang (die Liste für das Gerät bliebe sonst zu lang)
  var WEITERE = {
    weiter: ["wie geht's weiter", "lies den nächsten schritt vor", "zum nächsten schritt gehen", "ich habe das gemacht", "hab ich gemacht", "und was ist der nächste schritt"], zurueck: ["geh einen schritt zurück", "nochmal den schritt davor", "was war der letzte schritt", "ein schritt zurück"],
    anfang: ["fang von vorne an", "nochmal ganz von vorne"], nochmal: ["ich habe dich nicht verstanden", "lies mir den schritt nochmal vor", "kannst du das wiederholen", "kannst du das nochmal sagen", "was hast du eben gesagt"],
    "alle-zutaten": ["lies die ganze zutatenliste vor", "lies mir bitte noch einmal alle zutaten vor", "sag mir nochmal alle zutaten", "was kommt da alles rein", "kannst du mir die zutaten vorlesen", "zeig mir alle zutaten"], zutaten: ["welche zutaten brauche ich für diesen schritt", "was muss ich jetzt reintun", "was muss da rein"],
    danach: ["was passiert als nächstes", "was kommt nach diesem schritt", "und was kommt danach", "und was mache ich danach"], ueberblick: ["lies mir alle schritte vor", "lies mir das ganze rezept vor", "was muss ich insgesamt alles machen"], wo: ["wo sind wir", "bei welchem schritt sind wir", "bei welchem schritt bin ich", "welcher schritt ist das", "wie viele schritte hat das rezept", "wie viele schritte sind das"],
    gericht: ["wie heißt das gericht", "wie heißt das rezept"], portionen: ["wie viele portionen sind das", "für wie viele leute ist das"], geraete: ["was brauche ich an küchengeräten", "welche küchengeräte brauche ich"],
    dauer: ["wie lange dauert dieser schritt", "wie lange muss das backen", "wie lange muss das braten", "wie viele minuten muss das kochen", "wie viele minuten muss das braten"], "dauer-gesamt": ["wie lange dauert das rezept insgesamt", "wie lange dauert das ganze"], "timer-rest": ["wie viel zeit ist noch übrig", "wie lange geht der timer noch"],
    "fertig-um": ["um wie viel uhr ist das fertig", "wann bin ich fertig"], temperatur: ["auf wie viel grad muss ich den ofen stellen", "welche temperatur braucht der ofen", "umluft oder oberhitze", "wie heiß muss der backofen sein"], vorheizen: ["wann muss ich den ofen vorheizen", "wann muss ich den ofen anmachen", "muss ich den backofen vorheizen"],
    timer: ["stell den timer", "starte einen timer", "kannst du einen timer stellen"], "timer-weg": ["mach den timer aus", "lösche den timer", "stell den timer aus"], langsamer: ["lies bitte langsamer", "lies langsamer", "sprich langsamer"], schneller: ["lies schneller", "kannst du schneller lesen", "sprich schneller"], lauter: ["kannst du lauter sprechen", "sprich lauter"], leiser: ["etwas leiser", "sprich leiser"],
    beenden: ["beende den kochmodus"], "mikro-aus": ["mach das mikrofon aus", "hör nicht mehr zu"], hilfe: ["was kann ich alles sagen"]
  };
  // Grober Klang: „zu Taten“ = „Zutaten“, „Lich mit“ ≈ „Lies mir“. Wortgrenzen fallen weg, Zahlen bleiben als ein Zeichen stehen und müssen genau stimmen
  function klang(text) {
    var t = String(text || "").toLowerCase().replace(/[^a-zäöüß0-9 ]/g, " ").replace(/\s+/g, " ").trim(), i = 0;
    t = t.split(" ").map(function (w) { var n = /^(?:ein|eine|einen|einer|acht|achte?[rnm]?)$/.test(w) && !/^acht$/.test(w) ? null : zahl(w); return n != null && n % 1 === 0 && n < 1000 ? String.fromCharCode(0xE000 + n) : w; }).join(" ");
    [[/noch ?(?:ein)?mal/g, "nochmal"], [/wieviel/g, "wie viel"], [/sch/g, "S"], [/chs/g, "ks"], [/ch/g, "x"], [/ck/g, "k"], [/ph/g, "f"], [/th|dt/g, "t"], [/qu/g, "kw"], [/ie/g, "i"], [/ei|ai|ey|ay/g, "E"], [/eu|äu/g, "O"], [/([aeiouäöü])h/g, "$1"], [/tz|z/g, "s"], [/ß/g, "s"], [/v/g, "f"], [/c|q/g, "k"], [/ä/g, "e"], [/y/g, "ü"], [/ /g, ""], [/(.)\1+/g, "$1"]].forEach(function (x) { t = t.replace(x[0], x[1]); }); return t;
  }
  var NAH = ["dt", "bp", "gk", "mn", "sx", "xk", "fw", "Sx", "Ss", "lr", "aE", "ei", "eE", "iE", "iü", "eö", "oö", "uü", "ao", "ou", "öü", "ea"], NAHE = {}; NAH.forEach(function (x) { NAHE[x] = NAHE[x[1] + x[0]] = 1; });
  function abstand(a, b, max) { // Bearbeitungsabstand; ähnliche Laute kosten die Hälfte, Zahlen das Vierfache
    var v = [], n, i, k; for (k = 0; k <= b.length; k++) v[k] = k;
    for (i = 1; i <= a.length; i++) { n = [i]; var klein = i; for (k = 1; k <= b.length; k++) { var x = a[i - 1], y = b[k - 1], za = x >= "\uE000", zb = y >= "\uE000", c = x === y ? 0 : za || zb ? 4 : NAHE[x + y] ? 0.5 : 1; n[k] = Math.min(v[k - 1] + c, v[k] + (za ? 4 : 1), n[k - 1] + (zb ? 4 : 1)); if (n[k] < klein) klein = n[k]; } if (klein > max) return 99; v = n; } return v[b.length];
  }
  var GROSS = {}; // je Rezept einmal
  function grosse(zutaten, frage) {
    var k = (zutaten || []).join("|") + !!frage; if (GROSS.k === k) return GROSS.l; var l = saetze(zutaten, frage); Object.keys(WEITERE).forEach(function (a) { l = l.concat(WEITERE[a]); });
    for (var n = 1; n < 61; n++) if (n < 21 || n % 5 === 0) { var m = n === 1 ? " eine minute" : " " + n + " minuten"; l.push("timer" + m, "stell einen timer auf" + m, "stell mir einen timer für" + m, "starte einen timer von" + m, "kannst du einen timer auf" + m + " stellen", "weck mich in" + m, "erinnere mich in" + m, "verlängere den timer um" + m, "noch" + m + " länger"); if (n < 31) l.push("schritt " + n, "geh zu schritt " + n, "lies mir schritt " + n + " vor", "lies mir nochmal schritt " + n + " vor", "was war schritt " + n); }
    ["stell den wecker auf eine stunde", "stell einen timer auf eine stunde", "stell einen timer auf eine halbe stunde", "timer anderthalb stunden", "timer eineinhalb stunden", "timer zwei stunden"].forEach(function (x) { l.push(x); }); Object.keys(REIHE).forEach(function (x) { if (/en$/.test(x)) l.push("zum " + x + " schritt", "zurück zum " + x + " schritt"); });
    for (n = 1; n < 13; n++) l.push("mach das für " + n + " personen", "rechne das rezept auf " + n + " personen um", "rechne auf " + n + " portionen um");
    (zutaten || []).slice(0, 40).forEach(function (z) { var t = zutatWort(z), k = t.split(" "); if (!t) return; (k.length > 1 ? [t, k[k.length - 1]] : [t]).forEach(function (x) { l.push("wie viele " + x, "und wie viel " + x, "wie viele " + x + " brauche ich", "wie viel " + x + " kommt da rein", "wie viele " + x + " kommen da rein", "wie viel " + x + " muss ich nehmen", "wie viel gramm " + x + " brauche ich", "wie viel " + x + " war das", "sag mir nochmal wie viel " + x + " ich brauche", "kommt da " + x + " rein", "sind da " + x + " drin", "brauche ich " + x, "muss da " + x + " rein", "wann kommt " + x + " rein", "wann kommt der " + x + " rein", "wann kommt die " + x + " rein", "wann kommen die " + x + " rein", "wann kommt die " + x + " dazu", "in welchem schritt brauche ich " + x, "timer für " + x); }); });
    l = l.filter(function (x) { return !/^kombüse ./.test(x); }).map(function (x) { return { t: x, k: klang(x) }; }); GROSS = { k: k, l: l }; return l;
  }
  function gleicherSinn(a, b) { return !!a && !!b && a.art === b.art && a.n === b.n && a.min === b.min && a.zutat === b.zutat; }
  function klangFinden(gehoert, zutaten, frage) { // → { b, nah: 0…1 } oder null, wenn zwei verschiedene Befehle fast gleich klingen
    var g = klang(verhoert(gehoert).replace(/(^| )(?:hey )?kombüse(?= .)/, " ")), best = [], max = Math.max(1, g.length * 0.4); if (g.length < 4) return null;
    grosse(zutaten, frage).forEach(function (x) { var d = Math.abs(x.k.length - g.length) > max ? 99 : abstand(g, x.k, max); if (d <= max) best.push({ t: x.t, nah: 1 - d / Math.max(g.length, x.k.length), d: d }); });
    best.sort(function (a, b) { return b.nah - a.nah; }); if (!best.length) return null; var b = befehl(best[0].t); if (b.zutat && best[0].d > klang(b.zutat).length * 0.5) return null; /* „Sahne“ ist nicht „Zucker“ */ var zwei = best.find(function (x) { return x.nah < best[0].nah + 1 && !gleicherSinn(befehl(x.t), b); }); return { b: b, t: best[0].t, nah: best[0].nah, vor: zwei ? best[0].nah - zwei.nah : 1 };
  }
  var KOCHGUT = /(?:nudel|reis|ei(?:er)?$|kartoffel|kuchen|teig|brot|brötchen|pizza|so(?:ß|ss)e|suppe|gemüse|auflauf|fleisch|fisch|braten|pasta|spaghetti|bohnen|linsen|kekse|plätzchen|tee|wasser|ofen|gratin|curry|eintopf|knödel|klöße|hähnchen|tofu|essen|spargel|brokkoli)/;
  // Zwei Ohren: r.text ist der beste Satz aus der Liste (r.wert, verglichen mit r.frei), r.gehoert das freie Mitschreiben (r.sicher).
  // wissen: { zutaten: [Namen], timer: [Namen], essbar(wort), frage: wartet auf Ja oder Nein }. Erst wörtlich, dann nach Klang, dann nur die Liste; sonst null: lieber nichts tun
  function deuten(r, wissen) {
    wissen = wissen || {}; var text = String(r.gehoert || ""), passt = r.wert - r.frei, aus = r.text ? befehl(r.text) : null, mit = text ? befehl(text) : null, worte = text.split(/\s+/).filter(Boolean).length;
    var kennt = function (w) { return zutatFinden((wissen.zutaten || []).map(function (n) { return { name: n }; }), w).length > 0; };
    var geht = function (b) { // „Wann kommt Oma?“ ist kein Befehl: Zutat und Timer-Name müssen zum Kochen passen
      if (!b || /^(?:ja|nein)$/.test(b.art) && !wissen.frage) return null; if (b.zutat && !kennt(b.zutat) && !(wissen.essbar && wissen.essbar(b.zutat))) return null;
      if (b.name && b.art !== "timer" && !kennt(b.name) && !KOCHGUT.test(b.name) && !(wissen.timer || []).some(function (n) { return zutatFinden([{ name: n }], b.name).length; })) return null; return b;
    };
    var fremd = function (b) { return b.zutat && !kennt(b.zutat) || b.name && !kennt(b.name) && !KOCHGUT.test(b.name); };
    var ruf = function (t, b) { return b && b.art === "hilfe" && /^(?:hey |hallo )?komb[üu]se\W*$/i.test(t) ? { art: "rufen" } : b; };
    var k = klangFinden(text, wissen.zutaten, wissen.frage), nahe = k && k.nah >= 0.75 && k.vor >= 0.04 && geht(k.b) ? ruf(k.t, k.b) : null, nah = r.text && text ? aehnlich(text, r.text) : 0;
    mit = r.sicher >= 0.4 ? geht(mit) || geht(befehl(verhoert(text))) : null; if (mit && mit.art === "unklar") mit = geht(befehl(verhoert(text))) || mit;
    if (mit && fremd(mit) && geht(aus) && nah >= 0.7 && passt >= -7) return ruf(r.text, aus); // „Wie viel Wurst ist es?“ war die Frage nach der Uhr
    if (mit && mit.art !== "unklar" && !(fremd(mit) && nahe && !(mit.zutat && aehnlich(mit.zutat, nahe.zutat || "") < 0.5))) return ruf(text, mit); if (nahe) return nahe;
    if (r.sicher >= 0.7 && worte > 3 && nah < 0.8) return mit; // deutlich gehört und kein Befehl: „Wie geht es deiner Mutter?“
    if (geht(aus) && (nah >= 0.75 && passt >= -10 || nah >= 0.6 && passt >= -6 || worte < 5 && (nah >= 0.5 && passt >= -4 || passt >= -1))) return ruf(r.text, aus);
    return mit;
  }
  // Was Whisper aus gesprochenen Kochwörtern oft macht („Teile“, „Taime“ statt „Timer“)
  function verhoert(text) {
    var t = String(text || "").toLowerCase().replace(/[.,!?]/g, "").replace(re(/\bkomm?(?:en)?[ -]*(?:wir )?(?:b[üi]e?s+e|b[üi]r?ste|wiese|bis er|wir sie)\b/g), "kombüse").replace(re(/\bzu ?(?:taten|dachten|daten)\b/g), "zutaten").replace(re(/\b(?:ließ|liest|liess|liesst|dies|lich|lieg|liecht) (?:mir|mit|wir|mich)\b/g), "lies mir").replace(re(/\bw[äe]c?ker\b/g), "wecker").replace(re(/^(?:weckt|weg) mi(?:ch|r)\b/g), "weck mich").replace(re(/^(?:macht|stellt|startet|stoppt|löschen)\b/), function (x) { return { macht: "mach", stellt: "stell", startet: "starte", stoppt: "stopp", "löschen": "lösche" }[x]; }).replace(re(/\brein tun\b/g), "reintun").replace(re(/\bum luft\b/g), "umluft");
    if (re(/^(?:kannst du |bitte )?(?:mir )?(?:stell|stelle|starte|start|mach|lösche|stopp|verlängere)\b/).test(t) || re(/\b(?:minuten?|stunden?)\b/).test(t) && /^t/.test(t)) t = t.replace(re(/\bt(?:ei|ai|i|a|ie)(?:l|m|n|g)[a-z]{0,3}(?: mir| mal)?\b/), "timer"); return t;
  }
  function aehnlich(a, b) { a = a.replace(/^(?:hey )?kombüse\W+(?=.)/i, ""); b = b.replace(/^kombüse (?=.)/, ""); a = klang(a); b = klang(b); return 1 - Math.min(1, abstand(a, b, 99) / Math.max(a.length, b.length, 1)); }
  // „Salz“ → passende Zutat; auch „Tomaten“ bei „Gehackte Tomaten“ und „Mehl“ bei „Weizenmehl“
  function stamm(x) { return String(x || "").toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss").replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean).map(function (w) { return /^eier?n?$/.test(w) ? "ei" : w.length > 4 ? w.replace(/(en|er|es|n|e|s)$/, "") : w; }); }
  function zutatFinden(zutaten, wort) {
    var s = stamm(wort); if (!s.length) return []; return (zutaten || []).filter(function (i) { var n = stamm(i.name); return s.every(function (w) { return n.some(function (x) { return x === w || w.length > 3 && x.slice(-w.length) === w || x.length > 3 && w.slice(-x.length) === x; }); }); });
  }
  function grad(text) { var m = /(\d{2,3})\s*(?:°\s*C?|Grad(?![a-zäöü]))(?:\s*\(?([OU][a-zäöü\/-]+(?:hitze|luft))?)?/.exec(String(text || "")); return m ? m[1] + " Grad" + (m[2] ? " " + m[2] : "") : ""; }
  var api = { VERSION: "0.1.0", vorlesen: vorlesen, haeppchen: haeppchen, sprechen: sprechen, gruppen: gruppen, geschlecht: geschlecht, LISTE: LISTE, WEITERE: WEITERE, befehl: befehl, minuten: minuten, zutatFinden: zutatFinden, grad: grad, saetze: saetze, deuten: deuten, klangFinden: klangFinden };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.StimmeKern = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
