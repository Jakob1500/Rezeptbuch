/**
 * Kochabzug-Kern (28.12.2026): Was geht nach „Gekocht“ vom Vorrat ab? Reine Rechenlogik ohne Netz und Oberfläche.
 * Rezept, Einkaufszettel, Kassenbon und Handeingabe schreiben dieselbe Ware verschieden („Ramennudeln“, „Ramen Nudeln“, „RAMEN“).
 * finden(pantry, zutat, streng) → Schlüssel im Vorrat oder null. streng = nur dieselbe Ware; sonst auch die nächste Sorte (Kirschtomaten → Tomaten).
 * menge(zutat, ziel, eintrag, NW) → { g, etwa } oder null (nur „etwas“, „zum Garnieren“).
 * planen(…) → Posten [{ name, key, g, etwa, dauer }], abziehen(pantry, posten) → { vorher, namen, ab: { schluessel: g }, anteil: { gewürz: 0–1 }, posten }; kochen = beides.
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
    var g = K.zutatGramm(i, NW), z = form(ziel)[0], p = e && e.pack || V.packung(ziel, e && e.gang || i.aisle), q = i.qtyMax != null ? (i.qty + i.qtyMax) / 2 : i.qty, u = i.unit || "", stk = e && e.genau && e.stk;
    if (q != null && /^(?:Stk)?$/.test(u) && z === "ei") return { g: q * (stk && !e.einh ? stk : 55) }; // auch Eigelb: Es wird ein ganzes Ei aufgeschlagen
    if (q > 0 && stk && (e.einh ? u && new RegExp("^" + (e.einh === "Packung" ? "Pck" : e.einh) + "$").test(u) : /^(?:Stk)?$/.test(u) && gleich(i, ziel))) return { g: q * stk }; // in Stück gekauft, in Stück verbraucht
    if (g != null && g > 0 && /saft/.test(V.schluessel(i)) && EIN_STUECK[z]) return { g: Math.max(1, Math.round(g / 30)) * EIN_STUECK[z], etwa: true }; // rund 30 ml Saft je Frucht
    if (g > 0 && q > 0 && /^(?:ml|cl|l)$/.test(u)) { var ml = q * { ml: 1, cl: 10, l: 1000 }[u]; if (g > ml * 0.85 && g < ml * 1.15) g = ml; } // der Vorrat zählt Milch in ml, nicht nach Gewicht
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
  function gleich(i, ziel) { return V.schluessel(i) === ziel || form(V.schluessel(i))[0] === form(ziel)[0]; }

  // ------------------------------------------------------------------ Gewürze, Öle, Soßen, Brühe: Anteil der Packung statt Gramm (28.12.2026)
  // Eintrag im Vorrat: ant = wie viel noch da ist (0 bis 1). Packungen und übliche Mengen je Portion sind Schätzungen, deshalb zeigt die App „ca. 80 %“
  var DAUER = [[/^(?:meer|jod|stein)?salz$/, 500, 1.5], [/pfeffer/, 50, 0.3], [/öl$/, 750, 5], [/essig/, 500, 4], [/soja|tamari|shoyu/, 250, 6], [/fisch(?:sauce|soße)|austern/, 250, 4], [/senf/, 200, 5], [/honig|sirup|dicksaft/, 300, 7], [/sauce|soße|ketchup|mayo/, 250, 12], [/paste|harissa|miso/, 200, 8], [/brühe|bouillon|fond/, 150, 4], [/backpulver/, 150, 2], [/natron/, 50, 1], [/vanillezucker/, 80, 3], [/lorbeer/, 10, 0.1], [/safran/, 1, 0.05], [/muskat/, 30, 0.1], [/nelke|kardamom|sternanis|zimtstange/, 30, 0.3]];
  function dauerWert(key) { return DAUER.filter(function (x) { return x[0].test(key); })[0] || [null, 40, 0.6]; }
  function dauerMenge(i, key, e, NW, port) { // Gramm oder ml aus der Packung für i (schon mit Rezeptfaktor) → { g, etwa }
    var w = dauerWert(key), q = i && (i.qtyMax != null ? (i.qty + i.qtyMax) / 2 : i.qty), u = i && i.unit || "", g = i && q > 0 ? K.zutatGramm(i, NW) : null;
    if (/brühe|bouillon|fond/.test(key)) { // 1 Liter Brühe sind rund 20 g Pulver; wer fertige Brühe kauft, gießt sie direkt ab
      if (q > 0 && /^(?:ml|cl|l)$/.test(u)) { var ml = q * { ml: 1, cl: 10, l: 1000 }[u]; return { g: e && e.inhalt >= 330 ? ml : ml * 0.02 }; }
      if (q > 0 && !u) return { g: q * 10 }; // Würfel
    }
    if (q > 0 && u === "Prise") return { g: q * 0.3 }; if (q > 0 && u === "Msp") return { g: q * 0.25 };
    if (q > 0 && /^(?:TL|EL)$/.test(u) && !(g > 0)) return { g: q * (u === "EL" ? 3 : 1) * (w[1] >= 200 ? 5 : 2) };
    return g > 0 ? { g: g } : { g: w[2] * port, etwa: true, proPort: true };
  }
  function anteil(e) { return e.ant != null ? e.ant : e.stufe === "wenig" ? 0.2 : e.stufe === "leer" ? 0 : 1; }
  function dauerInhalt(e, key) { return e && e.inhalt || dauerWert(key)[1]; }

  function zaehlt(i) { return !i.teilrezept && !i.optional && !i.weg; }
  function kopie(o) { return JSON.parse(JSON.stringify(o)); }
  // Nicht im Vorrat: Für den Kompass (o.alle) zählt trotzdem, wie viel davon im Topf war
  function fehlt(i, eigen, faktor, NW, o) { var r = { name: i.name, key: null }; if (!o.alle) return r; var m = menge(i, eigen, null, NW); r.gang = i.aisle || ""; if (m && m.g * faktor >= 1) { r.g = m.g * faktor; if (m.etwa) r.etwa = true; } return r; }
  /** Ein Posten: Was geht für diese Zutat vom Vorrat ab? → { name, key, g, etwa, dauer } ; key null = nicht im Vorrat ; null = zählt nicht */
  function einPosten(pantry, i, faktor, NW, jetzt, o) {
    o = o || {}; var k = finden(pantry, i, false, jetzt), e = k && pantry[k], eigen = V.schluessel(i), port = o.port || 2;
    if (!e && o.standard && o.standard[eigen] && o.standard[eigen].have && V.istDauer(eigen, i.aisle)) { k = eigen; e = { stufe: "da", have: true }; } // Salz, Pfeffer, Öl stehen im Grundvorrat, ohne eigenen Eintrag
    if (!e || V.stufe(e, k, jetzt) === "leer") return o.alle && i.optional && !(i.qty > 0) ? null : NUR_WENIG.test((i.raw || "") + " " + (i.note || "")) || V.istDauer(eigen, i.aisle) && !(o.alle && i.qty > 0 && K.zutatGramm(i, NW) >= 5) ? null : Object.assign(fehlt(i, eigen, faktor, NW, o), V.istDauer(eigen, i.aisle) ? { still: true } : {});
    var r = { name: V.anzeige(k, e.name || i.name), key: k, gang: e.gang || i.aisle || "" };
    if (V.istDauer(k, r.gang)) { if (r.gang === "Drogerie & Haushalt") return null; var d = dauerMenge(i, k, e, NW, port); r.dauer = true; r.g = d.g * (d.proPort ? 1 : faktor); r.etwa = true; return r; }
    var m = menge(i, k, e, NW); if (!m || m.g * faktor < 1) return null; r.g = m.g * faktor; if (m.etwa) r.etwa = true; return r;
  }
  function buchen(pantry, p, jetzt, erg) {
    var k = p.key, e = pantry[k], alt = e ? kopie(e) : null; if (!k || p.aus) return; var merken = function () { if (!(k in erg.vorher)) erg.vorher[k] = alt; var n = V.anzeige(k, (e || {}).name || p.name); if (erg.namen.indexOf(n) === -1) erg.namen.push(n); };
    if (p.dauer) {
      if (!e) e = pantry[k] = { have: true, stufe: "da", at: jetzt, name: p.name, gang: p.gang || "Gewürze, Öle & Saucen" }; var a = anteil(e), b = Math.max(0, a - p.g / dauerInhalt(e, k)); if (!(p.g > 0)) return;
      merken(); e.ant = Math.round(b * 10000) / 10000; e.stufe = b < 0.2 ? "wenig" : "da"; e.have = true; e.at = jetzt; erg.anteil[k] = (erg.anteil[k] || 0) + a - b; return; // geschätzt, deshalb nie von selbst „leer“
    }
    if (!e) return;
    if (e.g == null) { // steht nur als „da“ oder „wenig“ drin (alte Sicherung): eine übliche Packung annehmen
      var st = V.stufe(e, k, jetzt); if (st === "leer") return; e.pack = e.pack || V.packung(k, e.gang || p.gang); e.g = st === "wenig" ? e.pack * 0.25 : e.pack; delete e.stufe; e.stand = jetzt; e.kauf = e.kauf || e.at || jetzt;
    }
    var vor = V.rest(e, k, jetzt), r = V.kochen(pantry, [{ key: k, g: p.g, gang: e.gang || p.gang }], jetzt); if (!r.namen.length) { pantry[k] = alt; return; }
    merken(); erg.ab[k] = (erg.ab[k] || 0) + Math.max(0, Math.round(vor - pantry[k].g));
  }
  function planen(pantry, zutaten, faktor, NW, jetzt, o) { // auf einer Kopie, damit die zweite Zeile „Zwiebel“ den Rest der ersten sieht
    jetzt = jetzt || Date.now(); var p = kopie(pantry), l = [];
    zutaten.forEach(function (i, nr) {
      if (!zaehlt(i) && !(o && o.alle && i.optional && !i.teilrezept && !i.weg)) return;
      var x = einPosten(p, i, faktor, NW, jetzt, o); if (!x) return; if (i.optional) { x.aus = true; x.von = [nr]; l.push(x); return; } // „nach Belieben“: steht ohne Haken da, beide Seiten folgen dem Haken
      if (o && o.alle) x.von = [nr]; var da = x.key && l.filter(function (y) { return y.key === x.key && !y.aus; })[0];
      if (da) { da.g += x.g; if (x.von) da.von = da.von.concat(x.von); if (x.etwa) da.etwa = true; } else l.push(x); if (x.key) buchen(p, x, jetzt, { vorher: {}, namen: [], ab: {}, anteil: {} });
    });
    return l;
  }
  function abziehen(pantry, posten, jetzt) {
    jetzt = jetzt || Date.now(); var erg = { vorher: {}, namen: [], ab: {}, anteil: {}, posten: posten };
    posten.forEach(function (p) { buchen(pantry, p, jetzt, erg); });
    Object.keys(erg.ab).forEach(function (k) { pantry[k].koch = { t: jetzt, g: erg.ab[k] }; }); // für die Zeile im Vorrat
    return erg;
  }
  function kochen(pantry, zutaten, faktor, NW, jetzt, o) { return abziehen(pantry, planen(pantry, zutaten, faktor, NW, jetzt, o), jetzt); }

  var api = { finden: finden, menge: menge, kochen: kochen, planen: planen, abziehen: abziehen, einPosten: einPosten, dauerWert: dauerWert, dauerInhalt: dauerInhalt, anteil: anteil, form: form };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.KochabzugKern = api;
})(typeof window !== "undefined" ? window : globalThis);
