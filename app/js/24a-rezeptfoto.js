  // ------------------------------------------------------------------ Rezept fotografieren (Jakob, 26.12.2026): Kochbuch, Zeitschrift, ausgedruckter Zettel
  // Foto → Texterkennung auf dem Gerät (lesen/bon-leser.js) → kern/foto-kern.js → Prüfbild mit Foto daneben → Rezept. Nichts wird verschickt.
  // Das Original bleibt verkleinert beim Rezept: S.fotos["<Rezept>|o1"], |o2 … (so kommt es mit in die eigene Sicherung).
  var RF_MAX = 4;
  function rfBilder(id) { var l = []; for (var n = 1; n <= RF_MAX; n++) if (S.fotos[id + "|o" + n]) l.push(S.fotos[id + "|o" + n]); return l; }
  function rfAufraeumen() { var n = 0; Object.keys(S.fotos).forEach(function (k) { var m = k.match(/^(.*)\|o\d$/); if (m && !S.recipes[m[1]]) { delete S.fotos[k]; n++; } }); if (n) save("fotos"); }
  function rfStart(dazu) {
    var alt = $("#rffoto"); if (alt) alt.remove(); if (dazu) rfMerken();
    var i = document.createElement("input"); i.type = "file"; i.id = "rffoto"; i.accept = "image/*,application/pdf,.pdf"; i.multiple = true; i.className = "sr"; i.setAttribute("aria-label", "Foto oder PDF wählen"); document.body.appendChild(i); // ohne „capture“: iPhone fragt Kamera oder Fotos
    i.addEventListener("change", function () { var f = Array.prototype.slice.call(i.files || []); i.remove(); if (f.length) rfWahl(f, dazu); }); i.click();
  }
  function rfLesen(dateien, dazu, ausPdf) {
    var lauf = UI.rfLauf = Date.now(), alt = dazu ? UI.rf : null, platz = RF_MAX - (alt ? alt.bilder.length : 0), l = dateien.slice(0, platz), bilder = [], tsv = [], w = null, uhr = null, erst = null, offen = false, wege = ausPdf ? ["", "kopf", "kasten"] : ["", "kasten"], weg = 0;
    if (!l.length) { toast("Mehr als " + RF_MAX + " Seiten passen nicht in ein Rezept"); return; }
    function stand(n) { var t = l.length > 1 ? "Seite " + (n + 1) + " von " + l.length + " wird gelesen …" : "Seite wird gelesen …", h = $("#rfstand"); offen = true; if (h) { h.textContent = t; dornStand("rf", n / l.length); return; } sheet('<div class="lade">' + dornLade("rf", 9000 * l.length) + '<h2 id="rfstand" role="status">' + t + '</h2><p>Das passiert auf deinem Gerät und dauert ein paar Sekunden. Beim ersten Mal lädt die App dafür einmalig etwa 5 MB.</p></div><button class="btn soft" data-a="rf-abbruch">Abbrechen</button>'); rfWacht(); }
    function lebt() { if (UI.rfLauf === lauf && (!offen || $("#rfstand"))) return true; if (UI.rfLauf === lauf) UI.rfLauf = 0; ende(); return false; } // abgebrochen oder Fenster weggewischt
    function ende() { clearTimeout(uhr); if (w) { w.terminate(); if (UI.rfWorker === w) UI.rfWorker = null; } w = null; }
    function schief(t) { if (!lebt()) return; ende(); UI.rfLauf = 0; UI.rf = alt; sheet('<h2>Das hat nicht geklappt</h2><p>' + esc(t) + '</p><button class="btn accent" data-a="' + (alt ? 'rf-dazu' : 'rf-start') + '">Noch einmal</button>' + (alt ? '<button class="btn soft" data-a="rf-pruefen">Zurück zum Rezept</button>' : '') + '<button class="btn soft" data-a="close-sheet">Abbrechen</button>'); }
    function fertig() {
      var o = FotoKern.lesen(tsv);
      // Keine Zutaten gefunden: vielleicht helle Schrift auf farbigem Kasten. Dann noch einmal mit umgekehrtem Kasten; es zählt, was mehr Zutaten hat
      // Eingescannte PDF: davor noch einmal auf den Kopf gestellt
      if (!alt && (erst ? o.zutaten.length < 2 : !o.zutaten.length) && weg + 1 < wege.length) { erst = erst || { o: o, bilder: bilder }; weg++; tsv = []; bilder = []; seite(0); return; } if (erst && o.zutaten.length < 2) { o = erst.o; bilder = erst.bilder; }
      ende(); UI.rfLauf = 0; if (l.length < dateien.length) setTimeout(function () { toast("Nur die ersten " + RF_MAX + " Seiten"); }, 300); rfErgebnis(o, bilder, alt, ausPdf);
    }
    function seite(n) {
      if (!lebt()) return; if (n >= l.length) { fertig(); return; } stand(n);
      var url = URL.createObjectURL(l[n]), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); schief("Das Bild lässt sich nicht öffnen."); };
      img.onload = function () {
        URL.revokeObjectURL(url); if (!lebt()) return; var c, b = img, k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), klein = document.createElement("canvas");
        try { if (wege[weg] === "kopf") b = rfDrehen(img, 2); klein.width = Math.round(img.naturalWidth * k); klein.height = Math.round(img.naturalHeight * k); klein.getContext("2d").drawImage(b, 0, 0, klein.width, klein.height); bilder.push(klein.toDataURL("image/jpeg", 0.7)); klein.width = klein.height = 1; c = bonBild(b, wege[weg] === "kasten"); if (b !== img) b.width = b.height = 1; } catch (e) { schief("Das Bild ist zu groß für den Speicher."); return; }
        img.onerror = img.onload = null; img.removeAttribute("src");
        c.toBlob(function (bl) { c.width = c.height = 1; if (!bl) { schief("Das Bild lässt sich nicht lesen."); return; } bl.arrayBuffer().then(function (buf) {
          if (!lebt()) return; var netz = function () { schief(navigator.onLine ? "Die Texterkennung startet gerade nicht." : "Für das erste Mal braucht die App kurz Internet."); };
          if (!w) try { w = UI.rfWorker = new Worker(BON_ORDNER + "bon-leser.js"); } catch (e) { schief("Die Texterkennung startet auf diesem Gerät nicht."); return; }
          clearTimeout(uhr); uhr = setTimeout(function () { schief("Das Lesen dauert zu lange. Bitte mit gutem Licht noch einmal."); }, 90000); w.onerror = netz;
          w.onmessage = function (ev) { if (!lebt()) return; if (ev.data.fehler) { netz(); return; } if (ev.data.tsv == null) return; tsv.push(ev.data.tsv); seite(n + 1); };
          w.postMessage({ bild: buf, psm: 3, art: "rezept" });
        }); }, "image/png");
      };
      img.src = url;
    }
    seite(0);
  }
  function rfErgebnis(o, bilder, alt, pdf) {
    var zeile = function (x) { return x.t; }, unklar = o.zutaten.filter(function (x) { return x.pruefen; }).map(zeile), zusammen = function (a, b) { return [a, b].filter(Boolean).join("\n"); };
    if (alt) { alt.bilder = alt.bilder.concat(bilder).slice(0, RF_MAX); alt.titel = alt.titel || o.titel; alt.portionen = alt.portionen || o.portionen; alt.zeit = alt.zeit || o.zeit; alt.tipp = alt.tipp || o.tipp; alt.zutaten = zusammen(alt.zutaten, o.zutaten.map(zeile).join("\n")); alt.schritte = zusammen(alt.schritte, o.schritte.join("\n")); alt.unklar = alt.unklar.concat(unklar); UI.rf = alt; }
    else UI.rf = { bilder: bilder, titel: o.titel, portionen: o.portionen, zeit: o.zeit, tipp: o.tipp, zutaten: o.zutaten.map(zeile).join("\n"), schritte: o.schritte.join("\n"), unklar: unklar, pdf: !!pdf, leer: o.zutaten.length + o.schritte.length < 2 };
    if (UI.rf.zutaten || UI.rf.schritte) UI.rf.leer = UI.rf.leer && !(UI.rf.zutaten && UI.rf.schritte); rfPruefen();
  }
  function rfFotos(l, alt) { return '<div class="rffotos">' + l.map(function (b, n) { return '<button data-a="rf-gross" aria-label="' + (l.length > 1 ? 'Seite ' + (n + 1) + ' ' : 'Foto ') + 'größer oder kleiner"><img src="' + b + '" alt="' + alt + (l.length > 1 ? ', Seite ' + (n + 1) : '') + '"></button>'; }).join("") + '</div>'; }
  function rfPruefen() {
    var o = UI.rf; if (!o) return;
    sheet('<h2>' + (o.leer ? 'Kaum Text erkannt' : 'Stimmt das so?') + '</h2><p class="small muted">' + (o.leer ? 'Gedruckte Schrift klappt am besten, bei gutem Licht und gerade von oben. Handschrift kann die App nicht lesen: Tippe das Rezept hier vom Foto ab, das Foto bleibt dabei.' : 'Vergleiche kurz mit dem ' + (o.pdf ? 'Original' : 'Foto') + ', vor allem die Mengen. Alles lässt sich hier ändern.') + '</p>' + rfFotos(o.bilder, o.pdf ? "Seite der PDF" : "Fotografiertes Rezept") +
      (!o.leer && !o.zutaten ? '<div class="note"><b>Keine Zutaten gefunden</b><span>Trage sie hier vom Foto ein oder fotografiere die Liste einzeln.</span></div>' : '') +
      (o.unklar.length ? '<div class="note"><b>Bitte nachsehen</b><span>Hier war die Menge schwer zu lesen:</span><ul class="tippliste">' + o.unklar.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul></div>' : '') +
      '<div class="field"><label for="rf-titel">Titel</label><input class="input" id="rf-titel" value="' + esc(o.titel) + '" maxlength="120" autocomplete="off"></div><div class="field"><label for="rf-portionen">Für wie viele?</label><input class="input" id="rf-portionen" value="' + esc(o.portionen) + '" placeholder="z. B. 4 Personen" maxlength="40" autocomplete="off"></div>' +
      '<div class="field"><label for="rf-zutaten">Zutaten (eine pro Zeile)</label><textarea class="input" id="rf-zutaten" rows="' + Math.max(5, Math.min(12, o.zutaten.split("\n").length + 1)) + '">' + esc(o.zutaten) + '</textarea></div><div class="field"><label for="rf-schritte">Schritte (einer pro Zeile)</label><textarea class="input" id="rf-schritte" rows="9">' + esc(o.schritte) + '</textarea></div>' +
      '<button class="btn accent" data-a="rf-ok">Rezept speichern</button>' + (o.bilder.length < RF_MAX ? '<button class="btn soft" data-a="rf-dazu">' + ic("camera") + 'Geht weiter: noch eine Seite</button>' : '') + '<button class="btn soft" data-a="rf-stopp">Verwerfen</button>');
  }
  function rfMerken() { var o = UI.rf; if (!o || !$("#rf-titel")) return; ["titel", "portionen", "zutaten", "schritte"].forEach(function (k) { o[k] = $("#rf-" + k).value; }); }
  document.addEventListener("input", function (ev) { if (/^rf-/.test(ev.target.id || "")) rfMerken(); }); // weggewischt ist nicht verloren: „Hinzufügen“ bietet das Weitermachen an
  function rfWeiter() { return UI.rf ? '<div class="note info"><b>' + (UI.rf.pdf ? 'Dein Rezept aus der PDF' : 'Dein fotografiertes Rezept') + ' wartet</b><span>' + esc(UI.rf.titel || "Noch nicht gespeichert") + '</span><button class="btn soft" data-a="rf-pruefen">Weiter prüfen</button></div>' : ''; }
  // Ein geprüftes Rezept ablegen: { id, neu }. Gleicher Titel mit anderen Zutaten ist ein zweites Rezept, dasselbe noch einmal ist keins
  function rfAblegen(o) {
    var sch = o.schritte.map(function (x) { return x.replace(/^\d{1,2}[.)]\s*/, ""); }), ein = { caption: FotoKern.text({ titel: o.titel, portionen: o.portionen, zeit: o.zeit, zutaten: o.zutaten, schritte: sch, tipp: o.tipp }), url: "", account: "" }, res = A(FotoKern.geprueft(ein, o.titel, o.zutaten, sch)), stamm = K.recipeId({ title: o.titel }), id = stamm, n = 1;
    var gleich = function (r) { return r.ingredients.map(function (i) { return i.key + (i.qty || ""); }).join(); };
    while (S.recipes[id] && !S.recipes[id].verworfen) { if (gleich(S.recipes[id].recipe) === gleich(res.recipe)) return { id: id, neu: false }; id = stamm + "-" + ++n; }
    delete S.recipes[id]; var out = addRecipe(res, { input: ein, still: true, id: id }), e = S.recipes[id]; if (titleOf(e) !== o.titel) e.userTitle = o.titel; // still: der Text geht nicht ins Gelernte und nicht ins Testprotokoll
    o.bilder.forEach(function (b, i) { S.fotos[out.id + "|o" + (i + 1)] = b; }); return { id: out.id, neu: true };
  }
  function rfSpeichern() {
    rfMerken(); var o = UI.rf, zl = function (t) { return String(t).split("\n").map(function (x) { return x.trim(); }).filter(Boolean); }; if (!o) return;
    var titel = o.titel.trim(); if (!titel) { toast("Gib dem Rezept noch einen Titel"); var f = $("#rf-titel"); if (f) f.focus(); return; }
    var r = rfAblegen({ titel: titel, portionen: o.portionen.trim(), zeit: o.zeit, zutaten: zl(o.zutaten), schritte: zl(o.schritte), tipp: o.tipp, bilder: o.bilder }); UI.rf = null; UI.tab = "rezepte"; UI.detail = r.id; closeSheet();
    if (!r.neu) { render(); toast("Das Rezept ist schon in der Kombüse"); return; }
    save("fotos"); save("recipes"); render(); window.scrollTo(0, 0); if (!ernaehrungFragen(r.id)) toast(gespeichertText(r.id, "Gespeichert"));
  }
  function rfOriginal(id) { var l = rfBilder(id); return l.length ? '<section class="sec"><div class="group"><button class="row" data-a="rf-original" data-id="' + esc(id) + '">' + ic("bild") + '<span class="main"><span class="title">Dein Original</span><span class="sub">' + (l.length > 1 ? l.length + ' Seiten, nur' : 'Nur') + ' auf diesem Gerät und in deiner Sicherung</span></span>' + ic("chev", "chev") + '</button></div></section>' : ''; }
  function rfOriginalSheet(id) { sheet('<h2>' + esc(titleOf(S.recipes[id])) + '</h2><p class="small muted">Tippe auf das Foto, um es größer zu sehen.</p>' + rfFotos(rfBilder(id), "Original") + '<button class="btn soft" data-a="close-sheet">Schließen</button>'); }
  function rfKlick(a, el) {
    if (a === "rf-start") { UI.fab = false; renderFab(); rfStart(); }
    else if (a === "rf-dazu") rfStart(true);
    else if (a === "rf-pruefen") rfPruefen();
    else if (a === "rf-ok") rfSpeichern();
    else if (a === "rp-ok") rpAuswahl();
    else if (a === "rp-alle") rpAlle(el);
    else if (a === "rp-halt") { if (UI.rp) UI.rp.halt = true; el.disabled = true; }
    else if (a === "rf-gross") el.classList.toggle("gross");
    else if (a === "rf-original") rfOriginalSheet(el.dataset.id);
    else if (a === "rf-abbruch") { rfHalt(); if (UI.rf) rfPruefen(); else closeSheet(); }
    else if (a === "rf-stopp") { var alt = UI.rf; UI.rf = null; closeSheet(); render(); if (alt) toastZurueck("Verworfen", function () { UI.rf = alt; rfPruefen(); }); }
  }

