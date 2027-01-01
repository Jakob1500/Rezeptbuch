/* Kombüse: Welche gespeicherten Stände bleiben, welche sind veraltet. Reines Rechnen, kein Speicher, kein Netz. */
(function (root) {
  "use strict";
  var MAX = 5, NAME = /^Kombuese-(\d{4}-\d{2}-\d{2})\.json$/;
  function tag(t) { var d = new Date(t), z = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); }
  function datei(t) { return "Kombuese-" + tag(t) + ".json"; }
  /** Zeiten der veralteten Stände: alles außer den fünf neuesten */
  function alt(zeiten) { return zeiten.slice().sort(function (a, b) { return b - a; }).slice(MAX); }
  function eigene(n) { return NAME.test(n); }
  /** Veraltete Dateien im Ordner. Nur Namen, die die App selbst vergibt; alles andere bleibt unberührt */
  function alteDateien(namen) { return namen.filter(eigene).sort().reverse().slice(MAX); }
  /** Heute noch keiner da und seit dem letzten etwas geändert? */
  function faellig(zeiten, geaendert, jetzt) { var n = zeiten.length ? Math.max.apply(null, zeiten) : 0; return geaendert > n && tag(n) !== tag(jetzt); }
  var api = { MAX: MAX, tag: tag, datei: datei, alt: alt, alteDateien: alteDateien, eigene: eigene, faellig: faellig };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.StaendeKern = api;
})(typeof self !== "undefined" ? self : this);
