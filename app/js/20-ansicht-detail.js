  // ------------------------------------------------------------------ Ansicht: Detail
  // Woher die Teile des Rezepts stammen (App-Vergleich A6)
  var HERKUNFT_NAME = { caption: "der Beschreibung", blog: "dem Blog", ocr: "dem Text im Video oder Bild", comment: "der Ergänzung (Kommentar/Nachricht)", speech: "dem gesprochenen Ton", translation: "der Übersetzung", manual: "deiner Eingabe" };
  function herkunftText(r, e) {
    var pv = r.provenance || {}, teile = [];
    if (e && rfBilder(e.id).length) return e.edit ? "Aus deinem Foto oder deiner PDF, von dir bearbeitet." : "Aus deinem Foto oder deiner PDF.";
    if (e && e.edit) return "Von dir bearbeitet.";
    [["ingredients", "Zutaten"], ["steps", "Schritte"]].forEach(function (f) { if (pv[f[0]] && HERKUNFT_NAME[pv[f[0]]]) teile.push(f[1] + " aus " + HERKUNFT_NAME[pv[f[0]]]); });
    if (r.ingredientsFromSteps) teile.push("Mengen aus den Schritten");
    return teile.length ? teile.join(" · ") + "." : "";
  }
  // Rezept im Netz suchen (A4): Qwant (Frankreich) – nur auf Tipp, mit Titel und Creator
  function netzSucheUrl(r, e) {
    var q = [titleOf(e), r.source && r.source.account ? r.source.account : "", "Rezept"].filter(Boolean).join(" ");
    return "https://www.qwant.com/?q=" + encodeURIComponent(q);
  }
  // Schritt mit antippbaren Kochbegriffen (C11)
  function schrittText(t) { return S.prefs.tassenOriginal ? t : K.tassenText(t); } // „1/4 Tasse Teig“ → „60 ml Teig“ (Jakob, 25.12.2026)
  function schrittHtml(text) {
    var hits = K.kochbegriffeIn ? K.kochbegriffeIn(text) : [], out = "", pos = 0;
    hits.forEach(function (h) { out += esc(text.slice(pos, h.start)) + '<button class="begriff" data-a="begriff" data-b="' + esc(h.begriff) + '" aria-label="' + esc(h.wort) + ' – Erklärung">' + esc(h.wort) + '</button>'; pos = h.ende; });
    return out + esc(text.slice(pos));
  }
  // Label „Zeit“ oder „Nährwert-Fokus“ antippen: der Rechenweg dieses Rezepts; falsch -> melden (Jakob, 28.10.)
  var r1z = function (x) { return String(Math.round(x * 10) / 10).replace(".", ","); };
  function labelRechnung(e, gruppe, label) {
    var r = e.recipe, zeilen = [], text = "", kurz = "";
    if (gruppe === "Zeit") {
      var za = zeitAnzeige(e);
      if (za.art === "bei dir") { text = "Du hast " + za.min + " Minuten eingetragen oder im Kochmodus gebraucht."; kurz = "eigene Zeit " + za.min; }
      else if (!r.timeEstimated && r.timeTotal) { text = "Die Zeit steht so im Rezept (" + r.timeTotal + " Minuten)."; kurz = "laut Rezept " + r.timeTotal; }
      else {
        var z = K.zeitAnalyse(r, S.lernen && S.lernen.zeiten);
        if (z && z.teile) {
          zeilen = z.teile.map(function (t) { return { links: (t.schritt ? t.schritt + ". " : "") + t.text, rechts: r1z(t.min) + " Min.", sub: t.art }; });
          var f = zeitFaktor();
          text = "Geschätzt aus den Schritten: zusammen " + r1z(z.roh) + " Minuten, gerundet " + z.total + (f !== 1 ? ", mit deinem Faktor " + r1z(f) + " → " + za.min : "") + " Minuten." + (z.ueberNacht ? " „Über Nacht“ ist nicht mitgezählt." : "") + " Steht eine Zeit im Schritt, zählt sie (bei „20–25 Minuten“ die Mitte). Sonst schätzt die App typische Dauern; nennt das Rezept andere Zeiten, sind Schritte ohne Zeit meist kurz.";
          kurz = "geschätzt " + z.total + " (roh " + r1z(z.roh) + "): " + z.teile.map(function (t) { return r1z(t.min) + " " + t.art.split(",")[0]; }).join(" | ");
        }
      }
    } else if (gruppe === "Nährwert-Fokus") {
      var info = K.FOKUS_INFO && K.FOKUS_INFO[label], l = (r.labels || []).filter(function (x) { return x.gruppe === gruppe && x.label === label; })[0] || {};
      if (!info) { text = l.basis === "laut Creator" ? "Das sagt der Creator im Beitrag – die App rechnet es nicht nach." : "Grundlage: " + (l.basis || "unbekannt") + "."; kurz = label + " " + (l.basis || ""); }
      else if (/creator|blog/i.test(l.basis || "")) { text = info.regel + " Grundlage sind die Nährwerte, die der Creator oder Blog angibt."; kurz = label + " laut Angabe"; }
      else {
        var a = K.naehrwertAnteile(r, NW, info.feld, { zuordnungen: Z() });
        var eu = "";
        if (info.nrv && a.proPortion && r.nutrition && r.nutrition.totalGrams) { var je100 = a.summe * r.nutrition.servings / r.nutrition.totalGrams * 100; eu = " Je 100 g Zutaten (roh gewogen) sind es " + r1z(je100) + " " + info.einheit + " (" + Math.round(je100 / info.nrv * 100) + " % des Bezugswerts) – die EU-Regel für „reich an " + info.name + "“ (30 % je 100 g) ist damit " + (je100 >= info.nrv * 0.3 ? "auch erfüllt." : "nicht erfüllt."); }
        text = info.regel + " Dieses Rezept: " + r1z(a.summe) + " " + info.einheit + (a.proPortion ? " je Portion" : " im ganzen Rezept") + (info.anteil && r.nutrition ? " (" + info.anteil(r.nutrition.values) + ")" : "") + ". Gerechnet aus Menge × Wert je 100 g (Bundeslebensmittelschlüssel BLS 4.0)." + eu + (a.offen.length ? " Ohne Nährwert, also nicht mitgezählt: " + a.offen.join(", ") + "." : "");
        zeilen = a.teile.filter(function (t) { return t.menge > 0; }).slice(0, 8).map(function (t) { return { links: t.name + " (" + t.gramm + " g)", rechts: r1z(t.menge) + " " + info.einheit, sub: r1z(t.je100) + " " + info.einheit + " je 100 g · " + t.anteil + " % · " + t.bls }; });
        kurz = label + ": " + r1z(a.summe) + " " + info.einheit + " | " + a.teile.slice(0, 5).map(function (t) { return t.name + " " + t.gramm + " g → " + r1z(t.menge); }).join(", ") + (a.offen.length ? " | offen: " + a.offen.join(", ") : "");
      }
    }
    return { text: text, zeilen: zeilen, kurz: kurz };
  }
  function labelSheet(id, gruppe, label) {
    var e = S.recipes[id], rr = labelRechnung(e, gruppe, label);
    UI.labelKurz = rr.kurz;
    sheet('<h2>' + esc(label) + '</h2><p class="small muted">' + esc(gruppe === "Zeit" ? "So kommt die Zeit zustande" : "So rechnet die App") + '</p><p class="small">' + esc(rr.text) + '</p>' +
      (rr.zeilen.length ? '<div class="group">' + rr.zeilen.map(function (z) { return '<div class="row"><span class="main"><span>' + esc(z.links) + '</span>' + (z.sub ? '<span class="sub">' + esc(z.sub) + '</span>' : '') + '</span><span class="small" style="white-space:nowrap">' + esc(z.rechts) + '</span></div>'; }).join("") + '</div>' : '') +
      (gruppe === "Zeit" ? '<button class="btn soft" data-a="zeit" data-id="' + esc(id) + '">' + ic("clock") + 'Meine Zeit eintragen</button>' : '') +
      '<button class="btn soft" data-a="label-falsch" data-id="' + esc(id) + '" data-g="' + esc(gruppe) + '" data-l="' + esc(label) + '">Rechnung stimmt nicht – melden</button><button class="btn ghost" data-a="close-sheet">Schließen</button>');
  }
  function begriffSheet(b) {
    var e = (K.KOCHBEGRIFFE || []).filter(function (x) { return x[0] === b; })[0];
    if (!e) return;
    sheet('<h2>' + esc(e[0].charAt(0).toUpperCase() + e[0].slice(1)) + '</h2><p>' + esc(e[1]) + '</p><button class="btn soft" data-a="close-sheet">Verstanden</button>');
  }
  // Zutat ersetzen (C9): Vorschläge mit Nährwert-Vergleich je 100 g (BLS)
  function nw100(key) { var f = K.findNutrientEntry(key, NW.zutaten || NW); return f && f.entry && f.entry.n ? f.entry.n : null; }
  function ersatzSheet(id, n) {
    var e = S.recipes[id], i = e && e.recipe.ingredients[n]; if (!i) return;
    var alt = K.ersatzFuer(i), a0 = nw100(i.key);
    var vgl = function (x) {
      var b = nw100(x.key); if (!a0 || !b) return "";
      var d = function (k, u) { var v = Math.round((b[k] - a0[k]) * 10) / 10; return (v > 0 ? "+" : "") + String(v).replace(".", ",") + " " + u; };
      return "je 100 g: " + d("kcal", "kcal") + " · Eiweiß " + d("protein", "g") + " · Fett " + d("fat", "g");
    };
    sheet('<h2>' + esc(i.name) + ' ersetzen</h2><p class="small muted">Vorschläge, die beim Kochen meist gut gehen. Die Nährwerte vergleicht die App mit dem Bundeslebensmittelschlüssel.</p><div class="group">' +
      alt.map(function (x, k) {
        var menge = i.qty != null && x.faktor ? clean2(K.fmtQty(K.rundeMenge ? K.rundeMenge(i.qty * x.faktor, i.unit) : i.qty * x.faktor) + " " + unitText(i.unit, i.qty)) : "";
        return '<div class="row"><span class="main"><span class="title">' + esc((menge ? menge + " " : "") + x.name) + '</span><span class="sub">' + esc([x.hinweis, vgl(x)].filter(Boolean).join(" · ")) + '</span></span>' +
          '<button class="btn soft" style="width:auto" data-a="ersatz-nehmen" data-id="' + esc(id) + '" data-n="' + n + '" data-k="' + k + '">Nehmen</button></div>';
      }).join("") + '</div><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  function ersatzNehmen(id, n, k) {
    var e = S.recipes[id], r = e.recipe, i = r.ingredients[n], x = K.ersatzFuer(i)[k]; if (!x) return;
    var zeilen = r.ingredients.map(ingLine);
    var q = i.qty != null && x.faktor ? K.fmtQty(K.rundeMenge ? K.rundeMenge(i.qty * x.faktor, i.unit) : i.qty * x.faktor) + " " + unitText(i.unit, i.qty) + " " : "";
    zeilen[n] = clean2(q + x.name + ", statt " + i.name + (x.faktor === 0 ? " – " + x.hinweis : ""));
    e.edit = { ingredients: zeilen, steps: (e.edit && e.edit.steps) || r.steps.slice(), at: Date.now() };
    applyEdit(r, e.edit); e.updatedAt = Date.now(); save("recipes"); closeSheet(); render();
    toast(x.name + " statt " + i.name + " · rückgängig unter „Mehr → Rezept bearbeiten“");
  }
  // Geteiltes Rezept (B6): Hinweis auf das Original, bis der Link einmal angetippt wurde
  function originalHinweis(id) {
    var e = S.recipes[id]; if (!e || !e.geteilt || e.originalGeoeffnet || !e.recipe.source.url) return;
    UI.origGezeigt = UI.origGezeigt || {}; if (UI.origGezeigt[id]) return; UI.origGezeigt[id] = true;
    var acc = e.recipe.source.account ? "@" + e.recipe.source.account : "dem Creator";
    sheet('<h2>Das Rezept ist von ' + esc(acc) + '</h2><p>Jemand hat es dir geschickt. Schau dir das Original auf Instagram an – dort gibt es meist das Video dazu, und der Creator freut sich über deinen Besuch.</p>' +
      '<a class="btn accent" href="' + esc(e.recipe.source.url) + '" target="_blank" rel="noopener" data-a="original-auf" data-id="' + esc(id) + '">' + ic("share") + 'Original auf Instagram öffnen</a>' +
      '<button class="btn soft" data-a="close-sheet">Später</button><p class="small muted">Der Hinweis kommt beim nächsten Öffnen wieder, bis du das Original einmal angeschaut hast.</p>');
  }
  // Kombüse-Link: das fertige Rezept (eigener Titel, Bearbeitungen, Übersetzung) hinter „#k=“ – geht an keinen Server
  // Haushalt teilen (Stufe 1, 12.12.): Daten stehen hinter „#“ im Link – sie gehen an keinen Server
  // Teilen, Stufe 1.5 (14.12.2026): Inhalte gepackt (Link bis 60 % kürzer). Gepackt wird schon beim Anzeigen,
  // damit „Teilen“ beim Tippen sofort aufgeht (iOS erlaubt das Teilen-Menü nur direkt nach dem Tippen).
  var TEIL_CACHE = {};
  function appBasis() { return location.origin + location.pathname.replace(/index\.html$/, ""); }
  function b64url(u8) { var s = ""; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function vonB64url(c) { var b = String(c).replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function packen(obj) {
    if (typeof CompressionStream !== "function") return Promise.reject(new Error("kein Packen"));
    // Erst lesen, dann schreiben (Safari hängt sonst bei größeren Inhalten, 15.12.2026)
    var cs = new CompressionStream("deflate-raw"), aus = new Response(cs.readable).arrayBuffer(), w = cs.writable.getWriter();
    w.write(new TextEncoder().encode(JSON.stringify(obj))).catch(function () {}); w.close().catch(function () {});
    return aus.then(function (b) { return b64url(new Uint8Array(b)); });
  }
  // Entpacken mit eigenem kleinen Entpacker (DEFLATE, RFC 1951): DecompressionStream blieb in Safari beim Wochenplan hängen (15.12.2026)
  // Kleiner DEFLATE-Entpacker (roh, RFC 1951) ohne Abhängigkeiten – Rückfall, falls DecompressionStream fehlt oder hängt
  function inflateRaw(src) {
    var out = [], pos = 0, bit = 0, bits = 0;
    function rb(n) { while (bits < n) { if (pos >= src.length) throw new Error("Daten zu kurz"); bit |= src[pos++] << bits; bits += 8; } var v = bit & ((1 << n) - 1); bit >>>= n; bits -= n; return v; }
    function baue(laengen) { // kanonische Huffman-Tabelle: counts + symbols
      var cnt = new Uint16Array(16), sym = new Uint16Array(laengen.length), offs = new Uint16Array(16), i;
      for (i = 0; i < laengen.length; i++) cnt[laengen[i]]++;
      cnt[0] = 0; for (i = 1; i < 16; i++) offs[i] = offs[i - 1] + cnt[i - 1];
      for (i = 0; i < laengen.length; i++) if (laengen[i]) sym[offs[laengen[i]]++] = i;
      return { cnt: cnt, sym: sym };
    }
    function dec(t) { var code = 0, first = 0, index = 0; for (var len = 1; len < 16; len++) { code |= rb(1); var c = t.cnt[len]; if (code - c < first) return t.sym[index + (code - first)]; index += c; first += c; first <<= 1; code <<= 1; } throw new Error("Code ungültig"); }
    var LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LE = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    var DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DE = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    var fl = new Uint8Array(288), fd = new Uint8Array(30), i;
    for (i = 0; i < 144; i++) fl[i] = 8; for (; i < 256; i++) fl[i] = 9; for (; i < 280; i++) fl[i] = 7; for (; i < 288; i++) fl[i] = 8; for (i = 0; i < 30; i++) fd[i] = 5;
    var FL = baue(fl), FD = baue(fd), ende = 0;
    while (!ende) {
      ende = rb(1); var typ = rb(2);
      if (typ === 0) { bit = 0; bits = 0; var len = src[pos] | (src[pos + 1] << 8); pos += 4; for (i = 0; i < len; i++) out.push(src[pos++]); continue; }
      var L, D;
      if (typ === 1) { L = FL; D = FD; }
      else if (typ === 2) {
        var hl = rb(5) + 257, hd = rb(5) + 1, hc = rb(4) + 4, ORD = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15], cl = new Uint8Array(19);
        for (i = 0; i < hc; i++) cl[ORD[i]] = rb(3);
        var CL = baue(cl), ls = new Uint8Array(hl + hd), n = 0;
        while (n < hl + hd) { var s = dec(CL); if (s < 16) ls[n++] = s; else { var r, v = 0; if (s === 16) { v = ls[n - 1]; r = 3 + rb(2); } else if (s === 17) r = 3 + rb(3); else r = 11 + rb(7); while (r--) ls[n++] = v; } }
        L = baue(ls.subarray(0, hl)); D = baue(ls.subarray(hl));
      } else throw new Error("Blocktyp ungültig");
      for (;;) { if (out.length > 4e6) throw new Error("zu groß"); var sy = dec(L); if (sy < 256) out.push(sy); else if (sy === 256) break; else { sy -= 257; var l = LB[sy] + rb(LE[sy]), ds = dec(D), d = DB[ds] + rb(DE[ds]), st = out.length - d; for (i = 0; i < l; i++) out.push(out[st + i]); } }
    }
    return new Uint8Array(out);
  }
  function entpacken(code) {
    return Promise.resolve().then(function () { return jsonLesen(new TextDecoder().decode(inflateRaw(vonB64url(code)))); });
  }
  // Kürzer (15.12.): Liste und Wochenplan ohne Feldnamen packen – [von, Einträge] bzw. [von, [[Tag, Rezepte]…]]
  function kompakt(art, p) { return art === "l" ? [p.von || "", p.z] : art === "w" ? [p.von || "", p.tage.map(function (t) { return [t.d, t.r]; })] : p; }
  function ausKompakt(art, o) {
    if (!Array.isArray(o)) return o;
    if (art === "l") return { v: 1, typ: "liste", von: o[0] || "", z: o[1] || [] };
    if (art === "w") return { v: 1, typ: "woche", von: o[0] || "", tage: (o[1] || []).map(function (t) { return { d: t[0], r: t[1] || [] }; }) };
    return o;
  }
  function teilVorbereiten(schluessel, art, paket) {
    var j = JSON.stringify(paket), c = TEIL_CACHE[schluessel];
    if (c && c.j === j) return;
    TEIL_CACHE[schluessel] = { j: j };
    packen(kompakt(art, paket)).then(function (z) { if (TEIL_CACHE[schluessel] && TEIL_CACHE[schluessel].j === j) TEIL_CACHE[schluessel].z = art + "." + z; }, function () { /* alter Browser: ungepackt */ });
  }
  function teilLink(art, paket, schluessel) {
    var c = TEIL_CACHE[schluessel || art];
    if (c && c.z && c.j === JSON.stringify(paket)) return appBasis() + "t/#" + c.z; // kleine Zwischenseite statt der ganzen App in Safari (15.12.)
    return appBasis() + "#" + art + "=" + K.paketKodieren(paket);
  }
  function listePaket() {
    var offen = listeItems().filter(function (i) { return !S.shopping.done[i.key] && !i.have; });
    return { offen: offen, paket: { v: 1, typ: "liste", von: S.prefs.name || "", z: offen.map(function (i) { return i.text; }) } };
  }
  function wochePaket() {
    var tageP = planDieseWoche().filter(function (t) { return t.ids.length; });
    return { tage: tageP, paket: { v: 1, typ: "woche", von: S.prefs.name || "", tage: tageP.map(function (t) { return { d: t.key, r: t.ids.map(function (i2) { return K.rezeptPaket(S.recipes[i2].recipe, titleOf(S.recipes[i2])); }) }; }) } };
  }
  function teilenVorbereiten() {
    try {
      if ($('[data-a="share-list"]')) teilVorbereiten("l", "l", listePaket().paket);
      if ($('[data-a="share-plan"]')) teilVorbereiten("w", "w", wochePaket().paket);
      if (UI.detail && S.recipes[UI.detail] && $('[data-a="more"]')) teilVorbereiten("k:" + UI.detail, "k", K.rezeptPaket(S.recipes[UI.detail].recipe, titleOf(S.recipes[UI.detail])));
    } catch (e) { /* Teilen geht dann ungepackt */ }
  }
  // Läuft die Kombüse als App vom Home-Bildschirm? Auf dem iPhone öffnen Links aus Nachrichten sonst Safari – mit eigenem Speicher.
  function alsApp() { return window.navigator.standalone === true || !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches); }
  function istIpad() { return /iPad/.test(navigator.userAgent || "") || /Macintosh/.test(navigator.userAgent || "") && navigator.maxTouchPoints > 1; } // iPadOS gibt sich als Mac aus
  function iosSafari() { return (/iPhone|iPod/.test(navigator.userAgent || "") || istIpad()) && !alsApp(); }
  function teilEmpfangen(code, obj) {
    var p = obj ? K.teilPaketPruefen(obj) : K.teilPaketLesen(code);
    if (!p) { toast("Der geteilte Link ist unvollständig – bitte noch einmal schicken lassen"); return false; }
    if (p.typ === "woche") p.tage.forEach(function (t) { t.r = t.r.map(paketSichern).filter(Boolean); });
    UI.teilPaket = p;
    var von = p.von ? " von " + esc(p.von) : "";
    setTimeout(function () {
      if (p.typ === "liste") sheet('<h2>Einkaufsliste' + von + '</h2><p class="small muted">' + p.z.length + ' Einträge. Sie kommen zu deiner Liste dazu, doppelte nur einmal.</p><div class="group" style="max-height:40vh;overflow:auto">' + p.z.slice(0, 40).map(function (x) { return '<div class="row"><span class="main">' + esc(x) + '</span></div>'; }).join("") + '</div>' +
        '<button class="btn accent" data-a="teil-uebernehmen">Auf meine Liste</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
      else sheet('<h2>Wochenplan' + von + '</h2><p class="small muted">Die Rezepte kommen in deine Kombüse (schon vorhandene nicht doppelt) und auf dieselben Tage.</p><div class="group">' + p.tage.map(function (t) { return '<div class="row"><span class="main"><span class="title">' + esc(new Date(t.d + "T12:00").toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "numeric" })) + '</span><span class="sub">' + esc(t.r.map(function (x) { return x.t; }).join(", ")) + '</span></span></div>'; }).join("") + '</div>' +
        '<button class="btn accent" data-a="teil-uebernehmen">Übernehmen</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
    }, 300);
    return true;
  }
  function teilUebernehmen() {
    var p = UI.teilPaket; if (!p) return; UI.teilPaket = null;
    if (p.typ === "liste") {
      S.shopping.extra = S.shopping.extra || []; var neu = 0;
      p.z.forEach(function (t) { if (!S.shopping.extra.some(function (x) { return x.t.toLowerCase() === t.toLowerCase(); })) { S.shopping.extra.push({ t: t, at: Date.now() }); neu++; } });
      save("shopping"); closeSheet(); if (fnAn("einkauf")) UI.tab = "einkauf"; UI.detail = null; render(); toast(neu + (neu === 1 ? " Eintrag" : " Einträge") + " übernommen"); return;
    }
    var heute = tagKey(new Date()), n = 0, rz = 0, schon = 0, vorbei = 0;
    p.tage.forEach(function (t) {
      t.r.forEach(function (pk) {
        var out = addRecipe(A({ paket: pk }), { input: { paket: pk, url: pk.u || "", account: pk.a || "" }, geteilt: true }); if (!out.dupe) rz++;
        if (t.d < heute) { vorbei++; return; } // Tag schon vorbei: fällt weg (Jakob 15.12.2026), das Rezept bleibt gespeichert
        var l = S.plan[t.d] = S.plan[t.d] || [];
        if (l.indexOf(out.id) === -1) { l.push(out.id); n++; } else schon++;
      });
    });
    var teile = [];
    if (n) teile.push(n + (n === 1 ? " Gericht" : " Gerichte") + " eingeplant");
    if (schon) teile.push(schon + (schon === 1 ? " war" : " waren") + " schon eingeplant");
    if (rz) teile.push(rz + (rz === 1 ? " neues Rezept" : " neue Rezepte"));
    if (vorbei) teile.push(vorbei + (vorbei === 1 ? " Tag war" : " Tage waren") + " schon vorbei");
    save("plan"); save("recipes"); closeSheet(); UI.tab = "rezepte"; UI.detail = null; render(); toast("Wochenplan übernommen: " + (teile.join(", ") || "nichts Neues"));
  }
  function kombueseLink(e) {
    var id = Object.keys(S.recipes).filter(function (k) { return S.recipes[k] === e; })[0];
    return teilLink("k", K.rezeptPaket(e.recipe, titleOf(e)), "k:" + id);
  }
  function paketImport(code, obj) {
    var p = paketSichern(obj ? K.paketPruefen(obj) : K.paketLesen(code));
    if (!p) { toast("Der geteilte Link ist unvollständig – bitte noch einmal schicken lassen"); return false; }
    var res = A({ paket: p });
    var out = addRecipe(res, { input: { paket: p, url: p.u || "", account: p.a || "" }, geteilt: true });
    if (out.dupe) {
      UI.tab = "rezepte"; UI.detail = out.id; UI.paketKopie = p;
      // Zum Ausprobieren allein: den eigenen Kombüse-Link öffnen und als Kopie speichern
      setTimeout(function () { sheet('<h2>Das Rezept hast du schon</h2><p class="small muted">' + esc(titleOf(S.recipes[out.id])) + '</p><p class="small">Du kannst es trotzdem als Kopie speichern – praktisch, um das Teilen allein auszuprobieren.</p>' +
        '<div class="btnrow"><button class="btn" data-a="paket-kopie">Als Kopie speichern</button><button class="btn soft" data-a="close-sheet">Vorhandenes öffnen</button></div>'); }, 300);
      return true;
    }
    S.recipes[out.id].geteilt = true; save("recipes");
    UI.tab = "rezepte"; UI.detail = out.id;
    setTimeout(function () { toast("Geschicktes Rezept gespeichert"); }, 300);
    return true;
  }

  // „3 Auberginen (900 g)“: Das Gesamtgewicht rechnet mit. „je 150 g“ und Packungen („1 Dose, 400 g“) bleiben (30.12.2026)
  function notizFuer(i, f) {
    var t = K.notizZeigen(i); if (!t || f === 1 || i.qty == null || /\b(je|jeweils|pro|à|each|per)\b/i.test(t) || !/^(|EL|TL|Msp|Prisen?|Bund|Zehen?|Knollen?|Stangen?|Tassen?|Handvoll)$/.test(i.unit || "")) return t;
    return t.replace(/(^|, )((?:ca\.?|etwa|ungefähr|rund) ?)?(\d+(?:[.,]\d+)?)( ?)(g|kg|ml|l)(?=$|,)/g, function (x, vor, ca, z, l, e) { var n = parseFloat(z.replace(",", ".")) * f; return vor + (ca || "") + K.fmtQty(e === "g" || e === "ml" ? Math.round(n) : Math.round(n * 100) / 100) + " " + e; });
  }
  function viewDetail(id) {
    var e = S.recipes[id];
    if (!e) { UI.detail = null; return viewRezepte(); }
    var r = e.recipe, orig = showOrigAllowed() && !!UI.showOrig[id];
    var stepLang = r.steps.length && !r.stepsTranslated && LANG_NAME[K.detectLang(r)] ? K.detectLang(r) : "";
    var hideSteps = !!stepLang && !showOrigAllowed();
    var serv = portionenWahl(id) || defaultServings(r);
    var base = r.servings || serv;
    var f = base ? serv / base : 1;
    var c = K.completeness(r);
    var n = r.nutrition;
    var m = missingOf(r, serv);
    var onList = S.shopping.list.some(function (x) { return x.id === id; });
    var kindH = orig ? [] : kindHinweise(id), lastGroup = "", wegN = r.ingredients.filter(function (i) { return i.weg; }).length;
    var ings = r.ingredients.map(function (i, ingN) {
      var q = (i.qty != null && i.qtyEstimated ? "≈ " : "") + mengeVon(i, f);
      var name = orig && i.nameOriginal ? i.nameOriginal : nameVon(i, f);
      var have = haveKey(i, f, r);
      var gh = "";
      if ((i.group || "") !== lastGroup) { lastGroup = i.group || ""; gh = '<div class="row ing-group"><span class="main"><span class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.04em">' + esc(lastGroup ? (orig ? lastGroup : K.gruppeDe(lastGroup)) : "Weitere Zutaten") + '</span></span></div>'; }
      var weg = !orig && i.weg;
      return gh + '<div class="row ing' + (weg ? ' erledigt' : '') + '"' + (orig ? '' : ' role="button" tabindex="0" aria-pressed="' + !!weg + '" aria-label="' + esc(name) + (weg ? ' – lässt du weg. Antippen, um es wieder zu nehmen' : ' – antippen, um es wegzulassen') + '" data-a="abhaken" data-id="' + esc(id) + '" data-n="' + ingN + '"') + '>' + (orig || !fnAn("vorrat") ? '<span class="dot' + (have ? " have" : "") + '"><span class="sr">' + (have ? "vorhanden" : "fehlt") + '</span></span>' :
        '<button class="dabtn" data-a="ing-da" data-id="' + esc(id) + '" data-n="' + ingN + '" aria-pressed="' + have + '" aria-label="' + esc(name) + (have ? ': hast du. Antippen, wenn es fehlt' : ': fehlt. Antippen, wenn du es hast') + '"><span class="dot' + (have ? " have" : "") + '">' + ic("check") + '</span></button>') +
        '<span class="qty">' + esc(q) + '</span><span class="main"><span>' + esc(name) + (i.optional ? ' <span class="muted small">(optional)</span>' : '') + '</span>' + kindZutat(kindH, ingN) +
        ((K.notizZeigen(i) || i.qtyEstimated || i.ergaenzt || i.andereMenge) ? '<span class="sub">' + esc([orig ? i.note : notizFuer(i, f), i.qtyEstimated ? "Menge geschätzt (im Rezept nicht angegeben)" : "", i.ergaenzt ? (i.ergaenzt === "Blog" ? "nur im Blog" : "nur in der " + i.ergaenzt) + " – ergänzt" : "", i.andereMenge ? "anders: " + i.andereMenge : ""].filter(Boolean).join(" · ")) + '</span>' : '') + (!orig && i.doppelt && !i.doppelt.gewaehlt ? '<span class="doppelt" role="group" aria-label="Im Original doppelt aufgeführt"><span class="small muted">doppelt im Original:</span><button class="chip" data-a="doppelt-wahl" data-id="' + esc(id) + '" data-n="' + ingN + '" data-q="' + i.doppelt.erste + '">' + esc(sq(i, i.doppelt.erste, f)) + '</button><button class="chip" data-a="doppelt-wahl" data-id="' + esc(id) + '" data-n="' + ingN + '" data-q="' + i.doppelt.summe + '">' + esc(sq(i, i.doppelt.summe, f)) + '</button></span>' : '') + '</span>' +
        (!orig && K.ersatzFuer && K.ersatzFuer(i).length ? '<button class="ibtn tausch" data-a="ersatz" data-id="' + esc(id) + '" data-n="' + ingN + '" aria-label="' + esc(i.name) + ' ersetzen" title="Ersetzen">⇄</button>' : '') + '</div>';
    }).join("") + (orig ? "" : (cookList(r)[0] || {}).fehlt || []).toString().split(",").filter(Boolean).map(function (n) { // nennt nur die Zubereitung (28.12.2026)
      var drauf = extraDrauf(n); return '<div class="row ing"><span class="dot"></span><span class="qty"></span><span class="main"><span>' + esc(n) + '</span><span class="sub">Steht nur in der Zubereitung, ohne Menge</span></span><button class="chip' + (drauf ? ' on' : '') + '" data-a="text-zutat" data-t="' + esc(n) + '" aria-pressed="' + drauf + '">' + (drauf ? 'Auf der Liste' : 'Auf die Liste') + '</button></div>';
    }).join("");
    var stepList = orig && r.stepsOriginal ? r.stepsOriginal : r.steps;
    var num = 0, sMap = K.stepIngredients(r);
    var steps = stepList.map(function (s2, k) {
      if (/^## /.test(s2)) return '<li class="head">' + esc(s2.slice(3)) + '</li>';
      num++;
      var seen = {}, chips = (sMap[k] || []).map(function (n) { var i = r.ingredients[n]; if (!i || seen[i.name]) return ""; seen[i.name] = 1; return '<span' + (i.weg ? ' class="weg"' : '') + '>' + esc(clean2((i.qty != null && i.qtyEstimated ? "≈" : "") + mengeVon(i, f) + " " + nameVon(i, f))) + '</span>'; }).join("");
      return '<li><span class="n">' + num + '</span><span>' + schrittHtml(orig ? s2 : schrittText(s2)) + '</span>' + (chips ? '<span class="ing-chips">' + chips + '</span>' : '') + '</li>';
    }).join("");
    var labelGroups = {};
    visibleLabels(r).forEach(function (l) { if (l.gruppe === "Gang") return; (labelGroups[l.gruppe] = labelGroups[l.gruppe] || []).push(l); });
    var labels = Object.keys(labelGroups).map(function (g) {
      return '<div class="lg"><span>' + esc(g) + '</span><span class="tags">' + labelGroups[g].map(function (l) { return /^(Zeit|Nährwert-Fokus)$/.test(l.gruppe) ? '<button class="tag" style="font:inherit;border:0;text-decoration:underline dotted;text-underline-offset:3px" data-a="label-info" data-id="' + esc(id) + '" data-g="' + esc(l.gruppe) + '" data-l="' + esc(l.label) + '" aria-label="' + esc(l.label) + ' – wie berechnet?">' + esc(l.label) + '</button>' : '<span class="tag" title="' + esc(l.basis) + '">' + esc(l.label) + '</span>'; }).join("") + '</span></div>';
    }).join("");
    var nut = "";
    var offen = (n && n.coverage && n.coverage.offen) || [];
    var offenHtml = offen.length ? '<div class="row"><span class="main"><span class="sub">Noch ohne Nährwert – tippe zum Ergänzen (aus der Datenbank oder von der Verpackung):</span><span class="tags" style="margin-top:6px">' +
      offen.map(function (o) { return '<button class="tag" data-a="nw-add" data-id="' + esc(id) + '" data-key="' + esc(o.key) + '" data-name="' + esc(o.name) + '" data-unit="' + esc(o.unit) + '" data-grund="' + esc(o.grund) + '">' + esc(o.name) + (o.grund === "stueck" ? " · Stückgewicht" : "") + ' ＋</button>'; }).join("") + '</span></span></div>' : "";
    if (showNutri() && n && n.coverage.matched < 2 && offen.length) nut = '<section class="sec"><div class="sec-head"><h2>Nährwerte</h2></div><div class="group"><div class="row"><span class="main"><span class="sub">Zu wenige Zutaten bekannt, um Nährwerte zu berechnen.</span></span></div>' + offenHtml + '</div></section>';
    if (showNutri() && n && n.coverage.matched >= 2) {
      var v = n.values, per = n.perServing ? "pro " + (n.perUnit === "Stück" ? "Stück" : "Portion") : "für das ganze Rezept";
      nut = '<section class="sec"><div class="sec-head"><h2>Nährwerte</h2><span class="small muted">' + per + '</span></div><div class="group"><div class="nutri">' +
        [[v.kcal, "kcal"], [fmtG(v.protein), "Eiweiß g"], [fmtG(v.carbs), "Kohlenh. g"], [fmtG(v.fat), "Fett g"]].map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join("") + '</div>' +
        '<button class="row" data-a="alle-naehrwerte" data-id="' + esc(id) + '"><span class="main"><span class="title">Alle Nährwerte</span><span class="sub">Vitamine, Mineralstoffe, Fettsäuren – mit Anteil am Tagesbedarf</span></span>' + ic("chev") + '</button>' +
        '<div class="row"><span class="main"><span class="sub">' + (n.reliable ? "Berechnet aus " + n.coverage.matched + " Zutaten." : "Nur teilweise berechnet: " + n.coverage.matched + " von " + (n.coverage.matched + n.coverage.unmatched.length) + " Zutaten bekannt.") +
        '</span></span></div>' + // Hinweis „Portionen geschätzt“ entfällt (Jakob 16.12.)
        ((n.ausgelassen || []).length ? '<div class="row"><span class="main"><span class="sub">Nicht eingerechnet: ' + esc(n.ausgelassen.join(", ")) + ' zum Confieren oder Frittieren – davon bleibt nur ein Teil im Essen, wie viel, ist nicht verlässlich bekannt.</span></span></div>' : "") +
        (offen.length ? offenHtml : n.coverage.unmatched.length ? '<div class="row"><span class="main"><span class="sub">Noch ohne Nährwert: ' + esc(n.coverage.unmatched.join(", ")) + '.</span></span></div>' : "") +
        (function () { var v = K.naehrwertVergleich ? K.naehrwertVergleich(r) : null; if (!v) return "";
          var pz = function (x) { return x == null ? "" : (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(x) + " %"; };
          return '<div class="row"><span class="main"><span class="sub">Laut Blog: ' + v.blog.kcal + ' kcal' + (v.blog.protein != null ? ' · ' + fmtG(v.blog.protein) + ' g Eiweiß' : '') + ' je ' + v.je + '. Kombüse rechnet ' + v.eigen.kcal + ' kcal' + (v.eigen.protein != null && v.blog.protein != null ? ' · ' + fmtG(v.eigen.protein) + ' g' : '') + ' (' + pz(v.abweichung.kcal) + (v.abweichung.protein != null ? ' / ' + pz(v.abweichung.protein) : '') + ').' +
            (v.gross ? ' <b>Große Abweichung</b> – gespeichert, damit sie geprüft wird. Angezeigt wird unsere Rechnung.' : ' Angezeigt wird unsere Rechnung aus dem BLS.') + '</span></span></div>'; })() +
        (n.details && n.details.some(function (d) { return d.herkunft; }) ? '<div class="row"><span class="main"><span class="sub">' + esc(n.details.filter(function (d) { return d.herkunft; }).map(function (d) { return d.name + ": " + d.herkunft; }).join(" · ")) + '</span></span></div>' : "") +
        '</div></section>';
    }
    var src = r.source.url ? '<a class="row" href="' + esc(r.source.url) + '" target="_blank" rel="noopener" data-a="original-auf" data-id="' + esc(id) + '"><span class="main"><span class="title">Original auf Instagram</span><span class="sub">' + (r.source.account ? "@" + esc(r.source.account) : "") + '</span></span>' + ic("chev", "chev") + '</a>' : "";
    var blog = r.source.blogUrl ? '<a class="row" href="' + esc(r.source.blogUrl) + '" target="_blank" rel="noopener"><span class="main"><span class="title">Rezept auf dem Blog</span><span class="sub">' + esc(String(r.source.blogUrl).replace(/^https?:\/\//, "").slice(0, 60)) + '</span></span>' + ic("chev", "chev") + '</a>' : "";
    var blogLink = (r.links || [])[0] || (r.elsewhere && r.elsewhere.url) || "";
    var missing = !c.enough ? '<div class="note"><b>Noch unvollständig: ' + esc(c.missing.join(", ")) + '.</b><span>' + esc(r.schritteLueckenhaft ? "Die Zubereitung hört auf, bevor " + (r.logik.ohneSchritt || []).slice(0, 4).join(", ") + " vorkommen. Oft steht der Rest in den Kommentaren oder im Video. Text kopieren und „Fehlenden Text einfügen“ tippen." : nextHint(r, e)) + '</span>' +
      (blogLink && !r.source.blogUrl && !(r.elsewhere && r.elsewhere.wo === "bezahlseite") ? '<button class="btn accent" data-a="blog-fetch" data-t="' + esc(blogLink) + '">' + ic("share") + 'Rezept vom Blog holen</button>' : '') +
      (r.elsewhere && r.elsewhere.wo === "nachricht" && r.source.url ? '<button class="btn accent" data-a="kommentar" data-t="' + esc(r.elsewhere.stichwort || "") + '" data-u="' + esc(r.source.url) + '">' + ic("share") + (r.elsewhere.stichwort ? '„' + esc(r.elsewhere.stichwort) + '“ kopieren und Beitrag öffnen' : 'Beitrag öffnen') + '</button>' + erklaer("So geht’s", '<p>' + (r.elsewhere.stichwort ? 'In Instagram als Kommentar einfügen und senden. ' : '') + 'Der Creator schickt dir das Rezept per Nachricht. Diese kopieren, hierher zurückkommen und „Fehlenden Text einfügen“ tippen.</p>', "So geht’s") + '' : '') +
      (r.elsewhere && r.elsewhere.wo === "kommentar" && r.source.url ? '<a class="btn accent" href="' + esc(r.source.url) + '" target="_blank" rel="noopener">' + ic("share") + 'Kommentare in Instagram öffnen</a>' + erklaer("So geht’s", '<p>Den Kommentar mit dem Rezept (meist oben angepinnt) lange drücken, kopieren und hier mit „Fehlenden Text einfügen“ ergänzen.</p>', "So geht’s") + '' : '') +
      (r.elsewhere && r.elsewhere.wo === "bezahlseite" ? (r.elsewhere.url ? '<a class="btn soft" href="' + esc(r.elsewhere.url) + '" target="_blank" rel="noopener">' + ic("link") + 'Blog öffnen</a>' : '<p class="small muted">Das Rezept gibt es nur gegen Bezahlung beim Creator (Mitgliedschaft). Im Beitrag selbst steht kein Rezept.</p>') : '') +
      (r.mehrere && r.mehrere.anzahl && !(r.mehrere.titel || []).length ? '<p class="small muted">In diesem Beitrag stecken ' + r.mehrere.anzahl + ' Rezepte. Sie stehen nicht in der Beschreibung, sondern meist in den Kommentaren.</p>' : '') +
      (r.elsewhere && r.elsewhere.wo === "bio" ? '<span>Das Rezept steht im Link im Profil.</span>' + erklaer("So geht’s", '<p>Das Rezept steht im Link im Profil. Am schnellsten: Profil in Instagram öffnen → Link antippen → oben „…“ → „Link kopieren“, dann den Beitrag noch einmal über „' + SC_NAME + '“ teilen. Der Kurzbefehl sucht das Rezept dann auf dem Blog. Oder: in Safari „Teilen“ → „' + SC_NAME + '“ → hier „Einfügen“.</p>', "So geht’s") + '' : '') +
      (!r.source.blogUrl && !(r.elsewhere && /bezahlseite|nachricht|kommentar/.test(r.elsewhere.wo)) ? '<a class="btn soft" href="' + esc(netzSucheUrl(r, e)) + '" target="_blank" rel="noopener">' + ic("search") + 'Rezept im Netz suchen</a>' + erklaer("So geht’s", '<p>Sucht mit Qwant (Frankreich) nach „' + esc(titleOf(e)) + '“' + (r.source.account ? ' von @' + esc(r.source.account) : '') + '. Gefundene Seite in Safari teilen → „' + SC_NAME + '“, dann ordnet die App sie diesem Rezept zu.</p>', "So geht’s") + '' : '') +
      (e.input ? '<button class="btn soft" data-a="add-text" data-id="' + esc(id) + '">' + ic("copy") + 'Fehlenden Text einfügen</button>' : '') + '</div>' : "";
    var unitWord = r.servingsUnit && r.servingsUnit !== "Portionen" && r.servingsUnit !== "Portion" ? r.servingsUnit : (serv <= 1 ? "Portion" : "Portionen");
    var household = !portionenWahl(id) && r.servings && serv !== r.servings && serv === haushaltPortionen(esser(id));
    var meta = [];
    if (r.source.account) meta.push("@" + r.source.account);
    if (e.cooked) meta.push(e.cooked === 1 ? "1-mal gekocht" : e.cooked + "-mal gekocht");
    // Zwei Teile: auf dem Handy untereinander, auf dem Tablet quer nebeneinander (stil.css, „Tablet“)
    return '<div class="rteil"><div class="rkopf' + (bildUrl(e) ? ' det-' + dz("det") : '') + '"><header class="topbar"><button class="iconbtn" data-a="back" aria-label="Zurück">' + ic("back") + '</button>' +
      '<div style="display:flex;gap:8px"><button class="iconbtn heart" data-a="fav" data-id="' + esc(id) + '" aria-pressed="' + !!e.fav + '" aria-label="Favorit">' + ic("heart") + '</button>' +
      '<button class="iconbtn" data-a="more" data-id="' + esc(id) + '" aria-label="Mehr">' + ic("more") + '</button></div></header>' +
      '<section class="hero">' + (S.fotos && S.fotos[id] ? '<img class="titelbild" src="' + S.fotos[id] + '" alt="Dein Foto von ' + esc(titleOf(e)) + '">' : beispielBild(e) ? '<img class="titelbild beispiel" src="bilder/' + beispielBild(e) + '.jpg" alt="Beispielbild, mit KI erstellt"><p class="tiny muted kihinweis" style="margin:0 2px">Beispielbild (KI)</p>' : '') + '<div class="tags">' + (r.labels || []).filter(function (l) { return l.gruppe === "Gang"; }).map(function (l) { return '<span class="tag">' + esc(l.label) + '</span>'; }).join("") +
      (r.titleGuessed ? '<span class="badge warn">Titel vorgeschlagen</span>' : '') + (e.example ? '<span class="badge">Beispiel</span>' : '') + (orig ? '<span class="badge">Original</span>' : '') + '</div>' +
      '<h1>' + (orig && r.titleOriginal ? esc(r.titleOriginal) : titelHtml(e)) + '</h1>' + (meta.length ? '<p class="small muted">' + esc(meta.join(" · ")) + '</p>' : '') + '</section></div>' + pruefBox(id, e) + geraetBox(id, e) + niveauBox(e) +
      (function () { var za = zeitAnzeige(e); return '<div class="facts"><button class="fact" style="border:0;font:inherit;color:inherit;background:none" data-a="zeit" data-id="' + esc(id) + '" aria-label="Zeit: ' + (za.min ? za.min + ' Minuten, ' + za.art : 'unbekannt') + '. Antippen, um deine Zeit einzutragen"><b>' + (za.min && /geschätzt/.test(za.art) ? '<span class="tiny">ca. </span>' : '') + fmtMin(za.min) + '</b><span>' + (za.min ? minUnit(za.min) + (r.timeOvernight ? " + über Nacht" : "") + (za.art === "bei dir" ? " bei dir" : "") : (r.timeOvernight ? "über Nacht" : "Zeit unbekannt")) + '</span></button>'; })() +
      (kpZahlen() ? '<div class="fact"><b>' + (n && n.reliable && n.perServing ? n.values.kcal : "–") + '</b><span>kcal pro ' + (n && n.perUnit === "Stück" ? "Stück" : "Portion") + '</span></div>' :
        '<div class="fact"><b' + (String(r.difficulty || "").length > 8 ? ' class="lang"' : '') + '>' + esc(r.difficulty || "–") + '</b><span>Aufwand</span></div>') +
      '<div class="fact"><b class="num">' + (m.total ? (m.total - m.missing) + "/" + m.total : "–") + '</b><span>Zutaten da</span></div></div>' +
      (cookList(r).length && !hideSteps ? '<button class="btn accent" data-a="cook" data-id="' + esc(id) + '">' + ic("play") + 'Kochen starten</button>' : '') +
      guide("detail") + (!orig && m.total ? guide("zutaten") : '') + missing + kpWarnung(r) + (orig ? '' : kindKarte(id)) +
      (r.ausArtikel && c.enough ? '<div class="note"><b>Ohne Rezeptkarte gelesen.</b><span>Der Blog hat kein maschinenlesbares Rezept. Die App hat Zutaten und Schritte aus dem Artikeltext gelesen – bitte kurz prüfen und über „⋯ → Rezept bearbeiten“ korrigieren.</span></div>' : '') +
      '<section class="sec"><div class="sec-head"><h2>Zutaten</h2><span class="stepper" role="group" aria-label="Portionen"><button data-a="serv" data-id="' + esc(id) + '" data-d="-1" aria-label="Weniger">−</button><output>' + portionText(serv) + " " + esc(unitWord) + '</output><button data-a="serv" data-id="' + esc(id) + '" data-d="1" aria-label="Mehr">+</button></span></div>' + (kinderListe().length ? '<div class="field"><label>Wer isst mit?</label>' + esserFeld(id) + '</div>' : '') +
      (household ? '<p class="have-line">Auf deinen Haushalt umgerechnet (' + haushaltText(esser(id)) + ', im Rezept ' + r.servings + ').</p>' : '') +
      (function () { var h = K.skalierHinweis(r, f); return h ? '<p class="have-line">' + esc(h) + '</p>' : ''; })() +
      (r.yieldText ? '<p class="have-line">' + esc(r.yieldText) + '</p>' : '') +
      (m.total ? '<p class="have-line">' + (m.missing ? m.missing + (m.missing === 1 ? " Zutat fehlt" : " Zutaten fehlen") : "Du hast alles zu Hause") + (wegN ? ' · ' + wegN + ' weggelassen' : '') + '</p>' : '') +
      '<div class="group">' + (ings || '<div class="row"><span class="muted">Keine Zutaten erkannt.</span></div>') + (orig ? '' : '<button class="row" data-a="an-start" data-id="' + esc(id) + '">' + ic("edit") + '<span class="main"><span class="title">Rezept anpassen</span><span class="sub">Mengen ändern, weglassen, ergänzen</span></span>' + ic("chev", "chev") + '</button>') + '</div>' +
      ((m.missing || S.shopping.list.some(function (x) { return x.id === id && x.servings !== serv; })) && fnAn("einkauf") ? '<button class="btn ' + (onList ? "soft" : "accent") + '" data-a="to-list" data-id="' + esc(id) + '">' + ic(onList ? "check" : "bag") + (onList ? "Auf der Einkaufsliste · aktualisieren" : m.missing + (m.missing === 1 ? " fehlende Zutat" : " fehlende Zutaten") + " auf die Liste") + '</button>' : '') + '</section>' +
      (function () { var tage = planDieseWoche().filter(function (t) { return t.ids.indexOf(id) !== -1; }).map(function (t) { return t.name; });
        var heute = e.lastCooked && relDay(e.lastCooked) === "heute";
        return '<div class="btnrow">' + (fnAn("woche") ? '<button class="btn soft" data-a="plan" data-id="' + esc(id) + '">' + ic("clock") + (tage.length ? 'Geplant: ' + esc(tage.join(", ")) : 'Einplanen') + '</button>' : '') +
          '<button class="btn soft"' + (fnAn("woche") ? '' : ' style="grid-column:1/-1"') + ' data-a="mark-cooked" data-id="' + esc(id) + '"' + (heute ? ' aria-pressed="true"' : '') + '>' + ic("check") + (heute ? 'Heute gekocht' : 'Gekocht') + '</button></div>'; })() +
      (function () { var g = K.geraete(r); return g.length && !hideSteps ? '<p class="have-line">Du brauchst: ' + esc(g.join(" · ")) + '</p>' : ''; })() +
      '</div><div class="rteil">' +
      (hideSteps && UEB.laeuft ? '<section class="sec"><div class="sec-head"><h2>Zubereitung</h2></div>' + uebLaedt() + '</section>' : hideSteps ? '<section class="sec"><div class="sec-head"><h2>Zubereitung</h2></div><div class="note info"><b>Die Zubereitung erscheint hier, sobald sie auf Deutsch übersetzt ist.</b><span>Die App übersetzt sie auf deinem iPhone (Bergamot, Open Source) – privat und nach dem ersten Laden auch offline.</span><button class="btn accent" data-a="translate" data-id="' + esc(id) + '">' + ic("lang") + 'Jetzt übersetzen</button></div></section>' : '') +
      (steps && !hideSteps ? '<section class="sec"><div class="sec-head"><h2>Zubereitung</h2>' + (orig && r.stepsOriginal ? '<span class="small muted">Original</span>' : '') + '</div>' +
        (stepLang && UEB.laeuft ? uebLaedt() : stepLang ? '<div class="note info"><b>Die Schritte sind noch auf ' + LANG_NAME[stepLang] + '.</b><span>Die App übersetzt sie auf deinem iPhone – privat, kostenlos, nach dem ersten Laden offline.</span><button class="btn accent" data-a="translate" data-id="' + esc(id) + '">' + ic("lang") + 'Auf Deutsch übersetzen</button></div>' : fremdName(r) ? '<div class="note"><b>Dieses Rezept ist auf ' + fremdName(r) + '.</b><span>Die Schritte bleiben im Original, übersetzen kann die App das noch nicht.</span></div>' : '') +
        '<div class="group"><ol class="steps">' + steps + '</ol>' +
        (!orig && r.stepsTranslated && (r.uebZweifel || []).length ? '<p class="small muted" style="padding:0 14px 10px">Übersetzung unsicher, im Original steht: ' + r.uebZweifel.slice(0, 3).map(function (x) { return '„' + esc(x) + '“'; }).join(" · ") + '</p>' : '') +
        (r.stepsTeilung && !orig ? '<button class="row" data-a="schritte-zusammen" data-id="' + esc(id) + '">' + ic("lang") + '<span class="main"><span class="title">Wie im Original zusammenführen</span><span class="sub">Die App hat lange Schritte automatisch geteilt.</span></span></button>' : '') +
        ((r.schritteErgaenzt || []).length ? '<p class="small muted" style="padding:0 14px 10px">In Klammern ergänzt: welche Zutaten mit „alles“ gemeint sind.</p>' : '') +
        (r.logik && r.logik.ohneSchritt && r.logik.ohneSchritt.length ? '<p class="small muted" style="padding:0 14px 12px">In keinem Schritt erwähnt: ' + esc(r.logik.ohneSchritt.join(", ")) + '. Wenn etwas fehlt: „Mehr → Rezept bearbeiten“ oder „Problem melden“.</p>' : '') +
        '</div></section>' : '') +
      (!orig && !hideSteps && (r.tipps || []).length ? '<section class="sec"><div class="sec-head"><h2>Tipps und Varianten</h2></div><div class="group"><ul class="tippliste">' + r.tipps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul></div></section>' : '') +
      kpRezept(id, r, nut) +
      (labels ? '<section class="sec"><div class="sec-head"><h2>Labels</h2></div><div class="group labels">' + labels + '</div></section>' : '') +
      rfOriginal(id) + ((src || blog || herkunftText(r, e)) ? '<section class="sec"><div class="sec-head"><h2>Quelle</h2></div><div class="group">' + src + blog +
        (herkunftText(r, e) ? '<div class="row"><span class="main"><span class="sub">' + esc(herkunftText(r, e)) + (e.geteilt ? ' Dir geschickt.' : '') + '</span></span></div>' : '') + '</div></section>' : '') +
      (n && (kpZahlen() || showNutri() && UI.nwAuf === id) ? '<p class="foot">' + esc(BLS_HINWEIS) + '</p>' : '') + '</div>';
  }
  function moreSheet(id) {
    var e = S.recipes[id], r = e.recipe;
    var translated = r.titleTranslated || r.stepsTranslated || r.ingredients.some(function (i) { return i.nameOriginal; });
    sheet('<h2>' + esc(titleOf(e)) + '</h2><div class="group">' +
      '<button class="row" data-a="foto-machen" data-id="' + esc(id) + '">' + ic("camera") + '<span class="main"><span class="title">' + (S.fotos[id] ? 'Neues Foto machen' : 'Foto vom Essen machen') + '</span><span class="sub">Wird Titelbild, bleibt auf diesem iPhone</span></span></button>' +
      '<button class="row" data-a="foto-album" data-id="' + esc(id) + '">' + ic("bild") + '<span class="main"><span class="title">Foto aus deinen Fotos wählen</span><span class="sub">Wird Titelbild, bleibt auf diesem iPhone</span></span></button>' +
      (S.fotos[id] ? '<button class="row" data-a="foto-weg" data-id="' + esc(id) + '">' + ic("x") + '<span class="main"><span class="title">Foto entfernen</span></span></button>' : '') +
      '<button class="row" data-a="share-recipe" data-id="' + esc(id) + '">' + ic("share") + '<span class="main"><span class="title">Rezept teilen</span><span class="sub">Mit Kombüse-Link und Link zum Original</span></span></button>' +
      '<button class="row" data-a="edit" data-id="' + esc(id) + '">' + ic("edit") + '<span class="main"><span class="title">Rezept bearbeiten</span><span class="sub">Zutaten und Schritte korrigieren – die App lernt daraus</span></span></button>' +
      '<button class="row" data-a="rename" data-id="' + esc(id) + '">' + ic("edit") + '<span class="main"><span class="title">Titel ändern</span></span></button>' +
      '<button class="row" data-a="kat-waehlen" data-id="' + esc(id) + '">' + ic("grid") + '<span class="main"><span class="title">Kategorie ändern</span><span class="sub">' + esc(katOffen(e) ? "Nicht zugeordnet" : [r.category].concat(r.categoryAlso || []).join(", ")) + '</span></span></button>' +
      '<button class="row" data-a="listen" data-id="' + esc(id) + '">' + ic("grid") + '<span class="main"><span class="title">Zu Liste hinzufügen</span><span class="sub">' + esc(Object.keys(S.listen).filter(function (k) { return S.listen[k].ids.indexOf(id) !== -1; }).map(function (k) { return S.listen[k].name; }).join(", ") || "Eigene Listen, z. B. Weihnachten") + '</span></span></button>' +
      (e.cooked ? '<button class="row" data-a="nochmal-frage" data-id="' + esc(id) + '">' + ic("heart") + '<span class="main"><span class="title">Nochmal kochen?</span><span class="sub">' + (e.nochmal === true ? "Ja" : e.nochmal === false ? "Lieber nicht" : "Noch nicht beantwortet") + '</span></span></button>' : '') +
      ((S.recipes[id].recipe.source || {}).account ? '<button class="row" data-a="follow-zeigen" data-acc="' + esc(S.recipes[id].recipe.source.account) + '">' + ic("person") + '<span class="main"><span class="title">Kanal von @' + esc(S.recipes[id].recipe.source.account) + '</span><span class="sub">Folgen und weitere Rezepte ansehen</span></span></button>' : '') +
      '<button class="row" data-a="melden" data-id="' + esc(id) + '">' + ic("info") + '<span class="main"><span class="title">Problem melden</span><span class="sub">Falsch erkannt? Wird gespeichert und gesammelt an Jakob geschickt</span></span></button>' +
      (translated && showOrigAllowed() ? '<button class="row" data-a="orig" data-id="' + esc(id) + '">' + ic("lang") + '<span class="main"><span class="title">' + (UI.showOrig[id] ? "Deutsch zeigen" : "Original zeigen") + '</span><span class="sub">Das Rezept wurde übersetzt</span></span></button>' : '') +
      (e.cooked ? '<button class="row" data-a="uncook" data-id="' + esc(id) + '">' + ic("clock") + '<span class="main"><span class="title">„Gekocht“ zurücksetzen</span></span></button>' : '') +
      '</div><div class="group"><button class="row" data-a="delete" data-id="' + esc(id) + '" style="color:var(--danger)">' + ic("trash") + '<span class="main"><span class="title">Rezept löschen</span></span></button></div>' +
      '<button class="btn soft" data-a="close-sheet">Schließen</button>');
  }
  // Kochmodus: ein Schritt pro Bildschirm, große Schrift, Bildschirm bleibt an
  var wakeLock = null;
  // Umgerechnete Menge: Stückzahlen (Zwiebeln, Zehen, Dosen …) auf halbe Stück, Löffel auf Viertel (ab 3 auf halbe), unter 1 kg/l in g/ml
  function sqZahl(i, v, f) {
    var x = v * f, u = i.unit || ""; if (f === 1) return x;
    if (/^(|Stk|Zehe|Dose|Glas|Bund|Pck|Netz|Flasche|Stange|Zweig|Blatt|Scheibe|Becher|Handvoll|Prise)$/.test(u)) return Math.max(0.5, Math.round(x * 2) / 2);
    if (/^(EL|TL|Tasse)$/.test(u)) return x >= 3 ? Math.round(x * 2) / 2 : Math.max(0.25, Math.round(x * 4) / 4);
    return K.rundeMenge(x, u);
  }
  function sq(i, v, f) { return K.fmtQty(sqZahl(i, v, f)); }
  function mengeVon(i, f) { // „2–3“, „1½ EL“, „150 ml“ – überall gleich: Zutatenliste, Schritte, Kochmodus, Stimme
    if (i.qty == null) return unitText(i.unit);
    if (f !== 1 && /^(kg|l)$/.test(i.unit || "") && (i.qtyMax != null ? i.qtyMax : i.qty) * f < 1) return mengeVon({ qty: i.qty * 1000, qtyMax: i.qtyMax != null ? i.qtyMax * 1000 : null, unit: i.unit === "kg" ? "g" : "ml" }, f);
    var a = sq(i, i.qty, f), b = i.qtyMax != null ? sq(i, i.qtyMax, f) : a;
    return clean2(a + (b !== a ? "–" + b : "") + " " + unitText(i.unit, sqZahl(i, i.qtyMax != null ? i.qtyMax : i.qty, f)));
  }
  function nameVon(i, f) { return f !== 1 && i.qty != null && (!i.unit || i.unit === "Stk") ? K.nameZahl(i.name, sqZahl(i, i.qtyMax != null ? i.qtyMax : i.qty, f)) : i.name; } // umgerechnet: „1 Zwiebel“
  // Schritte ohne Zwischenüberschriften; die Überschrift steht über dem Schritt
  // Kochmodus: „Alles bereitlegen“ + alle Schritte; jede Zutat kommt in mindestens einem Schritt vor (K.kochAblauf)
  function extraDrauf(n) { return (S.shopping.extra || []).some(function (x) { return x.t.toLowerCase() === n.toLowerCase(); }); }
  function cookList(r) {
    if (K.kochAblauf) return VBK.ablauf(r, K); // geschnitten wird vor dem Kochen (vorbereitung-kern.js)
    var out = [], head = "";
    (r.steps || []).forEach(function (st, k) { if (/^## /.test(st)) { head = st.slice(3); return; } out.push({ t: st, h: head, k: k }); head = ""; });
    return out;
  }
  function renderCook() {
    var c = UI.cook; if (!c) { ebeneWeg(); return; }
    (c.besucht = c.besucht || {})[c.step] = 1; (c.aktionen = c.aktionen || []).push(Date.now()); // für die Ausreißer-Prüfung (L)
    var e = S.recipes[c.id], r = e.recipe, cl = cookList(r), k = c.step = Math.max(0, Math.min(cl.length - 1, c.step)), last = k === cl.length - 1;
    if (c.gezeigt !== k) { c.gezeigt = k; c.seit = Date.now(); } kochMerken();
    var serv = c.serv, f = r.servings ? serv / r.servings : 1;
    var seenC = {}, idx = cl[k].zutaten || (K.stepIngredients(r)[cl[k].k] || []);
    var ings = idx.map(function (n) { var i = r.ingredients[n]; if (!i || i.weg || seenC[n]) return null; seenC[n] = 1; return { t: clean2((i.qty != null && i.qtyEstimated ? "≈ " : "") + mengeVon(i, f) + " " + nameVon(i, f)) + ((cl[k].ergaenzt || []).indexOf(n) !== -1 ? " · im Rezept ohne eigenen Schritt" : ""), s: (cl[k].vorher || {})[n] }; }).filter(Boolean).concat((cl[k].fehlt || []).map(function (n) { return { t: n, s: "Ohne Menge im Rezept" }; }));
    ebeneMerken();
    $("#layer").innerHTML = '<div class="cook" role="dialog" aria-modal="true" aria-label="Kochmodus"><div class="bar"><button class="iconbtn" data-a="cook-close" aria-label="Kochmodus beenden">' + ic("x") + '</button>' +
      '<span class="stepno">' + (cl[k].bereitlegen ? 'Vorbereitung' : 'Schritt ' + (cl[0].bereitlegen ? k : k + 1) + ' von ' + (cl[0].bereitlegen ? cl.length - 1 : cl.length)) + '</span><span style="width:44px"></span></div>' +
      '<div class="body"><div class="timers" id="timers" aria-live="polite"></div><div class="dots" aria-hidden="true">' + cl.map(function (_, j) { return '<i class="' + (j <= k ? "on" : "") + '"></i>'; }).join("") + '</div>' +
      guide("kochen") +
      (function () { var vh = K.vorheizHinweis(r); return vh && (vh.schritt === cl[k].k || cl[k].bereitlegen && cl[1] && vh.schritt === cl[1].k) ? '<div class="note info"><b>' + ic("flame") + ' ' + esc(vh.text) + '</b><span>Ein späterer Schritt braucht den Ofen.</span></div>' : ''; })() +
      (cl[k].h ? '<p class="stephead">' + esc(cl[k].h) + '</p>' : '') + '<p class="steptext' + (cl[k].t.length > 220 ? ' viel' : '') + '">' + esc(schrittText(cl[k].t)) + '</p>' + (cl[k].bereitlegen ? '<p class="small muted">Alle Zutaten für ' + portionText(serv) + ' ' + (serv <= 1 ? 'Portion' : 'Portionen') + '. ' + (Object.keys(cl[k].vorher || {}).length ? 'Schneide alles, bevor du anfängst.' : 'In den nächsten Schritten steht jeweils, was du gerade brauchst.') + '</p>' : '') +
      kindSchritt(c.id, cl, k) +
      (function () { var tm = K.schrittTimer(cl[k].t); return tm.length ? '<div class="timerrow">' + tm.map(function (t) { return '<button class="btn soft" data-a="timer-start" data-min="' + t.min + '" data-t="' + esc(t.text + " · Schritt " + (cl[0].bereitlegen ? k : k + 1)) + '">' + ic("clock") + t.text + ' starten</button>'; }).join("") + '</div>' : ''; })() +
      (ings.length ? '<div class="group kochzutaten">' + ings.map(function (z) { return '<div class="row"><span class="main"><span>' + esc(z.t) + '</span>' + (z.s ? '<span class="sub">' + esc(z.s) + '</span>' : '') + '</span></div>'; }).join("") + '</div>' : '') +
      (last ? '' : '<p class="danach"><b>Danach</b> ' + esc(schrittText(cl[k + 1].t)) + '</p>') + '</div>' +
      '<div class="stimme" id="stimme"></div><div class="foot2"><button class="btn soft" data-a="cook-prev"' + (k === 0 ? ' disabled style="opacity:.4"' : '') + '>Zurück</button>' +
      (last ? '<button class="btn accent" data-a="cook-done">Fertig gekocht</button>' : '<button class="btn" data-a="cook-next">Weiter</button>') + '</div></div>';
    ebeneRein("cook"); ziehbar($("#layer .cook"), { weg: 140, zu: endCook });
    timerZeigen(); stimmeSchritt();
  }
  // Timer: laufen weiter, auch wenn der Kochmodus geschlossen wird; am Ende Ton, Vibration (wo möglich) und Hinweis
  var timerTick = null, audio = null;
  function tonAn() {
    try { if (!audio) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) audio = new AC(); } if (audio && audio.state === "suspended") audio.resume(); } catch (e) { audio = null; }
  }
  function timerStart(min, text) {
    if (!min) return;
    tonAn();
    UI.timers.push({ id: Date.now(), text: text, end: Date.now() + min * 60000, fertig: false });
    if (UI.cook) { UI.cook.fest = 1; (UI.cook.aktionen = UI.cook.aktionen || []).push(Date.now(), Date.now() + min * 60000); kochMerken(); } // ein laufender Timer ist keine Pause
    toast("Timer läuft: " + text.split(" · ")[0]);
    timerMerken(); timerZeigen(); timerLaufen();
  }
  function timerLaufen() { if (UI.timers.length && !timerTick) timerTick = setInterval(timerZeigen, 1000); }
  function timerMerken() { S.meta.timer = UI.timers.slice(); save("meta"); }
  function uhrzeit(t) { return new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }
  // Kochmodus und Timer überstehen einen Neustart (iOS beendet Web-Apps im Hintergrund); nach zwölf Stunden zählt der Stand nicht mehr
  var KOCH_MAX = 12 * 36e5;
  // Nur geöffnet (erster Schritt, kein Timer) verdrängt den Stand eines anderen Rezepts nicht, das schon weiter ist
  function kochBegonnen(k) { return k.step > 0 || !!k.fest || Object.keys(k.besucht || {}).length > 1; }
  function kochMerken() {
    var c = UI.cook, alt = S.meta.kochen; if (istObjekt(alt) && alt.id !== c.id && S.recipes[alt.id] && Date.now() - alt.at < KOCH_MAX && kochBegonnen(alt) && !kochBegonnen(c)) return;
    S.meta.kochen = { id: c.id, step: c.step, start: c.start, at: Date.now(), besucht: Object.assign({}, c.besucht), aktionen: (c.aktionen || []).slice(-200), spur: c.spur || 0, serv: c.serv, fest: c.fest || 0 };
    save("meta");
  }
  function kochPortionen(id) { return UI.noch && UI.noch.id === id && UI.noch.port || UI.cook && UI.cook.id === id && UI.cook.serv || portionenWahl(id) || defaultServings(S.recipes[id].recipe); } // beim Kochen fest, auch über Mitternacht
  function kochLaden() { // beim Start: nur Brauchbares und Frisches behalten
    var k = S.meta.kochen, jetzt = Date.now(), ok = istObjekt(k) && Object.prototype.hasOwnProperty.call(S.recipes, k.id) && !S.recipes[k.id].verworfen && k.step >= 0 && k.start > 0 && k.at <= jetzt && jetzt - k.at < KOCH_MAX;
    if (k && !ok) { delete S.meta.kochen; save("meta"); }
    var t = Array.isArray(S.meta.timer) ? S.meta.timer : [];
    UI.timers = t.filter(function (x) { return istObjekt(x) && x.end > jetzt - KOCH_MAX && x.end < jetzt + KOCH_MAX && typeof x.text === "string"; }).map(function (x) { return { id: +x.id || x.end, text: x.text, end: x.end, fertig: x.end <= jetzt }; });
    if (t.length !== UI.timers.length) timerMerken(); timerLaufen();
  }
  function kochBanner() {
    var alt = Date.now() - KOCH_MAX; if (!UI.cook && (S.meta.kochen && !(S.meta.kochen.at > alt) || UI.timers.some(function (t) { return t.end <= alt; }))) kochLaden(); // App blieb über Nacht offen
    if (UI.cook) return ""; var k = S.meta.kochen && S.recipes[S.meta.kochen.id] ? S.meta.kochen : null, aus = UI.timers.filter(function (t) { return t.fertig; }), an = UI.timers.filter(function (t) { return !t.fertig; }); if (!k && !aus.length) return "";
    var tx = aus.map(function (t) { return "Timer " + t.text + " war um " + uhrzeit(t.end) + " fertig."; }).concat(k ? an.map(function (t) { return "Timer " + t.text + " läuft bis " + uhrzeit(t.end) + "."; }) : []).join(" "), zu = '<button class="iconbtn" data-a="koch-weg" aria-label="Hinweis ausblenden">' + ic("x") + '</button></div>';
    if (!k) return '<div class="banner koch">' + ic("clock") + '<div class="main">' + esc(tx) + '</div>' + zu;
    var cl = cookList(S.recipes[k.id].recipe), n = Math.min(k.step, cl.length - 1), vor = cl[0] && cl[0].bereitlegen ? 1 : 0;
    return '<div class="banner koch">' + ic("flame") + '<div class="main"><b>' + esc(titleOf(S.recipes[k.id])) + '</b> ' + (n < vor ? 'Vorbereitung' : 'Schritt ' + (n + 1 - vor) + ' von ' + (cl.length - vor)) + '.' + (tx ? ' ' + esc(tx) : '') + '</div><button class="btn accent" data-a="koch-weiter">Weiterkochen</button>' + zu;
  }
  function piep() {
    try { if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]); } catch (e) { /* nicht überall */ }
    if (!audio) return;
    try {
      [0, 0.45, 0.9].forEach(function (d) {
        var o = audio.createOscillator(), g = audio.createGain(), t0 = audio.currentTime + d;
        o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
        o.start(t0); o.stop(t0 + 0.4);
      });
    } catch (e) { /* ohne Ton */ }
  }
  function timerZeigen() {
    var now = Date.now();
    UI.timers.forEach(function (t) { if (!t.fertig && t.end <= now) { t.fertig = true; timerMerken(); piep(); if (!UI.cook) toast((now - t.end > 6e4 ? "Fertig um " + uhrzeit(t.end) : "Fertig") + ": " + t.text); else if (STIMME.liest || STIMME.hoert) setTimeout(function () { dazuSagen("Der Timer ist fertig: " + t.text.replace(/ · .*/, "")); }, 1400); } });
    if (!UI.timers.length && timerTick) { clearInterval(timerTick); timerTick = null; }
    var box = $("#timers"); if (!box) return;
    box.innerHTML = UI.timers.map(function (t) {
      var rest = Math.max(0, Math.round((t.end - now) / 1000)), mm = Math.floor(rest / 60), ss = rest % 60;
      return '<div class="timer' + (t.fertig ? " fertig" : "") + '"><span class="main"><b>' + (t.fertig ? "Fertig" + (now - t.end > 6e4 ? " um " + uhrzeit(t.end) : "") : mm + ":" + String(ss).padStart(2, "0")) + '</b><span class="small"> ' + esc(t.text) + '</span></span>' +
        '<button class="btn soft" style="width:auto" data-a="timer-stop" data-id="' + t.id + '">' + (t.fertig ? "OK" : "Stopp") + '</button></div>';
    }).join("");
  }
  // Foto vom Essen (Runde 4/5, Jakob): nur Kamera, verkleinert auf 1.200 Pixel, bleibt auf dem iPhone
  function fotoFrage(id) {
    var e = S.recipes[id]; if (!e || (S.fotos && S.fotos[id]) || e.fotoNein) { if (e && e.nochmal == null) { nochmalSheet(id); return true; } return false; }
    sheet('<h2>Guten Appetit!</h2><p>Magst du ein Foto vom Essen machen? Es erscheint dann als Titelbild bei „' + esc(titleOf(e)) + '“.</p><p class="small muted">Das Foto bleibt auf diesem iPhone und wird nicht geteilt.</p>' +
      '<div class="btnrow"><button class="btn soft" data-a="foto-nein" data-id="' + esc(id) + '">Nicht jetzt</button><button class="btn soft" data-a="foto-album" data-id="' + esc(id) + '">' + ic("bild") + 'Aus Fotos</button><button class="btn accent" data-a="foto-machen" data-id="' + esc(id) + '">' + ic("camera") + 'Foto machen</button></div>');
    return true;
  }
  // ausAlbum: ohne „capture“ bietet iOS die Fotomediathek an (Jakob, 16.11.); EXIF/Standort fällt beim Verkleinern weg
  function fotoAufnehmen(id, ausAlbum) {
    var alt = $("#essfoto"); if (alt) alt.remove(); var inp = document.createElement("input"); inp.type = "file"; inp.id = "essfoto"; inp.accept = "image/*"; inp.className = "sr"; inp.setAttribute("aria-label", "Foto vom Essen"); if (!ausAlbum) inp.setAttribute("capture", "environment");
    document.body.appendChild(inp); // ohne Platz auf der Seite wirft iOS das Feld weg, während die Kamera offen ist: Das Foto kam dann nie an (29.12.2026)
    inp.addEventListener("change", function () { var f = inp.files && inp.files[0]; inp.remove(); if (f) fotoSpeichern(id, f); }); inp.click();
  }
  function fotoKlein(datei, fertig) {
    var url = URL.createObjectURL(datei), img = new Image();
    img.onload = function () {
      var max = 1200, k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"), b = "";
      try { c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); b = c.toDataURL("image/jpeg", 0.8); } catch (e) { /* unten */ } URL.revokeObjectURL(url); c.width = c.height = 1;
      if (/^data:image\/jpeg/.test(b)) fertig(b); else toast("Das Foto ist zu groß für den Speicher");
    };
    img.onerror = function () { URL.revokeObjectURL(url); toast("Das Foto konnte nicht gelesen werden"); };
    img.src = url;
  }
  function fotoSpeichern(id, datei) {
    fotoKlein(datei, function (b) {
      if (!S.recipes[id]) return; S.fotos[id] = b; save("fotos"); closeSheet(); render(); toast("Foto gespeichert");
      if (S.recipes[id].nochmal == null) setTimeout(function () { nochmalSheet(id); }, 400);
    });
  }
  function nochmalSheet(id) {
    sheet('<h2>Guten Appetit!</h2><p>Würdest du „' + esc(titleOf(S.recipes[id])) + '“ nochmal kochen?</p><p class="small muted">Deine Antwort steuert die Vorschläge auf der Startseite. Ändern kannst du sie im Rezept unter „⋯“.</p>' +
      '<div class="btnrow"><button class="btn soft" data-a="nochmal" data-id="' + esc(id) + '" data-v="nein">Lieber nicht</button><button class="btn accent" data-a="nochmal" data-id="' + esc(id) + '" data-v="ja">Ja, gerne</button></div>' +
      '<button class="btn ghost" data-a="close-sheet">Später</button>');
  }
  // Zeit lernen (28.10.): echte Dauer aus dem Kochmodus oder von Hand; die App passt ihre Schätzungen an dich an
  function zeitMerken(e, min, wie) {
    if (!e || !min || min < 5 || min > 360) return;
    var r = e.recipe;
    e.zeiten = (e.zeiten || []).concat([{ min: min, wie: wie, at: Date.now() }]).slice(-5);
    if (r.timeTotal && r.timeEstimated && !r.timeOvernight) {
      S.lernen.zeitFaktor = S.lernen.zeitFaktor || [];
      S.lernen.zeitFaktor.push(Math.round(min / r.timeTotal * 100) / 100);
      S.lernen.zeitFaktor = S.lernen.zeitFaktor.slice(-30); save("lernen");
    }
  }
  // Kochzeit wirkt unplausibel (L): nachfragen statt still lernen
  function zeitFrageSheet(id, min, pr) {
    var r = S.recipes[id].recipe, std = function (m) { return m >= 60 ? Math.floor(m / 60) + " Std." + (m % 60 ? " " + (m % 60) + " Min." : "") : m + " Min."; };
    sheet('<h2>Hat das wirklich ' + esc(std(min)) + ' gedauert?</h2><p class="small">' + esc((pr.grund === "verhaeltnis" ? "Das ist " + pr.text + (r.timeTotal ? " (die App schätzt " + std(r.timeTotal) + ")" : "") : pr.grund === "schritte" ? "Du hast " + pr.text + " – vielleicht direkt zum Ende gesprungen?" : "Zwischendurch waren " + pr.text + " – vielleicht eine Pause oder „Fertig“ vergessen?") + ". Nur stimmige Zeiten verbessern die Schätzungen.") + '</p>' +
      '<button class="btn accent" data-a="zeit-ja" data-id="' + esc(id) + '" data-min="' + min + '">Ja, ' + esc(std(min)) + ' stimmt</button>' +
      '<button class="btn soft" data-a="zeit" data-id="' + esc(id) + '">Andere Zeit eintragen</button>' +
      '<button class="btn ghost" data-a="zeit-nein" data-id="' + esc(id) + '">Diese Zeit nicht merken</button>');
  }
  // Persönlicher Faktor: Median aus „echt / geschätzt“, erst ab 3 Rezepten, begrenzt auf 0,5–1,5
  function zeitFaktor() {
    var a = ((S.lernen && S.lernen.zeitFaktor) || []).slice().sort(function (x, y) { return x - y; });
    if (a.length < 3) return 1;
    return Math.max(0.5, Math.min(1.5, a[Math.floor(a.length / 2)]));
  }
  function zeitAnzeige(e) {
    var r = e.recipe, eigen = (e.zeiten || []).slice(-1)[0];
    if (eigen) return { min: eigen.min, art: "bei dir" };
    if (!r.timeTotal) return { min: null, art: "" };
    if (!r.timeEstimated) return { min: r.timeTotal, art: "laut Rezept" };
    var f = zeitFaktor(), m = r.timeTotal * f;
    return { min: m <= 120 ? Math.round(m / 5) * 5 : Math.round(m / 15) * 15, art: f !== 1 ? "geschätzt, an dich angepasst" : "geschätzt" };
  }
  function zeitSheet(id) {
    var e = S.recipes[id], r = e.recipe, za = zeitAnzeige(e);
    sheet('<h2>Wie lange hat es gedauert?</h2><p class="small muted">' + (za.min ? esc(za.art.charAt(0).toUpperCase() + za.art.slice(1)) + ': ' + fmtMin(za.min) + ' ' + minUnit(za.min) + '. ' : '') +
      (r.timeEstimated ? 'Die App schätzt die Zeit aus den Schritten. ' : '') + 'Trag ein, wie lange du gebraucht hast – die App merkt es sich für dieses Rezept und passt ihre Schätzungen nach drei Rezepten an dich an. Im Kochmodus misst sie die Zeit automatisch.</p>' +
      '<div class="addrow"><input class="input" id="zeit-q" type="number" inputmode="numeric" min="5" max="360" placeholder="Minuten" value="' + (za.min || "") + '" aria-label="Minuten"><button class="btn accent" style="width:auto" data-a="zeit-ok" data-id="' + esc(id) + '">Merken</button></div>' +
      '<button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  function kochWeiter() {
    var k = S.meta.kochen; if (!k || !S.recipes[k.id]) return; tonAn(); UI.detail = k.id; UI.tab = "rezepte";
    startCook(k.id, { id: k.id, step: Math.max(0, Math.min(k.step, cookList(S.recipes[k.id].recipe).length - 1)), start: k.start, besucht: k.besucht, aktionen: k.aktionen, spur: k.spur, fest: k.fest, serv: k.serv > 0 && k.serv <= 100 ? k.serv : 0 }); render(); window.scrollTo(0, 0);
  }
  function startCook(id, stand) {
    UI.cook = stand || { id: id, step: 0, start: Date.now() }; if (!UI.cook.serv) UI.cook.serv = kochPortionen(id); stimmeAlles(); STIMME.liest = !!S.prefs.vorlesen && !!SPRECHEN; renderCook(); wachAn();
  }
  function endCook() { var id = (UI.cook || {}).id; stimmeAlles(); UI.cook = null; if ((S.meta.kochen || {}).id === id) { delete S.meta.kochen; save("meta"); } renderCook(); wachAus(); }
  function clean2(s) { return String(s).replace(/\s+/g, " ").trim(); }
  function fmtG(x) { return x == null ? "–" : String(x).replace(".", ","); }
  function nextHint(r, e) {
    var inp = (e && e.input) || {};
    var res = { recipe: r, completeness: K.completeness(r) };
    var nx = null;
    if (r.elsewhere && r.elsewhere.wo === "bezahlseite" && r.elsewhere.url) return "Auf dem Blog gibt es dieses Rezept nur mit Abo. Hast du dort eins, kopiere Zutaten und Zubereitung und füge sie hier ein.";
    try { nx = A(Object.assign({}, inp, { url: r.source.url })).next; } catch (x) { nx = null; }
    // Automatische Suche (Blog, Bilder, Ton) ist noch nicht eingebaut: ehrlicher Hinweis statt Versprechen
    if (nx && /^(blogsuche|bilder|download|screenshot)$/.test(nx.action)) {
      var wo = r.elsewhere && r.elsewhere.wo;
      return wo === "video" || /\/(reel|reels|tv)\//.test(r.source.url || "") ? "Der Rest steckt vermutlich im Video. " + (scVersion() !== "komplett" && komplettBereit() ? "Mit dem Kurzbefehl „Komplett“ kommt der Ton automatisch mit (Einstellungen → Rezepte holen). " : "") + "Oder Zutaten und Schritte per Live-Text aus einem Bildschirmfoto kopieren und mit „Fehlenden Text einfügen“ ergänzen." :
        "Der Rest steht nicht in der Beschreibung. Wenn du ihn findest (Kommentar, Blog, Video): kopieren und mit „Fehlenden Text einfügen“ ergänzen.";
    }
    if (nx && nx.action === "blog") return "In der Beschreibung steht ein Link. Dort Zutaten und Zubereitung kopieren und mit „Fehlenden Text einfügen“ ergänzen.";
    return nx ? nx.hint : "Du kannst fehlende Angaben später ergänzen.";
  }

