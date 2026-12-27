/*
 * Kombüse – Prospekt-Kern (27.12.2026)
 * Macht aus den Wörtern der Texterkennung (mit Lage) und den einzeln gelesenen Preisfeldern (prospekt-bild-kern.js) Angebote.
 * Rechnet nur: kein Bild, kein Netz, keine Oberfläche. Grundsatz: lieber auslassen als falsch. Was nicht eindeutig ist, steht in „offen“.
 */
(function (root) {
  "use strict";
  var knoten = typeof module !== "undefined" && module.exports, A = knoten ? require("./angebote-kern.js") : root.AngeboteKern, S = knoten ? require("./sparen-kern.js") : root.SparenKern;
  var TAG = 86400000, PACKWORT = "Packung|Pack|Pckg|Becher|Dose|Schale|Glas|Beutel|Tafel|Stück|Netz|Flasche|Tüte|Karton|Tube|Riegel|Kiste";
  var UVP = /\b(uvp|statt|bisher|vorher|sonst|einzeln|regulär|normalpreis)\b/i, KARTE = /\b(app|karte|kundenkarte|\w+card|card|bonuskarte|vorteilskarte|coupon|mitglieder)\b/i, FUSS = /solange der vorrat|ohne deko|irrtum|druckfehler|haushaltsübliche/i;
  var mitte = function (l) { var s = l.slice().sort(function (a, b) { return a - b; }); return s.length ? s[s.length >> 1] : 0; };
  var buchstaben = function (t) { return t.replace(/[^A-Za-zÄÖÜäöüßéèâ]/g, ""); };

  // ------------------------------------------------------------------ Wörter → Zeilen
  /** Tesseract-TSV → [{ t, x, y, w, h, c, z }] ; z = Zeilenkennung */
  function woerter(tsv) { return String(tsv || "").split("\n").map(function (z) { return z.split("\t"); }).filter(function (f) { return f.length > 11 && f[0] === "5" && f[11].trim(); }).map(function (f) { return { t: f[11].trim().slice(0, 60), x: +f[6], y: +f[7], w: +f[8], h: +f[9], c: +f[10], z: f[2] + "." + f[3] + "." + f[4] }; }); }
  function zeilenAus(w) {
    var m = {}, out = []; w.forEach(function (a) { if (!/[A-Za-zÄÖÜäöü0-9€=%–—-]/.test(a.t) || a.c < 20 && !/\d/.test(a.t)) return; (m[a.z] = m[a.z] || []).push(a); });
    Object.keys(m).forEach(function (k) { var l = m[k].sort(function (a, b) { return a.x - b.x; }), akt = null, hoch = mitte(l.map(function (a) { return a.h; })); l.forEach(function (a) { if (akt && a.x - akt[akt.length - 1].x - akt[akt.length - 1].w > 1.7 * hoch) akt = null; if (!akt) out.push(akt = []); akt.push(a); }); });
    return out.map(zeile);
  }
  function zeile(l) {
    var x = Math.min.apply(null, l.map(function (a) { return a.x; })), y = Math.min.apply(null, l.map(function (a) { return a.y; })), r = Math.max.apply(null, l.map(function (a) { return a.x + a.w; })), u = Math.max.apply(null, l.map(function (a) { return a.y + a.h; })), n = 0, c = 0; l.forEach(function (a) { n += a.t.length; c += a.t.length * a.c; });
    var t = text(l.map(function (a) { return a.t; }).join(" ")), h = mitte(l.filter(function (a) { return a.t.length > 1; }).map(function (a) { return a.h / (/[gpqyjß,;()]/.test(a.t) ? 1.24 : 1); })) || l[0].h; return { t: t, x: x, y: y, w: r - x, h: u - y, schrift: h, c: c / n };
  }
  // übliche Lesefehler: „400-8-Dose“, „200-g8-Becher“, „1kg=“
  function text(t) { return t.replace(new RegExp("(\\d)\\s*-\\s*(?:g[89]|[89]|q)\\s*-\\s*(?=" + PACKWORT + ")", "g"), "$1-g-").replace(/(\d)\s*-\s*[|I1]\s*-\s*(?=Packung|Flasche|Tüte)/g, "$1-l-").replace(/^(\(?)[Il|1]\s?[l1I|]\s?(?==)/, "$1 1 l ").replace(/(\d\s?[x×]\s?\d[.,]\d)\s?[1I|](?=\s|$)/, "$1 l").replace(/(\d\s?[x×]\s?\d[.,]\d)[1I|]\s?-?\s?[1Il|]\s?[1Il|]\s?=/, "$1 l 1 l =").replace(/(\d)\s?-\s?mi\b/g, "$1-ml").replace(/(^|[\s(,])[1Iil|ı]\s?k[g3q]g?\s?[-=:]\s?(?=\d)/g, "$1 1 kg = ").replace(/([\s(,])[1Il|]\s?[1Il|]\s?=/g, "$1 1 l =").replace(/(\b1 (?:kg|l) =\s?€?\s?\d{1,2})(\d{2})(?=\D|$)(?![.,]\d)/g, "$1,$2").replace(/^je\s?[lI|1i]\s?kg\b/, "je 1 kg").replace(/^je\s?(\d+)\s?(g|kg|ml|l)\b/, "je $1 $2").replace(/^[Il|]\s?(?=kg\b)/, "1 ").replace(/\b1\.?\s?(kg|l)\s?=/g, "1 $1 =").replace(/^[^A-Za-zÄÖÜäöüß0-9(€]+/, "").replace(/[|_~»«]+/g, "").replace(/\s+/g, " ").trim(); }
  /** Mehrere Durchgänge zusammenlegen: je Stelle die beste Lesung, die anderen bleiben als Gegenprobe */
  function zeilen(durchgaenge) {
    var alle = []; (durchgaenge || []).forEach(function (d, n) { zeilenAus(typeof d === "string" ? woerter(d) : (d || []).filter(function (a) { return a && typeof a.t === "string"; }).map(function (a, i) { return Object.assign({ c: 90, z: "z" + i }, a); })).forEach(function (z) { z.n = n; alle.push(z); }); });
    alle = alle.filter(function (z) { return z.t && z.h > 5; }).sort(function (a, b) { return b.c * Math.min(30, b.t.length) - a.c * Math.min(30, a.t.length); }); var o = [];
    alle.forEach(function (z) { var p = o.filter(function (q) { var iy = Math.min(z.y + z.h, q.y + q.h) - Math.max(z.y, q.y), ix = Math.min(z.x + z.w, q.x + q.w) - Math.max(z.x, q.x); return iy > 0.5 * Math.min(z.h, q.h) && ix > 0.4 * Math.min(z.w, q.w); })[0]; if (p) { if (p.auch.indexOf(z.t) === -1) p.auch.push(z.t); if (z.w > 0.8 * p.w) p.hs.push(z.schrift); } else { z.auch = [z.t]; z.hs = [z.schrift]; o.push(z); } });
    o.forEach(function (z) { z.hs.sort(function (a, b) { return a - b; }); z.schrift = z.hs[(z.hs.length - 1) >> 1]; });
    // Bruchstücke derselben Zeile verbinden: „Zartbittersch“ + „okolade“, „500-“ + „g-Packung“
    for (var i = 0; i < o.length; i++) for (var j = 0; j < o.length; j++) { var a = o[i], b = o[j]; if (a === b || b.x < a.x) continue; var H = Math.max(a.schrift, b.schrift), l = b.x - a.x - a.w; if (l < -0.6 * H || l > 0.75 * H || Math.min(a.schrift, b.schrift) < 0.68 * H || Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) < 0.55 * Math.min(a.h, b.h) || /\d[.,]\d{2}\D{0,3}$/.test(a.t) && !/=/.test(a.t)) continue;
      var t = [], fuge = l < 0.17 * H ? "" : " "; a.auch.slice(0, 4).forEach(function (p) { b.auch.slice(0, 4).forEach(function (q) { t.push(text(p + fuge + q)); }); }); a.w = Math.max(a.x + a.w, b.x + b.w) - a.x; a.h = Math.max(a.y + a.h, b.y + b.h) - Math.min(a.y, b.y); a.y = Math.min(a.y, b.y); a.c = Math.min(a.c, b.c); a.schrift = H; a.t = t[0]; a.auch = t; o.splice(j, 1); i = -1; break; }
    return o.filter(function (z) { return z.c >= 50 || z.auch.some(function (t) { return grund(t); }); }).sort(function (a, b) { return a.y + a.h / 2 - b.y - b.h / 2; });
  }

  // ------------------------------------------------------------------ Grundpreis, Menge, Datum
  /** „1 kg = 4,98“, „(1 l = 0,99)“, „4,98 €/kg“, „100 g = 0,45“ → { cent, je, art } */
  function grund(t) {
    var m = t.match(/(\d{1,4})?\s*[-.]?\s*(kg|g|l|ml|stück|stk)\.?\s*[=:]\s*€?\s*(\d{1,3})[.,]\s?(\d{2})(?!\d)/i), e, je, c; if (m) { je = m[1] ? +m[1] : 1; e = m[2]; c = +m[3] * 100 + +m[4]; }
    else { m = t.match(/(\d{1,3})[.,](\d{2})\s*€?\s*\/\s*(\d{1,4})?\s*(kg|g|l|ml|stück|stk)\b/i); if (!m) return null; je = m[3] ? +m[3] : 1; e = m[4]; c = +m[1] * 100 + +m[2]; }
    e = e.toLowerCase(); if (!c || !je) return null; return { cent: c, je: e === "kg" || e === "l" ? je * 1000 : je, art: e === "kg" || e === "g" ? "g" : e === "l" || e === "ml" ? "ml" : "stk" };
  }
  function ohneGrund(t) { return t.replace(/\(?\s*(\d{1,4}\s*)?[-.]?\s*(kg|g|l|ml|stück|stk)\.?\s*[=:].*$/i, "").replace(/\d{1,3}[.,]\d{2}\s*€?\s*\/.*$/, "").trim(); }
  function menge(t) {
    t = ohneGrund(t); if (!t || t.length > 90) return null; if (!/\d\s*-?\s*(kg|g|l|ml|cl|stück|stk|er\b)|\b(stück|bund|kopf|lose|kg-preis|je kg)\b/i.test(t)) return null; var m = A.parseMenge(t); if (!m) return null;
    if (m.g > 25000 || m.ml > 30000 || m.g < 5 || m.ml < 10 || m.stk > 100) return null; return m;
  }
  /** Stimmt der Preis mit Grundpreis und Menge überein? true, false oder null (nicht prüfbar) */
  function probe(cent, g, m) { if (!g || !m) return null; var q = m[g.art]; if (!q) return null; var spiel = 0.5 * q / g.je + 0.6; return Math.abs(cent - g.cent * q / g.je) <= Math.max(spiel, 1); }
  function tagNr(j, m, t) { var x = Date.UTC(j, m - 1, t), d = new Date(x); return d.getUTCMonth() === m - 1 && d.getUTCDate() === t ? x / TAG : null; }
  function tagText(n) { return n == null ? null : new Date(n * TAG).toISOString().slice(0, 10); }
  function heuteNr(h) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof h === "string" ? h : ""); if (m) return tagNr(+m[1], +m[2], +m[3]); var d = h instanceof Date ? h : new Date(); return tagNr(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
  var WOTA = ["so", "mo", "di", "mi", "do", "fr", "sa"], MON = ["jan", "feb", "mär", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "dez"];
  /** „Mo. 29.12. – Sa. 3.1.“, „4. bis 9. Januar“, „ab Donnerstag, 31.12.“ → { von, bis }. Wochentag und Dauer sind die Gegenprobe; passt etwas nicht: null */
  function zeitraum(t, heute) {
    t = String(t || "").toLowerCase().replace(/maerz|marz/g, "märz"); var h = heuteNr(heute), l = [], re = /(?:\b(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|mo|di|mi|do|fr|sa|so)\b\.?,?\s*(?:den\s*)?)?\b(\d{1,2})\s?\.\s?(?:(\d{1,2})\s?(?:\.|(?=\s|-|–|$))\s?(20\d{2}|\d{2}(?![\d.,]))?|\s?(jan|feb|mär|apr|mai|jun|jul|aug|sep|okt|nov|dez)[a-zä]*\.?\s*(20\d{2})?)?/g, m;
    while ((m = re.exec(t))) { if (!m[0]) { re.lastIndex++; continue; } var mo = m[3] ? +m[3] : m[5] ? MON.indexOf(m[5]) + 1 : null; if (+m[2] < 1 || +m[2] > 31 || mo > 12) continue; l.push({ wt: m[1] ? WOTA.indexOf(m[1].slice(0, 2)) : null, t: +m[2], m: mo, j: m[4] || m[6] ? +(m[4] || m[6]) % 100 + 2000 : null, i: m.index, e: m.index + m[0].length }); }
    function nr(a, ab) { if (!a.m) return null; var j0 = new Date(h * TAG).getUTCFullYear(), k = (a.j ? [a.j] : [j0 - 1, j0, j0 + 1]).map(function (j) { return tagNr(j, a.m, a.t); }).filter(function (n) { return n != null && (ab == null || n >= ab); }); if (!k.length) return null; k.sort(function (x, y) { return ab != null ? x - y : Math.abs(x - h) - Math.abs(y - h); }); return a.wt != null && new Date(k[0] * TAG).getUTCDay() !== a.wt ? null : k[0]; }
    for (var i = 0; i + 1 < l.length; i++) { var a = l[i], b = l[i + 1], zw = t.slice(a.e, b.i); if (!/^\s*(-|–|—|bis( zum)?|bis einschließlich|und)?\s*$/.test(zw) || !/[-–—]|bis|und/.test(zw) || !b.m) continue; if (!a.m) a = Object.assign({}, a, { m: b.m, j: b.j }); if (b.j && !a.j) a = Object.assign({}, a, { j: a.m > b.m ? b.j - 1 : b.j }); var v = nr(a), e = v == null ? null : nr(b, v); if (v == null || e == null || e - v > 45 || Math.abs(v - h) > 200) return { von: null, bis: null, schlecht: true }; return { von: tagText(v), bis: tagText(e) }; }
    for (i = 0; i < l.length; i++) { var vor = t.slice(0, l[i].i); if (l[i].m && l.length === 1 && !/bis|[-–—]/.test(t.slice(l[i].e)) && /\bab\s*$/.test(vor)) { v = nr(l[i]); if (v != null) return { von: tagText(v), bis: null }; } if (l[i].m && l.length === 1 && !/\d/.test(vor) && /\bbis\s*$/.test(vor)) { e = nr(l[i]); if (e != null) return { von: null, bis: tagText(e) }; } }
    return null;
  }

  // ------------------------------------------------------------------ Preisfelder prüfen
  function schnitt(a, b) { var x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return x > 0 && y > 0 ? x * y : 0; }
  function abstand(a, b) { var x = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w)), y = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h)); return Math.sqrt(x * x + y * y); }
  /** Ein Preisfeld gilt nur, wenn alle Lesungen dieselben Ziffern ergeben und die Anzahl stimmt */
  function preisWert(p) {
    var l = (p.gelesen || []).map(function (s) { return String(s).trim(); }); if (l.length < 2) return null; var z = l.map(function (s) { return s.replace(/[.,]/g, ""); }); if (z.some(function (s) { return s !== z[0]; }) || !/^\d+$/.test(z[0]) || z[0].length !== p.ziffern) return null;
    if (p.euro > 1 && z[0][0] === "0") return null; var c = +z[0]; return c >= 5 && c <= 20000 ? c : null;
  }
  function preise(eingabe, Z, offen) {
    var out = []; (eingabe.preise || []).forEach(function (p) {
      var c = preisWert(p), k = { x: p.x, y: p.y, w: p.w, h: p.h, hoehe: p.hoehe || p.h, cent: c, uvp: false, karte: "" }; if (c == null) { if (p.stufen > 4 && (p.gelesen || []).some(function (s) { return /^\d+$/.test(s); })) offen.push({ grund: "preis unleserlich", x: p.x, y: p.y, w: p.w, h: p.h }); return; }
      var dazu = Z.filter(function (z) { return schnitt(z, k) > 0.35 * Math.min(z.w * z.h, k.w * k.h) && z.schrift < 2.2 * k.hoehe; }), weg = false;
      dazu.forEach(function (z) { var ja = 0, nein = 0; z.auch.forEach(function (t) {
        if (grund(t) || /\d{1,2}\.\s?\d{1,2}\.|\d\d\s*%|\/\s*(kg|l|stück)\b|\b(kg|l|g|ml)\s*=/i.test(t) || /=\s*€?\s*\d/.test(t)) weg = true; if (S.mehrkaufLesen(t, 1) || /\b\d+\s*für\b|\bab\s*\d/i.test(t)) weg = true; if (UVP.test(t)) k.uvp = k.uvp || lage(t, c);
        var w = t.match(/^\D{0,3}(\d{1,3})[.,](\d{2})\s*[*€]*$/); if (w) { if (+w[1] * 100 + +w[2] === c) ja++; else nein++; } }); if (nein > ja) k.streit = true; });
      if (weg) return; k.zeilen = dazu; out.push(k);
    });
    // zweite Lesung derselben Stelle nicht doppelt
    return out.filter(function (a, i) { return !out.some(function (b, j) { return j < i && schnitt(a, b) > 0.4 * Math.min(a.w * a.h, b.w * b.h); }); });
  }
  // „bisher 3,99 2,79 €“: steht unser Betrag direkt hinter dem Wort, ist es der alte Preis
  function lage(t, c) { var m = t.match(/(uvp|statt|bisher|vorher|sonst|einzeln|regulär|normalpreis)\W*(\d{1,3})[.,](\d{2})/i); return m ? +m[2] * 100 + +m[3] === c : !/\d[.,]\d{2}/.test(t); }

  // ------------------------------------------------------------------ Textblöcke = Artikel
  function bloecke(Z) {
    var B = []; Z.forEach(function (z) {
      var b = B.filter(function (b) { var l = b.z[b.z.length - 1], s = Math.max(l.schrift, z.schrift), d = z.y + z.h / 2 - l.y - l.h / 2 - (Math.min(l.h, 1.3 * l.schrift) + Math.min(z.h, 1.3 * z.schrift)) / 2; if (d < -0.6 * Math.min(l.h, z.h) || d > 0.95 * Math.min(s, 1.6 * Math.min(l.schrift, z.schrift))) return false; return Math.abs(l.x - z.x) < 1.3 * s || Math.abs(b.x - z.x) < 1.3 * s || Math.abs(l.x + l.w / 2 - z.x - z.w / 2) < 0.6 * s || Math.abs(l.x + l.w - z.x - z.w) < 0.4 * s; }).sort(function (p, q) { return Math.abs(p.x - z.x) - Math.abs(q.x - z.x); })[0];
      if (!b) B.push(b = { z: [], x: z.x, y: z.y, w: 0, h: 0 }); b.z.push(z); var r = Math.max(b.x + b.w, z.x + z.w), u = Math.max(b.y + b.h, z.y + z.h); b.x = Math.min(b.x, z.x); b.y = Math.min(b.y, z.y); b.w = r - b.x; b.h = u - b.y;
    });
    // Namen stehen auf einer Seite in ähnlicher Größe. Ist die größte Zeile viel kleiner, fehlt der Name und da steht nur die Marke
    B = B.map(artikel).filter(Boolean); var ueblich = mitte(B.map(function (b) { return wucht(b.nz); })); return B.filter(function (b) { return wucht(b.nz) > 0.78 * ueblich; });
  }
  // Wie groß wirkt die Zeile? Höhe allein schwankt je nach Durchgang, die Breite je Buchstabe zeigt auch Fettdruck
  function wucht(z) { return Math.sqrt(z.schrift * 1.7 * z.w / Math.max(3, z.t.length)); }
  function artikel(b) {
    b.gp = []; b.mengen = []; b.z.forEach(function (z) { z.auch.forEach(function (t) { var g = grund(t), m = menge(t); if (g && !b.gp.some(function (x) { return x.cent === g.cent && x.je === g.je && x.art === g.art; })) b.gp.push(g); if (m) { var k = JSON.stringify(m), da = b.mengen.filter(function (x) { return x.k === k; })[0]; if (da) da.n++; else b.mengen.push({ k: k, m: m, n: 1, haupt: t === z.t }); } }); });
    b.mengen.sort(function (p, q) { return q.haupt - p.haupt || q.n - p.n; });
    var n = b.z.map(function (z) { return { z: z, t: ohneMenge(z.t) }; }).filter(function (x) { return buchstaben(x.t).length >= 3 && !/^(je|pro|per|ab|nur|ca)?\W*\d+\s*(g|kg|ml|cl|l|stk|stück)?\W*$/i.test(x.t) && !/^(je|pro|per)\s?\d/i.test(x.t) && !UVP.test(x.t) && !KARTE.test(x.t) && !/^(je|pro|per|gültig|angebot|aktion)\b[\s\S]{0,6}$/i.test(x.t) && !new RegExp("^(verschiedene sorten|aus der region|aus eigener|" + PACKWORT + ")\\b", "i").test(x.t); });
    if (!n.length || !(b.mengen.length || b.gp.length)) return null; var gross = Math.max.apply(null, n.map(function (x) { return wucht(x.z); })), i = 0; while (wucht(n[i].z) < 0.9 * gross) i++; var name = n[i].t, sch = wucht(n[i].z); b.nz = n[i].z; b.nc = n[i].z.c;
    if (n[i + 1] && wucht(n[i + 1].z) > 0.93 * sch && gross > 1.12 * mitte(n.map(function (x) { return wucht(x.z); })) && n.length > 2 && b.z.indexOf(n[i + 1].z) === b.z.indexOf(n[i].z) + 1) name += " " + n[i + 1].t; // Name über zwei Zeilen
    b.name = name.slice(0, 80); b.marke = ""; n.forEach(function (x, j) { if (j !== i && !b.marke && name.indexOf(x.t) === -1 && x.t.length <= 30 && Math.abs(j - i) <= 1) b.marke = x.t.replace(/^von\s+/i, ""); }); if (b.nc < 60) return null; return b;
  }
  function ohneMenge(t) { return ohneGrund(t).replace(new RegExp("\\b(je\\s+)?(\\d+\\s*[x×]\\s*)?\\d+([.,]\\d+)?\\s*-?\\s*(kg|g|ml|l|cl|stück|stk)\\b(-(" + PACKWORT + ")\\w*)?.*$", "i"), "").replace(/\b(je\s+)?(stück|kg-preis)$/i, "").replace(/^[\s,·:;()*-]+|[\s,·:;()*-]+$/g, "").trim(); }

  // ------------------------------------------------------------------ Alles zusammen
  /**
   * eingabe: { durchgaenge: [TSV oder [{t,x,y,w,h,c,z}]], preise: [{ x, y, w, h, hoehe, euro, ziffern, stufen, gelesen: [Lesung, …] }] }, o: { heute }
   * → { angebote: [{ name, marke, preisCent, packung, mehrkauf, karte, von, bis, sicherheit: "geprueft" | "gelesen", x, y, w, h }], offen: [{ grund, name?, x, y, w, h }], von, bis }
   * geprueft = Preis, Menge und Grundpreis passen rechnerisch zusammen. gelesen = Lage auf der Seite ist eindeutig, aber nichts zum Nachrechnen da.
   */
  function lesen(eingabe, o) {
    o = o || {}; eingabe = eingabe || {}; var offen = [], Z = zeilen(eingabe.durchgaenge), P = preise(eingabe, Z, offen), zeit = null, zeiten = []; if (!Z.length) return { angebote: [], offen: offen, von: null, bis: null };
    Z.forEach(function (z) { for (var i = 0; i < z.auch.length; i++) { var r = zeitraum(z.auch[i], o.heute); if (r) z.datum = true; if (r && !r.schlecht) { z.zeit = r; if (!zeiten.some(function (x) { return x.von === r.von && x.bis === r.bis; })) zeiten.push(r); break; } } if (/\d{1,2}\.\s?\d{1,2}\./.test(z.t)) z.datum = true; });
    // „28.12.“ und „bis 2.1.“ stehen manchmal als zwei Stücke in einer Zeile
    var dz = Z.filter(function (z) { return /\d{1,2}\.\s?\d{1,2}|\d{1,2}\./.test(z.t) && !grund(z.t) && !menge(z.t); }); dz.forEach(function (a) { dz.forEach(function (b) { var l = b.x - a.x - a.w; if (a === b || l < 0 || l > 4 * a.schrift || Math.abs(a.y + a.h / 2 - b.y - b.h / 2) > 0.7 * Math.max(a.schrift, b.schrift)) return; var r = zeitraum(a.t + " " + b.t, o.heute); if (r && r.von && r.bis) { a.datum = b.datum = true; if (!zeiten.some(function (x) { return x.von === r.von && x.bis === r.bis; })) zeiten.push(r); } }); });
    var ganz = zeiten.filter(function (r) { return r.von && r.bis; }); var rest_ = dz.some(function (z) { if (!/(^|[^\d.,])\d{1,2}\.\s?\d{1,2}\./.test(z.t) || z.zeit && z.zeit.von && z.zeit.bis || !ganz.length) return false; var tage = [ganz[0].von, ganz[0].bis].map(function (d) { return +d.slice(8) + "." + +d.slice(5, 7); }); return (z.t.match(/\d{1,2}\.\s?\d{1,2}(?=\.)/g) || []).some(function (d) { return tage.indexOf(d.replace(/\s/g, "").split(".").map(Number).join(".")) === -1; }); }); // ein anderes Datum, das wir nicht einordnen können
    if (ganz.length === 1 && !rest_) zeit = ganz[0];  // zwei verschiedene Zeiträume auf einer Seite: lieber keiner
    var frei = Z.filter(function (z) { return !z.datum && !FUSS.test(z.t) && !P.some(function (p) { return p.zeilen.indexOf(z) !== -1 && buchstaben(z.t).length < 4; }); });
    var mk = [], kart = []; frei = frei.filter(function (z) { var m = z.auch.map(function (t) { return S.mehrkaufLesen(t, 100) && t; }).filter(Boolean)[0]; if (m) { mk.push({ z: z, t: m }); return false; } if (KARTE.test(z.t) && !menge(z.t)) { kart.push(z); return false; } if (UVP.test(z.t) && !menge(z.t)) { P.forEach(function (p) { if (abstand(z, p) < 0.9 * p.hoehe && Math.abs(z.y + z.h / 2 - p.y - p.h / 2) < 0.6 * p.h && z.x < p.x && !/\d[.,]\d{2}/.test(z.t)) p.uvp = true; }); return false; } return /[A-Za-zÄÖÜäöü]{2}|\d\s?[gl]\b/.test(z.t); });
    // Kartenpreis: das Wort steht direkt darüber, darunter oder davor
    kart.forEach(function (z) { var n = P.map(function (p) { return { p: p, d: abstand(z, p) }; }).sort(function (a, b) { return a.d - b.d; })[0]; if (n && n.d < 0.9 * Math.max(n.p.hoehe, z.schrift)) n.p.karte = /\bapp\b/i.test(z.t) ? "app" : /coupon/i.test(z.t) ? "coupon" : "karte"; });
    // einzeln stehender Grundpreis („4,98 €/kg“ unter dem Preis): gehört zum Preis daneben
    var lose = []; var B = bloecke(frei), imBlock = []; B.forEach(function (b) { imBlock = imBlock.concat(b.z); }); frei.forEach(function (z) { if (imBlock.indexOf(z) === -1) z.auch.forEach(function (t) { var g = grund(t); if (g) lose.push({ z: z, g: g }); }); }); lose.forEach(function (l) { var n = P.map(function (p) { return { p: p, d: abstand(p, l.z) }; }).sort(function (a, b) { return a.d - b.d; })[0]; if (n && n.d < 0.8 * n.p.hoehe) (n.p.gp = n.p.gp || []).push(l.g); });
    var normal = P.filter(function (p) { return !p.uvp && !p.karte && !p.streit; }), paare = [];
    // 1. Nachrechnen: Preis = Grundpreis × Menge
    normal.forEach(function (p) { B.forEach(function (b) { b.gp.concat(p.gp || []).forEach(function (g) { b.mengen.forEach(function (m) { if (probe(p.cent, g, m.m)) paare.push({ p: p, b: b, m: m.m, d: abstand(p, b), sicher: "geprueft" }); }); }); }); });
    paare.sort(function (a, b) { return a.d - b.d; }); var fest = [], weit = 18 * mitte(B.map(function (b) { return b.nz.schrift; })); paare.forEach(function (q) { if (!q.p.zu && !q.b.zu && (q.d < weit || q.d < 2.6 * weit && Math.abs(q.p.y + q.p.h / 2 - q.b.y - q.b.h / 2) < 0.8 * q.p.h)) { q.p.zu = q.b.zu = q; fest.push(q); } });
    // 2. Ohne Nachrechnen: gleiche Lage zum Text wie bei den geprüften Paaren dieser Seite
    function versatz(p, b) { return { l: p.x - b.x, r: p.x + p.w - b.x, o: p.y + p.h - b.y, u: p.y - b.y - b.h, n: p.y + p.h / 2 - b.nz.y - b.nz.h / 2 }; }
    var muster = fest.map(function (q) { return versatz(q.p, q.b); });
    function passt(p, b) { var v = versatz(p, b), t = 0.55 * p.hoehe; return muster.filter(function (m) { return (Math.abs(m.l - v.l) < t || Math.abs(m.r - v.r) < t) && (Math.abs(m.o - v.o) < t || Math.abs(m.u - v.u) < t || Math.abs(m.n - v.n) < t); }).length; }
    function rest() { return { p: normal.filter(function (p) { return !p.zu; }), b: B.filter(function (b) { return !b.zu; }) }; }
    function widerspruch(p, b) { var g0 = b.gp.concat(p.gp || []); return g0.length && b.mengen.length && b.mengen.some(function (m) { return g0.some(function (g) { return probe(p.cent, g, m.m) === false; }); }); } // Grundpreis da, passt aber nicht
    var R = rest(), kand = []; R.p.forEach(function (p) { R.b.forEach(function (b) { var n = passt(p, b); if (n >= 2 || n >= 1 && muster.length <= 2) kand.push({ p: p, b: b, n: n, d: abstand(p, b) }); }); });
    kand.forEach(function (k) { if (kand.some(function (q) { return q !== k && (q.p === k.p || q.b === k.b); })) k.zwei = true; }); kand.forEach(function (k) { if (!k.zwei && !widerspruch(k.p, k.b) && k.b.mengen.length) { k.m = k.b.mengen[0].m; k.sicher = "gelesen"; k.p.zu = k.b.zu = k; fest.push(k); } });
    // 3. Keine Vergleichspaare: nur wenn Preis und Text sich gegenseitig mit klarem Abstand die Nächsten sind
    if (muster.length < 2) { var alleP = normal, ab = function (l, f) { return l.map(function (x) { return { x: x, d: f(x) }; }).sort(function (a, b) { return a.d - b.d; }); }; rest().p.forEach(function (p) { var nb = ab(B, function (b) { return abstand(p, b); }); if (!nb.length || nb[0].x.zu || nb[0].d > 2.5 * p.hoehe || nb[1] && nb[1].d < 1.7 * nb[0].d + 0.5 * p.hoehe) return; var b = nb[0].x, np = ab(alleP, function (q) { return abstand(q, b); }); if (np[0].x !== p || np[1] && np[1].d < 1.7 * np[0].d + 0.5 * p.hoehe || widerspruch(p, b) || !b.mengen.length) return; var k = { p: p, b: b, m: b.mengen[0].m, sicher: "gelesen" }; p.zu = b.zu = k; fest.push(k); }); }
    var out = fest.map(function (q) { return { name: q.b.name, marke: q.b.marke, preisCent: q.p.cent, packung: q.m, mehrkauf: null, karte: "", von: zeit && zeit.von, bis: zeit && zeit.bis, sicherheit: q.sicher, x: Math.min(q.p.x, q.b.x), y: Math.min(q.p.y, q.b.y), w: 0, h: 0, q: q }; });
    out.forEach(function (a) { a.w = Math.max(a.q.p.x + a.q.p.w, a.q.b.x + a.q.b.w) - a.x; a.h = Math.max(a.q.p.y + a.q.p.h, a.q.b.y + a.q.b.h) - a.y; });
    function eigner(z) { var in_ = out.filter(function (a) { return schnitt(a, z) > 0.6 * z.w * z.h; }); if (in_.length === 1) return in_[0]; var l = out.map(function (a) { return { a: a, d: abstand(a, z) }; }).sort(function (a, b) { return a.d - b.d; }); return l[0] && l[0].d < 3 * (z.schrift || z.hoehe) && (!l[1] || l[1].d > 2 * l[0].d + 5) ? l[0].a : null; }
    mk.forEach(function (m) { var a = eigner(m.z); if (a) { var x = S.mehrkaufLesen(m.t, a.preisCent); if (x && x.gesamtCent < x.nimm * a.preisCent) a.mehrkauf = x; } });
    P.filter(function (p) { return p.karte && !p.uvp && !p.streit; }).forEach(function (p) { var a = eigner(p); if (a && p.cent < a.preisCent && !a.karte) out.push(Object.assign({}, a, { preisCent: p.cent, karte: p.karte, mehrkauf: null, sicherheit: "gelesen" })); else if (!a) offen.push({ grund: "kartenpreis ohne artikel", x: p.x, y: p.y, w: p.w, h: p.h }); });
    B.forEach(function (b) { if (!b.zu) offen.push({ grund: "kein sicherer preis", name: b.name, x: b.x, y: b.y, w: b.w, h: b.h }); }); rest().p.forEach(function (p) { offen.push({ grund: "preis ohne artikel", x: p.x, y: p.y, w: p.w, h: p.h }); });
    out.forEach(function (a) { delete a.q; }); out.sort(function (a, b) { return a.y - b.y || a.x - b.x; }); return { angebote: out, offen: offen, von: zeit && zeit.von, bis: zeit && zeit.bis };
  }
  var K = { woerter: woerter, zeilen: zeilen, grund: grund, menge: menge, probe: probe, zeitraum: zeitraum, preisWert: preisWert, lesen: lesen }; if (knoten) module.exports = K; else root.ProspektKern = K;
})(typeof self !== "undefined" ? self : this);
