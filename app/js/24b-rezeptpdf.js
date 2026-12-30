  // ------------------------------------------------------------------ Rezept aus einer PDF (Jakob, 30.12.2026)
  // pdf.js (Apache-2.0, app/pdf, erst beim Auswählen geladen) → kern/rezept-pdf-kern.js → dasselbe Prüfbild wie beim Foto. Eingescannte Seiten gehen als Bild an rfLesen. Nichts wird verschickt.
  // Jede Datei läuft im eigenen Hintergrundprogramm mit gesperrtem Netz; Abbrechen, Wegwischen und die Uhr beenden es sofort, auch wenn es hängt.
  var PDF_ORDNER = "pdf/6.5.438/", RP_MAX = { bytes: 60e6, seiten: 150, ms: 40000, bild: 15000, punkte: 50e6 };
  function rpStopp() {
    var a = UI.rp; UI.rp = null; if (!a) return; clearTimeout(a.uhr); (a.lade || []).forEach(function (l) { try { l.destroy().catch(function () { /* schon zu */ }); } catch (e) { /* schon zu */ } });
    if (a.werk) a.werk.terminate(); if (a.blatt) a.blatt.width = a.blatt.height = 1; a.werk = a.blatt = null;
  }
  function rfHalt() { rpStopp(); UI.rfLauf = 0; if (UI.rfWorker) { UI.rfWorker.terminate(); UI.rfWorker = null; } }
  function rfWacht() { UI.beiZu = function () { if (!$("#rfstand") && !$(".rpw")) rfHalt(); }; } // Fenster weggewischt: Lesen hört auf und kein Fenster springt später auf
  /** Gewählte, eingefügte oder abgelegte Dateien: Was es ist, sagt der Anfang der Datei, nicht der Name */
  function rfWahl(l, dazu) {
    var marke = UI.rfWahl = {}; return Promise.all(l.slice(0, 20).map(function (f) {
      return f.slice(0, 1024).arrayBuffer().then(function (b) { return String.fromCharCode.apply(null, new Uint8Array(b)); }, function () { return ""; }).then(function (k) { return /%PDF-/.test(k) || !/^(\xff\xd8\xff|\x89PNG|GIF8|RIFF|BM|....ftyp)/.test(k) && (f.type === "application/pdf" || /\.pdf$/i.test(f.name || "")); });
    })).then(function (x) {
      if (UI.rfWahl !== marke) return; var pdf = l.filter(function (f, i) { return x[i]; }), foto = l.filter(function (f, i) { return i < 20 && !x[i]; });
      rfHalt(); if (!dazu) UI.rf = null; if (pdf.length) rpLesen(pdf, dazu, foto); else if (foto.length) rfLesen(foto, dazu);
    });
  }
  function rpLesen(dateien, dazu, fotos) {
    var lauf = UI.rp = { lade: [] }, alt = dazu ? UI.rf : null, D = [], fehler = [], offen = false, J = null, seiten = 0, gekuerzt = false;
    function lebt() { if (UI.rp !== lauf) return false; if (offen && !$("#rfstand") && !$(".rpw")) { rpStopp(); return false; } return true; }
    function schief(t, was) { if (!lebt()) return; rpStopp(); sheet('<h2>' + (was || 'Das hat nicht geklappt') + '</h2><p>' + esc(t) + '</p><button class="btn accent" data-a="' + (alt ? 'rf-dazu' : 'rf-start') + '">Andere Datei wählen</button>' + (alt ? '<button class="btn soft" data-a="rf-pruefen">Zurück zum Rezept</button>' : '') + '<button class="btn soft" data-a="close-sheet">Abbrechen</button>'); }
    function sag(t) { if (!lebt()) return; var h = $("#rfstand"); if (h) h.textContent = t; else { sheet('<div class="lade">' + dornLade("rf") + '<h2 id="rfstand" role="status">' + t + '</h2><p>Das passiert auf deinem Gerät.</p></div><button class="btn soft" data-a="rf-abbruch">Abbrechen</button>'); rfWacht(); } offen = true; takt(); }
    function takt() { clearTimeout(lauf.uhr); lauf.uhr = setTimeout(function () { schief("Das Lesen dauert zu lange."); }, RP_MAX.ms); } // Uhr je Schritt, nicht für alles: 150 Seiten dürfen dauern
    function grund(e) { return e && e.name === "PasswordException" ? "Diese PDF ist mit einem Passwort geschützt. Speichere sie ohne Passwort und wähle sie noch einmal." : e && /Invalid|Missing/.test(e.name || "") ? "Das ist keine lesbare PDF." : e && e.netz && !navigator.onLine ? "Für das erste Mal braucht die App kurz Internet." : "Die PDF lässt sich nicht lesen."; }
    if (dateien.every(function (f) { return !f.size; })) { schief("Die Datei ist leer."); return; }
    if (dateien.reduce(function (n, f) { return n + f.size; }, 0) > RP_MAX.bytes) { schief(dateien.length > 1 ? "Zusammen sind die Dateien größer als 60 MB." : "Die Datei ist größer als 60 MB."); return; }
    sag("PDF wird gelesen …"); var basis = new URL(PDF_ORDNER, document.baseURI).href;
    // Eigener Worker statt workerSrc: sonst lädt pdf.js ihn bei einem Fehler in die Seite selbst, und werk-schutz.js würde dort Speicher und Netz der App sperren
    var fuerNetz = function (e) { if (lebt()) schief(grund({ netz: 1, e: e })); };
    import(basis + "pdf.js").then(function (m) {
      if (!lebt()) return; J = m; lauf.werk = new Worker(basis + "werk.js", { type: "module" }); lauf.werk.onerror = function (e) { if (e.preventDefault) e.preventDefault(); fuerNetz(e); }; lauf.port = new J.PDFWorker({ port: lauf.werk, verbosity: 0 });
      return dateien.reduce(function (v, f) { return v.then(function () { return lebt() ? datei(f).catch(function (e) { fehler.push(e); }) : null; }); }, Promise.resolve()).then(function () { if (!lebt()) return; if (!D.length) { schief(grund(fehler[0])); return; } return fertig(); }).catch(function (e) { schief(grund(e)); });
    }, fuerNetz);
    function datei(f) {
      return f.arrayBuffer().then(function (b) {
        if (!lebt()) return; var l = J.getDocument({ data: new Uint8Array(b), worker: lauf.port, verbosity: 0, isEvalSupported: false, enableXfa: false, disableFontFace: true, useSystemFonts: true, useWorkerFetch: false, disableAutoFetch: true, disableStream: true, useWasm: false, stopAtErrors: false, maxImageSize: RP_MAX.punkte, canvasMaxAreaInBytes: 64e6 }); lauf.lade.push(l);
        return l.promise.then(function (d) {
          if (!lebt()) return; var n = Math.min(d.numPages, RP_MAX.seiten - seiten), S = []; seiten += n; if (n < d.numPages) gekuerzt = true; if (n < 1) return;
          function seite(i) {
            if (!lebt() || i > n) return; sag(n > 1 ? "Seite " + i + " von " + n + " wird gelesen …" : "PDF wird gelesen …");
            return d.getPage(i).then(function (p) { return p.getTextContent().then(function (c) { S.push(aufrecht(p, c.items)); p.cleanup(); }); }).catch(function () { S.push({ items: [], view: [0, 0, 1, 1] }); }).then(function () { return seite(i + 1); });
          }
          return Promise.resolve(seite(1)).then(function () { D.push({ d: d, S: S }); });
        });
      });
    }
    function aufrecht(p, items) { // gedrehte Seite (/Rotate): Schrift so hinlegen, wie man sie sieht
      if (!(p.rotate % 360)) return { items: items, view: p.view }; var v = p.getViewport({ scale: 1 }), m = v.transform, H = v.height;
      return { view: [0, 0, v.width, H], items: items.map(function (i) { var t = i.transform; if (!t) return i; var q = J.Util.transform(m, t); return { str: i.str, width: i.width, transform: [q[0], -q[1], q[2], -q[3], q[4], H - q[5]] }; }) };
    }
    /** Seiten nacheinander malen, sehr hohe in Stücken. jedes(Leinwand) höchstens „max“ mal; leere Bilder zählen nicht (weiß, oder ein Bildformat, das hier fehlt) */
    function male(d, l, max, breit, jedes) {
      var da = 0, aus = false; function blatt(p, k, T) {
        var v = p.getViewport({ scale: 1 }), h = v.height / T, m = Math.min(Math.max(breit / Math.max(v.width, h), T > 1 ? Math.min(breit / 2 / v.width, 5000 / h) : 0), 20), c = lauf.blatt = document.createElement("canvas"); c.width = Math.max(1, Math.round(v.width * m)); c.height = Math.max(1, Math.round(h * m)); takt();
        var x = c.getContext("2d", { willReadFrequently: true }), zu = null, r; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); r = p.render({ canvasContext: x, canvas: c, viewport: p.getViewport({ scale: m, offsetY: -k * c.height }) });
        return Promise.race([r.promise, new Promise(function (_, nein) { zu = setTimeout(function () { aus = true; r.cancel(); nein(new Error("zu lange")); }, RP_MAX.bild); })]).then(function () { if (!lebt() || rpLeer(c)) return; da++; return jedes(c); }).catch(function () { /* ohne Bild geht es auch */ }).then(function () { clearTimeout(zu); c.width = c.height = 1; });
      }
      return l.slice(0, 12).reduce(function (w, nr) { return w.then(function () {
        if (!lebt() || aus || da >= max) return; return d.getPage(nr).then(function (p) { var v = p.getViewport({ scale: 1 }), T = v.height > 2.2 * v.width ? Math.min(max, Math.ceil(v.height / v.width / 1.5)) : 1, k = 0; function stueck() { if (k >= T || aus || da >= max || !lebt()) return; return blatt(p, k++, T).then(stueck); } return Promise.resolve(stueck()).then(function () { p.cleanup(); }); }).catch(function () { /* Seite kaputt */ });
      }); }, Promise.resolve());
    }
    function bilder(r, max, breit) { var l = []; return male(r.d, r.seiten, max || RF_MAX, breit || 1400, function (c) { l.push(c.toDataURL("image/jpeg", breit ? 0.6 : 0.7)); }).then(function () { return l; }); }
    function scans(d, l) { // Seiten als Bild für die Texterkennung; quer eingescannte aufrecht drehen
      sag("Eingescannte Seite wird vorbereitet …"); var out = []; return male(d, l, RF_MAX + 1, 2600, function (c) { return new Promise(function (r) { var q = rpQuer(c) ? rfDrehen(c, 1) : c; q.toBlob(function (b) { if (q !== c) q.width = q.height = 1; if (b) out.push(b); r(); }, "image/png"); }); }).then(function () { return out; });
    }
    function hinweis() { var t = fehler.length ? (fehler.length === 1 ? "Eine Datei ließ" : fehler.length + " Dateien ließen") + " sich nicht lesen" : gekuerzt ? "Nur die ersten " + RP_MAX.seiten + " Seiten" : ""; if (t) setTimeout(function () { toast(t); }, 300); }
    function fertig() {
      var R = [], K = window.RezeptPdfKern; D.forEach(function (x) { x.o = K.unleserlich(x.S) ? { rezepte: [], leer: x.S.map(function (_, i) { return i + 1; }), salat: true } : K.lesen(x.S); x.o.rezepte.forEach(function (r) { r.d = x.d; R.push(r); }); });
      if (!R.length) { // eingescannt, Zeichensalat oder die Zutaten stecken in einem Bild: Seiten als Bild an die Texterkennung
        var x = D.filter(function (x) { return x.o.leer.length || x.o.halb; })[0], kein = function () { schief("In dieser PDF steht kein Rezept, das die App erkennt. Kopiere den Text und füge ihn unter „Oder selbst schreiben“ ein.", "Kein Rezept gefunden"); };
        if (!x) return kein(); if (D.length > 1) fehler = D.slice(1);
        return scans(x.d, x.o.halb ? x.S.map(function (_, i) { return i + 1; }) : x.o.leer).then(function (l) { if (!lebt()) return; if (!l.length) { if (x.o.leer.length < x.S.length && !x.o.halb) return kein(); schief("Die Seiten sind leer, oder die App kann das Bild darin nicht öffnen. Mach ein Bildschirmfoto davon und wähle das aus."); return; } if (D.length > 1) setTimeout(function () { toast("Eingescannte PDFs bitte einzeln wählen"); }, 300); rpStopp(); rfLesen(l.concat(fotos || []), dazu, true); });
      }
      if (R.length === 1 || alt) return bilder(R[0]).then(function (b) {
        if (!lebt()) return; var x = D.filter(function (x) { return x.d === R[0].d; })[0];
        return (!R[0].schritte.length && x.o.leer.length ? scans(x.d, x.o.leer) : Promise.resolve([])).then(function (l) { if (!lebt()) return; rpStopp(); if (R.length > 1) toast("Nur das erste Rezept kam dazu"); else hinweis(); rfErgebnis(R[0], b, alt, true); l = l.concat(fotos || []); if (l.length) { if (UI.rf.bilder.length < RF_MAX) rfLesen(l, true, true); else toast("Mehr als " + RF_MAX + " Seiten passen nicht in ein Rezept"); } });
      });
      clearTimeout(lauf.uhr); lauf.r = R; lauf.bilder = bilder; // offen lassen: Die Bilder entstehen erst für die Auswahl
      sheet('<h2>' + R.length + ' Rezepte gefunden</h2><p class="small muted">Welche willst du behalten?</p>' + (R.length > 5 ? '<button class="btn soft" data-a="rp-alle">Alle abwählen</button>' : '') + '<div class="group">' + R.map(function (r, i) { return '<label class="row checkrow"><input type="checkbox" class="rpw" data-k="' + i + '" checked><span class="main"><span class="title">' + esc(r.titel || "Rezept " + (i + 1)) + '</span><span class="sub">Seite ' + r.seiten[0] + ' · ' + r.zutaten.filter(function (x) { return !x.gruppe; }).length + ' Zutaten</span></span></label>'; }).join("") + '</div><div class="rpfuss"><button class="btn accent" data-a="rp-ok">Auswahl speichern</button><button class="btn soft" data-a="rf-abbruch">Abbrechen</button></div>'); rfWacht();
      if ((fotos || []).length) setTimeout(function () { toast("Fotos bitte einzeln wählen"); }, 300); else hinweis();
    }
  }
  function rpGrau(c) { var m = Math.min(1, 400 / Math.max(c.width, c.height)), w = Math.max(1, Math.round(c.width * m)), h = Math.max(1, Math.round(c.height * m)), k = bonLeinwand(c, 0, 0, c.width, c.height, w, h), g = bonGrau(k.getContext("2d").getImageData(0, 0, w, h).data, w * h); k.width = k.height = 1; return { g: g, w: w, h: h }; }
  function rpLeer(c) { var g = rpGrau(c).g, lo = 255, hi = 0; for (var i = 0; i < g.length; i++) { if (g[i] < lo) lo = g[i]; if (g[i] > hi) hi = g[i]; } return hi - lo < 12; }
  function rpQuer(c) { // Zeilen laufen senkrecht: Hell und Dunkel wechseln quer öfter als von oben nach unten
    var b = rpGrau(c), Z = new Float64Array(b.h), Q = new Float64Array(b.w), x, y; for (y = 0; y < b.h; y++) for (x = 0; x < b.w; x++) { var v = b.g[y * b.w + x]; Z[y] += v / b.w; Q[x] += v / b.h; }
    var unruhe = function (P) { var s = 0; for (var i = 1; i < P.length; i++) s += Math.pow(P[i] - P[i - 1], 2); return s / P.length; }; return unruhe(Q) > 2 * unruhe(Z);
  }
  function rfDrehen(b, viertel) { var w = b.naturalWidth || b.width, h = b.naturalHeight || b.height, c = document.createElement("canvas"), quer = viertel % 2; c.width = c.naturalWidth = quer ? h : w; c.height = c.naturalHeight = quer ? w : h; var x = c.getContext("2d"); x.translate(c.width / 2, c.height / 2); x.rotate(viertel * Math.PI / 2); x.drawImage(b, -w / 2, -h / 2); return c; }
  // Datei einfügen oder ablegen (iPad, Rechner) auf der Seite „Hinzufügen“
  function rfDateien(ev, d) { var l = Array.prototype.filter.call(d && d.files || [], function (f) { return /^image\/|^application\/pdf$/.test(f.type) || /\.pdf$/i.test(f.name); }); if (!$(".neuwahl") || $("#layer .sheet") || !l.length) return; ev.preventDefault(); rfWahl(l); }
  document.addEventListener("paste", function (ev) { var d = ev.clipboardData; if (d && !d.getData("text/plain")) rfDateien(ev, d); });
  document.addEventListener("dragover", function (ev) { if (Array.prototype.indexOf.call(ev.dataTransfer && ev.dataTransfer.types || [], "Files") >= 0) ev.preventDefault(); }); // sonst öffnet der Browser die Datei anstelle der App
  document.addEventListener("drop", function (ev) { var d = ev.dataTransfer; if (!d || !d.files || !d.files.length) return; ev.preventDefault(); rfDateien(ev, d); });
  function rpAlle(k) { var an = k.textContent === "Alle auswählen"; Array.prototype.forEach.call(document.querySelectorAll(".rpw"), function (x) { x.checked = an; }); k.textContent = an ? "Alle abwählen" : "Alle auswählen"; }
  function rpAuswahl() {
    var a = UI.rp; if (!a || !a.r) return; var l = Array.prototype.filter.call(document.querySelectorAll(".rpw"), function (x) { return x.checked; }).map(function (x) { return a.r[+x.dataset.k]; }), n = 0; if (!l.length) { toast("Wähle mindestens ein Rezept"); return; }
    sheet('<div class="lade">' + dornLade("rf", 4000) + '<h2 id="rfstand" data-lauf="speichern" role="status">Wird gespeichert …</h2></div><button class="btn soft" data-a="rp-halt">Abbrechen</button>'); var fenster = function () { return $('#rfstand[data-lauf="speichern"]'); };
    l.reduce(function (v, r, i) { return v.then(function () { if (a.halt) return; return (UI.rp === a ? a.bilder(r, 2, l.length > 12 ? 1000 : 0) : Promise.resolve([])).then(function (b) { if (a.halt) return; var h = fenster(); if (h) h.textContent = "Rezept " + (i + 1) + " von " + l.length; if (rfAblegen({ bilder: b, titel: r.titel || "Rezept " + (i + 1), portionen: r.portionen, zeit: r.zeit, tipp: r.tipp, zutaten: r.zutaten.map(function (x) { return x.t; }), schritte: r.schritte }).neu) n++; }).catch(function () { /* die anderen trotzdem */ }); }); }, Promise.resolve()).then(function () {
      if (UI.rp === a) rpStopp(); save("fotos"); save("recipes"); if (fenster()) { UI.tab = "rezepte"; UI.detail = null; closeSheet(); render(); window.scrollTo(0, 0); } else if (!$("#layer .sheet")) render(); // weggewischt: speichert trotzdem zu Ende, ohne dich wegzuholen
      toast(a.halt ? n + (n === 1 ? " Rezept" : " Rezepte") + " gespeichert, der Rest nicht" : n ? n + (n === 1 ? " Rezept" : " Rezepte") + " gespeichert" : "Diese Rezepte sind schon in der Kombüse");
    });
  }
