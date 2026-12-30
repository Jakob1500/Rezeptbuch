/*
 * Kombüse – Rezept-PDF-Kern (30.12.2026)
 * Macht aus der Textebene einer PDF (pdf.js getTextContent, je Seite) ein oder mehrere Rezepte. Rechnet nur: kein Netz, keine Oberfläche.
 * Ablauf: Stücke → Zeilen → Mengenspalte zur Zutat → Lesereihenfolge (Spalten, Kästen) → Kopf-/Fußzeilen und Webseiten-Reste weg → an Titeln teilen → FotoKern.lesen.
 */
(function (root) {
  "use strict";
  var FK = typeof module !== "undefined" && module.exports ? require("./foto-kern.js") : root.FotoKern;
  var ZUT = /^(die |deine |für die )?(zutaten|zutatenliste|einkaufsliste|du brauchst|das brauchst du|ingredients|ingrédients|ingredientes|ingredienti|ingrediënten|ingredienser|składniki|malzemeler)\b/i, ZUB = /^(die )?(zubereitung|anleitung(en)?|zubereiten|so geht|so wird|arbeitsschritte|method|instructions|directions|preparation|préparation|preparación|preparazione|procedimento|elaboración|bereiding|przygotowanie|hazırlanışı|yapılışı)\b(?!szeit)/i;
  var MENGE = /^(ca\.?\s*)?(\d+([.,\/]\d+)?|[½¼¾⅓⅔⅛]|\d+\s?[½¼¾⅓⅔⅛]|\d+ \d\/\d)(\s?[-–]\s?(\d+([.,\/]\d+)?|[½¼¾⅓⅔⅛]))?\s*[A-Za-zÄÖÜäöüß]{0,10}\.?$/;
  // Reste ausgedruckter Webseiten
  var MUELL = /^(https?:\/\/|www\.)\S*(\s+\d+\/\d+)?$|^\d+\s*(\/|von|of)\s*\d+$|^(seite|page)\s*\d+(\s*(\/|von|of)\s*\d+)?$|^\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4},?\s+\d{1,2}:\d{2}|^(drucken|print|speichern|pinnen|teilen|merken|rezept drucken|print recipe|pin recipe|jump to recipe|zum rezept( springen)?|newsletter|impressum|datenschutz|cookie|anzeige|werbung)\b.{0,20}$/i;
  function mitte(l) { var s = l.slice().sort(function (a, b) { return a - b; }); return s.length ? s[s.length >> 1] : 0; }
  function zahl(x) { return typeof x === "number" && isFinite(x); }
  /** Stücke einer Seite, y von oben. Unsichtbare Winzschrift und gedrehte Schrift fallen weg. */
  function stuecke(items, sicht) {
    var out = []; (Array.isArray(items) ? items : []).slice(0, 20000).forEach(function (i) {
      if (!i || typeof i.str !== "string" || !i.str.trim() || !Array.isArray(i.transform) || i.transform.length < 6 || !i.transform.every(zahl) || !zahl(i.width)) return;
      var t = i.transform, h = Math.sqrt(t[2] * t[2] + t[3] * t[3]); if (!(h > 2) || t[0] <= 0 || t[3] <= 0 || Math.abs(t[1]) > 0.1 * t[0]) return;
      var s = i.str.normalize("NFC").replace(/[\ufb00-\ufb04]/g, function (x) { return x.normalize("NFKC"); }).replace(/[\u0000-\u001f\u00ad\u200b-\u200f\u202a-\u202e\u2060\ufeff\ufffd\ue000-\uf8ff]/g, "").replace(/[\u00a0\u2000-\u200a\u202f]/g, " ").slice(0, 2000); if (!s.trim()) return;
      out.push({ t: s, x: t[4] - sicht[0], y: sicht[3] - t[5], w: i.width, h: h });
    }); return out;
  }
  /** Stücke zu Zeilen verbinden: gleiche Grundlinie, kleine Lücke. Große Lücke = andere Spalte */
  function zeilen(st) {
    var l = []; st.sort(function (a, b) { return Math.abs(a.y - b.y) > 0.3 * Math.min(a.h, b.h) ? a.y - b.y : a.x - b.x; }).forEach(function (a) {
      var p = null; for (var i = l.length - 1; i >= 0 && i > l.length - 60; i--) { var q = l[i], luft = a.x - q.x - q.w, g = Math.max(a.h, q.h); if (Math.abs(q.y - a.y) < 0.35 * g && luft < 0.9 * g && luft > -0.5 * g) { p = q; break; } }
      if (!p) { l.push({ t: a.t, x: a.x, y: a.y, w: a.w, h: a.h }); return; }
      if (a.x - p.x - p.w > 0.12 * a.h && !/\s$/.test(p.t) && !/^\s/.test(a.t)) p.t += " "; p.t += a.t; p.w = Math.max(p.w, a.x + a.w - p.x); if (a.t.trim().length > 2) p.h = Math.max(p.h, a.h);
    });
    l.forEach(function (z) { z.t = z.t.replace(/\s+/g, " ").trim(); }); return l.filter(function (z) { return z.t; });
  }
  /** Mengen in eigener Spalte zur Zutat daneben */
  function mengenspalte(l) {
    l.filter(function (z) { return MENGE.test(z.t); }).forEach(function (m) {
      var r = l.filter(function (z) { return z !== m && !z.weg && z.x > m.x && Math.abs(z.y - m.y) < 0.5 * m.h && z.x - m.x - m.w < 9 * m.h; }).sort(function (a, b) { return a.x - b.x; })[0];
      if (!r || r.t.length > 70 || !/^[A-Za-zÀ-žÄÖÜäöüß(]/.test(r.t)) return; r.t = m.t + " " + r.t; r.w = r.x + r.w - m.x; r.x = m.x; m.weg = true;
    }); return l.filter(function (z) { return !z.weg; });
  }
  /** Lesereihenfolge: erst an breiten waagerechten Lücken, dann an durchgehenden senkrechten Lücken teilen */
  function ordnen(l, tief) {
    if (l.length < 2 || tief > 12) return [l]; var h = mitte(l.map(function (z) { return z.h; })), s, i, best = null, ende;
    s = l.slice().sort(function (a, b) { return a.x - b.x; }); ende = s[0].x + s[0].w; for (i = 1; i < s.length; i++) { if (s[i].x - ende > 0.9 * h && (!best || s[i].x - ende > best.b)) best = { x: (s[i].x + ende) / 2, b: s[i].x - ende }; ende = Math.max(ende, s[i].x + s[i].w); }
    if (best) { var L = l.filter(function (z) { return z.x < best.x; }), R = l.filter(function (z) { return z.x >= best.x; }); return ordnen(L, tief + 1).concat(ordnen(R, tief + 1)); }
    s = l.slice().sort(function (a, b) { return a.y - b.y; }); ende = s[0].y; for (i = 1; i < s.length; i++) { var d = s[i].y - s[i].h - ende; if (d > 0.35 * h && (!best || d > best.b)) best = { y: s[i].y - s[i].h / 2 - d / 2, b: d }; ende = Math.max(ende, s[i].y); }
    if (best) { var O = l.filter(function (z) { return z.y < best.y; }), U = l.filter(function (z) { return z.y >= best.y; }); if (O.length && U.length) return ordnen(O, tief + 1).concat(ordnen(U, tief + 1)); }
    return [s];
  }
  /** Eine Seite → Zeilen in Lesereihenfolge mit Blocknummer */
  function seite(items, sicht) { var out = []; ordnen(mengenspalte(zeilen(stuecke(items, sicht))), 0).forEach(function (b, n) { b.forEach(function (z) { z.b = n + 1; out.push(z); }); }); return out; }
  function tsv(l) { // Form der Texterkennung, damit derselbe Weg wie beim Foto gilt. Wörter liegen dicht, Spalten sind schon geklärt
    var o = []; l.forEach(function (z, n) { var x = z.x * 4, g = z.w * 4 / Math.max(1, z.t.length); z.t.split(" ").forEach(function (w) { o.push([5, 1, z.b, 1, n + 1, 1, Math.round(x), Math.round((z.y - z.h) * 4), Math.max(1, Math.round(w.length * g)), Math.round(z.h * 4), 99, w].join("\t")); x += (w.length + 1) * g; }); }); return o.join("\n");
  }
  /** Zeilen, die auf mehreren Seiten an derselben Stelle stehen (Kopf, Fuß), und Webseiten-Reste */
  function saubern(S) {
    var z = {}, k = function (a) { return Math.round(a.y / 6) + "|" + a.t.replace(/\d+/g, "#").toLowerCase(); }; S.forEach(function (l) { var da = {}; l.forEach(function (a) { var q = k(a); if (!da[q]) { da[q] = 1; z[q] = (z[q] || 0) + 1; } }); });
    // Nur am Rand der Seite: In einem Kochbuch steht „250 g Mehl“ auf jeder zweiten Seite an derselben Stelle
    return S.map(function (l) { var y = l.map(function (a) { return a.y; }).sort(function (a, b) { return a - b; }), n = y.length; return l.filter(function (a) { var rand = /^\d+([.,]\d+)?\s*[A-Za-zÄÖÜäöü]/.test(a.t) ? a.y <= y[0] || a.y >= y[n - 1] : a.y <= y[Math.min(2, n - 1)] || a.y >= y[Math.max(0, n - 3)]; return !MUELL.test(a.t) && !(rand && z[k(a)] > 1 && z[k(a)] >= S.length * 0.5 && !ZUT.test(a.t) && !ZUB.test(a.t)); }); });
  }
  /** Rezepte trennen: Jede Zutaten-Überschrift (oder Mengenliste) mit eigenem Titel davor beginnt ein neues Rezept */
  function teilen(S) {
    var alle = []; S.forEach(function (l, n) { l.forEach(function (z) { z.s = n; alle.push(z); }); }); if (!alle.length) return [];
    var hoch = function (z) { return z.h; }, koerper = Math.min(mitte(alle.filter(function (z) { return z.t.length > 12; }).map(hoch)) || 1e9, mitte(alle.map(hoch))) || 1, start = [];
    alle.forEach(function (z, i) {
      if (!ZUT.test(z.t) || z.t.length > 60) return; var u = start.length ? start[start.length - 1].z : -1, k = -1, g = 0;
      for (var j = i - 1; j > u && i - j < 60; j--) { var a = alle[j]; if (a.h > 1.3 * koerper && a.h > z.h * 1.05 && a.h > g + 0.3 && /[A-Za-zÀ-ž]{3}/.test(a.t) && !ZUB.test(a.t)) { g = a.h; k = j; } }
      if (k < 0) return; while (k > u + 1 && alle[k - 1].h > 0.9 * g && alle[k - 1].s === alle[k].s) k--; start.push({ z: i, a: k });
    });
    if (start.length < 2) return [alle]; return start.map(function (s, i) { return alle.slice(i ? s.a : 0, i + 1 < start.length ? start[i + 1].a : alle.length); });
  }
  /** seiten = [{ items, view }] → { rezepte: [{ titel, portionen, zeit, zutaten, schritte, tipp, seiten }], leer: [Seiten ohne Text], halb: Überschrift da, aber keine Zutaten – die stecken vielleicht in einem Bild } */
  function lesen(seiten) {
    var S = seiten.map(function (p) { return seite(p.items, p.view); }), leer = []; S.forEach(function (l, n) { if (l.reduce(function (s, z) { return s + z.t.length; }, 0) < 25) leer.push(n + 1); });
    var r = teilen(saubern(S)).map(function (l) {
      var je = {}, nr = []; l.forEach(function (z) { if (!je[z.s]) { je[z.s] = []; nr.push(z.s); } je[z.s].push(z); });
      var o = FK.lesen(nr.map(function (n) { return tsv(je[n]); }), true); o.seiten = nr.map(function (n) { return n + 1; }); return o;
    }); return { rezepte: r.filter(function (o) { return o.zutaten.length > 1 || o.zutaten.length && o.schritte.length; }), leer: leer, halb: S.some(function (l) { return l.some(function (z) { return z.t.length < 40 && (ZUT.test(z.t) || ZUB.test(z.t)); }); }) };
  }
  /** Zeichensalat: Schrift ohne Zuordnung oder misslungene Texterkennung eines Scanners. Dann liest die App lieber das Bild der Seite */
  var HAEUFIG = /^(und|der|die|das|den|mit|in|für|zu|el|tl|ml|kg|the|and|with|for|of|to|cup|cups|tbsp|tsp|et|de|la|le|les|con|il|di|el|en|para|met|een|het|ve|ile|z|do|na|i|oder|or)[.,:;]?$/i;
  function unleserlich(seiten) {
    var n = 0, gut = 0, gross = 0, klar = false; seiten.slice(0, 20).forEach(function (p) { stuecke(p.items, p.view).slice(0, 3000).forEach(function (a) { a.t.split(/\s+/).forEach(function (w) {
      if (HAEUFIG.test(w)) klar = true; if (w.length < 3) return; n++; if (/[A-Z]/.test(w) && !/[a-zà-ž]/.test(w)) gross++; if (/^[("'„“«‚]*[\p{L}\p{M}][\p{L}\p{M}'’\-\/]*[)"'“”»‘.,:;!?*]*$/u.test(w) ? !/^[^\p{L}]*[A-Za-z]+[^\p{L}]*$/u.test(w) || /[aeiouy]/i.test(w) && !/[a-z][A-Z]/.test(w) || w.length < 5 : /^[(~]?[\d.,:\/½¼¾⅓⅔⅛–\-]+\s?(\p{L}{1,4}|°C?|%)?[).,;:]*$/u.test(w) || /^(https?:|www\.)|@/.test(w)) gut++;
    }); }); }); return n > 5 && (gut < 0.7 * n || !klar && gross > 0.6 * n);
  }
  var api = { stuecke: stuecke, zeilen: zeilen, seite: seite, lesen: lesen, unleserlich: unleserlich };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RezeptPdfKern = api;
})(typeof window !== "undefined" ? window : globalThis);
