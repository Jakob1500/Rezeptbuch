/** Kompass-Kern (26.12.2026): Welche Lebensmittelgruppen kamen in vier Wochen vor? Nur Rechnen, kein Netz, keine Anzeige.
 *  Grundsatz: Die App sieht nur, was hier gekocht oder eingetragen wurde. Sie sagt „kam selten vor“, nie „dir fehlt“ oder „Mangel“.
 *  Jede Regel nennt ihre Quelle. Alle Seiten gelesen am 26.12.2026 (STAND). */
(function (root) {
  "use strict"; var T = typeof module !== "undefined" && module.exports ? require("./teller-kern.js") : root.TellerKern;
  var STAND = "Dezember 2026", TAG = 864e5, WOCHEN4 = 28 * TAG, MIN_GERICHTE = 6;
  var DGE = "https://www.dge.de/", BZFE = "https://www.bzfe.de/", BFR = "https://www.bfr.bund.de/", QUELLEN = {
    abnehmen: ["IQWiG, Programme zum Abnehmen", "https://www.gesundheitsinformation.de/programme-und-medikamente-zum-abnehmen.html"],
    adipositas: ["DGE, Übergewicht und Adipositas", DGE + "gesunde-ernaehrung/diaetetik-und-kostformen/uebergewicht-und-adipositas/"],
    kreis: ["DGE, Ernährungskreis", DGE + "gesunde-ernaehrung/gut-essen-und-trinken/dge-ernaehrungskreis/"],
    empfehlungen: ["DGE, Gut essen und trinken", DGE + "gesunde-ernaehrung/gut-essen-und-trinken/dge-empfehlungen/"],
    fisch: ["DGE, Fisch jede Woche", DGE + "gesunde-ernaehrung/gut-essen-und-trinken/dge-empfehlungen/fisch/"],
    fleisch: ["DGE, Fleisch und Wurst", DGE + "gesunde-ernaehrung/gut-essen-und-trinken/dge-empfehlungen/fleisch-und-wurst/"],
    huelse: ["DGE, Hülsenfrüchte und Nüsse", DGE + "gesunde-ernaehrung/gut-essen-und-trinken/dge-empfehlungen/huelsenfruechte-und-nuesse/"],
    oel: ["DGE, Pflanzliche Öle", DGE + "gesunde-ernaehrung/gut-essen-und-trinken/pflanzliche-oele/"],
    obst: ["DGE, Obst und Gemüse", DGE + "gesunde-ernaehrung/gut-essen-und-trinken/obst-und-gemuese/"],
    eisen: ["DGE, Referenzwert Eisen", DGE + "wissenschaft/referenzwerte/eisen/"],
    calcium: ["DGE, Referenzwert Calcium", DGE + "wissenschaft/referenzwerte/calcium/"],
    protein: ["DGE, Referenzwert Protein", DGE + "wissenschaft/referenzwerte/protein/"],
    ballast: ["DGE, Fragen zu Ballaststoffen", DGE + "gesunde-ernaehrung/faq/ausgewaehlte-fragen-und-antworten-zu-ballaststoffen/"],
    pflanze: ["DGE, Antientzündliche Ernährung", DGE + "gesunde-ernaehrung/diaetetik-und-kostformen/antientzuendliche-ernaehrung/"],
    ballastwert: ["DGE, Richtwert Ballaststoffe", DGE + "wissenschaft/referenzwerte/ballaststoffe/"],
    jod: ["DGE, Referenzwert Jod", DGE + "wissenschaft/referenzwerte/jod/"],
    zink: ["DGE, Referenzwert Zink", DGE + "wissenschaft/referenzwerte/zink/"],
    selen: ["DGE, Referenzwert Selen", DGE + "wissenschaft/referenzwerte/selen/"],
    vitd: ["DGE, Referenzwert Vitamin D", DGE + "wissenschaft/referenzwerte/vitamin-d/"],
    vegan: ["DGE, Fragen zur veganen Ernährung", DGE + "gesunde-ernaehrung/faq/faqs-vegane-ernaehrung/"],
    schwanger: ["DGE, Schwangerschaft und Stillzeit", DGE + "gesunde-ernaehrung/gezielte-ernaehrung/ernaehrung-in-schwangerschaft-und-stillzeit/"],
    roh: ["BfR, Schutz vor Listerien (PDF)", BFR + "cm/350/verbrauchertipps-schutz-vor-lebensmittelinfektionen-mit-listerien.pdf"],
    gegart: ["BZfE, Listeriose und Toxoplasmose", BZFE + "presse/pressemeldungen-archiv/listeriose-und-toxoplasmose-in-der-schwangerschaft"],
    essen: ["BZfE, Essen in der Schwangerschaft", BZFE + "einfache-sprache/familie/essen-in-der-schwangerschaft"],
    leber: ["DGE, Fragen zu Vitamin A", DGE + "gesunde-ernaehrung/faq/ausgewaehlte-fragen-und-antworten-zu-vitamin-a/"],
    quecksilber: ["BfR, Methylquecksilber in Fisch (PDF)", BFR + "assets/01_Ver%C3%B6ffentlichungen/FAQ_deutsch/methylquecksilber-warum-schwangere-und-stillende-manche-arten-von-fisch-meiden-sollten.pdf"],
    algen: ["BfR, Jod und Algen (PDF)", BFR + "assets/01_Ver%C3%B6ffentlichungen/FAQ_deutsch/jodversorgung-in-deutschland-nicht-optimal-tipps-fuer-eine-gute-jodversorgung.pdf"],
    sport: ["DGE, Fragen zu Protein (PDF)", DGE + "fileadmin/dok/gesunde-ernaehrung/faq/DGE-FAQ-Protein-2021.pdf"]
  };
  // Name in der App; ab wie viel Gramm je Portion die Gruppe zählt (ein Teelöffel Mandeln macht noch kein Nussgericht)
  var GRUPPEN = { gemuese: ["Gemüse", 60], blatt: ["Grünes Gemüse", 40], obst: ["Obst", 50], huelse: ["Hülsenfrüchte und Tofu", 20], nuss: ["Nüsse und Samen", 8], getreide: ["Getreide", 25], vollkorn: ["Vollkorn", 25], kartoffel: ["Kartoffeln", 80],
    milch: ["Milchprodukte", 30], ei: ["Ei", 25], fisch: ["Fisch", 50], fettfisch: ["Fettreicher Fisch", 50], fleisch: ["Fleisch", 30], wurst: ["Wurst", 15], omega: ["Pflanzliche Omega-3-Quellen", 3] };
  // Reihenfolge zählt: Was zuerst passt, gilt. „“ = zählt zu keiner Gruppe
  var ZUORDNUNG = [
    [/zuckerschote|zuckermais/, ["gemuese"]],
    [/granatapfel(?!sirup)|preiselbeere/, function (n) { return /saft/.test(n) ? [] : ["obst"]; }], [/saft\b|(trauben|kürbis)kernöl|(orangen|zitronen|limetten)schale|ersatz\b|esskastanie|kartoffelmehl/, []], [/honigmelone/, ["obst"]],
    [/(vegan|pflanzlich|veggie|vegetarisch)\S*\s.*(würst|wurst|speck|bacon|schnitzel|filet|chicken|hähnchen|creme|crème|sahne)|seitan|hafer cuisine|hafer koch|hafer creme|soja[- ]?(skyr|cuisine|sahne|koch)/, []], [/soja[- ]?(mehl|schnetzel|hack|granulat|bohne)/, ["huelse"]], [/sojasprosse|mungbohnensprosse/, ["gemuese"]],
    [/brühe|bouillon|fond\b|fischsauce|fischsoße|austernsauce|sojasauce|sojasoße|sojasoss|misopaste|\bmiso\b|gewürz|muskat|kokosmilch|kokosnuss|kokosraspel|kokosöl|kokosflocken|kokoscreme|backpulver|natron|hefe|vanille|zucker|sirup|honig|senf|essig|ketchup|mayonnaise|worcester|kakaobutter|erdnussöl|sesamöl|sonnenblumenöl|olivenöl|bratöl|mandelextrakt|currypaste|tamari|speisestärke|erbsenprotein|proteinpulver|eiweißpulver/, []],
    [/leinöl|rapsöl|walnussöl|hanföl/, ["omega"]],
    [/tofu|tempeh|edamame|vegan\S*\s.*hack/, ["huelse"]],
    [/(hafer|soja|mandel|reis|dinkel|cashew|pflanzen|erbsen|haselnuss)-?(milch|drink|sahne|cuisine|joghurt|jogurt|quark|cream)|(vegan|pflanzlich)\S*\s.*(käse|joghurt|sahne|butter|frischkäse|quark|feta|parmesan|mozzarella|schmand|milch)/, []],
    [/grüne bohne|buschbohne|stangenbohne|prinzessbohne|brechbohne/, ["gemuese"]],
    [/linse|kichererbse|bohnen|bohne\b|hummus|erbse(?!nprotein)|lupine|falafel/, ["huelse"]],
    [/leinsam|chia|hanfsam|walnuss|walnüsse|walnusskern/, ["nuss", "omega"]],
    [/mandel|cashew|haselnuss|haselnüsse|erdnuss|erdnüsse|pistazie|pekan|paranuss|paranüsse|macadamia|pinienkern|sonnenblumenkern|kürbiskern|sesam|tahin|\bmohn\b|nussmus|\bnüsse\b|\bnuss\b/, ["nuss"]],
    [/hafer|vollkorn|naturreis|wildreis|quinoa|roggenschrot|dinkelschrot|grünker|buchweizen|amaranth|freekeh|pumpernickel/, ["getreide", "vollkorn"]],
    [/süßkartoffel/, ["gemuese"]], [/kartoffel|pommes|gnocchi/, ["kartoffel"]],
    [/thunfisch|kabeljau|seelachs|forelle|lachs|hering|makrele|sardine|sardelle|matjes|bückling/, function (n) { return /lachs|forelle|hering|makrele|sardine|matjes|bückling/.test(n) && !/seelachs/.test(n) ? ["fisch", "fettfisch"] : ["fisch"]; }],
    [/fisch|dorsch|zander|scholle|pangasius|rotbarsch|dorade|wolfsbarsch|garnele|shrimp|krabbe|muschel|tintenfisch|calamari|heilbutt|seehecht/, ["fisch"]],
    [/wurst|würst|salami|chorizo|speck|bacon|schinken|mortadella|pancetta|guanciale|prosciutto|cabanossi|leberkäse|nduja|merguez|kasseler/, ["wurst"]],
    [/hackfleisch|\bhack\b|rinder|\brind|schwein|hähnchen|huhn|hühner|pute|truthahn|lamm|kalb|\bente|gans\b|wild(schwein|ragout|gulasch)|\breh|hirsch|kaninchen|steak|gulasch|fleisch|geflügel|rouladen|kotelett|leber\b/, ["fleisch"]],
    [/eiernudel/, ["getreide"]], [/^eier\b|^ei\b|\bei\b|\beier\b|eigelb|eiweiß|eiklar|wachtelei/, ["ei"]],
    [/spinat|grünkohl|mangold|rucola|feldsalat|brokkoli|broccoli|pak ?choi|wirsing|kohlrabiblätter|cavolo|\bkale\b/, ["gemuese", "blatt"]],
    [/milch|joghurt|jogurt|quark|skyr|käse|parmesan|mozzarella|feta|gouda|emmentaler|ricotta|mascarpone|schmand|saure sahne|crème fraîche|creme fraiche|halloumi|burrata|kefir|cheddar|gruyère|pecorino|camembert|gorgonzola|grana|manchego|paneer|\bbrie\b|greyerzer|appenzeller|edamer|tilsiter/, ["milch"]],
    [/mehl|nudel|pasta|spaghetti|penne|fusilli|linguine|tagliatelle|lasagneplatte|farfalle|rigatoni|makkaroni|orzo|reis|brot|brötchen|baguette|toast|tortilla|wrap|couscous|bulgur|grieß|polenta|filoteig|blätterteig|pizzateig|semmel|ciabatta|naan|pita|udon|ramen|spätzle|maultasche|dinkel|graupen|panko|hirse|capellini|orecchiette|dürüm|ravioli|tortellini|kritharaki|gerste|weizenkleie|\brogge|zwieback|croissant|brezel|laugengebäck|brötche|rosinenbröt|burger bun|granola|müsli/, ["getreide"]],
    [/rosinenbröt/, ["getreide"]], [/quitte|clementine|litschi|passionsfrucht|guave|\bkaki|kumquat|sternfrucht|physalis|apfel|äpfel|birne|banane|beere|mango|ananas|orange|mandarine|pfirsich|nektarine|aprikose|pflaume|zwetschge|kirsche|traube|kiwi|melone|granatapfel|papaya|feige|dattel|maracuja|grapefruit|rosine|rhabarber|cranberr/, ["obst"]],
    [/tomate|passata|polpa|möhre|karotte|paprika(?!pulver)|zucchini|aubergine|gurke|zwiebel|schalotte|lauch|porree|kürbis|blumenkohl|kohl|sellerie|fenchel|spargel|mais(?!stärke|mehl|tortilla)|champignon|pilz|shiitake|pfifferling|seitling|salat|radieschen|rettich|rübe|rote bete|bete|artischocke|okra|pastinake|chicorée|endivie|avocado|gemüse|guacamole|sprosse|zuckerschote|morchel|enoki|radicchio|beete|daikon|suppengrün|petersilienwurzel|topinambur|schwarzwurzel|cornichon|palmherz|peperoni|jackfru|sauerampfer|chili|jalape|spitzkohl|sauerkraut|kimchi|olive|kraut\b/, ["gemuese"]]
  ];
  function gruppeVon(name) {
    var n = String(name || "").toLowerCase(); if (/pulver\b|getrocknete kräuter/.test(n) && !/milchpulver/.test(n)) return [];
    if (/butternut/.test(n)) return ["gemuese"];
    if (/butter\b|butterschmalz|margarine/.test(n) && !/(erdnuss|mandel|cashew|nuss|sesam)butter|buttermilch/.test(n)) return [];
    for (var i = 0; i < ZUORDNUNG.length; i++) if (ZUORDNUNG[i][0].test(n)) { var g = ZUORDNUNG[i][1]; return typeof g === "function" ? g(n) : g; }
    return [];
  }
  /** Gramm je Portion und Gruppe. gramm(i) liefert das Gewicht einer Zutat oder null. */
  function gramm(recipe, wiegen) {
    var o = {}, p = recipe && recipe.servings > 0 ? recipe.servings : 2;
    ((recipe && recipe.ingredients) || []).forEach(function (i) {
      if (i.optional || i.weg) return; var g = gruppeVon(i.name); if (!g.length) return; var m = wiegen(i); if (!(m > 0)) return;
      if (/(tomatenmark)/i.test(i.name)) m *= 4; // Mark ist eingekocht
      g.forEach(function (k) { o[k] = (o[k] || 0) + m / p; });
    });
    Object.keys(o).forEach(function (k) { o[k] = Math.round(o[k]); }); return o;
  }
  function gruppen(g) { return Object.keys(GRUPPEN).filter(function (k) { return g && g[k] >= GRUPPEN[k][1]; }); }

  // Wünsche: worauf jemand achten will. w = Nährwert, nach dem passende Rezepte sortiert werden; g = Gruppen, die dazu passen
  var ZIELE = [
    ["gemuese", "Mehr Gemüse", { g: ["gemuese"], text: "Fünf Portionen Obst und Gemüse am Tag, je etwa 110 Gramm.", q: "kreis" }],
    ["eiweiss", "Mehr Eiweiß", { w: "protein", g: ["huelse", "fisch", "ei", "milch"], auch: ["fleisch"], text: "Erwachsene brauchen 0,8 Gramm je Kilo Körpergewicht, ab 65 Jahren 1 Gramm. Wer mindestens fünf Stunden in der Woche trainiert, kann mehr brauchen.", q: "sport" }],
    ["ballast", "Mehr Ballaststoffe", { w: "fiber", g: ["vollkorn", "huelse", "gemuese"], text: "Mindestens 30 Gramm am Tag. Im Schnitt sind es in Deutschland 18 bis 19. Langsam steigern und genug trinken.", q: "ballast" }],
    ["eisen", "Mehr Eisen", { w: "iron", g: ["huelse", "blatt", "vollkorn"], auch: ["fleisch"], text: "Vitamin C zum Essen hilft beim Aufnehmen, zum Beispiel Paprika oder Zitronensaft. Kaffee und Tee besser mit Abstand. Ob dir Eisen fehlt, zeigt nur eine Blutuntersuchung.", q: "eisen" }],
    ["calcium", "Mehr Calcium", { w: "calcium", g: ["milch", "blatt"], text: "1000 Milligramm am Tag für Erwachsene. Gute Quellen sind Milchprodukte, Brokkoli, Grünkohl und calciumreiches Mineralwasser.", q: "calcium" }],
    ["omega3", "Mehr Omega-3", { w: "omega3", g: ["fettfisch", "omega"], text: "Fettreicher Fisch wie Lachs oder Hering. Pflanzlich: Leinöl, Rapsöl und Walnussöl.", q: "fisch" }],
    ["wfleisch", "Weniger Fleisch", { ohne: ["fleisch", "wurst"], g: ["huelse"], text: "Höchstens 300 Gramm Fleisch und Wurst in der Woche.", q: "fleisch" }],
    ["darm", "Gut für den Darm", { w: "fiber", g: ["vollkorn", "huelse", "gemuese", "nuss"], text: "Ballaststoffe aus Vollkorn, Hülsenfrüchten, Gemüse und Nüssen. Langsam steigern und genug trinken.", q: "ballast" }],
    ["pflanze", "Antientzündlich essen", { g: ["gemuese", "blatt", "huelse", "nuss", "vollkorn", "omega", "fettfisch"], text: "Damit ist gemeint: viel Pflanzliches mit Ballaststoffen und ungesättigten Fetten, also Gemüse, Hülsenfrüchte, Nüsse, Vollkorn und pflanzliche Öle. Seltener stark Verarbeitetes wie Fast Food, Fertigprodukte und süße Getränke. Die DGE nennt die Studien dazu vielversprechend. Eine Behandlung ersetzt das nicht.", q: "pflanze" }],
    ["abnehmen", "Abnehmen bei Adipositas", { g: ["gemuese", "huelse", "vollkorn"], zwei: 1, leicht: 1, text: "Beim Abnehmen zählt, auf Dauer weniger Energie zu essen, als du verbrauchst. Ob wenig Fett oder wenig Kohlenhydrate, spielt keine große Rolle. Am besten ist, was zu deinem Alltag passt und was du durchhältst. Von einseitigen Diäten raten Fachleute ab.", q: "abnehmen" }],
    ["schwanger", "Schwangerschaft", { text: "Zeigt offizielle Hinweise und warnt am Rezept vor Zutaten, die Fachstellen in der Schwangerschaft nicht empfehlen.", q: "schwanger" }]
  ];
  // Der Fokus (Jakob, 29.12.2026): genau einer, „ausgewogen“ heißt keiner davon. Gespeichert wie ein Wunsch, damit Vorschläge, Bild und Tipps ihm von selbst folgen
  var FOKUS = ["eiweiss", "ballast", "abnehmen"];
  var ZIEL = {}; ZIELE.forEach(function (z) { ZIEL[z[0]] = z[2]; });
  var SCHWANGER = ["Kein Alkohol, Kaffee nur in Maßen, nichts mit Chinin.", "Nichts Rohes vom Tier: kein rohes Fleisch, kein roher Fisch, keine Rohmilch, keine rohen Eier.", "Folsäure (400 µg am Tag) schon ab dem Kinderwunsch und bis zum Ende der 12. Woche. Erst in der Schwangerschaft damit begonnen? Dann rät die DGE zu 800 µg am Tag, besprich das mit deiner Praxis. Jod (100 bis 150 µg am Tag), bei Schilddrüsenkrankheit erst nach Rücksprache.",
    "Ein- bis zweimal in der Woche fettreicher Fisch. Ohne Fisch: DHA als Präparat (200 mg am Tag).", "Eisen zusätzlich nur, wenn ein Laborwert einen Mangel zeigt.", "Bei veganer Ernährung zusätzlich Vitamin B12 und DHA, ärztlich begleitet."];
  // Warnung am Rezept bei Wunsch „Schwangerschaft“ (Jakob, 26.12.2026). Nur was DGE, BZfE oder BfR selbst nennen. [Name, Muster, Ausnahme, Text, Quelle]
  // Kann etwas übersehen: Die Karte sagt das immer dazu und behauptet nie, ein Gericht sei unbedenklich
  var WARN = [
    ["Alkohol", /(?:^|[^h]|[^c]h)weins?\b|(?:rot|weiß|weiss|glüh|süd|perl|schaum)wein|\bwine\b|\brum\b|bier\b|\bbeer\b|likör|liqueur|\bsekt\b|prosecco|champagner|champagne|cognac|weinbrand|brandy|sherry|marsala|wodka|vodka|whisk(?:e?y)|bourbon|\bgin\b|amaretto|madeira|wermut|verm(?:o)?uth|\bsake\b|mirin|\bouzo\b|\braki\b|grappa|tequila|aperol|campari|calvados|kirschwasser|kirschgeist|obstler|rumtopf|schnaps|\bcidre\b|\bcider\b|cointreau|grand marnier|triple sec|baileys|limoncello|sambuca|pernod|pastis\b|kahl[uú]a|frangelico|advocaat|cr[eé]mant|\bcava\b|spumante|lambrusco|riesling|chardonnay|merlot|chianti|\bpinot\b/, null, "Kein Alkohol in der Schwangerschaft. Nimm zum Beispiel Brühe oder Traubensaft.", "schwanger"],
    ["Geräucherter oder roher Fisch", /(?:lachs|forelle|makrele|fisch|\baal|heilbutt|saibling|trout|salmon|mackerel)[^|]*?(?:geräuchert|gebeizt|smoked)|geräuchert\w* \S*(?:lachs|forelle|makrele|fisch|\baal|heilbutt|saibling)|räucherlachs|smoked (?:salmon|trout|mackerel|fish)|geräuchert\w* (?:lachs|forelle|makrele|fisch|aal|heilbutt)|räucher(?:forelle|makrele|fisch|aal)|stremellachs|graved|gravlax|gebeizt\w* (?:lachs|fisch)|sashimi|sushi[- ]?(?:lachs|thunfisch|fisch)|austern|oysters?\b|matjes|kaviar|caviar/, /austernpilz|austernsauce|austernsoße|austernseitling|oyster (?:sauce|mushroom)|vegan/, "Nur ganz durcherhitzt: mindestens 2 Minuten bei 70 °C im Kern. Sonst weglassen.", "roh"],
    ["Rohes Fleisch oder Rohwurst", /\bmett\b|mettwurst|tatar\b|tartare?\b|carpaccio|salami|teewurst|braunschweiger|chorizo|\bsucuk|landjäger|parmaschinken|serrano|prosciutto|rohschinken|roher schinken|schwarzwälder schinken|bresaola|pancetta|\bnduja|pepperoni/, /vegan|vegetar|gewürz|sauce tartare?|tatarsauce|seasoning/, "Nur ganz durchgegart: mindestens 2 Minuten bei 70 °C im Kern. Kalt oder als Topping nach dem Backen weglassen.", "gegart"],
    ["Rohmilch, Schimmel- oder Schmierkäse", /rohmilch|raw milk|gorgonzola|roquefort|blauschimmel|blue cheese|stilton|bavaria blu|cambozola|limburger|harzer|handkäse|korbkäse|romadur|münsterkäse|munster|esrom|tilsiter|taleggio|reblochon|vacherin/, /vegan/, "Meiden, außer der Käse wird im Gericht ganz durcherhitzt (70 °C).", "roh"],
    ["Camembert oder Brie", /camembert|\bbrie\b/, /vegan/, "Keiner aus Rohmilch, und immer ohne Rinde. Ganz durcherhitzt geht er.", "roh"],
    ["Sprossen und Keimlinge", /sprossen|keimlinge|bean ?sprouts?|alfalfa|kresse\b.*spross/, /kohlsprossen|brussels|bambus|glas|dose\b/, "Nur gekocht oder gut durchgebraten.", "roh"],
    ["Tiefgekühltes Obst, Gemüse oder Kräuter", /\btk\b|tk-|tiefkühl|tiefgekühlt|tiefgefroren|gefroren|\bfrozen\b/, /blätterteig|pizzateig|pastry|puff|garnele|shrimp|prawn|fisch|lachs|hähnchen|pommes/, "Nur durcherhitzt essen, nicht roh in Smoothie, Quark oder Dessert.", "roh"],
    ["Fertig geschnittener Salat", /salatmix|salatmischung|schnittsalat|fertigsalat|krautsalat|bagged salad|salad mix|coleslaw/, null, "Lieber einen ganzen Salat nehmen, gründlich waschen und frisch schneiden.", "roh"],
    ["Leber", /leber\b|leberwurst|leberpastete|foie gras|\blivers?\b/, /vegan/, "Sehr viel Vitamin A. Besonders in den ersten drei Monaten nicht regelmäßig und nicht viel.", "leber"],
    ["Thunfisch und andere Raubfische", /thunfisch|\btuna\b|schwertfisch|swordfish|heilbutt|halibut|\bhai\b|haifisch|schillerlocke/, /vegan/, "Kann viel Quecksilber enthalten, deshalb nur selten. Lachs oder Hering, ganz durchgegart, passen besser.", "quecksilber"],
    ["Meeresalgen", /\balgen?\b|seetang|seaweed|kombu|wakame|\bnori\b|\bkelp\b|hijiki/, /agar/, "Der Jodgehalt schwankt stark und kann zu hoch sein, vor allem bei Kombu.", "algen"],
    ["Kaffee und Energydrinks", /espresso|kaffee|coffee|energy ?drink|cold brew/, /kaffeelöffel|entkoffeiniert|decaf|kaffeesahne/, "Höchstens zwei Tassen Kaffee am Tag, das hier zählt mit. Keine Energydrinks.", "essen"],
    ["Chinin", /tonic|bitter lemon|chinin/, null, "Getränke mit Chinin meiden.", "schwanger"]
  ];
  // Nicht die ganze Zeile verwerfen: „Rotwein (oder Traubensaft mit Essig)“ enthält Alkohol. Nur das harmlose Wort selbst fällt weg
  var OHNE_ALK = /(?:(?:red|white|rice|rose|sherry|champagne|apple|cider|wine|malt|beer)[ -]+)*[a-zäöüß]*vinegar|(?:(?:rot|weiß|weiss)?wein|sherry|champagner|cidre|cider|bier)?[ -]*[a-zäöüß]*essig[a-zäöüß]*|[a-zäöüß]+[ ,(-]+(?:alkoholfrei[a-zäöüß]*|alcohol[- ]free|non-alcoholic)|[a-zäöüß]+[- ]?aroma|bourbon[- ]?vanil[a-z]*|ginger ?beer|root beer|malzbier|(?:ohne|statt|without|instead of) [a-zäöüß]+|for the sake|sekt(?:glas|gläser)/g;
  function alkohol(t) { var m = WARN[0][1].exec(String(t || "").toLowerCase().replace(/(?:alkoholfrei[a-zäöüß]*|alcohol[- ]free|non-alcoholic)[ -]+[a-zäöüß]+(?: wine\b| beer\b)?/g, " ").replace(OHNE_ALK, " ")); return m ? m[0] : ""; }
  function alkZutat(i) { return i.raw && alkohol(i.raw + " " + (i.name || "")) !== "" && !alkohol(i.raw) && WARN[0][1].test(i.raw.toLowerCase()) ? false : !!(alkohol(i.name) || alkohol(i.nameOriginal) || alkohol(i.raw)); }
  // Wird das Ei nach dem Unterrühren noch einmal heiß? Kaffee, Nudeln und Wasser kochen zählt nicht. Im Zweifel lieber warnen
  var EI_WORT = /(?:^|[^a-zäöüß])(?:ei|eier[ns]?|eigelbe?[ns]?|eischnee|eiweiß|eiklar|eimasse|eiermasse|eggs?|yolks?)(?![a-zäöüß])/g;
  function eiBleibtRoh(t) {
    if (/hart ?(?:ge)?koch|hartkoch|hard[- ]boil/.test(t)) return false; var m, von = -1; EI_WORT.lastIndex = 0; while ((m = EI_WORT.exec(t))) von = m.index; if (von < 0) return false;
    var rest = t.slice(von).replace(/(?:espresso|kaffee|wasser|nudeln|spaghetti|pasta|coffee|water)[^.,;]{0,40}(?:koch|erhitz|boil|gar)[a-zäöüß]*|(?:vom|von der) (?:herd|kochstelle|platte)|kochlöffel|(?:nudel|pasta|koch)wasser|back(?:papier|pulver)/g, " ");
    return !GAR.test(rest) && !/grad|°|airfry|heißluft|mikrowelle|microwave|waffeleisen|anschwitz|köchel|bräun|goldbraun|golden|\bwok|saut|stocken|sous/.test(rest);
  }
  var GAR = /koch|brat|back|gar(?:en|t|zieh)|grill|dünst|schmor|röst|frittier|überback|erhitz|sieden|simmer|\bbak|\bcook|\bboil|\bfry|\broast|\bheat|ofen|pfanne|dämpf|stock/i;
  function warnungen(r) {
    if (!r) return []; var raus = [], klein = function (x) { return String(x || "").toLowerCase(); }, zut = (r.ingredients || []).map(function (i) { return { n: i.name || i.raw || "", t: klein([i.name, i.nameOriginal, i.raw].join(" | ")) }; }), schritte = klein((r.steps || []).join(" ")), titel = klein([r.title, r.titleOriginal].join(" "));
    var dazu = function (name, treffer, text, q) { raus.push({ name: name, zutaten: treffer.filter(function (x, n) { return x && treffer.indexOf(x) === n; }), text: text, q: q }); };
    var alk = (r.ingredients || []).filter(alkZutat).map(function (i) { return i.name || i.raw; }), alkS = alk.length ? "" : (r.steps || []).map(alkohol).filter(Boolean)[0]; // auch, wenn der Wein nur im Schritt steht
    if (alk.length || alkS) dazu(WARN[0][0], alk.length ? alk : ["steht in der Zubereitung"], WARN[0][3], WARN[0][4]);
    WARN.slice(1).forEach(function (w) { var l = zut.filter(function (z) { return z.t.split(" | ").some(function (t) { return w[1].test(t); }) && !(w[2] && w[2].test(z.t)); }).map(function (z) { return z.n; }); if (l.length) dazu(w[0], l, w[3], w[4]); });
    var hat = function (g) { return zut.filter(function (z) { return gruppeVon(z.n).indexOf(g) !== -1; }).map(function (z) { return z.n; }); }, kalt = !GAR.test(schritte.replace(/back(?:papier|form|pulver|blech)|kochlöffel|gekühlt|gar nicht/g, "")) && !/\d ?(?:°|grad)/.test(schritte);
    var ei = hat("ei").filter(function (n) { return !/hart ?gekocht|hard[- ]boil/i.test(n); }), sichtbarWeich = /wachsweich|weich(?:es|e|en)? (?:gekochte\w* )?ei|flüssige\w* (?:dotter|eigelb|kern)|(?:dotter|eigelb)[^.]{0,30}(?:flüssig|weich bleib|cremig bleib)|pochier|runny|soft[- ]boiled|poach/.test(schritte);
    if (ei.length && (kalt && !/hart ?(?:ge)?koch/.test(schritte) || sichtbarWeich || eiBleibtRoh(schritte) || /tiramisu|mousse|mayonnaise|\bmayo\b|aioli|carbonara|hollandaise|béarnaise|zabaione|eierlikör|eggnog/.test(titel) || /eischnee[^.]*unterheben|rohe\w* ei/.test(schritte) && !/\bback(?:en|t)\b|\bbake\b/.test(schritte))) dazu("Rohes oder weiches Ei", ei, "Eier nur ganz durchgegart essen, Eigelb und Eiweiß fest.", "essen");
    var tier = hat("fleisch").concat(hat("fisch")).filter(function (n) { return !raus.some(function (x) { return x.zutaten.indexOf(n) !== -1 && x.q !== "quecksilber"; }) && !/dose|konserve|vegan/i.test(n); });
    if (tier.length && (kalt || /\bmedium\b|\brosa\b|\brare\b|blutig|glasig|innen (?:noch )?roh/.test(schritte) || /\bsteak|roastbeef|entenbrust|ceviche|poke/.test(titel + " " + klein(tier.join(" "))))) dazu("Fleisch und Fisch durchgaren", tier, "Nicht rosa, medium oder glasig: mindestens 2 Minuten bei 70 °C im Kern.", "gegart");
    return raus;
  }
  var B12 = { titel: "Vegan: an Vitamin B12 denken", text: "Pflanzen liefern kein verlässliches Vitamin B12. Die DGE rät allen, die vegan leben, dauerhaft zu einem Präparat und dazu, die Versorgung ärztlich prüfen zu lassen.", q: "vegan" };

  // Tipps fürs Fenster im Kompass, jeden Tag einer. o.nur / o.ohne = Ernährungsform; o.zu = Gruppen oder Wünsche, zu denen er passt (dann kommt er früher).
  // Jede Aussage steht auf der verlinkten Seite der DGE (nachgelesen am 29.12.2026). Neuer Tipp? Erst dort nachlesen
  var HAPPEN = [
    // nur mit dem Fokus „Abnehmen“
    ["Es muss zu dir passen", "Keine Kostform ist beim Abnehmen klar überlegen. Entscheidend ist, dass du sie im Alltag durchhältst.", "abnehmen", { zu: ["abnehmen"], fuer: "abnehmen" }],
    ["Nichts ist ganz verboten", "Ganz auf Lieblingsessen zu verzichten, klappt im Alltag oft nicht. Plane es lieber bewusst ein.", "abnehmen", { zu: ["abnehmen"], fuer: "abnehmen" }],
    ["Bewegung hilft mit", "In Studien nahmen Menschen in einem Jahr knapp zwei Kilo mehr ab, wenn sie sich 3- bis 5-mal pro Woche 30 bis 45 Minuten bewegten, zum Beispiel zügig gingen.", "abnehmen", { zu: ["abnehmen"], fuer: "abnehmen" }],
    ["Vorsicht bei Diätversprechen", "Einseitige Diäten können zu Mangelernährung führen und wirken langfristig nicht. Für Nahrungsergänzung zum Abnehmen fehlen Belege.", "abnehmen", { zu: ["abnehmen"], fuer: "abnehmen" }],
    // für alle
    ["Ein Tag entscheidet nichts", "Mal ein Tag ohne Gemüse ist nicht schlimm. Wichtig ist die Bilanz über die Woche.", "kreis"],
    ["Einmal Linsen in der Woche", "Mindestens einmal in der Woche Hülsenfrüchte: Linsen, Bohnen, Erbsen oder Kichererbsen. Eine Portion sind etwa 125 Gramm, fertig gekocht.", "kreis", { zu: ["huelse", "eiweiss"] }],
    ["Eine kleine Handvoll Nüsse", "Etwa 25 Gramm am Tag. Auch Kerne und Samen zählen.", "kreis", { zu: ["nuss"] }],
    ["Ein Drittel Vollkorn", "Mindestens ein Drittel von Brot, Nudeln, Reis und Mehl darf Vollkorn sein. Besser ist mehr. Fang mit einer Sorte an, die dir schmeckt.", "kreis", { zu: ["vollkorn", "ballast"] }],
    ["Vollkorn hält länger satt", "Es bringt auch mehr Vitamine und Mineralstoffe mit als Weißmehl.", "empfehlungen", { zu: ["vollkorn", "darm"] }],
    ["Fünfmal am Tag bunt", "Fünf Portionen Obst und Gemüse am Tag, je etwa 110 Gramm. Eine Portion passt meist noch in die Soße.", "kreis", { zu: ["gemuese"] }],
    ["Öl statt Butter", "Pflanzliche Öle liefern ungesättigte Fettsäuren und Vitamin E. Rapsöl ist für die DGE das Öl der Wahl. Als Maß genügt etwa ein Esslöffel am Tag.", "oel", { zu: ["omega", "omega3"] }],
    ["Mehr als nur ein Öl", "Neben Rapsöl empfiehlt die DGE auch Walnuss-, Lein-, Soja- und Olivenöl.", "empfehlungen", { zu: ["omega", "omega3", "pflanze"] }],
    ["Eineinhalb Liter", "Etwa so viel am Tag trinken, am besten Wasser oder ungesüßten Tee.", "empfehlungen", { zu: ["darm", "ballast"] }],
    ["Eisen und Vitamin C", "Paprika, Brokkoli oder ein Spritzer Zitrone zu Linsen und Vollkorn: So nimmt der Körper pflanzliches Eisen besser auf.", "eisen", { zu: ["eisen", "huelse"] }],
    ["Kaffee und schwarzer Tee", "Sie bremsen die Aufnahme von Eisen. Wer darauf achtet, trinkt sie lieber mit Abstand zum Essen.", "eisen", { zu: ["eisen"] }],
    ["Woher Ballaststoffe kommen", "Aus Hülsenfrüchten, Vollkorn, Nüssen, Samen, Gemüse und Obst. Ziel sind mindestens 30 Gramm am Tag.", "ballastwert", { zu: ["ballast", "darm", "huelse", "vollkorn"] }],
    ["Ballaststoffe: langsam mehr", "Steig nach und nach um und trink genug dazu. Dann macht der Bauch gut mit.", "ballast", { zu: ["ballast", "darm"] }],
    ["Eiweiß: meist reicht es schon", "Wer sich etwa vier- bis fünfmal in der Woche eine halbe Stunde bewegt, braucht nicht mehr Eiweiß als andere.", "sport", { zu: ["eiweiss"] }],
    ["Calcium steckt auch in Grünem", "Brokkoli, Grünkohl und Rucola liefern es, Samen und Nüsse ebenfalls.", "calcium", { zu: ["calcium", "blatt", "nuss"] }],
    ["Ein Blick aufs Wasser", "Mineralwasser mit mehr als 150 Milligramm Calcium je Liter hilft spürbar mit. Die Zahl steht auf dem Etikett.", "calcium", { zu: ["calcium"] }],
    ["Jodsalz in der Küche", "Jodiertes Salz ist eine einfache Quelle. Auch Brot gibt es damit gebacken.", "jod"],
    ["Vitamin D kommt vom Licht", "Der größte Teil entsteht mit Sonnenlicht in der Haut. Nur wenige Lebensmittel enthalten es.", "vitd"],
    ["Paranüsse: zwei genügen", "Mehr als zwei am Tag sollten es nicht sein, denn sie reichern Radium an.", "selen", { zu: ["nuss"] }],
    // alles
    ["Fleisch in Maßen", "Höchstens 300 Gramm Fleisch und Wurst in der Woche. Weniger oder gar keins geht auch.", "fleisch", { nur: ["alles"], zu: ["fleisch", "wfleisch"] }],
    ["Halb Fleisch, halb Linsen", "In Bolognese und Chili ersetzen Linsen leicht die Hälfte vom Hack. So kommt auch gleich die Portion Hülsenfrüchte zusammen.", "empfehlungen", { nur: ["alles"], zu: ["fleisch", "wfleisch", "huelse"] }],
    ["Was Fleisch gut kann", "Es liefert Eisen, das der Körper gut verwertet, dazu Selen und Zink. Dafür genügt wenig.", "empfehlungen", { nur: ["alles"], zu: ["eisen"] }],
    ["Aufs Brot statt Wurst", "Hummus oder ein Bohnenaufstrich zählen als Hülsenfrüchte, und die Wurst wird weniger.", "empfehlungen", { nur: ["alles"], zu: ["fleisch", "wfleisch", "huelse"] }],
    // mit Fisch
    ["Fisch, ein- bis zweimal", "Fettreicher Fisch wie Lachs, Hering, Makrele oder Forelle bringt Omega-3 mit.", "fisch", { nur: ["alles", "pescetarisch"], zu: ["fisch", "omega3"] }],
    ["Jod aus dem Meer", "Seefisch gehört zu den besten Jodquellen.", "jod", { nur: ["alles", "pescetarisch"], zu: ["fisch"] }],
    ["Fetter Fisch und Vitamin D", "Er gehört zu den wenigen Lebensmitteln, die Vitamin D enthalten. Eier und manche Pilze auch.", "vitd", { nur: ["alles", "pescetarisch"], zu: ["fisch", "fettfisch"] }],
    ["Fisch mit gutem Gewissen", "Am besten aus nachhaltigen Quellen. Ein- bis zweimal in der Woche genügt.", "empfehlungen", { nur: ["alles", "pescetarisch"], zu: ["fisch"] }],
    ["Pescetarisch: Eisen mitdenken", "Ohne Fleisch kommt Eisen vor allem aus Vollkorn, Hülsenfrüchten und Gemüse. Zitrone oder Paprika dazu hilft.", "eisen", { nur: ["pescetarisch"], zu: ["eisen", "huelse"] }],
    ["Fisch ist nicht jeden Tag nötig", "An den anderen Tagen bringen Linsen, Bohnen, Eier und Nüsse Zink mit.", "zink", { nur: ["pescetarisch"], zu: ["huelse"] }],
    // vegetarisch
    ["Vegetarisch: Eisen im Blick", "Vollkorn, Hülsenfrüchte und Gemüse liefern es. Aus Pflanzen nimmt der Körper Eisen schlechter auf, mit Vitamin C klappt es besser.", "eisen", { nur: ["vegetarisch"], zu: ["eisen", "huelse", "blatt"] }],
    ["Vegetarisch: Jod ohne Fisch", "Milch und Eier können viel Jod enthalten, je nach Futter der Tiere. Jodsalz ergänzt das.", "jod", { nur: ["vegetarisch"] }],
    ["Vegetarisch: Zink", "Es steckt in Eiern, Milchprodukten, Hülsenfrüchten, Vollkorn und Nüssen.", "zink", { nur: ["vegetarisch"], zu: ["huelse", "nuss", "vollkorn"] }],
    ["Käse muss nicht jedes Mal sein", "Auch vegetarisch gilt: einmal in der Woche Hülsenfrüchte, jeden Tag eine Handvoll Nüsse.", "empfehlungen", { nur: ["vegetarisch"], zu: ["huelse", "nuss"] }],
    ["Vegetarisch: Omega-3", "Lein-, Walnuss- und Rapsöl liefern es pflanzlich. Leinöl passt gut in Quark.", "fisch", { nur: ["vegetarisch"], zu: ["omega", "omega3"] }],
    // vegan
    [B12.titel, B12.text, B12.q, { nur: ["vegan"], zu: ["omega", "blatt"] }],
    ["Vegan: worauf achten", "Neben Vitamin B12 lohnt ein Blick auf Eiweiß, Omega-3, Calcium, Eisen, Zink, Selen und Jod.", "vegan", { nur: ["vegan"] }],
    ["Vegan: Calcium", "Brokkoli, Grünkohl, Rucola, Samen und Nüsse. Dazu ein Mineralwasser mit mehr als 150 Milligramm Calcium je Liter.", "calcium", { nur: ["vegan"], zu: ["calcium", "blatt"] }],
    ["Pflanzendrink: Etikett lesen", "Als Ersatz für Milch zählt, ob Calcium, Jod, Vitamin B2 und B12 zugesetzt sind.", "empfehlungen", { nur: ["vegan"], zu: ["calcium"] }],
    ["Vegan: Selen", "Kohl, Zwiebeln, Pilze, Spargel und Hülsenfrüchte liefern es.", "selen", { nur: ["vegan"], zu: ["gemuese", "huelse"] }],
    ["Vegan: Jod", "Jodiertes Salz in der Küche ist die einfachste Quelle, denn Fisch, Milch und Eier fallen weg.", "vegan", { nur: ["vegan"] }],
    ["Vegan: Omega-3", "Leinöl, Walnussöl und Rapsöl gehören regelmäßig dazu. Leinöl passt gut über Kartoffeln.", "vegan", { nur: ["vegan"], zu: ["omega", "omega3"] }],
    ["Einweichen lohnt sich", "Eingeweichte Hülsenfrüchte, Gekeimtes und Sauerteig: Dabei wird Phytat abgebaut, und Zink wird besser verfügbar.", "zink", { nur: ["vegetarisch", "vegan"], zu: ["huelse", "vollkorn"] }]
  ];
  // fuer: Tipps, die nur sieht, wer diesen Fokus gewählt hat
  function wissen(diet, offen) { diet = diet || "alles"; return HAPPEN.filter(function (h) { var f = h[3] || {}; return !(f.nur && f.nur.indexOf(diet) === -1) && !(f.fuer && (offen || []).indexOf(f.fuer) === -1); }); }
  /** Der Tipp für heute. offen = worauf es gerade ankommt (Hinweise des Kompasses und eigene Wünsche): jeden zweiten Tag daraus, sonst der Reihe nach */
  function happen(jetzt, diet, offen) {
    var l = wissen(diet, offen), d = Math.floor(jetzt / TAG), nah = l.filter(function (h) { return h[3] && (h[3].zu || []).some(function (z) { return (offen || []).indexOf(z) !== -1; }); }), rest = l.filter(function (h) { return nah.indexOf(h) === -1; });
    var h = nah.length && (d % 2 || !rest.length) ? nah[Math.floor(d / 2) % nah.length] : nah.length ? rest[Math.floor(d / 2) % rest.length] : l[d % l.length]; return { titel: h[0], text: h[1], q: h[2], zu: (h[3] || {}).zu || [] };
  }

  /** eintraege: [{t: Zeit, g: {gruppe: Gramm je Portion}, m: "frueh|mittag|abend|snack"}]
   *  Ergebnis: n Gerichte, genug, zahl je Gruppe, hinweise (sortiert, stark = darf auf die Startseite), gut */
  function auswertung(eintraege, o) {
    o = o || {}; var jetzt = o.jetzt || Date.now(), diet = o.diet || "alles", ziele = o.ziele || [], l = (eintraege || []).filter(function (e) { return (e.k || !e.g || Object.keys(e.g).length) && e.t > jetzt - WOCHEN4 && e.t <= jetzt + TAG; });
    var haupt = l.filter(function (e) { return e.m !== "snack" && e.m !== "frueh"; }), zahl = {}, summe = {}; Object.keys(GRUPPEN).forEach(function (k) { zahl[k] = 0; summe[k] = 0; });
    l.forEach(function (e) { gruppen(e.g).forEach(function (k) { zahl[k]++; }); Object.keys(e.g || {}).forEach(function (k) { if (k in summe) summe[k] += e.g[k]; }); });
    var n = l.length, aus = { n: n, genug: n >= MIN_GERICHTE, fehlen: Math.max(0, MIN_GERICHTE - n), zahl: zahl, hinweise: [], gut: [] }; if (!aus.genug) return aus;
    var fleischlos = diet !== "alles", ohneFisch = diet === "vegetarisch" || diet === "vegan";
    var soll = Math.max(1, Math.min(4, Math.round(n / 5))); // einmal in der Woche, aber nicht mehr, als bei so wenigen Gerichten zu erwarten ist
    var selten = function (k, ist, titel, text, q, extra) { aus.hinweise.push(Object.assign({ k: k, art: "selten", stark: ist === 0 && n >= 10, titel: titel, text: text, q: q }, extra)); };
    var wie = function (z) { return z === 0 ? "kein Mal" : z === 1 ? "einmal" : z + "-mal"; };
    if (zahl.huelse < soll) selten("huelse", zahl.huelse, "Hülsenfrüchte kamen selten vor", "In " + n + " Gerichten " + wie(zahl.huelse) + ". Empfohlen ist mindestens einmal in der Woche.", "huelse", { sucht: ["huelse"] }); else aus.gut.push("huelse");
    if (!ohneFisch) { if (zahl.fisch < soll) selten("fisch", zahl.fisch, "Fisch kam selten vor", "In " + n + " Gerichten " + wie(zahl.fisch) + ". Empfohlen ist ein- bis zweimal in der Woche. Magst du keinen Fisch: Leinöl, Rapsöl und Walnussöl liefern pflanzliches Omega-3.", "fisch", { sucht: ["fisch"] }); else aus.gut.push("fisch"); }
    else if (zahl.omega < soll) selten("omega", zahl.omega, "Pflanzliches Omega-3 kam selten vor", "Leinöl, Rapsöl, Walnüsse, Lein- oder Hanfsamen: in " + n + " Gerichten " + wie(zahl.omega) + ".", "vegan", { sucht: ["omega"] }); else aus.gut.push("omega");
    var mitG = haupt.filter(function (e) { return (e.g || {}).gemuese >= GRUPPEN.gemuese[1]; }).length;
    if (haupt.length >= 5) { if (mitG < haupt.length / 2) selten("gemuese", mitG, "Gemüse darf öfter dabei sein", "In " + mitG + " von " + haupt.length + " Gerichten war eine gute Menge Gemüse. Empfohlen sind fünf Portionen Obst und Gemüse am Tag.", "kreis", { sucht: ["gemuese"], stark: haupt.length >= 10 && mitG < haupt.length / 5 }); else aus.gut.push("gemuese"); }
    if (zahl.getreide >= 5) { if (zahl.vollkorn < zahl.getreide / 3) selten("vollkorn", zahl.vollkorn, "Vollkorn kam selten vor", "Bei " + zahl.vollkorn + " von " + zahl.getreide + " Gerichten mit Nudeln, Reis, Brot oder Mehl. Empfohlen ist mindestens ein Drittel.", "kreis", { sucht: ["vollkorn"], stark: false }); else aus.gut.push("vollkorn"); }
    if (zahl.nuss < soll) selten("nuss", zahl.nuss, "Nüsse und Samen kamen selten vor", "Eine kleine Handvoll am Tag ist empfohlen. Vielleicht isst du sie nebenbei, das sieht die App nicht.", "huelse", { sucht: ["nuss"], stark: false }); else aus.gut.push("nuss");
    if (fleischlos && zahl.blatt < soll) selten("blatt", zahl.blatt, "Grünes Gemüse kam selten vor", "Spinat, Brokkoli oder Grünkohl liefern Eisen und Calcium. Ohne Fleisch rät die DGE zu mehr davon.", "kreis", { sucht: ["blatt"], stark: false });
    if (diet === "alles") { var fl = summe.fleisch + summe.wurst, wo = Math.round(fl / 4 / 10) * 10; // Untergrenze: Was außerhalb gegessen wird, kommt noch dazu
      if (wo > 300) aus.hinweise.push({ k: "fleisch", art: "viel", stark: wo > 600, titel: "Fleisch und Wurst kamen oft vor", text: "Etwa " + wo + " Gramm je Person und Woche. Empfohlen sind höchstens 300 Gramm.", q: "fleisch", sucht: ["huelse"], ohne: ["fleisch", "wurst"] }); else aus.gut.push("fleisch"); }
    var wunsch = {}; ziele.forEach(function (z) { var x = ZIEL[z]; if (x) { (x.g || []).forEach(function (k) { wunsch[k] = 1; }); (x.ohne || []).forEach(function () { wunsch.fleisch = 1; }); } });
    aus.hinweise.forEach(function (h, i) { h.rang = (h.stark ? 0 : 10) + (wunsch[h.k] ? 0 : 5) + i / 10; }); aus.hinweise.sort(function (a, b) { return a.rang - b.rang; }); return aus;
  }
  /** Fünf Blätter für das Kompass-Bild: 0 selten, 1 ab und zu, 2 oft. zeigt = Blatt, auf das die Nadel zeigt, oder "" */
  function rose(aus, diet) {
    var l = ["huelse", "gemuese", "vollkorn", "nuss", diet === "vegetarisch" || diet === "vegan" ? "omega" : "fisch"], erste = (aus.hinweise || []).filter(function (h) { return l.indexOf(h.k) !== -1 || h.sucht.some(function (k) { return l.indexOf(k) !== -1; }); })[0];
    return { l: l.map(function (k) { var z = aus.zahl[k] || 0, h = (aus.hinweise || []).filter(function (x) { return x.k === k; })[0]; return { k: k, s: !aus.genug || !z ? 0 : (aus.gut || []).indexOf(k) !== -1 ? 2 : h && h.stark ? 0 : 1, z: z }; }), zeigt: !aus.genug || !erste ? "" : l.indexOf(erste.k) !== -1 ? erste.k : erste.sucht.filter(function (k) { return l.indexOf(k) !== -1; })[0] };
  }
  /** Gruppen für die Anzeige: „Grünes Gemüse“ statt „Gemüse, Grünes Gemüse“ */
  function anzeige(g) { var da = gruppen(g), hat = function (k) { return da.indexOf(k) !== -1; }; return da.filter(function (k) { return k !== "omega" && !(k === "gemuese" && hat("blatt")) && !(k === "getreide" && hat("vollkorn")) && !(k === "fisch" && hat("fettfisch")); }); }
  /** Pluspunkte für den Wochenvorschlag: selten gegessene Gruppen und eigene Wünsche. Klein genug, dass Vorrat und Lieblinge weiter zählen */
  function punkte(g, aus, ziele) {
    var da = gruppen(g), p = 0; ((aus && aus.hinweise) || []).forEach(function (h) { if (h.sucht.some(function (k) { return da.indexOf(k) !== -1; }) && !(h.ohne || []).some(function (k) { return da.indexOf(k) !== -1; })) p += h.stark ? 2.5 : 1.5; });
    (ziele || []).forEach(function (z) { var x = ZIEL[z]; if (!x) return; if ((x.g || []).some(function (k) { return da.indexOf(k) !== -1; })) p += 0.8; if ((x.ohne || []).some(function (k) { return da.indexOf(k) !== -1; })) p -= 1.5; }); return Math.max(-2, Math.min(5, p));
  }
  /** Eigene Rezepte zu einem Wunsch, das beste zuerst. liste: [{g, werte, …}]. Der Nährwert allein reicht nicht: Es muss auch eine der genannten Quellen drin sein (sonst zählten Käsenudeln als „Mehr Eisen“) */
  // Ab hier gilt ein Rezept als gute Quelle: etwa ein Viertel des Tageswerts der DGE je Portion
  var AB = { protein: 15, fiber: 8, iron: 3.5, calcium: 250, omega3: 0.3 };
  function passend(liste, ziel) {
    var x = ZIEL[ziel]; if (!x || !(x.g || x.w)) return [];
    if (x.leicht) { var pas = liste.filter(function (r) { return x.g.filter(function (k) { return gruppen(r.g).indexOf(k) !== -1; }).length >= 2; }), kc = function (r) { return r.werte && r.werte.kcal > 0 ? r.werte.kcal : 1e6; }; return pas.sort(function (a, b) { return kc(a) - kc(b); }); } // wenig Kalorien je Portion zuerst
    return liste.map(function (r) { var da = gruppen(r.g), hat = (x.g || []).filter(function (k) { return da.indexOf(k) !== -1; }).length, weg = (x.ohne || []).some(function (k) { return da.indexOf(k) !== -1; }); return { r: r, p: weg ? -1 : x.w ? (r.werte && r.werte[x.w] >= AB[x.w] && (hat || (x.auch || []).some(function (k) { return da.indexOf(k) !== -1; })) ? r.werte[x.w] : -1) : hat }; })
      .filter(function (y) { return y.p > 0; }).sort(function (a, b) { return b.p - a.p; }).map(function (y) { return y.r; });
  }
  // Welches Blatt im Bild zu einem Wunsch gehört. Calcium (vor allem Milch) hat keins, dafür steht die Zeile darunter
  var ZIEL_BLATT = { abnehmen: ["gemuese", "huelse", "vollkorn"], gemuese: ["gemuese"], eiweiss: ["huelse", "fisch"], ballast: ["vollkorn", "huelse", "gemuese"], eisen: ["huelse", "vollkorn"], omega3: ["fisch", "omega"], wfleisch: ["huelse"], darm: ["vollkorn", "huelse", "gemuese", "nuss"], pflanze: ["gemuese", "huelse", "nuss", "vollkorn", "omega"] };
  /** War das, worauf jemand achtet, wirklich im Essen? Zählt nur, was da ist, ohne Note. n Einträge in vier Wochen, treffer davon passend, wochen (älteste zuerst), l = die passenden Einträge, neueste zuerst.
   *  Nährwert-Wünsche: dieselbe Schwelle wie passend(). Fehlt der Wert (Mahlzeit nur mit Gruppen eingetragen), zählt die Zutatengruppe. „Antientzündlich“: mindestens zwei der Gruppen. „Weniger Fleisch“: Gerichte ohne Fleisch und Wurst */
  function zielStand(eintraege, ziel, o) {
    var x = ZIEL[ziel], jetzt = (o && o.jetzt) || Date.now(), aus = { n: 0, treffer: 0, wochen: [0, 1, 2, 3].map(function () { return { n: 0, t: 0 }; }), l: [] }; if (!x || !(x.g || x.w)) return null;
    (eintraege || []).forEach(function (e) {
      if (!(e.k || !e.g || Object.keys(e.g).length) || e.t <= jetzt - WOCHEN4 || e.t > jetzt + TAG) return;
      var da = gruppen(e.g), hat = (x.g || []).filter(function (k) { return da.indexOf(k) !== -1; }).length, wert = x.w && e.w && e.w[x.w] != null, auch = (x.auch || []).some(function (k) { return da.indexOf(k) !== -1; });
      var ja = x.ohne ? !x.ohne.some(function (k) { return da.indexOf(k) !== -1; }) : wert ? e.w[x.w] >= AB[x.w] && (hat > 0 || auch) : hat >= (ziel === "pflanze" || x.zwei ? 2 : 1), w = aus.wochen[3 - Math.min(3, Math.max(0, Math.floor((jetzt - e.t) / (7 * TAG))))];
      aus.n++; w.n++; if (ja) { aus.treffer++; w.t++; aus.l.push(e); }
    });
    aus.l.sort(function (a, b) { return b.t - a.t; }); return aus;
  }
  /** Startseite nur selten: höchstens alle 14 Tage, und nur wenn kaum gekocht wurde oder etwas über Wochen gar nicht vorkam */
  function karte(eintraege, o) {
    var jetzt = o.jetzt || Date.now(); if (!o.seit || jetzt - o.seit < 14 * TAG || o.gezeigt && jetzt - o.gezeigt < 14 * TAG) return null;
    var letzte = (eintraege || []).filter(function (e) { return e.t > jetzt - 14 * TAG; }).length; if (letzte <= 2) return { art: "selten-gekocht", n: letzte };
    var h = auswertung(eintraege, o).hinweise.filter(function (x) { return x.stark; })[0]; return h ? { art: "hinweis", h: h } : null;
  }
  /** Von außen (Sicherungsdatei): nur bekannte Felder in der erwarteten Form */
  function sauber(l) {
    return (Array.isArray(l) ? l : []).filter(function (e) { return e && typeof e === "object" && e.t > 1e12 && e.t < 1e13; }).slice(-3000).map(function (e) {
      var x = { t: +e.t, g: {} }; if (typeof e.id === "string") x.id = e.id.slice(0, 80); if (typeof e.n === "string") x.n = e.n.slice(0, 120); if (/^(frueh|mittag|abend|snack)$/.test(e.m)) x.m = e.m; if (e.k === 1) x.k = 1; if (+e.p > 0 && +e.p <= 10 && +e.p !== 1) x.p = +e.p; if (T && e.z) x.z = T.sauber(e.z); if (T && Array.isArray(e.o)) x.o = e.o.filter(function (n) { return typeof n === "string"; }).map(function (n) { return n.slice(0, 60); }).slice(0, 8);
      Object.keys(GRUPPEN).forEach(function (k) { var v = e.g && +e.g[k]; if (v > 0 && v < 5000) x.g[k] = v; });
      if (e.w && typeof e.w === "object") { x.w = {}; ["kcal", "protein", "carbs", "fat", "fiber", "iron", "calcium", "omega3"].forEach(function (k) { var v = +e.w[k]; if (e.w[k] != null && isFinite(v) && v >= 0 && v < 1e5) x.w[k] = v; }); } return x;
    });
  }
  /** Tabelle zum Herunterladen. Felder, die eine Tabellen-App als Formel lesen würde, bekommen ein Hochkomma */
  function tabelle(l) {
    var f = function (x) { x = String(x == null ? "" : x).replace(/[\r\n]+/g, " "); if (/^[=+\-@\t]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; }, z = function (x) { return x == null ? "" : String(x).replace(".", ","); }, mm = { frueh: "Frühstück", mittag: "Mittag", abend: "Abend", snack: "Snack" };
    return "\ufeff" + ["Datum;Mahlzeit;Gericht;Gruppen;kcal;Eiweiß g;Kohlenhydrate g;Fett g;Ballaststoffe g;Eisen mg;Calcium mg;Omega-3 g;Portionen"].concat(l.slice().sort(function (a, b) { return a.t - b.t; }).map(function (e) {
      var d = new Date(e.t), w = e.w || {}, p = function (n) { return (n < 10 ? "0" : "") + n; }; return [p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear(), mm[e.m] || "", f(e.n), f(gruppen(e.g).map(function (k) { return GRUPPEN[k][0]; }).join(", ")), z(w.kcal), z(w.protein), z(w.carbs), z(w.fat), z(w.fiber), z(w.iron), z(w.calcium), z(w.omega3), z(e.p || 1)].join(";"); })).join("\r\n") + "\r\n";
  }
  var api = { STAND: STAND, QUELLEN: QUELLEN, GRUPPEN: GRUPPEN, ZIELE: ZIELE, ZIEL: ZIEL, SCHWANGER: SCHWANGER, warnungen: warnungen, alkohol: alkohol, GAR: GAR, B12: B12, HAPPEN: HAPPEN, MIN_GERICHTE: MIN_GERICHTE, gruppeVon: gruppeVon, gramm: gramm, gruppen: gruppen, anzeige: anzeige, auswertung: auswertung, FOKUS: FOKUS, punkte: punkte, passend: passend, karte: karte, happen: happen, wissen: wissen, sauber: sauber, tabelle: tabelle, rose: rose, zielStand: zielStand, ZIEL_BLATT: ZIEL_BLATT };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.AusgewogenKern = api;
})(typeof window !== "undefined" ? window : this);
