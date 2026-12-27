/*
 * Kombüse – Sparen-Kern (27.12.2026)
 * Rechnet aus Einkaufsliste und Preisen je Laden: Was kostet der Einkauf wo, was bringt ein zweiter Laden, wohin lohnt es sich?
 * Reine Funktionen: kein Netz, keine Oberfläche, keine Sätze (nur Kennwörter und Zahlen, die Texte schreibt die App).
 * Alle Beträge sind ganze Cent. Grundsatz: lieber „zu knapp“ oder „zu wenig Preise“ als eine erfundene Ersparnis.
 */
(function (root) {
  "use strict";
  var A = typeof module !== "undefined" && module.exports ? require("./angebote-kern.js") : root.AngeboteKern;
  var VERSION = "0.1.1", TAG = 86400000;
  // Gesetzte Werte (nicht gemessen), hier an einer Stelle zum Ändern
  var STANDARD = {
    toleranz: 0.05,        // 510 g Bedarf dürfen aus einer 500-g-Packung kommen
    mindestAbdeckung: 0.5, // unter der Hälfte echter Preise gibt es keine Empfehlung
    kleinCent: 50,         // Unterschiede darunter gelten als „zu knapp“
    luecke: 0.2,           // was in einem Laden keinen Preis hat, könnte dort um so viel teurer sein als im anderen; „billiger“ heißt es nur, wenn die Ersparnis das trägt
    egalHoechstens: 5,     // „egal“ rechnet bis fünf Läden
    laedenHoechstens: 30, listeHoechstens: 300
  };
  // Alter eines eigenen Preises in Tagen → Spanne in Prozent. Bis 14 Tage gilt er als sicher, ab einem Jahr nur noch als Schätzung, nach zwei Jahren gar nicht mehr.
  var ALTER = [[14, 0], [60, 5], [120, 10], [240, 15], [365, 20], [730, 30]];

  // ------------------------------------------------------------------ Hilfen
  function ganz(x) { return typeof x === "number" && isFinite(x) && Math.floor(x) === x; }
  function pos(x) { return typeof x === "number" && isFinite(x) && x > 0; }
  function hat(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function liste(x) { return Array.isArray(x) ? x : []; }
  /** Euro (Zahl oder „1,99“) → ganze Cent oder null */
  function cent(x) {
    if (typeof x === "string") { if (!/^\s*\d{1,5}([.,]\d{1,2})?\s*(€|eur)?\s*$/i.test(x)) return null; x = parseFloat(x.replace(",", ".")); }
    return typeof x === "number" && isFinite(x) && x >= 0 ? Math.round(x * 100 + 1e-6) : null;
  }
  /** „2026-12-24“ → Tageszahl, sonst null. Rechnet ohne Uhrzeit und Zeitzone, der 31.2. fällt durch. */
  function tagNr(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof s === "string" ? s : ""); if (!m) return null;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]); return tagText(t / TAG) === s ? t / TAG : null;
  }
  function tagText(n) { return new Date(n * TAG).toISOString().slice(0, 10); }
  function heuteText(h) {
    if (tagNr(h) != null) return h; var d = h instanceof Date && isFinite(h) ? h : new Date(), z = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
  }
  var GLEICHER_LADEN = { aldinord: "aldi", aldisud: "aldi", aldisued: "aldi", nettomarkendiscount: "netto", edekacenter: "edeka", ecenter: "edeka", eneukauf: "edeka", mullerdrogerie: "mueller", muller: "mueller", dennsbiomarkt: "denns", dmdrogeriemarkt: "dm", rewecenter: "rewe", kplusk: "kk" };
  /** Ladenname → Kennung wie in daten/laeden-de.json („ALDI Nord“ → „aldi“, „Müller“ → „mueller“) */
  function ladenId(s) {
    var t = String(s == null ? "" : s).slice(0, 60).toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss").replace(/[^a-z0-9*]/g, "");
    return hat(GLEICHER_LADEN, t) ? GLEICHER_LADEN[t] : t;
  }

  // ------------------------------------------------------------------ Einkaufsliste → Bedarf
  var BIO = /(^|[^a-zäöüß])bio([^a-zäöüß]|$)/i;
  // Teile eines Stücks: „2 Knoblauchzehen“ sind nicht zwei Knollen
  var TEIL = /zehe|scheibe|prise|blatt|blätter|zweig|stängel|spritzer|handvoll|tasse|becher|msp|messerspitze|schuss|tropfen|\bcm\b|\bel\b|\btl\b/i;
  /** Eine Zeile: { key, menge, einheit, name, marke, vk } oder direkt eine Zeile aus K.shoppingList. Ohne brauchbare Menge: offen (dann eine Packung). */
  function posten(it) {
    if (!it || typeof it !== "object") return null;
    var key = String(it.key || it.name || "").replace(/@.*$/, "").trim().toLowerCase().slice(0, 80); if (!key) return null;
    var p = { key: key, vk: String(it.vk || it.vorratKey || "").toLowerCase() || null, name: String(it.name || it.key).slice(0, 80), bio: BIO.test(String(it.name || "")), marke: it.marke ? String(it.marke).slice(0, 40) : "", g: null, ml: null, stk: null, teil: false,
      dichte: pos(it.dichte) ? it.dichte : /öl$/.test(key) ? 0.92 : 1 };
    if (it.einheit) {
      var m = pos(it.menge) ? it.menge : null, e = String(it.einheit).toLowerCase();
      if (m) { if (e === "g" || e === "ml") p[e] = m; else if (e === "kg") p.g = m * 1000; else if (e === "l") p.ml = m * 1000; else if (e === "cl") p.ml = m * 10; else if (/^(stk|stück|bund|dose|glas|packung|kopf|x)$/.test(e)) p.stk = m; else if (TEIL.test(e)) p.teil = true; }
      if (p.stk && pos(it.gramm)) p.g = it.gramm;
    } else {
      p.g = pos(it.gramm) ? it.gramm : pos(it.grams) ? it.grams : null;
      var t = String(it.text || ""); p.teil = TEIL.test(t);
      if (!p.teil && t) { var b = A.bedarf({ text: t }); if (pos(b.stk)) p.stk = b.stk; }
    }
    p.offen = !p.g && !p.ml && !p.stk;
    return p;
  }

  // ------------------------------------------------------------------ Preise
  /** Spanne in Prozent für einen eigenen Preis, null = zu alt */
  function spanne(tage) { if (tage < 0) return null; for (var i = 0; i < ALTER.length; i++) if (tage <= ALTER[i][0]) return ALTER[i][1]; return null; }
  function packungOk(p) {
    if (!p || typeof p !== "object") return null; if (p.lose === true) return { lose: true };
    var e = ["g", "ml", "stk"].filter(function (k) { return pos(p[k]) && p[k] >= (k === "stk" ? 1 : 0.1) && p[k] <= 50000; }); if (e.length !== 1) return null;
    var o = {}; o[e[0]] = p[e[0]]; return o;
  }
  // Dosen: Rezepte rechnen Bohnen, Linsen und Mais abgetropft, auf dem Etikett steht das Füllgewicht (Regel wie im Vorrat-Kern: 400 g → 240 g)
  function abtropf(key, name, p) {
    if (!p || !p.g || !/(kichererbse|bohne|bohnen|linse|mais)$/.test(key) || /getrocknet|trocken|tiefgekühlt|(^|\s)tk(\s|$)/i.test(name || "") || /^(rote|gelbe|beluga|berg|teller)\s?linse$|^(grüne|breite|busch|stangen|prinzess)\s?bohnen?$/.test(key)) return p; // rote Linsen und grüne Bohnen sind keine Dose
    return p.g >= 350 && p.g <= 450 ? { g: 240 } : p.g >= 780 && p.g <= 850 ? { g: 480 } : p;
  }
  /**
   * Preisquelle prüfen und vereinheitlichen. art: "angebot" (von, bis) | "eigen" (datum) | "schaetzung" (vonCent, bisCent)
   * { laden, key?, name, marke, art, preisCent, packung: {g|ml|stk|lose}, von, bis, datum, karte: ""|"karte"|"app"|"coupon", mehrkauf: { nimm, gesamtCent, ab } }
   * → { q } oder { weg: Grund }
   */
  function quelle(r, heute) {
    if (!r || typeof r !== "object") return { weg: "unlesbar" };
    var q = { laden: r.laden === "*" ? "*" : ladenId(r.laden), key: r.key ? String(r.key).toLowerCase() : null, name: String(r.name || r.key || "").slice(0, 120), marke: String(r.marke || "").slice(0, 60), art: r.art, packung: packungOk(r.packung), karte: /^(karte|app|coupon)$/.test(r.karte) ? r.karte : "", von: null, bis: null, datum: null, mehrkauf: null, vonCent: null, bisCent: null };
    if (!q.laden || !q.name) return { weg: "unlesbar" };
    var c = r.preisCent; if (c != null && !(ganz(c) && c > 0 && c <= 100000)) return { weg: "preis" };
    if (r.art === "schaetzung") {
      var a = r.vonCent != null ? r.vonCent : c, b = r.bisCent != null ? r.bisCent : c;
      if (!(ganz(a) && ganz(b) && a > 0 && b >= a && b <= 100000)) return { weg: "preis" }; q.vonCent = a; q.bisCent = b; return { q: q };
    }
    if (r.art === "angebot") {
      var v = tagNr(r.von), e = tagNr(r.bis); if (e == null || (r.von && v == null) || (v != null && v > e)) return { weg: "ohne-datum" };
      q.von = r.von || null; q.bis = r.bis; if (e < heute) return { weg: "abgelaufen" }; if (v != null && v > heute) q.bald = true;
      var mk = r.mehrkauf; if (mk) { if (!(ganz(mk.nimm) && mk.nimm >= 2 && mk.nimm <= 24 && ganz(mk.gesamtCent) && mk.gesamtCent > 0 && mk.gesamtCent <= 100000)) return { weg: "mehrkauf" }; q.mehrkauf = { nimm: mk.nimm, gesamtCent: mk.gesamtCent, ab: mk.ab === true }; }
      if (c == null && !q.mehrkauf) return { weg: "preis" }; q.vonCent = q.bisCent = c == null ? null : c; return { q: q };
    }
    if (r.art === "eigen") {
      var d = tagNr(r.datum); if (d == null) return { weg: "ohne-datum" }; if (c == null) return { weg: "preis" };
      var alt = heute - d, s = spanne(alt); if (s == null) return { weg: alt < 0 ? "zukunft" : "zu-alt" };
      if (r.unsicher) s = Math.max(s, 15); q.datum = r.datum; q.alter = alt; if (alt > 365) q.art = "schaetzung";
      q.vonCent = Math.max(1, Math.round(c * (100 - s) / 100)); q.bisCent = Math.round(c * (100 + s) / 100); return { q: q };
    }
    return { weg: "unlesbar" };
  }
  /** Preis für n Packungen mit Mehrkauf; null, wenn n so nicht zu haben ist */
  function preisFuer(n, einzeln, mk) {
    if (!mk || n < mk.nimm) return einzeln == null ? null : n * einzeln;
    if (mk.ab) return Math.min(Math.round(n * mk.gesamtCent / mk.nimm), einzeln == null ? Infinity : n * einzeln);
    var gr = Math.floor(n / mk.nimm), r = n % mk.nimm; if (einzeln == null) return r ? null : gr * mk.gesamtCent;
    return Math.min(gr * mk.gesamtCent + r * einzeln, n * einzeln);
  }
  /** Bedarf p mit Quelle q bezahlen → { n, vonCent, bisCent, cent, rest, … } oder { grund }. Immer ganze Packungen, außer bei loser Ware. */
  function bezahlen(p, q, tol) {
    var k = abtropf(p.key, q.name, q.packung), n = 1, rest = null, einheit = null, brauch = null, groesse = null;
    if (tol == null) tol = STANDARD.toleranz;
    if (k && k.lose) {
      brauch = p.g || p.ml; if (!brauch) return { grund: p.offen ? "menge-offen" : "einheit" }; if (q.vonCent == null) return { grund: "nur-im-mehrkauf" };
      return fertig(function (c) { return Math.max(1, Math.round(c * brauch / 1000)); }, { n: null, lose: true, einheit: "g", rest: 0, grundVon: q.vonCent, grundBis: q.bisCent, je: "kg" });
    }
    if (k) { einheit = k.g ? "g" : k.ml ? "ml" : "stk"; groesse = k[einheit]; }
    if (!p.offen) {
      if (!k) return { grund: "packung-fehlt" };
      if (einheit === "g") brauch = p.g || (p.ml ? p.ml * p.dichte : null);
      else if (einheit === "ml") brauch = p.ml || (p.g ? p.g / p.dichte : null);
      else brauch = p.stk || (p.teil ? 1 : null);
      if (!brauch) return { grund: "einheit" };
      n = Math.max(1, Math.ceil(brauch * (1 - (einheit === "stk" ? 0 : tol)) / groesse - 1e-9)); if (n > 500) return { grund: "einheit" }; rest = Math.max(0, Math.round((n * groesse - brauch) * 10) / 10);
    }
    var je = einheit === "stk" ? 1 : 1000;
    return fertig(function (c) { return preisFuer(n, c, q.mehrkauf); }, { n: n, lose: false, einheit: einheit, groesse: groesse, rest: rest, offen: p.offen, je: einheit === "g" ? "kg" : einheit === "ml" ? "l" : einheit ? "Stück" : null,
      mehrkauf: !!(q.mehrkauf && n >= q.mehrkauf.nimm), jeMal: groesse ? je / (groesse * n) : null });
    function fertig(f, o) {
      var a = f(q.vonCent), b = f(q.bisCent); if (a == null || b == null) return { grund: "nur-im-mehrkauf" };
      o.vonCent = a; o.bisCent = b; o.cent = Math.round((a + b) / 2);
      o.grundCent = o.lose ? Math.round((o.grundVon + o.grundBis) / 2) : o.jeMal ? Math.round(o.cent * o.jeMal) : null; delete o.jeMal; delete o.grundVon; delete o.grundBis; return o;
    }
  }

  // ------------------------------------------------------------------ Rechnen
  function kombis(n, k) { var o = [], c = []; (function rek(a) { if (c.length === k) { o.push(c.slice()); return; } for (var i = a; i <= n - (k - c.length); i++) { c.push(i); rek(i + 1); c.pop(); } })(0); return o; }
  /** Kilometer für eine Runde. Ohne Wege zwischen den Läden gilt vorsichtig: jeder Laden einzeln hin und zurück. */
  function strecke(S, L, wege) {
    var km = S.map(function (i) { return L[i].km; }); if (km.some(function (x) { return x == null; })) return { km: null, genau: false };
    var zu = function (a, b) { var x = wege && (wege[L[a].id + "|" + L[b].id] != null ? wege[L[a].id + "|" + L[b].id] : wege[L[b].id + "|" + L[a].id]); return typeof x === "number" && x >= 0 ? x : null; };
    if (S.length > 1 && S.length <= 5 && wege) {
      var best = Infinity; (function rek(da, offen, l) { if (!offen.length) { best = Math.min(best, l + L[da].km); return; } offen.forEach(function (x, i) { var w = da == null ? L[x].km : zu(da, x); if (w != null) rek(x, offen.slice(0, i).concat(offen.slice(i + 1)), l + w); }); })(null, S, 0);
      if (best < Infinity) return { km: best, genau: true };
    }
    return { km: km.reduce(function (a, b) { return a + 2 * b; }, 0), genau: S.length === 1 };
  }

  /**
   * Der ganze Vergleich. e = { liste, preise, laeden: [{ id, name, km }], lieblingsladen, hoechstens: 1|2|3|"egal", nur: [ids], centProKm, mindestJeLaden (Cent),
   *   wege: { "rewe|lidl": km }, karten: [ids], sorteEgal, marken: { key: Marke }, heute: "JJJJ-MM-TT", toleranz, mindestAbdeckung, kleinCent }
   */
  function vergleichen(e) {
    e = e || {}; var heute = heuteText(e.heute), h = tagNr(heute), o = {}, k; for (k in STANDARD) o[k] = typeof e[k] === "number" && isFinite(e[k]) && e[k] >= 0 ? e[k] : STANDARD[k];
    var mindest = ganz(e.mindestJeLaden) && e.mindestJeLaden > 0 ? e.mindestJeLaden : 0, proKm = pos(e.centProKm) ? e.centProKm : 0, karten = liste(e.karten).map(ladenId), verworfen = {}, lieb = e.lieblingsladen ? ladenId(e.lieblingsladen) : null;
    // Einkaufsliste: nur, was fehlt
    var P = liste(e.liste).filter(function (it) { return it && !it.have; }).slice(0, STANDARD.listeHoechstens).map(posten).filter(Boolean);
    if (e.marken) P.forEach(function (p) { if (hat(e.marken, p.key) && e.marken[p.key]) p.marke = String(e.marken[p.key]).slice(0, 40); });
    var Q = []; liste(e.preise).forEach(function (r) { var x = quelle(r, h); if (x.q) Q.push(x.q); else verworfen[x.weg] = (verworfen[x.weg] || 0) + 1; });
    // Eigene Preise derselben Zutat und Größe im selben Laden: dieselbe Ware nur mit dem neuesten Preis, andere Ware nur, wenn der Bon höchstens 60 Tage älter ist als der neueste
    var neu = Object.create(null), marke1 = function (q) { return q.laden + "|" + (q.key || "") + "|" + JSON.stringify(q.packung); };
    Q.forEach(function (q) { if (q.alter == null) return; [marke1(q), marke1(q) + "|" + q.name].forEach(function (m) { if (!(m in neu) || q.alter < neu[m]) neu[m] = q.alter; }); });
    Q = Q.filter(function (q) { if (q.alter == null || (q.alter === neu[marke1(q) + "|" + q.name] && q.alter <= neu[marke1(q)] + 60)) return true; verworfen["ueberholt"] = (verworfen["ueberholt"] || 0) + 1; return false; });
    // Läden: angegebene (je Kette der nächste), sonst alle mit Preisen
    var L = [], idx = Object.create(null);
    liste(e.laeden).forEach(function (l) {
      var id = ladenId(l && (l.id || l.kette || l.name)); if (!id || id === "*") return; var km = typeof l.km === "number" && l.km >= 0 && isFinite(l.km) ? l.km : null;
      if (id in idx) { if (km != null && (L[idx[id]].km == null || km < L[idx[id]].km)) L[idx[id]].km = km; return; } if (L.length >= STANDARD.laedenHoechstens) return;
      idx[id] = L.length; L.push({ id: id, name: String(l.name || l.id).slice(0, 60), km: km });
    });
    if (!L.length) Q.forEach(function (q) { if (q.laden !== "*" && !(q.laden in idx) && L.length < STANDARD.laedenHoechstens) { idx[q.laden] = L.length; L.push({ id: q.laden, name: q.laden, km: null }); } });
    if (lieb && !(lieb in idx)) { idx[lieb] = L.length; L.push({ id: lieb, name: String(e.lieblingsladen).slice(0, 60), km: null }); }

    // Zellen: günstigste brauchbare Quelle je Artikel und Laden
    Q.forEach(function (q) { if (!q.key) q.such = A.suchtext(q); });
    var Z = P.map(function (p) {
      var z = { p: p, je: L.map(function () { return null; }), gruende: L.map(function () { return "kein-preis"; }), vielleicht: [], bald: [], mitKarte: [] }, vor = A.vorab(p.key), marke = p.marke.toLowerCase();
      Q.forEach(function (q) {
        if (q.laden !== "*" && !(q.laden in idx)) return; var art = "ja";
        if (q.key) { if (q.key !== p.key && q.key !== p.vk) return; } else { if (!vor(q.such)) return; var t = A.passt(p.key, q); art = t.passt; if (art === "vielleicht" && e.sorteEgal && t.grund === "Angebot ist eine bestimmte Sorte") art = "ja"; if (art === "nein") return; }
        if (p.bio && !BIO.test(q.name) && q.art !== "schaetzung" && !e.sorteEgal) art = "vielleicht"; // Bio gewünscht, Bio steht nicht dabei
        var ziele = q.laden === "*" ? L.map(function (_, i) { return i; }) : [idx[q.laden]], falscheMarke = marke && (q.name + " " + q.marke).toLowerCase().indexOf(marke) === -1;
        var b = falscheMarke ? { grund: "marke" } : bezahlen(p, q, o.toleranz);
        ziele.forEach(function (i) {
          if (b.grund) { if (art === "ja" && !q.bald) z.gruende[i] = b.grund; return; }
          var c = { laden: L[i].id, l: i, q: q, b: b, vonCent: b.vonCent, bisCent: b.bisCent, cent: b.cent, echt: q.art !== "schaetzung", sicher: q.art !== "schaetzung" && b.vonCent === b.bisCent };
          if (art === "vielleicht") { z.vielleicht.push(c); return; } if (q.bald) { z.bald.push(c); return; }
          if (q.karte && karten.indexOf(L[i].id) === -1) { z.mitKarte.push(c); return; }
          if (!z.je[i] || besser(c, z.je[i])) z.je[i] = c;
        });
      });
      z.ersatz = z.je.reduce(function (m, c) { return c ? Math.max(m, c.bisCent) : m; }, 0);
      return z;
    });
    function besser(a, b) { // echter Preis vor Schätzung, sonst billiger; bei Gleichstand sicherer, dann weniger Rest
      if (a.echt !== b.echt) return a.echt;
      if (a.cent !== b.cent) return a.cent < b.cent; if (a.sicher !== b.sicher) return a.sicher; return (a.b.rest || 0) < (b.b.rest || 0);
    }

    // Ladenweg unbekannt: beim Sortieren so weit wie der weiteste bekannte, damit ein fehlender Weg nie ein Vorteil ist
    var weitester = L.reduce(function (m, l) { return Math.max(m, l.km || 0); }, 0), wegMerk = Object.create(null);
    function wegZiel(S) { var k = S.join(); if (k in wegMerk) return wegMerk[k]; if (!proKm) return wegMerk[k] = 0; var w = strecke(S, L, e.wege); return wegMerk[k] = Math.round((w.km == null ? S.reduce(function (a, i) { return a + 2 * (L[i].km == null ? weitester : L[i].km); }, 0) : w.km) * proKm); }
    // Eine Auswahl von Läden: jeder Artikel dort, wo er am wenigsten kostet
    function wahl(S) {
      var w = { S: S, zellen: [], fehlt: [], cent: 0, vonCent: 0, bisCent: 0, sicherCent: 0, geschaetztCent: 0, echt: 0, mitPreis: 0, hvon: 0, hbis: 0, ohne: 0, voll: 0, ziel: 0 }, nutzt = {};
      Z.forEach(function (z, i) {
        var c = null; S.forEach(function (l) { var x = z.je[l]; if (x && (!c || x.cent < c.cent)) c = x; }); w.zellen.push(c);
        if (c) { w.cent += c.cent; w.vonCent += c.vonCent; w.bisCent += c.bisCent; w[c.sicher ? "sicherCent" : "geschaetztCent"] += c.cent; w.mitPreis++; if (c.echt) w.echt++; nutzt[c.l] = (nutzt[c.l] || 0) + 1; w.ziel += c.cent; return; }
        w.fehlt.push({ i: i, grund: S.map(function (l) { return z.gruende[l]; }).filter(function (g) { return g !== "kein-preis"; })[0] || "kein-preis" }); w.ziel += z.ersatz;
        var da = z.je.filter(Boolean); if (!da.length) { w.ohne++; return; } w.voll++;
        w.hvon += Math.min.apply(null, da.map(function (x) { return x.vonCent; })); w.hbis += Math.max.apply(null, da.map(function (x) { return x.bisCent; }));
      });
      var s = strecke(S, L, e.wege); w.km = s.km; w.kmGenau = s.genau; w.wegCent = s.km == null ? 0 : Math.round(s.km * proKm); w.ziel += wegZiel(S) + mindest * (S.length - 1); w.nutzt = nutzt; return w;
    }
    function zielSchnell(S) { var s = 0; for (var i = 0; i < Z.length; i++) { var m = Infinity, je = Z[i].je; for (var j = 0; j < S.length; j++) { var c = je[S[j]]; if (c && c.cent < m) m = c.cent; } s += m === Infinity ? Z[i].ersatz : m; } return s + wegZiel(S) + mindest * (S.length - 1); }
    /** a gegen b, nur über Artikel mit vergleichbarem Preis in beiden. Minus = a ist billiger. extra = was a mindestens zusätzlich bringen muss */
    function gegen(a, b, extra) {
      var d = { vonCent: 0, bisCent: 0, cent: 0, gemeinsam: 0, echt: 0, nurHier: [], nurDort: [], andereMenge: [], bioUngleich: [], lueckeCent: 0 }, dort = 0, hier = 0;
      Z.forEach(function (z, i) {
        var x = a.zellen[i], y = b.zellen[i]; if (!x && !y) return; if (!y) { hier += x.bisCent; d.nurHier.push(z.p.key); return; } if (!x) { dort += y.bisCent; d.nurDort.push(z.p.key); return; }
        if (x.q !== y.q && x.b.offen) { var g = x.b.groesse, f = y.b.groesse; if (!g || !f || x.b.einheit !== y.b.einheit || Math.max(g, f) / Math.min(g, f) > 1.25) { d.andereMenge.push(z.p.key); return; } }
        d.gemeinsam++; if (x.echt && y.echt) d.echt++; if (x === y || x.q === y.q) return; // dieselbe Quelle hebt sich auf
        if (BIO.test(x.q.name) !== BIO.test(y.q.name)) d.bioUngleich.push(z.p.key);
        d.vonCent += x.vonCent - y.bisCent; d.bisCent += x.bisCent - y.vonCent; d.cent += x.cent - y.cent;
      });
      d.lueckeCent = Math.round(dort * o.luecke); hier = Math.round(hier * o.luecke);
      var fehltWeg = proKm > 0 && (a.km == null || b.km == null), w = fehltWeg ? 0 : a.wegCent - b.wegCent; d.wegCent = w; if (fehltWeg) d.wegUnbekannt = true; d.vonCent += w; d.bisCent += w; d.cent += w; var gr = Math.max(1, o.kleinCent, extra || 0);
      d.urteil = a === b ? "selbst" : !d.gemeinsam || d.echt < o.mindestAbdeckung * Z.length ? "zu-wenig-preise" : d.bisCent + d.lueckeCent <= -gr ? "billiger" : d.vonCent - hier >= Math.max(1, o.kleinCent) ? "teurer" : "zu-knapp";
      return d;
    }

    var einzeln = L.map(function (_, i) { return wahl([i]); }), brauchbar = L.map(function (_, i) { return i; }).filter(function (i) { return einzeln[i].mitPreis; }), lw = lieb ? einzeln[idx[lieb]] : null;
    var max = e.hoechstens === "egal" ? o.egalHoechstens : ganz(e.hoechstens) && e.hoechstens >= 1 ? Math.min(e.hoechstens, o.egalHoechstens) : 2, beste = [];
    for (var n = 1; n <= Math.max(3, max) && n <= brauchbar.length; n++) {
      if (n > 3 && brauchbar.length > 16) break; // darüber wären es zu viele Kombinationen
      var S = null, z0 = Infinity; kombis(brauchbar.length, n).forEach(function (c) { var s = c.map(function (i) { return brauchbar[i]; }), z = zielSchnell(s); if (z < z0 || (z === z0 && lieb && s.indexOf(idx[lieb]) !== -1 && S.indexOf(idx[lieb]) === -1)) { z0 = z; S = s; } });
      beste.push(n === 1 ? einzeln[S[0]] : wahl(S));
    }
    var zusatz = beste.slice(1).map(function (b, i) { var d = gegen(b, beste[i], mindest); return { laeden: i + 2, bringtCent: -d.cent, bringtVonCent: -d.bisCent, bringtBisCent: -d.vonCent, neuMitPreis: b.mitPreis - beste[i].mitPreis, lohnt: d.urteil === "billiger", urteil: d.urteil, neu: ids(b.S.filter(function (x) { return beste[i].S.indexOf(x) === -1; })), stattdessenOhne: ids(beste[i].S.filter(function (x) { return b.S.indexOf(x) === -1; })) }; });
    function ids(s) { return s.map(function (i) { return L[i].id; }); }

    // ---------------------------------------------------------------- Empfehlung
    function empfehlen() {
      var r = { status: "", laeden: [], gleichauf: [], nichtVergleichbar: [], fastGleich: [], begruendung: [] }, genug = function (w) { return w.echt >= o.mindestAbdeckung * Z.length; };
      if (!Z.length) { r.status = "liste-leer"; return r; }
      var kand = brauchbar.map(function (i) { return einzeln[i]; }).filter(genug).sort(function (a, b) { return a.ziel - b.ziel || (b === lw) - (a === lw); });
      if (!kand.length) { r.status = "zu-wenig-preise"; r.begruendung.push({ code: "abdeckung", artikel: beste[0] ? beste[0].echt : 0, von: Z.length }); return r; }
      // Ausgangspunkt: der erste Laden, gegen den kein anderer sicher billiger ist (die Auffüllung mit fremden Preisen kann die Reihenfolge verzerren)
      var b1 = kand.filter(function (a) { return !kand.some(function (b) { return b !== a && gegen(b, a).urteil === "billiger"; }); })[0] || kand[0], stand = b1, d;
      if (lw && lw !== b1 && gegen(b1, lw).urteil === "zu-wenig-preise") { r.status = "lieblingsladen-ohne-preise"; r.begruendung.push({ code: "abdeckung", laden: lieb, artikel: lw.echt, von: Z.length }); return r; }
      var andere = brauchbar.map(function (i) { return einzeln[i]; }).filter(function (w) { return w !== b1; }), klar = [];
      andere.forEach(function (w) { d = gegen(b1, w); if (d.urteil === "billiger") klar.push({ w: w, d: d }); else if (d.urteil === "zu-wenig-preise") r.nichtVergleichbar.push(L[w.S[0]].id); else r.gleichauf.push(L[w.S[0]].id); });
      if (!klar.length && !r.gleichauf.length) { r.status = "nur-ein-laden"; r.begruendung.push({ code: "abdeckung", laden: L[b1.S[0]].id, artikel: b1.echt, von: Z.length }); return r; }
      // Mehrere Läden: die billigste Aufteilung kann auf Schätzungen beruhen. Darum der Reihe nach die erste, die gegen jeden einzelnen Laden sicher besser ist
      for (var m = 2; m <= max && m <= beste.length; m++) {
        var beste40 = kombis(brauchbar.length, m).map(function (c) { var s = c.map(function (i) { return brauchbar[i]; }); return { s: s, z: zielSchnell(s) }; }).sort(function (a, b) { return a.z - b.z; }).slice(0, 40);
        for (var t = 0; t < beste40.length; t++) {
          var b = wahl(beste40[t].s); if (!genug(b) || Object.keys(b.nutzt).length < m) continue;
          var gut = [b1].concat(andere).every(function (w) { return r.nichtVergleichbar.indexOf(L[w.S[0]].id) !== -1 || gegen(b, w, mindest * (m - 1)).urteil === "billiger"; });
          if (gut && (stand === b1 || gegen(b, stand, mindest * (m - stand.S.length)).urteil === "billiger")) { stand = b; break; }
        }
      }
      var mehrere = stand !== b1; if (mehrere) r.gleichauf = [];
      r.status = r.gleichauf.length ? "zu-knapp" : "empfehlung";
      if (r.status === "zu-knapp") { r.gleichauf.unshift(L[b1.S[0]].id); r.lieblingsladenReicht = !!lieb && r.gleichauf.indexOf(lieb) !== -1; r.gleichauf.slice(1).forEach(function (id) { d = gegen(b1, einzeln[idx[id]]); r.begruendung.push({ code: "zu-knapp", laden: L[b1.S[0]].id, gegen: id, vonCent: d.vonCent, bisCent: d.bisCent, artikel: d.gemeinsam, lueckeCent: d.lueckeCent }); }); return r; }
      r.laeden = ids(stand.S); r.korb = aus(stand);
      if (mehrere) { d = gegen(stand, b1); r.begruendung.push({ code: "mehrere-laeden-lohnen", gegen: L[b1.S[0]].id, vonCent: d.vonCent, bisCent: d.bisCent, cent: d.cent, artikel: d.gemeinsam });
        kombis(brauchbar.length, stand.S.length).slice(0, 5000).forEach(function (c) { var s = c.map(function (i) { return brauchbar[i]; }); if (Math.abs(zielSchnell(s) - stand.ziel) < o.kleinCent && ids(s).join() !== r.laeden.join()) r.fastGleich.push(ids(s)); }); r.fastGleich = r.fastGleich.slice(0, 5); }
      else klar.sort(function (a, b) { return b.d.cent - a.d.cent; }).slice(0, 1).forEach(function (x) { r.begruendung.push({ code: "billiger-als-naechster", gegen: L[x.w.S[0]].id, vonCent: x.d.vonCent, bisCent: x.d.bisCent, cent: x.d.cent, artikel: x.d.gemeinsam }); });
      if (lw && lw !== stand) { d = gegen(stand, lw); r.begruendung.push({ code: "gegen-lieblingsladen", gegen: lieb, vonCent: d.vonCent, bisCent: d.bisCent, cent: d.cent, artikel: d.gemeinsam }); }
      r.begruendung.push({ code: "abdeckung", artikel: stand.echt, von: Z.length }); if (stand.km != null) r.begruendung.push({ code: "weg", km: stand.km, cent: stand.wegCent, genau: stand.kmGenau });
      return r;
    }

    // ---------------------------------------------------------------- Vor- und Nachteile je Laden
    function eigenschaften(i) {
      var w = einzeln[i], plus = [], minus = [], add = function (l, code, wert) { var x = { code: code }; if (wert != null) x.wert = wert; l.push(x); }, z = function (f) { return w.zellen.filter(function (c) { return c && f(c); }).length; };
      if (L[i].id === lieb) add(plus, "lieblingsladen");
      if (w.mitPreis) {
        var u = brauchbar.filter(function (j) { return j !== i; }).map(function (j) { return gegen(w, einzeln[j]).urteil; }).filter(function (x) { return x !== "zu-wenig-preise"; });
        if (u.length && u.every(function (x) { return x === "billiger"; })) add(plus, "billigster-korb", u.length); if (u.length && u.every(function (x) { return x === "teurer"; })) add(minus, "teuerster-korb", u.length);
        var g = Z.filter(function (y) { var c = y.je[i], a = y.je.filter(function (x) { return x && x.l !== i; }); return c && a.length && a.every(function (x) { return c.bisCent < x.vonCent; }); }).length; if (g) add(plus, "guenstigste-artikel", g);
        var an = z(function (c) { return c.q.art === "angebot"; }); if (an) add(plus, "angebote", an); if (w.echt === Z.length) add(plus, "alle-mit-preis");
      }
      var ks = L.map(function (l) { return l.km; }).filter(function (x) { return x != null; }), nah = ks.length > 1 ? Math.min.apply(null, ks) : null;
      if (nah != null && L[i].km === nah) add(plus, "naechster", nah); else if (nah != null && L[i].km != null && L[i].km >= 3 && L[i].km >= 2 * nah) add(minus, "weit", L[i].km);
      if (w.echt < Z.length) add(minus, "ohne-preis", Z.length - w.echt); var gs = z(function (c) { return c.echt && !c.sicher; }); if (gs) add(minus, "aeltere-preise", gs);
      var ka = z(function (c) { return !!c.q.karte; }), kn = Z.filter(function (y) { return y.mitKarte.some(function (c) { return c.l === i && (!y.je[i] || c.cent < y.je[i].cent); }); }).length; if (ka) add(minus, "karte-gebraucht", ka); if (kn) add(minus, "guenstiger-nur-mit-karte", kn);
      return { vorteile: plus, nachteile: minus };
    }

    // ---------------------------------------------------------------- Ausgabe
    function zelle(c) {
      var x = { laden: c.laden, cent: c.cent, vonCent: c.vonCent, bisCent: c.bisCent, art: c.q.art, sicher: c.sicher, produkt: c.q.name, packungen: c.b.n, groesse: c.b.groesse || null, einheit: c.b.einheit, rest: c.b.rest, grundCent: c.b.grundCent, je: c.b.je };
      if (c.q.bis) { x.von = c.q.von; x.bis = c.q.bis; } if (c.q.datum) x.datum = c.q.datum; if (c.q.karte) x.karte = c.q.karte; if (c.b.mehrkauf) x.mehrkauf = c.q.mehrkauf.nimm; if (c.b.offen) x.mengeOffen = true; return x;
    }
    function aus(w) {
      var r = { laeden: ids(w.S), cent: w.cent, vonCent: w.vonCent, bisCent: w.bisCent, sicherCent: w.sicherCent, geschaetztCent: w.geschaetztCent, abdeckung: { echt: w.echt, mitPreis: w.mitPreis, von: Z.length },
        fehlt: w.fehlt.map(function (f) { return { key: Z[f.i].p.key, name: Z[f.i].p.name, grund: f.grund }; }), km: w.km, kmGenau: w.kmGenau, wegCent: w.wegCent,
        // ganzer Korb: Fehlendes mit der Preisspanne der anderen Läden aufgefüllt, nie als Summe zeigen, nur als „etwa von–bis“
        hochgerechnet: { vonCent: w.vonCent + w.hvon, bisCent: w.bisCent + w.hbis, aufgefuellt: w.voll, ohneJedenPreis: w.ohne },
        wo: Z.map(function (z, i) { return w.zellen[i] ? { key: z.p.key, laden: w.zellen[i].laden, cent: w.zellen[i].cent } : null; }).filter(Boolean) };
      if (lw) r.gegenLieblingsladen = gegen(w, lw); return r;
    }
    var nur = liste(e.nur).map(ladenId).filter(function (x, i, l) { return x in idx && l.indexOf(x) === i; });
    return {
      version: VERSION, heute: heute, artikel: Z.length, lieblingsladen: lieb, verworfen: verworfen,
      jeLaden: L.map(function (l, i) { var r = aus(einzeln[i]), v = eigenschaften(i); r.laden = l.id; r.name = l.name; r.vorteile = v.vorteile; r.nachteile = v.nachteile; return r; }),
      aufteilung: beste.map(aus), zusatz: zusatz, gewaehlt: nur.length ? aus(wahl(nur.map(function (x) { return idx[x]; }))) : null, empfehlung: empfehlen(),
      zeilen: Z.map(function (z) {
        var da = z.je.filter(Boolean).sort(function (a, b) { return a.cent - b.cent; }), kurz = function (l) { return l.sort(function (a, b) { return a.cent - b.cent; }).slice(0, 6).map(zelle); };
        return { key: z.p.key, name: z.p.name, preise: da.map(zelle), vielleicht: kurz(z.vielleicht), bald: kurz(z.bald), mitKarte: kurz(z.mitKarte) };
      })
    };
  }

  // ------------------------------------------------------------------ Eigener Preisspeicher: { v: 1, p: [{ l, k, n, d, c, g|ml|stk|lose, r, u }] }
  // l Laden (nur Kette), k Zutat, n Name vom Bon, d Datum, c Cent je Packung bzw. je kg, r an dem Tag reduziert (gemerkt ist der normale Preis), u unsicher
  function montag(d) { var n = tagNr(d); return tagText(n - (n + 3) % 7); }
  /**
   * Preise aus einem Kassenbon. V.bonLesen liefert nur „hat einen Preis“, nicht den Betrag; darum braucht es hier noch einmal den Text.
   * text = Bontext, bon = Ergebnis von V.bonLesen(text), o = { heute, datum, laden, genauerTag, packung: function (key, gang) → übliche Größe in g }
   * Datum: ohne „genauerTag“ nur der Montag der Woche, damit kein Tagesverlauf der Einkäufe entsteht (SICHERHEIT.md).
   */
  function bonPreise(text, bon, o) {
    o = o || {}; bon = bon || {}; var laden = ladenId(o.laden || bon.laden), heute = heuteText(o.heute), h = tagNr(heute), zeilen = [], letzte = null, warte = null, summe = null, alles = 0, datum = null;
    String(text || "").slice(0, 60000).split(/\r?\n/).forEach(function (z) {
      z = z.replace(/\s+/g, " ").trim(); var m, dm = z.match(/(?:^|\D)(\d{2})\.(\d{2})\.(20\d{2}|\d{2})(?!\d)/); if (dm) { var dt = (dm[3].length === 2 ? "20" : "") + dm[3] + "-" + dm[2] + "-" + dm[1], dn = tagNr(dt); if (dn != null && dn <= h && dn > h - 730) datum = dt; }
      if (!z || summe != null) return;
      if (/^\W*(summe|gesamt(betrag|summe)?|total|zu zahlen|se-summe|betrag)\b/i.test(z)) { m = z.match(/(\d{1,4})[.,]\s?(\d{2})\D*$/); if (m && zeilen.length) summe = +m[1] * 100 + +m[2]; return; }
      if (/^\W*zwischensumme/i.test(z)) return;
      if ((m = z.match(/^(?:handeingabe\s*(?:e-bon)?\s*)?(\d+[.,]\d{3})\s*kg\s*(?:[x×*]|à)\s*(\d+)[.,](\d{2})/i))) { anhaengen({ kg: parseFloat(m[1].replace(",", ".")), c: +m[2] * 100 + +m[3] }); return; }
      if ((m = z.match(/^(\d{1,2})\s*(?:stk\.?|st\.?|stück)?\s*(?:[x×*]|à)\s*(\d+)[.,](\d{2})(?:\s+(\d+[.,]\d{2}).{0,4})?$/i))) { anhaengen({ n: +m[1], c: +m[2] * 100 + +m[3] }); return; }
      m = z.match(/^(.*?)\s*(-?)\s?(\d{1,3})[.,]\s?(\d{2})(-?)\s*(?:€|EUR)?\s*[A-F0-9*]{0,3}$/i); if (!m) return;
      var c = +m[3] * 100 + +m[4]; if (m[2] || m[5]) { alles -= c; if (letzte && /rabatt|nachlass|aktion|coupon|reduz|preisvorteil|%/i.test(z)) letzte.r = true; return; }
      if (m[1].replace(/[^A-Za-zÄÖÜäöüß]/g, "").length < 3) return; alles += c;
      letzte = { roh: z, name: m[1], t: c, n: 1, c: c, kg: null }; var inl = m[1].match(/^(.*\D)\s(\d+)[.,](\d{2})\s*[x×*]\s*(\d{1,2}|\d+[.,]\d{3})$/i); // „Eier 1,99 x 2 3,98“
      zeilen.push(letzte); if (inl) { letzte.name = inl[1]; var w = parseFloat(inl[4].replace(",", ".")); passtZu(letzte, /[.,]/.test(inl[4]) ? { kg: w, c: +inl[2] * 100 + +inl[3] } : { n: w, c: +inl[2] * 100 + +inl[3] }); }
      if (warte) { passtZu(letzte, warte); warte = null; }
    });
    // Mengenzeile steht je nach Laden vor oder nach dem Artikel: der Betrag entscheidet
    function passtZu(a, x) { var soll = x.kg ? Math.round(x.kg * x.c) : x.n * x.c; if (Math.abs(soll - a.t) > 2 || a.mal) return false; a.mal = true; a.c = x.c; if (x.kg) a.kg = x.kg; else a.n = x.n; return true; }
    function anhaengen(x) { if (!letzte || !passtZu(letzte, x)) warte = x; }
    var stimmt = summe == null ? null : Math.abs(summe - alles) <= 1, d = tagNr(o.datum) != null && tagNr(o.datum) <= h ? o.datum : datum || heute; if (!o.genauerTag) d = montag(d);
    var out = [], ohne = [], schon = Object.create(null); if (!laden) return { preise: [], ohne: liste(bon.artikel).map(function (a) { return a.key; }), datum: d, summeStimmt: stimmt, laden: "" };
    liste(bon.artikel).forEach(function (a) {
      if (!a || !a.key || a.haushalt) return; var zn = String(a.zeile || "").replace(/\s+/g, " ").trim(), z = zn && zeilen.filter(function (x) { return x.name.indexOf(zn) !== -1 || x.roh.indexOf(zn) !== -1; })[0];
      if (!z || z.c < 5 || z.c > 20000 || schon[a.key]) { ohne.push(a.key); return; } schon[a.key] = 1;
      var p = { l: laden, k: a.key, n: zn.slice(0, 60), d: d, c: z.c }, m = z.kg ? { lose: true } : A.parseMenge(zn);
      if (!m && a.g && !z.kg) m = { g: a.g }; if (!m && o.packung) { var g = o.packung(a.key, a.gang); if (pos(g)) { m = { g: g }; p.u = 1; } } // übliche Größe angenommen
      m = packungOk(m); if (m) for (var k in m) p[k] = m[k]; if (z.r) p.r = 1; if (stimmt === false) p.u = 1; out.push(p);
    });
    return { preise: out, ohne: ohne, datum: d, summeStimmt: stimmt, laden: laden };
  }
  /** Gespeichertes oder fremdes (Sicherung) prüfen: nur bekannte Felder, alles in Grenzen */
  function speicherPruefen(s) {
    var out = { v: 1, p: [] }; liste(s && s.p).slice(-20000).forEach(function (x) {
      if (!x || typeof x !== "object" || typeof x.k !== "string" || typeof x.l !== "string" || tagNr(x.d) == null || !ganz(x.c) || x.c < 1 || x.c > 100000 || !textOk(x.k, 80) || !textOk(x.n || x.k, 120)) return;
      var y = { l: ladenId(x.l), k: x.k, n: String(x.n || x.k), d: x.d, c: x.c }, m = packungOk(x); if (!y.l) return; if (m) for (var k in m) y[k] = m[k]; if (x.r) y.r = 1; if (x.u) y.u = 1; out.p.push(y);
    }); return out;
  }
  /** Neue Preise dazu: gleicher Artikel, Laden und Tag wird ersetzt, je Artikel und Laden höchstens 12, insgesamt 3000, nichts über zwei Jahre */
  function preiseMerken(speicher, neu, heute) {
    var h = tagNr(heuteText(heute)), je = Object.create(null), alle = speicherPruefen({ p: speicherPruefen(speicher).p.concat(liste(neu)) }).p, schon = Object.create(null), raus = [];
    alle.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return a.x.d < b.x.d ? 1 : a.x.d > b.x.d ? -1 : b.i - a.i; }).forEach(function (y) {
      var x = y.x, s = x.l + "|" + x.k, g = s + "|" + x.d + "|" + x.n, alt = h - tagNr(x.d); if (schon[g] || alt > 730 || alt < 0 || (je[s] || 0) >= 12 || raus.length >= 3000) return; schon[g] = 1; je[s] = (je[s] || 0) + 1; raus.push(x);
    }); return { v: 1, p: raus.reverse() };
  }
  /** Speicher → Preisquellen für vergleichen() */
  function preiseAus(speicher) { return speicherPruefen(speicher).p.map(function (x) { return { laden: x.l, key: x.k, name: x.n, art: "eigen", preisCent: x.c, datum: x.d, packung: packungOk(x), unsicher: !!x.u }; }); }
  /** Preisverlauf einer Zutat, je kg, l oder Stück; laden weglassen = alle Läden */
  function preisVerlauf(speicher, key, laden) {
    var l = laden ? ladenId(laden) : null, reihen = {}; speicherPruefen(speicher).p.forEach(function (x) {
      if (x.k !== key || (l && x.l !== l)) return; var m = packungOk(x); if (!m) return; var e = m.lose || m.g ? "kg" : m.ml ? "l" : "Stück", c = m.lose ? x.c : Math.round(x.c * (e === "Stück" ? 1 / m.stk : 1000 / (m.g || m.ml)));
      (reihen[e] = reihen[e] || []).push({ d: x.d, laden: x.l, cent: x.c, grundCent: c, name: x.n });
    });
    var e = Object.keys(reihen).sort(function (a, b) { return reihen[b].length - reihen[a].length; })[0]; if (!e) return { je: null, punkte: [], aenderung: null, tiefster: null };
    var p = reihen[e].sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }), a = p[0], z = p[p.length - 1];
    // Änderung nur innerhalb eines Ladens, sonst misst man den Ladenwechsel
    return { je: e, punkte: p, aenderung: p.length > 1 && p.every(function (x) { return x.laden === a.laden; }) ? Math.round((z.grundCent / a.grundCent - 1) * 100) : null, tiefster: p.reduce(function (m, x) { return x.grundCent < m.grundCent ? x : m; }, a) };
  }

  // ------------------------------------------------------------------ Angebote → Preisquellen
  /** „3 für 2“, „2 für 3,00 €“, „ab 2 Stück je 1,49 €“ → { nimm, gesamtCent, ab } */
  function mehrkaufLesen(text, einzelCent) {
    var t = String(text || "").toLowerCase(), m = t.match(/ab\s*(\d{1,2})\s*(?:stück|stk\.?|packungen|x)?\s*(?:je|nur|à)?\s*(\d{1,3})[.,](\d{2})/), n;
    if (m && +m[1] >= 2) return { nimm: +m[1], gesamtCent: +m[1] * (+m[2] * 100 + +m[3]), ab: true };
    m = t.match(/(\d{1,2})\s*für\s*(\d{1,3})(?:[.,](\d{2}))?\s*(€|euro|eur)?/); if (!m || (n = +m[1]) < 2) return null;
    if (m[3] || m[4]) return { nimm: n, gesamtCent: +m[2] * 100 + +(m[3] || 0), ab: false };
    return +m[2] < n && +m[2] > 0 && ganz(einzelCent) ? { nimm: n, gesamtCent: +m[2] * einzelCent, ab: false } : null;
  }
  /** Einheitliches Angebot aus AngeboteKern.angebot() → Preisquelle. zusatz = { karte, mehrkaufText } */
  function ausAngebot(a, zusatz) {
    zusatz = zusatz || {}; var c = cent(a && a.preis); if (!c) return null; var p = a.menge || null; if (p && p.lose) { var g = a.grundpreis; if (g) { if (g.einheit === "stk" || !g.je) return null; c = Math.round(g.preis * 100 * 1000 / g.je); } }
    return { laden: a.haendler, name: a.name, marke: a.marke, art: "angebot", preisCent: c, packung: p, von: a.gueltigVon, bis: a.gueltigBis, karte: zusatz.karte || "", mehrkauf: mehrkaufLesen(zusatz.mehrkaufText, c) };
  }

  // ------------------------------------------------------------------ Wochendatei „angebote-woche“, Fassung 1
  // { format, version, woche: "2026-W52", region: "de" | "plz-28", erstellt: ISO-Zeit, basis: "JJJJ-MM-TT",
  //   quellen: [[Name, https-Adresse, Abrufzeit]], ketten: [[Kennung, Name]],
  //   angebote: [[Kette, Quelle, Name, Marke, Cent|null, Größe|null, "g"|"ml"|"stk"|"lose"|"", ab Tag, bis Tag, "k"|"a"|"c"|"", Streichpreis|null, Mehrkauf nimm, Mehrkauf Cent, 1 = „ab n je“]] }  Tage zählen ab „basis“; ab „Streichpreis“ darf alles fehlen
  var KOPF = ["format", "version", "woche", "region", "erstellt", "basis", "quellen", "ketten", "angebote"], KARTE = { "": "", k: "karte", a: "app", c: "coupon" }, GRENZE = { zeichen: 3000000, angebote: 20000, jeKette: 4000, ketten: 60, quellen: 60 };
  function textOk(s, max, leer) { return typeof s === "string" && s.length <= max && (leer || s.trim().length > 0) && !/[<>\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]|&(#|lt|gt|quot|amp;)|javascript:/i.test(s); }
  function zeitOk(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?Z$/.test(s) && isFinite(Date.parse(s)) && tagNr(s.slice(0, 10)) != null; }
  function wocheVon(d) { var n = tagNr(d); if (n == null) return null; var mo = n - (n + 3) % 7, j = +tagText(mo + 3).slice(0, 4), e = tagNr(j + "-01-04"), w = Math.round((mo - (e - (e + 3) % 7)) / 7) + 1; return j + "-W" + (w < 10 ? "0" : "") + w; }
  /**
   * Wochendatei streng prüfen. Fehler im Kopf → alles abgelehnt; einzelne schlechte Angebote fallen weg, bei mehr als jedem zehnten gilt die Datei als kaputt.
   * → { ok, fehler: [Kennwörter], kopf, preise: [Preisquellen für vergleichen()], verworfen }
   */
  function wochePruefen(roh) {
    var f = [], j = roh, r = { ok: false, fehler: f, kopf: null, preise: [], verworfen: 0 };
    if (typeof roh === "string") { if (roh.length > GRENZE.zeichen) { f.push("zu-gross"); return r; } try { j = JSON.parse(roh); } catch (x) { f.push("kein-json"); return r; } }
    if (!j || typeof j !== "object" || Array.isArray(j)) { f.push("kein-objekt"); return r; }
    if (Object.keys(j).some(function (k) { return KOPF.indexOf(k) === -1; })) { f.push("fremdes-feld"); return r; }
    if (j.format !== "angebote-woche") f.push("format"); if (j.version !== 1) f.push("version"); if (!zeitOk(j.erstellt)) f.push("erstellt");
    if (typeof j.region !== "string" || !/^(de|plz-\d{1,5})$/.test(j.region)) f.push("region"); var b = tagNr(j.basis); if (b == null) f.push("basis"); else if (j.woche !== wocheVon(j.basis)) f.push("woche");
    if (!Array.isArray(j.quellen) || !j.quellen.length || j.quellen.length > GRENZE.quellen || !j.quellen.every(function (q) { return Array.isArray(q) && q.length === 3 && textOk(q[0], 60) && textOk(q[1], 300) && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s"'`\\]*)?$/i.test(q[1]) && zeitOk(q[2]); })) f.push("quellen");
    if (!Array.isArray(j.ketten) || !j.ketten.length || j.ketten.length > GRENZE.ketten || !j.ketten.every(function (k, i, l) { return Array.isArray(k) && k.length === 2 && typeof k[0] === "string" && /^[a-z0-9]{2,20}$/.test(k[0]) && !(k[0] in {}) && k[0] === ladenId(k[0]) && textOk(k[1], 60) && l.every(function (m, n) { return n >= i || m[0] !== k[0]; }); })) f.push("ketten");
    if (!Array.isArray(j.angebote) || j.angebote.length > GRENZE.angebote) f.push("angebote"); if (f.length) return r;
    var je = j.ketten.map(function () { return 0; });
    j.angebote.forEach(function (a) {
      var q = angebotPruefen(a, j, b); if (!q || ++je[a[0]] > GRENZE.jeKette) { r.verworfen++; return; } r.preise.push(q);
    });
    if (r.verworfen > j.angebote.length / 10) { f.push("zu-viele-fehler"); r.preise = []; return r; }
    r.ok = true; r.kopf = { woche: j.woche, region: j.region, erstellt: j.erstellt, quellen: j.quellen.map(function (q) { return { name: q[0], adresse: q[1], abgerufen: q[2] }; }), ketten: j.ketten.map(function (k, i) { return { id: k[0], name: k[1], angebote: je[i] }; }) }; return r;
  }
  function angebotPruefen(a, j, b) {
    if (!Array.isArray(a) || a.length < 10 || a.length > 14 || !ganz(a[0]) || !j.ketten[a[0]] || !ganz(a[1]) || !j.quellen[a[1]] || !textOk(a[2], 120) || !textOk(a[3], 60, true)) return null;
    var p = a[4], e = a[6], hatMk = a[11] != null, pk = null; if (!(p === null && hatMk) && !(ganz(p) && p >= 5 && p <= 50000)) return null;
    if (e === "lose") { if (a[5] != null) return null; pk = { lose: true }; } else if (e === "g" || e === "ml" || e === "stk") { if (!(pos(a[5]) && a[5] <= (e === "stk" ? 200 : 50000))) return null; pk = {}; pk[e] = a[5]; } else if (e !== "" || a[5] != null) return null;
    if (!ganz(a[7]) || !ganz(a[8]) || a[7] < -14 || a[8] < a[7] || a[8] > 28 || a[8] - a[7] > 35 || typeof a[9] !== "string" || !hat(KARTE, a[9])) return null;
    if (a[10] != null && !(ganz(a[10]) && a[10] > (p || 0) && a[10] <= 100000)) return null; var mk = null;
    if (hatMk) { if (!(ganz(a[11]) && a[11] >= 2 && a[11] <= 24 && ganz(a[12]) && a[12] > 0 && a[12] <= 50000) || (a[13] != null && a[13] !== 0 && a[13] !== 1) || (p && a[12] >= a[11] * p)) return null; mk = { nimm: a[11], gesamtCent: a[12], ab: a[13] === 1 }; } else if (a[12] != null || a[13] != null) return null;
    return { laden: j.ketten[a[0]][0], name: a[2], marke: a[3], art: "angebot", preisCent: p, packung: pk, von: tagText(b + a[7]), bis: tagText(b + a[8]), karte: KARTE[a[9]], streichCent: a[10] == null ? null : a[10], mehrkauf: mk, quelle: a[1] };
  }
  /** Gegenstück für den Server: Kopf { region, erstellt, basis, quellen, ketten } und Preisquellen (art „angebot“) → Text der Datei */
  function wocheSchreiben(k, preise) {
    var b = tagNr(k.basis), id = k.ketten.map(function (x) { return x[0]; }), kz = { karte: "k", app: "a", coupon: "c" };
    return JSON.stringify({ format: "angebote-woche", version: 1, woche: wocheVon(k.basis), region: k.region, erstellt: k.erstellt, basis: k.basis, quellen: k.quellen, ketten: k.ketten, angebote: preise.map(function (q) {
      var p = packungOk(q.packung), e = !p ? "" : p.lose ? "lose" : p.g ? "g" : p.ml ? "ml" : "stk", m = q.mehrkauf, a = [id.indexOf(ladenId(q.laden)), q.quelle || 0, q.name, q.marke || "", q.preisCent == null ? null : q.preisCent, p && !p.lose ? p[e] : null, e, tagNr(q.von) - b, tagNr(q.bis) - b, kz[q.karte] || ""];
      if (q.streichCent || m) a.push(q.streichCent || null); if (m) a.push(m.nimm, m.gesamtCent, m.ab ? 1 : 0); return a;
    }) });
  }
  /** Grobe Größe einer Woche. bytesJe: gemessen etwa 75 Byte je Angebot, gepackt (gzip) etwa ein Drittel */
  function wocheGroesse(ketten, jeKette, bytesJe) { var b = Math.round(600 + ketten * 30 + ketten * jeKette * (bytesJe || 75)); return { angebote: ketten * jeKette, bytes: b, gepackt: Math.round(b / 3) }; }

  var api = { VERSION: VERSION, STANDARD: STANDARD, ALTER: ALTER, cent: cent, tagNr: tagNr, ladenId: ladenId, posten: posten, bezahlen: bezahlen, vergleichen: vergleichen, spanne: spanne,
    bonPreise: bonPreise, preiseMerken: preiseMerken, preiseAus: preiseAus, preisVerlauf: preisVerlauf, speicherPruefen: speicherPruefen,
    mehrkaufLesen: mehrkaufLesen, ausAngebot: ausAngebot, wochePruefen: wochePruefen, wocheSchreiben: wocheSchreiben, wocheVon: wocheVon, wocheGroesse: wocheGroesse };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SparenKern = api;
})(typeof self !== "undefined" ? self : this);
