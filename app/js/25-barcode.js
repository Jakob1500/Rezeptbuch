  // ------------------------------------------------------------------ Barcode: Foto wird nur im Speicher gelesen; an Open Food Facts geht allein die Nummer
  function barcodeSheet(ohneKamera) {
    if (!ohneKamera && kameraErst("barcode")) return; var live = !ohneKamera && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    sheet('<h2>Barcode scannen</h2>' + (live ? '<div class="barlive" hidden><video id="barvideo" playsinline muted autoplay aria-label="Kamerabild"></video><i aria-hidden="true"><b></b><b></b><b></b><b></b></i></div><p id="barhinweis" role="status">Kamera startet …</p>' : ohneKamera ? '<p>Tippe die Ziffern ein, die unter dem Strichcode stehen.</p>' : '<p>Fotografiere den Strichcode möglichst gerade und formatfüllend.</p>') + '<label class="btn ' + (live ? 'soft' : 'accent') + '" for="barfoto">' + ic("camera") + 'Strichcode fotografieren</label><input type="file" id="barfoto" accept="image/*" capture="environment" class="sr">' +
      '<div class="addrow" style="margin-top:12px"><input class="input" id="ean" inputmode="numeric" autocomplete="off" placeholder="Oder Ziffern eintippen" aria-label="Ziffern unter dem Strichcode"><button class="btn soft" data-a="barcode-nr">Suchen</button></div>' +
      '<p class="small muted">Verschickt wird nur die Nummer.</p>' + erklaer("Was passiert mit dem Bild?", '<p>Das Kamerabild bleibt in der App und wird sofort verworfen. An Open Food Facts (gemeinnütziger Verein, Daten unter ODbL) geht nur die Nummer.</p>', "Mehr dazu") + '<button class="btn soft" data-a="close-sheet">Abbrechen</button>');
    $("#barfoto").addEventListener("change", function (ev) { var f = ev.target.files && ev.target.files[0]; if (f) { barcodeAus(); barcodeFoto(f); } });
    if (live) barcodeLive();
  }
  // Kamera läuft im Fenster mit; sobald die Nummer sicher gelesen ist, geht es von selbst weiter (27.12.2026). Das Bild verlässt die App nie und wird nicht gespeichert.
  function barcodeAus() { var b = UI.barKamera; UI.barKamera = null; if (!b) return; clearTimeout(b.uhr); if (b.strom) b.strom.getTracks().forEach(function (t) { t.stop(); }); }
  function barcodeLive() {
    barcodeAus(); var b = UI.barKamera = {}, v = $("#barvideo"), c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), zuletzt = null, seit = 0, teil = 0.6;
    var hinweis = function (t) { var h = $("#barhinweis"); if (h && h.textContent !== t) h.textContent = t; };
    var ohne = function () { barcodeAus(); if (!v.isConnected) return; v.parentNode.hidden = true; hinweis("Die Kamera ist gesperrt. Erlaube sie in den iPhone-Einstellungen unter „Kombüse“ oder „Safari“ → „Kamera“. Oder tippe die Ziffern ein."); var l = $('label[for="barfoto"]'); if (l) { l.classList.remove("soft"); l.classList.add("accent"); } };
    var schauen = function () {
      if (UI.barKamera !== b) return; if (!v.isConnected) { barcodeAus(); return; } if (document.hidden) { ohne(); hinweis("Die Kamera ist aus. Öffne „Barcode“ noch einmal."); return; }
      var code = null, w = v.videoWidth, h = v.videoHeight;
      if (w && h && v.readyState >= 2) {
        if (!seit) { seit = Date.now(); hinweis("Strichcode quer in den Rahmen, etwa 20 cm entfernt."); }
        // nur der Bereich im Rahmen, dadurch schnell genug für mehrere Bilder je Sekunde
        // Gezeigt und gelesen wird nur die Mitte: So passt der Strichcode bei etwa 20 cm Abstand in den Rahmen. Näher dran können viele Handykameras nicht scharf stellen
        var m = Math.min(w, h) * teil, k = m * 0.625, br = (w / m * 100).toFixed(1) + "%"; if (v.style.width !== br) v.style.width = br; c.width = Math.min(900, Math.round(m)); c.height = Math.round(c.width * k / m); x.drawImage(v, (w - m) / 2, (h - k) / 2, m, k, 0, 0, c.width, c.height);
        var d = x.getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (var i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
        code = V.barcodeLesen(g, c.width, c.height);
        if (code && code === zuletzt) { barcodeAus(); c.width = c.height = 1; if (navigator.vibrate) navigator.vibrate(40); barcodeSuchen(code); return; } // zwei Bilder müssen dieselbe Nummer zeigen
        if (code) zuletzt = code; var lang = Date.now() - seit; if (lang > 12000) hinweis("Noch nichts erkannt: mehr Licht oder die Ziffern eintippen."); else if (lang > 5000) hinweis("Unscharf? Geh langsam etwas weiter weg.");
      }
      b.uhr = setTimeout(schauen, code ? 20 : 90);
    };
    // Schärfe: ständig nachstellen, heranholen statt nah heranhalten. Kann die Kamera nicht zoomen, dann feiner auflösen. Klappt etwas nicht, läuft es ohne weiter
    var scharf = function (t) {
      var k = {}, z, stelle = function (o) { return t.applyConstraints(o).then(function () { return true; }, function () { return false; }); }; try { k = t.getCapabilities ? t.getCapabilities() : {}; } catch (e) { k = {}; }
      if (k.focusMode && k.focusMode.indexOf && k.focusMode.indexOf("continuous") >= 0) stelle({ advanced: [{ focusMode: "continuous" }] });
      z = ((t.getSettings ? t.getSettings().zoom : 0) || 1) * 2;
      if (k.zoom && k.zoom.max >= z) stelle({ advanced: [{ zoom: z }] }).then(function (ja) { if (ja && t.getSettings().zoom >= z * 0.9) teil = 0.75; });
      else if (k.width && k.width.max >= 3000) stelle({ width: { ideal: 3840 }, height: { ideal: 2160 } }).then(function (ja) { var s = t.getSettings(); if (ja && Math.min(s.width || 0, s.height || 0) >= 1800) teil = 0.42; });
    };
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(function (strom) {
      if (UI.barKamera !== b || !v.isConnected) { strom.getTracks().forEach(function (t) { t.stop(); }); return; }
      b.strom = strom; v.srcObject = strom; v.parentNode.hidden = false; scharf(strom.getVideoTracks()[0]); var p = v.play(); if (p && p.catch) p.catch(function () { /* egal */ }); schauen();
    }, ohne);
  }
  function barcodeFoto(f) {
    barcodeLade("Strichcode wird gelesen …"); var lade = UI.lade, url = URL.createObjectURL(f), img = new Image();
    img.onerror = function () { URL.revokeObjectURL(url); if (UI.lade === lade && lade.svg.isConnected) barcodeSchief("Das Bild lässt sich nicht öffnen."); };
    img.onload = function () { setTimeout(function () { // erst den Ladebildschirm zeigen, dann rechnen
      if (UI.lade !== lade || !lade.svg.isConnected) { URL.revokeObjectURL(url); return; }
      URL.revokeObjectURL(url); var code = null, c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
      // erst ganzes Bild, dann die Mitte vergrößert (Strichcode klein im Bild)
      [[1, 1000], [1, 1700], [0.6, 1000], [0.35, 1000]].some(function (v) {
        var bw = img.naturalWidth * v[0], bh = img.naturalHeight * v[0], m = Math.min(1, v[1] / Math.max(bw, bh)); c.width = Math.max(1, Math.round(bw * m)); c.height = Math.max(1, Math.round(bh * m));
        x.drawImage(img, (img.naturalWidth - bw) / 2, (img.naturalHeight - bh) / 2, bw, bh, 0, 0, c.width, c.height);
        var d = x.getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (var i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
        code = V.barcodeLesen(g, c.width, c.height); return !!code; });
      c.width = c.height = 1; if (code) barcodeSuchen(code); else barcodeSchief("Der Strichcode ist nicht lesbar. Fotografiere ihn quer, scharf und aus etwa 20 cm.");
    }, 60); };
    img.src = url;
  }
  function barcodeLade(t) { ladeSheet(t, "Die Kamera ist aus.", '<button class="btn soft" data-a="close-sheet">Abbrechen</button>', 2500); }
  function barcodeSchief(t) { sheet('<h2>Das hat nicht geklappt</h2><p>' + esc(t) + '</p><button class="btn accent" data-a="barcode">Noch einmal scannen</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>'); }
  function barcodeSuchen(code) {
    barcodeAus(); var m = S.meta.produkte = S.meta.produkte || {}; var alt = m[code]; if (alt && (alt.g || alt.selbst || !navigator.onLine)) { barcodeZeigen(code, alt); return; } // ohne Menge gemerkt: noch einmal nachsehen
    if (!navigator.onLine) { barcodeSchief("Für ein neues Produkt braucht die App kurz Internet."); return; }
    barcodeLade("Produkt wird gesucht …"); var lade = UI.lade, da = function () { return UI.lade === lade && lade.svg.isConnected; }; // abgebrochen: nichts mehr öffnen
    netzHolen("barcode", "/api/v2/product/" + encodeURIComponent(code) + ".json?fields=product_name,product_name_de,generic_name,generic_name_de,quantity,product_quantity,product_quantity_unit", { warten: 9000, fehlt: {} }).then(function (j) {
      var p = V.produkt(j, NW.zutaten || NW); if (p && p.key) { m[code] = p; save("meta"); } if (da()) barcodeZeigen(code, p && p.key ? p : alt || p);
    }).catch(function () { if (!da()) return; if (alt) barcodeZeigen(code, alt); else barcodeSchief("Open Food Facts antwortet gerade nicht."); });
  }
  function barcodeZeigen(code, p) {
    if (!p || !p.key) { sheet('<h2>' + (p ? 'Nicht zugeordnet' : 'Produkt nicht gefunden') + '</h2><p>' + (p ? '„' + esc(p.produkt) + '“ kennt die App noch nicht.' : 'Die Nummer ' + esc(code) + ' steht nicht in der Datenbank.') + '</p>' + zuordnenFeld(code, p) + '<button class="btn soft" data-a="barcode">Anderes Produkt scannen</button>'); return; }
    var g = V.abgetropft(p.key, p.g), ohne = V.istDauer(p.key, p.gang), nm = p.allgemein || p.name; // Gewürze, Öle, Putzmittel zählt die App nicht in Gramm
    UI.bar = Object.assign({}, p, { g: g, anzahl: 1, quelle: "barcode", code: code, ohne: ohne });
    sheet('<h2>' + esc(p.name) + '</h2>' + (p.allgemein && p.allgemein !== p.name ? '<p>In Rezepten: ' + esc(p.allgemein) + '</p>' : '') + (p.produkt && p.produkt !== p.name ? '<p>' + esc(p.produkt) + '</p>' : '') + (ohne ? '' : '<div class="barmenge"><div class="field"><label for="barg">Inhalt einer Packung</label><input class="input" id="barg" autocomplete="off" value="' + (g ? esc(mengeKurz(g, p.gang, nm)) : '') + '" placeholder="z. B. ' + esc(mengeKurz(V.packung(p.key, p.gang), p.gang, nm)) + '"></div><div class="field"><span>Packungen</span><span class="stepper" role="group" aria-label="Packungen"><button data-a="bar-anzahl" data-d="-1" aria-label="Weniger">−</button><output>1</output><button data-a="bar-anzahl" data-d="1" aria-label="Mehr">+</button></span></div></div>' + (g ? (g !== p.g || g === 240 && V.PACK[p.key] === 240 ? '<p class="small muted">Gerechnet wird ohne Flüssigkeit.</p>' : '') : '<p class="small muted">Die Größe steht nicht in der Datenbank. Schau auf die Packung. Ohne Angabe rechnet die App mit einer üblichen Packung.</p>')) + '<button class="btn accent" data-a="barcode-ok">In den Vorrat</button><button class="btn soft" data-a="close-sheet">Abbrechen</button><button class="btn soft" data-a="produkt-falsch" data-code="' + esc(code) + '">Falsche Zutat – ändern</button><p class="small muted">' + (p.selbst ? 'Von dir zugeordnet' : 'Quelle: Open Food Facts') + '</p>');
  }
  // Unbekanntes Produkt: einmal zuordnen, die App merkt sich Nummer → Zutat auf dem Gerät (Jakob, 24.12.)
  function lebensmittelNamen() { // alle Namen, die beim Eintippen vorgeschlagen werden: Datenbank, Produkte, Gelerntes
    if (lebensmittelNamen.l) return lebensmittelNamen.l; var ein = {}, l = [], dazu = function (n, art) { var k = n.toLowerCase(); if (!ein[k]) { ein[k] = 1; l.push({ n: n, k: k, art: art }); } };
    Object.keys(NW.zutaten || NW).concat(Object.keys(V.PACK)).forEach(function (k) { if (/@/.test(k)) return; var i = K.parseIngredientLine("100 g " + k); if (!i || i.key !== k) return; var n = V.anzeige(k, i.name).split(" "); n[n.length - 1] = n[n.length - 1].charAt(0).toUpperCase() + n[n.length - 1].slice(1); dazu(n.join(" "), "z"); });
    K.PRODUKTE.forEach(function (p) { dazu(p.a.charAt(0).toUpperCase() + p.a.slice(1), "z"); p.namen.slice(0, 2).forEach(function (n) { dazu(n.replace("*", "").replace(/(^|[\s-])([a-zäöü])/g, function (_, a, b) { return a + b.toUpperCase(); }), "p"); }); });
    if (K.weltNamen) K.weltNamen().forEach(function (n) { dazu(n, "w"); }); // großes Verzeichnis, steht in den Vorschlägen hinten
    return (lebensmittelNamen.l = l);
  }
  // Vorschläge beim Eintippen (Jakob, 24.12.): Vorrat und Gelerntes zuerst, dann alles andere; art "z" = nur allgemeine Begriffe
  function suchForm(t) { return String(t || "").toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function lebensmittelVorschlaege(t, nurZutat, grund, hoechstens) {
    var w = suchForm(String(t || "").replace(/\d+([.,]\d+)?\s*(kg|g|ml|l|x)?\b/gi, "").trim()), worte = w.split(/\s+/), ein = {}, aus = []; if (w.length < 2) return [];
    var L = S.lernen || {}, eigene = grund ? [] : Object.keys(S.pantry).map(function (k) { return { n: V.anzeige(k, S.pantry[k].name), art: "z", nah: 1 }; }).concat(Object.keys(L.neueZutaten || {}).map(function (k) { return { n: L.neueZutaten[k].name, art: "z", nah: 1 }; })).concat(nurZutat ? [] : Object.keys(L.produkte || {}).map(function (k) { return { n: L.produkte[k].name, art: "p", nah: 1 }; }));
    eigene.concat(grund || lebensmittelNamen()).forEach(function (x) { var k = x.k2 || (x.k2 = suchForm(x.n)), pos = k.indexOf(w); if (pos < 0 && worte.length > 1 && worte.every(function (y) { return k.indexOf(y) !== -1; })) pos = 1; if (pos < 0 || k === w && !hoechstens || ein[k] || (nurZutat && x.art === "p")) return; ein[k] = 1; aus.push({ n: x.n, r: (pos === 0 ? 0 : /[\s-]/.test(k[pos - 1]) ? 20 : 40) + k.length - (x.nah ? 12 : 0) + (x.art === "w" ? 15 : 0) + (x.n.toLowerCase().indexOf(String(t).trim().toLowerCase()) < 0 ? 30 : 0) - (k === w ? 99 : 0) }); });
    return aus.sort(function (a, b) { return a.r - b.r || (a.n < b.n ? -1 : 1); }).slice(0, hoechstens || 5).map(function (x) { return x.n; });
  }
  // Vorrat: alle Treffer als Liste zum Antippen; ganz unten anlegen, was es noch nicht gibt (Jakob, 25.12.2026)
  function vorratTreffer(t) {
    var roh = String(t || "").replace(/\s+/g, " ").trim(), rein = roh.replace(/\d+([.,]\d+)?\s*(kg|g|ml|l|x)?\b/gi, "").trim(); if (suchForm(rein).length < 2) return "";
    var l = lebensmittelVorschlaege(roh, 0, null, 60), genau = l.some(function (n) { return suchForm(n) === suchForm(rein); }), alle = UI.trefferAlle === suchForm(rein), zeig = alle ? l : l.slice(0, 12);
    var zeile = function (n) {
      var a = V.artikel(n, NW.zutaten || NW) || V.eigenes(n), e = a.key && S.pantry[a.key], st = e ? V.stufe(e, a.key, Date.now()) : "";
      return '<button class="row" data-a="lm-vorschlag" data-f="vorrat-q" data-n="' + esc(n) + '"><span class="main"><span>' + esc(n) + '</span>' + (st && st !== "leer" ? '<span class="sub">steht schon im Vorrat: ' + STUFE_TEXT[st] + '</span>' : '') + '</span>' + ic(st && st !== "leer" ? "check" : "plus") + '</button>'; };
    return '<div class="group treffer">' + zeig.map(zeile).join("") + (l.length > zeig.length ? '<button class="row" data-a="treffer-alle"><span class="main"><span class="title">' + (l.length - zeig.length) + ' weitere zeigen</span></span></button>' : '') +
      (genau ? '' : '<button class="row neu" data-a="zutat-neu"><span class="main"><span class="title">„' + esc(rein) + '“ neu anlegen</span><span class="sub">Kommt in den Vorrat und wird ab jetzt vorgeschlagen</span></span>' + ic("plus") + '</button>' +
        (l.length ? '' : '<button class="row" data-a="zutat-produkt"><span class="main"><span class="title">Ist ein Markenprodukt</span><span class="sub">Einmal zuordnen, z. B. Knoppers → Schokoriegel</span></span>' + ic("chev", "chev") + '</button>')) + '</div>';
  }
  var VORSCHLAG_FELDER = { "extra-q": 0, "vorrat-q": 0, prodname: 0, allgname: 1, "reste-q": 1, "ohne-q": 1, "ohne-immer-q": 1 };
  function vorschlagZeigen(el) {
    var box = el.id === "prodname" || el.id === "allgname" ? el.parentNode : el.closest(".addrow"), z = box && box.nextElementSibling; if (!box) return;
    if (!z || !z.classList.contains("lmvor")) { z = document.createElement("div"); z.className = "lmvor"; z.setAttribute("role", "group"); z.setAttribute("aria-label", "Vorschläge"); box.parentNode.insertBefore(z, box.nextSibling); }
    if (el.id === "vorrat-q") { z.innerHTML = vorratTreffer(el.value); return; }
    var teil = el.id === "reste-q" ? el.value.split(",").pop() : el.value;
    z.innerHTML = lebensmittelVorschlaege(teil, VORSCHLAG_FELDER[el.id]).map(function (n) { return '<button class="chip" data-a="lm-vorschlag" data-f="' + el.id + '" data-n="' + esc(n) + '">' + esc(n) + '</button>'; }).join("");
  }
  function vorschlagNehmen(id, n) {
    var el = $("#" + id); if (!el) return;
    if (id === "extra-q") { var mg = el.value.match(/^\s*\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l|x)?\s/i); el.value = (mg ? mg[0].trim() + " " : "") + n; extraAdd(); return; }
    if (id === "vorrat-q") { var mv = el.value.match(/\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l)\b/i); el.value = n + (mv ? " " + mv[0] : ""); vorratAdd(); return; }
    if (id === "ohne-q") { el.value = n; ohneAdd(UI.ohne, "#ohne-q"); render(); filterSheet(); return; }
    if (id === "ohne-immer-q") { el.value = n; ohneAdd(S.prefs.ohne, "#ohne-immer-q"); save("prefs"); render(); ohneNeuZeigen(); return; }
    if (id === "reste-q") { var v = el.value.split(","); v.pop(); el.value = v.map(function (x) { return x.trim(); }).concat([n]).join(", ") + ", "; }
    else { var me = el.value.match(/\d.*$/); el.value = n + (me ? " " + me[0] : ""); }
    var zb = el.closest(".addrow, .field"), z = zb && zb.nextElementSibling; if (z && z.classList.contains("lmvor")) z.innerHTML = ""; el.focus();
  }
  // Suche auf „Rezepte“: nur Zutaten vorschlagen, die in den gespeicherten Rezepten vorkommen
  function suchVorschlaege() {
    if (UI.q.trim().length < 2) return ""; var ein = {}, l = [];
    entries().forEach(function (e) { e.recipe.ingredients.forEach(function (i) { if (i.name && !ein[i.name.toLowerCase()]) { ein[i.name.toLowerCase()] = 1; l.push({ n: i.name, art: "z" }); } }); });
    var v = lebensmittelVorschlaege(UI.q, 1, l); return v.length ? '<div class="lmvor" role="group" aria-label="Vorschläge">' + v.map(function (n) { return '<button class="chip" data-a="such-vorschlag" data-n="' + esc(n) + '">' + esc(n) + '</button>'; }).join("") + '</div>' : "";
  }
  function zuordnenFeld(code, p) {
    return '<div class="field"><label for="prodname">Was ist es?</label><input class="input" id="prodname" data-code="' + esc(code) + '" data-g="' + esc((p && p.g) || "") + '" data-p="' + esc((p && p.produkt) || "") + '" autocomplete="off" placeholder="z. B. ' + (p && p.g ? 'Knoppers' : 'Knoppers 200 g') + '"></div>' +
      '<p class="small muted">Einmal zuordnen, beim nächsten Mal weiß die App Bescheid.' + (p && p.g ? '' : ' Ohne Menge rechnet sie mit einer üblichen Packung.') + '</p><button class="btn accent" data-a="produkt-merken">Zuordnen</button>';
  }
  function produktMerken() {
    var f = $("#prodname"); if (!f) return; var t = f.value.trim(), a = t ? V.artikel(f.dataset.g ? t.replace(/\d.*$/, "") + " " + f.dataset.g + " g" : t, NW.zutaten || NW) : null;
    if (!t) { toast("Bitte eintragen, was es ist"); return; }
    if (a ? a.drogerie : gangFuer(t) === "Drogerie & Haushalt") a = haushaltArtikel(t);
    if (!a) { allgemeinSheet(f.dataset.code, t, f.dataset.g, f.dataset.p); return; }
    produktFertig(f.dataset.code, a, f.dataset.g, f.dataset.p);
  }
  // Kennt die App ein Produkt gar nicht, fragt sie einmal nach dem allgemeinen Begriff; ohne Antwort nimmt sie es trotzdem
  function allgemeinSheet(code, t, g, p) {
    UI.neuProdukt = { code: code, t: t, g: g, p: p }; var n = V.eigenes(t).name;
    sheet('<h2>' + esc(n) + '</h2><p>Das kennt die App noch nicht. Wie würde es in einem Rezept heißen?</p><div class="field"><label for="allgname">Allgemeiner Begriff</label><input class="input" id="allgname" autocomplete="off" placeholder="z. B. Schokoriegel"></div>' +
      '<p class="small muted">Im Vorrat bleibt „' + esc(n) + '“ stehen. Die App merkt sich beides.</p><button class="btn accent" data-a="allgemein-ok">Merken</button><button class="btn soft" data-a="allgemein-ohne">Ohne Begriff übernehmen</button>');
  }
  function allgemeinFertig(ohne) {
    var d = UI.neuProdukt, b = ohne ? "" : (($("#allgname") || {}).value || "").trim(); if (!d) return; if (!ohne && b.length < 2) { toast("Bitte einen Begriff eintragen"); return; }
    var a = V.eigenes(d.t + (d.g ? " " + d.g + " g" : "")), z = b ? V.artikel(b, NW.zutaten || NW) || V.eigenes(b) : null;
    if (z && z.drogerie) { a = haushaltArtikel(d.t); z = null; }
    if (z) { var zn = z.allgemein || z.name; K.lerneProdukt(S.lernen, a.name, zn, { gang: z.gang, wo: wo(d.code) }); a = { key: z.key, name: a.name, allgemein: zn, gang: z.gang, g: a.g }; }
    UI.neuProdukt = null; produktFertig(d.code, a, d.g, d.p);
  }
  function wo(code) { return /^bon:/.test(code) ? "Kassenbon" : /^hand:/.test(code) ? "Vorrat" : "Barcode"; }
  function produktFertig(code, a, g, roh) {
    var begriff = a.allgemein || a.name, vor = (S.meta.produkte || {})[code];
    if (roh && K.produktNorm(roh) !== K.produktNorm(a.name)) K.lerneProdukt(S.lernen, roh, begriff, { gang: a.gang, wo: wo(code), vorher: vor && !vor.selbst ? vor.allgemein || vor.name : "" });
    save("lernen"); extraItems.merk = {}; reanalyseAlle();
    if (/^hand:/.test(code)) { vorratHand(a); return; }
    if (/^bon:/.test(code)) { var b = UI.bon; if (!b) { closeSheet(); return; } b.unbekannt = b.unbekannt.filter(function (x) { return x !== roh; }); if (!b.artikel.some(function (x) { return x.key === a.key && x.name === a.name; })) b.artikel.push({ key: a.key, name: a.name, gang: a.gang, g: a.g || V.mengeText(roh), anzahl: 1, zeile: roh }); bonErgebnis(); return; }
    var p = { key: a.key, name: a.name, allgemein: a.allgemein, gang: a.gang, g: a.g || +g || null, produkt: roh || "", selbst: true };
    S.meta.produkte = S.meta.produkte || {}; S.meta.produkte[code] = p; save("meta"); barcodeZeigen(code, p);
  }
  function barcodeAnzahl(d) { var b = UI.bar, o = $("#layer .barmenge output"); if (!b || !o) return; b.anzahl = Math.max(1, Math.min(24, b.anzahl + d)); o.textContent = b.anzahl; }
  function barcodeUebernehmen() {
    var b = UI.bar, f = $("#barg"), t = f ? f.value.trim() : ""; if (!b) return;
    if (f) { // eingetragene Größe gilt und wird zur Nummer gemerkt
      var g = t ? V.packMenge(t, b.key, NW.zutaten || NW) : null; if (t && !g) { toast("Bitte so eintragen: 500 g, 1 l oder 10 Stück"); f.focus(); return; }
      b.g = g; b.pack = g || undefined; var m = (S.meta.produkte || {})[b.code]; if (g && m && m.g !== g) { m.g = g; save("meta"); }
    }
    UI.bar = null; var schon = schonAufBon(b), da = function (zur) { toastZurueck(b.name + (b.g && !b.ohne ? " · " + mengeKurz(b.g * b.anzahl, b.gang, b.allgemein || b.name) : "") + " im Vorrat", zur); };
    if (schon) { barcodeSheet(); toastZurueck(b.name + " war schon auf dem Bon", function () { var zur = trotzdemKaufen(b, schon); render(); da(zur); }, "Trotzdem dazu"); return; }
    var zur = eingekauft([b]); render(); barcodeSheet(); da(zur);
  }

