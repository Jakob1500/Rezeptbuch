/*
 * Kombüse – Bon-Kern (27.12.2026)
 * Ordnet den Text eines Kassenbons, bevor VorratKern.bonLesen die Waren erkennt: Mengen, Gewichte, Rabatte und Storno gehören danach zur
 * richtigen Zeile, die Bonsumme dient als Gegenprobe. Repariert wird ein Betrag nur, wenn die Summe danach aufgeht. Preise werden nicht gespeichert.
 */
(function (root) {
  "use strict";
  var ENDE = /^\W*(summe|gesamt(betrag|summe)?|total|zu zahlen|se-summe|betrag)\b/i, NEBEN = /\b(pfan[do]|leergut|einweg|mehrweg)\b/i, ABZUG = /rabatt|nachlass|coupon|gutschein|preisvorteil|aktion|reduz|%/i;
  var ZAHL = "[0-9OolI]{1,3}\\s?[.,;:]\\s?[0-9OolIS]\\s?[0-9OolIS]", AM_ENDE = new RegExp("^(.*?\\S)\\s+(-?\\s?" + ZAHL + "-?)(\\s*(?:€|EUR)?\\s*[A-F0-9]?\\s?\\*?)$");
  function ziffern(s) { return s.replace(/[Oo]/g, "0").replace(/[lI]/g, "1").replace(/S/g, "5"); }
  function betrag(s) { var m = ziffern(s).replace(/\s/g, "").match(/^(-?)(\d{1,4})[.,;:](\d{2})(-?)$/); return m ? (m[1] || m[4] ? -1 : 1) * (+m[2] * 100 + +m[3]) : null; }
  function euro(c) { return (c < 0 ? "-" : "") + Math.floor(Math.abs(c) / 100) + "," + ("0" + Math.abs(c) % 100).slice(-2); }
  function buchst(t) { return t.replace(/[^A-Za-zÄÖÜäöüß]/g, ""); }
  function name(t) { return t.toLowerCase().replace(/storno|zeilen-?|artikel-?/g, "").replace(/[^a-zäöüß0-9]/g, ""); }
  // Eine Zeile einordnen: { art: "artikel" | "menge" | "abzug" | "neben" | "ende" | "sonst", name, c, … }
  function zeile(roh) {
    var z = roh.replace(/\s+/g, " ").replace(/(\d[.,]\s?\d{2})\s?[€e]\s?[\\|\]\[}{Iıl!jJ)]\s*$/, "$1 € 1").replace(/(\d[.,]\s?\d{2})\s?€\s?Z\s*$/, "$1 € 2").replace(/^[^A-Za-zÄÖÜäöüß0-9-]+/, "").replace(/[\s|_~.»«]+$/, "").replace(/^\d{4,}\s+(?=[A-Za-zÄÖÜäöü])/, "").trim(), m, c, vorn; if (!z) return null; // ALDI SÜD: Artikelnummer vorn
    if (ENDE.test(z)) { m = z.match(new RegExp("(" + ZAHL.replace("{1,3}", "{1,4}") + ")\\D*$")); return { art: "ende", t: z, c: m ? betrag(m[1]) : null }; }
    m = z.match(/^(?:handeingabe\s*(?:e-bon)?\s*)?(\d{1,2}[.,]\d{3})\s*kg\s*(?:[x×*]|à)\s*([0-9OolI]{1,3}[.,][0-9OolI]{2})/i); if (m) return { art: "menge", t: z, kg: parseFloat(m[1].replace(",", ".")), je: betrag(m[2]) };
    m = z.match(/^(\d{1,2})\s*(?:stk\.?|st\.?|stück)?\s*(?:[x×*]|à)\s*([0-9OolI]{1,3}[.,][0-9OolI]{2})\s*(?:€|EUR)?$/i); if (m && +m[1] > 0) return { art: "menge", t: z, n: +m[1], je: betrag(m[2]) };
    // Kaufland: „2 * 0,89 1,78 B“, der Name steht in der Zeile darüber
    m = z.match(/^(\d{1,2}|\d{1,2}[.,]\d{3}\s*kg)\s*(?:stk\.?|st\.?|stück)?\s*[x×*]\s*([0-9OolI]{1,3}[.,][0-9OolI]{2})(?:\s*(?:€|EUR)?(?:\/kg)?)?\s+(\d{1,3}[.,]\d{2})\s*(?:€|EUR)?\s*([A-F0-9]?)\s?\*?$/i);
    if (m && parseFloat(m[1]) > 0) return /kg/i.test(m[1]) ? { art: "menge", t: z, kg: parseFloat(m[1].replace(",", ".")), je: betrag(m[2]), c: betrag(m[3]), st: m[4] } : { art: "menge", t: z, n: +m[1], je: betrag(m[2]), c: betrag(m[3]), st: m[4] };
    // Netto: „2x Kidneybohnen 1,38 B“, dm: „2x 0,95 Haferdrink 1,90 2“
    m = z.match(/^(\d{1,2})\s*[x×]\s+(?:(\d{1,3}[.,]\d{2})\s*(?:€|EUR)?\s+)?(?=[A-Za-zÄÖÜäöü]{2}.*[A-Za-zÄÖÜäöüß]{3})/i); if (m && +m[1] > 0) { vorn = { art: "menge", n: +m[1], je: m[2] ? betrag(m[2]) : null }; z = z.slice(m[0].length); }
    // sieht nach Mengenzeile aus, ist aber nicht lesbar: der Artikel daneben hat dann vielleicht einen Zeilenbetrag statt eines Stückpreises
    if (/\/\s?k\S?\b|\bst\S?k\b|^\W*\S{1,2}\s*[x×*]\s|^\W*[\dOolI]\S{2,5}\s*k\S\s/i.test(z) || buchst(z).length < 9 && /\s[x×*]\s/.test(z) && !/[A-Za-zÄÖÜäöüß]{4}/.test(z)) return { art: "kaputt", t: z };
    if (/^\D{0,3}\d{1,3}\s?[.,]\s?\d{2}\D{0,4}$/.test(z) && buchst(z).length < 3) return { art: "kaputt", t: z }; // nackter Betrag: wahrscheinlich der Rest von „2 x 0,79“
    m = z.match(AM_ENDE); if (m && (c = betrag(m[2])) != null) { m = { name: m[1], rest: m[3] }; }
    else { m = z.match(/^(.*?[A-Za-zÄÖÜäöüß)].*?)\s(\d{3})(\s*[AB]\s?\*?)$/); if (!m || buchst(m[1]).length < 4) return { art: "sonst", t: z }; c = +m[2]; m = { name: m[1], rest: m[3], geraten: true }; } // „089 B“: Komma verloren
    if (NEBEN.test(m.name)) return { art: "neben", t: z, name: m.name, c: c }; if (/storno/i.test(m.name)) return { art: "storno", name: m.name, c: -Math.abs(c) }; if (c < 0 || ABZUG.test(m.name) && !/\d\s*%\s*(fett|vol)/i.test(m.name) && c < 0) return { art: "abzug", name: m.name, c: c };
    if (buchst(m.name).length < 3) return { art: "sonst", t: z, c: c };
    var inl = m.name.match(/^(.*\D)\s(\d{1,2})\s*[x×*]\s*(\d{1,3}[.,]\d{2})$/i), inr = m.name.match(/^(.*\D)\s(\d{1,3}[.,]\d{2})\s*[x×*]\s*(\d{1,2})$/i), a = { art: "artikel", name: m.name, c: c, rest: (m.rest.match(/[AB]\b/) || [""])[0], st: (m.rest.match(/[A-F0-9](?=\s?\*?$)/) || [""])[0], geraten: !!m.geraten };
    if (vorn) { if (vorn.je == null && c % vorn.n === 0) vorn.je = c / vorn.n; if (vorn.je != null) a.menge = vorn; } else if (inl) { a.name = inl[1]; a.menge = { art: "menge", n: +inl[2], je: betrag(inl[3]) }; } else if (inr) { a.name = inr[1]; a.menge = { art: "menge", n: +inr[3], je: betrag(inr[2]) }; } return a;
  }
  /** Steuertabelle unter der Summe: welches Kennzeichen ist der volle Satz (19 %)? „2 19,00%“, „A= 19,0%“ */
  function steuer(zeilen) { var v = ""; zeilen.some(function (z) { var m = z.match(/(?:^|\s)([A-F0-9])\s*[=:]?\s*19[.,]?0{0,2}\s?%/i); if (m) v = m[1].toUpperCase(); return !!m; }); return v; }
  function soll(m) { return m.kg ? Math.round(m.kg * m.je) : m.n * m.je; }
  function passt(a, m) { return Math.abs(soll(m) - a.c) <= (m.kg ? 1 : 0); }
  /** Bontext → { text: geglätteter Text, summe, zeilensumme, stimmt: true | false | null, repariert: Anzahl, unklar: [Namen] } */
  function glaetten(text) {
    var l = [], vorbei = false, summe = null, rest = [], kopf = []; String(text || "").slice(0, 60000).split(/\r?\n/).forEach(function (r) { if (vorbei) { rest.push(r); return; } var z = zeile(r); if (!z) return; if (z.art === "ende" && l.some(function (x) { return x.art === "artikel"; })) { summe = z.c; vorbei = true; return; } if (z.art === "ende") return; (z.art === "sonst" && !l.length ? kopf : l).push(z); });
    // Name allein, Betrag in der Mengenzeile darunter
    l.forEach(function (m, i) { var v = l[i - 1] || (!i && kopf[kopf.length - 1]); if (m.art !== "menge" || m.c == null || !v || v.art !== "sonst" || buchst(v.t).length < 3 || Math.abs(soll(m) - m.c) > (m.kg ? 1 : 0)) return; if (!i) kopf.pop(); m.neu = { art: "artikel", name: v.t, c: m.c, rest: /[AB]/.test(m.st) ? m.st : "", st: m.st, menge: { n: m.n, kg: m.kg, je: m.je } }; v.weg = true; });
    l = l.filter(function (z) { return !z.weg; }).map(function (z) { return z.neu || z; });
    // Storno hebt die gleiche Zeile davor auf
    l.forEach(function (s, i) { if (s.art !== "storno") return; for (var j = i - 1; j >= 0; j--) if (l[j].art === "artikel" && !l[j].weg && l[j].c === -s.c && (name(s.name).length < 3 || name(l[j].name).indexOf(name(s.name).slice(0, 6)) !== -1 || name(s.name).indexOf(name(l[j].name).slice(0, 6)) !== -1)) { l[j].weg = s.weg = true; if (l[j + 1] && l[j + 1].art === "menge") l[j + 1].weg = true; break; } });
    l = l.filter(function (z) { return !z.weg; });
    // Mengenzeilen zuordnen: der Betrag entscheidet, ob sie zum Artikel davor oder danach gehört
    var offen = []; l.forEach(function (m, i) { if (m.art !== "menge") return; var v = l[i - 1] && l[i - 1].art === "artikel" && !l[i - 1].menge ? l[i - 1] : null, n = l[i + 1] && l[i + 1].art === "artikel" && !l[i + 1].menge ? l[i + 1] : null, a = v && passt(v, m) ? v : n && passt(n, m) ? n : null; if (a) a.menge = m; else offen.push({ m: m, v: v, n: n }); });
    var summeJetzt = function () { return l.reduce(function (s, z) { return s + (z.art === "artikel" || z.art === "neben" || z.art === "abzug" || z.art === "storno" ? z.c : 0); }, 0); }, repariert = 0, unklar = [];
    // Betrag schlecht gelesen, Mengenzeile gut: nur übernehmen, wenn die Bonsumme danach genau aufgeht
    l.forEach(function (a) { if (a.menge && !passt(a, a.menge)) { offen.push({ m: a.menge, v: a, n: null }); a.menge = null; } });
    offen.forEach(function (x) { var fertig = false; if (summe != null) [x.v, x.n].forEach(function (a) { if (fertig || !a || a.menge) return; var alt = a.c; a.c = soll(x.m); if (summeJetzt() === summe) { a.menge = x.m; repariert++; fertig = true; } else a.c = alt; }); if (!fertig) { [x.v, x.n].forEach(function (a) { if (a && !a.menge) unklar.push(a); }); var oben = l.filter(function (z, i) { return z.art === "menge" && l[i + 1] && l[i + 1].menge === z; }).length, unten = l.filter(function (z, i) { return z.art === "menge" && l[i - 1] && l[i - 1].menge === z; }).length, i = l.indexOf(x.m), v = l[i - 1], n = l[i + 1];
        // Betrag passt nicht (Lesefehler): die Anzahl trotzdem behalten, auf der Seite, auf der dieser Bon seine Mengen sonst schreibt
        v = v && v.art === "artikel" && !v.menge ? v : null; n = n && n.art === "artikel" && !n.menge ? n : null; var pfand = [l[i - 1], l[i + 1]].some(function (z) { return z && z.art === "neben" && z.c === soll(x.m); }), a = pfand ? null : oben > unten ? n || v : unten > oben || /stk|st\./i.test(x.m.t || "") ? v || n : n && v ? (Math.abs(soll(x.m) - v.c) <= Math.abs(soll(x.m) - n.c) ? v : n) : v || n; if (a) a.menge = x.m; x.m.weg = true; } });
    l.forEach(function (k, i) { if (k.art === "kaputt") [l[i - 1], l[i + 1]].forEach(function (a) { if (a && a.art === "artikel" && !a.menge) unklar.push(a); }); });
    l.forEach(function (a) { if (a.art === "artikel" && !a.menge && /\s[x×*]\s?\S{1,2}$|\d[.,]\d{2}$|\s\S{1,2}\s?[x×*]\s/.test(a.name)) unklar.push(a); }); // Menge im Namen nicht lesbar
    var ist = summeJetzt(), stimmt = summe == null ? null : ist === summe; l.forEach(function (a) { if (a.geraten && stimmt !== true) unklar.push(a); });
    var aus = kopf.map(function (z) { return z.t; }); l.forEach(function (z) {
      if (z.art === "artikel") { aus.push(z.name + " " + euro(z.c) + (z.rest ? " " + z.rest : "")); if (z.menge) aus.push(z.menge.kg ? z.menge.kg.toFixed(3).replace(".", ",") + " kg x " + euro(z.menge.je) + " EUR/kg" : z.menge.n + " Stk x " + euro(z.menge.je)); }
      else if (z.art === "neben") aus.push("PFAND " + euro(z.c)); else if (z.art === "abzug" || z.art === "storno") aus.push((z.art === "storno" ? "RABATT" : ABZUG.test(z.name) ? z.name : "RABATT " + z.name) + " " + euro(z.c)); else if (z.art === "sonst") aus.push(z.t); });
    if (summe != null) aus.push("SUMME EUR " + euro(summe)); return { text: aus.concat(rest).join("\n"), summe: summe, zeilensumme: ist, stimmt: stimmt, repariert: repariert, unklar: unklar.map(function (a) { return a.name; }),
      posten: l.filter(function (z) { return z.art === "artikel"; }).map(function (z) { return { name: z.name, c: z.c, n: z.menge && z.menge.n || 1, kg: z.menge && z.menge.kg || null, st: z.st || "" }; }), steuer: steuer(rest), kopf: kopf.map(function (z) { return z.t; }) };
  }
  /** Mehrere Lesungen desselben Fotos zusammenlegen: listen = [[{t, y, h, c}]], y als Anteil der Bildhöhe → Text. Welche Beträge gelten, entscheidet die Bonsumme; kennt(name) hilft bei der Wahl des Namens. */
  function vereinen(listen, kennt) {
    var alle = [], gr = []; listen.forEach(function (l, d) { l.forEach(function (z) { var p = zeile(z.t); if (p) alle.push({ d: d, y: z.y, h: z.h, c: z.c, t: z.t, p: p }); }); }); alle.sort(function (a, b) { return a.y - b.y; });
    alle.forEach(function (z) { var g = gr[gr.length - 1]; if (g && z.y - g.y < z.h * 0.7 && !g.l.some(function (x) { return x.d === z.d; })) { g.l.push(z); g.y = g.l.reduce(function (s, x) { return s + x.y; }, 0) / g.l.length; } else gr.push({ y: z.y, l: [z] }); });
    var zeilen = [], summen = {}, ende = false; gr.forEach(function (g) {
      if (ende) { zeilen.push({ fest: beste(g.l).t }); return; }
      var art = function (a) { return g.l.filter(function (x) { return x.p.art === a; }); }, e = art("ende"), m = art("menge"), a = art("artikel"), rest = ["neben", "abzug", "storno"].map(art).filter(function (x) { return x.length; })[0];
      if (e.length && !/zwischen/i.test(e[0].t)) { e.forEach(function (x) { if (x.p.c) summen[x.p.c] = (summen[x.p.c] || 0) + 1; }); ende = true; zeilen.push({ ende: beste(e).t }); return; }
      if (m.length && m.length >= a.length) { zeilen.push({ menge: m.map(function (x) { return x.p; }) }); return; }
      if (rest && rest.length >= a.length) { zeilen.push({ fest: beste(rest).t, c: beste(rest).p.c }); return; }
      if (a.length) { var n = {}; a.forEach(function (x) { n[x.p.c] = (n[x.p.c] || 0) + 1 + x.c / 1000; }); zeilen.push({ art: name1(g.l.filter(function (x) { return x.p.art === "artikel" || x.p.art === "sonst"; })), kand: Object.keys(n).map(Number).sort(function (p, q) { return n[q] - n[p]; }), st: (a.filter(function (x) { return x.p.st; })[0] || { p: {} }).p.st || "", menge: beste(a).p.menge }); return; }
      var b = beste(g.l, true); if (b.p.art === "kaputt" || buchst(b.t).length < 3) { if (g.l.length > 1) zeilen.push({ fest: b.t }); return; } zeilen.push({ art: name1(g.l.filter(function (x) { return x.p.art === "sonst"; }).length ? g.l.filter(function (x) { return x.p.art === "sonst"; }) : [b]), kand: [], st: "", offen: true });
    });
    function ab(a, b) { var v = [], i, j; for (j = 0; j <= b.length; j++) v[j] = j; for (i = 1; i <= a.length; i++) { var alt = v[0]; v[0] = i; for (j = 1; j <= b.length; j++) { var t = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, alt + (a[i - 1] !== b[j - 1])); alt = t; } } return v[b.length]; }
    // Name, der den anderen Lesungen am ähnlichsten ist; bekannte Waren gehen vor
    function name1(l) { var n = l.map(function (x) { return x.p.name || x.p.t.replace(/\s+(?!\S*\d(?:[.,]\d+)?(?:kg|g|ml|cl|l|%)(?:\s|$))(\S*\d[.,]\S*(\s*€.*)?|[lIoO][.,]\S{1,4})$/, "").replace(/[\s\d.,€|]+$/, "") || x.t; }), top = null; n.forEach(function (a, i) { var s = l[i].c / 100 + (kennt && kennt(a) ? 3 : 0) - n.reduce(function (z, b) { return z + ab(a, b); }, 0) / n.length / 3; if (!top || s > top.s) top = { s: s, n: a }; }); return top.n; }
    function beste(l, lang) { return l.slice().sort(function (a, b) { return (b.c + (lang ? Math.min(30, buchst(b.p.name || b.t).length) * 1.5 : 0)) - (a.c + (lang ? Math.min(30, buchst(a.p.name || a.t).length) * 1.5 : 0)); })[0]; }
    // Menge × Preis liefert einen weiteren Kandidaten für die Zeile daneben
    zeilen.forEach(function (z, i) { if (!z.menge || z.art) return; z.menge.forEach(function (m) { var s = soll(m), v = zeilen[i - 1]; if (m.c != null && v && v.offen && Math.abs(s - m.c) <= (m.kg ? 1 : 0)) { v.kand = [m.c]; v.st = m.st; v.offen = false; return; } /* Kaufland: Betrag steht in der Mengenzeile */ [zeilen[i + 1], zeilen[i - 1]].forEach(function (a) { if (!a || !a.art || a.kand[0] === s) return; var nah = a.kand.some(function (k) { return Math.abs(k - s) <= (m.kg ? 1 : 0); }); if (!nah) { if (!a.kand.length && a.offen && a === zeilen[i + 1]) { a.kand.unshift(s); a.offen = false; } else if (!a.offen) a.kand.push(s); } }); }); });
    var erster = -1; zeilen.forEach(function (z, i) { if (erster < 0 && (z.menge && !z.art || z.kand && z.kand.length)) erster = i; }); var kopf = zeilen.slice(0, Math.max(0, erster)), koerper = zeilen.slice(Math.max(0, erster)), posten = koerper.filter(function (z) { return z.art && !z.offen; }), offen = koerper.filter(function (z, i) { return z.offen && i < koerper.findIndex(function (x) { return x.ende; }); }), fest = koerper.reduce(function (s, z) { return s + (z.fest && z.c || 0); }, 0);
    var su = Object.keys(summen).map(Number).sort(function (a, b) { return summen[b] - summen[a]; }), fertig = null;
    su.forEach(function (S) { if (fertig) return; var basis = fest + posten.reduce(function (s, z) { return s + z.kand[0]; }, 0), wahl = posten.map(function () { return 0; });
      var tausch = function (von, noch, diff) { if (diff === 0) return true; if (!noch) return false; for (var i = von; i < posten.length; i++) for (var k = 1; k < posten[i].kand.length; k++) { wahl[i] = k; if (tausch(i + 1, noch - 1, diff - (posten[i].kand[k] - posten[i].kand[0]))) return true; wahl[i] = 0; } return false; };
      for (var n = 0; n <= 4 && !fertig; n++) if (tausch(0, n, S - basis)) fertig = { S: S, wahl: wahl.slice() };
      // genau eine Zeile ohne lesbaren Betrag: der fehlende Rest gehört ihr
      if (!fertig && offen.length === 1 && posten.every(function (z) { return z.kand.length === 1; }) && S - basis > 0 && S - basis < 5000) { offen[0].kand = [S - basis]; offen[0].offen = false; fertig = { S: S, wahl: wahl }; } });
    if (fertig) posten.forEach(function (z, i) { z.c = z.kand[fertig.wahl[i]]; });
    return kopf.map(function (z) { return z.fest || z.art || ""; }).concat(koerper.map(function (z) {
      if (z.ende) return fertig ? "SUMME EUR " + euro(fertig.S) : z.ende; if (z.fest) return z.fest;
      if (z.menge && !z.art) { var m = z.menge[0]; return m.kg ? m.kg.toFixed(3).replace(".", ",") + " kg x " + euro(m.je) : m.n + " x " + euro(m.je); }
      if (z.offen) return z.art; return z.art + (z.menge ? " " + z.menge.n + " x " + euro(z.menge.je) : "") + " " + euro(z.c != null ? z.c : z.kand[0]) + (z.st ? " " + z.st : ""); })).join("\n");
  }
  var K = { glaetten: glaetten, vereinen: vereinen }; if (typeof module !== "undefined" && module.exports) module.exports = K; else root.BonKern = K;
})(typeof self !== "undefined" ? self : this);
