/** Zyklus-Kern (30.12.2026): Beginn und Ende der Periode → Phase heute und Zeitraum der nächsten Periode. Nur Rechnen, kein Netz, keine Anzeige.
 *  Grundsatz: kein Eisprung-Datum und keine fruchtbaren Tage. Vorhersagen sind immer ein Zeitraum, nie ein einzelner Tag.
 *  Zyklen dauern im Mittel 29,3 Tage und schwanken stark (612.613 Zyklen, PMID 31482137). Bis genug eigene Einträge da sind, gilt 29. */
(function (root) {
  "use strict";
  var TAG = 864e5, STANDARD = 29, KURZ = 15, LANG = 60, PERIODE = 5, PERIODE_MAX = 10, PHASEN = ["menstruation", "follikel", "mitte", "luteal"];
  function gut(d) { return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + "T00:00:00Z")) && new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d; }
  function abstand(a, b) { return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / TAG); }
  function plus(d, n) { return new Date(Date.parse(d + "T00:00:00Z") + n * TAG).toISOString().slice(0, 10); }
  /** Einträge { a: Beginn, e: Ende oder "" }: nur gültige, nach Beginn sortiert, je Beginn einer, höchstens 36 */
  function sauber(l) {
    var da = {}; return (Array.isArray(l) ? l : []).filter(function (x) { return x && gut(x.a) && !da[x.a] && (da[x.a] = 1); })
      .map(function (x) { return { a: x.a, e: gut(x.e) && x.e >= x.a && abstand(x.a, x.e) <= 20 ? x.e : "" }; }).sort(function (x, y) { return x.a < y.a ? -1 : 1; }).slice(-36);
  }
  /** Zykluslängen der letzten Einträge. Zu kurze oder zu lange Abstände (vergessener Eintrag) zählen nicht */
  function laengen(l) { var r = []; for (var i = 1; i < l.length; i++) { var n = abstand(l[i - 1].a, l[i].a); if (n >= KURZ && n <= LANG) r.push(n); } return r.slice(-6); }
  function mitte(z) { var s = z.slice().sort(function (a, b) { return a - b; }), n = s.length; return n % 2 ? s[(n - 1) / 2] : Math.round((s[n / 2 - 1] + s[n / 2]) / 2); }
  /** → null ohne Eintrag, sonst { tag, phase, laenge, eigene, von, bis, laeuft }. phase = "" wenn die nächste Periode überfällig ist */
  function stand(liste, heute) {
    var l = sauber(liste).filter(function (x) { return x.a <= heute; }); if (!l.length) return null;
    var x = l[l.length - 1], z = laengen(l), laenge = z.length ? mitte(z) : STANDARD, tag = abstand(x.a, heute) + 1;
    var streu = z.length > 1 ? Math.max(2, Math.ceil((Math.max.apply(null, z) - Math.min.apply(null, z)) / 2)) : 4, von = plus(x.a, laenge - streu), bis = plus(x.a, laenge + streu);
    var laeuft = !x.e && tag <= PERIODE_MAX, ende = x.e ? abstand(x.a, x.e) + 1 : PERIODE, m = laenge - 14, phase; // Die zweite Hälfte ist gleichmäßiger lang als die erste, darum wird von hinten gerechnet
    if (x.e ? tag <= ende : laeuft && tag <= Math.max(PERIODE, 7)) phase = "menstruation"; else if (heute > bis) phase = ""; else if (tag < m - 1) phase = "follikel"; else if (tag <= m + 2) phase = "mitte"; else phase = "luteal";
    return { tag: tag, phase: phase, laenge: laenge, eigene: z.length, von: von, bis: bis, laeuft: laeuft };
  }
  /** Gespeichertes prüfen: nur bekannte Felder */
  function pruefen(z) {
    z = z && typeof z === "object" ? z : {}; return { g: /^(w|m|d|x)$/.test(z.g) ? z.g : "", an: z.an === true, ohne: z.ohne === true, stark: /^(tipps|rezepte|woche)$/.test(z.stark) ? z.stark : "rezepte", l: sauber(z.l) };
  }
  var api = { PHASEN: PHASEN, gut: gut, abstand: abstand, plus: plus, sauber: sauber, laengen: laengen, stand: stand, pruefen: pruefen };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ZyklusKern = api;
})(typeof window !== "undefined" ? window : this);
