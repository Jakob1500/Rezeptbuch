/*
 * Kombüse – Angebote-Kern
 * Reine Funktionen, kein Netzwerk, kein LLM.
 * Aufgabe: Angebote vereinheitlichen, mit der Einkaufsliste abgleichen,
 *          Kosten und Ersparnis rechnen und den passenden Laden vorschlagen.
 * Die Angebote holt später ein Kurzbefehl auf dem Gerät des Nutzers; sie bleiben auf dem Gerät.
 */
(function (root) {
  "use strict";
  var VERSION = "0.3.1";

  // ------------------------------------------------------------------ Hilfen
  function lower(s) { return String(s || "").toLowerCase(); }
  function zahl(s) {
    if (s == null) return null;
    var m = String(s).replace(/\s/g, "").match(/-?\d+(?:[.,]\d+)?/);
    return m ? parseFloat(m[0].replace(",", ".")) : null;
  }
  function rund(x, n) { var f = Math.pow(10, n || 2); return Math.round(x * f) / f; }
  function datum(d) { return d instanceof Date ? d : new Date(String(d).length === 10 ? d + "T00:00:00" : d); }
  function tag(d) { var x = datum(d); return x.getFullYear() * 10000 + (x.getMonth() + 1) * 100 + x.getDate(); }

  // Wörter für den Vergleich: klein, Umlaute vereinheitlicht, Mehrzahl gekürzt
  var UNREGELMAESSIG = { "äpfel": "apfel", "apfel": "apfel", "nüsse": "nuss", "nuss": "nuss", "eier": "ei", "ei": "ei" };
  function stamm(w) {
    w = lower(w);
    if (UNREGELMAESSIG[w]) return UNREGELMAESSIG[w];
    w = w.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
    if (w.length > 4) w = w.replace(/(en|er|n|e|s)$/, "");
    return w;
  }
  function woerter(s) { return lower(s).split(/[^a-zäöüß]+/).filter(function (w) { return w.length > 1; }); }

  // ------------------------------------------------------------------ Mengen und Preise
  /**
   * Menge aus Text: "500 g", "1kg", "1,5 l", "6 x 1,5 l", "4 Stück", "lose", "300g" ...
   * -> { g: Gramm, ml: Milliliter, stk: Stück, lose: true }  (nur das Passende ist gesetzt)
   */
  function parseMenge(text) {
    var t = lower(text).replace(/\u00a0/g, " ").replace(/(\d)\s*-\s*(kg|g|ml|cl|l)-/g, "$1 $2 ").replace(/(\d)\s*-\s*(kg|g|ml|cl|l)\b/g, "$1 $2");
    if (!t) return null;
    if (/\bkg-preis\b/.test(t)) return { lose: true };
    var er = t.match(/(\d+)er-?(?:packung|pack|schale|karton|netz|box)/);
    if (er) return { stk: parseInt(er[1], 10) };
    if (/\blose\b|\bje kg\b|\bper kg\b|\b1 kg = \b/.test(t) && !/\d+\s*(g|kg|ml|l)\b/.test(t.replace(/1\s*kg\s*=.*/, ""))) return { lose: true };
    var faktor = 1;
    var mx = t.match(/(\d+)\s*[x×]\s*(?=\d)/);
    if (mx) { faktor = parseInt(mx[1], 10); t = t.replace(mx[0], ""); }
    var m = t.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gramm|l|liter|ml|cl|stück|stk|st\.)(?![a-zäöü])/);
    if (!m) { // „Salatgurke Stück“, „1 Bund“, „2 Köpfe“: ohne Gewicht zählt das Stück
      var st = t.match(/(?:^|\s)(?:(\d+)\s*)?(stück|bund|kopf|köpfe|topf|stange|knolle)(?![a-zäöü])/);
      return st ? { stk: st[1] ? parseInt(st[1], 10) : 1 } : null;
    }
    var v = parseFloat(m[1].replace(",", ".")) * faktor, e = m[2];
    if (e === "kg") return { g: v * 1000 };
    if (e === "g" || e === "gramm") return { g: v };
    if (e === "l" || e === "liter") return { ml: v * 1000 };
    if (e === "cl") return { ml: v * 10 };
    if (e === "ml") return { ml: v };
    return { stk: v };
  }

  /**
   * Grundpreis aus Text: "(3,38 €/1 kg)", "1kg = € 13,30", "0,17 €/100 Blatt", "1 l = 2,02 €"
   * -> { preis: Euro, je: 1000, einheit: "g" | "ml" | "stk" } oder null
   */
  function parseGrundpreis(text) {
    var t = lower(text).replace(/\u00a0/g, " ").replace(/€/g, " € ");
    var m = t.match(/(\d+(?:[.,]\d+)?)\s*€?\s*\/\s*(\d+(?:[.,]\d+)?)?\s*(kg|g|liter|l|ml|stück|stk)\b/) ||
            t.match(/(\d+(?:[.,]\d+)?)?\s*(kg|g|l|ml|stück|stk)\s*=\s*€?\s*(\d+(?:[.,]\d+)?)/);
    if (!m) return null;
    var preis, menge, einheit;
    if (/\//.test(m[0])) { preis = zahl(m[1]); menge = m[2] ? zahl(m[2]) : 1; einheit = m[3]; }
    else { menge = m[1] ? zahl(m[1]) : 1; einheit = m[2]; preis = zahl(m[3]); }
    if (preis == null) return null;
    if (einheit === "liter") einheit = "l";
    if (einheit === "kg") return { preis: preis, je: menge * 1000, einheit: "g" };
    if (einheit === "g") return { preis: preis, je: menge, einheit: "g" };
    if (einheit === "l") return { preis: preis, je: menge * 1000, einheit: "ml" };
    if (einheit === "ml") return { preis: preis, je: menge, einheit: "ml" };
    return { preis: preis, je: menge, einheit: "stk" };
  }

  /**
   * Ein Angebot in die einheitliche Form bringen.
   * roh: { haendler, name, marke, menge (Text), preis, streichpreis, grundpreis (Text), gueltigVon, gueltigBis, link }
   */
  function angebot(roh) {
    var a = {
      haendler: roh.haendler, name: String(roh.name || "").trim(), marke: roh.marke || "",
      mengeText: roh.menge || "", menge: parseMenge(roh.menge || roh.name),
      preis: typeof roh.preis === "number" ? roh.preis : zahl(roh.preis),
      streichpreis: roh.streichpreis == null ? null : (typeof roh.streichpreis === "number" ? roh.streichpreis : zahl(roh.streichpreis)),
      grundpreis: roh.grundpreis ? (typeof roh.grundpreis === "object" ? roh.grundpreis : parseGrundpreis(roh.grundpreis)) : null,
      gueltigVon: roh.gueltigVon || null, gueltigBis: roh.gueltigBis || null, link: roh.link || ""
    };
    // Packungsgröße notfalls aus Preis und Grundpreis
    if (!a.menge && a.preis && a.grundpreis && a.grundpreis.preis) {
      var q = a.preis / a.grundpreis.preis * a.grundpreis.je, o = {};
      o[a.grundpreis.einheit] = Math.round(q);
      a.menge = o;
    }
    if (a.streichpreis != null && a.preis != null && a.streichpreis <= a.preis) a.streichpreis = null;
    return a;
  }

  /** Abgelaufene Angebote entfernen (gueltigBis vor heute). Ohne Enddatum: gilt bis Ende der Woche (Samstag). */
  function nochGueltig(angebote, heute) {
    var h = tag(heute || new Date());
    return angebote.filter(function (a) {
      if (a.gueltigBis) return tag(a.gueltigBis) >= h;
      if (a.gueltigVon) {
        var v = datum(a.gueltigVon), sa = new Date(v); sa.setDate(v.getDate() + ((6 - v.getDay() + 7) % 7));
        return tag(sa) >= h;
      }
      return true;
    });
  }

  // ------------------------------------------------------------------ Zuordnen
  // Wörter, die aus einem Lebensmittel ein anderes Produkt machen ("Paprika Chips", "Tomaten Ketchup")
  var ANDERES_PRODUKT = ["chips", "ketchup", "mark", "sauce", "soße", "sosse", "saft", "nektar", "smoothie", "riegel", "aufstrich",
    "creme", "suppe", "pulver", "gewürz", "gewuerz", "pesto", "püree", "puree", "chutney", "konfitüre", "konfituere", "marmelade",
    "gelee", "joghurt", "eis", "kuchen", "torte", "keks", "kekse", "bonbon", "gummi", "schokolade", "likör", "likoer", "tee",
    "shampoo", "duschgel", "seife", "duft", "kerze", "pflanze", "samen", "saatgut", "topf", "dünger", "duenger", "erde",
    "snack", "cracker", "rahm", "würz", "wurz", "dekor", "glasur", "aroma", "drink", "limonade", "sirup", "bowl", "salat"];
  // Sortenwörter: unterschiedliche Sorten sind unterschiedliche Zutaten (rote ≠ weiße Zwiebel)
  var SORTEN = ["rot", "rote", "roter", "rotes", "weiß", "weiße", "weißer", "weiss", "weisse", "gelb", "gelbe", "gelber", "grün", "grüne",
    "grüner", "süß", "süße", "mehlig", "mehlige", "festkochend", "festkochende", "vorwiegend", "braun", "braune", "schwarz", "schwarze",
    "geräuchert", "gekocht", "getrocknet", "getrocknete", "tiefgekühlt", "tk"];
  // Erlaubte Zusammensetzungen: Wortanfang + Zutat (Rispen|tomate, Speise|möhre)
  var ERLAUBTE_VORSAETZE = ["rispen", "strauch", "dattel", "kirsch", "cherry", "fleisch", "speise", "bund", "baby", "mini", "bio",
    "land", "berg", "gemüse", "gemuese", "kräuter", "kraeuter", "kultur", "tafel", "koch", "salat", "frisch", "mutzarella", "büffel",
    "hähnchen", "haehnchen", "puten", "schweine", "rinder", "hack", "basmati", "jasmin", "langkorn", "vollkorn", "schlag", "creme",
    "kokos", "hafer", "soja", "mandel", "weizen", "dinkel", "roggen", "tafel", "zucchini", "zucker", "frühlings", "fruehlings", "gemüsezwiebel", "schalotten", "blut", "baum", "tafel"];

  // Erlaubte Endungen: Zutat + Endung (Lachsfilet|portionen, Hähnchenbrust|filet)
  var ERLAUBTE_NACHSAETZE = ["filet", "portion", "steak", "stück", "stuck", "würfel", "wurfel", "scheibe", "hälfte", "halft", "brust", "keule", "schenkel", "rispe", "netz", "schale", "kern", "knolle"];

  function sortenIn(liste) {
    return liste.filter(function (w) { return SORTEN.indexOf(w) !== -1; }).map(function (w) { return stamm(w).replace(/[aeiou]?$/, ""); });
  }

  // Je Zutat: Vorsätze, die nur eine Sorte nennen (Basmati|reis zählt als Reis) …
  var SORTE_JE = { hefe: ["back"], schokolade: ["zartbitter", "vollmilch", "bitter", "edel"], kakao: ["back"], toast: ["butter", "vollkorn", "weizen", "sandwich"], quark: ["mager", "speise", "sahne"], mais: ["gold", "gemüse", "zucker"], salat: ["eisberg", "kopf", "pflück", "römer", "blatt"], linse: ["teller", "berg", "beluga"], tomate: ["roma", "cocktail", "snack", "honig"], milch: ["voll", "h", "heu", "weide", "alpen", "mager", "land", "frisch", "bio"], butter: ["marken", "süßrahm", "sauerrahm", "weide"], reis: ["basmati", "jasmin", "langkorn", "rundkorn", "natur", "duft", "risotto", "vollkorn"],
    zucker: ["fein", "kristall", "haushalts", "raffinade"], joghurt: ["natur"], spinat: ["blatt", "baby"], paprika: ["spitz", "gemüse"], "möhre": ["wasch"], gurke: ["schlangen", "salat"], kartoffel: ["speise", "früh"], nudel: ["band", "suppen", "vollkorn", "hartweizen"] };
  // … und solche, die etwas anderes daraus machen (Hafer|milch ist keine Milch). Geht vor den erlaubten.
  var FREMD_JE = { bohne: ["kaffee", "espresso"], milch: ["erdbeer", "banane", "vanille", "schoko", "kakao", "hafer", "soja", "mandel", "kokos", "butter", "reis", "dinkel", "cashew", "erbsen", "kondens"], butter: ["erdnuss", "mandel", "kakao", "kräuter", "cashew"], mehl: ["mandel", "kokos", "soja", "kichererbsen", "hafer", "reis"], zwiebel: ["frühlings", "röst", "lauch"],
    reis: ["milch"], zucker: ["puder", "trauben", "vanille", "kokos"], tofu: ["räucher", "seiden"], sahne: ["hafer", "soja", "kokos"], kartoffel: ["süß"], joghurt: ["soja", "kokos", "hafer", "erdbeer", "himbeer", "kirsch", "vanille", "pfirsich", "banane"], nudel: ["reis", "glas", "soja"], quark: ["kräuter", "frucht", "erdbeer", "himbeer", "kirsch", "vanille", "banane"], brot: ["banane"], "öl": ["duft"], creme: ["hand"] };
  var NUDELFORM = /^(spaghetti|penne|fusilli|rigatoni|farfalle|tagliatelle|linguine|makkaroni|orecchiette|spirelli|conchiglie|bandnudeln|pasta)$/;
  var ASIANUDEL = /^(mie|udon|soba|ramen|glasnudeln|reisnudeln)$/;
  var GERICHT = /^(fertiggericht|gericht|bolognese|carbonara|eintopf|auflauf|pfanne|pizza|baguette|menü|lassi|led)$/;
  // Verarbeitetes: Wörter mit diesem Ende sind ein eigenes Produkt, auch getrennt geschrieben („Butter-Spritzgebäck“, „Käse Würstchen“)
  var VERARBEITET = /(suppe|so(ß|ss)e|sauce|dressing|eistee|schorle|limonade|likör|punsch|kekse?|gebäck|kuchen|torte|strudel|stollen|waffeln?|croissants?|hörnchen|schnecken?|baguettes?|brötchen|zwieback|flips|cracker|gums|lasagne|tortellini|ravioli|maultaschen?|tortelloni|gnocchi|klöße|knödel|puffer|gratin|kroketten?|rösti|bällchen|frikadellen?|bratlinge?|burger|patt(y|ies)|nuggets|schnitzel|würstchen|lyoner|leberwurst|spieße?|hawaii|tikka|curry|chili|futter|leckerlis?)$/;
  var TIERBEDARF = /^(hunde?|katzen?)/, ALS_BROT = /^(brot|käse|toast|kuchen)$/;
  // Nach der Zutat unbedenklich: Zustand, Herkunft, Packung, häufige Sorten. Jedes andere Wort dahinter („Apfel Crumble“) kann ein eigenes Produkt sein, dann nur Vorschlag
  var UNBEDENKLICH = new RegExp("^(natur|naturell|classic|klassik|klassisch|original|frisch|frische|bio|fairtrade|regional|deutsch|deutsche|premium|extra|nativ|natives|mild|milde|würzig|kräftig|jung|junger|mittelalt|alt|reif|essreif|kernig|kernige|zart|zarte|fein|feine|grob|grobe|ganz|ganze|halb|hell|helle|dunkel|flüssig|cremig|creamy|ungesüßt|gesalzen|ungesalzen|entölt|schwach|stark|dreifach|zweifach|konzentriert|gewaschen|geschält|geschälte|ungeschält|gehackt|gehackte|gemahlen|gemahlene|geschrotet|gestückelt|stückig|gerieben|gewürfelt|geschnitten|vorgegart|gegart|vorgekocht|essfertig|kernlos|kernlose|entsteint|laktosefrei|laktosefreie|fettarm|fettarme|haltbar|haltbare|barista|gemischt|mix|mischung|bunt|tricolore|trio|type|typ|sorte|sorten|klasse|größe|grad|kaliber|stück|stücke|stücken|scheibe|scheiben|würfel|filet|filets|portion|portionen|kugel|kugeln|hälften|kerne|flocken|schoten|knolle|knollen|stange|stangen|bund|topf|im|am|im|aus|vom|von|der|die|das|und|oder|je|per|ca|ab|no|nr|er|fett|kg|ml|cl|gramm|liter|preis|packung|pack|beutel|netz|schale|dose|dosen|glas|flasche|karton|box|tüte|sack|eimer|xxl|xl|maxi|big|neu|aktion|angebot|sparpack|sparpackung|familienpackung|vorratspackung|großpackung|doppelpack|vorteilspack|multipack|tuben?|tray|lose|freiland|freilandhaltung|bodenhaltung|vollkorn|rigate|braeburn|elstar|gala|jonagold|boskoop|fuji|pink|lady|granny|smith|conference|navel|hass|gold|chiquita|medium|supreme|mager|haut|haltungsform|ernte|spanien|italien|deutschland|niederlande|herkunft|griechisch|griechischer|italienisch|italienischer|gesäuert|gesäuerte|weich|streichzart|traditionell|wraps|hokkaido|di|modena)$");
  // Zweites Hauptwort nach der Zutat: „Bananen Milch“, „Zucker Mais“, „Honig Nüsse“ sind Milch, Mais, Nüsse
  var DANACH = /^(milch|reis|mais|nüsse|senf|hähnchen|huhn|schnitten?)$/;
  var PFLANZLICH = /^(vegan|vegane|veganer|veganes|vegetarisch|vegetarische|vegetarisches|pflanzlich|pflanzliche|pflanzliches|plant|alternative|ersatz)$/;
  var TIERISCH = /(fleisch|hack|hähnchen|huhn|pute|rind|schwein|wurst|speck|schinken|salami|lachs|thunfisch|fisch|garnele)|(milch|butter|joghurt|sahne|quark|käse|feta|mozzarella|parmesan|ei)$/;
  var TROCKEN_OK = /(linse|bohne|erbse|pilz|champignon|oregano|basilikum|thymian|rosmarin|kräuter|majoran|petersilie|dill|feige|dattel|aprikose|pflaume|cranberry)$/;
  function flach(w) { return lower(w).replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss"); }
  function gleich(a, b) {
    var x = flach(a), y = flach(b); if (x === y || stamm(a) === stamm(b)) return true;
    if (UNREGELMAESSIG[lower(a)] || UNREGELMAESSIG[lower(b)] || Math.min(x.length, y.length) < 4) return false;
    return (x.length > y.length ? x.slice(y.length) : y.slice(x.length)).match(/^(e|n|en|s|er)$/) && (x.indexOf(y) === 0 || y.indexOf(x) === 0) ? true : false;
  }
  function einer(vorsatz, liste) { return (liste || []).some(function (v) { v = flach(v); return v.length < 3 ? vorsatz === v : vorsatz === v || vorsatz === v + "s" || (v.length > 3 && vorsatz.indexOf(v) === 0); }); }
  var KRAUT = /basilikum|petersilie|schnittlauch|minze|koriander|thymian|rosmarin|kräuter|oregano|salbei|dill/;
  // Verschiedene Namen für dasselbe, in Zutat und Angebot gleich behandelt
  function einheitlich(s) {
    return lower(s).replace(/(hafer|soja|mandel|reis|dinkel|kokos|cashew|erbsen)[\s-]*(drink|milch)(?![a-zäöüß])/g, "$1milch").replace(/karotte/g, "möhre").replace(/broccoli/g, "brokkoli").replace(/porree/g, "lauch").replace(/parmigiano[\s-]+reggiano/g, "parmesan").replace(/kokosnussmilch/g, "kokosmilch").replace(/trocken-?hefe/g, "getrocknete hefe").replace(/(soja|chili|tomaten|worcester)[\s-]+(sauce|soße)/g, "$1sauce")
      .replace(/hackfleisch\s+vom\s+(rind|schwein)/g, "$1erhackfleisch").replace(/schweinerhack/g, "schweinehack").replace(/\sim\stopf|\stopf(?=\s|$)/g, function (m, i, g) { return KRAUT.test(g) ? "" : m; }).replace(/lauchzwiebel/g, "frühlingszwiebel")
      .replace(/(gehackte|geschälte|stückige|gewürfelte)[a-z]*[\s-]+tomate/g, "dosentomate").replace(/tomaten?[\s,]+(gehackt|geschält|stückig|gewürfelt)[a-z]*/g, "dosentomaten")
      .replace(/geräucherte[rns]?[\s-]+tofu|tofu[\s,-]+geräuchert|räucher-tofu/g, "räuchertofu");
  }
  /** Schnelle Vorauswahl: false heißt sicher „nein“, true heißt „passt() fragen“. Spart bei tausenden Angeboten fast alle genauen Vergleiche. */
  function suchtext(a) { return flach(einheitlich(a.name)).replace(/[^a-z]/g, ""); }
  function vorab(key) {
    var kt = einheitlich(key), w = woerter(kt); if (!w.length) return function () { return false; };
    if (/^(nudeln?|pasta|feta|reibekäse|geriebener käse)$/.test(kt)) return function () { return true; };
    var k = flach(stamm(w[w.length - 1])), i = Math.min(k.length, 5); k = k.slice(0, i);
    return function (text) { return text.indexOf(k) !== -1; };
  }
  /**
   * Passt ein Angebot zu einer Zutat?
   * key: Zutatenschlüssel aus K.shoppingList (z. B. "rote zwiebel", "tomate", "basmati reis")
   * -> { passt: "ja" | "vielleicht" | "nein", grund }
   */
  function passt(key, a) {
    var kt = einheitlich(key), name = einheitlich(a.name), kw = woerter(kt);
    if (!kw.length) return { passt: "nein", grund: "leer" };
    var ow = woerter(name + " " + einheitlich(a.marke)), kopfWort = kw[kw.length - 1];
    // „Thunfisch in Olivenöl“, „Cola ohne Zucker“: nur was vor dem Verhältniswort steht, ist das Produkt
    var haupt = woerter(name.split(/\s(?:in|mit|ohne|aus|für|nach|auf)\s/)[0]); if (!haupt.length) haupt = woerter(name);
    // „Kidney Bohnen“ = „Kidneybohnen“, auch umgekehrt bei „basmati reis“
    var paare = haupt.slice(1).map(function (w, i) { return haupt[i] + w; });
    var ganz = kw.length > 1 && SORTEN.indexOf(kw[0]) === -1 ? kw.join("") : "";
    var art = "", kopf = flach(kopfWort), kopfStamm = stamm(kopfWort), je = Object.keys(SORTE_JE).filter(function (k) { return gleich(k, kopfWort); })[0], fremdJe = Object.keys(FREMD_JE).filter(function (k) { return gleich(k, kopfWort); })[0], ganzDa = false;
    haupt.concat(paare).forEach(function (w, i) {
      if (ganz && gleich(w, ganz)) { art = "gleich"; ganzDa = true; }
      if (art) return;
      if (i < haupt.length ? gleich(w, kopfWort) : gleich(w, kopfWort) && kopf.length > 5) { art = "gleich"; return; }
      if (i >= haupt.length) return;
      // Zusammengesetztes Wort, das auf die Zutat endet: "Datteltomaten", "Speisemöhren"
      var s = flach(w), ende = [kopf, kopf + "n", kopf + "en", kopf + "e", kopf + "s", kopfStamm].filter(function (e) { return s.length > e.length && s.slice(-e.length) === e; })[0];
      if (!ende && stamm(w).length > kopfStamm.length && stamm(w).slice(-kopfStamm.length) === kopfStamm) { s = stamm(w); ende = kopfStamm; }
      if (ende) {
        var vorsatz = s.slice(0, s.length - ende.length);
        if (!einer(vorsatz, FREMD_JE[fremdJe]) && (einer(vorsatz, SORTE_JE[je]) || ERLAUBTE_VORSAETZE.some(function (v) { return vorsatz.indexOf(stamm(v).slice(0, 4)) === 0; }))) { art = "zusammengesetzt"; return; }
      }
      // Zusammengesetztes Wort, das mit der Zutat beginnt: "Lachsfiletportionen" (nicht "Tomatenmark")
      var st = stamm(w);
      if (st.length > kopfStamm.length && st.indexOf(kopfStamm) === 0) {
        var nach = st.slice(kopfStamm.length).replace(/^(en|es|n|s|e)/, "");
        if (ERLAUBTE_NACHSAETZE.some(function (v) { return v === "kern" ? nach === "kern" : nach.indexOf(stamm(v)) === 0; })) art = "zusammengesetzt";
      }
    });
    if (!art && /^kakao$/.test(kt) && haupt.some(function (w) { return /^kakaopulver$/.test(w); })) art = "gleich";
    if (!art && ((/^feta$/.test(kt) && /hirtenkäse/.test(name)) || (/^(reibekäse|geriebener käse)$/.test(kt) && /gerieben/.test(name) && /käse|gouda|emmentaler|mozzarella/.test(name)))) return { passt: "vielleicht", grund: "ähnliches Produkt" };
    var nudel = /^(nudeln?|pasta)$/.test(kt);
    if (!art && nudel && haupt.some(function (w) { return NUDELFORM.test(w); })) art = "Nudelform";
    if (!art) return { passt: "nein", grund: "Zutat nicht im Namen" };
    // Anderes Produkt? ("Paprika Chips", "Tomatenketchup" wird schon oben nicht getroffen)
    var fremd = function (w) { return ANDERES_PRODUKT.indexOf(w) !== -1 || GERICHT.test(w); };
    var anderes = ow.filter(fremd);
    if (anderes.length && !kw.some(fremd)) return { passt: "nein", grund: "anderes Produkt (" + anderes[0] + ")" };
    var bereit = function (w) { return VERARBEITET.test(w); }, eigen = kw.some(bereit);
    if (/(^|\s)con carne(\s|$)/.test(name) || ow.some(function (w) { return TIERBEDARF.test(w); })) return { passt: "nein", grund: "anderes Produkt" };
    var fertig = eigen ? null : haupt.filter(bereit)[0] || ow.filter(function (w) { return /(so(ß|ss)e|sauce)$/.test(w); })[0]; if (fertig) return { passt: "nein", grund: "anderes Produkt (" + fertig + ")" };
    if (!ganzDa) for (var n = 0; n < haupt.length; n++) {
      if (!gleich(haupt[n], kopfWort)) continue;
      if (n && einer(flach(haupt[n - 1]), FREMD_JE[fremdJe]) && kw.indexOf(haupt[n - 1]) === -1) return { passt: "nein", grund: "anderes Produkt (" + haupt[n - 1] + " " + haupt[n] + ")" };
      if (haupt[n + 1] && DANACH.test(haupt[n + 1]) && !(ALS_BROT.test(kopfWort) && /^schnitte/.test(haupt[n + 1]))) return { passt: "nein", grund: "anderes Produkt (" + haupt[n + 1] + ")" };
    }
    // Pflanzliche Alternative statt des tierischen Produkts (umgekehrt greift „fehlt: vegan“)
    var pf = function (w) { return PFLANZLICH.test(w); };
    if (TIERISCH.test(kopfWort) && ow.some(pf) && !kw.some(pf)) return { passt: "nein", grund: "pflanzliche Alternative" };
    if (/^tomaten?$/.test(kt) && /passiert/.test(name)) return { passt: "nein", grund: "anderes Produkt (passiert)" };
    if (/\bin (scheiben|stücken|saft|sirup)\b.*\bdose|\bkonserve\b/.test(name) && !/dose|konserve/.test(kt) && !/(bohne|linse|erbse|mais|tomate|fisch|pilz|champignon)/.test(kt)) return { passt: "nein", grund: "Konserve" };
    if (/getrocknet/.test(name) && /^hefe$/.test(kt)) return { passt: "vielleicht", grund: "Trockenhefe" };
    if (/getrocknet/.test(name) && !/getrocknet/.test(kt) && !TROCKEN_OK.test(kopfWort)) return { passt: "nein", grund: "getrocknet" };
    // Weitere Wörter der Zutat ("basmati" in "basmati reis") müssen vorkommen
    var fehlt = ganzDa ? [] : kw.slice(0, -1).filter(function (w) {
      if (SORTEN.indexOf(w) !== -1) return false;
      var s = stamm(w);
      return !ow.some(function (o) { return stamm(o).indexOf(s) !== -1 || (pf(w) && pf(o)); });
    });
    if (fehlt.length) return { passt: "nein", grund: "fehlt: " + fehlt.join(", ") };
    // Sorten vergleichen
    var ks = sortenIn(kw), os = sortenIn(ow);
    if (ks.length && os.length && !ks.some(function (s) { return os.indexOf(s) !== -1; })) return { passt: "nein", grund: "andere Sorte" };
    if (ks.length && !os.length) return { passt: "vielleicht", grund: "Sorte nicht genannt" };
    if (!ks.length && (os.length || (nudel && ow.some(function (w) { return ASIANUDEL.test(w); })))) return { passt: "vielleicht", grund: "Angebot ist eine bestimmte Sorte" };
    if (!ganzDa && !/^(nudeln?|pasta)$/.test(kt)) for (var u = 0; u < haupt.length; u++) {
      var nw = haupt[u + 1], kommt = flach(haupt[u]); if (!nw || (!gleich(haupt[u], kopfWort) && kommt.slice(-kopfStamm.length) !== kopfStamm && !gleich(kommt.slice(-kopf.length), kopf))) continue;
      var mw = woerter(einheitlich(a.marke)); if (UNBEDENKLICH.test(nw) || SORTEN.indexOf(nw) !== -1 || pf(nw) || mw.indexOf(nw) !== -1 || kw.some(function (k) { return gleich(k, nw); })) break;
      return { passt: "vielleicht", grund: "unbekannter Zusatz: " + nw };
    }
    return { passt: "ja", grund: art };
  }

  // ------------------------------------------------------------------ Menge, Kosten, Ersparnis
  /** Bedarf aus einer Zeile von K.shoppingList: Gramm und, falls ohne Einheit angegeben, Stück. */
  function bedarf(item) {
    var b = { g: item.grams || null, stk: null };
    var m = String(item.text || "").match(/^(?:ca\.\s*)?(\d+(?:[.,]\d+)?)\s+(?!g\b|kg\b|ml\b|l\b|EL\b|TL\b)[A-ZÄÖÜa-zäöü]/);
    if (m) b.stk = parseFloat(m[1].replace(",", "."));
    return b;
  }

  /**
   * Was kostet die benötigte Menge mit diesem Angebot?
   * -> { packungen, kosten, ersparnis (Euro oder null), rest (Text oder ""), genau (bool) }
   */
  function kosten(item, a) {
    var b = bedarf(item), p = a.menge || {}, packungen = 1, genau = false, rest = "";
    if (p.lose && b.g && a.preis != null) {
      var gp = a.grundpreis || { preis: a.preis, je: 1000 };
      var k = b.g / gp.je * gp.preis;
      var sp = a.streichpreis != null ? b.g / gp.je * gp.preis * (a.streichpreis / a.preis) - k : null;
      return { packungen: null, kosten: rund(k), ersparnis: sp != null ? rund(sp) : null, rest: "", genau: true, lose: true };
    }
    if (p.lose && a.grundpreis && b.g) {
      var k = b.g / a.grundpreis.je * a.grundpreis.preis;
      return { packungen: null, kosten: rund(k), ersparnis: null, rest: "", genau: true, lose: true };
    }
    var packMenge = p.g || p.ml || null;
    if (packMenge && b.g) { packungen = Math.max(1, Math.ceil(b.g / packMenge - 0.1)); genau = true;
      var ueber = packungen * packMenge - b.g; if (ueber >= 50) rest = "ca. " + (Math.round(ueber / 10) * 10) + (p.ml ? " ml" : " g") + " übrig"; }
    else if (p.stk && b.stk) { packungen = Math.max(1, Math.ceil(b.stk / p.stk)); genau = true; }
    else if (b.stk && !packMenge && !p.stk) { packungen = b.stk; genau = false; }
    var kostenEuro = a.preis != null ? rund(packungen * a.preis) : null;
    var ersparnis = a.streichpreis != null && a.preis != null ? rund(packungen * (a.streichpreis - a.preis)) : null;
    return { packungen: packungen, kosten: kostenEuro, ersparnis: ersparnis, rest: rest, genau: genau };
  }

  // ------------------------------------------------------------------ Abgleich und Empfehlung
  /**
   * items: Ergebnis von K.shoppingList (nur Zeilen mit have=false werden betrachtet)
   * angebote: vereinheitlichte Angebote (angebot()) aller gewählten Händler
   * optionen: { heute, maxLaeden: 1|2, schwelle: Euro für den zweiten Laden (Standard 3) }
   */
  function abgleich(items, angebote, optionen) {
    optionen = optionen || {};
    var schwelle = optionen.schwelle != null ? optionen.schwelle : 3;
    var maxLaeden = optionen.maxLaeden || 2;
    var aktuell = nochGueltig(angebote, optionen.heute);
    var offen = items.filter(function (i) { return !i.have; });
    var zeilen = {}, haendler = [];
    aktuell.forEach(function (a) { if (haendler.indexOf(a.haendler) === -1) haendler.push(a.haendler); });

    offen.forEach(function (it) {
      var treffer = [], vielleicht = [];
      aktuell.forEach(function (a) {
        var p = passt(it.key, a);
        if (p.passt === "nein") return;
        var k = kosten(it, a);
        var t = { haendler: a.haendler, angebot: a, kosten: k.kosten, ersparnis: k.ersparnis, packungen: k.packungen, rest: k.rest, genau: k.genau, grund: p.grund };
        (p.passt === "ja" ? treffer : vielleicht).push(t);
      });
      var nachPreis = function (x, y) { return (x.kosten == null ? 1e9 : x.kosten) - (y.kosten == null ? 1e9 : y.kosten); };
      treffer.sort(nachPreis); vielleicht.sort(nachPreis);
      // je Händler nur das günstigste sichere Angebot
      var best = {};
      treffer.forEach(function (t) { if (!best[t.haendler]) best[t.haendler] = t; });
      zeilen[it.key] = { item: it, besteJeHaendler: best, sicher: treffer, vielleicht: vielleicht };
    });

    function bewerte(laeden) {
      var summe = 0, anzahl = 0, ausgaben = 0, wo = {};
      Object.keys(zeilen).forEach(function (k) {
        var z = zeilen[k], wahl = null;
        laeden.forEach(function (h) {
          var t = z.besteJeHaendler[h];
          if (!t) return;
          // günstigstes Angebot gewinnt; bei gleichem Preis das mit mehr Ersparnis
          if (!wahl || (t.kosten != null && wahl.kosten != null ? (t.kosten < wahl.kosten || (t.kosten === wahl.kosten && (t.ersparnis || 0) > (wahl.ersparnis || 0))) : (t.ersparnis || 0) > (wahl.ersparnis || 0))) wahl = t;
        });
        if (wahl) { anzahl++; summe += wahl.ersparnis || 0; ausgaben += wahl.kosten || 0; wo[k] = wahl.haendler; }
      });
      return { laeden: laeden, ersparnis: rund(summe), anzahl: anzahl, ausgaben: rund(ausgaben), wo: wo };
    }
    function besser(a, b) { return a.ersparnis !== b.ersparnis ? a.ersparnis > b.ersparnis : a.anzahl !== b.anzahl ? a.anzahl > b.anzahl : a.ausgaben < b.ausgaben; }

    var einzeln = haendler.map(function (h) { return bewerte([h]); });
    var bester = null;
    einzeln.forEach(function (e) { if (!bester || besser(e, bester)) bester = e; });
    var zweiter = null;
    if (bester && maxLaeden >= 2) {
      haendler.forEach(function (h) {
        if (h === bester.laeden[0]) return;
        var p = bewerte([bester.laeden[0], h]);
        if (p.ersparnis - bester.ersparnis >= schwelle && (!zweiter || besser(p, zweiter))) zweiter = p;
      });
    }
    var empfehlung = null;
    if (bester && bester.anzahl) {
      empfehlung = { laden: bester.laeden[0], anzahl: bester.anzahl, ersparnis: bester.ersparnis,
        zusatz: zweiter ? { laden: zweiter.laeden[1], anzahl: zweiter.anzahl - bester.anzahl, ersparnis: rund(zweiter.ersparnis - bester.ersparnis), wo: zweiter.wo } : null,
        wo: bester.wo };
      empfehlung.text = text(empfehlung, offen.length);
    }
    return { zeilen: zeilen, einzeln: einzeln, empfehlung: empfehlung, offen: offen.length, angebote: aktuell.length };
  }

  function euro(x) { return x.toFixed(2).replace(".", ",") + " €"; }
  function text(e, offen) {
    var s = "Diese Woche: " + e.laden + " – " + e.anzahl + " von " + offen + (offen === 1 ? " Zutat" : " Zutaten") + " im Angebot";
    if (e.ersparnis > 0) s += ", ca. " + euro(e.ersparnis) + " gespart";
    s += ".";
    if (e.zusatz) s += " Mit " + e.zusatz.laden + " zusätzlich: " + (e.zusatz.anzahl > 0 ? e.zusatz.anzahl + " Zutaten, " : "") + "ca. " + euro(e.zusatz.ersparnis) + ".";
    return s;
  }

  // ------------------------------------------------------------------ Leser: ALDI Nord
  // Quelle (öffentlich, darf von anderen Websites gelesen werden):
  //   /api/offer/category/mgnl/de/current   -> Abschnitte der Woche mit Produktnummern
  //   /api/product/pds/<nummern>?scope=de   -> Produkte mit Preisen
  var ALDI_NORD = {
    name: "ALDI Nord",
    wocheUrl: "https://www.aldi-nord.de/api/offer/category/mgnl/de/current",
    produktUrl: function (ids) { return "https://www.aldi-nord.de/api/product/pds/" + encodeURIComponent(ids.join(",")) + "?scope=de"; },
    essen: /obst|gem(ü|ue)se|fleisch|fisch|geb(ä|ae)ck|wochen-angebote|wochenend|gek(ü|ue)hlt|haltbar|snacks|s(ü|ue)(ß|ss)es|getr(ä|ae)nke|backzutaten|frische/i
  };
  /** Produktnummern der Lebensmittel-Abschnitte (nur diese werden geladen). */
  function aldiNordNummern(woche) {
    var ids = [];
    (woche.offers || []).forEach(function (o) {
      (o.content || []).forEach(function (x) {
        if (!ALDI_NORD.essen.test(x.title || "")) return;
        (x.productIds || []).forEach(function (id) { if (id && ids.indexOf(id) === -1) ids.push(id); });
      });
    });
    return ids;
  }
  /** Produkte (Antwort von /api/product/pds) -> einheitliche Angebote */
  function ausAldiNord(produkte) {
    return (produkte || []).map(function (p) {
      var c = p.currentPrice || {}, pp = (p.promotionPrices || [])[0] || {};
      var preis = pp.priceValue != null ? pp.priceValue : c.priceValue;
      var sp = (pp.strikePrice || c.strikePrice || {}).strikePriceValue;
      var bp = ((pp.basePrice || c.basePrice || [])[0]) || null, gp = null;
      if (bp && bp.basePriceValue != null) {
        var sc = lower(bp.basePriceScale).replace(/\s*\(.*\)/, "");
        gp = sc === "kg" ? { preis: bp.basePriceValue, je: 1000, einheit: "g" } : sc === "liter" || sc === "l" ? { preis: bp.basePriceValue, je: 1000, einheit: "ml" } : { preis: bp.basePriceValue, je: 1, einheit: "stk" };
      }
      var attr = (p.additionalAttributes || []).filter(function (a) { return /\d\s*(g|kg|ml|l)\b/i.test(a); })[0];
      return angebot({
        haendler: ALDI_NORD.name, name: p.name, marke: p.brandName || "", menge: attr || p.salesUnit || "",
        preis: preis, streichpreis: sp != null ? sp : null, grundpreis: gp,
        gueltigVon: pp.validFromLocalDate || null, gueltigBis: pp.validUntilLocalDate || null,
        link: p.productSlug ? "https://www.aldi-nord.de/produkt/" + p.productSlug + ".html" : ""
      });
    }).filter(function (a) { return a.preis != null; });
  }

  var api = {
    VERSION: VERSION, parseMenge: parseMenge, parseGrundpreis: parseGrundpreis, angebot: angebot,
    nochGueltig: nochGueltig, passt: passt, vorab: vorab, suchtext: suchtext, ALDI_NORD: ALDI_NORD, aldiNordNummern: aldiNordNummern, ausAldiNord: ausAldiNord, bedarf: bedarf, kosten: kosten, abgleich: abgleich, stamm: stamm
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.AngeboteKern = api;
})(typeof self !== "undefined" ? self : this);
