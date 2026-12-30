/*
 * Kombüse – Rezept-PDF-Kern (30.12.2026)
 * Macht aus der Textebene einer PDF (pdf.js getTextContent, je Seite) ein oder mehrere Rezepte. Rechnet nur: kein Netz, keine Oberfläche.
 * Ablauf: Stücke → Zeilen → Mengenspalte zur Zutat → Lesereihenfolge (Spalten, Kästen) → Kopf-/Fußzeilen und Webseiten-Reste weg → an Titeln teilen → FotoKern.lesen.
 */
(function (root) {
  "use strict";
  var FK = typeof module !== "undefined" && module.exports ? require("./foto-kern.js") : root.FotoKern;
  // Überschriften in den Sprachen, die der Rezept-Kern liest. Ende per (?!Buchstabe), denn \b kennt „ı“ und „é“ nicht
  var ZUT = /^(?:(?:die |deine |für die )?(?:zutaten|zutatenliste|einkaufsliste|du brauchst|das brauchst du)|(?:the )?ingredients?(?: list)?|what you(?:['’]ll| will)? need|you(?:['’]ll| will) need|(?:les )?ingr[ée]dients?|il vous faut|(?:los )?ingredientes|(?:gli )?ingredienti|ingredi[ëe]nten|wat heb je nodig|składniki|(?:gerekli )?malzemeler)(?!\p{L})/iu;
  var ZUB = /^(?:(?:die )?(?:zubereitung|anleitung(?:en)?|zubereiten|so geht|so wird|arbeitsschritte)|method|(?:step[- ]by[- ]step )?instructions|directions|preparation|steps|how to make(?: it| this)?|pr[ée]paration|(?:les )?étapes|réalisation|(?:modo de )?preparación|elaboración|(?:modo de )?preparo|(?:modo de )?preparação|modo de (?:fazer|confe[cç]ção)|pasos|instrucciones|preparazione|procedimento|procedimiento|svolgimento|istruzioni|bereiding(?:swijze)?|werkwijze|zo maak je het|instructies|(?:sposób )?przygotowani[ea]|wykonanie|instrukcje|hazırlanışı|yapılışı|yapılış|hazırlanması)(?!\p{L})(?!szeit)/iu;
  var TIPP = /^(?:(?:recipe |cook['’]?s? |chef['’]?s? )?(?:notes?|tips?)|tips? (?:and|&) (?:tricks|notes)|tipps?|hinweise?|notizen|anmerkungen?|notas?(?: de la receta)?|consejos?|trucos|conseils?|astuces?|remarques?|note|consigli(?:o)?|notities|opmerkingen|dicas?|observações|uwagi|wskazówk[ia]|porady|notlar|ipuçları|püf noktaları)\s*:?$/iu;
  // Danach kommt nichts mehr zum Rezept, bis wieder eine Rezept-Überschrift steht
  var WEG = /^(?:(?:recipe |tarif )?(?:nutrition(?:al)?(?: (?:facts?|info(?:rmation)?|values?))?|nährwerte?|valeurs? nutritionnelles?|información nutricional|valor(?:i|es)? nutri\S+|informação nutricional|voedingswaarden?|wartości odżywcze|besin değerleri)(?!\p{L}).{0,30}|(?:\d+ )?(?:comments?|reviews?|kommentare?|commentaires?|comentarios|comentários|commenti|reacties|komentarze|yorumlar|bewertungen)(?: \(\d+\))?|private notes|leave a (?:reply|comment|review).*|(?:you (?:might|may) also (?:like|enjoy|love)|das könnte dir auch|related (?:recipes|posts)|more recipes|vous aimerez aussi|también te puede|potrebbe(?:ro)? (?:anche )?(?:piacer|interessar)|misschien vind je|zobacz też|você também pode).*|(?:tried|did you (?:make|try)|have you (?:made|tried)|made|love) (?:it|this)(?: recipe)?\s*[?!].*|(?:equipment|special equipment|kitchen tools|utensils|ustensiles|matériel|utensilios|attrezzatura|utensílios|sprzęt|ekipman|keukengerei|video|description|about this recipe|storage|faqs?|frequently asked questions)\s*:?)$/iu, GERAET = /^(?:special )?(?:equipment|kitchen tools|utensils|ustensiles|matériel|utensilios|attrezzatura|utensílios|sprzęt|ekipman|keukengerei|benodigdheden)\s*:?$/iu;
  // Knöpfe und Angaben von Rezept-Plugins
  var KNOPF = /^(?:[★☆⭐✩✭*\s]+(?:[\d.,]+.{0,40})?|(?:rating:? )?[\d.,]+\s*(?:\/ ?5 )?(?:from|aus|sur|de|van|z|out of|\()\s*[\d.,]+\)?\s*(?:votes?|reviews?|ratings?|bewertungen|stimmen|avis|votos|voti|valoraciones|stemmen|głosów|oy)?(?: .{0,30}(?:reviews|photos))?|(?:(?:units|scale|us customary|us|metric|m|½x|1\/2x|[1-4]x|[-–|/])\s*)+|cook mode.{0,60}|prevent your screen.{0,40}|(?:(?:print|pin|save|rate|share|jump to|drucken|imprimer|imprimir|stampa|afdrukken|drukuj|yazdır)(?: (?:the |this |la |a )?(?:recipe|recette|receta|receita|ricetta|recept|przepis|video))?\s*)+|deselect all|select all ingredients|add to (?:shopping|grocery) list|advertisement|sponsored)$/iu;
  var HAKEN = /^\s*[▢☐□◻◽◯○❏❑⬜•·●▪‣◦∙*]\s*/, SCHRITT = /^(?:step|schritt|étape|etape|paso|passo|passaggio|stap|krok|adım)\s*(\d{1,2})\s*[:.)–-]?\s*/iu;
  var STD = "h|hrs?|hours?|std\\.?|stunden?|heures?|horas?|ore|ora|uur|uren|godz\\.?|godzin[ay]?|saat", MIN = "min\\.?|mins\\.?|minutes?|minuten?|minutos?|minut[ioay]?|dakika|dk\\.?", DAUER = new RegExp("(?:(\\d+(?:[.,]\\d+)?|½|\\d+ ?½)\\s*(?:[-–] ?(\\d+)\\s*)?(?:" + STD + ")(?!\\p{L})(?:\\s*(?:hrs?|h)(?!\\p{L}))?)?\\s*(?:(?:and|und|et|y|e|en|i|ve|,)\\s+)?(?:(?:\\d+\\s*[-–]\\s*)?(\\d+)\\s*(?:" + MIN + ")(?!\\p{L}))?", "iu");
  var Z_GES = /(?:total|gesamt|insgesamt|totale|całkowity|łączny|toplam)/iu, Z_ART = /(?:(?:active|hands[- ]on|prep(?:aration|ping)?|cook(?:ing)?|bak(?:e|ing)|chill(?:ing)?|rest(?:ing)?|marinat\w+|total|ready in|time|arbeits|zubereitungs|vorbereitungs|koch|back|ruhe|gesamt)[- ]?(?:time|zeit|dauer)?|insgesamt|dauer|zeit|temps(?: de \p{L}+| total)?|préparation|cuisson|repos|tiempo(?: de \p{L}+| total| activo)?|preparación|cocción|tempo(?: di \p{L}+| de \p{L}+| totale?)?|preparazione|cottura|(?:voorbereidings|bereidings|kook|bak|totale )\s?tijd|czas(?: \p{L}+)?|(?:hazırlama|hazırlık|pişirme|toplam) süre(?:si)?|toplam)(?!\p{L})/iu;
  var P_WORT = "servings?|people|persons?|portions?|portionen|personen|pers\\.?|personnes?|parts|raciones|porciones|personas|comensales|persone|porzioni|porties|porções|pessoas|doses|porcj[aei]|porcji|os[oó]b\\p{L}*|kişilik|porsiyon|stück", PORT1 = new RegExp("(\\d{1,3})(?:\\s*(?:[-–]|to|bis|à|a)\\s*(\\d{1,3}))?\\s*(?:" + P_WORT + ")(?!\\p{L})", "iu"), PORT2 = /(?:^|[\s|•(])(?:servings?|serves|yields?|makes|portions?|portionen|personen|raciones|porciones|porzioni|porties|porções|rendimento|rende|porcje|liczba porcji|porsiyon|pour|para|per|voor|für|dla|for)(?: about| ca\.?| etwa)?\s*:?\s*(\d{1,3})(?:\s*(?:[-–]|to|bis)\s*(\d{1,3}))?(?![\d.,\/]*\d)(?!\s*(?:h|hours?|min\p{L}*|std|g|ml|kg|cups?|°)(?!\p{L}))(?:\s*(\p{L}+))?/iu;
  var MENGE = /^(ca\.?\s*)?(\d+([.,\/]\d+)?|[½¼¾⅓⅔⅛]|\d+\s?[½¼¾⅓⅔⅛]|\d+ \d\/\d)(\s?[-–]\s?(\d+([.,\/]\d+)?|[½¼¾⅓⅔⅛]))?\s*[A-Za-zÄÖÜäöüß]{0,10}\.?$/;
  // Reste ausgedruckter Webseiten
  var MUELL = /^(https?:\/\/|www\.)\S*(\s+\d+\/\d+)?$|^\d+\s*(\/|von|of)\s*\d+$|^(seite|page)\s*\d+(\s*(\/|von|of)\s*\d+)?$|^\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4},?\s+\d{1,2}[: .]{1,2}\d{2}|^(drucken|print|speichern|pinnen|teilen|merken|rezept drucken|print recipe|pin recipe|jump to recipe|zum rezept( springen)?|newsletter|impressum|datenschutz|cookie|anzeige|werbung)\b.{0,20}$/i;
  function mitte(l) { var s = l.slice().sort(function (a, b) { return a - b; }); return s.length ? s[s.length >> 1] : 0; }
  function zahl(x) { return typeof x === "number" && isFinite(x); }
  /** Stücke einer Seite, y von oben. Unsichtbare Winzschrift und gedrehte Schrift fallen weg. */
  function stuecke(items, sicht) {
    var out = []; (Array.isArray(items) ? items : []).slice(0, 20000).forEach(function (i) {
      if (!i || typeof i.str !== "string" || !i.str.trim() || !Array.isArray(i.transform) || i.transform.length < 6 || !i.transform.every(zahl) || !zahl(i.width)) return;
      var t = i.transform, h = Math.sqrt(t[2] * t[2] + t[3] * t[3]); if (!(h > 2) || t[0] <= 0 || t[3] <= 0 || Math.abs(t[1]) > 0.1 * t[0]) return;
      var s = i.str.normalize("NFC").replace(/[\ufb00-\ufb04]/g, function (x) { return x.normalize("NFKC"); }).replace(/[\u0000-\u001f\u00ad\u200b-\u200f\u202a-\u202e\u2060\ufeff\ufffd\ue000-\uf8ff]/g, "").replace(/[\u00a0\u2000-\u200a\u202f]/g, " ").slice(0, 2000); if (!s.trim()) return;
      out.push({ t: s, x: t[4] - sicht[0], y: sicht[3] - t[5], w: i.width, h: h, f: i.fontName || "" });
    }); return out;
  }
  /** Stücke zu Zeilen verbinden: gleiche Grundlinie, kleine Lücke. Große Lücke = andere Spalte */
  function zeilen(st) {
    var l = []; st.sort(function (a, b) { return Math.abs(a.y - b.y) > 0.3 * Math.min(a.h, b.h) ? a.y - b.y : a.x - b.x; }).forEach(function (a) {
      var p = null; for (var i = l.length - 1; i >= 0 && i > l.length - 60; i--) { var q = l[i], luft = a.x - q.x - q.w, g = Math.max(a.h, q.h); if (Math.abs(q.y - a.y) < 0.35 * g && luft < 0.9 * g && luft > -0.5 * g) { p = q; break; } }
      if (!p) { l.push({ t: a.t, x: a.x, y: a.y, w: a.w, h: a.h, f: HAKEN.test(a.t) && a.t.trim().length < 2 ? "" : a.f }); return; } if (!p.f) p.f = a.f; else if (a.t.trim() && a.f !== p.f) p.gemischt = true;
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
    var o = []; l.forEach(function (z, n) { var x = z.x * 4, g = z.w * 4 / Math.max(1, z.t.length); z.t.split(" ").forEach(function (w) { o.push([5, 1, z.b, 1, n + 1, 1, Math.round(x), Math.round((z.y - z.h) * 4), Math.max(1, Math.round(w.length * g)), Math.round(z.h * 4), 99, w, z.art || ""].join("\t")); x += (w.length + 1) * g; }); }); return o.join("\n");
  }
  /** Zeilen, die auf mehreren Seiten an derselben Stelle stehen (Kopf, Fuß), und Webseiten-Reste */
  function saubern(S) {
    var z = {}, k = function (a) { return Math.round(a.y / 6) + "|" + a.t.replace(/\d+/g, "#").toLowerCase(); }; S.forEach(function (l) { var da = {}; l.forEach(function (a) { var q = k(a); if (!da[q]) { da[q] = 1; z[q] = (z[q] || 0) + 1; } }); });
    return S.map(function (l) { return l.filter(function (a) { return !MUELL.test(a.t) && !(z[k(a)] > 1 && z[k(a)] >= S.length * 0.5 && !ZUT.test(a.t) && !ZUB.test(a.t)); }); });
  }
  /** Rezepte trennen: Jede Zutaten-Überschrift (oder Mengenliste) mit eigenem Titel davor beginnt ein neues Rezept */
  function teilen(S) {
    var alle = []; S.forEach(function (l, n) { l.forEach(function (z) { z.s = n; alle.push(z); }); }); if (!alle.length) return [];
    var koerper = mitte(alle.filter(function (z) { return z.t.length > 12; }).map(function (z) { return z.h; })) || 1, start = [];
    alle.forEach(function (z, i) {
      if (!ZUT.test(z.t) || z.t.length > 60) return; var u = start.length ? start[start.length - 1].z : -1, k = -1, g = 0;
      for (var j = i - 1; j > u && i - j < 60; j--) { var a = alle[j]; if (a.h > 1.3 * koerper && a.h > z.h * 1.05 && a.h > g + 0.3 && /[A-Za-zÀ-ž]{3}/.test(a.t) && !ZUB.test(a.t)) { g = a.h; k = j; } }
      if (k < 0) return; while (k > u + 1 && alle[k - 1].h > 0.9 * g && alle[k - 1].s === alle[k].s) k--; start.push({ z: i, a: k });
    });
    // Blog-Beitrag und seine Rezeptkarte tragen denselben Titel: ein Rezept, nicht zwei
    var name = function (s) { var t = alle[s.a].t; for (var k = s.a + 1; k < s.z && alle[k].h > 0.9 * alle[s.a].h && alle[k].s === alle[s.a].s; k++) t += " " + alle[k].t; return t.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").replace(/ (?:recipe|rezept|recette|receta|ricetta|recept|receita|przepis|tarifi)\b/g, "").trim(); };
    start = start.filter(function (s, i) { return !i || name(s) !== name(start[i - 1]); });
    if (start.length < 2) return [alle]; return start.map(function (s, i) { return alle.slice(i ? s.a : 0, i + 1 < start.length ? start[i + 1].a : alle.length); });
  }
  function minuten(t) { var m = null, r = String(t).replace(/(\d)\s*(?=\p{L})/gu, "$1 "), i = r.search(/\d|½/); while (i >= 0 && i < r.length) { var q = r.slice(i).match(DAUER); if (q && q.index === 0 && (q[1] || q[3])) { m = Math.round((q[1] ? (q[2] ? +q[2] : /½/.test(q[1]) ? (parseInt(q[1], 10) || 0) + 0.5 : parseFloat(q[1].replace(",", "."))) * 60 : 0) + (q[3] ? +q[3] : 0)); break; } var n = r.slice(i + 1).search(/\d|½/); if (n < 0) break; i += n + 1; } return m && m < 6000 ? m : null; }
  function nurDauer(t) { return t.length < 32 && !!minuten(t) && !t.replace(new RegExp("\\d+|½|[-–,.]|(?:" + STD + "|" + MIN + ")(?!\\p{L})|(?:and|und|et|y|en|ve)(?!\\p{L})", "giu"), "").trim(); }
  /** Kopfangaben: Dauer (gesamt, sonst Summe der Teile) und Portionen. Beschriftung und Wert dürfen in zwei Zeilen stehen */
  function kopfangaben(l) {
    var o = { zeit: "", portionen: "" }, z = {}, ein = null;
    var wert = function (a, gut) { return l.filter(function (q) { return q !== a && q.s === a.s && gut(q.t) && (Math.abs(q.y - a.y) < 0.6 * a.h && q.x > a.x && q.x - a.x - a.w < 6 * a.h || q.y > a.y && q.y - a.y < 3 * a.h && Math.abs(q.x - a.x) < 2.5 * a.h); }).sort(function (p, q) { return Math.abs(p.y - a.y) + Math.abs(p.x - a.x) - Math.abs(q.y - a.y) - Math.abs(q.x - a.x); })[0]; };
    l.forEach(function (a) {
      if (a.t.length > 160) return; var rest = a.t, m, p;
      if (a.t.length < 40 && Z_ART.test(a.t) && !/\d/.test(a.t)) { p = wert(a, nurDauer); if (p) rest = a.t + " " + p.t; }
      if (rest.length < 60 && nurDauer(rest) && ein === null) ein = minuten(rest);
      while ((m = rest.match(Z_ART))) { var nach = rest.slice(m.index + m[0].length), n = nach.match(Z_ART), stueck = n ? nach.slice(0, n.index) : nach, v = /^[^\d½]{0,14}[\d½]/.test(stueck) ? minuten(stueck) : null; if (!v && !n && a.t.length < 60) { var vor = rest.slice(0, m.index); v = nurDauer(vor.trim()) ? minuten(vor) : null; } var k = m[0].toLowerCase().replace(/[- ]?(?:time|zeit|dauer|tijd|süresi)$/, ""); if (v && !z[k] && !/davon|of which|dont/i.test(rest)) z[k] = v; rest = nach; if (!nach) break; }
      if (ein === null && a.t.length < 60 && !Z_ART.test(a.t) && /[|•·,]/.test(a.t)) a.t.split(/\s*[|•·,]\s*/).forEach(function (x) { if (ein === null && nurDauer(x)) ein = minuten(x); });
      if (!o.portionen && a.t.length < 120) {
        var t = a.t; if (/^(?:servings?|serves|yields?|makes|portions?|portionen|raciones|porciones|porzioni|porties|porções|porcje|porsiyon)\s*:?$/iu.test(t)) { p = wert(a, function (x) { return /^\d{1,3}(?: ?[-–] ?\d{1,3})?(?: \p{L}+)?$/u.test(x); }); if (p) t += " " + p.t; }
        m = t.match(PORT1); p = t.match(PORT2); if (m && p && p.index < m.index) m = null; if (m) p = null;
        if ((m || p) && !/calor|kcal|per serving|pro portion|\bvotes?\b/i.test(t)) { var q = m || p, wo = m ? "" : q[3] || ""; o.portionen = q[1] + (q[2] ? "-" + q[2] : "") + (/^stück$/i.test(wo) || /stück/i.test(q[0]) || wo && /^(?:makes|yields?)/i.test(q[0].trim()) && !new RegExp("^(?:" + P_WORT + ")$", "iu").test(wo) ? " Stück" : /person|pers\.|pour|people/i.test(q[0]) ? " Personen" : " Portionen"); }
      }
    });
    var ges = Object.keys(z).filter(function (k) { return Z_GES.test(k); })[0], teile = Object.keys(z).filter(function (k) { return !/^(?:active|hands)/.test(k); }), s = ges ? z[ges] : teile.length ? teile.reduce(function (x, k) { return x + z[k]; }, 0) : ein; if (!s && Object.keys(z).length) s = z[Object.keys(z)[0]];
    if (s) o.zeit = "Gesamtzeit: " + s + " Minuten"; return o;
  }
  function kopfzeile(t, re) { return t.length < 60 && re.test(t) && !minuten(t) && !/[.!?]$/.test(t.replace(re, "").trim() || "x") && t.replace(re, "").trim().split(/\s+/).length < 7; }
  /** Rezept mit Überschriften: jede Zeile bekommt ihre Rolle (Z neue Zutat, F Fortsetzung, G Gruppe, S neuer Schritt, K nur Kopf). Webseiten-Reste, Nährwerte, Geräte und Kommentare fallen weg. */
  function rollen(l) {
    l.forEach(function (z) { if (HAKEN.test(z.t)) { z.t = z.t.replace(HAKEN, "").trim(); z.haken = true; } }); l = l.filter(function (z) { return z.t && !KNOPF.test(z.t); });
    var koerper = mitte(l.filter(function (z) { return z.t.length > 12; }).map(function (z) { return z.h; })) || 1, teil = "", T = [], akt = null;
    l.forEach(function (z) {
      var art = kopfzeile(z.t, ZUT) ? "z" : kopfzeile(z.t, ZUB) ? "s" : z.t.length < 45 && TIPP.test(z.t) ? "t" : WEG.test(z.t) || GERAET.test(z.t) ? "w" : "";
      if (art === "z" && akt && akt.art === "s" && !z.haken && z.h < koerper * 1.02 && z.f === (akt.z[0] || {}).f) art = ""; // Fließtext, der mit „Ingredients …“ beginnt
      if (art === "t" && !T.length || art === "w" && !T.length) { if (GERAET.test(z.t)) { z.art = "K"; teil = "geraet"; } else z.art = "K"; if (!GERAET.test(z.t)) teil = "kopf"; akt = null; return; }
      if (art) { akt = { art: art, k: z, z: [] }; T.push(akt); return; }
      if (akt) akt.z.push(z); else if (teil === "geraet") z.geraet = true;
    });
    var Zt = T.filter(function (t) { return t.art === "z"; }), voll = function (t) { return t.z.filter(function (z) { return FK.hatMenge(z.t); }).length; }; if (!Zt.some(function (t) { return voll(t) > 0 || t.z.length > 1; })) return ohneUeberschrift(l);
    // Eine Zeitangabe aus der Spalte daneben gehört in den Kopf, nie zu den Zutaten
    var streu = []; Zt.forEach(function (t) { t.z = t.z.filter(function (z) { var weg = !z.haken && z.t.length < 45 && (nurDauer(z.t) || Z_ART.test(z.t) && !z.t.replace(Z_ART, "").replace(/[\s:]/g, "") || Z_ART.test(z.t) && !FK.hatMenge(z.t) && nurDauer(z.t.replace(Z_ART, "").replace(/^[\s:]+/, ""))); if (weg) streu.push(z); return !weg; }); });
    // Blog-Beitrag und darunter die Rezeptkarte: Die Zutaten stehen zweimal, es zählt die Fassung mit mehr Mengen
    if (Zt.length > 1) { var beste = Zt.slice().sort(function (a, b) { return voll(b) - voll(a) || T.indexOf(b) - T.indexOf(a); })[0], wort = function (t) { return t.z.map(function (z) { return (z.t.toLowerCase().match(/\p{L}{4,}/gu) || []).join(" "); }).join(" ").split(" ").filter(Boolean); }, bw = wort(beste);
      Zt.forEach(function (t) { if (t === beste) return; var w = wort(t), gleich = w.filter(function (x) { return bw.indexOf(x) !== -1; }).length; if (voll(t) < 2 && voll(beste) > 2 && T.indexOf(t) < T.indexOf(beste) || w.length && gleich > w.length * 0.6 && voll(t) <= voll(beste)) { t.art = "w"; var i = T.indexOf(t), j; if (i < T.indexOf(beste)) for (j = i + 1; j < T.length && T[j].art !== "z"; j++) { if (T.slice(T.indexOf(beste)).some(function (q) { return q.art === T[j].art && q.z.length; }) && T[j].art === "s" || T[j].art === "t") T[j].art = "w"; } } }); }
    var kopf = l.slice(0, l.indexOf(T[0].k)), einheit = /^\S*\d\S*(?: [\d½¼¾⅓⅔]\S*)? ?(?:g|kg|ml|cl|dl|l|el|tl|cups?|tbsp|tsp|oz|lbs?|tablespoons?|teaspoons?)(?!\p{L})/iu;
    var info = kopfangaben(kopf.concat.apply(kopf.concat(streu), T.slice(0, T.findIndex(function (t) { return t.art === "z"; })).filter(function (t) { return t.art === "w"; }).map(function (t) { return t.z; }).concat(Zt.map(function (t) { return [t.k].concat(t.z.slice(0, 2).filter(function (z) { return !z.haken && !einheit.test(z.t); })); }))));
    kopf.forEach(function (z) { if (z.geraet || !einheit.test(z.t) && z.h < koerper * 1.3 || KOPFREST.test(z.t)) z.art = "K"; }); if (kopf.every(function (z) { return z.art === "K"; })) kopf.slice(0, 3).forEach(function (z) { delete z.art; });
    var eng = enge(l), aus = kopf.slice(), neu = function (v, t, art) { return Object.assign({}, v, { t: t, art: art }); };
    T.filter(function (t) { return t.art !== "t"; }).concat(T.filter(function (t) { return t.art === "t"; })).forEach(function (t) { // Notizen zuletzt
      if (t.art === "w") return;
      if (t.art === "t") { aus.push(neu(t.k, "Tipp", "")); t.z.forEach(function (z) { aus.push(z); }); return; }
      aus.push(neu(t.k, t.art === "z" ? "Zutaten" : "Zubereitung", "")); if (t.art === "z") zutatenRollen(t, aus, neu, eng, l); else schrittRollen(t.z, aus, neu);
    });
    return { l: aus, zeit: info.zeit, portionen: info.portionen };
  }
  // Ohne erkannte Überschrift ordnet foto-kern; Dauer und Portionen stehen vor der ersten Menge
  function ohneUeberschrift(l) { var i = l.findIndex(function (z) { return FK.hatMenge(z.t) && !minuten(z.t) && !PORT1.test(z.t); }), k = kopfangaben(i > 0 ? l.slice(0, i) : []); return { l: l, zeit: k.zeit, portionen: k.portionen }; }
  /** Abstand umbrochener Zeilen im Verhältnis zur Schrift: am Fließtext gemessen, sonst der engste übliche */
  function schritte(l) { return l.map(function (z, i) { var v = l[i - 1]; return v && v.s === z.s && z.y > v.y && Math.abs(z.h - v.h) < 0.5 && Math.abs(z.x - v.x) < 3 * z.h && z.y - v.y < 3 * z.h ? (z.y - v.y) / z.h : 0; }); }
  function enge(l) { var ab = schritte(l), u = ab.filter(function (d, i) { return d > 0.9 && /^\p{Ll}/u.test(l[i].t) && !/[.!?:]$/.test(l[i - 1].t) && l[i - 1].t.length > 45 && !FK.hatMenge(l[i - 1].t); }); if (u.length) return mitte(u); var a = ab.filter(Boolean).sort(function (x, y) { return x - y; }); return a.length > 3 ? a[Math.floor(a.length / 10)] : 0; }
  var KOPFREST = /^(?:prep|cook|total|servings?|serves|yields?|calories|author|course|cuisine|category|method|diet|keyword)(?!\p{L}).{0,60}$/iu;
  function passtNoch(vor, z, rand) { return vor.x + vor.w + (z.t.split(" ")[0].length + 1.5) * z.w / Math.max(1, z.t.length) < rand; } // das nächste Wort hätte noch in die Zeile gepasst
  function zutatenRollen(t, aus, neu, eng, seite) {
    var l = t.z.filter(function (z) { return z.t !== "-" && !(/^(?:yields?|serves|servings?|makes|portions?)(?!\p{L}).{0,30}$/iu.test(z.t)); }), m = l.filter(function (z) { return FK.hatMenge(z.t); }), haken = l.filter(function (z) { return z.haken; }).length, sicher = haken >= 2 && m.filter(function (z) { return z.haken; }).length >= m.length * 0.8;
    var fz = {}, f = ""; m.forEach(function (z) { fz[z.f] = (fz[z.f] || 0) + 1; if (!f || fz[z.f] > fz[f]) f = z.f; }); var h = mitte(m.map(function (z) { return z.h; })), zusatz = t.k.t.replace(ZUT, "").replace(/^\s*[:(]\s*|\s*[:)]\s*$/g, "").trim();
    if (/^(?:the )?ingredients?/i.test(t.k.t)) l.forEach(function (z) { z.t = z.t.replace(/^([\d½¼¾⅓⅔⅛][\d½¼¾⅓⅔⅛\/ ]*) (c|T|t)\.? (?=[a-z]{3})(?!à)/, function (x, n, e) { return n + " " + { c: "cup", T: "tbsp", t: "tsp" }[e] + " "; }); }); // ältere US-Rezepte: „1/4 c. sugar“, „2 T butter“
    if (/^(?:für (?:den|die|das)|for the|pour (?:la|le|les)|para (?:la|el|los|las)|per (?:la|il|lo|l['’])|voor (?:de|het)) /iu.test(zusatz) && !/\d/.test(zusatz)) aus.push(neu(t.k, zusatz + ":", "G"));
    var ab = schritte(l), luft = m.length > 2 && eng && mitte(ab.filter(Boolean)) > eng * 1.1; // Zutaten stehen weiter auseinander als umbrochene Zeilen
    // Steht rechts neben der Liste nichts, darf sie mindestens die halbe Textbreite nutzen
    var frei = !l.some(function (z) { return seite.some(function (q) { return q !== z && q.s === z.s && q.x > z.x + z.w && Math.abs(q.y - z.y) < 3 * z.h; }); }), breite = Math.max.apply(null, seite.map(function (q) { return q.x + q.w; }));
    l.forEach(function (z, i) {
      var weit = luft && ab[i] > eng * 1.1, dicht = luft && ab[i] && ab[i] < eng * 1.05;
      var v = l[i - 1], n = l[i + 1], menge = FK.hatMenge(z.t), nah = v && v.s === z.s && z.y > v.y && z.y - v.y < 2.4 * z.h && Math.abs(z.x - v.x) < 14 * z.h || v && n === undefined && v.s === z.s && Math.abs(z.y - v.y) < 2.4 * z.h, spalte = v ? l.filter(function (q) { return q.s === v.s && q.b === v.b || q.s === v.s && Math.abs(q.x - v.x) < 2 * v.h; }) : [], rand = Math.max.apply(null, spalte.map(function (q) { return q.x + q.w; }).concat(frei && !luft && v ? v.x + 0.5 * (breite - v.x) : 0));
      var anders = z.f !== f && !z.gemischt || z.h > h * 1.08, folgt = n && (n.haken || FK.hatMenge(n.t) || n.f === f), gruppe = !z.haken && !menge && z.t.length < 50 && !/[.]$/.test(z.t) && folgt && (anders && m.length > 1 || /:$/.test(z.t) || sicher && !(nah && !passtNoch(v, z, rand)) || /^(?:for the|für (?:den|die|das)|pour (?:la|le|les)|para (?:la|el|los|las)|per (?:la|il|lo)|voor (?:de|het)) /iu.test(z.t) && z.t.split(" ").length < 6);
      if (gruppe) { aus.push(neu(z, z.t.replace(/\s*:$/, "") + ":", "G")); return; }
      if (sicher) { aus.push(neu(z, z.t, z.haken || !v || !nah && !/^[\p{Ll}(]/u.test(z.t) || !nah && menge ? "Z" : "F")); return; }
      if (v && dicht && !anders && !(menge && passtNoch(v, z, rand))) { aus.push(neu(z, z.t, "F")); return; }
      if (!v || menge || weit || nah && passtNoch(v, z, rand) && !/[-,(]$|(?:^|\s)(?:and|or|und|oder|et|ou|y|o|e|en|of|i|lub|ve|with|mit|de|di|du|van)$/iu.test(v.t) && !/^\(/.test(z.t)) { aus.push(neu(z, z.t, "Z")); return; }
      aus.push(z); // unklar: foto-kern entscheidet nach dem Wortlaut
    });
  }
  var GRUSS = /^[¡\s]*(?:enjoy|bon app[ée]tit|guten appetit|lasst es euch schmecken|buen provecho|buon appetito|eet smakelijk|bom apetite|smacznego|afiyet olsun)[\s!.:)]*$/iu;
  function schrittRollen(l, aus, neu) {
    l = l.filter(function (z) { return !GRUSS.test(z.t); }); var nr = 0, offen = false, kopf = "", zahl = l.filter(function (z) { return SCHRITT.test(z.t) || /^\d{1,2}(?:[.)]|$)/.test(z.t); }).length, nackt = !zahl && l.filter(function (z) { return /^\d{1,2} \p{Lu}/u.test(z.t); }).length > 1, haken = l.filter(function (z) { return z.haken; }).length > 1, f = {}, viel = "";
    l.forEach(function (z) { f[z.f] = (f[z.f] || 0) + z.t.length; if (!viel || f[z.f] > f[viel]) viel = z.f; });
    if (!zahl && !nackt && !haken && l.length > 1 && l.every(function (z) { return /[.!?]\)?$/.test(z.t) && /^[\p{Lu}\d]/u.test(z.t); })) haken = l.forEach(function (z) { z.haken = true; }) || true; // jede Zeile ein ganzer Satz
    l.forEach(function (z, i) {
      var t = z.t, m = t.match(SCHRITT), n = m && (+m[1] === nr + 1 || +m[1] === 1) ? +m[1] : 0; if (n) t = t.slice(m[0].length); else { m = t.match(nackt ? /^(\d{1,2})(?:\s+(?=\p{Lu})|$)/u : /^(\d{1,2})(?:\s?[.)]\s*(?=\D|$)|$)/); if (m && (+m[1] === nr + 1 || +m[1] === 1 && nr > 1)) { n = +m[1]; t = t.slice(m[0].length); } }
      if (n) { nr = n; offen = true; } if (!t.trim()) return;
      var w = l[i + 1]; if (!n && !z.haken && t.length < 50 && z.f !== viel && !z.gemischt && !/[.!?,]$/.test(t) && w && w.f === viel) { kopf = t.replace(/\s*:$/, "") + ": "; offen = true; return; }
      aus.push(neu(z, kopf + t, offen || haken && z.haken ? "S" : nr ? "s" : "")); offen = false; kopf = "";
    });
  }
  /** seiten = [{ items, view }] → { rezepte: [{ titel, portionen, zeit, zutaten, schritte, tipp, seiten }], leer: [Seiten ohne Text] } */
  function lesen(seiten) {
    var S = seiten.map(function (p) { return seite(p.items, p.view); }), leer = []; S.forEach(function (l, n) { if (l.reduce(function (s, z) { return s + z.t.length; }, 0) < 25) leer.push(n + 1); });
    var r = teilen(saubern(S)).map(function (l) {
      var R = rollen(l), je = {}, nr = []; l = R.l; l.forEach(function (z) { if (!je[z.s]) { je[z.s] = []; nr.push(z.s); } je[z.s].push(z); });
      var o = FK.lesen(nr.map(function (n) { return tsv(je[n]); }), true); if (R.portionen) o.portionen = R.portionen; if (R.zeit) o.zeit = R.zeit; o.seiten = nr.map(function (n) { return n + 1; }); return o;
    }); return { rezepte: r.filter(function (o) { return o.zutaten.length > 1 || o.zutaten.length && o.schritte.length; }), leer: leer };
  }
  var api = { stuecke: stuecke, zeilen: zeilen, seite: seite, lesen: lesen };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RezeptPdfKern = api;
})(typeof window !== "undefined" ? window : globalThis);
