/**
 * Kochabzug-Kern (28.12.2026): Was geht nach „Gekocht“ vom Vorrat ab? Reine Rechenlogik ohne Netz und Oberfläche.
 * Rezept, Einkaufszettel, Kassenbon und Handeingabe schreiben dieselbe Ware verschieden („Ramennudeln“, „Ramen Nudeln“, „RAMEN“).
 * finden(pantry, zutat, streng) → Schlüssel im Vorrat oder null. streng = nur dieselbe Ware; sonst auch die nächste Sorte (Kirschtomaten → Tomaten).
 * menge(zutat, ziel, eintrag, NW) → { g, etwa } oder null (nur „etwas“, „zum Garnieren“).
 * kochen(pantry, zutaten, faktor, NW, jetzt) → { vorher, namen, ab: { schluessel: g } } wie im Vorrat-Kern, nur mit Zuordnung.
 */
(function (root) {
  "use strict";
  var K = root.RezeptKern || null, V = root.VorratKern || null;
  if (typeof module !== "undefined" && module.exports) { K = require("./rezept-kern.js"); V = require("./vorrat-kern.js"); if (V.mit) V.mit(K); }

  // Wörter, die die Ware nicht ändern. „Gehackt“, „getrocknet“, „vegan“, „geräuchert“ stehen absichtlich nicht hier
  var BEIWORT = /^(?:bio|frisch|groß|klein|mittelgroß|mittel|reif|weich|hart|wachsweich|festkochend|vorwiegend|mehligkochend|tk|tiefgekühlt|weichgekocht|hartgekocht|wachsweichgekocht|halbiert|instant|natur)(?:e[rnsm]?)?$/;
  var FARBE = /^(?:rot|gelb|grün|weiß|braun|bunt)(?:e[rnsm]?)?$/;
  // Dieselbe Ware unter anderem Namen (ganzer Name ohne Leerzeichen und Bindestrich)
  var GLEICH = [
    ["ramen", /^ramen?(?:nudeln?|noodles?|packung(?:en)?)?$/], ["udon", /^udon(?:nudeln?|noodles?)?$/], ["soba", /^soba(?:nudeln?|noodles?)?$/], ["mie", /^(?:mie|wok|asia|chinesischeeier)nudeln?$/],
    ["reisnudel", /^(?:reis(?:band)?|pho)nudeln?$/], ["glasnudel", /^glasnudeln?$/], ["nudel", /^(?:nudeln?|pasta)(?:nachwahl)?$/],
    ["ei", /^(?:(?:ramen|freiland|hühner|bio)?ei(?:er|ern)?|eigröße[ml])$/], ["nori", /^nori(?:blatt|blätter[n]?|algen?|algenblätter|algenblatt)?$/],
    ["frühlingszwiebel", /^(?:frühlings|lauch|jung)zwiebeln?$/], ["möhre", /^(?:möhren?|karotten?|mohrrüben?)$/], ["lauch", /^(?:lauch(?:stangen?)?|porree)$/], ["pakchoi", /^(?:baby|mini)?(?:pakchoi|pakchoy|bokchoy|bokchoi|paksoi)$/],
    ["hähnchenbrust", /^(?:hähnchen|hühnchen|hühner)(?:brust)?(?:filets?|brust)$/], ["lachs", /^lachs(?:filets?|steaks?)?$/], ["garnele", /^(?:riesen)?(?:garnelen?|shrimps?|prawns?)$/],
    ["shiitake", /^shiitakes?(?:pilze?n?)?$/], ["champignon", /^champignons?$/], ["mungosprosse", /^(?:mung(?:o)?bohnen|soja(?:bohnen)?|mungo)?(?:sprossen?|keimlinge?)$/],
    ["toast", /^toast(?:brot|scheiben?)?$/], ["gurke", /^(?:salat|schlangen)?gurken?$/], ["chili", /^chili(?:s|schoten?)?$/], ["limette", /^limetten?$/], ["zitrone", /^zitronen?$/], ["joghurt", /^(?:natur)?joghurt$/], ["mehl", /^(?:weizen)?mehl(?:typ\d+)?$/],
    ["milch", /^(?:kuh|voll|h)?milch$/], ["tofu", /^(?:natur)?tofu(?:natur)?$/], ["knoblauch", /^knoblauch(?:zehen?|knollen?)?$/], ["brokkoli", /^brokkoli(?:röschen)?$/], ["blumenkohl", /^blumenkohl(?:röschen)?$/], ["feta", /^(?:feta(?:käse)?|schafskäse|hirtenkäse)$/]
  ];
  // Nächste Sorte: gilt nur, wenn genau die Ware nicht da ist. Wer Kirschtomaten braucht und nur Tomaten hat, hat die genommen
  var SORTE = [
    ["tomate", /^(?:(?:kirsch|cherry|cocktail|dattel|rispen|strauch|fleisch|roma|snack)?tomaten?)$/], ["spinat", /^(?:baby|blatt|rahm)?spinat$/], ["sahne", /^(?:koch|schlag|süße)?sahne$/],
    ["hack", /^(?:rinder?|schweine?|gemischtes)?hack(?:fleisch)?$/], ["pilz", /^(?:pilze?n?|(?:stein)?champignons?|egerlinge?|shiitakes?(?:pilze?)?|kräuterseitlinge?|austernpilze?)$/],
    ["limette", /^limetten?(?:saft)?$/], ["zitrone", /^zitronen?(?:saft|abrieb|schale)?$/], ["ei", /^(?:ei(?:er)?|eigelbe?|eiweiße?|eidotter)$/], ["tomatenstueck", /^(?:dosentomaten?|passiertetomaten?|passata|gehacktetomaten?|stückigetomaten?)$/],
    ["zwiebel", /^(?:zwiebeln?|schalotten?)$/], ["nudel", /^(?:mie|wok|asia|chinesischeeier)?nudeln?$/], ["petersilie", /^(?:glatte|krause)?petersilie$/], ["salat", /^(?:kopf|eisberg|römer|romana|blatt|pflück)?salat(?:herzen)?$/]
  ];
  function platt(k) {
    var w = String(k == null ? "" : k).slice(0, 120).toLowerCase().normalize("NFC").replace(/@.*$/, "").replace(/\([^)]*\)/g, " ").replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/(^|[^aeäq])ue/g, "$1ü").replace(/weiss/g, "weiß").replace(/suess/g, "süß").split(/[^a-zäöüßéèêàâîôç0-9]+/).filter(Boolean);
    var r = w.filter(function (x) { return !BEIWORT.test(x); }); if (!r.length) r = w;
    if (r.length === 2 && FARBE.test(r[0]) && /^(?:paprika(?:schoten?)?|zwiebeln?|champignons?|chilis?|chilischoten?)$/.test(r[1])) r = [r[1].replace(/^paprikaschoten?$/, "paprika")];
    return r.join("");
  }
  function gruppe(l, p) { for (var i = 0; i < l.length; i++) if (l[i][1].test(p)) return l[i][0]; return null; }
  var merk = Object.create(null), zahl = 0;
  function form(k) { // [dieselbe Ware, Sorte]
    k = String(k == null ? "" : k); if (merk[k]) return merk[k]; if (++zahl > 3000) { merk = Object.create(null); zahl = 1; }
    var p = platt(k); return merk[k] = [gruppe(GLEICH, p) || p, gruppe(SORTE, p)];
  }
  function voll(e, k, jetzt) { return !!e && V.stufe(e, k, jetzt) !== "leer"; }
  function finden(pantry, i, streng, jetzt) {
    var k = V.schluessel(i), e = pantry[k]; jetzt = jetzt || Date.now(); if (voll(e, k, jetzt)) return k;
    var a = [form(k)]; if (typeof i === "object" && i.name && !/ getrocknet$/.test(k) && k !== "dosentomaten") a.push(form(i.name)); var best = null, wert = 0;
    Object.keys(pantry).forEach(function (x) {
      if (x === k || !voll(pantry[x], x, jetzt)) return; var b = [form(x)]; if (pantry[x].name && x !== "dosentomaten") b.push(form(pantry[x].name)); var w = 0;
      a.forEach(function (p) { b.forEach(function (q) { w = Math.max(w, p[0] && p[0] === q[0] ? 2 : !streng && p[1] && p[1] === q[1] ? 1 : 0); }); });
      if (w > wert) { best = x; wert = w; }
    });
    return best || (e ? k : null);
  }
  var EIN_STUECK = { ei: 55, zwiebel: 80, knoblauch: 4, limette: 60, zitrone: 80 };
  var NUR_WENIG = /\b(?:etwas|bisschen|wenig|prise|schuss|spritzer|nach (?:geschmack|belieben|bedarf|wunsch)|zum (?:garnieren|bestreuen|servieren|anbraten|braten|dekorieren|abschmecken|würzen|toppen)|für die (?:deko|form|garnitur)|optional|to taste|to serve|for garnish|a little|some)\b/i;
  function menge(i, ziel, e, NW) {
    var g = K.zutatGramm(i, NW), z = form(ziel)[0], p = e && e.pack || V.packung(ziel, e && e.gang || i.aisle), q = i.qtyMax != null ? (i.qty + i.qtyMax) / 2 : i.qty, u = i.unit || "";
    if (q != null && /^(?:Stk)?$/.test(u) && z === "ei") return { g: q * 55 }; // auch Eigelb: Es wird ein ganzes Ei aufgeschlagen
    if (g != null && g > 0 && /saft/.test(V.schluessel(i)) && EIN_STUECK[z]) return { g: Math.max(1, Math.round(g / 30)) * EIN_STUECK[z], etwa: true }; // rund 30 ml Saft je Frucht
    if (g != null && g > 0) return { g: g };
    if (q != null && q > 0) {
      var g2 = K.zutatGramm(Object.assign({}, i, { key: ziel, name: V.anzeige(ziel) }), NW); if (g2) return { g: g2, etwa: true };
      if (/^(?:Pck|Netz|Glas|Dose|Becher|Beutel|Bund|Schale|Knolle|Flasche|Kopf|Block)$/.test(u)) return { g: q * p, etwa: true };
      if (u === "Portion") return { g: q * 100, etwa: true };
      if (/^(?:Prise|Msp|Spritzer|Schuss|TL|EL)$/.test(u)) return null;
      return { g: Math.min(p, q * (EIN_STUECK[z] || p / 4)), etwa: true };
    }
    return NUR_WENIG.test((i.raw || "") + " " + (i.note || "")) ? null : { g: p / 2, etwa: true }; // „Nudeln“ ohne Zahl: eine halbe Packung
  }
  function zaehlt(i) { return !i.teilrezept && !i.optional && !i.weg; }
  function kochen(pantry, zutaten, faktor, NW, jetzt) {
    jetzt = jetzt || Date.now(); var vorher = {}, namen = [], ab = {};
    zutaten.filter(zaehlt).forEach(function (i) {
      var k = finden(pantry, i, false, jetzt), e = k && pantry[k]; if (!e || V.istDauer(k, e.gang || i.aisle)) return;
      if (e.g == null) { // steht nur als „da“ oder „wenig“ drin (alte Sicherung): eine übliche Packung annehmen
        var st = V.stufe(e, k, jetzt); if (st === "leer") return; if (!(k in vorher)) { vorher[k] = JSON.parse(JSON.stringify(e)); }
        e.pack = e.pack || V.packung(k, e.gang || i.aisle); e.g = st === "wenig" ? e.pack * 0.25 : e.pack; delete e.stufe; e.stand = jetzt; e.kauf = e.kauf || e.at || jetzt;
      }
      var m = menge(i, k, e, NW), vor = V.rest(e, k, jetzt); // unter 1 g („1 Prise“) lohnt keine Buchung
      if (!m || m.g * faktor < 1) { if (vorher[k] && !(k in ab)) { pantry[k] = vorher[k]; delete vorher[k]; } return; }
      var r = V.kochen(pantry, [{ key: k, g: m.g * faktor, gang: e.gang || i.aisle }], jetzt); if (!r.namen.length) return;
      if (!(k in vorher)) vorher[k] = r.vorher[k]; if (namen.indexOf(r.namen[0]) === -1) namen.push(r.namen[0]); ab[k] = (ab[k] || 0) + Math.max(0, Math.round(vor - pantry[k].g));
    });
    Object.keys(ab).forEach(function (k) { pantry[k].koch = { t: jetzt, g: ab[k] }; }); // für die Zeile im Vorrat
    return { vorher: vorher, namen: namen, ab: ab };
  }

  var api = { finden: finden, menge: menge, kochen: kochen, form: form };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.KochabzugKern = api;
})(typeof window !== "undefined" ? window : globalThis);
