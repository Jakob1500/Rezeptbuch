/**
 * Abgleich-Kern (28.12.2026): vergleicht einen Kassenbon mit der Einkaufsliste. Reine Rechenlogik ohne Netz und Oberfläche.
 * vergleichen(bonArtikel, basis): bonArtikel = [{ key, name, g, anzahl, zeile? }], basis = [{ key, name, gramm, ok }]
 *   → { liste: [{ bon: [Index …], posten: Index, sicher: true|false }], extra: [Bon-Index …], fehlt: [Posten-Index …] }
 * Im Zweifel wird nicht zusammengelegt: sicher = false heißt „könnte dasselbe sein“, die Person entscheidet.
 */
(function (root) {
  "use strict";
  var K = root.RezeptKern || null, V = root.VorratKern || null;
  if (typeof module !== "undefined" && module.exports) { K = require("./rezept-kern.js"); V = require("./vorrat-kern.js"); if (V.mit) V.mit(K); }
  function menge(t) { var o = Object.create(null); t.split(" ").filter(Boolean).forEach(function (w) { o[w] = 1; }); return o; }
  function je(o) { var r = Object.create(null); Object.keys(o).forEach(function (k) { r[k] = menge(o[k]); }); return r; }
  // Gleiche Ware, nur andere Sorte: steht vor oder bei dem Grundwort
  var SORTE = je({ tomate: "rispen strauch roma romana fleisch eier busch flaschen ochsenherz san marzano", milch: "voll h kuh weide heu alpen land bergbauern berg", kartoffel: "speise früh salat festkochend mehlig vorwiegend drilling", zwiebel: "speise gemüse haushalts rot gelb weiß", gurke: "salat schlangen land mini", paprika: "spitz gemüse rot gelb grün mix tricolor", mehl: "weizen", butter: "süßrahm sauerrahm mildgesäuert marken weide land alpen", zucker: "kristall haushalts raffinade fein",
    ei: "freiland boden hühner bodenhaltung freilandhaltung", apfel: "tafel rot grün elstar gala braeburn jonagold boskoop granny smith fuji pink lady cox topaz wellant", joghurt: "natur", sahne: "schlag süß", wasser: "mineral tafel sprudel still medium", traube: "wein tafel hell dunkel rot weiß kernlos", salz: "speise jod tafel meer", champignon: "braun weiß", spinat: "blatt", hackfleisch: "gemischt halb", reis: "langkorn basmati jasmin duft parboiled", orange: "saft", birne: "tafel", nudel: "hartweizen", möhre: "bund wasch", spargel: "weiß" });
  // Klingt ähnlich, ist aber etwas anderes
  var NIE = je({ milch: "reis butter kondens dosen scheuer sonnen kaffee dinkel erbsen schoko schokoladen erdbeer bananen vanille dick reinigungs", reis: "milch puff klebe", sahne: "sauer kaffee sprüh", butter: "nuss kakao kräuter shea knoblauch apfel mandel trüffel", zwiebel: "frühlings röst lauch silber perl", kartoffel: "süß", lauch: "knob schnitt bär", gurke: "gewürz essig senf salz sauer delikatess", zucker: "vanille vanillin puder trauben gelier zimt", käse: "frisch hütten leber fleisch mager",
    apfel: "granat erd liebes", wasser: "rosen orangenblüten koch wasch abwasch", ei: "oster schoko überraschungs", salat: "kartoffel nudel fleisch eier kraut obst wurst geflügel", nuss: "muskat kokos", bohne: "kaffee kakao espresso", erbse: "kicher wasabi", pfeffer: "cayenne", wein: "sch", birne: "glüh", quark: "kräuter frucht", kohl: "al", mehl: "panier", rettich: "meer", pflaume: "trocken", lachs: "see", öl: "chili duft massage motor baby", hackfleisch: "vegan vegetarisch" });
  var NIE_IMMER = menge("kokos kokosnuss hafer soja mandel cashew erdnuss haselnuss sesam getrocknet getr gedörrt passiert pass stückig gehackt geschält dose dosen konserve pulver eingelegt sonnengetrocknet püriert geröstet instant");
  // Steht das hinter dem Lebensmittel, ist es ein anderes: „Milch Schokolade“, „Butter Keks“
  var FREMD = menge("schokolade schoko keks eis pudding suppe sauce soße chip chips riegel püree saft creme mark pulver drink getränk tee kuchen pizza brötchen stäbchen ketchup pesto dip aufstrich brotaufstrich bonbon waffel cracker brei kaffee essig öl likör shake");
  var EGAL = menge("bio frisch lose natur natürlich regional deutsch deutschland spanien italien holland niederlande klasse handelsklasse mild classic klassisch original premium fettarm haltbar halt länger länderfrisch und oder mit ohne von der die das aus art ca etwa packung packungen pack pck päckchen beutel netz bund schale becher tüte tetrapak stück stk st kg g gr ml cl l liter el tl prise fett groß klein mittelgroß reif fest neu ja rewe edeka penny lidl aldi milsani milbona gutbio alnatura dennree demeter bioland naturland weihenstephan bärenmarke landliebe barilla mutti dmbio taifun gut günstig beste wahl qs xl xxl m s");
  // Güte und Herkunft ändern die Ware nicht: „Deutsche Markenbutter“ = „Butter“. „Griechischer Joghurt“, „Sauce holländisch“, „Italienische Kräuter“, „junge Zwiebeln“ schon
  var GUETE = /^(?:dt|dtsch|irl|span|ital|franz|holl|österr|(?:deutsch|irisch|spanisch|italienisch|französisch|holländisch|niederländisch|österreichisch|dänisch|polnisch|belgisch|bayrisch|bayerisch|norddeutsch|süddeutsch|europäisch|marokkanisch|regional|heimisch|zart|kernig|fein|jung|rein|echt|edel|ausgesucht|ausgewählt|erlesen|traditionell|hochwertig|erntefrisch|marktfrisch|ofenfrisch)(?:e[rnsm]?)?|feinste[rnsm]?|beste[rnsm]?|schweizer|allgäuer|marken|qualität|qualitäts|markenqualität|güteklasse|spitzenqualität|land|bauern|hof|extra|herkunft)$/, NICHT = /sauce|soße|dressing|kräuter|joghurt|suppe|zwiebel|gewürz/;
  function guete(l) { var eng = l.some(function (w) { return NICHT.test(w); }), o = l.map(function (w) { return w.replace(/^(?:bio|marken|qualitäts)(?=[a-zäöü]{4})/, "").replace(/^(?:land|bauern|edel|frisch)(?=(?:butter|milch|joghurt|brot|brötchen|eier|ei|schinken|leberwurst|salami|quark|sahne)$)/, ""); }), r = o.filter(function (w) { return !GUETE.test(w) || eng && !/^(?:dt|dtsch|deutsch|marken|qualität|land|bio)/.test(w); }); return r.length ? r : o; }
  var GRUPPE = je({ käse: "gouda emmentaler edamer cheddar tilsiter butterkäse bergkäse", pilz: "champignon pfifferling shiitake kräuterseitling", salat: "rucola lollo" });
  var TAG = 864e5;

  // Gleicher Vorratsschlüssel, aber die Zeile nennt etwas Verarbeitetes: lieber fragen
  function anders(t, key) { t = String(t || "").toLowerCase(); return /\bvegan|pulver|chips|suppe|püree|saft\b|.salat\b/.test(t) || /^(tomate|pilz|champignon|apfel|mango|aprikose|pflaume|banane)/.test(key) && /getrocknet|\bgetr\b/.test(t); }

  function einzahl(w) { // Tomaten → tomate, Äpfel → apfel; Zutaten kennt der Rezept-Kern, Eigenschaftswörter verlieren ihre Endung
    w = w.replace(/^(.{3,}(?:isch|ig|lich|frei|arm|end|ert|iert|ackt|ält|net|rot|gelb|grün|weiß|braun|hell|dunkel|süß|bar|los))e[rnsm]?$/, "$1").replace(/^(rot|gelb|grün|weiß|braun|hell|frisch|fein|groß|klein|süß|mild|reif|halb)e[rnsm]?$/, "$1").replace(/^sau(re[rnsm]?|er)$/, "sauer").replace(/^vegan\w*$/, "vegan").replace(/^dunkle[rnsm]?$/, "dunkel");
    var n = w === "paprika" ? w : K ? K.normName(w) : w.replace(/eier$/, "ei").replace(/(e)n$/, "$1").replace(/(el|er)n$/, "$1"); n = n && !/ /.test(n) ? n : w; return n.replace(/eier$/, "ei").replace(/pilze$/, "pilz");
  }
  var merk = Object.create(null), merkZahl = 0;
  function worte(t) { t = String(t == null ? "" : t).slice(0, 120); if (merk[t]) return merk[t]; if (++merkZahl > 2000) { merk = Object.create(null); merkZahl = 1; } return merk[t] = zerlegen(t); }
  function zerlegen(t) {
    t = t.toLowerCase().normalize("NFC").replace(/@.*$/, "").replace(/suess/g, "süß").replace(/weiss/g, "weiß").replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/(^|[^aeäq])ue/g, "$1ü").replace(/\(([^)]*)\)/g, function (_, x) { return /dose|getrocknet|glas/.test(x) ? " " + x + " " : " "; }).replace(/\d+(?:[.,]\d+)?\s*(?:x|kg|g|gr|ml|cl|l|liter|er|stk|stück|%)?(?![a-zäöüß])\.?/g, " ")
      .replace(/kirschtom|cherry[\s-]?tom|cocktail[\s-]?tom/g, "kirschtom").replace(/tom\b\.?(?!aten)/g, "tomate").replace(/kart\b\.?/g, "kartoffel").replace(/\bgetr\b\.?/g, "getrocknet").replace(/brustfilet/g, "brust").replace(/\bh[\s-]?milch/g, "milch").replace(/\bhack\b/g, "hackfleisch").replace(/([a-zäöü]{3,})hack\b/g, "$1hackfleisch").replace(/\bspitz /g, "spitz");
    return guete(t.split(/[^a-zäöüßéèêàâîôç]+/).filter(Boolean)).map(einzahl).filter(function (w) { return w.length > 1 && !EGAL[w]; });
  }
  // „rispentomate“ → Grundwort tomate + rispen
  function vorne(w, kopf) { return w.length > kopf.length + 1 && w.slice(-kopf.length) === kopf ? w.slice(0, -kopf.length) : ""; }
  function schlank(l) { // Sorten weglassen, die nichts ändern
    var kopf = Object.keys(SORTE).filter(function (k) { return l.some(function (w) { return w === k || SORTE[k][vorne(w, k)]; }); })[0]; if (!kopf) return l;
    return l.map(function (w) { return SORTE[kopf][vorne(w, kopf)] ? kopf : w; }).filter(function (w) { return w === kopf || !SORTE[kopf][w]; });
  }
  /** 3 = gleich, 2 = nur eine andere Sorte, 1 = könnte dasselbe sein, 0 = nichts gemeinsam, -1 = klingt ähnlich, ist aber anders */
  function beziehung(a, b) {
    var x = worte(a), y = worte(b); if (!x.length || !y.length) return 0; var gleich = function (p, q) { return p.slice().sort().join(" ") === q.slice().sort().join(" "); };
    if (gleich(x, y)) return 3; x = schlank(x); y = schlank(y); if (gleich(x, y)) return 2;
    if (y.length !== 1 || x.length === 1 && y[0].length > x[0].length) { var z = x; x = y; y = z; } if (y.length !== 1) return 0;
    var kopf = y[0], nie = NIE[kopf] || {}, i = -1, vor = ""; if (kopf.length < 2) return 0;
    x.forEach(function (w, n) { if (w === kopf || vorne(w, kopf)) { i = n; vor = vorne(w, kopf); } });
    if (x.some(function (w) { return w.indexOf(kopf) === 0 && FREMD[w.slice(kopf.length)]; })) return -1; // Paprikapulver, Zitronensaft
    if (i < 0) return x.length === 1 && GRUPPE[kopf] && GRUPPE[kopf][x[0]] ? 1 : 0;
    var stamm = vor.replace(/-$/, ""), dazu = x.filter(function (w, n) { return n !== i; }); if (x.slice(i + 1).some(function (w) { return FREMD[w]; })) return -1;
    if (stamm) dazu.push(stamm); if (dazu.some(function (w) { var o = w.replace(/(en|n|s)$/, ""); return nie[w] || nie[o] || NIE_IMMER[w] || NIE_IMMER[o]; })) return -1;
    if (stamm && stamm.length < 3 || kopf === "ei" && stamm) return 0; return 1; // „Reis“ endet auf „Eis“
  }
  function schluessel(k) { return k ? V ? V.schluessel(String(k)) : String(k) : ""; }
  function wert(a, b) {
    var ka = schluessel(a.key), gleich = ka && ka === schluessel(b.key), zeile = a.zeile ? beziehung(a.zeile, b.name) : 0, max = 0, nie = false;
    if (!gleich && V && V.haushalt) { var ha = V.haushalt(a.name || a.key), hb = ha && V.haushalt(b.name || b.key); if (ha && hb && ha.key === hb.key) return 3; }
    if (gleich) { var va = anders([a.zeile, a.name].join(" "), ka), vb = anders(b.name, ka); return va !== vb && !anders(ka, ka) || zeile === -1 ? 1 : 3; }
    if (ka && b.key && (ka === "dosentomaten") !== (schluessel(b.key) === "dosentomaten")) return 0; // Dose und frisch sind zwei Einkäufe
    var nn = a.name && b.name ? beziehung(a.name, b.name) : 0; if (nn > 1 && zeile !== -1) return nn;
    [[a.name, b.name], [a.key, b.key], [a.name, b.key], [a.key, b.name]].forEach(function (p) { var w = p[0] && p[1] ? beziehung(p[0], p[1]) : 0; if (w === -1) nie = true; max = Math.max(max, w); }); if (nie || zeile === -1) return 0;
    return Math.max(max, zeile);
  }
  function vergleichen(bon, basis) {
    bon = Array.isArray(bon) ? bon : []; basis = Array.isArray(basis) ? basis : []; var zu = basis.map(function () { return { s: [], u: [] }; }), extra = [], offen = [];
    bon.forEach(function (a, n) {
      var top = null; if (a) basis.forEach(function (b, m) { if (!b) return; var w = wert(a, b); if (w < 1) return;
        var r = w * 100 + (a.name && b.name && beziehung(a.name, b.name) === 3 ? 20 : 0) + (zu[m].s.length ? 0 : 10) + (b.ok ? 0 : 1); if (!top || r > top.r) top = { r: r, m: m, w: w }; });
      if (!top) extra.push(n); else if (top.w >= 2) zu[top.m].s.push(n); else offen.push([n, top.m]);
    });
    offen.forEach(function (o) { if (zu[o[1]].s.length) extra.push(o[0]); else zu[o[1]].u.push(o[0]); }); // der Posten ist schon sicher gefunden: dann ist das hier etwas Zusätzliches
    var liste = [], fehlt = []; zu.forEach(function (z, m) { if (z.s.length || z.u.length) liste.push({ bon: z.s.length ? z.s : z.u, posten: m, sicher: !!z.s.length }); else fehlt.push(m); });
    return { liste: liste, extra: extra.sort(function (a, b) { return a - b; }), fehlt: fehlt };
  }

  /** Gekaufte Menge ersetzt die gebuchte: Vorrat jetzt + (Bon − gebucht). Inzwischen Verbrauchtes bleibt abgezogen. buch = { k: Kaufzeitpunkt der Buchung, g: gebuchte Menge }.
   *  false = seitdem von Hand geändert oder neu gekauft, dann bleibt der Vorrat, wie er ist. */
  function ersetzen(pantry, key, buch, g, o) {
    var e = pantry[key]; o = o || {}; if (!e || !buch || e.kauf !== buch.k) return false; if (e.g == null || e.stufe) return true;
    var jetzt = o.jetzt || Date.now(), da = V.rest(e, key, jetzt), neu = Math.max(0, Math.round(da + g - (buch.g || 0)));
    e.g = neu; e.stand = jetzt; e.at = jetzt; e.have = neu > 0; delete e.gs; if (e.alt) e.alt.neu = Math.round(g); if (o.pack) { e.pack = o.pack; e.packEcht = true; }
    if (o.genau && (e.genau || da - (buch.g || 0) <= (e.pack || 100) * 0.05)) { e.genau = 1; if (o.stk) { e.stk = o.stk; if (o.einh) e.einh = o.einh; else delete e.einh; } else { delete e.stk; delete e.einh; } } return true;
  }

  // Fingerabdruck eines Bons: je Artikel eine Prüfzahl aus Ware, Anzahl und Betrag, in der Reihenfolge des Bons. Laden, Datum und Summe gehen nie ein.
  function zahl(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function abdruck(artikel, posten) {
    return artikel.map(function (a) { var z = [a.zeile].concat(a.auch || []).filter(Boolean), c = (posten || []).filter(function (p) { return z.some(function (n) { return p.name.indexOf(n) !== -1; }); }).reduce(function (s, p) { return s + (p.c || 0); }, 0); return zahl([a.key, a.anzahl || 1, c].join("|")); });
  }
  /** Welche Artikel stehen auf einem schon eingetragenen Bon? → [true|false …]. alte = [[Prüfzahl …] …] */
  function bekannt(neu, alte) {
    var da = neu.map(function () { return false; }); (alte || []).forEach(function (p) {
      var g = neu.filter(function (h) { return p.indexOf(h) !== -1; }).length, lang = 0, n = Math.min(p.length, neu.length);
      var passt = function (x, y) { var t = x.filter(function (h, i) { return h === y[i]; }).length; return t === x.length || x.length > 2 && t === x.length - 1; }; // eine Zeile darf anders gelesen sein
      for (var l = 1; l <= n; l++) if (passt(p.slice(-l), neu.slice(0, l)) || passt(neu.slice(-l), p.slice(0, l))) lang = l; // zweite Hälfte beginnt mit den letzten Zeilen der ersten
      if (!(neu.length === 1 && p.length === 1 && g || g > 1 && (g >= neu.length * 0.7 || g >= p.length * 0.7) || lang && neu.length > 1 && p.length > 1)) return;
      neu.forEach(function (h, i) { if (p.indexOf(h) !== -1) da[i] = true; });
    }); return da;
  }

  /** Gemerkte Listen, Buchungen und Fingerabdrücke aus Speicher oder Sicherung: nur bekannte Felder, höchstens zwei Listen, nach sieben Tagen vergessen. */
  function sauber(s, jetzt) {
    jetzt = jetzt || Date.now(); s = s && typeof s === "object" ? s : {}; var ob = function (x) { return x && typeof x === "object" && !Array.isArray(x); }, jung = function (t) { return t > jetzt - 7 * TAG && t < jetzt + TAG; }, text = function (x, n) { return typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, n) : ""; }, gramm = function (x) { return x > -1e5 && x < 1e5 ? Math.round(x) : 0; };
    var o = { letzte: [], buch: {}, bons: [] }, eintrag = function (x) { var r = { n: text(x.n, 60), g: gramm(x.g), k: +x.k }; if (x.s) r.s = 1; if (x.b) r.b = x.b > jetzt - TAG && x.b < jetzt + TAG ? +x.b : 1; if (x.a) r.a = 1; if (x.o) r.o = 1; return r; };
    (Array.isArray(s.letzte) ? s.letzte : []).filter(function (l) { return ob(l) && jung(l.at) && Array.isArray(l.p); }).slice(0, 2).forEach(function (l) {
      var p = l.p.slice(0, 200).filter(function (x) { return ob(x) && text(x.key, 80) && text(x.n, 60); }).map(function (x) { var r = eintrag(x); r.key = text(x.key, 80); r.ok = x.ok ? 1 : 0; if (!jung(r.k)) delete r.k; return r; }); if (p.length) o.letzte.push({ at: +l.at, p: p }); });
    if (ob(s.buch)) Object.keys(s.buch).slice(0, 500).forEach(function (k) { var x = s.buch[k]; if (k.length > 80 || k === "__proto__" || !ob(x) || !jung(x.k)) return; o.buch[k] = eintrag(x); if (ob(x.v) && jung(x.v.k)) o.buch[k].v = eintrag(x.v); });
    (Array.isArray(s.bons) ? s.bons : []).slice(-5).forEach(function (l) { l = (Array.isArray(l) ? l : []).filter(function (h) { return h >= 0 && h <= 4294967295 && h % 1 === 0; }).slice(0, 200); if (l.length) o.bons.push(l); });
    return o;
  }
  var api = { VERSION: "0.1.0", vergleichen: vergleichen, beziehung: beziehung, ersetzen: ersetzen, abdruck: abdruck, bekannt: bekannt, sauber: sauber };
  if (typeof module !== "undefined" && module.exports) module.exports = api; root.AbgleichKern = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
