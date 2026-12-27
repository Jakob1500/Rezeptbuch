/*
 * Kombüse – Prospekt-Bild-Kern (27.12.2026)
 * Bereitet ein Prospektbild (Graustufen, ein Byte je Punkt) für die Texterkennung vor und findet große Preise, die sie übersieht:
 * helle Ziffern auf Farbe, hochgestellte Cent, schräge Störer, „-.99“. Rechnet nur, kein Netz, keine Oberfläche, kennt keine Wörter.
 */
(function (root) {
  "use strict";
  /** Bild um a (Bogenmaß) gerade drehen */
  function drehen(g, w, h, a) {
    var o = new Uint8Array(w * h).fill(128), c = Math.cos(a), s = Math.sin(a), cx = w / 2, cy = h / 2;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var u = c * (x - cx) - s * (y - cy) + cx, v = s * (x - cx) + c * (y - cy) + cy, i = u | 0, j = v | 0; if (u < 0 || v < 0 || i >= w - 1 || j >= h - 1) continue;
      var p = u - i, q = v - j, k = j * w + i; o[y * w + x] = (g[k] * (1 - p) + g[k + 1] * p) * (1 - q) + (g[k + w] * (1 - p) + g[k + w + 1] * p) * q;
    } return o;
  }
  /** Schatten herausrechnen: jeder Punkt im Vergleich zur Umgebung; auf dunklem Grund umgekehrt, damit helle Schrift dunkel wird */
  function flach(g, w, h) {
    var S = new Float64Array((w + 1) * (h + 1)), R = Math.round(w / 45), o = new Uint8Array(w * h), x, y;
    for (y = 0; y < h; y++) { var z = 0; for (x = 0; x < w; x++) { z += g[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + z; } }
    for (y = 0; y < h; y++) { var a = Math.max(0, y - R), b = Math.min(h, y + R + 1); for (x = 0; x < w; x++) { var c = Math.max(0, x - R), d = Math.min(w, x + R + 1), m = (S[b * (w + 1) + d] - S[a * (w + 1) + d] - S[b * (w + 1) + c] + S[a * (w + 1) + c]) / ((b - a) * (d - c)), v = g[y * w + x] + 6, e = m >= 95 ? v / m : 2 - v / Math.max(30, m); o[y * w + x] = Math.max(0, Math.min(255, 235 * Math.min(1, e))); } }
    return o;
  }
  function halb(g, w, h) { var W = w >> 1, H = h >> 1, o = new Uint8Array(W * H); for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var k = 2 * y * w + 2 * x; o[y * W + x] = (g[k] + g[k + 1] + g[k + w] + g[k + w + 1]) >> 2; } return o; }
  // Zusammenhängende Flächen einer Helligkeitsstufe
  function flaechen(g, w, h, stufe, hell, minH, maxH) {
    var da = new Uint8Array(w * h), st = new Int32Array(w * h), out = [], i, n = w * h; for (i = 0; i < n; i++) da[i] = hell ? g[i] > stufe : g[i] <= stufe;
    for (i = 0; i < n; i++) if (da[i]) {
      var sp = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, a = 0; st[sp++] = i; da[i] = 0;
      while (sp) { var p = st[--sp], x = p % w, y = (p / w) | 0; a++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && da[p - 1]) { da[p - 1] = 0; st[sp++] = p - 1; } if (x < w - 1 && da[p + 1]) { da[p + 1] = 0; st[sp++] = p + 1; } if (y > 0 && da[p - w]) { da[p - w] = 0; st[sp++] = p - w; } if (y < h - 1 && da[p + w]) { da[p + w] = 0; st[sp++] = p + w; } }
      var b = x1 - x0 + 1, k = y1 - y0 + 1; if (a < 4 || k > maxH || b > maxH * 1.3) continue; out.push({ x: x0, y: y0, w: b, h: k, a: a / (b * k), ziffer: k >= minH && b / k > 0.14 && b / k < 1.05 && a / (b * k) > 0.22 && (a / (b * k) < 0.88 || b / k < 0.45) });
    } return out;
  }
  // In einer Stufe: [Euro-Ziffern][Punkt?][zwei Cent-Ziffern, gleich groß oder kleiner und oben]
  function gruppen(f) {
    var z = f.filter(function (a) { return a.ziffer; }).sort(function (a, b) { return a.x - b.x; }), klein = f, out = [];
    function rechts(a, H, weit, steig) { var r = null; for (var i = 0; i < z.length; i++) { var b = z[i], l = b.x - a.x - a.w; if (l < -0.12 * H) continue; if (l > weit * H) { if (b.x > a.x + a.w + weit * H) break; continue; } if (b === a || Math.abs(b.h - a.h) > 0.13 * H) continue; var d = b.y + b.h - a.y - a.h; if (Math.abs(d - steig * (b.x - a.x)) > (steig === 0 ? 0.24 : 0.1) * H) continue; if (!r || b.x < r.x) r = b; } return r; }
    function trenner(a, b, H) { return klein.some(function (p) { var m = p.x + p.w / 2, u = a.y + a.h; return m > a.x + a.w * 0.8 && m < b.x + b.w * 0.2 && p.h < 0.52 * H && p.w < 0.4 * H && p.h > 0.06 * H && Math.abs(p.y + 0.09 * H - u) < 0.36 * H && p.y > a.y + 0.6 * H; }); }
    z.forEach(function (a) {
      var H = a.h, reihe = [a], sep = -1, c = a, n; // nach rechts sammeln
      while (reihe.length < 6 && (n = rechts(c, H, 0.66, 0))) { var t = trenner(c, n, H), l = n.x - c.x - c.w; if (!t && l > 0.24 * H) break; if (t && sep >= 0) break; if (t) sep = reihe.length; reihe.push(n); c = n; if (sep >= 0 && reihe.length === sep + 2) break; }
      if (sep >= 1 && sep <= 3 && reihe.length === sep + 2) { var danach = rechts(c, H, 0.13, 0); if (!danach || danach.x - c.x - c.w > 0.13 * H) out.push({ z: reihe, euro: sep, art: "zeile", H: H }); return; }
      if (sep < 0) { // hochgestellte Cent
        for (var k = Math.min(3, reihe.length); k >= 1; k--) { var e = reihe[k - 1]; if (k < reihe.length) break; var sup = z.filter(function (b) { var l = b.x - e.x - e.w; return b.h > 0.28 * H && b.h < 0.78 * H && l > -0.1 * H && l < 1.5 * H && b.y - e.y < 0.2 * H && e.y - b.y < 0.32 * H; }); if (sup.length < 2) break; var s1 = sup[0]; if (s1.x - e.x - e.w > (trenner(e, s1, H) ? 0.75 : 0.42) * H) break; var s2 = sup.filter(function (b) { return b !== s1 && Math.abs(b.h - s1.h) < 0.13 * s1.h + 1 && b.x - s1.x - s1.w > -0.12 * s1.h && b.x - s1.x - s1.w < 0.3 * s1.h; })[0]; if (!s2) break; var s3 = sup.some(function (b) { return b !== s2 && b.x > s2.x + s2.w * 0.8 && b.x - s2.x - s2.w < 0.13 * s1.h && Math.abs(b.h - s1.h) < 0.13 * s1.h; }); if (!s3) out.push({ z: reihe.concat([s1, s2]), euro: k, art: "hoch", H: H }); }
        // „-.99“: Strich, Punkt, zwei Ziffern
        if (reihe.length >= 2) { var li = a.x, m = a.y + H / 2, punkt = klein.filter(function (p) { return p.x + p.w <= li + 1 && li - p.x < 0.5 * H && p.h < 0.45 * H && p.w < 0.36 * H && p.y > a.y + 0.6 * H; })[0], strich = punkt && klein.filter(function (p) { return p.w > 1.3 * p.h && p.w > 0.18 * H && p.w < 1.1 * H && p.x + p.w <= punkt.x + 0.12 * H && punkt.x - p.x - p.w < 0.35 * H && Math.abs(p.y + p.h / 2 - m) < 0.3 * H; })[0], drei = reihe[2] && reihe[2].x - reihe[1].x - reihe[1].w < 0.13 * H; if (strich && !drei) out.push({ z: reihe.slice(0, 2), euro: 0, art: "strich", H: H, links: strich.x }); }
      }
    }); return out;
  }
  function kasten(q) { var x = q.links != null ? q.links : 1e9, y = 1e9, r = 0, u = 0; q.z.forEach(function (a) { x = Math.min(x, a.x); y = Math.min(y, a.y); r = Math.max(r, a.x + a.w); u = Math.max(u, a.y + a.h); }); return { x: x, y: y, w: r - x, h: u - y }; }
  /**
   * Preisfelder finden: [{ x, y, w, h, hoehe (Ziffernhöhe), euro: Anzahl Euro-Ziffern (0 = „-.99“), ziffern: Anzahl, art, stufen, bild: { g, w, h } }]
   * bild = Ziffern sauber nebeneinander, dunkel auf hell, gleich groß. Es wird einzeln gelesen und muss genau „ziffern“ Ziffern ergeben.
   */
  function preisfelder(g, w, h) {
    var k = halb(g, w, h), W = w >> 1, H = h >> 1, alle = [], minH = 11, maxH = Math.round(H / 5);
    for (var s = 24; s <= 232; s += 16) for (var hell = 0; hell < 2; hell++) { var f = flaechen(k, W, H, s, hell, minH, maxH); if (f.length < 9000) gruppen(f).forEach(function (q) { q.k = kasten(q); q.s = s; q.hell = hell; alle.push(q); }); }
    // gleiche Stelle in mehreren Stufen zusammenfassen
    var o = []; alle.sort(function (a, b) { return b.z.length - a.z.length || b.H - a.H; }).forEach(function (q) { var p = o.filter(function (r) { var ix = Math.min(q.k.x + q.k.w, r.k.x + r.k.w) - Math.max(q.k.x, r.k.x), iy = Math.min(q.k.y + q.k.h, r.k.y + r.k.h) - Math.max(q.k.y, r.k.y); return ix > 0 && iy > 0 && ix * iy > 0.4 * Math.min(q.k.w * q.k.h, r.k.w * r.k.h); })[0]; if (!p) o.push({ k: q.k, l: [q] }); else p.l.push(q); });
    return o.map(function (p) {
      var je = {}; p.l.forEach(function (q) { var a = q.hell + "|" + q.euro + "|" + q.z.length + "|" + q.art; (je[a] = je[a] || []).push(q); }); var r = Object.keys(je).map(function (a) { return je[a]; }).sort(function (a, b) { return b.length - a.length; }), l = r[0].sort(function (a, b) { return a.s - b.s; }), q = l[l.length >> 1];
      return { x: q.k.x * 2, y: q.k.y * 2, w: q.k.w * 2, h: q.k.h * 2, hoehe: q.H * 2, euro: q.euro, ziffern: q.z.length, art: q.art, stufen: l.length, streit: r[1] ? r[1].length : 0, bild: streifen(g, w, h, q) };
    }).filter(function (p) { return p.stufen >= 2; });
  }
  function streifen(g, w, h, q) {
    var hoch = 44, luft = 9, rand = 16, teil = q.z.map(function (a) { return Math.max(6, Math.round((a.w + 1) / (a.h + 1) * hoch)); }), W = teil.reduce(function (a, b) { return a + b + luft; }, rand * 2 - luft), H = hoch + rand * 2, o = new Uint8Array(W * H).fill(255), x0 = rand;
    var e = q.z[0], c = q.art === "hoch" ? q.z[q.euro - 1] : q.z[q.z.length - 1], st = c.x - e.x > e.h * 0.6 ? (c.y + c.h - e.y - e.h) / (c.x - e.x) : 0; if (Math.abs(st) < 0.03) st = 0; // schräger Störer
    q.z.forEach(function (a, n) {
      var X = a.x * 2 - 1, Y = a.y * 2 - 1, B = a.w * 2 + 2, T = a.h * 2 + 2, v = [], x, y; for (y = 0; y < T; y += 2) for (x = 0; x < B; x += 2) { var k = Math.min(h - 1, Math.max(0, Y + y)) * w + Math.min(w - 1, Math.max(0, X + x)); v.push(g[k]); } v.sort(function (a, b) { return a - b; });
      var dunkel = v[Math.floor(v.length * 0.08)], hell = v[Math.floor(v.length * 0.92)], sp = Math.max(20, hell - dunkel);
      for (y = 0; y < hoch; y++) for (x = 0; x < teil[n]; x++) { var u = (x + 0.5) / teil[n] * B, r = (y + 0.5) / hoch * T, px = Math.round(X + u - st * (r - T / 2)), py = Math.round(Y + r + st * (u - B / 2)); if (px < 0 || py < 0 || px >= w || py >= h) continue; var t = (g[py * w + px] - dunkel) / sp; if (q.hell) t = 1 - t; o[(y + rand) * W + x0 + x] = Math.max(0, Math.min(255, 255 * t)); }
      x0 += teil[n] + luft;
    }); return { g: o, w: W, h: H };
  }
  var P = { drehen: drehen, flach: flach, preisfelder: preisfelder }; if (typeof module !== "undefined" && module.exports) module.exports = P; else root.ProspektBildKern = P;
})(typeof self !== "undefined" ? self : this);
