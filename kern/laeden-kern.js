/** Läden-Kern (26.12.2026): Supermärkte in der Nähe finden, ohne Netz. Daten: daten/laeden-de.json (tools/laeden-bauen.py).
 *  Der Standort kommt hier nur als Zahl herein und geht nirgendwo hin. */
(function (root) {
  "use strict";
  var DROGERIE = { dm: 1, rossmann: 1, mueller: 1 }, GROSS = { metro: 1, selgros: 1, handelshof: 1, cundc: 1, hamberger: 1 };
  // Zeilen „Kette;Breite;Länge;PLZ;Straße“, bei kleinen Märkten dahinter der Name, Breite und Länge als Abstand zur Zeile davor in 1/10000 Grad
  function lesen(j) {
    var A = [], la = 0, lo = 0; if (!j || typeof j.l !== "string" || !Array.isArray(j.ketten)) return A;
    j.l.split("\n").forEach(function (z) {
      var t = z.split(";"), k = j.ketten[+t[0]]; la += +t[1]; lo += +t[2]; if (!k || !(k[1] || t[5]) || !isFinite(la) || !isFinite(lo)) return;
      A.push({ kette: k[0], name: k[1] || t[5], lat: la / 1e4, lon: lo / 1e4, plz: t[3] || "", strasse: t[4] || "" });
    });
    return A;
  }
  function meter(a, b) { var r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.sqrt(x * x + y * y) * 6371000; }
  /** Die nächsten Läden, von jeder Kette höchstens „jeKette“, damit in der Stadt nicht dreimal derselbe Name oben steht */
  function nahe(A, p, o) {
    o = o || {}; var um = o.umkreis || 15000, grad = um / 111000 * 1.05, breit = grad / Math.max(.2, Math.cos(p.lat * Math.PI / 180)), je = {};
    return A.filter(function (l) { return Math.abs(l.lat - p.lat) < grad && Math.abs(l.lon - p.lon) < breit; }).map(function (l) { return { l: l, m: meter(l, p) }; })
      .filter(function (x) { return x.m <= um; }).sort(function (a, b) { return a.m - b.m; })
      .filter(function (x) { je[x.l.kette] = (je[x.l.kette] || 0) + 1; return !o.jeKette || je[x.l.kette] <= o.jeKette; }).slice(0, o.hoechstens || 12);
  }
  function art(l) { return DROGERIE[l.kette] ? "drogerie" : GROSS[l.kette] ? "gross" : l.kette === "klein" ? "klein" : "markt"; }
  function flach(t) { return String(t || "").toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]+/gu, " ").trim(); }
  /** Suche nach dem Namen („kaya“, „metro“): alle Wörter müssen am Wortanfang vorkommen, mit Ort zählt die Nähe */
  function suche(A, text, p, n) {
    var w = flach(text).split(" ").filter(Boolean); if (!w.length || w.join("").length < 2) return [];
    var T = A.filter(function (l) { if (!l.such) l.such = " " + flach(l.name + " " + l.strasse + " " + l.plz); return w.every(function (x) { return l.such.indexOf(" " + x) !== -1; }); }).map(function (l) { return { l: l, m: p ? meter(l, p) : null }; });
    if (p) T.sort(function (a, b) { return a.m - b.m; }); return T.slice(0, n || 12);
  }
  /** Mitte einer Postleitzahl, geschätzt aus den Läden dort; sonst aus dem Gebiet mit denselben ersten vier oder drei Ziffern */
  function mitte(A, plz) {
    if (!/^\d{5}$/.test(plz || "")) return null;
    for (var n = 5; n >= 3; n--) {
      var l = A.filter(function (x) { return x.plz && x.plz.slice(0, n) === plz.slice(0, n); }); if (!l.length) continue;
      var med = function (f) { var w = l.map(function (x) { return x[f]; }).sort(function (a, b) { return a - b; }); return w[w.length >> 1]; };
      return { lat: med("lat"), lon: med("lon"), genau: n === 5 };
    }
    return null;
  }
  function weit(m) { return m < 95 ? "unter 100 m" : m < 950 ? Math.round(m / 50) * 50 + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km"; }
  var api = { lesen: lesen, meter: meter, nahe: nahe, mitte: mitte, weit: weit, art: art, suche: suche };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LaedenKern = api;
})(typeof window !== "undefined" ? window : this);
