/*
 * Kombüse – Bon-Preise-Kern (27.12.2026)
 * Verbindet den Bon-Weg der App (VorratKern.bonLesen) mit dem Preisspeicher (SparenKern.bonPreise): Lesefehler glätten, Storno und Mengenzeilen
 * auflösen, Summe als Gegenprobe. Rechnet nur, keine Oberfläche, kein Netz. Repariert wird ein Betrag nur, wenn die Bonsumme danach aufgeht.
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
    var z = roh.replace(/\s+/g, " ").replace(/^[^A-Za-zÄÖÜäöüß0-9-]+/, "").replace(/[\s|_~.»«]+$/, "").trim(), m, c; if (!z) return null;
    if (ENDE.test(z)) { m = z.match(new RegExp("(" + ZAHL.replace("{1,3}", "{1,4}") + ")\\D*$")); return { art: "ende", t: z, c: m ? betrag(m[1]) : null }; }
    m = z.match(/^(?:handeingabe\s*(?:e-bon)?\s*)?(\d{1,2}[.,]\d{3})\s*kg\s*(?:[x×*]|à)\s*([0-9OolI]{1,3}[.,][0-9OolI]{2})/i); if (m) return { art: "menge", t: z, kg: parseFloat(m[1].replace(",", ".")), je: betrag(m[2]) };
    m = z.match(/^(\d{1,2})\s*(?:stk\.?|st\.?|stück)?\s*(?:[x×*]|à)\s*([0-9OolI]{1,3}[.,][0-9OolI]{2})\s*(?:€|EUR)?$/i); if (m && +m[1] > 0) return { art: "menge", t: z, n: +m[1], je: betrag(m[2]) };
    // sieht nach Mengenzeile aus, ist aber nicht lesbar: der Artikel daneben hat dann vielleicht einen Zeilenbetrag statt eines Stückpreises
    if (/\/\s?k\S?\b|\bst\S?k\b|^\W*\S{1,2}\s*[x×*]\s|^\W*[\dOolI]\S{2,5}\s*k\S\s/i.test(z) || buchst(z).length < 9 && /\s[x×*]\s/.test(z) && !/[A-Za-zÄÖÜäöüß]{4}/.test(z)) return { art: "kaputt", t: z };
    if (/^\D{0,3}\d{1,3}\s?[.,]\s?\d{2}\D{0,4}$/.test(z) && buchst(z).length < 3) return { art: "kaputt", t: z }; // nackter Betrag: wahrscheinlich der Rest von „2 x 0,79“
    m = z.match(AM_ENDE); if (m && (c = betrag(m[2])) != null) { m = { name: m[1], rest: m[3] }; }
    else { m = z.match(/^(.*?[A-Za-zÄÖÜäöüß)].*?)\s(\d{3})(\s*[AB]\s?\*?)$/); if (!m || buchst(m[1]).length < 4) return { art: "sonst", t: z }; c = +m[2]; m = { name: m[1], rest: m[3], geraten: true }; } // „089 B“: Komma verloren
    if (NEBEN.test(m.name)) return { art: "neben", t: z, name: m.name, c: c }; if (/storno/i.test(m.name)) return { art: "storno", name: m.name, c: -Math.abs(c) }; if (c < 0 || ABZUG.test(m.name) && !/\d\s*%\s*(fett|vol)/i.test(m.name) && c < 0) return { art: "abzug", name: m.name, c: c };
    if (buchst(m.name).length < 3) return { art: "sonst", t: z, c: c };
    var inl = m.name.match(/^(.*\D)\s(\d{1,2})\s*[x×*]\s*(\d{1,3}[.,]\d{2})$/i), inr = m.name.match(/^(.*\D)\s(\d{1,3}[.,]\d{2})\s*[x×*]\s*(\d{1,2})$/i), a = { art: "artikel", name: m.name, c: c, rest: (m.rest.match(/[AB]\b/) || [""])[0], geraten: !!m.geraten };
    if (inl) { a.name = inl[1]; a.menge = { art: "menge", n: +inl[2], je: betrag(inl[3]) }; } else if (inr) { a.name = inr[1]; a.menge = { art: "menge", n: +inr[3], je: betrag(inr[2]) }; } return a;
  }
  function soll(m) { return m.kg ? Math.round(m.kg * m.je) : m.n * m.je; }
  function passt(a, m) { return Math.abs(soll(m) - a.c) <= (m.kg ? 1 : 0); }
  /** Bontext → { text: geglätteter Text, summe, zeilensumme, stimmt: true | false | null, repariert: Anzahl, unklar: [Namen] } */
  function glaetten(text) {
    var l = [], vorbei = false, summe = null, rest = [], kopf = []; String(text || "").slice(0, 60000).split(/\r?\n/).forEach(function (r) { if (vorbei) { rest.push(r); return; } var z = zeile(r); if (!z) return; if (z.art === "ende" && l.some(function (x) { return x.art === "artikel"; })) { summe = z.c; vorbei = true; return; } if (z.art === "ende") return; (z.art === "sonst" && !l.length ? kopf : l).push(z); });
    // Storno hebt die gleiche Zeile davor auf
    l.forEach(function (s, i) { if (s.art !== "storno") return; for (var j = i - 1; j >= 0; j--) if (l[j].art === "artikel" && !l[j].weg && l[j].c === -s.c && (name(s.name).length < 3 || name(l[j].name).indexOf(name(s.name).slice(0, 6)) !== -1 || name(s.name).indexOf(name(l[j].name).slice(0, 6)) !== -1)) { l[j].weg = s.weg = true; if (l[j + 1] && l[j + 1].art === "menge") l[j + 1].weg = true; break; } });
    l = l.filter(function (z) { return !z.weg; });
    // Mengenzeilen zuordnen: der Betrag entscheidet, ob sie zum Artikel davor oder danach gehört
    var offen = []; l.forEach(function (m, i) { if (m.art !== "menge") return; var v = l[i - 1] && l[i - 1].art === "artikel" && !l[i - 1].menge ? l[i - 1] : null, n = l[i + 1] && l[i + 1].art === "artikel" && !l[i + 1].menge ? l[i + 1] : null, a = v && passt(v, m) ? v : n && passt(n, m) ? n : null; if (a) a.menge = m; else offen.push({ m: m, v: v, n: n }); });
    var summeJetzt = function () { return l.reduce(function (s, z) { return s + (z.art === "artikel" || z.art === "neben" || z.art === "abzug" || z.art === "storno" ? z.c : 0); }, 0); }, repariert = 0, unklar = [];
    // Betrag schlecht gelesen, Mengenzeile gut: nur übernehmen, wenn die Bonsumme danach genau aufgeht
    l.forEach(function (a) { if (a.menge && !passt(a, a.menge)) { offen.push({ m: a.menge, v: a, n: null }); a.menge = null; } });
    offen.forEach(function (x) { var fertig = false; if (summe != null) [x.v, x.n].forEach(function (a) { if (fertig || !a || a.menge) return; var alt = a.c; a.c = soll(x.m); if (summeJetzt() === summe) { a.menge = x.m; repariert++; fertig = true; } else a.c = alt; }); if (!fertig) { x.m.weg = true; [x.v, x.n].forEach(function (a) { if (a && !a.menge) unklar.push(a); }); } });
    l.forEach(function (k, i) { if (k.art === "kaputt") [l[i - 1], l[i + 1]].forEach(function (a) { if (a && a.art === "artikel" && !a.menge) unklar.push(a); }); });
    l.forEach(function (a) { if (a.art === "artikel" && !a.menge && /\s[x×*]\s?\S{1,2}$|\d[.,]\d{2}$|\s\S{1,2}\s?[x×*]\s/.test(a.name)) unklar.push(a); }); // Menge im Namen nicht lesbar
    var ist = summeJetzt(), stimmt = summe == null ? null : ist === summe; l.forEach(function (a) { if (a.geraten && stimmt !== true) unklar.push(a); });
    var aus = kopf.map(function (z) { return z.t; }); l.forEach(function (z) {
      if (z.art === "artikel") { aus.push(z.name + " " + euro(z.c) + (z.rest ? " " + z.rest : "")); if (z.menge) aus.push(z.menge.kg ? z.menge.kg.toFixed(3).replace(".", ",") + " kg x " + euro(z.menge.je) + " EUR/kg" : z.menge.n + " Stk x " + euro(z.menge.je)); }
      else if (z.art === "neben") aus.push("PFAND " + euro(z.c)); else if (z.art === "abzug" || z.art === "storno") aus.push((z.art === "storno" ? "RABATT" : ABZUG.test(z.name) ? z.name : "RABATT " + z.name) + " " + euro(z.c)); else if (z.art === "sonst") aus.push(z.t); });
    if (summe != null) aus.push("SUMME EUR " + euro(summe)); return { text: aus.concat(rest).join("\n"), summe: summe, zeilensumme: ist, stimmt: stimmt, repariert: repariert, unklar: unklar.map(function (a) { return a.name; }) };
  }
  /**
   * Ganzer Weg: V = VorratKern (mit Rezept-Kern verbunden), S = SparenKern, o wie bei bonPreise plus { foto }.
   * → { bon: Ergebnis von bonLesen (für den Vorrat), preise, ohne, datum, laden, stimmt, repariert }. Ohne passende Summe ist jeder Preis unsicher (u: 1).
   */
  function ausBon(V, S, text, tabelle, o) {
    var g = glaetten(text), bon = V.bonLesen(g.text, tabelle, !!(o && o.foto)); if (!bon.laden) bon.laden = V.ladenErkennen(text); var r = S.bonPreise(g.text, bon, o);
    r.preise.forEach(function (p) { var m; if (!p.g && !p.ml && !p.stk && !p.lose && (m = p.n.match(/\b(\d{1,2})\s?er\b/i)) && +m[1] > 1) p.stk = +m[1]; }); // „EIER 10ER“
    r.preise.forEach(function (p) { if (g.stimmt !== true || g.unklar.some(function (n) { return n.indexOf(p.n) !== -1 || p.n.indexOf(n) !== -1; })) p.u = 1; });
    return { bon: bon, preise: r.preise, ohne: r.ohne, datum: r.datum, laden: r.laden, stimmt: g.stimmt, repariert: g.repariert };
  }
  var K = { glaetten: glaetten, ausBon: ausBon }; if (typeof module !== "undefined" && module.exports) module.exports = K; else root.BonPreiseKern = K;
})(typeof self !== "undefined" ? self : this);
