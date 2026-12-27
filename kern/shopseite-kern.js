/*
 * Kombüse – Shopseiten-Kern (27.12.2026)
 * Liest Produkte und Preise aus dem sichtbaren Text einer Shop-Seite, die der Nutzer selbst geöffnet und geteilt hat. Kein Netz, ruft nie selbst etwas ab.
 * Gegenprobe: Preis geteilt durch Packung muss den Grundpreis ergeben. Nur dann gilt ein Preis als sicher.
 */
(function (root) {
  "use strict";
  var knoten = typeof module !== "undefined" && module.exports;
  var LADEN = [[/(^|\.)aldi-nord\.de$/, "ALDI Nord"], [/(^|\.)aldi-sued\.de$/, "ALDI SÜD"], [/(^|\.)rewe\.de$/, "REWE"], [/(^|\.)dm\.de$/, "dm"], [/(^|\.)lidl\.de$/, "Lidl"], [/(^|\.)kaufland\.de$/, "Kaufland"], [/(^|\.)combi\.de$/, "Combi"], [/(^|\.)penny\.de$/, "PENNY"], [/(^|\.)norma-online\.de$/, "NORMA"], [/(^|\.)hit\.de$/, "HIT"], [/(^|\.)biomarkt\.de$/, "denns BioMarkt"], [/(^|\.)biocompany\.de$/, "BIO COMPANY"], [/(^|\.)selgros\.de$/, "Selgros"], [/(^|\.)globus\.de$/, "Globus"]];
  var Z = "(\\d{1,3})\\s?[.,]\\s?(\\d{2})", PREIS = new RegExp("^(?:nur\\s+|aktueller preis:?\\s*)?" + Z + "\\s*(?:€|EUR)?\\s*[*¹²³]{0,3}$", "i"), ALT = new RegExp("^(?:statt|uvp|bisher|vorher|alter preis|30-tage-bestpreis)\\W*" + Z, "i");
  var EINH = { g: ["g", 1], gramm: ["g", 1], kg: ["g", 1000], kilogramm: ["g", 1000], ml: ["ml", 1], cl: ["ml", 10], l: ["ml", 1000], liter: ["ml", 1000], stk: ["stk", 1], "stück": ["stk", 1], stueck: ["stk", 1], st: ["stk", 1] };
  var E = "(kg|kilogramm|gramm|g|ml|cl|liter|l|stück|stueck|stk|st)\\b\\.?", GRUND = [new RegExp("^\\(?\\s*(?:(\\d+(?:[.,]\\d+)?)\\s*)?" + E + "\\s*=\\s*" + Z + "\\s*(?:€|EUR)?\\s*\\)?$", "i"), new RegExp("^\\(?\\s*" + Z + "\\s*(?:€|EUR)\\s*(?:/|je|pro)\\s*(?:(\\d+(?:[.,]\\d+)?)\\s*)?" + E + "\\)?$", "i")];
  var AB = /^(?:im angebot )?(?:ab|gültig ab)\s+(?:\S{2}\.?,?\s*)?(\d{1,2})\.(\d{1,2})\b/i, LOSE = /^(?:kg-preis|preis (?:pro|je) kg|je kg|per kg)$/i, STUECK = /^(?:je |pro |1 )?(?:stück|stk\.?)$/i, LAERM = /^(neu|anzahl .*|filtern|sortieren.*|topseller|vegan|vegetarisch|(?:lactose|laktose|gluten)frei|spare \d.*|gültig .*|angebotspreis.*|streichpreis.*|app-preis.*|(?:nur )?mit app.*|nur in der filiale|nur online|art\.? ?-?nr.*|(?:mo|di|mi|do|fr|sa|so)\. .*|\d{1,2}[.\/]\d{1,2}[.\/].*|[-–−]\s?\d*[.,]\d{2}\s*€?|.* für \d+[.,]\d{2} eur|im sortiment|wenige verfügbar|(?:nicht|sofort|online) verfügbar.*|regal:.*|auf lager|im angebot\b.*|bio|vegan|aktion|angebot|fairtrade|xxl|dauerhaft\b.*|in den warenkorb|merken|zum artikel|zum produkt|auf die (liste|merkliste|einkaufsliste)|hinzufügen|inkl\..*|zzgl\..*|preis.*|grundpreis.*|produktbewertung.*|\d+([.,]\d+)?|-?\d+ ?%|[+−–-]|\W+)$/i;
  var SEIT = /^verfügbar (ab|seit) (\d{1,2})\.(\d{1,2})\b/i, ATG = /^abtropfgewicht\s*[:=]?\s*(.+)$/i; // Aktionsware bei ALDI SÜD; bei Konserven gilt der Grundpreis oft für das Abtropfgewicht
  var ZWEI = /^(\d{1,3}[.,]\d{2} ?€)[*¹²³]?\s?(\d{1,3}[.,]\d{2} ?€)[*¹²³]?$/; // „0,99 €²1,29 €“: heutiger und alter Preis in einer Zeile
  var KOMBI = /^((?:\d{1,3}\s*[x×]\s*)?\d+(?:[.,]\d+)?\s*-?\s*[a-zäöüß]+\.?)\s*(\(.+\))$/i;
  var KNOPF = /^(auf die |in den warenkorb|merken|hinzufügen|zum (artikel|produkt))/i;
  function zahl(s) { return parseFloat(String(s).replace(/\.(?=\d{3}\b)/g, "").replace(",", ".")); }
  function laden(url) { var m = String(url || "").match(/^https?:\/\/([^\/?#:]+)/i), h = m ? m[1].toLowerCase() : "", t = LADEN.filter(function (x) { return x[0].test(h); })[0]; return t ? t[1] : ""; }
  function grund(z) {
    z = String(z).replace(/\s*\(ATG\)/i, ""); var m = z.match(GRUND[0]), n, e, c; if (m) { n = m[1]; e = m[2]; c = +m[3] * 100 + +m[4]; } else { m = z.match(GRUND[1]); if (!m) return null; c = +m[1] * 100 + +m[2]; n = m[3]; e = m[4]; }
    var u = EINH[e.toLowerCase()], je = (n ? zahl(n) : 1) * u[1]; return je > 0 ? { c: c, je: je, e: u[0] } : null;
  }
  /** „1-kg-Packung“, „1.000-g-Packung“, „15x8-g-Packung“, „6 x 1,5 l“ → { g | ml | stk } */
  function packung(z) {
    var m = String(z).match(/(?:(\d{1,3})\s*[x×]\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d{1,3})?)\s*-?\s*(kg|gramm|g|ml|cl|liter|l|stück|stueck|stk)\b/i); if (!m) return null;
    var u = EINH[m[3].toLowerCase()], w = (m[1] ? +m[1] : 1) * zahl(m[2]) * u[1], o = {}; if (!(w > 0) || w > 50000) return null; o[u[0]] = Math.round(w * 100) / 100; var nk = !m[1] && u[1] === 1000 && (m[2].match(/^\d+[.,](\d{2})$/) || [])[1]; if (nk) o.pm = 5; return o;
  }
  // Zeile, die nur eine Größe nennt („500-g-Beutel“, „3 Stk“), im Unterschied zu einem Namen mit Größe
  function nurPackung(z) { return z.replace(/[\d.,\s()×-]|x|[a-zäöüß]*(packung|flasche|dose|glas|beutel|becher|schale|spender|netz|tüte|riegel|tube|rolle|stück|kilogramm|gramm|liter)\b|(kg|ml|cl|g|l|stk|je|ca)\b/gi, "").length < 3; }
  function stimmt(c, p, g) { if (!p || !g || !p[g.e]) return null; var s = c / p[g.e] * g.je; if (p.pm && g.c >= Math.floor(c / (p[g.e] + p.pm) * g.je) - 1 && g.c <= Math.ceil(c / (p[g.e] - p.pm) * g.je) + 1) return true; return Math.abs(s - g.c) <= Math.max(1, .5 / p[g.e] * g.je + 1, g.c * .01); }
  function marke(z) { return z === z.toUpperCase() && /[A-ZÄÖÜ]/.test(z); }
  // Nur bei diesem Aufbau (Name vor dem Preis) ist der Leser an echten Seiten gemessen. Die Gegenprobe prüft nur Preis und Packung, nicht den Namen: anderswo gilt nichts als sicher
  var GEMESSEN = { "ALDI Nord": 1, "ALDI SÜD": 1, "Globus": 1, "Lidl": 1, "Combi": 1 };
  /** text = sichtbarer Text der Seite. Ergebnis: [{ name, marke, c, p, grund, sicher, reduziert, aktion, ab, tropf }]. aktion oder reduziert: nicht der normale Preis */
  function lesen(text, wo) {
    var l = String(text || "").slice(0, 200000).split(/\r?\n/).map(function (z) { return z.replace(/[\u00a0\u202f\s]+/g, " ").trim(); }).filter(Boolean).reduce(function (a, z) { var zwei = z.match(ZWEI); if (zwei) { a.push(zwei[1], zwei[2]); return a; } z = z.replace(/^((?:vorher|statt|uvp)\W*?|)[-–−]([.,]\d{2}\*?)$/i, function (g, v, p) { return v + "0" + p; }); var k = z.match(KOMBI); if (k && packung(k[1]) && grund(k[2])) a.push(k[1].trim(), k[2]); else a.push(z); return a; }, []), art = l.map(function (z) { return grund(z) ? "g" : ALT.test(z) ? "a" : PREIS.test(z) ? "p" : "t"; }), aus = [], ende = 0;
    for (var i = 0; i < l.length; i++) {
      if (art[i] !== "p") continue; var j = i, preise = []; while (j < l.length && (art[j] === "p" || art[j] === "a")) { var m = l[j].match(art[j] === "p" ? PREIS : ALT); preise.push([art[j], +m[1] * 100 + +m[2]]); j++; }
      var o = { name: "", marke: "", c: Math.min.apply(null, preise.map(function (x) { return x[1]; })), p: null, grund: null, sicher: false, reduziert: preise.length > 1 || i > 0 && art[i - 1] === "a" };
      // davor: Name, Marke, manchmal Packung und Grundpreis. Danach: nur Packung und Grundpreis, bis ein anderer Text kommt
      for (var v = i - 1; v >= ende && v >= i - 7; v--) { if (art[v] === "g") { o.grund = o.grund || grund(l[v]); continue; } if (art[v] !== "t" || LAERM.test(l[v]) || /^[-–−]\s?\d+\s?%$/.test(l[v])) { if (o.name && /^bio$/i.test(l[v]) && !o.marke) o.marke = "Bio"; continue; } if (!o.name) { var nur = packung(l[v]); if (nur && nurPackung(l[v])) { o.p = o.p || nur; continue; } if (!/[A-Za-zÄÖÜäöüß]{2}/.test(l[v])) continue; if (marke(l[v]) && v > ende && art[v - 1] === "t" && !LAERM.test(l[v - 1]) && !marke(l[v - 1]) && v - 1 >= ende) { o.marke = l[v]; continue; } o.name = l[v]; } else { if (!o.marke && (marke(l[v]) || wo === "Globus") && !SEIT.test(l[v]) && !/%/.test(l[v])) o.marke = l[v]; break; } }
      // Aktionsware ist kein normaler Preis: Fußnote ¹ (ALDI SÜD), zwei Sternchen (ALDI Nord) oder „Aktion“ über dem Namen
      if (/¹|\*\*/.test(l[i])) o.aktion = true; for (var w = i - 1; w >= ende && w >= i - 10; w--) { if (/^aktion$/i.test(l[w])) o.aktion = true; var se = l[w].match(SEIT); if (se) { o.aktion = true; if (/ab/i.test(se[1])) o.ab = { tag: +se[2], monat: +se[3] }; } }
      for (var n = j; n < l.length && n < j + 3 && art[n] !== "p"; n++) { var tropf = l[n].match(ATG); if (tropf && packung(tropf[1])) { o.tropf = packung(tropf[1]); j = n + 1; } else if (LOSE.test(l[n])) { o.lose = true; o.p = o.p || { g: 1000 }; j = n + 1; } else if (STUECK.test(l[n])) { o.p = o.p || { stk: 1 }; j = n + 1; } else if (art[n] === "g") { o.grund = o.grund || grund(l[n]); j = n + 1; } else if (KNOPF.test(l[n])) break; else if (art[n] === "t" && !(o.p && o.grund) && packung(l[n]) && (nurPackung(l[n]) || art[n + 1] === "g") && l[n] !== o.name && !(art[n + 1] === "p")) { o.p = o.p || packung(l[n]); j = n + 1; } else if (art[n] === "t" && l[n] !== o.name && !LAERM.test(l[n])) break; } // ab hier beginnt das nächste Produkt: nie dessen Packung nehmen
      if (l[j] && l[j] === o.name) j++; var ab = l[j] && l[j].match(AB); if (ab) { o.ab = { tag: +ab[1], monat: +ab[2] }; o.aktion = true; j++; } if (!o.p) o.p = packung(o.name); ende = j; i = j - 1;
      if (!o.name || o.c < 5 || o.c > 20000) continue; var passt = stimmt(o.c, o.p, o.grund); if (passt !== true && o.tropf) { var pt = stimmt(o.c, o.tropf, o.grund); if (pt !== null) passt = pt; } o.sicher = passt === true && (wo == null || !!GEMESSEN[wo]); if (passt === false) o.widerspruch = true; aus.push(o);
    }
    return aus;
  }
  /** Produktseite mit eingebetteten Produktdaten (schema.org) */
  function ausDaten(ld) {
    var aus = []; (Array.isArray(ld) ? ld : [ld]).slice(0, 200).forEach(function (s) { var d; try { d = typeof s === "string" ? JSON.parse(s) : s; } catch (e) { return; } [].concat(d && d["@graph"] || d).slice(0, 500).forEach(function (x) { if (!x || x["@type"] !== "Product" || typeof x.name !== "string") return; var o = [].concat(x.offers || [])[0], w = o && o.price != null ? Math.round(zahl(String(o.price)) * 100) : 0; if (!(w >= 5 && w <= 20000) || o.priceCurrency && o.priceCurrency !== "EUR") return; aus.push({ name: x.name.slice(0, 120), marke: x.brand && typeof x.brand.name === "string" ? x.brand.name.slice(0, 60) : "", c: w, p: packung(x.name) || packung(x.description || ""), grund: null, sicher: false, reduziert: false }); }); }); return aus;
  }
  var K = { VERSION: "0.1.0", laden: laden, GEMESSEN: GEMESSEN, grund: grund, packung: packung, lesen: lesen, ausDaten: ausDaten }; if (knoten) module.exports = K; else root.ShopseiteKern = K;
})(typeof self !== "undefined" ? self : this);
