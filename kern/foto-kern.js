/** Rezept aus einem Foto: macht aus den Wörtern der Texterkennung (Tesseract-TSV mit Lage) Titel, Portionen, Zutaten und Schritte. Rechnet nur, liest keine Bilder. */
(function (wurzel) {
  "use strict";
  var EINHEIT = "kg|g|mg|l|ml|cl|dl|EL|TL|Msp\\.?|Prisen?|Bund|Dosen?|Gläser|Glas|Packungen|Packung|Päckchen|Pfund|Netze?|Flaschen?|Pck\\.?|Pkg\\.?|Zehen?|Scheiben?|Stück|Stk\\.?|Becher|Tassen?|Zweige?|Stangen?|Stängel|Blätter|Blatt|Handvoll|Spritzer|Würfel|Tropfen|Schuss|cm";
  var MENGE = new RegExp("^(ca\\.? ?|etwa |gut )?(\\d+([.,/]\\d+)?|[½¼¾⅓⅔⅛]|\\d+ ?[½¼¾⅓⅔⅛])( ?[-–] ?(\\d+([.,]\\d+)?|[½¼¾⅓⅔⅛]))? ?(" + EINHEIT + ")?(?=\\s|$)");
  var K_ZUT = /^(die |deine )?(zutaten|zutatenliste|einkaufsliste|du brauchst|das brauchst du|man nehme|ingredients)\b/i, K_ZUB = /^(die )?(zubereitung|anleitung(en)?|zubereiten|so geht|so wird|und so|arbeitsschritte|schritt für schritt|method|instructions|directions|preparation)\b(?!szeit)/i;
  var K_TIPP = /^(tipps?|hinweise?|notizen|notiz|notes?|anmerkungen?|variante|info|extra-?tipp|unser tipp)\b[:.!]?/i, PORT = /(\d{1,2})( ?[-–] ?\d{1,2})? ?(große |kleine )?(personen|person|pers\.?|portionen|portion|stücken?|stück|gläser|muffins|kekse|servings)/i, ZEIT = /(zeit|dauer)\b.*\d|\b\d+ ?(min(\.|uten?|s|\b)|std|h\b|stunden)/i;
  var PORTUM = /^(portionen|personen|servings?|serves|yields?|makes|port\.?)[ :]+(\d{1,2})( ?[-–] ?\d{1,2})?(?!\d|[.,]\d)/i;
  var mitte = function (l) { var s = l.slice().sort(function (a, b) { return a - b; }); return s.length ? s[s.length >> 1] : 0; };

  // Zutaten links, Zubereitung rechts: Der Erkenner liest solche Seiten manchmal quer über beide Spalten.
  // Haben mehrere Zeilen an derselben Stelle eine breite Lücke, ist dort die Spaltengrenze: erst links lesen, dann rechts.
  function spalten(l) {
    var h = mitte([].concat.apply([], l.map(function (z) { return z.w.map(function (a) { return a.h; }); }))) || 1, luecken = [], ende = function (a) { return a.x + a.w; };
    l.forEach(function (z) { z.w.sort(function (a, b) { return a.x - b.x; }); z.y = mitte(z.w.map(function (a) { return a.y; })); for (var i = 1; i < z.w.length; i++) { var von = ende(z.w[i - 1]), bis = z.w[i].x; if (bis - von > h * 1.1) luecken.push({ z: z, von: von, bis: bis }); } });
    var beste = null; luecken.forEach(function (g) { var x = g.bis - h * 0.3, da = luecken.filter(function (q) { return q.von < x && q.bis > x; }); if (!beste || da.length > beste.da.length) beste = { x: x, da: da }; });
    if (!beste || beste.da.length < 2) return l;
    // die rechte Spalte beginnt überall an derselben Kante, sonst ist es nur eine Tabelle mit Mengen
    var kante = mitte(beste.da.map(function (q) { return q.bis; })), wort = function (w) { return w.filter(function (a) { return /[A-Za-zÄÖÜäöüß]{3}/.test(a.t); }).length; };
    var da = beste.da.filter(function (q) { return Math.abs(q.bis - kante) < h * 1.6; }), rechts = da.reduce(function (s, q) { return s + wort(q.z.w.filter(function (a) { return a.x >= q.bis; })); }, 0), links = da.reduce(function (s, q) { return s + wort(q.z.w.filter(function (a) { return a.x < q.bis; })); }, 0);
    var mengeRechts = da.filter(function (q) { return MENGE.test(menge(q.z.w.filter(function (a) { return a.x >= q.bis; }).map(function (a) { return a.t; }).join(" ")).t); }).length >= 2 && da.filter(function (q) { return MENGE.test(menge(q.z.w.filter(function (a) { return a.x < q.bis; }).map(function (a) { return a.t; }).join(" ")).t); }).length >= 2; // Zutaten in zwei Spalten
    if (da.length < 2 || rechts < da.length * 1.5 && !mengeRechts || links < da.length * 0.7) return l;
    var x = kante - h * 0.4, oben = Math.min.apply(null, da.map(function (q) { return q.z.y; })), vor = [], L = [], R = [], nach = [], quer = false;
    l.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (z) {
      var a = z.w.filter(function (w) { return w.x + w.w / 2 < x; }), b = z.w.filter(function (w) { return w.x + w.w / 2 >= x; }), geteilt = da.some(function (q) { return q.z === z; });
      if (z.y < oben - h * 0.5) { vor.push(z); return; }
      if (!geteilt && a.length && b.length && b[0].x - ende(a[a.length - 1]) < h * 0.9) quer = true;
      if (quer) { nach.push(z); return; }
      if (a.length) L.push({ b: z.b + "l", y: z.y, w: a }); if (b.length) R.push({ b: z.b + "r", y: z.y, w: b });
    });
    var reihe = function (t) { return t.sort(function (a, b) { return Math.abs(a.y - b.y) > h * 0.5 ? a.y - b.y : a.w[0].x - b.w[0].x; }); };
    return l.filter(function (z) { return vor.indexOf(z) !== -1; }).concat(reihe(L), reihe(R), l.filter(function (z) { return nach.indexOf(z) !== -1; }));
  }
  // TSV → Zeilen in Lesereihenfolge. Quer fotografierte Seiten liest Tesseract richtig, nur Breite und Höhe sind dann vertauscht
  function zeilen(tsv) {
    var w = String(tsv || "").split("\n").map(function (z) { return z.split("\t"); }).filter(function (f) { return f.length > 11 && f[0] === "5" && f[11].trim(); }).map(function (f) { return { b: +f[2], z: f[2] + "." + f[3] + "." + f[4], x: +f[6], y: +f[7], w: +f[8], h: +f[9], c: +f[10], t: f[11].trim(), art: f[12] || "" }; });
    var lang = w.filter(function (a) { return a.t.length >= 5 && a.c > 60; }), quer = lang.length > 5 && lang.filter(function (a) { return a.h > a.w * 1.3; }).length > lang.length / 2;
    if (quer) { var n = lang.length >> 1, vorn = mitte(lang.slice(0, n).map(function (a) { return a.x; })), hinten = mitte(lang.slice(n).map(function (a) { return a.x; })); w = w.map(function (a) { return vorn >= hinten ? Object.assign({}, a, { x: a.y, y: 1e4 - a.x - a.w, w: a.h, h: a.w }) : Object.assign({}, a, { x: 1e4 - a.y - a.h, y: a.x, w: a.h, h: a.w }); }); }
    var m = {}, l = []; w.forEach(function (a) { if (!m[a.z]) { m[a.z] = { b: a.b, art: a.art, w: [] }; l.push(m[a.z]); } m[a.z].w.push(a); });
    return spalten(l).map(function (z) {
      var ganz = menge(z.w.map(function (a) { return a.t; }).join(" ")).t, istZutat = MENGE.test(ganz) && /[A-Za-zÄÖÜäöüß]{4}/.test(ganz); // eine Zutat nie still verlieren, auch wenn der Erkenner unsicher ist
      var g = istZutat ? z.w : z.w.filter(function (a) { return a.c >= 30 || /^[\d½¼¾%\/.,-]+$/.test(a.t); }); if (!g.length) return null;
      return { b: z.b, art: z.art || "", zutat: istZutat, t: g.map(function (a) { return a.t; }).join(" ").replace(/\s+/g, " ").trim(), x: Math.min.apply(null, g.map(function (a) { return a.x; })), r: Math.max.apply(null, g.map(function (a) { return a.x + a.w; })), y: mitte(g.map(function (a) { return a.y; })), h: mitte(g.filter(function (a) { return a.t.length > 1; }).map(function (a) { return a.h; })) || g[0].h, c: g.reduce(function (s, a) { return s + a.c * a.t.length; }, 0) / g.reduce(function (s, a) { return s + a.t.length; }, 0) };
    }).filter(function (z) { return z && /[A-Za-zÄÖÜäöüß0-9]/.test(z.t) && (z.c >= 45 || z.c >= 8 && z.zutat); });
  }
  // Typische Lesefehler in Mengen. unsicher = geraten, die App bittet dann ums Nachsehen
  function menge(t) {
    var u = false, s = t.replace(/^[•·*°»>\-–—]+ */, "").replace(/^[I|l!](?= ?(EL|TL|kg|g|ml|l|Bund|Prise|Dose|Pck|Päckchen|Zwiebel|Ei|Zehe|Scheibe)\b)/, "1").replace(/(\d|[½¼¾]) ?(E[LlI1]|T[LlI1])(?=[\s.]|$)/g, function (x, a, b) { return a + " " + b.charAt(0) + "L"; });
    // „1/4 | Rotwein“, „3/41 Brühe“: Der Strich ist ein l. „7508 Zwiebeln“, „250 8 Ricotta“: Die 8 ist ein g
    s = s.replace(/^((?:\d+ )?[1-7]\/[2348]|\d{1,2}) ?[|\]!I] ?(?=[A-ZÄÖÜ])/, function (x, a) { u = true; return a + " l "; }).replace(/^((?:\d+ )?[1-7]\/[2348]) ?1 ?(?=[A-ZÄÖÜ])/, function (x, a) { u = true; return a + " l "; })
      .replace(/^(\d{1,3}[05]) ?8 ?(?=[A-ZÄÖÜ][a-zäöü]{2})/, function (x, a) { if (+a < 50) return x; u = true; return a + " g "; });
    s = s.replace(/^(\d{2,4}) ?[9q] ?(?=[A-Za-zÄÖÜäöü]{3})/, function (x, a) { u = true; return a + " g "; }).replace(/\((.*\d) 9\)/, "($1 g)").replace(/^(\d{1,4}) ?m[iI1](?= )/, "$1 ml");
    s = s.replace(/^(\d+(?:[.,]\d+)?) ?(kg|g|ml)(?=[A-ZÄÖÜ][a-zäöüß])/, "$1 $2 ").replace(/^(\d{2,}) ?(g|ml)(?!roß|rün|elb|anz|estr|ehäu|rob|latt|etro|ekoch|emah|eschä|esalz|eräuch|ehack|erieb)(?=[a-zäöüß]{3,})/, "$1 $2 "); // „50 ggehackte“, „250 grote“, „80 gZucker“
    s = s.replace(/^(\d)1? ?[%'’]\/? ?(?=(EL|TL|l|kg|Bund|Tasse|Dose|[A-ZÄÖÜ]))/, function (x, a) { u = true; return a + "½ "; }).replace(/^[%'’] ?\/? ?(?=(EL|TL|l|kg|Bund|Tasse|Dose|[A-ZÄÖÜ]))/, function () { u = true; return "½ "; }).replace(/^(Y|V|Ys|Ya|Va)[.,:;]? (?=[A-ZÄÖÜ])/, function () { u = true; return "½ "; });
    s = s.replace(/^(1\/[248])1 (?=[A-ZÄÖÜ])/, function (x, a) { u = true; return a + " l "; }).replace(/^(\d)1 (?=(\w+e )?(Milch|Wasser|[\wäöüß]*[Bb]rühe|Sahne|Buttermilch|[\wäöüß]*[Ss]aft|Wein|Weißwein|Rotwein|[\wäöüß]*[Ff]ond)(\s|$))/, function (x, a) { u = true; return a + " l "; });
    s = s.replace(/^(\d+)(?=[A-ZÄÖÜa-zäöü][a-zäöüß]{1,})(?!g\b)/, "$1 ").replace(/^(\d+(?:[.,]\d+)?|[½¼¾]) ?(EL|TL)(?=\S)/, "$1 $2 ").replace(/^(\d+) ?([½¼¾⅓⅔⅛])/, "$1$2").replace(/\s+([,.;:)])/g, "$1").replace(/\s+/g, " ").trim();
    return { t: s, unsicher: u || verdacht(s) };
  }
  // Mengen, die so kaum im Buch stehen: „12 TL Salz“ (gedruckt ½), „%4 TL“, „00 g“, „3/41“. Nicht raten, sondern ums Nachsehen bitten (30.12.2026)
  function verdacht(t) {
    var m; if (/^[|\]!%&/\\]|^\D{0,3}%|^(?:Y|V|Ys|Ya|Va)\d?[ %|]|^\d+(?:[.,/]\d+)? ?[|\]!%]|^0\d|^(?:EL|TL|kg|ml|Bund|Dose) [A-ZÄÖÜ]/.test(t)) return true;
    if ((m = /^\d*\s*\d+\/(\d+)/.exec(t)) && ["2", "3", "4", "5", "6", "8", "10"].indexOf(m[1]) < 0) return true;
    if ((m = /^(\d+) ?(EL|TL|l|kg|Bund|Dosen?|Tassen?)\b/.exec(t)) && (/^(?:12|14|18|34|44|112|114|212|214)$/.test(m[1]) || +m[1] > 24)) return true;
    return /^(?:112|114|212|14|34) (?!g\b|ml\b)[A-ZÄÖÜ]/.test(t) || /^12 (?=\S*(?:knolle|kopf|bund|würfel|zitrone|gurke|sellerie))/i.test(t);
  }
  function putzen(t) { return t.replace(/^[•·*°»>\-–—]+ */, "").replace(/^(\d+(?:[.,]\d+)?) ?(kg|g|ml|EL|TL)(?=[\s.]|$)/, "$1 $2").replace(/^(\d+) ?([½¼¾⅓⅔⅛])/, "$1$2").replace(/\s+([,.;:)])/g, "$1").replace(/\s+/g, " ").trim(); }
  var hatMenge = function (t) { return MENGE.test(t) && !/^\d{1,2}[.)] /.test(t); };
  function nurMenge(t) { t = t.replace(/^\d+ (?=\d\/\d)/, ""); var m = MENGE.exec(t); return !!m && /\d|[½¼¾⅓⅔⅛]/.test(t) && m[0].length === t.length; }
  function satz(t) { return !hatMenge(t) && t.length > 34 && (/[a-zäöüß]{3,}(en|ern|eln)\b/.test(t.replace(/^\S+ /, "")) || /[a-zäöüß]{3}\. [A-ZÄÖÜ]/.test(t)) || /^\d{1,2}[.)] ?[A-ZÄÖÜ][a-zäöüß]+/.test(t); }
  function verbinden(a, b) { return /[a-zäöüß]-$/.test(a) && /^[a-zäöüß]/.test(b) && !/^(und|oder|bis)\b/.test(b) ? a.slice(0, -1) + b : a + " " + b; }

  function lesen(seiten, genau) { // genau: Lage und Text stammen aus der Datei selbst (PDF), nicht aus der Texterkennung. Gern mit { breit(zeile), weg }: Spaltenkante und Zeilenabstand der ganzen Datei
    var zutKopf = function (t) { return K_ZUT.test(t) && !(genau && (/[.,;]$/.test(t) || /^zutaten (?!für|pro|je|zum?|und|ca)[a-zäöüß]/.test(t.replace(/^Z/, "z")))); }, zubKopf = function (t) { return K_ZUB.test(t) && !(genau && /[.,;]$/.test(t)); };
    var alle = [], out = { titel: "", portionen: "", zeit: "", zutaten: [], schritte: [], tipp: "" };
    (Array.isArray(seiten) ? seiten : [seiten]).forEach(function (tsv, n) {
      var l = zeilen(tsv), koerper = mitte(l.filter(function (z) { return z.t.length > 12; }).map(function (z) { return z.h; })) || 1;
      // Kopf- und Fußzeilen mit Seitenzahl
      var unten = Math.max.apply(null, l.map(function (z) { return z.y; }).concat(0)), oben = Math.min.apply(null, l.map(function (z) { return z.y; }).concat(1e9));
      var inListe = function (z) { return hatMenge(z.t) && l.some(function (q) { return q !== z && Math.abs(q.x - z.x) < koerper && Math.abs(q.y - z.y) < koerper * 3.5 && hatMenge(q.t); }); }; // „2 Eier“ als letzte Zutat unten auf der Seite ist keine Seitenzahl
      l = l.filter(function (z) { return z.art || inListe(z) || !((z.y > unten - koerper * 2 || z.y < oben + koerper * 2) && z.t.length < 45 && (/^\d{1,3}$/.test(z.t) || z.h < koerper * 0.95 && (/^\d{1,3} \D+$|^\D+ \d{1,3}$/.test(z.t)))); });
      l.forEach(function (z) { z.s = n; z.rel = z.h / koerper; }); alle = alle.concat(l);
    });
    if (!alle.length) return out;
    // Titel: die größte Schrift, auch über zwei Zeilen
    var kand = alle.filter(function (z) { return z.s === alle[0].s && z.rel >= 1.35 && !z.art && z.t.replace(/[^A-Za-zÄÖÜäöüß]/g, "").length >= 4 && !zutKopf(z.t) && !zubKopf(z.t) && !K_TIPP.test(z.t) && !hatMenge(z.t); }), T = kand.slice().sort(function (a, b) { return b.rel - a.rel; })[0], ab = 0;
    if (T) { var i = alle.indexOf(T), teile = [T.t]; while (alle[i + 1] && kand.indexOf(alle[i + 1]) !== -1 && alle[i + 1].rel > T.rel * 0.72) teile.push(alle[++i].t); var j = alle.indexOf(T); while (j > 0 && kand.indexOf(alle[j - 1]) !== -1 && alle[j - 1].rel > T.rel * 0.72) teile.unshift(alle[--j].t); out.titel = teile.reduce(verbinden); ab = i + 1; }
    else { var e = alle.findIndex(function (z) { return !z.art && !zutKopf(z.t) && !hatMenge(z.t) && !PORT.test(z.t) && /[A-Za-zÄÖÜäöü]{4}/.test(z.t); }); if (e >= 0 && e < 4 && !satz(alle[e].t)) { out.titel = alle[e].t; ab = e + 1; } }
    out.titel = out.titel.replace(/[|_~]+/g, "").replace(/\s+/g, " ").trim(); if (/^[^a-zäöüß]+$/.test(out.titel)) out.titel = out.titel.toLowerCase().replace(/(^|[\s-])([a-zäöü])/g, function (x) { return x.toUpperCase(); }).replace(/ (Und|Mit|In|Von|Auf|Aus|Für|An|Oder|Im|Vom|Zum|Zur|Der|Die|Das) /g, function (x) { return x.toLowerCase(); });
    // Kopfangaben dürfen auch über dem Titel stehen
    alle.slice(0, ab).forEach(kopf); function kopf(z) { var p = z.t.match(PORT), um = !p && z.t.length < 40 && z.t.match(PORTUM); if (um && !out.portionen) out.portionen = um[2] + (um[3] || "").replace(/ /g, "") + " " + (/^(serves|servings|yield|makes)/i.test(um[1]) ? "servings" : "Portionen"); if (p && !out.portionen) out.portionen = p[1] + (p[2] || "").replace(/ /g, "") + " " + (/^pers/i.test(p[4]) ? "Personen" : p[4]); if (ZEIT.test(z.t) && (!out.zeit || /gesamt|total/i.test(z.t) && !/gesamt|total/i.test(out.zeit)) && z.t.length < 90 && !satz(z.t)) out.zeit = z.t; return !!p || !!um || ZEIT.test(z.t); }
    var teil = "", rest = alle.slice(ab), vor = null, zut = [], sch = [], wege = rest.map(function (z, q) { var v = rest[q - 1]; return v && v.s === z.s && Math.abs(v.x - z.x) < 2 * z.h && z.y > v.y && z.y - v.y < 4 * z.h ? z.y - v.y : 0; }).filter(Boolean).sort(function (a, b) { return a - b; }), mitUeberschrift = rest.some(function (z) { return zubKopf(z.t) && z.t.length < 40; });
    // genau: Abstand sicher umbrochener Zeilen in der Zubereitung (Vorzeile ohne Satzende), und ob überhaupt umbrochen wird
    var ausgelassen = 0, letzteZut = -1, zubAb = rest.findIndex(function (z) { return zubKopf(z.t) && z.t.length < 40; }), um = 0, einzeilig = false; if (genau) {
      if (genau !== "frei") rest.forEach(function (z, q) { if (zutKopf(z.t) && z.t.length < 60 && letzteZut < 0) letzteZut = q; });
      var sz = rest.slice(zubAb < 0 ? 0 : zubAb + 1).filter(function (z) { return zubAb >= 0 || !hatMenge(z.t); }), eng = sz.map(function (z, q) { var v = sz[q - 1]; return v && v.s === z.s && Math.abs(v.x - z.x) < 2 * z.h && z.y > v.y && z.y - v.y < 3 * z.h && !/[.!?:)]$/.test(v.t) ? z.y - v.y : 0; }).filter(Boolean);
      um = eng.length ? Math.min.apply(null, eng) : 0; sz = sz.filter(function (z) { return satz(z.t) || /[.!?]$/.test(z.t); }); einzeilig = sz.length > 1 && sz.every(function (z) { return /^[A-ZÄÖÜ].*[.!?]$/.test(z.t); }) && !eng.length;
    }
    rest.forEach(function (z, nz) {
      // Rolle steht schon fest (kern/rezept-pdf-kern.js): nur Kopf, Zutat, Fortsetzung, Gruppe, Schritt
      if (z.art === "K") return;
      if (z.art === "Z" || z.art === "G" || z.art === "F" && zut.length) { teil = "z"; if (z.art === "F") zut[zut.length - 1].t = verbinden(zut[zut.length - 1].t, z.t); else zut.push(z.art === "G" ? { t: z.t, gruppe: true } : { t: putzen(z.t), genau: true }); vor = z; return; }
      if (z.art === "S" || z.art === "s" && sch.length) { teil = "s"; sch.nr = true; if (z.art === "S") sch.push({ t: z.t }); else sch[sch.length - 1].t = verbinden(sch[sch.length - 1].t, z.t); vor = z; return; }
      if (genau && !teil && nz < letzteZut && !(zubKopf(z.t) && z.t.length < 40)) { ausgelassen++; if (z.t.length < 60 && !satz(z.t)) kopf(z); return; } // Geschichte vor dem Rezept: Zahlen darin sind keine Zutaten
      if (zutKopf(z.t) && z.t.length < 60) { teil = "z"; kopf(z); vor = null; return; }
      if (zubKopf(z.t) && z.t.length < 40) { teil = "s"; vor = null; if (genau) kopf(z); return; }
      if (K_TIPP.test(z.t) && (teil === "s" || z.b !== (vor || {}).b)) { teil = "t"; out.tipp = z.t.replace(K_TIPP, "").trim(); vor = z; return; }
      if (teil === "t") { if (vor && (z.b === vor.b || genau)) { out.tipp = out.tipp ? verbinden(out.tipp, z.t) : z.t; vor = z; return; } teil = "s"; vor = null; }
      if (teil !== "s" && z.t.length < 90 && (PORTUM.test(z.t) || /^\D{0,14}\d{1,2}([-–]\d+)? ?(große |kleine )?(personen|portion|stücke?\b[^a-z]*$|servings)/i.test(z.t) || /(zeit|dauer)\b.*\d|\d ?(min(\.|uten?|s|\b)|std)/i.test(z.t) && !/^\d{1,2}[.)] /.test(z.t) && !(teil === "z" && z.t.length > 60)) && kopf(z)) return;
      if (teil !== "s" && satz(z.t) && (!mitUeberschrift || /^\d{1,2}[.)] /.test(z.t))) { teil = "s"; vor = null; }
      if (!teil) { if (hatMenge(menge(z.t).t)) teil = "z"; else return; }
      if (teil === "z") {
        var m = menge(z.t), alt = zut[zut.length - 1], offen = alt && ((alt.t.match(/\(/g) || []).length > (alt.t.match(/\)/g) || []).length || /(\s|^)(und|oder|in|zum|zur|mit|aus|von|für)$/.test(alt.t) || /\s[a-zäöüß]{4,}(e|er|es|en|em)$/.test(alt.t) && !hatMenge(m.t) || /-$/.test(alt.t) || genau && nurMenge(alt.t) && !(zut[zut.length - 2] && nurMenge(zut[zut.length - 2].t)) && vor && Math.abs(z.x - vor.x) < z.h && z.y - vor.y < 2 * z.h); // „500 g“ allein in der Zeile, die Zutat steht darunter
        if (alt && !alt.gruppe && vor && z.s === vor.s && !hatMenge(m.t) && Math.abs(z.x - vor.x) < 14 * z.h && (offen && (!genau || !/:$/.test(m.t)) || /^\(/.test(m.t) || /^[a-zäöüß]/.test(m.t) && !/^(etwas|ein|eine|einige|evtl|nach|frische?[rs]?|gemahlene?[rs]?|grobe?[rs]?|optional|wenig)\b/.test(m.t))) { alt.t = verbinden(alt.t, m.t).replace(/ 9\)/, " g)"); }
        else if (/^(für|zum|zur) (den|die|das|dem|bestreuen|garnieren|servieren)\b/i.test(m.t) && !/^\S+ \S+ \S+ \S+ \S+/.test(m.t) || /:$/.test(m.t) && m.t.length < 40) zut.push({ t: m.t.replace(/:$/, "") + ":", gruppe: true });
        else zut.push({ t: m.t, pruefen: m.unsicher || z.c < 55 });
        vor = z; return;
      }
      // Schritte: neue Nummer, größerer Abstand oder eine kurze letzte Zeile mit Punkt beginnt einen neuen Schritt
      var nr = z.t.match(/^(\d{1,2}) ?[.)] ?(?=[A-ZÄÖÜ])/), t = nr ? z.t.slice(nr[0].length) : z.t, letzt = sch[sch.length - 1], fertig = letzt && /[.!?:)]$/.test(letzt.t);
      var breit = Math.max.apply(null, rest.filter(function (q) { return q.s === z.s && Math.abs(q.x - z.x) < 4 * z.h; }).map(function (q) { return q.r; }).concat(genau && genau.breit ? genau.breit(z) : 0)), kurz = vor && (vor.r < z.x + (breit - z.x) * 0.72 || genau && vor.s === z.s && vor.r + (z.t.split(" ")[0].length + 2) * (z.r - z.x) / Math.max(1, z.t.length) < breit), // genau: das nächste Wort hätte noch gepasst, also ein neuer Absatz
       luft = vor && vor.s === z.s && z.y - vor.y > Math.min(wege[Math.floor(wege.length / 4)] || 1e9, genau && genau.weg ? genau.weg * z.h : 1e9) * 1.17;
      if (nr) sch.nr = true;
      if (genau && vor) { if (um) luft = vor.s === z.s && z.y - vor.y > um * 1.08; if (vor.s !== z.s && Math.abs(vor.x - z.x) < z.h) kurz = vor.r + (z.t.split(" ")[0].length + 2) * (z.r - z.x) / Math.max(1, z.t.length) < breit; if (einzeilig) kurz = true; }
      if (!letzt || nr || !sch.nr && fertig && (kurz || luft)) sch.push({ t: t }); else letzt.t = verbinden(letzt.t, t);
      vor = z;
    });
    // „Milch, 1 EL Butter, Salz, Muskat,“ und „Salz, Pfeffer“ sind mehrere Zutaten
    zut.forEach(function (x) {
      if (x.gruppe) { out.zutaten.push(x); return; } var ohneKlammer = !/[()]/.test(x.t), t = x.t.split(/, (?=\S)/).map(function (y) { return y.replace(/[,;]$/, "").trim(); }).filter(Boolean);
      if (x.genau) { if (!(t.length > 1 && ohneKlammer && t.every(function (y) { return !hatMenge(y) && /^\p{Lu}[\p{Ll}]+( \p{L}\S+)?$/u.test(y); }))) t = [x.t.replace(/[,;]$/, "")]; t.forEach(function (y) { if (/\p{L}{2}/u.test(y)) out.zutaten.push({ t: y, pruefen: false }); }); return; } // Text aus der Datei: nichts raten
      var liste = ohneKlammer && t.length > 1 && (/,$/.test(x.t) || t.slice(1).some(hatMenge) || t.every(function (y) { return !hatMenge(y) && /^[A-ZÄÖÜ][a-zäöüß]+( [A-ZÄÖÜa-z]\S+)?$/.test(y); }));
      (liste ? t : [x.t.replace(/[,;]$/, "")]).forEach(function (y) { var m = menge(y); if (/[A-Za-zÄÖÜäöü]{2}/.test(m.t) || genau && /\d|[½¼¾⅓⅔⅛]/.test(m.t)) out.zutaten.push({ t: m.t, pruefen: x.pruefen && y === t[0] || m.unsicher || !!genau && nurMenge(m.t) }); });
    });
    out.schritte = sch.map(function (x) { return x.t.replace(/\s+([,.;:!?])/g, "$1").trim(); }).filter(function (x) { return x.replace(/[^A-Za-zÄÖÜäöüß]/g, "").length > 7; });
    if (ausgelassen && (!out.schritte.length || !out.zutaten.length)) { var frei = lesen(seiten, "frei"); if (!out.zutaten.length) return frei; out.schritte = frei.schritte; } // stand doch vor der Überschrift
    return out;
  }
  // Jeder Satz des Tipps bekommt seine Zeile, sonst hält der Rezept-Kern den zweiten Satz für einen Schritt
  function tippSaetze(t) { return t.split(/(?<=[\p{L})]{2}[.!?]) (?=\p{Lu})/u).map(function (x) { return "Tipp: " + x; }); }
  // Einheitlicher Text für den Rezept-Kern: genau so, wie der Nutzer ihn auf dem Prüfbild bestätigt hat
  function text(o) {
    var z = (o.zutaten || []).map(function (x) { return typeof x === "string" ? x : x.t; }).filter(Boolean), s = (o.schritte || []).filter(Boolean);
    return [(o.titel || "Rezept vom Foto"), "", o.zeit || "", "Zutaten" + (o.portionen ? " für " + o.portionen : "") + ":"].concat(z, ["", "Zubereitung:"], s.map(function (x, i) { return (i + 1) + ". " + x; }), o.tipp ? [""].concat(tippSaetze(o.tipp)) : []).join("\n").replace(/\n{3,}/g, "\n\n");
  }
  /** Bestätigte Zeilen zum Text legen; der Rezept-Kern übernimmt sie eins zu eins */
  function geprueft(ein, titel, zutaten, schritte) { ein.geprueft = { text: ein.caption, titel: titel || "", zutaten: zutaten.slice(), schritte: schritte.slice() }; return ein; }
  var FotoKern = { zeilen: zeilen, menge: menge, hatMenge: hatMenge, lesen: lesen, text: text, geprueft: geprueft };
  if (typeof module !== "undefined" && module.exports) module.exports = FotoKern; else wurzel.FotoKern = FotoKern;
})(typeof self !== "undefined" ? self : this);
