/*
 * Kombüse – Prospekt-PDF-Kern (27.12.2026)
 * Macht aus der Textebene einer PDF-Seite (pdf.js getTextContent) die Eingabe für prospekt-kern.js. Rechnet nur: kein Netz, keine Oberfläche.
 * Hier wird nichts erkannt oder geraten: Die Zeichen stehen so in der Datei. Steht kein Text darin (Seite nur als Bild), kommt nichts heraus.
 */
(function (root) {
  "use strict";
  var M = 2; // doppelte Größe, damit die Schwellen des Prospekt-Kerns (für Bilder gemacht) passen
  function zahl(x) { return typeof x === "number" && isFinite(x); }
  /** items von getTextContent, sicht = [x0, y0, x1, y1] der Seite → [{ t, x, y, w, h }], y von oben. Schräge und senkrechte Schrift steht meist auf Packungen und fällt weg. */
  function stuecke(items, sicht) {
    var oben = sicht[3], out = []; (Array.isArray(items) ? items : []).slice(0, 20000).forEach(function (i) {
      if (!i || typeof i.str !== "string" || !i.str.trim() || !Array.isArray(i.transform) || i.transform.length < 6 || !i.transform.every(zahl) || !zahl(i.width)) return; var t = i.transform, h = Math.sqrt(t[2] * t[2] + t[3] * t[3]);
      if (!(h > 1) || Math.abs(t[1]) > 0.18 * Math.abs(t[0]) || t[0] <= 0 || t[3] <= 0) return; var s = i.str.normalize("NFKC").replace(/[^\u0020-\u003b\u003d\u003f-\u007e\u00a0-\u024f\u2010-\u2027\u2030\u20ac\u2044\u00d7]/g, " ").slice(0, 200); if (!s.trim()) return;
      out.push({ t: s, x: (t[4] - sicht[0]) * M, y: (oben - t[5] - h * 0.72) * M, w: i.width * M, h: h * 0.72 * M });
    }); return out;
  }
  function eingabe(items, sicht) {
    var l = stuecke(items, sicht).sort(function (a, b) { var d = a.y + a.h - b.y - b.h; return Math.abs(d) > 3 ? d : a.x - b.x; }), o = [], preise = [];
    l = l.filter(function (a, i) { return !l.some(function (b, j) { return i !== j && Math.abs(a.x - b.x) < 0.15 * a.h && Math.abs(a.y - b.y) < 0.15 * a.h && Math.abs(a.h - b.h) < 0.1 * a.h && b.t.indexOf(a.t) === 0 && (b.t.length > a.t.length || j < i); }); }); // doppelt gedruckt (Kontur, Schatten)
    l.forEach(function (a) { // Stücke derselben Zeile und Größe verbinden
      var p = o.filter(function (q) { var luft = a.x - q.x - q.w; return Math.abs(q.y + q.h - a.y - a.h) < 0.15 * a.h && Math.abs(q.h - a.h) < 0.05 * a.h && luft < 0.55 * a.h && luft > -0.2 * a.h; })[0];
      if (!p) { o.push({ t: a.t, x: a.x, y: a.y, w: a.w, h: a.h }); return; } if (a.x - p.x - p.w > 0.17 * a.h && !/\s$/.test(p.t)) p.t += " "; p.t += a.t; p.w = Math.max(p.x + p.w, a.x + a.w) - p.x;
    });
    // In manchen Dateien fehlt das „=“: „1 kg“ und „1,85“ stehen dann ohne Verbindung nebeneinander. Das ist der Grundpreis, nie der Preis.
    for (var i = 0; i < o.length; i++) for (var j = 0; j < o.length; j++) { var p = o[i], q = o[j], luft = q.x - p.x - p.w; if (p === q || !/^€?\s*\d{1,3}[.,]\d\d\s*€?\)?$/.test(q.t.trim()) || !/(^|[^\wäöüß])\d{0,4}\s?-?\s?(kg|g|l|ml)\.?\s*[=:]?\s*$/i.test(p.t) || luft < -0.3 * q.h || luft > 3 * q.h || Math.abs(p.h - q.h) > 0.12 * q.h || Math.abs(p.y - q.y) > 0.3 * q.h) continue; p.t = p.t.replace(/\s*[=:]?\s*$/, "") + " = " + q.t.trim(); p.w = q.x + q.w - p.x; o.splice(j, 1); if (j < i) i--; j = -1; }
    var hoehen = o.filter(function (a) { return /[a-zäöü]{3}/i.test(a.t); }).map(function (a) { return a.h; }).sort(function (a, b) { return a - b; }), ueblich = hoehen[hoehen.length >> 1] || 0;
    function dazu(k, z, e) { if (k.h >= 1.15 * ueblich) preise.push({ x: k.x, y: k.y, w: k.w, h: k.h, hoehe: k.h, euro: e, ziffern: z.length, stufen: 9, gelesen: [z, z] }); } // Preise sind größer gedruckt als der Text
    o.forEach(function (a) {
      var t = a.t.trim(), m; if ((m = t.match(/^€?\s*(\d{1,3})\s?[.,]\s?(\d\d)\s*[*€]*$/))) dazu(a, m[1] + m[2], m[1].length); else if ((m = t.match(/^[-–—]?\s?[.,]\s?(\d\d)\s*[*€]*$/))) dazu(a, m[1], 0);
      else if ((m = t.match(/^(\d{1,3})\s?[.,]?$/))) { // Cent hochgestellt oder als eigenes Stück daneben
        var s = o.filter(function (b) { var luft = b.x - a.x - a.w; return b !== a && /^[.,]?\s?\d\d\s*[*€]*$/.test(b.t.trim()) && b.h <= 1.05 * a.h && b.h > 0.3 * a.h && luft < 0.4 * a.h && luft > -0.3 * a.h && b.y > a.y - 0.5 * a.h && b.y + b.h < a.y + 1.15 * a.h; });
        if (s.length === 1) dazu({ x: a.x, y: Math.min(a.y, s[0].y), w: s[0].x + s[0].w - a.x, h: a.h }, m[1] + s[0].t.replace(/\D/g, ""), m[1].length);
      }
    });
    return { durchgaenge: [o.map(function (a, i) { return { t: a.t.trim(), x: a.x, y: a.y, w: a.w, h: a.h, c: 95, z: "z" + i }; })], preise: preise };
  }
  // ------------------------------------------------------------------ Über den Grundpreis
  // Auf echten Seiten steht der Preis oft weit weg vom Text. Sicher ist trotzdem: Menge × Grundpreis = Preis, und genau dieser Betrag muss auf der Seite stehen.
  var PK = typeof module !== "undefined" && module.exports ? require("./prospekt-kern.js") : root.ProspektKern;
  var GRUND = /\(?\s*(?:\d{1,4}\s*-?\s*)?(?:kg|g|l|ml|stück|stk)\.?\s*[=:]?\s*€?\s*\d{1,3}[.,]\s?\d{2}(?!\d)/i, KEINNAME = /^(z\.\s?b|versch|sorten|oder|und|je|aus|vom|von|ab|mit|gekühlt|tiefgekühlt|tiefgefroren|klasse|hkl|kl|ursprung|herkunft|packung|stück|aktion|billiger|angebot|neu|nur|statt|uvp|knüller|super|preis|spar|dauerhaft|gültig|solange|ohne|sowie|auch|ca|inkl|zzgl|zum|zur|in|im|für|bei|unser|jetzt|vegan|vegetarisch|haltungsform|bis)(?![a-zäöüß])/i;
  function mitteX(a) { return a.x + a.w / 2; }
  function absaetze(o) { // gleiche Schriftgröße, gleiche Kante, dicht untereinander
    var l = o.slice().sort(function (a, b) { return a.y - b.y; }), A = [];
    l.forEach(function (z) {
      var p = A.filter(function (q) { var e = q.z[q.z.length - 1], d = z.y - e.y - e.h; return Math.abs(e.h - z.h) < 0.22 * z.h && d > -0.2 * z.h && d < 1.05 * z.h && (Math.abs(e.x - z.x) < 0.8 * z.h || Math.abs(e.x + e.w - z.x - z.w) < 0.8 * z.h || Math.abs(mitteX(e) - mitteX(z)) < 0.8 * z.h); })[0];
      if (p) p.z.push(z); else A.push({ z: [z] });
    }); return A;
  }
  function fuegen(z) { return z.reduce(function (t, a) { return !t ? a.t.trim() : /[A-Za-zäöüß0-9]-$/.test(t) ? t + a.t.trim() : t + " " + a.t.trim(); }, ""); }
  /** Absätze mit genau einer Menge und genau einem Grundpreis */
  function anker(o) {
    var r = []; absaetze(o).forEach(function (p) {
      var start = 0; for (var i = 0; i < p.z.length; i++) { // je Grundpreis ein Anker; er endet mit der Zeile, in der der Grundpreis steht
        var t = fuegen(p.z.slice(start, i + 1)), m = GRUND.exec(t); if (!m) continue; if (i + 1 < p.z.length && /^[\s)]*(\/|bzw|oder|-|–)/.test(t.slice(m.index + m[0].length) || p.z[i + 1].t)) { start = i + 1; continue; }
        var danach = t.slice(m.index + m[0].length), gt = m[0].replace(/[()]/g, "").trim(); if (!/[=:]/.test(gt)) gt = gt.replace(/(kg|g|l|ml|stück|stk)\.?\s*(?=€?\s*\d{1,3}[.,])/i, "$1 = ");
        var vor = t.slice(0, m.index).replace(/[\s(]+$/, "").slice(-80), g = PK.grund(gt), me = PK.menge(vor), z = p.z.slice(start, i + 1); start = i + 1;
        if (!g || !me || /^\s*(\/|bzw|oder|-\s*\d|–)/i.test(danach) || GRUND.test(danach) || /\d\s*(\/|bzw\.?|oder|–|-|bis)\s*\d[\d.,]*\s*-?\s*(kg|g|ml|l)\b/i.test(vor)) continue; // „400/500 g“: zwei Größen, zwei Grundpreise
        var x = Math.min.apply(null, z.map(function (a) { return a.x; })), e = z[z.length - 1]; r.push({ z: z, m: me, g: g, x: x, y: z[0].y, w: Math.max.apply(null, z.map(function (a) { return a.x + a.w; })) - x, h: e.y + e.h - z[0].y, s: z[0].h, vor: vor });
      }
    }); return r;
  }
  function name(a, o, alle) { // Zeilen über dem Anker, solange sie dicht stehen; die größte Schrift ist der Name
    var oben = a.y, l = [], tief = 0, auch = function (z) { return alle.some(function (b) { return b.z.indexOf(z) !== -1; }); };
    while (tief++ < 7) {
      var k = o.filter(function (z) { var d = oben - z.y - z.h, x = Math.max(0, Math.max(z.x, a.x) - Math.min(z.x + z.w, a.x + a.w)); return z.y < oben && l.indexOf(z) === -1 && a.z.indexOf(z) === -1 && d < 1.5 * Math.max(z.h, a.s) && d > -0.6 * z.h && x < 6 * a.s && z.h < 4 * a.s && /[a-zäöü]{3}/i.test(z.t); }).sort(function (p, q) { return q.y + q.h - p.y - p.h; });
      if (!k.length || auch(k[0])) break;
      if (k.length > 1 && Math.abs(k[1].y - k[0].y) < 0.5 * k[0].h) { // zwei nebeneinander: nur weiter, wenn eine klar über dem Anker steht
        var ueber = k.filter(function (z) { return Math.abs(z.y - k[0].y) < 0.5 * k[0].h && Math.min(z.x + z.w, a.x + a.w) > Math.max(z.x, a.x); }); if (ueber.length !== 1) return null; k = ueber; }
      l.push(k[0]); oben = k[0].y;
    }
    // Der Name kann auch vorn in derselben Zeile wie die Menge stehen
    var gut = l.filter(function (z) { return !KEINNAME.test(z.t.trim()) && !/\d[.,]\d\d\s*€?$|^\W*\d+\s*%|\d\s*(kg|g|ml|l)\b/i.test(z.t); }); if (!gut.length) return null;
    var gross = Math.max.apply(null, gut.map(function (z) { return z.h; })), n = gut.filter(function (z) { return z.h > 0.93 * gross; }).sort(function (p, q) { return p.y - q.y; }); if (gross < 0.95 * a.s) return null;
    var t = fuegen(n.slice(0, 2)).replace(/[\s,·:;*]+$/, "").trim(), rest = gut.filter(function (z) { return n.indexOf(z) === -1; })[0];
    return t.length < 3 || t.length > 80 ? null : { t: t, zeilen: n, marke: rest && rest.t.trim().length <= 30 && rest.y < n[0].y ? rest.t.trim() : "" };
  }
  function ueberGrundpreis(o, felder) {
    var alle = anker(o), werte = {}, out = []; felder.forEach(function (f) { werte[+f.gelesen[0]] = 1; });
    alle.forEach(function (a) {
      var c = Object.keys(werte).map(Number).filter(function (x) { return PK.probe(x, a.g, a.m); }), n = c.length === 1 && name(a, o, alle); if (!n) return;
      out.push({ name: n.t, marke: n.marke, preisCent: c[0], packung: a.m, mehrkauf: null, karte: "", von: null, bis: null, sicherheit: "geprueft", x: a.x, y: a.y, w: a.w, h: a.h, zeilen: n.zeilen });
    });
    // Eine Überschrift gehört zu genau einem Anker
    return out.filter(function (a) { return !out.some(function (b) { return b !== a && b.zeilen.some(function (z) { return a.zeilen.indexOf(z) !== -1; }); }); });
  }
  var klein = function (t) { return t.toLowerCase().replace(/[^a-zäöüß]/g, ""); };
  /** Eine Seite lesen: { angebote, offen (Anzahl), von, bis, text (gibt es überhaupt Schrift?) } */
  function lesen(items, sicht, o) {
    var e = eingabe(items, sicht), z = e.durchgaenge[0], r = PK.lesen(e, o), u = ueberGrundpreis(z, e.preise.filter(function (p) { return p.w > 0; })), da = [];
    var alt = r.angebote.filter(function (a) { return !KEINNAME.test(a.name); }), karte = alt.filter(function (a) { return a.karte; });
    var preis = {}, streit = {}; alt.concat(u).forEach(function (a) { if (a.karte) return; var n = klein(a.name); if (n in preis && preis[n] !== a.preisCent) streit[n] = 1; preis[n] = a.preisCent; }); // derselbe Name mit zwei Preisen: beide weg
    u.forEach(function (a) { // gleicher Betrag nur mit Karte oder App?
      var k = karte.filter(function (b) { return klein(b.name) === klein(a.name) && b.preisCent === a.preisCent; })[0]; if (k) return; a.von = r.von; a.bis = r.bis; delete a.zeilen;
      var p = alt.filter(function (b) { return !b.karte && klein(b.name) === klein(a.name); })[0]; if (p && p.preisCent !== a.preisCent) { p.weg = 1; return; } if (p) { p.sicherheit = "geprueft"; return; }
      alt.forEach(function (b) { if (b.y < a.y + a.h && b.y + b.h > a.y && b.x < a.x + a.w && b.x + b.w > a.x && b.preisCent === a.preisCent) b.weg = 1; }); da.push(a);
    });
    var l = alt.filter(function (a) { return !a.weg; }).concat(da).filter(function (a) { return a.karte || !streit[klein(a.name)]; }), namen = {}; l.forEach(function (a) { if (!a.karte) namen[klein(a.name)] = (namen[klein(a.name)] || 0) + 1; });
    l = l.filter(function (a) { return a.karte || namen[klein(a.name)] === 1; }).sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    return { angebote: l, offen: Math.max(0, e.preise.length - l.length), von: r.von, bis: r.bis, text: z.length > 0 };
  }
  var api = { VERSION: "0.1.0", lesen: lesen, eingabe: eingabe, stuecke: stuecke, anker: anker }; if (typeof module !== "undefined" && module.exports) module.exports = api; root.ProspektPdfKern = api;
})(typeof self !== "undefined" ? self : this);
