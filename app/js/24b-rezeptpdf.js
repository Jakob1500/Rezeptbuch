  // ------------------------------------------------------------------ Rezept aus einer PDF (Jakob, 30.12.2026)
  // pdf.js (Apache-2.0, app/pdf, erst beim Auswählen geladen) → kern/rezept-pdf-kern.js → dasselbe Prüfbild wie beim Foto. Eingescannte Seiten gehen als Bild an rfLesen. Nichts wird verschickt.
  var PDF_ORDNER = "pdf/6.5.438/", RP_MAX = { bytes: 60e6, seiten: 150, ms: 120000 };
  function istPdf(f) { return !!f && (f.type === "application/pdf" || /\.pdf$/i.test(f.name || "")); }
  function rpStopp() { var a = UI.rp; UI.rp = null; if (a) { clearTimeout(a.uhr); if (a.lade) try { a.lade.destroy(); } catch (e) { /* schon zu */ } } }
  function rpLesen(f) {
    rpStopp(); UI.rfLauf = 0; var lauf = UI.rp = {}, S = [], dok = null;
    function lebt() { return UI.rp === lauf; }
    function schief(t, was) { if (!lebt()) return; rpStopp(); sheet('<h2>' + (was || 'Das hat nicht geklappt') + '</h2><p>' + esc(t) + '</p><button class="btn accent" data-a="rf-start">Andere Datei wählen</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>'); }
    function sag(t) { var h = $("#rfstand"); if (h) h.textContent = t; else sheet('<h2 id="rfstand" role="status">' + t + '</h2><p>Das passiert auf deinem Gerät.</p><button class="btn soft" data-a="rf-abbruch">Abbrechen</button>'); }
    if (f.size > RP_MAX.bytes) { schief("Die Datei ist größer als 60 MB."); return; } sag("PDF wird gelesen …");
    lauf.uhr = setTimeout(function () { schief("Das Lesen dauert zu lange."); }, RP_MAX.ms);
    var basis = new URL(PDF_ORDNER, document.baseURI).href;
    Promise.all([import(basis + "pdf.js"), f.arrayBuffer()]).then(function (x) {
      if (!lebt()) return; var J = x[0]; J.GlobalWorkerOptions.workerSrc = basis + "werk.js";
      lauf.lade = J.getDocument({ data: new Uint8Array(x[1]), verbosity: 0, isEvalSupported: false, enableXfa: false, disableFontFace: true, useSystemFonts: true, useWorkerFetch: false, disableAutoFetch: true, disableStream: true, useWasm: false, stopAtErrors: false });
      return lauf.lade.promise.then(function (d) {
        if (!lebt()) return; dok = d; var n = Math.min(d.numPages, RP_MAX.seiten);
        function seite(i) {
          if (!lebt()) return; if (i > n) return fertig(); if (n > 1) sag("Seite " + i + " von " + n + " wird gelesen …");
          return d.getPage(i).then(function (p) { return p.getTextContent().then(function (c) { S.push({ items: c.items, view: p.view }); p.cleanup(); }); }).catch(function () { S.push({ items: [], view: [0, 0, 1, 1] }); }).then(function () { return seite(i + 1); });
        }
        return seite(1);
      });
    }).catch(function (e) { schief(e && e.name === "PasswordException" ? "Diese PDF ist mit einem Passwort geschützt. Speichere sie ohne Passwort und wähle sie noch einmal." : e && /Invalid|Missing/.test(e.name || "") ? "Das ist keine lesbare PDF." : navigator.onLine ? "Die PDF lässt sich nicht lesen." : "Für das erste Mal braucht die App kurz Internet."); });
    function bild(nr, breit) { // eine Seite als Bild, weißer Grund
      return dok.getPage(nr).then(function (p) { var v = p.getViewport({ scale: 1 }), k = breit / Math.max(v.width, v.height), w = p.getViewport({ scale: k }), c = document.createElement("canvas"); c.width = Math.round(w.width); c.height = Math.round(w.height); var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
        return p.render({ canvasContext: x, canvas: c, viewport: w }).promise.then(function () { p.cleanup(); return c; }); });
    }
    function bilder(seiten, breit) { var l = []; return seiten.slice(0, RF_MAX).reduce(function (v, nr) { return v.then(function () { return lebt() ? bild(nr, breit || 1400).then(function (c) { l.push(c.toDataURL("image/jpeg", breit ? 0.6 : 0.7)); c.width = c.height = 1; }, function () { /* ohne Bild geht es auch */ }) : null; }); }, Promise.resolve()).then(function () { return l; }); }
    function fertig() {
      var o = window.RezeptPdfKern.lesen(S);
      if (!o.rezepte.length && o.leer.length) { // eingescannt: Seiten als Bild an die Texterkennung
        sag("Eingescannte Seite wird vorbereitet …"); var l = [];
        return o.leer.slice(0, RF_MAX).reduce(function (v, nr) { return v.then(function () { return lebt() ? bild(nr, 2600).then(function (c) { return new Promise(function (r) { c.toBlob(function (b) { c.width = c.height = 1; if (b) l.push(b); r(); }, "image/png"); }); }) : null; }); }, Promise.resolve()).then(function () { if (!lebt()) return; rpStopp(); rfLesen(l, false, true); });
      }
      if (!o.rezepte.length) { schief("In dieser PDF steht kein Rezept, das die App erkennt. Kopiere den Text und füge ihn unter „Oder selbst schreiben“ ein.", "Kein Rezept gefunden"); return; }
      if (o.rezepte.length === 1) return bilder(o.rezepte[0].seiten).then(function (b) { if (!lebt()) return; rpStopp(); rfErgebnis(o.rezepte[0], b, null, true); });
      clearTimeout(lauf.uhr); lauf.r = o.rezepte; lauf.bilder = bilder; // offen lassen: Die Bilder entstehen erst für die Auswahl
      sheet('<h2>' + o.rezepte.length + ' Rezepte gefunden</h2><p class="small muted">Welche willst du behalten?</p>' + (o.rezepte.length > 5 ? '<button class="btn soft" data-a="rp-alle">Alle abwählen</button>' : '') + '<div class="group">' + o.rezepte.map(function (r, i) { return '<label class="row checkrow"><input type="checkbox" class="rpw" data-k="' + i + '" checked><span class="main"><span class="title">' + esc(r.titel || "Rezept " + (i + 1)) + '</span><span class="sub">Seite ' + r.seiten[0] + ' · ' + r.zutaten.filter(function (x) { return !x.gruppe; }).length + ' Zutaten</span></span></label>'; }).join("") + '</div><div class="rpfuss"><button class="btn accent" data-a="rp-ok">Auswahl speichern</button><button class="btn soft" data-a="rf-abbruch">Abbrechen</button></div>');
    }
  }
  function rpAlle(k) { var l = Array.prototype.slice.call(document.querySelectorAll(".rpw")), an = k.textContent === "Alle auswählen"; l.forEach(function (x) { x.checked = an; }); k.textContent = an ? "Alle abwählen" : "Alle auswählen"; }
  function rpAuswahl() {
    var a = UI.rp; if (!a || !a.r) return; var l = Array.prototype.filter.call(document.querySelectorAll(".rpw"), function (x) { return x.checked; }).map(function (x) { return a.r[+x.dataset.k]; }), n = 0; if (!l.length) { toast("Wähle mindestens ein Rezept"); return; }
    sheet('<h2 id="rfstand" role="status">Wird gespeichert …</h2><button class="btn soft" data-a="rf-abbruch">Abbrechen</button>');
    l.reduce(function (v, r, i) { return v.then(function () { return UI.rp === a ? a.bilder(r.seiten.slice(0, 2), l.length > 12 ? 1000 : 0).then(function (b) { if (UI.rp !== a) return; var h = $("#rfstand"); if (h) h.textContent = "Rezept " + (i + 1) + " von " + l.length; if (rfAblegen({ bilder: b, titel: r.titel || "Rezept " + (i + 1), portionen: r.portionen, zeit: r.zeit, tipp: r.tipp, zutaten: r.zutaten.map(function (x) { return x.t; }), schritte: r.schritte }).neu) n++; }) : null; }); }, Promise.resolve()).then(function () {
      var ganz = UI.rp === a; if (n) { save("fotos"); save("recipes"); } if (!ganz) { if (n) { render(); toast(n + (n === 1 ? " Rezept" : " Rezepte") + " gespeichert, der Rest nicht"); } return; } // abgebrochen: Fertiges bleibt
      rpStopp(); UI.tab = "rezepte"; UI.detail = null; closeSheet(); render(); window.scrollTo(0, 0); toast(n ? n + (n === 1 ? " Rezept" : " Rezepte") + " gespeichert" : "Diese Rezepte sind schon in der Kombüse");
    });
  }
