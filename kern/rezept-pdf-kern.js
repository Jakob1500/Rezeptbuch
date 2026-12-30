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
  var ZAHL = "(?:\\d+ \\d\\/\\d|\\d+([.,\\/]\\d+)?\\s?[½¼¾⅓⅔⅛]?|[½¼¾⅓⅔⅛])", EINH = "(?:kg|g|gr|mg|l|ml|cl|dl|dag|EL|TL|KL|Essl|Teel|Esslöffel|Teelöffel|Msp|Messerspitzen?|Prisen?|Bund|Bd|Dosen?|Do|Gläser|Glas|Packungen|Packung|Päckchen|Pfund|Netze?|Flaschen?|Pck|Pkg|Pkt|Zehen?|Scheiben?|Stück|Stk|St|Becher|Tassen?|Zweige?|Stangen?|Stängel|Stiele?|Blätter|Blatt|Handvoll|Spritzer|Würfel|Tropfen|Schuss|Kugeln?|Köpfe|Kopf|Knollen?|Beutel|cm|cups?|tbsps?|tsps?|oz|lbs?|pounds?|cloves?|cans?|pinch|c\\. ?à ?[sc]|cda|cdta|cucchiai[ao]?|cucchiaini?o?|tazas?|szt|łyżk[ai]|łyżeczk[ai]|adet|bardağı|kaşığı)\\.?";
  var MENGE = new RegExp("^(?:(?:ca\\.?|etwa|je)\\s*)?" + ZAHL + "(\\s?[-–]\\s?" + ZAHL + ")?\\s*(?:" + EINH + ")?$", "i"), VAGE = /^(etwas|einige|wenig|n\. ?B\.?|nach Belieben|nach Geschmack|evtl\.?|1 Prise)$/i, FREMD = new RegExp("^" + ZAHL + "\\s*[A-Za-zÀ-ž]{1,12}\\.?$"), NURZAHL = new RegExp("^" + ZAHL + "(\\s?[-–]\\s?" + ZAHL + ")?$"), NUREINH = new RegExp("^" + EINH + "$", "i");
  // Was nach dem Rezept kommt (Blog) und Nährwerte: gehört nicht in die Schritte
  var ENDE = /^(das könnte (dir|dich|euch|ihnen)|auch interessant|ähnliche (rezepte|beiträge)|weitere (rezepte|beiträge)|mehr rezepte|passende rezepte|(\d+ )?(kommentare?|comments?|antworten|bewertungen)\b|(schreibe?|hinterlasse?) (einen|deinen) kommentar|leave a (reply|comment)|related (recipes|posts)|you (may|might) also like|wir verwenden cookies)/i, NAEHR = /^(nährwerte?|nährwertangaben|nährwerttabelle|nutrition( facts| information)?|valeurs nutritives|valori nutrizionali|información nutricional|voedingswaarden?)\b.{0,40}$/i;
  var NAEHRZEILE = /(?:^|[^A-Za-zÀ-ž])(kcal|kj|kalorien|energie|brennwert|eiweiß|proteine?|fett|fettsäuren|kohlenhydrate|zucker|ballaststoffe|salz|natrium|cholesterin|calories|fat|carbs|carbohydrates|fiber|fibre|sugar|sodium|broteinheiten|BE)(?![A-Za-zÀ-ž])/i, KOPFWORT = /^((vorbereitungs|zubereitungs|gesamt|arbeits|koch|back|ruhe|koch-\/back)?-?(zeit|dauer)|vorbereitung|gesamt|portionen|personen|(total|prep|cook|active) time|servings)\s*:?$/i, KOPFWERT = /^(ca\. ?)?\d.*(min|std|stunde|hour|hr|h\b|person|portion|stück|serving)|^\d{1,2}$/i;
  // Reste ausgedruckter Webseiten
  var MUELL = /^(https?:\/\/|www\.)\S*(\s+\d+\/\d+)?$|^\d+\s*(\/|von|of)\s*\d+$|^(seite|page)\s*\d+(\s*(\/|von|of)\s*\d+)?$|^\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4},?\s+\d{1,2}[: .]{1,2}\d{2}|^(drucken|print|speichern|pinnen|teilen|merken|rezept drucken|print recipe|pin recipe|jump to recipe|zum rezept( springen)?|newsletter|impressum|datenschutz|cookie|anzeige|werbung)\b.{0,20}$/i;
  // „Zutaten verquirlen.“ am Zeilenanfang ist ein umbrochener Satz, keine Überschrift
  function istZut(t) { return ZUT.test(t) && !/[.,;]$/.test(t) && !/^zutaten (?!für|pro|je|zum?|und|ca)[a-zäöüß]/.test(t.replace(/^Z/, "z")); }
  function istZub(t) { return ZUB.test(t) && !/[.,;]$/.test(t); }
  function mitte(l) { var s = l.slice().sort(function (a, b) { return a - b; }); return s.length ? s[s.length >> 1] : 0; }
  function zahl(x) { return typeof x === "number" && isFinite(x); }
  /** Stücke einer Seite, y von oben. Unsichtbare Winzschrift und gedrehte Schrift fallen weg. */
  function stuecke(items, sicht) {
    var out = []; (Array.isArray(items) ? items : []).slice(0, 20000).forEach(function (i) {
      if (i && typeof i.str === "string" && i.str && !i.str.trim() && i.width > 0 && out.length && Array.isArray(i.transform)) { var v = out[out.length - 1]; if (Math.abs(i.transform[4] - sicht[0] - v.x - v.w) < v.h && Math.abs(sicht[3] - i.transform[5] - v.y) < 0.5 * v.h) v.t += " "; return; }
      if (!i || typeof i.str !== "string" || !i.str.trim() || !Array.isArray(i.transform) || i.transform.length < 6 || !i.transform.every(zahl) || !zahl(i.width)) return;
      var t = i.transform, h = Math.sqrt(t[2] * t[2] + t[3] * t[3]); if (!(h > 2) || t[0] <= 0 || t[3] <= 0 || Math.abs(t[1]) > 0.1 * t[0]) return;
      var s = i.str.normalize("NFC").replace(/[\ufb00-\ufb04]/g, function (x) { return x.normalize("NFKC"); }).replace(/\u00ad\s*$/, "-").replace(/[\u2010\u2011]/g, "-").replace(/\u2044/g, "/").replace(/[\u0000-\u001f\u00ad\u200b-\u200f\u202a-\u202e\u2060\ufeff\ufffd\ue000-\uf8ff]/g, "").replace(/[\u00a0\u2000-\u200a\u202f]/g, " ").slice(0, 2000); if (!s.trim()) return;
      out.push({ t: s, x: t[4] - sicht[0], y: sicht[3] - t[5], w: i.width, h: h, f: i.fontName || "" });
    });
    // Bruch aus Hoch- und Tiefstellung: „1“ „/“ „2“ dicht nebeneinander
    for (var n = 1; n + 1 < out.length; n++) { var a = out[n - 1], b = out[n], c = out[n + 1], eng = function (p, q) { return Math.abs(q.x - p.x - p.w) < 0.3 * b.h && Math.abs(q.y - p.y) < b.h; };
      if (/^\d{1,2}$/.test(a.t) && b.t === "/" && /^\d{1,2}\s*$/.test(c.t) && (a.h < 0.9 * b.h || c.h < 0.9 * b.h) && eng(a, b) && eng(b, c)) { if (n > 1 && /\d$/.test(out[n - 2].t) && Math.abs(out[n - 2].y - b.y) < 0.3 * b.h) out[n - 2].t += " "; out.splice(n - 1, 3, { t: a.t + "/" + c.t, x: a.x, y: b.y, w: c.x + c.w - a.x, h: b.h, f: b.f }); } }
    return out;
  }
  /** Stücke zu Zeilen verbinden: gleiche Grundlinie, kleine Lücke. Große Lücke = andere Spalte */
  function zeilen(st) {
    var l = []; st.sort(function (a, b) { return Math.abs(a.y - b.y) > 0.3 * Math.min(a.h, b.h) ? a.y - b.y : a.x - b.x; }).forEach(function (a) {
      var p = null; for (var i = l.length - 1; i >= 0 && i > l.length - 60; i--) { var q = l[i], luft = a.x - q.x - q.w, g = Math.max(a.h, q.h); if (Math.max(a.h, q.h) > 1.7 * Math.min(a.h, q.h) && /^\d{1,2}[.)]?\s*$/.test(a.h > q.h ? a.t : q.t)) continue; if (Math.abs(q.y - a.y) < 0.35 * g && luft < 0.9 * g && luft > -0.5 * g) { p = q; break; } }
      if (!p) { l.push({ t: a.t, x: a.x, y: a.y, w: a.w, h: a.h, f: HAKEN.test(a.t) && a.t.trim().length < 2 ? "" : a.f }); return; } if (!p.f) p.f = a.f; else if (a.t.trim() && a.f !== p.f) p.gemischt = true;
      if (a.x - p.x - p.w > 0.12 * a.h && !/\s$/.test(p.t) && !/^\s/.test(a.t)) p.t += " "; p.t += a.t; p.w = Math.max(p.w, a.x + a.w - p.x); if (a.t.trim().length > 2) p.h = Math.max(p.h, a.h);
    });
    l.forEach(function (z) {
      z.t = z.t.replace(/\s+/g, " ").trim(); if (z.t.length > 1 && HAKEN.test(z.t)) z.haken = true; z.t = z.t.replace(/^[☐☑□■▢○●◦▪◆❏❑✓✔➤►]+ ?/, "");
      var f = /^(.*?) ?(?:[._·…] ?){4,}(.*)$/.exec(z.t); if (f && /^[^.]*$/.test(f[2])) z.t = f[1] && f[2] && (MENGE.test(f[2]) || VAGE.test(f[2])) && !MENGE.test(f[1]) ? f[2] + " " + f[1] : (f[1] + " " + f[2]).trim(); // Punktlinie zwischen Zutat und Menge
    }); return l.filter(function (z) { return z.t; });
  }
  /** Mengen in eigener Spalte zur Zutat daneben: links oder rechts entscheidet die ganze Spalte, nicht die einzelne Zeile */
  function mengenspalte(l) {
    var dicht = function (a, b) { return Math.abs(a.y - b.y) < 0.5 * Math.min(a.h, b.h); }, frei = function (z) { return !z.weg && !z.menge && z.t.length <= 70 && /^[A-Za-zÀ-ž(]/.test(z.t) && !istZut(z.t) && !istZub(z.t); };
    var neben = function (m, re) { return l.filter(function (z) { return z !== m && !z.weg && dicht(z, m) && (re ? z.x > m.x && z.x - m.x - m.w < 9 * m.h : z.x < m.x && m.x - z.x - z.w < 25 * m.h); }).sort(function (a, b) { return re ? a.x - b.x : b.x - a.x; })[0]; };
    // „800“ mit „g“ darunter: umbrochene Mengenzelle
    l.forEach(function (m) { if (m.weg || !NURZAHL.test(m.t)) return; var e = l.filter(function (z) { return !z.weg && NUREINH.test(z.t) && z.y - m.y > 0.6 * m.h && z.y - m.y < 1.6 * m.h && (Math.abs(z.x - m.x) < 2 || Math.abs(z.x + z.w - m.x - m.w) < 2) && !l.some(function (q) { return q !== z && /^[\d½¼¾⅓⅔⅛]/.test(q.t) && q.x < z.x && dicht(q, z); }); })[0]; if (!e) return; m.t += " " + e.t; e.weg = true; if (!l.some(function (z) { return z !== m && !z.weg && dicht(z, m) && z.x > m.x; })) m.y = (m.y + e.y) / 2; m.w = Math.max(m.x + m.w, e.x + e.w) - Math.min(m.x, e.x); m.x = Math.min(m.x, e.x); });
    // Zahl | Einheit | Zutat
    l.forEach(function (m) { if (m.weg || !NURZAHL.test(m.t)) return; var e = neben(m, true); if (e && NUREINH.test(e.t) && e.x - m.x - m.w < 4 * m.h) { m.t += " " + e.t; m.w = e.x + e.w - m.x; e.weg = true; } });
    var M = l.filter(function (z) { return !z.weg && (MENGE.test(z.t) || VAGE.test(z.t) || FREMD.test(z.t)); }).sort(function (a, b) { return a.x - b.x; }), spalten = [];
    M.forEach(function (m) { var s = spalten.filter(function (s) { return s.some(function (q) { return Math.abs(q.x - m.x) < 0.5 * m.h || Math.abs(q.x + q.w - m.x - m.w) < 0.5 * m.h; }); })[0]; if (s) s.push(m); else spalten.push([m]); });
    spalten.forEach(function (s) {
      var sicher = s.filter(function (m) { return MENGE.test(m.t); }), wert = function (re) { return sicher.reduce(function (n, m) { var z = neben(m, re); return n + (z && frei(z) ? (/[.;,]$|[a-zäöüß]-$/.test(z.t) || z.t.length > 45 ? 0.3 : 1) : 0); }, 0); };
      if (!sicher.length) return; var re = wert(true), li = wert(false), rechts = re >= li;
      if (rechts && li && re - li < 0.2 * sicher.length) { var kante = function (r) { var x = sicher.map(function (m) { return neben(m, r); }).filter(Boolean).map(function (z) { return z.x; }), k = mitte(x); return l.filter(function (z) { return !z.weg && Math.abs(z.x - k) < 2 && z.y > sicher[0].y - 400 && !sicher.some(function (m) { return dicht(m, z); }); }).length; }; if (kante(false) < kante(true)) rechts = false; }
      if (!rechts && li < 2 && sicher.length > 1) return;
      var nx = []; s.forEach(function (m) {
        if (!MENGE.test(m.t) && sicher.length < 2) return; var r = neben(m, rechts);
        if (!r) { // Menge steht mittig neben einem zweizeiligen Namen
          var nah = l.filter(function (z) { return z !== m && frei(z) && Math.abs(z.y - m.y) < 0.95 * m.h && (rechts ? z.x > m.x && z.x - m.x - m.w < 9 * m.h : z.x < m.x && m.x - z.x - z.w < 25 * m.h) && !M.some(function (q) { return q !== m && dicht(q, z); }); }).sort(function (a, b) { return a.y - b.y; });
          if (nah.length === 2 && nah[0].y < m.y && nah[1].y > m.y && Math.abs(nah[0].x - nah[1].x) < 2) { r = nah[0]; r.t += " " + nah[1].t; r.w = Math.max(r.w, nah[1].w); nah[1].weg = true; }
          else if (nah.length === 1 && Math.abs(nah[0].y - m.y) < 0.7 * m.h) r = nah[0]; }
        if (!r || !frei(r)) return;
        if (!rechts) nx.push(r.x); r.t = m.t + " " + r.t; if (rechts) { r.w = r.x + r.w - m.x; r.x = m.x; } r.menge = true; m.weg = true;
      });
      // langer Name, der bis dicht an seine Menge reicht („kleine Kartoffeln 4“): gehört zur selben Spalte
      if (nx.length > 1) l.forEach(function (z) { if (!frei(z) || !nx.some(function (x) { return Math.abs(x - z.x) < 2; }) || !s.some(function (m) { return z.x + z.w > m.x && z.x + z.w < m.x + m.w + 3 * m.h; })) return; var i = z.t.search(/\s(\d|[½¼¾⅓⅔⅛])/); if (i > 2 && MENGE.test(z.t.slice(i + 1))) { z.t = z.t.slice(i + 1) + " " + z.t.slice(0, i); z.menge = true; } });
    }); return l.filter(function (z) { return !z.weg; });
  }
  /** Schrittnummern neben dem Absatz (oft groß, oft tiefer als die erste Zeile) an dessen Anfang setzen */
  function nummern(l) {
    var N = l.filter(function (z) { return /^\d{1,2}[.)]?$/.test(z.t); }).sort(function (a, b) { return a.y - b.y; }), fertig = [];
    N.forEach(function (n) {
      if (parseInt(n.t, 10) !== 1 || fertig.indexOf(n) >= 0) return; var k = [n], auf = N.filter(function (q) { return Math.abs(q.x + q.w / 2 - n.x - n.w / 2) < 1.2 * n.h && Math.abs(q.h - n.h) < 0.2 * n.h && q.y > n.y; });
      for (var i = 0; i < auf.length && parseInt(auf[i].t, 10) === k.length + 1; i++) k.push(auf[i]); if (k.length < 2) return;
      // Spalte mit Mengen („500 g“, „1“, „3 EL“, „2“) oder mit Namen links davon: das sind keine Schrittnummern
      if (l.some(function (z) { return !NURZAHL.test(z.t) && MENGE.test(z.t) && z.x < n.x + n.w + n.h && z.x + z.w > n.x - n.h; }) || k.filter(function (m) { return l.some(function (z) { return z.x < m.x && m.x - z.x - z.w < 25 * m.h && Math.abs(z.y - m.y) < 0.3 * m.h && /^[A-Za-zÀ-ž(]/.test(z.t); }); }).length * 2 > k.length && n.h < 1.3 * mitte(l.map(function (z) { return z.h; }))) return;
      var ziel = k.map(function (m, i) {
        var T = l.filter(function (z) { return N.indexOf(z) < 0 && z.x > m.x + m.w * 0.5 && z.x - m.x - m.w < 8 * m.h && z.y > (i ? k[i - 1].y : m.y - 6 * m.h) && (i + 1 === k.length || z.y - z.h < k[i + 1].y); }).sort(function (a, b) { return a.x - b.x; }); if (!T.length) return null;
        var x = T[0].x; T = T.filter(function (z) { return z.x - x < z.h; }).sort(function (a, b) { return a.y - b.y; }); var a = T.findIndex(function (z) { return z.y > m.y - 0.85 * m.h; }); if (a < 0 || T[a].y > m.y + 1.6 * T[a].h) return null;
        var luft = Math.min.apply(null, T.slice(1).map(function (z, q) { return z.y - T[q].y; })); // hoch bis zum Anfang des Absatzes, wenn Absätze Abstand haben
        for (var o = a; o > 0 && T[o].y - T[o - 1].y < 1.12 * luft; o--); if (o && o < a || !i && !o) a = o; return T[a];
      });
      if (ziel.some(function (z, i) { return !z || ziel.indexOf(z) !== i || MENGE.test(z.t); }) || ziel.reduce(function (s, z) { return s + z.t.length; }, 0) < (n.h > 1.5 * ziel[0].h || /\D$/.test(n.t) ? 12 : 25) * k.length) return;
      ziel.forEach(function (z, i) { z.t = (i + 1) + ". " + z.t; k[i].weg = true; fertig.push(k[i]); });
    }); return l.filter(function (z) { return !z.weg; });
  }
  /** Kopfleiste: „Gesamtzeit“ mit dem Wert darunter (oder darüber) zusammenlegen */
  function kopfleiste(l) {
    var K = l.filter(function (z) { return KOPFWORT.test(z.t); }), such = function (k, d) { return l.filter(function (z) { var y = (z.y - k.y) * d; return !z.weg && y > 0.5 * k.h && y < 2.4 * Math.max(z.h, k.h) && KOPFWERT.test(z.t) && (Math.abs(z.x - k.x) < k.h || Math.abs(z.x + z.w / 2 - k.x - k.w / 2) < k.h); })[0]; };
    var d = K.filter(function (k) { return such(k, 1); }).length >= K.filter(function (k) { return such(k, -1); }).length ? 1 : -1;
    K.forEach(function (k) { var w = such(k, d); if (!w) return; k.t = k.t.replace(/\s*:$/, "") + ": " + w.t; k.w = Math.max(k.w, w.w); w.weg = true; }); return l.filter(function (z) { return !z.weg; });
  }
  /** Zahl der Zeilen, wenn eine durchgehende senkrechte Lücke mit je mindestens 3 Zeilen daneben da ist, sonst 0 */
  function zweispaltig(l, h) {
    if (l.length < 6) return 0; var s = l.slice().sort(function (a, b) { return a.x - b.x; }), e = s[0].x + s[0].w; for (var i = 1; i < s.length; i++) { if (i > 2 && s.length - i > 2 && s[i].x - e > 0.9 * h) return s.length; e = Math.max(e, s[i].x + s[i].w); } return 0;
  }
  /** Lesereihenfolge: erst an breiten waagerechten Lücken, dann an durchgehenden senkrechten Lücken teilen */
  function ordnen(l, tief) {
    if (l.length < 2 || tief > 12) return [l]; var h = mitte(l.map(function (z) { return z.h; })), s, i, best = null, ende;
    s = l.slice().sort(function (a, b) { return a.x - b.x; }); ende = s[0].x + s[0].w; for (i = 1; i < s.length; i++) { if (s[i].x - ende > 0.9 * h && (!best || s[i].x - ende > best.b)) best = { x: (s[i].x + ende) / 2, b: s[i].x - ende }; ende = Math.max(ende, s[i].x + s[i].w); }
    if (best) { var L = l.filter(function (z) { return z.x < best.x; }), R = l.filter(function (z) { return z.x >= best.x; }), tiefste = Math.max.apply(null, R.map(function (z) { return z.y; })), kopfZ = L.filter(function (z) { return (istZut(z.t) || istZub(z.t)) && z.t.length < 60 && z.y - z.h > tiefste; }).sort(function (a, b) { return a.y - b.y; })[0];
      // Steht rechts alles über einer Überschrift der linken Seite (Kopfangabe, dritte Zutatenspalte), dort erst waagerecht teilen
      if (kopfZ && !R.some(function (z) { return z.t.length > 28 && !z.menge && !/^(\d+(?![.)\d])|[½¼¾⅓⅔⅛])/.test(z.t); })) { var ku = l.filter(function (z) { return z.y < kopfZ.y - 0.5 * kopfZ.h; }); return ordnen(ku, tief + 1).concat(ordnen(l.filter(function (z) { return ku.indexOf(z) < 0; }), tief + 1)); }
      // Zutaten in Spalten und darunter die Zubereitung in Spalten: an der Überschrift „Zubereitung“ teilen
      var hz = L.filter(function (z) { return istZub(z.t) && z.t.length < 40; })[0], m = function (z) { return z.menge || /^(\d|[½¼¾⅓⅔⅛])/.test(z.t) && !/^\d{1,2}[.)] /.test(z.t); };
      if (hz && L.some(function (z) { return istZut(z.t) && z.y < hz.y; }) && !R.some(function (z) { return istZut(z.t) || istZub(z.t); })) { var ro = R.filter(function (z) { return z.y < hz.y - 0.5 * hz.h; }), ru = R.filter(function (z) { return ro.indexOf(z) < 0; });
        if (ro.length && ru.length && ro.filter(m).length * 2 >= ro.length && ru.filter(m).length * 2 < ru.length) return ordnen(l.filter(function (z) { return z.y < hz.y - 0.5 * hz.h; }), tief + 1).concat(ordnen(l.filter(function (z) { return z.y >= hz.y - 0.5 * hz.h; }), tief + 1)); }
      return ordnen(L, tief + 1).concat(ordnen(R, tief + 1)); }
    // Waagerecht: bevorzugt dort, wo der größte Teil danach sauber in Spalten zerfällt (sonst reißt eine Lücke mitten durch zwei Spalten), sonst an der größten Lücke
    s = l.slice().sort(function (a, b) { return a.y - b.y; }); ende = s[0].y; var sp = 0; for (i = 1; i < s.length; i++) { var d = s[i].y - s[i].h - ende; if (d > 0.35 * h) { var n = Math.max(zweispaltig(s.slice(0, i), h), zweispaltig(s.slice(i), h)); if (!best || n > sp || n === sp && d > best.b) { best = { y: s[i].y - s[i].h / 2 - d / 2, b: d }; sp = n; } } ende = Math.max(ende, s[i].y); }
    if (best) { var O = l.filter(function (z) { return z.y < best.y; }), U = l.filter(function (z) { return z.y >= best.y; }); if (O.length && U.length) return ordnen(O, tief + 1).concat(ordnen(U, tief + 1)); }
    return [s];
  }
  /** Eine Seite → Zeilen in Lesereihenfolge mit Blocknummer */
  function seite(items, sicht) { var out = []; ordnen(mengenspalte(nummern(kopfleiste(zeilen(stuecke(items, sicht))))), 0).forEach(function (b, n) { b.forEach(function (z) { z.b = n + 1; out.push(z); }); }); out.hoch = sicht[3] - sicht[1] || 0; out.breite = sicht[2] - sicht[0] || 0; return out; }
  function tsv(l) { // Form der Texterkennung, damit derselbe Weg wie beim Foto gilt. Wörter liegen dicht, Spalten sind schon geklärt
    var o = []; l.forEach(function (z, n) { var x = z.x * 4, g = z.w * 4 / Math.max(1, z.t.length); z.t.split(" ").forEach(function (w, i, W) { o.push([5, 1, z.b, 1, n + 1, 1, Math.round(x), Math.round((z.y - z.h) * 4), Math.max(1, Math.round((w.length + (i < W.length - 1 ? 0.7 : 0)) * g)), Math.round((z.gross || z.h) * 4), 99, w, z.art || ""].join("\t")); x += (w.length + 1) * g; }); }); return o.join("\n");
  }
  /** Kopf- und Fußzeilen (gleiche Stelle am Rand mehrerer Seiten) und Webseiten-Reste. In der Seitenmitte bleibt alles: „Für 4 Personen“ steht in Büchern oft überall gleich */
  function saubern(S) {
    var z = {}, k = function (a) { return Math.round(a.y / 6) + "|" + a.t.replace(/\d+/g, "#").toLowerCase(); }; S.forEach(function (l) { var da = {}; l.forEach(function (a) { var q = k(a); if (!da[q]) { da[q] = 1; z[q] = (z[q] || 0) + 1; } }); });
    return S.map(function (l) {
      var o, h = mitte(l.map(function (a) { return a.h; })), rand = (l.hoch || 0) * 0.12, y = l.map(function (a) { return a.y; }), oben = Math.min.apply(null, y), unten = Math.max.apply(null, y);
      o = l.filter(function (a) { var n = z[k(a)]; return !MUELL.test(a.t) && !(n > 1 && (n >= S.length * 0.5 || n > 2) && (!rand || a.y < rand || a.y > l.hoch - rand) && (!/^\d+([.,]\d+)?\s*[A-Za-zÄÖÜäöü]/.test(a.t) || a.y <= oben || a.y >= unten) && a.h < 1.3 * h && !istZut(a.t) && !istZub(a.t)); }); o.hoch = l.hoch; o.breite = l.breite; return o;
    });
  }
  // Bestandteile eines Gerichts: „Zutaten für den Teig“, „Zutaten Soße“, „Die Füllung“ gehören zum selben Rezept
  var TEIL = "(boden|\\S*teig|\\S*belag|\\S*füllung|\\S*(soße|sauce)|\\S*dressing|vinaigrette|marinade|\\S*glasur|\\S*guss|\\S*streusel|\\S*cr[eè]me|topping|garnitur|deko(ration)?|\\S*beilage|\\S*dip|\\S*brühe|\\S*sud|\\S*masse|\\S*schicht|einlage|kruste|panade|außerdem|sonstiges|dough|crust|filling|glaze|frosting|base|garnish)", KOMP = new RegExp("^((für|zum|zur|for|der|die|das|den|dem|the)\\s+)*(\\S+er? )?" + TEIL + "\\s*:?$", "i"), ANGABE = /^(?!\d{1,2}[.)])(für |ca\.? |ergibt |serves |servings|makes |yield)?\s*\d|^(portionen|personen|servings?|serves|yields?|makes)\b|(zeit|dauer|time)\b.*\d|^(schwierigkeit|aufwand|kalorien|pro portion)/i;
  var NEBEN = /^(nährwerte?|nutrition|tipps?|hinweise?|notiz(en)?|notes?|variante|info|kommentare?|comments|vorbereitung|utensilien|equipment|außerdem|dazu passt|bewertung)\b/i, VERZEICHNIS = /^(inhalt|inhaltsverzeichnis|rezeptverzeichnis|rezeptregister|rezeptübersicht|register|contents|table of contents|index)\b.{0,12}$/i;
  function istMenge(t) { return t.length < 70 && /^(ca\.? ?|etwa )?(\d|[½¼¾⅓⅔⅛])/.test(t) && !/^\d{1,2}[.)]/.test(t) && /[A-Za-zÀ-ž]{2}/.test(t) && !/[.!?]$/.test(t) && !/^\d+\s?(personen|portionen|pers|min|std|stunden|servings|stücke?\b|h\b|kcal|kj)/i.test(t); }
  function istSchritt(z) { return istZub(z.t) && z.t.length < 40 || /^\d{1,2}[.)] ?[A-ZÄÖÜ]/.test(z.t) || z.t.length > 25 && /[a-zäöüß]{3}[.!]$/.test(z.t); }
  function zutTeil(t) { var r = t.replace(ZUT, "").replace(/^[\s:–-]+/, ""); return KOMP.test(r) || /^(für|zum|zur) (den|die|das|dem)\b/i.test(r); }
  /** Rezepte trennen. Anker ist eine Zutaten-Überschrift oder eine Mengenliste; ein eigener Titel davor beginnt ein neues Rezept. Gibt Zeilenlisten zurück, der Titel ist markiert (gross) */
  function teilen(S) {
    var alle = [], buch = S.length > 2; S.forEach(function (l, n) { if (buch && l.some(function (z) { return VERZEICHNIS.test(z.t); }) && !l.some(function (z) { return istZut(z.t) || istZub(z.t); })) return; l.forEach(function (z) { z.s = n; alle.push(z); }); }); if (!alle.length) return [];
    var hoch = function (z) { return z.h; }, koerper = Math.min(mitte(alle.filter(function (z) { return z.t.length > 12; }).map(hoch)) || 1e9, mitte(alle.map(hoch))) || 1, start = [], schrift = {}, i, grund = "", u = -1, schritt = false;
    alle.forEach(function (z) { schrift[z.f] = (schrift[z.f] || 0) + z.t.length; }); Object.keys(schrift).forEach(function (f) { if (!grund || schrift[f] > schrift[grund]) grund = f; });
    function name(a) { return /[A-Za-zÀ-ž]{3}/.test(a.t) && a.t.length < 90 && !istZub(a.t) && !istZut(a.t) && !NEBEN.test(a.t) && !ANGABE.test(a.t) && !istMenge(a.t); }
    function gross(i, von, s) { // größte Schrift zwischen dem vorigen Anker und hier, bei gleicher Größe die nächste
      var g = 0, k = -1, j, da = function (a) { return (s === undefined || a.s === s) && a.h > 1.25 * koerper && a.h > alle[i].h * (istZut(alle[i].t) ? 1.05 : 1.25) && name(a); };
      for (j = i - 1; j > von && i - j < 80; j--) if (da(alle[j])) g = Math.max(g, alle[j].h);
      for (j = i - 1; j > von && i - j < 80 && k < 0; j--) if (da(alle[j]) && alle[j].h > 0.93 * g) k = j; return k;
    }
    function klein(i, von, wort) { // Titel in Textgröße: kurze Zeile direkt über den Zutaten
      var j = i - 1; while (j > von && i - j < 5 && ANGABE.test(alle[j].t)) j--; var a = alle[j]; if (!a || j <= von || a.s !== alle[i].s || !name(a) || a.t.length > 60 || /[.!?:,;]$/.test(a.t) || !/^["„»]?[A-ZÀ-ÞĀ-Ž\d]/.test(a.t)) return -1;
      var fett = a.f !== grund || a.h > 1.1 * koerper, v = alle[j - 1]; return fett || wort && (!v || v.s !== a.s || /[.!?]$/.test(v.t)) ? j : -1;
    }
    for (i = 0; i < alle.length; i++) {
      var z = alle[i], wort = istZut(z.t) && z.t.length < 60 && !/[a-zäöüß]{3}\.$/.test(z.t), liste = !wort && (u < 0 || schritt) && istMenge(z.t) && alle.slice(i, i + 5).filter(function (a) { return a.s === z.s && istMenge(a.t); }).length > 2;
      if (!wort && !liste) { if (istSchritt(z)) schritt = true; continue; }
      var alt = start[start.length - 1], teil = wort && zutTeil(z.t), k = gross(i, u, z.s), q, kl = k < 0 && !teil && (!alt || schritt) ? klein(i, u, wort) : -1, fett = kl >= 0 && (alle[kl].f !== grund || alle[kl].h > 1.1 * koerper);
      if (k < 0 && !fett) { q = gross(i, u); if (q >= 0) k = q; } if (k < 0) k = kl;
      var neu = k >= 0; if (neu && alt && (KOMP.test(alle[k].t) && alle[k].s === alt.s && !(alle[k].h > 0.92 * alt.h) || !schritt && alle[k].s === alt.s && alle[k].h < 0.85 * alt.h)) neu = false;
      if (k < 0 && wort && !teil && alt && schritt && (z.s !== alle[i - 1].s || alle.slice(u + 1, i).some(function (a) { return istZub(a.t) && a.t.length < 40; }))) { for (q = i; q - 1 > u && alle[q - 1].s === z.s && ANGABE.test(alle[q - 1].t); q--); start.push({ a: q, bis: q - 1, z: i, h: start[start.length - 1].h, s: z.s }); } // der Titel fehlt (nur als Bild): lieber ohne Titel als zwei Rezepte mischen
      if (neu) { var bis = k; if (k < i) { while (k > u + 1 && alle[k - 1].s === alle[k].s && Math.abs(alle[k - 1].h - alle[bis].h) < 0.1 * alle[bis].h && alle[k].h > 1.1 * koerper && name(alle[k - 1]) && alle[k].y - alle[k - 1].y < 2 * alle[k].h && alle[k].y > alle[k - 1].y) k--; } start.push({ a: k, bis: bis, z: i, h: alle[bis].h, s: alle[bis].s }); }
      if (neu || wort || alt) { u = i; schritt = false; }
    }
    // Blog-Beitrag und seine Rezeptkarte tragen denselben Titel: ein Rezept, nicht zwei
    var gleich = function (s) { return alle.slice(s.a, s.bis + 1).map(function (z) { return z.t; }).join(" ").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").replace(/ (?:recipe|rezept|recette|receta|ricetta|recept|receita|przepis|tarifi)\b/g, "").trim(); };
    start = start.filter(function (s, i) { return !i || !gleich(s) || gleich(s) !== gleich(start[i - 1]); });
    if (start.length < 2) return [alle];
    return start.map(function (s, n) {
      var l = alle.slice(s.a, n + 1 < start.length ? start[n + 1].a : alle.length), t = l.slice(0, s.z > s.a ? s.bis - s.a + 1 : 0), g = Math.max.apply(null, l.map(function (z) { return z.h; })), fertig = false, titel = t.map(function (z) { return z.t; }).join(" ");
      for (var j = s.z - s.a + 1; j < l.length; j++) { // Kapitelseite oder Anhang hinter dem Rezept abschneiden
        if (fertig && l[j].s !== l[j - 1].s && l[j].h > 1.25 * koerper && l[j].h > 0.8 * s.h && name(l[j]) && titel.indexOf(l[j].t) < 0) { l = l.slice(0, j); break; } if (istSchritt(l[j]) && !(istZub(l[j].t) && l[j].t.length < 40)) fertig = true;
      }
      t.forEach(function (z) { z.gross = 2 * Math.max(g, koerper); }); return l;
    });
  }
  /** „Zutaten für den Teig“ und „Die Soße“ über „Zutaten“ werden Zwischenüberschriften in der Zutatenliste */
  function gruppen(l) {
    var o = []; l.forEach(function (z, i) {
      var v = o[o.length - 1], kurz = istZut(z.t) && z.t.length < 60, r = z.t.replace(ZUT, "").replace(/^[\s:–-]+|[\s:]+$/g, "");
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
    var n = function (x) { return x.toLowerCase().replace(/[^\p{L}\d]/gu, ""); }; return r.filter(function (o, i) { return !r.some(function (q, j) {
      if (i === j || !o.titel || n(q.titel) !== n(o.titel)) return false; var da = q.zutaten.map(function (z) { return n(z.t); }), g = o.zutaten.filter(function (z) { return da.indexOf(n(z.t)) >= 0; }).length, w = function (a) { return a.zutaten.length + a.schritte.length; };
      return (g >= 0.6 * o.zutaten.length || o.zutaten.filter(function (z) { return istMenge(z.t); }).length < 2) && (w(q) > w(o) || w(q) === w(o) && j < i); }); });
  }
  /** „Schritt 1“ wird Nummer; Nährwerte und alles nach dem Rezept fallen weg */
  function rahmen(l) {
    var out = [], nr = "", zut = false, sch = false, aus = ""; l.forEach(function (z) {
      if (istZut(z.t) || istZub(z.t)) { if (istZut(z.t)) zut = true; else sch = true; aus = ""; }
      if (NAEHR.test(z.t) && zut) { aus = "n"; return; } if (zut && sch && z.t.length < 70 && ENDE.test(z.t)) aus = "e";
      if (aus === "e") return; if (aus === "n") { if (z.t.length < 60 && (NAEHRZEILE.test(z.t) || /^(ca\. ?)?[\d.,]+ ?(g|mg|%|kcal|kj)?$|^(pro|je|per) /i.test(z.t))) return; aus = ""; }
      var m = /^(?:schritt|step|étape|paso|passo|stap|krok|adım)\s*(\d{1,2})\s*[:.)–-]?\s*(.*)$/i.exec(z.t); if (m && !m[2]) { nr = m[1] + ". "; return; } if (m && /^[A-ZÄÖÜÀ-Ž]/.test(m[2])) z.t = m[1] + ". " + m[2]; else if (nr && /^[A-ZÄÖÜÀ-Ž]/.test(z.t)) z.t = nr + z.t; nr = "";
      if (sch && /^(quelle|fotos?|bild|rezept von|rezept und foto)s?:/i.test(z.t) && z.t.length < 70) return; if (sch && /^(guten appetit|lasst es euch schmecken|bon app[ée]tit|enjoy|buon appetito|buen provecho|eet smakelijk|smacznego|afiyet olsun)[ .!]*$/i.test(z.t)) return; out.push(z);
    }); return out;
  }
  /** „Mehl, 250 g“: Steht in der ganzen Liste die Menge hinten, kommt sie nach vorn */
  function hintenVor(l) {
    var a = l.findIndex(function (z) { return istZut(z.t); }); if (a < 0) return l; var e = l.findIndex(function (z, i) { return i > a && istZub(z.t); }), T = l.slice(a + 1, e < 0 ? l.length : e);
    var teile = function (z) { var v = /^([A-Za-zÀ-ž].{1,50}?),? (etwas|nach Belieben|nach Geschmack|n\. ?B\.)$/.exec(z.t); if (v) return [v[1], v[2]]; var i = z.t.search(/(?:(?:^|\s)(?:ca\.|etwa)\s)?(?:\d|[½¼¾⅓⅔⅛])/), m = i > 2 && z.t.length < 70 && MENGE.test(z.t.slice(i).trim()) && /^[A-Za-zÀ-ž(]/.test(z.t) ? [z.t.slice(0, i).replace(/[\s,:;–-]+$/, ""), z.t.slice(i).trim()] : null; return m && m[0].length > 1 ? m : null; };
    var H = T.filter(teile); if (H.filter(function (z) { return /\d|[½¼¾⅓⅔⅛]/.test(z.t); }).length < 3 || H.length < T.length * 0.5 || T.some(function (z) { return /^(\d|[½¼¾⅓⅔⅛])/.test(z.t) && !/^\d{1,2}[.)] /.test(z.t); })) return l;
    H.forEach(function (z) { var m = teile(z); z.t = m[1] + " " + m[0]; }); return l;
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
      if (ein === null && a.t.length < 60 && !Z_ART.test(a.t) && /[|•·,(]|\s[-–]\s/.test(a.t)) a.t.split(/\s*[|•·,()]\s*|\s+[-–]\s+/).forEach(function (x) { if (ein === null && nurDauer(x)) ein = minuten(x); });
      if (!o.portionen && a.t.length < 120) {
        var t = a.t; if (/^(?:servings?|serves|yields?|makes|portions?|portionen|raciones|porciones|porzioni|porties|porções|porcje|porsiyon)\s*:?$/iu.test(t)) { p = wert(a, function (x) { return /^\d{1,3}(?: ?[-–] ?\d{1,3})?(?: \p{L}+)?$/u.test(x); }); if (p) t += " " + p.t; }
        m = t.match(PORT1); p = t.match(PORT2); if (m && p && p.index < m.index) m = null; if (m) p = null;
        if ((m || p) && !/calor|kcal|per serving|pro portion|\bvotes?\b/i.test(t)) { var q = m || p, wo = m ? "" : q[3] || ""; o.portionen = q[1] + (q[2] ? "-" + q[2] : "") + (/^stück$/i.test(wo) || /stück/i.test(q[0]) || wo && /^(?:makes|yields?)/i.test(q[0].trim()) && !new RegExp("^(?:" + P_WORT + ")$", "iu").test(wo) ? " Stück" : /person|pers\.|pour|people/i.test(q[0]) ? " Personen" : " Portionen"); }
      }
    });
    var ges = Object.keys(z).filter(function (k) { return Z_GES.test(k); })[0], teile = Object.keys(z).filter(function (k) { return !/^(?:active|hands)/.test(k); }), s = ges ? z[ges] : teile.length ? teile.reduce(function (x, k) { return x + z[k]; }, 0) : ein; if (!s && Object.keys(z).length) s = z[Object.keys(z)[0]];
    if (s) o.zeit = "Gesamtzeit: " + s + " Minuten"; return o;
  }
  function kopfzeile(t, re) { t = t.replace(/\s*\([^)]*\)\s*(?=:?$)/, ""); return t.length < 60 && re.test(t) && !minuten(t) && !/[.!?]$/.test(t.replace(re, "").trim() || "x") && t.replace(re, "").trim().split(/\s+/).length < 7; }
  /** Rezept mit Überschriften: jede Zeile bekommt ihre Rolle (Z neue Zutat, F Fortsetzung, G Gruppe, S neuer Schritt, K nur Kopf). Webseiten-Reste, Nährwerte, Geräte und Kommentare fallen weg. */
  function rollen(l) {
    var roh = l.map(function (z) { return Object.assign({}, z); });
    l.forEach(function (z) { if (HAKEN.test(z.t)) { z.t = z.t.replace(HAKEN, "").trim(); z.haken = true; } }); l = l.filter(function (z) { return z.t && !KNOPF.test(z.t); });
    var koerper = mitte(l.filter(function (z) { return z.t.length > 12; }).map(function (z) { return z.h; })) || 1, teil = "", T = [], akt = null;
    l.forEach(function (z) {
      var art = istZut(z.t) && kopfzeile(z.t, ZUT) ? "z" : istZub(z.t) && kopfzeile(z.t, ZUB) ? "s" : z.t.length < 45 && TIPP.test(z.t) ? "t" : WEG.test(z.t) || GERAET.test(z.t) ? "w" : "";
      if (art === "z" && akt && akt.art === "s" && !z.haken && z.h < koerper * 1.02 && z.f === (akt.z[0] || {}).f) art = ""; // Fließtext, der mit „Ingredients …“ beginnt
      if (art === "t" && !T.length || art === "w" && !T.length) { if (GERAET.test(z.t)) { z.art = "K"; teil = "geraet"; } else z.art = "K"; if (!GERAET.test(z.t)) teil = "kopf"; akt = null; return; }
      if (art) { akt = { art: art, k: z, z: [] }; T.push(akt); return; }
      if (akt) akt.z.push(z); else if (teil === "geraet") z.geraet = true;
    });
    var Zt = T.filter(function (t) { return t.art === "z"; }), voll = function (t) { return t.z.filter(function (z) { return FK.hatMenge(z.t); }).length; }; if (!Zt.some(function (t) { return voll(t) > 0 || t.z.length > 1; })) return ohneUeberschrift(rahmen(roh));
    // Eine Zeitangabe aus der Spalte daneben gehört in den Kopf, nie zu den Zutaten
    var streu = []; Zt.forEach(function (t) { t.z = t.z.filter(function (z) { var weg = !z.haken && z.t.length < 45 && (nurDauer(z.t) || Z_ART.test(z.t) && !z.t.replace(Z_ART, "").replace(/[\s:]/g, "") || Z_ART.test(z.t) && !FK.hatMenge(z.t) && nurDauer(z.t.replace(Z_ART, "").replace(/^[\s:]+/, ""))); if (weg) streu.push(z); return !weg; }); });
    // Blog-Beitrag und darunter die Rezeptkarte: Die Zutaten stehen zweimal, es zählt die Fassung mit mehr Mengen
    if (Zt.length > 1) { var beste = Zt.slice().sort(function (a, b) { return voll(b) - voll(a) || T.indexOf(b) - T.indexOf(a); })[0], wort = function (t) { return t.z.map(function (z) { return (z.t.toLowerCase().match(/\p{L}{4,}/gu) || []).join(" "); }).join(" ").split(" ").filter(Boolean); }, bw = wort(beste);
      Zt.forEach(function (t) { if (t === beste) return; var w = wort(t), gleich = w.filter(function (x) { return bw.indexOf(x) !== -1; }).length; if (voll(t) < 2 && voll(beste) > 2 && T.indexOf(t) < T.indexOf(beste) || w.length && gleich > w.length * 0.6 && voll(t) <= voll(beste)) { t.art = "w"; var i = T.indexOf(t), j; if (i < T.indexOf(beste)) for (j = i + 1; j < T.length && T[j].art !== "z"; j++) { if (T.slice(T.indexOf(beste)).some(function (q) { return q.art === T[j].art && q.z.length; }) && T[j].art === "s" || T[j].art === "t") T[j].art = "w"; } } }); }
    var kopf = l.slice(0, l.indexOf(T[0].k)), einheit = /^\S*\d\S*(?: [\d½¼¾⅓⅔]\S*)? ?(?:g|kg|ml|cl|dl|l|el|tl|cups?|tbsp|tsp|oz|lbs?|tablespoons?|teaspoons?)(?!\p{L})/iu;
    var info = kopfangaben(kopf.concat.apply(kopf.concat(streu, T.filter(function (t) { return t.art === "s" && /\(/.test(t.k.t); }).map(function (t) { return { t: t.k.t.replace(/^[^(]*/, ""), x: t.k.x, y: t.k.y, w: t.k.w, h: t.k.h, s: t.k.s }; })), T.slice(0, T.findIndex(function (t) { return t.art === "z"; })).filter(function (t) { return t.art === "w"; }).map(function (t) { return t.z; }).concat(Zt.map(function (t) { return [t.k].concat(t.z.slice(0, 2).filter(function (z) { return !z.haken && !einheit.test(z.t); })); }))));
    var mitSchritten = T.some(function (t) { return t.art === "s" && t.z.length; }); // sonst stehen die Schritte vielleicht vor den Zutaten
    kopf.forEach(function (z) { if (z.geraet || mitSchritten && !einheit.test(z.t) && z.h < koerper * 1.3 || KOPFREST.test(z.t)) z.art = "K"; }); if (kopf.every(function (z) { return z.art === "K"; })) kopf.slice(0, 3).forEach(function (z) { delete z.art; });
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
      if (v && v.s === z.s && (v.t.match(/\(/g) || []).length > (v.t.match(/\)/g) || []).length && /\)/.test(z.t) && !z.haken) { aus.push(neu(z, z.t, "F")); return; }
      if (sicher) { aus.push(neu(z, z.t, z.haken || !v || !nah && !/^[\p{Ll}(]/u.test(z.t) || !nah && menge ? "Z" : "F")); return; }
      if (v && dicht && !anders && !(menge && passtNoch(v, z, rand))) { aus.push(neu(z, z.t, "F")); return; }
      if (!v || menge || weit || nah && passtNoch(v, z, rand) && !/[-,(]$|(?:^|\s)(?:and|or|und|oder|et|ou|y|o|e|en|of|i|lub|ve|with|mit|de|di|du|van)$/iu.test(v.t) && !/^\(/.test(z.t)) { aus.push(neu(z, z.t, "Z")); return; }
      aus.push(z); // unklar: foto-kern entscheidet nach dem Wortlaut
    });
  }
  var GRUSS = /^[¡\s]*(?:enjoy|bon app[ée]tit|guten appetit|lasst es euch schmecken|buen provecho|buon appetito|eet smakelijk|bom apetite|smacznego|afiyet olsun)[\s!.:)]*$/iu;
  function schrittRollen(l, aus, neu) {
    l = l.filter(function (z) { return !GRUSS.test(z.t) && !(z.t.length < 70 && /^(?:quelle|fotos?|bild|rezept von|rezept und foto|source|photo(?:s| by)?|recipe by)s?\s?:/i.test(z.t)); });
    // Nummern stehen als eigene Spalte daneben und kommen alle zuerst: über die Höhe der Zeile zuordnen
    var spalte = l.filter(function (z) { return /^\d{1,2}[.)]?$/.test(z.t); }); if (spalte.length > 1 && l.indexOf(spalte[1]) === l.indexOf(spalte[0]) + 1) { l.forEach(function (z) { if (spalte.indexOf(z) < 0 && spalte.some(function (q) { return q.s === z.s && q.x < z.x && Math.abs(q.y - z.y) < 0.6 * z.h; })) z.haken = true; }); l = l.filter(function (z) { return spalte.indexOf(z) < 0; }); }
    var nr = 0, offen = false, kopf = "", zahl = l.filter(function (z) { return SCHRITT.test(z.t) || /^\d{1,2}(?:[.)]|$)/.test(z.t); }).length, nackt = !zahl && l.filter(function (z) { return /^\d{1,2} \p{Lu}/u.test(z.t); }).length > 1, haken = l.filter(function (z) { return z.haken; }).length > 1, f = {}, viel = "";
    l.forEach(function (z) { f[z.f] = (f[z.f] || 0) + z.t.length; if (!viel || f[z.f] > f[viel]) viel = z.f; });
    if (!zahl && !nackt && !haken && l.length > 1 && l.every(function (z) { return /[.!?]\)?$/.test(z.t) && /^[\p{Lu}\d]/u.test(z.t); })) haken = l.forEach(function (z) { z.haken = true; }) || true; // jede Zeile ein ganzer Satz
    l.forEach(function (z, i) {
      var t = z.t, m = t.match(SCHRITT), n = m && (+m[1] === nr + 1 || +m[1] === 1) ? +m[1] : 0; if (n) t = t.slice(m[0].length); else { m = t.match(nackt ? /^(\d{1,2})(?:\s+(?=\p{Lu})|$)/u : /^(\d{1,2})(?:\s?[.)]\s*(?=\D|$)|$)/); if (m && (+m[1] === nr + 1 || +m[1] === 1 && nr > 1)) { n = +m[1]; t = t.slice(m[0].length); } }
      if (n) { nr = n; offen = true; } if (!t.trim()) return;
      var w = l[i + 1]; if (!n && !z.haken && t.length < 50 && z.f !== viel && !z.gemischt && !/[.!?,]$/.test(t) && w && w.f === viel) { kopf = t.replace(/\s*:$/, "") + ": "; offen = true; return; }
      aus.push(neu(z, kopf + t, offen || haken && z.haken ? "S" : nr ? "s" : "")); offen = false; kopf = "";
    });
  }
  /** seiten = [{ items, view }] → { rezepte: [{ titel, portionen, zeit, zutaten, schritte, tipp, seiten }], leer: [Seiten ohne Text], halb: Überschrift da, aber keine Zutaten – die stecken vielleicht in einem Bild } */
  function lesen(seiten) {
    var S = seiten.map(function (p) { return seite(p.items, p.view); }), leer = []; S.forEach(function (l, n) { if (l.reduce(function (s, z) { return s + z.t.length; }, 0) < 25) leer.push(n + 1); });
    S = saubern(S); var sp = spiegel(S), r = teilen(S).map(function (l) {
      var R = rollen(gruppen(hintenVor(l))), je = {}, nr = []; R.l.forEach(function (z) { if (!je[z.s]) { je[z.s] = []; nr.push(z.s); } je[z.s].push(z); });
      var o = FK.lesen(nr.map(function (n) { return tsv(je[n]); }), sp); if (R.portionen) o.portionen = R.portionen; if (R.zeit) o.zeit = R.zeit; o.seiten = nr.map(function (n) { return n + 1; }); return o;
    }); return { rezepte: einmal(r.filter(function (o) { return o.zutaten.length > 1 || o.zutaten.length && o.schritte.length; })), leer: leer, halb: S.some(function (l) { return l.some(function (z) { return z.t.length < 40 && (istZut(z.t) || istZub(z.t)); }); }) };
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
