  // ------------------------------------------------------------------ Prospekt als PDF einlesen (Jakob, 27.12.2026: „Infos von REWE: Programm als PDF herunterladen und einlesen“). Nur in der Test-App.
  // Lesen: pdf.js (Apache-2.0, app/pdf, erst beim Auswählen geladen) → kern/prospekt-pdf-kern.js. Die Datei bleibt auf dem Gerät und wird nicht gespeichert.
  var PDF_MAX = { bytes: 120e6, seiten: 80, ms: 180000 };
  function tagDe(t) { return +t.slice(8) + "." + +t.slice(5, 7) + "."; }
  function angebotZeile(x) { return '<div class="row"><span class="main"><span class="title">' + esc(PK.ladenName(x.l)) + ' · ' + eur(x.c) + '</span><span class="sub">' + esc([x.n, packText(x), x.lose ? "" : grundText(x), (x.ab ? "ab " + tagDe(x.ab) + " " : "") + "bis " + tagDe(x.bis)].filter(Boolean).join(" · ")) + '</span></span><button class="ibtn" data-a="spar-an-weg" data-x="' + esc(JSON.stringify([x.l, x.k, x.n, x.c])) + '" aria-label="Angebot ' + esc(x.n) + ' löschen">' + ic("x") + '</button></div>'; }
  SPAR_SEITEN.prospekt = function () {
    return sparKopf("Prospekt einlesen", "start", "", erklaer("So geht es", '<p>Lade den Prospekt deines Ladens als PDF auf dein Handy, zum Beispiel von der Internetseite des Ladens. Wähle ihn dann hier aus.</p><p>Die App liest den Text der PDF. Seiten, die nur aus Bildern bestehen, kann sie nicht lesen. Kartenpreise lässt sie weg.</p><p>Die Datei bleibt auf deinem Gerät und wird danach vergessen. Angebote verschwinden, wenn sie abgelaufen sind.</p>')) +
      '<p>Die App sucht Zutaten und Preise heraus. Du prüfst, dann werden sie gemerkt.</p><label class="btn accent" for="sp-pdf">' + ic("file") + 'PDF auswählen</label><input type="file" id="sp-pdf" class="sr" accept="application/pdf,.pdf">';
  };
  SPAR_SEITEN.prospektlauf = function () { return sparKopf("Prospekt einlesen") + '<div class="lade">' + dornLade("prospekt") + '<p id="sp-lauf" role="status">Einen Moment …</p></div><button class="btn soft" data-a="spar-pdf-stopp">Abbrechen</button>'; };
  SPAR_SEITEN.prospektda = function (d) {
    var l = d.l, sicher = l.filter(function (x) { return x.ok; }), rest = l.filter(function (x) { return !x.ok; });
    function liste(t) { return '<div class="group">' + t.map(function (x) { return '<label class="row checkrow"><input type="checkbox" data-pro="' + l.indexOf(x) + '"' + (x.an ? ' checked' : '') + '><span class="main"><span class="title">' + esc(x.p.n) + '</span><span class="sub">' + esc([V.anzeige(x.p.k, ""), packText(x.p), "Seite " + x.s].join(" · ")) + '</span></span><b class="num">' + eur(x.p.c) + '</b></label>'; }).join("") + '</div>'; }
    if (!l.length) return sparKopf("Nichts gefunden", "prospekt") + '<p>' + (d.text ? 'Die App hat keinen Preis sicher einer Zutat zugeordnet.' : 'Diese PDF besteht nur aus Bildern. Die App kann sie nicht lesen.') + '</p>';
    return sparKopf(l.length + (l.length === 1 ? " Angebot" : " Angebote"), "prospekt") + '<p class="small muted">' + esc(d.gelesen + (d.gelesen === 1 ? " Seite" : " Seiten") + " gelesen" + (d.seiten > d.gelesen ? " von " + d.seiten : "") + ". Es fehlt sicher etwas: Was nicht eindeutig ist, lässt die App weg.") + '</p>' + ladenFeld("sp-l", true) +
      '<div class="field"><label for="sp-bis">Gültig bis</label><input class="input" type="date" id="sp-bis" value="' + esc(d.bis || "") + '"></div>' +
      (sicher.length ? '<div class="sec-head"><h2>Nachgerechnet</h2></div><p class="small muted">Preis, Menge und Grundpreis passen zusammen.</p>' + liste(sicher) : '') + (rest.length ? '<div class="sec-head"><h2>Bitte prüfen</h2></div><p class="small muted">Nur nach der Lage auf der Seite zugeordnet.</p>' + liste(rest) : '') + '<button class="btn accent" data-a="spar-pdf-ok">Merken</button>';
  };
  SPAR_SEITEN.angebote = function () { var l = (PK.pruefen(S.preise).o || []).sort(function (a, b) { return a.bis < b.bis ? -1 : a.bis > b.bis ? 1 : a.n.localeCompare(b.n, "de"); }); return sparKopf("Angebote", "start") + (l.length ? '<div class="group">' + l.map(angebotZeile).join("") + '</div><button class="btn ghost" data-a="spar-an-alle">Alle Angebote löschen</button>' : '<p class="muted">Gerade keine.</p>'); };
  // Laden am Text erkennen: nur wenn genau ein Name klar vorn liegt, sonst fragt die App
  function prospektLaden(t) { var z = {}; Object.keys(PK.NAMEN).forEach(function (k) { var id = SK.ladenId(k), n = PK.NAMEN[k].toLowerCase().replace(/[^a-zäöüß ]/g, ""); if (n.length < 4 && !/^(hit|dm)$/.test(n) || /^(hit|dm|basic|netto|globus)$/.test(n)) return; z[id] = t.toLowerCase().split(new RegExp("(?:^|[^a-zäöüß])" + n + "(?![a-zäöüß])")).length - 1; }); var l = Object.keys(z).filter(function (k) { return z[k]; }).sort(function (a, b) { return z[b] - z[a]; }); return l.length && (l.length === 1 || z[l[0]] >= 3 * z[l[1]]) ? l[0] : ""; }
  function prospektStopp() { var a = UI.pdf; UI.pdf = null; if (a) { clearTimeout(a.uhr); if (a.lade) try { a.lade.destroy(); } catch (e) { /* egal */ } if (a.w) a.w.terminate(); } }
  function prospektLesen(f) {
    prospektStopp(); if (f.size > PDF_MAX.bytes) { toast("Die Datei ist zu groß"); return; } var lauf = UI.pdf = {}, roh = [], text = "", zeiten = {}, gelesen = 0, hatText = false;
    function lebt() { return UI.pdf === lauf; } function schief(t) { if (!lebt()) return; prospektStopp(); if ($("#sparblatt")) sparSheet("prospekt"); toast(t); }
    function sag(t) { var e = $("#sp-lauf"); if (e) e.textContent = t; else if (!$("#sparblatt")) prospektStopp(); } sparSheet("prospektlauf"); lauf.uhr = setTimeout(function () { schief("Das Lesen dauert zu lange"); }, PDF_MAX.ms);
    var basis = new URL(PDF_ORDNER, document.baseURI).href; // erst jetzt wird die Bibliothek geladen
    Promise.all([import(basis + "pdf.js"), f.arrayBuffer()]).then(function (x) {
      if (!lebt()) return; var J = x[0]; J.GlobalWorkerOptions.workerSrc = basis + "werk.js"; lauf.lade = J.getDocument({ data: new Uint8Array(x[1]), verbosity: 0, isEvalSupported: false, enableXfa: false, disableFontFace: true, useSystemFonts: false, useWorkerFetch: false, disableAutoFetch: true, disableStream: true, useWasm: false, stopAtErrors: false });
      return lauf.lade.promise.then(function (d) {
        if (!lebt()) return; var n = Math.min(d.numPages, PDF_MAX.seiten);
        function seite(i) {
          if (!lebt()) return; if (i > n) { prospektFertig(d.numPages); return; } sag("Seite " + i + " von " + n); dornStand("prospekt", (i - 1) / n);
          return d.getPage(i).then(function (p) { return p.getTextContent().then(function (c) { var r = window.ProspektPdfKern.lesen(c.items, p.view, { heute: new Date() }); gelesen++; hatText = hatText || r.text; text += c.items.map(function (y) { return y.str; }).join(" ").slice(0, 20000) + "\n"; if (r.von && r.bis) { var k = r.von + "|" + r.bis; zeiten[k] = (zeiten[k] || 0) + 1; } r.angebote.forEach(function (a) { roh.push({ a: a, s: i }); }); p.cleanup(); }); }, function () { /* kaputte Seite auslassen */ }).then(function () { return seite(i + 1); });
        }
        return seite(1);
      });
    }).catch(function (e) { schief(e && e.name === "PasswordException" ? "Diese PDF ist mit einem Passwort geschützt" : e && /Invalid|Missing/.test(e.name || "") ? "Das ist keine lesbare PDF" : navigator.onLine ? "Die PDF lässt sich nicht lesen" : "Für das erste Mal braucht die App kurz Internet"); });
    function prospektFertig(seiten) {
      var heute = new Date(), h = heute.getFullYear() + "-" + ("0" + (heute.getMonth() + 1)).slice(-2) + "-" + ("0" + heute.getDate()).slice(-2), z = Object.keys(zeiten).sort(function (a, b) { return zeiten[b] - zeiten[a]; })[0], von = z ? z.split("|")[0] : "", bis = z ? z.split("|")[1] : "", da = {}, l = [];
      roh.forEach(function (r) {
        var a = r.a; if (a.karte || !a.packung || a.mehrkauf) return; var n = (a.marke && a.name.toLowerCase().indexOf(a.marke.toLowerCase()) === -1 ? a.marke + " " : "") + a.name, k = zutatKey(a.name) || zutatKey(n); if (!k || PK.fertigware(n, k + " " + V.anzeige(k, ""))) return;
        var t = window.AngeboteKern.passt(k, { name: a.name, marke: a.marke, packung: a.packung }).passt; if (t === "nein") return;
        var p = Object.assign({ l: "", k: k, n: n.slice(0, 80), c: a.preisCent }, a.packung); if (a.von && a.bis && a.bis !== bis) { p.ab = a.von; p.bis = a.bis; } if (p.bis && p.bis < h) return; var g = p.k + "|" + p.n + "|" + p.c; if (da[g]) return; da[g] = 1; var ok = a.sicherheit === "geprueft" && t === "ja"; l.push({ p: p, s: r.s, ok: ok, an: ok });
      });
      prospektStopp(); if (!$("#sparblatt")) return; UI.sparPdf = { l: l.slice(0, 400), gelesen: gelesen, seiten: seiten, von: von, bis: bis, text: hatText }; sparSheet("prospektda", UI.sparPdf); var w = $("#sp-l"); if (w && l.length) w.value = prospektLaden(text);
    }
  }
  function prospektKlick(a, el) {
    if (a === "spar-pdf-stopp") { prospektStopp(); sparSheet("prospekt"); }
    else if (a === "spar-pdf-ok") {
      var d = UI.sparPdf, l = $("#sp-l").value, bis = $("#sp-bis").value; if (!d) return; if (!l) { toast("Bitte den Laden wählen"); return; } if (!bis) { toast("Bitte eintragen, bis wann der Prospekt gilt"); return; }
      var g = d.l.filter(function (y, i) { var h = $('#sparblatt [data-pro="' + i + '"]'); return h && h.checked; }).map(function (y) { return Object.assign({}, y.p, { l: l, ab: y.p.ab || d.von, bis: y.p.bis || bis }); }); if (!g.length) { toast("Kein Angebot ausgewählt"); return; }
      var alt = S.preise, neu = PK.angeboteMerken(alt, g), n = (neu.o || []).filter(function (x) { return g.some(function (y) { return y.l === x.l && y.n === x.n && y.c === x.c; }); }).length; if (!n) { toast("Dieser Prospekt ist abgelaufen oder gilt zu lange"); return; }
      S.preise = neu; save("preise"); UI.sparPdf = null; sparSheet("start"); render(); toastZurueck(n === 1 ? "1 Angebot gemerkt" : n + " Angebote gemerkt", function () { S.preise = alt; save("preise"); if ($("#sparblatt")) sparSheet("start"); render(); });
    }
    else if (a === "spar-an-weg" || a === "spar-an-alle") {
      var w = el.dataset.x ? JSON.parse(el.dataset.x) : null, v = S.preise, s = UI.spar, r = PK.pruefen(v); r.o = w ? (r.o || []).filter(function (y) { return !(y.l === w[0] && y.k === w[1] && y.n === w[2] && y.c === w[3]); }) : []; if (!r.o.length) delete r.o; S.preise = r; save("preise"); sparSheet(s.s, s.x); render();
      toastZurueck("Gelöscht", function () { S.preise = v; save("preise"); if ($("#sparblatt")) sparSheet(s.s, s.x); render(); });
    } else return false;
    return true;
  }
  document.addEventListener("change", function (ev) { var f = ev.target; if (f && f.id === "sp-pdf" && f.files && f.files[0] && fnAn("sparen")) prospektLesen(f.files[0]); });
