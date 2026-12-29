/** Teller-Kern (29.12.2026): Was wurde wirklich gegessen, und was ergibt das je Tag, Gericht und Zutat? Nur Rechnen, kein Netz, keine Anzeige.
 *  Zeile = [Name, Gramm je Portion, [Werte in der Reihenfolge von FELDER] oder 0, 1 wenn „nach Belieben“]
 *  Basis = { z: Zeilen (null = zählt nicht), w: Werte je Portion oder null, g: Gramm je Lebensmittelgruppe } – immer für genau eine Portion */
(function (root) {
  "use strict";
  var FELDER = ["kcal", "protein", "carbs", "fat", "fiber", "iron", "calcium", "omega3"];
  function rund(k, v) { return k === "kcal" ? Math.round(v) : Math.round(v * 100) / 100; }
  /** o = { fak: { nr: Faktor }, dazu: [Zeile], p: gegessene Portionen, gruppen(name, g) → { gruppe: Gramm } }. Nichts geändert → genau die Werte der Basis */
  function teller(basis, o) {
    var fak = o.fak || {}, dazu = o.dazu || [], p = o.p || 1, z = [], g = {}, w = basis.w ? {} : null, frei = !basis.w && !basis.z.some(Boolean);
    var gr = function (l, f) { if (l[3] || !f) return; var x = o.gruppen(l[0], l[1] * Math.abs(f)); Object.keys(x).forEach(function (k) { g[k] = (g[k] || 0) + (f < 0 ? -x[k] : x[k]); }); };
    Object.keys(basis.g || {}).forEach(function (k) { g[k] = basis.g[k]; }); if (frei && dazu.some(function (l) { return l[2]; })) w = {};
    if (w) FELDER.forEach(function (k) { if (basis.w && basis.w[k] != null) w[k] = basis.w[k]; });
    var wert = function (l, f) { if (w && l[2]) FELDER.forEach(function (k, n) { if (l[2][n] != null && (w[k] != null || l[2][n])) w[k] = (w[k] || 0) + l[2][n] * f; }); };
    basis.z.forEach(function (l, n) {
      if (!l) return; var f = fak[n] == null ? 1 : Math.max(0, fak[n]); if (f !== 1) { gr(l, f - 1); wert(l, f - 1); }
      if (f > 0) z.push(f === 1 ? l : zeile(l[0], l[1] * f, l[2] && l[2].map(function (v) { return v * f; }), l[3]));
    });
    if (frei) { var alt = g; g = {}; dazu.forEach(function (l) { gr(l, 1); }); Object.keys(alt).forEach(function (k) { g[k] = Math.max(g[k] || 0, alt[k]); }); } else dazu.forEach(function (l) { gr(l, 1); });
    dazu.forEach(function (l) { wert(l, 1); z.push(l); });
    if (w) Object.keys(w).forEach(function (k) { w[k] = rund(k, Math.max(0, w[k]) * p); });
    Object.keys(g).forEach(function (k) { g[k] = Math.round(g[k] * p); if (!(g[k] > 0)) delete g[k]; });
    return { z: z, w: w, g: g };
  }
  function zeile(name, g, werte, beliebig) { var l = [String(name).slice(0, 60), Math.round(g * 10) / 10, werte ? werte.map(function (v, n) { return rund(FELDER[n], v); }) : 0]; if (beliebig) l.push(1); return l; }
  /** Lässt sich aus den Zeilen eine ehrliche Summe bilden? o = Zutaten ohne Menge (nur bei Rezepten ohne verlässliche Werte) */
  function voll(x) { if (!x.o) return true; if (x.o.length) return false; var mit = 0, alle = 0; (x.z || []).forEach(function (l) { alle += l[1]; if (l[2]) mit += l[1]; }); return alle > 0 && mit / alle >= 0.8; }
  function summe(z, p) { var w = ausZeilen(z); if (w) FELDER.forEach(function (k) { w[k] = rund(k, w[k] * (p || 1)); }); return w; }
  function ausZeilen(z) { var w = null; (z || []).forEach(function (l) { if (l && l[2]) { w = w || {}; FELDER.forEach(function (k, n) { w[k] = (w[k] || 0) + (l[2][n] || 0); }); } }); return w; }

  // ---- Zeitraum: Tag, Woche (ab Montag) oder vier Wochen; n = 0 ist jetzt, -1 davor
  function zeitraum(art, n, jetzt) {
    var d = new Date(jetzt), h = [d.getFullYear(), d.getMonth(), d.getDate()], mo = (d.getDay() + 6) % 7, lang = art === "tag" ? 1 : art === "woche" ? 7 : 28, ab = art === "tag" ? h[2] + n : h[2] - mo + (art === "woche" ? 7 * n : 28 * n - 21), tage = [];
    for (var i = 0; i < lang; i++) tage.push(new Date(h[0], h[1], ab + i).getTime()); // über das Datum, nicht über Stunden: sonst fehlt bei der Zeitumstellung ein Tag
    return { tage: tage, von: tage[0], bis: new Date(h[0], h[1], ab + lang).getTime() };
  }
  /** l = Einträge mit w; Schnitt nur über Tage, an denen Zahlen stehen */
  function stand(l, raum, feld) {
    var aus = { tage: raum.tage.map(function (t, i) { return { t: t, bis: raum.tage[i + 1] || raum.bis, summe: 0, l: [], ohne: 0 }; }), ohne: 0, n: 0, summe: 0, gerichte: 0 };
    l.forEach(function (x) { if (x.t < raum.von || x.t >= raum.bis) return; var d = aus.tage.filter(function (y) { return x.t >= y.t && x.t < y.bis; })[0]; if (!d) return; d.l.push(x); aus.gerichte++; if (x.w && x.w[feld] != null) d.summe += x.w[feld]; else { d.ohne++; aus.ohne++; } });
    aus.tage.forEach(function (d) { d.l.sort(function (a, b) { return a.t - b.t; }); if (d.l.length > d.ohne) { aus.n++; aus.summe += d.summe; d.mit = true; } }); aus.schnitt = aus.n ? aus.summe / aus.n : null; return aus;
  }
  /** Woher es kommt: die größten Lieferanten zuerst. nach = "zutat" | "gericht" ; name(x) = Titel des Eintrags */
  function quellen(l, feld, nach, name) {
    var n = FELDER.indexOf(feld), m = {}, summe = 0, da = 0, dazu = function (t, v, g) { var k = t.toLowerCase(), x = m[k] = m[k] || { n: t, v: 0, g: 0, mal: 0 }; x.v += v; x.g += g || 0; x.mal++; };
    l.forEach(function (x) { if (!x.w || x.w[feld] == null) return; summe += x.w[feld]; if (nach === "gericht") { dazu(name(x), x.w[feld]); da += x.w[feld]; } else (x.z || []).forEach(function (y) { if (y[2] && y[2][n] > 0) { dazu(y[0], y[2][n] * (x.p || 1), y[1] * (x.p || 1)); da += y[2][n] * (x.p || 1); } }); });
    return { l: Object.keys(m).map(function (k) { return m[k]; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }), summe: Math.max(summe, da), offen: summe > da * 1.03 ? summe - da : 0 };
  }
  /** Dasselbe Mal, Reste oder neu gekocht? Die App entscheidet, statt zu fragen (Jakob, 29.12.2026). o = { jetzt, zuletzt, beginn (Kochmodus seit) oder 0, minuten (laut Rezept),
   *  gekocht (Kochmodus zu Ende), essen („Was gab es?“), heute, reste (vom letzten Mal müsste noch etwas da sein), reicht (Zutaten sind im Vorrat) } */
  function malArt(o) {
    var STD = 36e5, her = o.zuletzt ? o.jetzt - o.zuletzt : Infinity;
    if (o.zuletzt && (o.beginn && o.zuletzt >= o.beginn || her < Math.max(3 * STD, 2 * (o.minuten || 0) * 6e4 + STD))) return "gleich";
    if (o.gekocht) return "neu"; // Schritt für Schritt durchgekocht
    if (o.essen) return o.heute || o.reste && her < 72 * STD || !o.reicht ? "rest" : "neu";
    return o.reste && her < 72 * STD && !o.reicht ? "rest" : "neu";
  }
  /** Von außen (Sicherung): nur Zeilen in der erwarteten Form */
  function sauber(z) {
    if (!Array.isArray(z)) return null; var zahl = function (v, max) { v = +v; return isFinite(v) && v >= 0 && v < max ? v : 0; };
    return z.slice(0, 80).filter(function (l) { return Array.isArray(l) && typeof l[0] === "string" && l[0]; }).map(function (l) { var x = [l[0].slice(0, 60), zahl(l[1], 1e5), Array.isArray(l[2]) ? FELDER.map(function (k, n) { return zahl(l[2][n], 1e5); }) : 0]; if (l[3]) x.push(1); return x; });
  }
  var api = { FELDER: FELDER, teller: teller, zeile: zeile, ausZeilen: ausZeilen, voll: voll, summe: summe, zeitraum: zeitraum, stand: stand, quellen: quellen, malArt: malArt, sauber: sauber };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TellerKern = api;
})(typeof window !== "undefined" ? window : globalThis);
