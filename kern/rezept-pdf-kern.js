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
      out.push({ t: s, x: t[4] - sicht[0], y: sicht[3] - t[5], w: i.width, h: h, f: i.fontName });
    }); return out;
  }
  /** Stücke zu Zeilen verbinden: gleiche Grundlinie, kleine Lücke. Große Lücke = andere Spalte */
  function zeilen(st) {
    var l = []; st.sort(function (a, b) { return Math.abs(a.y - b.y) > 0.3 * Math.min(a.h, b.h) ? a.y - b.y : a.x - b.x; }).forEach(function (a) {
      var p = null; for (var i = l.length - 1; i >= 0 && i > l.length - 60; i--) { var q = l[i], luft = a.x - q.x - q.w, g = Math.max(a.h, q.h); if (Math.abs(q.y - a.y) < 0.35 * g && luft < 0.9 * g && luft > -0.5 * g) { p = q; break; } }
      if (!p) { l.push({ t: a.t, x: a.x, y: a.y, w: a.w, h: a.h, f: a.f }); return; }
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
  function seite(items, sicht) { var out = []; ordnen(mengenspalte(zeilen(stuecke(items, sicht))), 0).forEach(function (b, n) { b.forEach(function (z) { z.b = n + 1; out.push(z); }); }); out.hoch = sicht[3] - sicht[1] || 0; out.breite = sicht[2] - sicht[0] || 0; return out; }
  function tsv(l) { // Form der Texterkennung, damit derselbe Weg wie beim Foto gilt. Wörter liegen dicht, Spalten sind schon geklärt
    var o = []; l.forEach(function (z, n) { var x = z.x * 4, g = z.w * 4 / Math.max(1, z.t.length); z.t.split(" ").forEach(function (w, i, W) { o.push([5, 1, z.b, 1, n + 1, 1, Math.round(x), Math.round((z.y - z.h) * 4), Math.max(1, Math.round((w.length + (i < W.length - 1 ? 0.7 : 0)) * g)), Math.round((z.gross || z.h) * 4), 99, w].join("\t")); x += (w.length + 1) * g; }); }); return o.join("\n");
  }
  /** Kopf- und Fußzeilen (gleiche Stelle am Rand mehrerer Seiten) und Webseiten-Reste. In der Seitenmitte bleibt alles: „Für 4 Personen“ steht in Büchern oft überall gleich */
  function saubern(S) {
    var z = {}, k = function (a) { return Math.round(a.y / 6) + "|" + a.t.replace(/\d+/g, "#").toLowerCase(); }; S.forEach(function (l) { var da = {}; l.forEach(function (a) { var q = k(a); if (!da[q]) { da[q] = 1; z[q] = (z[q] || 0) + 1; } }); });
    return S.map(function (l) {
      var o, h = mitte(l.map(function (a) { return a.h; })), rand = (l.hoch || 0) * 0.12;
      o = l.filter(function (a) { var n = z[k(a)]; return !MUELL.test(a.t) && !(n > 1 && (n >= S.length * 0.5 || n > 2) && (!rand || a.y < rand || a.y > l.hoch - rand) && a.h < 1.3 * h && !ZUT.test(a.t) && !ZUB.test(a.t)); }); o.hoch = l.hoch; o.breite = l.breite; return o;
    });
  }
  // Bestandteile eines Gerichts: „Zutaten für den Teig“, „Zutaten Soße“, „Die Füllung“ gehören zum selben Rezept
  var TEIL = "(boden|\\S*teig|\\S*belag|\\S*füllung|\\S*(soße|sauce)|\\S*dressing|vinaigrette|marinade|\\S*glasur|\\S*guss|\\S*streusel|\\S*cr[eè]me|topping|garnitur|deko(ration)?|\\S*beilage|\\S*dip|\\S*brühe|\\S*sud|\\S*masse|\\S*schicht|einlage|kruste|panade|außerdem|sonstiges|dough|crust|filling|glaze|frosting|base|garnish)", KOMP = new RegExp("^((für|zum|zur|for|der|die|das|den|dem|the)\\s+)*(\\S+er? )?" + TEIL + "\\s*:?$", "i"), ANGABE = /^(für |ca\.? |ergibt |serves |servings|makes |yield)?\s*\d|^(portionen|personen|servings?|serves|yields?|makes)\b|(zeit|dauer|time)\b.*\d|^(schwierigkeit|aufwand|kalorien|pro portion)/i;
  var NEBEN = /^(nährwerte?|nutrition|tipps?|hinweise?|notiz(en)?|notes?|variante|info|kommentare?|comments|vorbereitung|utensilien|equipment|außerdem|dazu passt|bewertung)\b/i, VERZEICHNIS = /^(inhalt|inhaltsverzeichnis|rezeptverzeichnis|rezeptregister|rezeptübersicht|register|contents|table of contents|index)\b.{0,12}$/i;
  function istMenge(t) { return t.length < 70 && /^(ca\.? ?|etwa )?(\d|[½¼¾⅓⅔⅛])/.test(t) && !/^\d{1,2}[.)]/.test(t) && /[A-Za-zÀ-ž]{2}/.test(t) && !/[.!?]$/.test(t) && !/^\d+\s?(personen|portionen|pers|min|std|stunden|servings|stücke?\b|h\b|kcal|kj)/i.test(t); }
  function istSchritt(z) { return ZUB.test(z.t) && z.t.length < 40 || /^\d{1,2}[.)] ?[A-ZÄÖÜ]/.test(z.t) || z.t.length > 25 && /[a-zäöüß]{3}[.!]$/.test(z.t); }
  function zutTeil(t) { var r = t.replace(ZUT, "").replace(/^[\s:–-]+/, ""); return KOMP.test(r) || /^(für|zum|zur) (den|die|das|dem)\b/i.test(r); }
  /** Rezepte trennen. Anker ist eine Zutaten-Überschrift oder eine Mengenliste; ein eigener Titel davor beginnt ein neues Rezept. Gibt Zeilenlisten zurück, der Titel ist markiert (gross) */
  function teilen(S) {
    var alle = [], buch = S.length > 2; S.forEach(function (l, n) { if (buch && l.some(function (z) { return VERZEICHNIS.test(z.t); }) && !l.some(function (z) { return ZUT.test(z.t) || ZUB.test(z.t); })) return; l.forEach(function (z) { z.s = n; alle.push(z); }); }); if (!alle.length) return [];
    var koerper = mitte(alle.filter(function (z) { return z.t.length > 12; }).map(function (z) { return z.h; })) || 1, start = [], schrift = {}, i, grund = "", u = -1, schritt = false;
    alle.forEach(function (z) { schrift[z.f] = (schrift[z.f] || 0) + z.t.length; }); Object.keys(schrift).forEach(function (f) { if (!grund || schrift[f] > schrift[grund]) grund = f; });
    function name(a) { return /[A-Za-zÀ-ž]{3}/.test(a.t) && a.t.length < 90 && !ZUB.test(a.t) && !ZUT.test(a.t) && !NEBEN.test(a.t) && !ANGABE.test(a.t) && !istMenge(a.t); }
    function gross(i, von, s) { // größte Schrift zwischen dem vorigen Anker und hier, bei gleicher Größe die nächste
      var g = 0, k = -1, j, da = function (a) { return (s === undefined || a.s === s) && a.h > 1.25 * koerper && a.h > alle[i].h * (ZUT.test(alle[i].t) ? 1.05 : 1.25) && name(a); };
      for (j = i - 1; j > von && i - j < 80; j--) if (da(alle[j])) g = Math.max(g, alle[j].h);
      for (j = i - 1; j > von && i - j < 80 && k < 0; j--) if (da(alle[j]) && alle[j].h > 0.93 * g) k = j; return k;
    }
    function klein(i, von, wort) { // Titel in Textgröße: kurze Zeile direkt über den Zutaten
      var j = i - 1; while (j > von && i - j < 5 && ANGABE.test(alle[j].t)) j--; var a = alle[j]; if (!a || j <= von || a.s !== alle[i].s || !name(a) || a.t.length > 60 || /[.!?:,;]$/.test(a.t) || !/^["„»]?[A-ZÀ-ÞĀ-Ž\d]/.test(a.t)) return -1;
      var fett = a.f !== grund || a.h > 1.1 * koerper, v = alle[j - 1]; return fett || wort && (!v || v.s !== a.s || /[.!?]$/.test(v.t)) ? j : -1;
    }
    for (i = 0; i < alle.length; i++) {
      var z = alle[i], wort = ZUT.test(z.t) && z.t.length < 60 && !/[a-zäöüß]{3}\.$/.test(z.t), liste = !wort && (u < 0 || schritt) && istMenge(z.t) && alle.slice(i, i + 5).filter(function (a) { return a.s === z.s && istMenge(a.t); }).length > 2;
      if (!wort && !liste) { if (istSchritt(z)) schritt = true; continue; }
      var alt = start[start.length - 1], teil = wort && zutTeil(z.t), k = gross(i, u, z.s), q, kl = k < 0 && !teil && (!alt || schritt) ? klein(i, u, wort) : -1, fett = kl >= 0 && (alle[kl].f !== grund || alle[kl].h > 1.1 * koerper);
      if (k < 0 && !fett) { q = gross(i, u); if (q >= 0) k = q; } if (k < 0) k = kl;
      var neu = k >= 0; if (neu && alt && (KOMP.test(alle[k].t) && alle[k].s === alt.s && !(alle[k].h > 0.92 * alt.h) || !schritt && alle[k].s === alt.s && alle[k].h < 0.85 * alt.h)) neu = false;
      if (k < 0 && wort && !teil && alt && schritt && (z.s !== alle[i - 1].s || alle.slice(u + 1, i).some(function (a) { return ZUB.test(a.t) && a.t.length < 40; }))) { for (q = i; q - 1 > u && alle[q - 1].s === z.s && ANGABE.test(alle[q - 1].t); q--); start.push({ a: q, bis: q - 1, z: i, h: start[start.length - 1].h, s: z.s }); } // der Titel fehlt (nur als Bild): lieber ohne Titel als zwei Rezepte mischen
      if (neu) { var bis = k; if (k < i) { while (k > u + 1 && alle[k - 1].s === alle[k].s && Math.abs(alle[k - 1].h - alle[bis].h) < 0.1 * alle[bis].h && alle[k].h > 1.1 * koerper && name(alle[k - 1]) && alle[k].y - alle[k - 1].y < 2 * alle[k].h && alle[k].y > alle[k - 1].y) k--; } start.push({ a: k, bis: bis, z: i, h: alle[bis].h, s: alle[bis].s }); }
      if (neu || wort || alt) { u = i; schritt = false; }
    }
    if (start.length < 2) return [alle];
    return start.map(function (s, n) {
      var l = alle.slice(s.a, n + 1 < start.length ? start[n + 1].a : alle.length), t = l.slice(0, s.z > s.a ? s.bis - s.a + 1 : 0), g = Math.max.apply(null, l.map(function (z) { return z.h; })), fertig = false, titel = t.map(function (z) { return z.t; }).join(" ");
      for (var j = s.z - s.a + 1; j < l.length; j++) { // Kapitelseite oder Anhang hinter dem Rezept abschneiden
        if (fertig && l[j].s !== l[j - 1].s && l[j].h > 1.25 * koerper && l[j].h > 0.8 * s.h && name(l[j]) && titel.indexOf(l[j].t) < 0) { l = l.slice(0, j); break; } if (istSchritt(l[j]) && !(ZUB.test(l[j].t) && l[j].t.length < 40)) fertig = true;
      }
      t.forEach(function (z) { z.gross = 2 * Math.max(g, koerper); }); return l;
    });
  }
  /** „Zutaten für den Teig“ und „Die Soße“ über „Zutaten“ werden Zwischenüberschriften in der Zutatenliste */
  function gruppen(l) {
    var o = []; l.forEach(function (z, i) {
      var v = o[o.length - 1], kurz = ZUT.test(z.t) && z.t.length < 60, r = z.t.replace(ZUT, "").replace(/^[\s:–-]+|[\s:]+$/g, "");
      if (kurz && !r && v && v.s === z.s && !v.gross && KOMP.test(v.t)) { o.pop(); r = v.t; } else if (!kurz || !zutTeil(z.t)) { o.push(z); return; }
      o.push(Object.assign({}, z, { t: "Zutaten" }), Object.assign({}, z, { t: r.charAt(0).toUpperCase() + r.slice(1).replace(/:$/, "") + ":", h: Math.min(z.h, (l[i + 1] || z).h) }));
    }); return o;
  }
  /** Satzspiegel der ganzen Datei: rechte Kante je Spalte und Zeilenabstand im Fließtext. So trennt der Foto-Kern Absätze auch auf Seiten mit wenig Text */
  function spiegel(S) {
    var k = {}, w = [], links = 1e9, seite = 0; S.forEach(function (l) { seite = Math.max(seite, l.breite || 0); l.forEach(function (z, i) { var x = Math.round(z.x / 4), n = l[i + 1]; links = Math.min(links, z.x); k[x] = Math.max(k[x] || 0, z.x + z.w); if (n && Math.abs(n.x - z.x) < 2 && Math.abs(n.h - z.h) < 0.5 && n.y > z.y && n.y - z.y < 3 * z.h && z.t.length > 25 && !/[.!?:]$/.test(z.t)) w.push((n.y - z.y) / z.h); }); });
    if (w.length < 3 && seite) Object.keys(k).forEach(function (x) { if (k[x] > (w.length ? 0.7 : 0.5) * (seite - links)) k[x] = Math.max(k[x], seite - links); }); // nirgends ein Umbruch zu sehen: gleicher Rand rechts wie links
    return { breit: function (z) { var x = Math.round(z.x / 16); return 4 * Math.max(k[x - 1] || 0, k[x] || 0, k[x + 1] || 0); }, weg: w.length > 2 ? mitte(w) : 0 };
  }
  /** Dasselbe Rezept zweimal (Blogtext und Rezeptkarte): das vollständigere behalten */
  function einmal(r) {
    var n = function (x) { return x.toLowerCase().replace(/[^a-zà-ž]/g, ""); }; return r.filter(function (o, i) { return !r.some(function (q, j) {
      if (i === j || !o.titel || n(q.titel) !== n(o.titel)) return false; var da = q.zutaten.map(function (z) { return n(z.t); }), g = o.zutaten.filter(function (z) { return da.indexOf(n(z.t)) >= 0; }).length, w = function (a) { return a.zutaten.length + a.schritte.length; };
      return g >= 0.6 * o.zutaten.length && (w(q) > w(o) || w(q) === w(o) && j < i); }); });
  }
  /** seiten = [{ items, view }] → { rezepte: [{ titel, portionen, zeit, zutaten, schritte, tipp, seiten }], leer: [Seiten ohne Text] } */
  function lesen(seiten) {
    var S = seiten.map(function (p) { return seite(p.items, p.view); }), leer = []; S.forEach(function (l, n) { if (l.reduce(function (s, z) { return s + z.t.length; }, 0) < 25) leer.push(n + 1); });
    S = saubern(S); var sp = spiegel(S), r = teilen(S).map(function (l) {
      var je = {}, nr = []; gruppen(l).forEach(function (z) { if (!je[z.s]) { je[z.s] = []; nr.push(z.s); } je[z.s].push(z); });
      var o = FK.lesen(nr.map(function (n) { return tsv(je[n]); }), sp); o.seiten = nr.map(function (n) { return n + 1; }); return o;
    }); return { rezepte: einmal(r.filter(function (o) { return o.zutaten.length > 1 || o.zutaten.length && o.schritte.length; })), leer: leer };
  }
  var api = { stuecke: stuecke, zeilen: zeilen, seite: seite, lesen: lesen };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RezeptPdfKern = api;
})(typeof window !== "undefined" ? window : globalThis);
