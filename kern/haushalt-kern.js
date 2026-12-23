/**
 * Haushalt-Kern (24.12.2026) – VORBEREITUNG, noch nicht in der App eingebaut und ohne jede Verbindung ins Netz.
 * Führt Vorrat, Einkaufsliste und Wochenplan von mehreren Geräten zusammen. Der spätere Server braucht nur zwei Funktionen
 * (holen, schicken) und muss den Inhalt nicht verstehen – damit bleiben Anbieter, Verschlüsselung und Umzug offen.
 *
 * Stand = { v: 1, eintraege: { "<bereich>/<schluessel>": { w: Wert oder null (= gelöscht), t: Zeit in ms, g: Gerät } } }
 * Regel: je Eintrag gewinnt die neueste Änderung; bei gleicher Zeit entscheidet die Gerätekennung (auf allen Geräten gleich).
 */
(function (root) {
  "use strict";
  var V = 1, BEHALTEN = 60 * 86400000; // Löschmarken 60 Tage aufheben
  function kopie(x) { return x == null ? null : JSON.parse(JSON.stringify(x)); }
  function text(x) { // stabile Schreibweise zum Vergleichen
    if (x === null || typeof x !== "object") return JSON.stringify(x === undefined ? null : x);
    if (Array.isArray(x)) return "[" + x.map(text).join(",") + "]";
    return "{" + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ":" + text(x[k]); }).join(",") + "}";
  }
  function leer() { return { v: V, eintraege: {} }; }
  /** App-Zustand → flache Einträge. Rezepte selbst werden nicht geteilt, nur ihre Kennung, Portionen und der Titel zum Anzeigen. */
  function flach(S) {
    var o = {}, sh = S.shopping || {};
    Object.keys(S.pantry || {}).forEach(function (k) { o["vorrat/" + k] = kopie(S.pantry[k]); });
    (sh.list || []).forEach(function (x) { o["einkauf-rezept/" + x.id] = { servings: x.servings }; });
    (sh.extra || []).forEach(function (x) { o["einkauf-eigen/" + x.t] = { at: x.at || 0 }; });
    Object.keys(sh.done || {}).forEach(function (k) { if (sh.done[k]) o["einkauf-haken/" + k] = true; });
    Object.keys(sh.weg || {}).forEach(function (k) { if (sh.weg[k]) o["einkauf-weg/" + k] = true; });
    Object.keys(S.plan || {}).forEach(function (d) { (S.plan[d] || []).forEach(function (id) { o["woche/" + d + "/" + id] = true; }); });
    return o;
  }
  /** Was sich auf diesem Gerät geändert hat, bekommt einen Zeitstempel; Verschwundenes eine Löschmarke. Ändert `stand` nicht. */
  function erfassen(stand, S, geraet, jetzt) {
    var neu = { v: V, eintraege: Object.assign({}, (stand || leer()).eintraege) }, ist = flach(S), n = 0;
    Object.keys(ist).forEach(function (k) { var a = neu.eintraege[k]; if (!a || text(a.w) !== text(ist[k])) { neu.eintraege[k] = { w: ist[k], t: Math.max(jetzt, a ? a.t + 1 : 0), g: geraet }; n++; } });
    Object.keys(neu.eintraege).forEach(function (k) { var a = neu.eintraege[k]; if (!(k in ist) && a.w !== null) { neu.eintraege[k] = { w: null, t: Math.max(jetzt, a.t + 1), g: geraet }; n++; } });
    return { stand: neu, geaendert: n };
  }
  function neuer(a, b) { if (!a) return b; if (!b) return a; if (a.t !== b.t) return a.t > b.t ? a : b; if (a.g !== b.g) return a.g > b.g ? a : b; return text(a.w) >= text(b.w) ? a : b; }
  /** Zwei Stände zusammenführen – Reihenfolge und Wiederholung spielen keine Rolle. */
  function mischen(a, b) {
    var o = leer(); [a, b].forEach(function (s) { if (!s) return; if (s.v > V) throw new Error("neuere Fassung"); Object.keys(s.eintraege).forEach(function (k) { o.eintraege[k] = neuer(o.eintraege[k], s.eintraege[k]); }); });
    return o;
  }
  /** Alte Löschmarken entfernen (nur auf dem Server-Stand nötig, damit er nicht wächst) */
  function aufraeumen(stand, jetzt) { var o = leer(); Object.keys(stand.eintraege).forEach(function (k) { var e = stand.eintraege[k]; if (e.w !== null || jetzt - e.t < BEHALTEN) o.eintraege[k] = e; }); return o; }
  /** Stand → Vorrat, Einkaufsliste, Wochenplan für die App. Eigene Dinge (geänderte Gänge) bleiben unberührt. */
  function anwenden(stand, S) {
    var p = {}, sh = { list: [], done: {}, extra: [], weg: {} }, plan = {};
    Object.keys(stand.eintraege).sort().forEach(function (k) {
      var e = stand.eintraege[k]; if (e.w === null) return; var i = k.indexOf("/"), b = k.slice(0, i), r = k.slice(i + 1);
      if (b === "vorrat") p[r] = kopie(e.w); else if (b === "einkauf-rezept") sh.list.push({ id: r, servings: e.w.servings }); else if (b === "einkauf-eigen") sh.extra.push({ t: r, at: e.w.at });
      else if (b === "einkauf-haken") sh.done[r] = true; else if (b === "einkauf-weg") sh.weg[r] = true; else if (b === "woche") { var j = r.indexOf("/"), d = r.slice(0, j); (plan[d] = plan[d] || []).push(r.slice(j + 1)); }
    });
    sh.extra.sort(function (a, b) { return a.at - b.at || (a.t < b.t ? -1 : 1); });
    if (S && S.shopping && S.shopping.gaenge) sh.gaenge = S.shopping.gaenge;
    return { pantry: p, shopping: sh, plan: plan };
  }
  /**
   * Ein Abgleich. anbieter = { holen(): Promise<{ daten, marke }>, schicken(daten, marke): Promise<boolean> } – false = inzwischen geändert, dann erneut.
   * schloss (freiwillig) = { zu(text): Promise, auf(daten): Promise } für Ende-zu-Ende-Verschlüsselung.
   */
  function abgleichen(anbieter, stand, S, geraet, jetzt, schloss) {
    var lokal = erfassen(stand, S, geraet, jetzt).stand, versuche = 0;
    var zu = schloss ? schloss.zu : function (t) { return Promise.resolve(t); }, auf = schloss ? schloss.auf : function (d) { return Promise.resolve(d); };
    function runde() {
      return anbieter.holen().then(function (r) { return (r && r.daten ? auf(r.daten) : Promise.resolve("")).then(function (t) {
        var fern = t ? JSON.parse(t) : leer(), ges = mischen(fern, lokal); if (text(ges) === text(fern)) return ges;
        return zu(JSON.stringify(aufraeumen(ges, jetzt))).then(function (d) { return anbieter.schicken(d, r && r.marke); }).then(function (ok) { if (ok) return ges; if (++versuche > 4) throw new Error("zu viele gleichzeitige Änderungen"); return runde(); });
      }); });
    }
    return runde().then(function (ges) { return { stand: ges, app: anwenden(ges, S) }; });
  }
  var api = { VERSION: "0.1.0", leer: leer, flach: flach, erfassen: erfassen, mischen: mischen, aufraeumen: aufraeumen, anwenden: anwenden, abgleichen: abgleichen, text: text };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.HaushaltKern = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
