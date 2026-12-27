/** Kinder im Haushalt: Portionen nach Stufe und Hinweise am Rezept (Jakob, 26.12.2026). Rechnet nur, kennt weder App noch Speicher.
 *  Jede Regel nennt eine offizielle Quelle. Kann etwas übersehen: Die App sagt das immer dazu und nennt nie ein Gericht „geeignet“. */
(function (root, factory) { if (typeof module === "object" && module.exports) module.exports = factory(require("./ausgewogen-kern.js")); else root.KinderKern = factory(root.AusgewogenKern); })(typeof self !== "undefined" ? self : this, function (KP) {
  "use strict";
  var BZFE = "https://www.bzfe.de/", BFR = "https://www.bfr.bund.de/";
  var QUELLEN = {
    energie: ["DGE, Richtwerte für die Energiezufuhr", "https://www.dge.de/wissenschaft/referenzwerte/energie/"],
    hand: ["Verbraucherzentrale, Speiseplan für Kinder", "https://www.verbraucherzentrale.de/wissen/lebensmittel/gesund-ernaehren/tipps-zum-speiseplan-fuer-kinder-10729"],
    honig: ["BfR, Fragen zum Botulismus", BFR + "fragen-und-antworten/thema/selten-aber-vermeidbar-fragen-und-antworten-zum-botulismus/"],
    roh: ["BfR, Schutz vor Lebensmittelinfektionen", BFR + "fragen-und-antworten/thema/lebensmittelinfektionen-im-privathaushalt-quellen-erkennen-risiken-vermeiden/"],
    nuss: ["BfR, Erstickungsgefahr durch Nüsse", BFR + "presseinformation/erstickungsgefahr-von-kleinkindern-durch-nuesse/"],
    klein: ["BZfE, Weihnachtsessen mit Kleinkindern", BZFE + "presse/pressemeldungen-archiv/weihnachtsessen-mit-kleinkindern"],
    kleinkind: ["BZfE, Essen für Kleinkinder", BZFE + "einfache-sprache/familie/essen-fuer-kleinkinder"],
    brei: ["BZfE, Babys erster Brei", BZFE + "presse/pressemeldungen-archiv/babys-erster-brei"],
    beikost: ["BZfE, Schritt für Schritt zur Beikost", BZFE + "presse/pressemeldungen-archiv/schritt-fuer-schritt-zur-beikost"]
  };
  // Name, Zusatz, kcal am Tag (DGE, PAL 1,4, Mittel aus m und w; Erwachsene 25 bis unter 51 Jahre: 2050). Baby isst noch keine eigene Portion mit, ab 13 zählt eine ganze
  var ERWACHSEN = 2050, STUFEN = [["baby", "Baby mit Beikost", "unter 1 Jahr", 0], ["klein", "Kleinkind", "1 bis 3 Jahre", 1150], ["kita", "Kindergartenkind", "4 bis 6 Jahre", 1350], ["schule", "Schulkind", "7 bis 9 Jahre", 1600], ["gross", "Großes Schulkind", "10 bis 12 Jahre", 1800], ["jugend", "Teenager", "ab 13 Jahren", 2050]];
  var STUFE = {}; STUFEN.forEach(function (s) { STUFE[s[0]] = s; });
  var PORTIONEN = [0.25, 0.5, 0.75, 1];
  function anteil(k) { return k && STUFE[k.s] ? (k.p != null ? k.p : STUFE[k.s][3] / ERWACHSEN) : 0; }
  function halb(n) { return Math.round(n * 2) / 2; }
  /** wer: "alle", "gross" (nur Erwachsene) oder "kind" (nur Kinder); immer auf halbe Portionen */
  function portionen(erwachsene, kinder, wer) {
    var k = (kinder || []).reduce(function (s, x) { return s + anteil(x); }, 0); return wer === "gross" ? erwachsene : wer === "kind" ? Math.max(0.5, halb(k)) : halb(erwachsene + k);
  }
  function sauber(l) {
    return Array.isArray(l) ? l.filter(function (k) { return k && typeof k === "object" && typeof k.s === "string" && STUFE.hasOwnProperty(k.s); }).slice(0, 8).map(function (k) { var o = { s: k.s }; if (PORTIONEN.indexOf(k.p) !== -1) o.p = k.p; if (/^20\d\d-(0[1-9]|1[0-2])$/.test(k.seit)) o.seit = k.seit; return o; }) : [];
  }

  // Schlüssel, Name zum Ein- und Ausschalten, Erklärung, Stufen, Quelle
  var WARNEN = [
    ["honig", "Honig im ersten Jahr", "Honig kann Keime enthalten, die für Babys gefährlich sind. Kinder unter einem Jahr sollen keinen Honig essen.", ["baby"], "honig"],
    ["roh", "Rohes vom Tier", "Rohes Fleisch, Rohwurst, roher Fisch, Rohmilch und rohe Eier können Keime enthalten. Kleine Kinder werden davon leichter schwer krank.", ["baby", "klein", "kita"], "roh"],
    ["stueck", "Nüsse und kleine, harte Stücke", "Kleine Kinder verschlucken sich daran leicht, und Nussstücke können in die Atemwege geraten.", ["baby", "klein", "kita"], "nuss"],
    ["alkohol", "Alkohol im Essen", "Essen mit Alkohol ist für Kinder in keinem Alter geeignet.", ["baby", "klein", "kita", "schule", "gross", "jugend"], "klein"],
    ["salz", "Salz und Schärfe", "Babys brauchen kein Salz. Für Kleinkinder sparsam salzen und nicht zu scharf kochen.", ["baby", "klein"], "kleinkind"]
  ];
  var HONIG = /honig|\bhoney\b/, KEIN_HONIG = /honigmelone|honeydew/, ROHMILCH = /rohmilch|raw milk/;
  var NUSS = /mandel|cashew|haselnuss|haselnüsse|erdnuss|erdnüsse|walnuss|walnüsse|walnusskern|pistazie|pekan|paranuss|paranüsse|macadamia|nussmi(?:schung|x)|nuss-mix|studentenfutter|trail mix|\bnüssen?\b|(?:^|[ |,(])nüssen?\b|\bnuss\b|nusskern|\bnuts?\b|almond|peanut|walnut|pecan|hazelnut/;
  // „für die Sauce“ macht Erdnüsse nicht ungefährlich, „Erdnusssauce“ schon. Crunchy-Mus hat Stücke
  var KEINE_NUSS = /gemahlen|\bground\b|muskat|nutmeg|(?:nuss|nüsse|mandel|cashew|pistazien?|haselnuss|nougat|nut|almond)s?[- ]?(?:mus|butter|creme|milch|drink|milk|soße|sauce|öl|oil|mehl|flour|likör|extrakt|extract|aroma)(?![^|]*(?:crunch|stück|chunky))/;
  var KERNE = /sonnenblumenkern|kürbiskern|pinienkern|sunflower seed|pumpkin seed|pine nut/, HART = /karotte|möhre|kohlrabi|rettich|radieschen|carrot/, ZERKLEINERT = /raspel|reib|gerieben|pürier|gehobelt|grate|blend|mixer/;
  var KLEIN = /rosine|sultanine|korinthe|cranberr|raisin|weintraube|\btrauben?\b|\bgrapes?\b|kirschtomate|cherrytomate|cocktailtomate|datteltomate|cherry tomato|heidelbeere|blaubeere|blueberr|johannisbeere|\bpopcorn\b/, KEIN_KLEIN = /saft|sirup|marmelade|konfitüre|gelee|kernöl|traubenkern|passiert|püree/;
  var SCHARF = /chili|chilli|cayenne|sriracha|sambal|harissa|jalape|tabasco|peperoni|habanero|gochu|wasabi|currypaste|curry paste|\bscharf|piment d|pul biber/, NICHT_SCHARF = /nicht scharf|mild|chili ?sin|süße chili/;
  var SALZ = /salz|würz|pfeffer|brühe|bouillon|fond\b|soja|miso|fischsauce|\bsalt|season/i, GAR = /koch|köchel|dünst|dämpf|\bgar(?:en|t|\b)|weich|schmor|back(?:en|t|ofen)|simmer|\bboil|\bcook/i;
  var ROH_NAMEN = { "Geräucherter oder roher Fisch": 1, "Rohes Fleisch oder Rohwurst": 1, "Rohes oder weiches Ei": 1, "Fleisch und Fisch durchgaren": 1 };
  function klein(x) { return String(x || "").toLowerCase(); }
  /** Hinweise zum Rezept. o: aus = { honig: true } abgeschaltet, mag = Zutaten, die ein Kind nicht mag, passt(r, wort) = Suche der App
   *  Ergebnis: [{ k, titel, text, q, zutaten: [Name], idx: [Nummer der Zutat] }] */
  function hinweise(r, kinder, o) {
    o = o || {}; var st = (kinder || []).map(function (k) { return k.s; }), raus = []; if (!r || !st.length) return raus;
    var zut = (r.ingredients || []).map(function (i, n) { return { n: n, name: i.name || i.raw || "", weg: i.weg, t: klein([i.name, i.nameOriginal, i.raw].join(" | ")), eigen: klein([i.name, i.nameOriginal].join(" | ")) }; }).filter(function (z) { return !z.weg; });
    var an = function (k) { var w = WARNEN.filter(function (x) { return x[0] === k; })[0]; return !(o.aus || {})[k] && w[3].some(function (s) { return st.indexOf(s) !== -1; }); };
    var dazu = function (k, titel, l, text, q) { var namen = l.map(function (z) { return z.name; }); raus.push({ k: k, titel: titel, text: text, q: q, zutaten: namen.filter(function (x, n) { return namen.indexOf(x) === n; }), idx: l.map(function (z) { return z.n; }).filter(function (n) { return n >= 0; }) }); };
    var mit = function (ja, nein) { return zut.filter(function (z) { return ja.test(z.t) && !(nein && nein.test(z.t)); }); };
    var schwanger = KP.warnungen({ title: r.title, titleOriginal: r.titleOriginal, steps: r.steps, ingredients: (r.ingredients || []).filter(function (i) { return !i.weg; }) }), aus = function (namen) { return zut.filter(function (z) { return namen.indexOf(z.name) !== -1; }); }, l;
    // Steht es nur in der Zubereitung („mit Honig süßen“), zählt es auch
    var schritte = klein((r.steps || []).join(" ")), kalt = !KP.GAR.test(schritte.replace(/back(?:papier|form|pulver)|kochlöffel/g, "")), nurText = function (ja, nein) { var w = schritte.replace(/ohne [a-zäöüß]+/g, " ").split(/[.;:,]/).filter(function (s) { return ja.test(s) && !(nein && nein.test(s)); }); return w.length ? [{ name: "steht in der Zubereitung", n: -1 }] : []; };
    var oder = function (ja, nein) { var x = mit(ja, nein); return x.length || zut.some(function (z) { return ja.test(z.t); }) ? x : nurText(ja, nein); };
    if (an("honig") && (l = oder(HONIG, KEIN_HONIG)).length) dazu("honig", "Kein Honig im ersten Jahr", l, "Auch nicht mitgekocht. Nimm die Portion fürs Baby vorher ab.", "honig");
    if (an("alkohol")) { var alk = schwanger.filter(function (w) { return w.name === "Alkohol"; })[0]; if (alk) dazu("alkohol", "Enthält Alkohol", aus(alk.zutaten).length ? aus(alk.zutaten) : [{ name: alk.zutaten[0], n: -1 }], "Er verkocht nicht ganz. Nimm für alle zum Beispiel Brühe oder Traubensaft.", "klein"); }
    if (an("roh")) {
      var rn = []; schwanger.forEach(function (w) { if (ROH_NAMEN[w.name]) rn = rn.concat(w.zutaten); }); l = aus(rn).concat(mit(ROHMILCH, /ohne rohmilch/)); l = l.filter(function (z, n) { return l.indexOf(z) === n; });
      if (l.length) dazu("roh", "Für kleine Kinder nur durchgegart", l, "Ganz durcherhitzen: Fleisch ohne rosa Stellen, Ei ganz fest. Geht das nicht, für das Kind weglassen.", "roh");
      if (kalt) { var tk = []; schwanger.forEach(function (w) { if (w.name === "Sprossen und Keimlinge" || /^Tiefgekühltes/.test(w.name)) tk = tk.concat(w.zutaten); }); if (tk.length) dazu("roh", "Vorher einmal durcherhitzen", aus(tk), "Tiefgekühlte Beeren, tiefgekühltes Gemüse und rohe Sprossen können Keime enthalten.", "roh"); }
    }
    if (an("stueck")) {
      if ((l = oder(NUSS, KEINE_NUSS)).length) dazu("stueck", "Nüsse nicht ganz oder in Stücken", l, "Für kleine Kinder nur fein gemahlen oder als Mus.", "nuss");
      if ((l = mit(KLEIN, KEIN_KLEIN)).length) dazu("stueck", "Kleines zerteilen", l, "Klein schneiden oder zerdrücken, damit sich das Kind nicht verschluckt.", "klein");
      l = mit(KERNE, KEIN_KLEIN).concat(kalt && !ZERKLEINERT.test(schritte) ? mit(HART, ZERKLEINERT) : []); if (l.length) dazu("stueck", "Hartes fein reiben oder pürieren", l, "Rohe Möhren, Kerne und Samen sind für kleine Kinder in Stücken zu hart.", "klein");
    }
    if (an("salz") && (l = zut.filter(function (z) { return SCHARF.test(z.t) && !NICHT_SCHARF.test(z.t); })).length) dazu("salz", "Scharf erst am Schluss", l, "Nimm die Kinderportion vorher ab und schärfe dann nach.", "kleinkind");
    if (st.indexOf("baby") !== -1 && !(o.aus || {}).salz) { var b = abnehmen(r); if (b) raus.push({ k: "baby", titel: "Fürs Baby vor dem Salzen abnehmen", text: b.text, q: "brei", zutaten: [], idx: [], schritt: b.k }); }
    (o.mag || []).forEach(function (w) {
      l = zut.filter(function (z) { return o.passt ? o.passt({ ingredients: [r.ingredients[z.n]] }, w) : z.eigen.indexOf(klein(w)) !== -1; }); if (l.length) dazu("mag", w + ": steht auf deiner Liste", l, "Das hast du unter „Was ein Kind nicht mag“ eingetragen.", "");
    });
    return raus;
  }
  /** Vor welchem Schritt etwas fürs Baby abnehmen? k = Nummer in r.steps; null = im Text wird nie gesalzen oder gewürzt */
  function abnehmen(r) {
    var vorher = false, k = null; (r.steps || []).some(function (s, n) { if (/^## /.test(s)) return false; if (SALZ.test(s)) { k = n; return true; } if (GAR.test(s)) vorher = true; return false; });
    if (k === null) return null;
    return { k: k, text: vorher ? "Nimm vor diesem Schritt etwas Weiches für das Baby ab, zum Beispiel Gemüse oder Kartoffeln. Danach zerdrücken oder pürieren." : "Hier wird gleich zu Beginn gesalzen oder gewürzt. Koch etwas Gemüse oder Kartoffeln fürs Baby in einem eigenen Topf ohne Salz." };
  }
  // Suchbegriffe für mehr Rezepte. Begriffe statt fremder Kanäle: Deren Inhalte kann niemand hier prüfen
  var SUCHEN = { baby: ["Babybrei Rezept", "Beikost Rezept ohne Salz", "Fingerfood Baby weich"], klein: ["Familienessen Kleinkind", "Kinderrezept ohne Zucker"], kita: ["Familienessen mit Kindern", "Gemüse für Kinder Rezept"], schule: ["Familienessen schnell", "Brotdose Schule Ideen"], gross: ["Kinder kochen mit Rezept", "Brotdose Schule Ideen"], jugend: ["Einfach kochen Teenager"] };
  var KANAL = ["gesund.ins.leben", "Netzwerk Gesund ins Leben, gefördert vom Bund"];
  function suchen(kinder) { var o = []; (kinder || []).forEach(function (k) { (SUCHEN[k.s] || []).forEach(function (x) { if (o.indexOf(x) === -1) o.push(x); }); }); return o.slice(0, 5); }
  return { QUELLEN: QUELLEN, STUFEN: STUFEN, STUFE: STUFE, PORTIONEN: PORTIONEN, WARNEN: WARNEN, KANAL: KANAL, anteil: anteil, portionen: portionen, sauber: sauber, hinweise: hinweise, abnehmen: abnehmen, suchen: suchen };
});
