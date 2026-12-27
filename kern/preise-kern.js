/*
 * Kombüse – Preisspeicher (27.12.2026)
 * Merkt Preise je Kette und Zutat. Kein Datum und keine Woche: gespeichert ist nur, vor wie vielen Monaten der Preis dazukam (Jakob: „Ja, aber ohne Woche“).
 * { v: 2, m: "2026-12", p: [{ l Kette, k Zutat, n Ware, a Monate alt, c Cent je Packung bzw. je kg, g|ml|stk|lose, r reduziert, u unsicher, q bon|hand|shop|liste }] }
 */
(function (root) {
  "use strict";
  var knoten = typeof module !== "undefined" && module.exports, A = knoten ? require("./angebote-kern.js") : root.AngeboteKern, S = knoten ? require("./sparen-kern.js") : root.SparenKern;
  var QUELLE = { bon: 3, hand: 3, shop: 2, liste: 1 }, HOECHSTENS = 6000, ALT = 24, NAMEN = { rewe: "REWE", aldi: "ALDI", aldinord: "ALDI", lidl: "Lidl", penny: "PENNY", netto: "Netto", kaufland: "Kaufland", edeka: "EDEKA", dm: "dm", rossmann: "Rossmann", mueller: "Müller", denns: "denns BioMarkt", alnatura: "Alnatura", famila: "famila", combi: "Combi", tegut: "tegut", budni: "BUDNI", norma: "NORMA", globus: "Globus", hit: "HIT", biocompany: "Bio Company", nahkauf: "nahkauf", basic: "basic" };
  function text(x, n) { return typeof x === "string" ? x.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : ""; }
  function pos(x) { return typeof x === "number" && isFinite(x) && x > 0; }
  function monat(h) { var d = h instanceof Date && isFinite(h) ? h : new Date(); return d.getFullYear() + "-" + (d.getMonth() < 9 ? "0" : "") + (d.getMonth() + 1); }
  function mNr(s) { var m = /^(20\d{2})-(0[1-9]|1[0-2])$/.exec(typeof s === "string" ? s : ""); return m ? +m[1] * 12 + +m[2] - 1 : null; }
  function packung(x) { if (!x) return {}; if (x.lose === true || x.lose === 1) return { lose: 1 }; var o = {}; ["g", "ml", "stk"].some(function (k) { if (pos(x[k]) && x[k] >= (k === "stk" ? 1 : 0.1) && x[k] <= 50000) { o[k] = x[k]; return true; } return false; }); return o; }
  function ladenName(id) { return Object.prototype.hasOwnProperty.call(NAMEN, id) ? NAMEN[id] : String(id || "").replace(/^./, function (c) { return c.toUpperCase(); }); }
  function eintrag(x) {
    if (!x || typeof x !== "object") return null; var l = S.ladenId(text(x.l, 60)), k = text(x.k, 80).toLowerCase(), c = x.c, a = x.a == null ? 0 : x.a;
    if (!l || l === "*" || !k || !pos(c) || Math.floor(c) !== c || c > 100000 || typeof a !== "number" || !(a >= 0) || a > ALT) return null;
    var o = { l: l, k: k, n: text(x.n, 80) || k, a: Math.floor(a), c: c }, p = packung(x), e; for (e in p) o[e] = p[e]; if (x.r) o.r = 1; if (x.u) o.u = 1; o.q = Object.prototype.hasOwnProperty.call(QUELLE, x.q) ? x.q : "hand"; return o;
  }
  function gleiche(x) { return x.l + "|" + x.k + "|" + x.n.toLowerCase() + "|" + (x.lose ? "lose" : x.g ? x.g + "g" : x.ml ? x.ml + "ml" : (x.stk || 0) + "s"); }
  /** Gespeichertes oder Fremdes prüfen und auf den heutigen Monat bringen; was über zwei Jahre alt ist, fällt weg */
  function pruefen(s, heute) {
    var jetzt = mNr(monat(heute)), m = mNr(s && s.m), plus = m == null ? 0 : Math.max(0, jetzt - m), p = [];
    (s && Array.isArray(s.p) ? s.p : []).slice(0, HOECHSTENS * 2).forEach(function (x) { var y = eintrag(x); if (!y) return; y.a += plus; if (y.a <= ALT) p.push(y); });
    return { v: 2, m: monat(heute), p: p.slice(0, HOECHSTENS) };
  }
  /** Neue Preise dazu. Dieselbe Ware im selben Laden hat immer nur einen Preis: Eigenes schlägt die Liste, sonst gewinnt der neuere. */
  function merken(s, neu, heute) {
    var alt = pruefen(s, heute), da = Object.create(null), je = Object.create(null); neu = (Array.isArray(neu) ? neu : []).map(eintrag).filter(Boolean);
    alt.p.forEach(function (x) { da[gleiche(x)] = x; });
    neu.forEach(function (x) { var g = gleiche(x), y = da[g]; if (y && (QUELLE[y.q] > QUELLE[x.q] && y.a <= 6 || QUELLE[y.q] === QUELLE[x.q] && y.a < x.a)) return; delete da[g]; da[g] = x; });
    // je Zutat und Laden höchstens acht Waren, die neuesten zuerst
    var l = Object.keys(da).map(function (g, i) { return { x: da[g], i: i }; }).sort(function (a, b) { return QUELLE[b.x.q] - QUELLE[a.x.q] || a.x.a - b.x.a || b.i - a.i; }).map(function (y) { return y.x; }).filter(function (x) { var g = x.l + "|" + x.k; return (je[g] = (je[g] || 0) + 1) <= 8; });
    return { v: 2, m: alt.m, p: l.slice(0, HOECHSTENS) };
  }
  /** Alter in Monaten → Tage für die Rechenspanne. Der laufende Monat gilt als frisch. */
  function tage(a) { return a <= 0 ? 0 : a * 30 + 15; }
  /** Speicher → Preisquellen für SparenKern.vergleichen */
  function quellen(s, heute) {
    var h = heute instanceof Date ? heute : new Date(), tag = Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) / 864e5;
    return pruefen(s, heute).p.map(function (x) { var p = packung(x); if (p.lose) p.lose = true; return { laden: x.l, key: x.k, name: x.n, art: "eigen", preisCent: x.c, datum: new Date((tag - tage(x.a)) * 864e5).toISOString().slice(0, 10), packung: Object.keys(p).length ? p : null, unsicher: !!x.u }; });
  }
  /**
   * Preise aus einem gelesenen Bon (Ergebnis von V.bonLesen mit „liste“ = Zeilen samt Betrag). Rabatte stehen in eigenen Zeilen, gemerkt wird der normale Preis.
   * o.packung(key, gang) = übliche Größe in g, wenn auf dem Bon keine steht
   */
  function ausBon(b, o) {
    o = o || {}; var l = S.ladenId(o.laden || b && b.laden), out = []; if (!l || !b) return out;
    (b.artikel || []).forEach(function (a) {
      if (!a || !a.key || !a.zeile) return; [a.zeile].concat(a.auch || []).forEach(function (n, i) {
        var z = (b.liste || []).filter(function (x) { return x.name.indexOf(n) !== -1; })[0]; if (!z || !(z.c >= 5) || z.c > 20000) return;
        var y = { l: l, k: a.key, n: n, a: 0, c: Math.round(z.c / (z.kg || z.n || 1)), q: "bon" }, m = z.kg ? { lose: 1 } : A.parseMenge(n), e;
        if (!m && a.stueck) m = { stk: 1 }; if (!m && !i && a.g && !a.gewogen) m = { g: a.g }; if (!m && !a.haushalt && o.packung) { var g = o.packung(a.key, a.gang); if (pos(g)) { m = { g: g }; y.u = 1; } }
        m = packung(m); for (e in m) y[e] = m[e]; if (b.stimmt !== true) y.u = 1; y = eintrag(y); if (y) out.push(y);
      });
    }); return out;
  }
  /** Preisliste aus einer Datei: { format: "kombuese-preise", v: 2, m, p, name, von } → { name, von, p } oder null. Alles darin zählt als „liste“. */
  function listeLesen(j, heute) {
    if (!j || typeof j !== "object" || j.format !== "kombuese-preise" || j.v !== 2 || !Array.isArray(j.p)) return null;
    var s = pruefen({ m: j.m, p: j.p }, heute); s.p.forEach(function (x) { x.q = "liste"; }); return s.p.length ? { name: text(j.name, 60) || "Preisliste", von: text(j.von, 160), p: s.p } : null;
  }
  function grund(x) { return x.lose ? { c: x.c, je: "kg" } : x.g ? { c: x.c * 1000 / x.g, je: "kg" } : x.ml ? { c: x.c * 1000 / x.ml, je: "l" } : x.stk ? { c: x.c / x.stk, je: "Stück" } : null; }
  /** Gleiche Zutat, gleicher Laden, billigere Ware: Tipp gegen die zuletzt selbst gekaufte. Nur ab 10 % und 10 Cent Unterschied, nie Bio gegen Nicht-Bio. */
  function guenstiger(s, key, laden) {
    var bio = function (x) { return /(^|[^a-zäöüß])bio/i.test(x.n); }, l = pruefen(s).p.filter(function (x) { return x.k === key && (!laden || x.l === laden) && grund(x) && !x.u && x.a <= 6; }), best = null;
    l.filter(function (x) { return x.q === "bon" || x.q === "hand"; }).sort(function (a, b) { return a.a - b.a; }).slice(0, 3).forEach(function (x) {
      l.forEach(function (y) { var a = grund(x), b = grund(y); if (y.l !== x.l || y === x || a.je !== b.je || bio(x) !== bio(y) || x.lose !== y.lose) return; var menge = x.g || x.ml || x.stk || 1000, d = Math.round((a.c - b.c) * menge / (a.je === "Stück" ? 1 : 1000)); if (d >= 10 && b.c <= a.c * 0.9 && (!best || d > best.d)) best = { d: d, statt: x, nimm: y }; });
    }); return best;
  }
  /** Was eine Menge anteilig kostet (nicht ganze Packungen), im günstigsten bekannten Laden. it = { key, vk, gramm }, quellen vorher mit nachZutat() sortiert */
  function nachZutat(s) { var r = Object.create(null); pruefen(s).p.forEach(function (x) { if (x.a <= 12) (r[x.k] = r[x.k] || []).push(x); }); return r; }
  function anteil(it, je) { var l = je[it.vk] || je[it.key], c = null; if (!l || !pos(it.gramm)) return null; l.forEach(function (x) { var g = grund(x); if (!g || g.je === "Stück") return; var y = g.c * it.gramm / 1000; if (c == null || y < c) c = y; }); return c; }
  /** Kosten eines Rezepts je Portion; null, wenn weniger als 80 % der abwiegbaren Zutaten einen Preis haben */
  function rezept(zutaten, portionen, je) {
    var von = 0, mit = 0, c = 0; zutaten.forEach(function (it) { if (!pos(it.gramm) || it.gramm < 5) return; von++; var x = anteil(it, je); if (x != null) { mit++; c += x; } });
    return von < 3 || mit < von * 0.8 || !pos(portionen) ? null : { cent: Math.round(c / portionen), mit: mit, von: von };
  }
  var api = { VERSION: "0.1.0", pruefen: pruefen, merken: merken, quellen: quellen, ausBon: ausBon, listeLesen: listeLesen, guenstiger: guenstiger, nachZutat: nachZutat, anteil: anteil, rezept: rezept, grund: grund, ladenName: ladenName, NAMEN: NAMEN, monat: monat };
  if (knoten) module.exports = api; root.PreiseKern = api;
})(typeof self !== "undefined" ? self : this);
