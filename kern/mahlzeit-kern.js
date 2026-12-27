/**
 * Mahlzeit-Kern (27.12.2026) – aus einem gesprochenen oder getippten Satz werden Lebensmittel. Nur Rechnen: kein Mikrofon, kein Netz.
 * verstehen(satz, woerter) → { m, liste: [{ n, gehoert, sicher, g }] }   woerter = weitere Namen, z. B. die Zutaten der App
 * Die Erkennung auf dem Gerät verhört sich („Prokoli“). Darum Vergleich nach Klang (Kölner Phonetik) und Buchstaben.
 * sicher = false heißt: nur vermutet, die App fragt nach. Es wird nie etwas still ergänzt.
 */
(function (root) {
  "use strict";
  var KP = typeof module !== "undefined" && module.exports ? require("./ausgewogen-kern.js") : root.AusgewogenKern;
  // Gerichte, deren Name die Gruppen nicht verrät. Nur was üblicherweise drin ist
  var GERICHTE = { "Fleisch": "fleisch", "Obst": "obst", "Gemüse": "gemuese", "Käsebrot": "getreide milch", "Wurstbrot": "getreide wurst", "Schinkenbrot": "getreide wurst", "Butterbrot": "getreide", "Nüsse": "nuss", "Döner": "fleisch gemuese getreide", "Dürüm": "fleisch gemuese getreide", "Pizza": "getreide milch gemuese", "Burger": "fleisch getreide", "Hamburger": "fleisch getreide", "Falafel": "huelse", "Hummus": "huelse", "Lasagne": "getreide milch fleisch", "Spätzle": "getreide", "Käsespätzle": "getreide milch", "Spiegelei": "ei", "Spiegeleier": "ei", "Rührei": "ei", "Omelett": "ei", "Gulasch": "fleisch", "Frikadelle": "fleisch", "Schnitzel": "fleisch", "Bolognese": "fleisch gemuese", "Risotto": "getreide", "Pfannkuchen": "getreide ei milch", "Porridge": "getreide vollkorn", "Sushi": "fisch getreide", "Pommes": "kartoffel", "Kartoffelpüree": "kartoffel", "Fischstäbchen": "fisch", "Gnocchi": "kartoffel", "Shakshuka": "ei gemuese", "Ratatouille": "gemuese", "Gemüsepfanne": "gemuese", "Wrap": "getreide", "Toast": "getreide", "Brötchen": "getreide", "Sandwich": "getreide", "Smoothie": "obst", "Kuchen": "getreide", "Currywurst": "wurst", "Bratwurst": "wurst", "Tortellini": "getreide", "Ravioli": "getreide", "Maultaschen": "getreide fleisch" };
  var ALLTAG = "Haferflocken Müsli Granola Joghurt Skyr Quark Hüttenkäse Käse Feta Mozzarella Parmesan Frischkäse Milch Hafermilch Ei Eier Brot Vollkornbrot Knäckebrot Nudeln Vollkornnudeln Spaghetti Reis Vollkornreis Couscous Bulgur Quinoa Hirse Kartoffeln Süßkartoffeln Linsen Linsensuppe Linsencurry Kichererbsen Kichererbsencurry Bohnen Kidneybohnen Erbsen Erbsensuppe Edamame Tofu Tempeh Brokkoli Blumenkohl Spinat Karotten Möhren Paprika Zucchini Aubergine Gurke Tomaten Tomatensoße Tomatensuppe Kürbis Kürbissuppe Gemüsesuppe Kartoffelsuppe Hühnersuppe Pilze Champignons Zwiebeln Lauch Kohlrabi Rosenkohl Grünkohl Rotkohl Sauerkraut Spargel Fenchel Mais Salat Rucola Feldsalat Kopfsalat Nudelsalat Kartoffelsalat Avocado Apfel Äpfel Birne Banane Orange Mandarine Kiwi Mango Ananas Trauben Erdbeeren Himbeeren Heidelbeeren Blaubeeren Brombeeren Kirschen Pflaumen Beeren Walnüsse Mandeln Haselnüsse Cashewkerne Erdnüsse Erdnussbutter Nüsse Leinsamen Chiasamen Sonnenblumenkerne Kürbiskerne Sesam Lachs Räucherlachs Thunfisch Forelle Hering Makrele Kabeljau Seelachs Garnelen Fisch Hähnchen Hähnchenbrust Pute Putenbrust Rindfleisch Hackfleisch Schweinefleisch Steak Schinken Salami Wurst Speck Chili Curry Kokosmilch Leinöl Rapsöl Olivenöl Butter Honig Marmelade Schokolade".split(" ");
  var LEER = {}; "erste erster ersten erstes zweite zweiter letzte letzter ende diese dieser dieses ich du er wir ihr es hab habe hatte hatten haben hat hast gab gibt war waren wurde gegessen gekocht gemacht gehabt genommen getrunken verbraucht aufgebraucht heute gestern morgen morgens früh frühstück mittag mittags mittagessen abend abends abendessen abendbrot snack zwischendurch nachmittag nachmittags zum zur im am in als an auf und oder mit ohne dazu dafür davon danach dann noch auch so der die das den dem des ein eine einen einem einer eines etwas bisschen wenig viel paar zwei drei vier fünf sechs ganze ganzen ganzes halbe halben scheibe scheiben stück portion teller schüssel handvoll hand voll dose packung glas tasse löffel gramm kleine kleiner kleines kleinen große großer großes großen grüner grünes grünen von vom für bei aus uns mir mich sich nur schon ja nein also äh ähm hmm mal wieder lecker frisch frische frischer frisches gekochte gekochtes gebratene gebratener beim restaurant kantine zuhause insgesamt circa ungefähr dies dieses diese wie was zu nach über um ab hier da ist sind bin".split(" ").forEach(function (w) { LEER[w] = 1; });
  function klein(t) { return String(t || "").toLowerCase().replace(/[^a-zäöüßéèà]/g, ""); }
  /** Kölner Phonetik: gleich klingende Wörter bekommen dieselben Ziffern */
  function klang(wort) {
    var w = klein(wort).replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "s").replace(/[éè]/g, "e").replace(/à/g, "a").replace(/ph/g, "f"), o = "", vor = "";
    for (var i = 0; i < w.length; i++) {
      var c = w[i], a = w[i - 1] || "", n = w[i + 1] || "", z = "";
      if (/[aeiouyj]/.test(c)) z = "0"; else if (c === "h") continue; else if (/[bp]/.test(c)) z = "1"; else if (/[dt]/.test(c)) z = /[csz]/.test(n) ? "8" : "2"; else if (/[fvw]/.test(c)) z = "3"; else if (/[gkq]/.test(c)) z = "4";
      else if (c === "c") z = (i === 0 ? /[ahkloqrux]/.test(n) : /[ahkoqux]/.test(n) && !/[sz]/.test(a)) ? "4" : "8"; else if (c === "x") z = /[ckq]/.test(a) ? "8" : "48"; else if (c === "l") z = "5"; else if (/[mn]/.test(c)) z = "6"; else if (c === "r") z = "7"; else if (/[sz]/.test(c)) z = "8";
      for (var k = 0; k < z.length; k++) { if (z[k] !== vor) { if (z[k] !== "0" || !o) o += z[k]; } vor = z[k]; }
    }
    return o;
  }
  function weite(a, b) { var v = [], i, j, d, t; for (j = 0; j <= b.length; j++) v[j] = j; for (i = 1; i <= a.length; i++) { d = v[0]; v[0] = i; for (j = 1; j <= b.length; j++) { t = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } } return v[b.length]; }
  function nah(a, b) { var l = Math.max(a.length, b.length); return l ? 1 - weite(a, b) / l : 0; }
  var GEMERKT = null, GEMERKT_VON = null;
  function wortschatz(mehr) { // [{ n, k: klein, p: Klang }]
    if (GEMERKT && GEMERKT_VON === mehr) return GEMERKT; var da = {}, l = []; Object.keys(GERICHTE).concat(ALLTAG, mehr || []).forEach(function (n) { n = String(n); if (/[\s,(\/-]/.test(n.trim()) || n.length > 24) return; var k = klein(n); if (k.length < 2 || da[k] || LEER[k]) return; da[k] = 1; l.push({ n: n.charAt(0).toUpperCase() + n.slice(1), k: k, p: klang(k), extra: l.length >= Object.keys(GERICHTE).length + ALLTAG.length }); });
    GEMERKT_VON = mehr; return GEMERKT = l;
  }
  function gruppen(n) { return GERICHTE[n] ? GERICHTE[n].split(" ") : KP.gruppeVon(n); }
  function treffer(k, schatz) {
    var p = klang(k), best = null; for (var i = 0; i < schatz.length; i++) { var s = schatz[i]; if (s.k === k) return { s: s, w: 1 }; if (k.length < 4 || Math.abs(s.k.length - k.length) > 4 || s.k.length < 4) continue; var w = nah(k, s.k) * 0.55 + nah(p, s.p) * 0.45 - (s.extra ? 0.04 : 0) - (k[0] === s.k[0] || p[0] === s.p[0] ? 0 : 0.08); if (!best || w > best.w) best = { s: s, w: w }; } return best;
  }
  function mahl(t) { return /frühstück|morgens|heute morgen/i.test(t) ? "frueh" : /\bmittag/i.test(t) ? "mittag" : /abend/i.test(t) ? "abend" : /snack|zwischendurch|nachmittag/i.test(t) ? "snack" : ""; }
  /** Zusammengeklebtes lösen: „Mittaglinsen“, „Handvollwalnüsse“, „Spiegeleiermitspinat“ */
  function trennen(t, schatz) {
    return t.replace(/\b(mittags?|abends?|handvoll|scheiben?|portion|teller|schüssel|dose)(?=[a-zäöüß]{4,})(?!essen|brot)/gi, "$1 ").split(" ").map(function (x) { var m = /^(.{4,}?)mit(.{4,})$/i.exec(klein(x)); if (!m) return x; var g = treffer(klein(x), schatz), a = treffer(m[1], schatz), b = treffer(m[2], schatz); return !(g && g.w > 0.84) && (a && a.w >= 0.7 || b && b.w >= 0.7) ? m[1] + " mit " + m[2] : x; }).join(" ");
  }
  function verstehen(satz, mehr) {
    var schatz = wortschatz(mehr), roh = trennen(String(satz || "").slice(0, 400), schatz).replace(/[,.;:!?()]/g, " | ").split(/[\s„“"–-]+/).filter(Boolean), w = roh.map(klein), da = {}, l = [], i = 0, nicht = false, art = "";
    while (i < w.length) {
      if (/^(ohne|kein|keine|keinen|keinem|keiner|nichts)$/.test(w[i])) { nicht = true; i++; continue; } if (!w[i] || /^(und|mit|aber|nur|sondern|dafür|dazu|oder)$/.test(w[i])) nicht = false; // „ohne Käse“ bis zum nächsten Teil
      var va = /^(vegan|vegetarisch|veggie|pflanzlich)/.exec(w[i]); if (va && w[i].length < 15) { art = va[1] === "vegetarisch" || va[1] === "veggie" ? "vegetarisch" : "vegan"; i++; continue; } if (!w[i]) { art = ""; i++; continue; }
      var best = null;
      for (var n = Math.min(3, w.length - i); n >= 1; n--) { // „linzen Suppe“ gehört zusammen
        var teil = w.slice(i, i + n), k = teil.join(""); if (!k || teil.indexOf("") !== -1 || n > 1 && teil.some(function (x) { return /^(ohne|kein|keine|keinen)$/.test(x); }) || LEER[teil[0]] && !(n > 1 && teil[0].length > 3) || n > 1 && /^(und|mit|oder|dazu)$/.test(teil.join(" ").replace(/^.* /, "")) || n > 1 && teil.some(function (x) { return /^(und|mit|oder|dazu|ein|eine|einen)$/.test(x); })) continue;
        var t = treffer(k, schatz); if (t && t.w >= (n > 1 ? 0.7 : 0.66) && (!best || t.w > best.w + (n < best.l ? 0.08 : 0))) best = { s: t.s, w: t.w, l: n };
      }
      if (!best && !LEER[w[i]] && w[i].length > 3 && w[i].length < 25 && KP.gruppeVon(w[i]).length) best = { s: { n: roh[i].charAt(0).toUpperCase() + roh[i].slice(1) }, w: 1, l: 1 }; // zusammengesetzte Wörter, die der Kompass schon kennt
      if (best) { if (!nicht && !da[best.s.n]) { da[best.s.n] = 1; l.push({ n: best.s.n, gehoert: roh.slice(i, i + best.l).join(" "), sicher: best.w >= 0.84, w: Math.round(best.w * 100) / 100, g: gruppen(best.s.n).filter(function (g) { return !(art && /^(fleisch|wurst|fisch|fettfisch)$/.test(g)) && !(art === "vegan" && /^(milch|ei)$/.test(g)); }) }); } art = ""; i += best.l; } else i++;
    }
    return { m: mahl(satz), liste: l };
  }
  var api = { VERSION: "0.1.0", verstehen: verstehen, klang: klang, mahl: mahl, GERICHTE: GERICHTE };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.MahlzeitKern = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
