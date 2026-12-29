  // ------------------------------------------------------------------ Blätter (Dialoge)
  function sheet(html) {
    ebeneMerken(); UI.beiZu = null; // was beim Schließen ohne Knopf noch zu sagen ist, setzt das Fenster selbst
    $("#layer").innerHTML = '<div class="scrim" data-a="close-sheet"><span class="schleier" aria-hidden="true"></span><div class="sheet" role="dialog" aria-modal="true" tabindex="-1" data-stop="1">' + fensterKopf("close-sheet") + geraetWort(html) + '</div></div>';
    // Fokus auf den Dialog (für VoiceOver), nicht auf ein Eingabefeld: sonst öffnet sich die Tastatur von selbst
    var dlg = $("#layer .sheet"); if (dlg) try { dlg.focus({ preventScroll: true }); } catch (e) { /* egal */ }
    ebeneRein(); fensterZug(dlg);
  }
  // Auf dem iPad steht das Fenster fest in der Mitte: kein Verschieben mit dem Finger, dafür ein Knopf zum Schließen (Jakob, 29.12.2026)
  var FEST = window.matchMedia("(min-width: 700px) and (min-height: 500px)");
  function fensterKopf(a) { return '<span class="grab" aria-hidden="true"></span><button class="iconbtn fensterzu" data-a="' + a + '" aria-label="Schließen">' + ic("x") + '</button>'; }
  function closeSheet(sofort, schwung) { if (UI.laden && $("#layer .sheet")) { ladenMalen(true); return; } var bz = UI.beiZu; UI.beiZu = null; if (bz) setTimeout(bz, 350); ebeneWeg(sofort === true, schwung); if (UI.einwilligungSpaeter && einwilligungFehlt()) { UI.einwilligungSpaeter = false; setTimeout(ersterStart, 400); } }
  // Herunterziehen geht überall: im Fenster (sobald der Inhalt oben steht), am Griff immer, auf dem Abgedunkelten darüber,
  // im Kochmodus, in der Küche und bei den Einführungskarten (Jakob, 25.12.2026). Folgt dem Finger 1:1, auch mitten im Gleiten greifbar.
  // Zu ab einem Fünftel der Höhe (höchstens o.weg px) oder bei Schwung. o: flaeche = wo der Finger ansetzen darf, zu(v) = schließen
  function ziehbar(el, o) {
    if (!el) return; var z = null, sl = o.schleier, fl = o.flaeche || el, GRIFF = 44;
    var setzen = function (y) { el.style.transform = "translateY(" + y + "px)"; if (sl) { stopp(sl); sl.style.opacity = Math.max(0, 1 - y / z.h); } };
    var zurueck = function () { var y = hoeheJetzt(el), a = sl ? getComputedStyle(sl).opacity : 1; el.style.transform = ""; if (sl) sl.style.opacity = ""; if (y > 0 && !ruhig.matches) { lauf(el, { transform: "translateY(" + y + "px)" }, { transform: "translateY(0)" }, 300, KURVE.fenster); if (sl) lauf(sl, { opacity: a }, { opacity: 1 }, 300, KURVE.fenster); } };
    fl.addEventListener("touchstart", function (ev) {
      if (z || FEST.matches) return; var t = ev.touches[0], jetzt = hoeheJetzt(el); if (ev.touches.length !== 1 || o.darf && !o.darf()) return;
      var griff = !el.contains(ev.target) || t.clientY - el.getBoundingClientRect().top < GRIFF, feld = ev.target.closest("input, textarea, select");
      if (!griff && jetzt < 1) { // Inhalt steht nicht oben, eigener Rollbereich oder Regler: dort gehört der Finger dem Inhalt
        if (feld && (feld.type === "range" || feld.tagName === "TEXTAREA" && feld.scrollTop > 0)) return;
        for (var p = ev.target; p; p = p.parentElement) { if (p.scrollTop > 1 || p.dataset && p.dataset.ziehen === "nein") return; if (p === el) break; }
      }
      z = { id: t.identifier, x: t.clientX, y: t.clientY, von: jetzt, h: el.offsetHeight, l: tempoNeu(t.clientX, t.clientY), an: jetzt >= 1 }; if (z.an) { stopp(el); setzen(jetzt); }
    }, { passive: true });
    fl.addEventListener("touchmove", function (ev) {
      if (!z) return; var t = Array.prototype.filter.call(ev.touches, function (x) { return x.identifier === z.id; })[0]; if (!t) return; var dx = t.clientX - z.x, dy = t.clientY - z.y;
      if (!z.an) { if (dy <= 0 || Math.abs(dx) > dy) { if (Math.abs(dx) >= 4 || Math.abs(dy) >= 4) z = null; return; }
        if (ev.cancelable) ev.preventDefault(); // sofort, sonst übernimmt iOS das Scrollen und gibt den Finger nicht mehr her
        if (dy < 4) return; z.an = true; el.classList.add("zieht"); if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) document.activeElement.blur(); }
      if (ev.cancelable) ev.preventDefault(); tempoDazu(z.l, t.clientX, t.clientY); setzen(Math.max(0, z.von + dy));
    }, { passive: false });
    fl.addEventListener("touchend", function (ev) {
      if (!z || !Array.prototype.some.call(ev.changedTouches, function (x) { return x.identifier === z.id; })) return; var a = z; el.classList.remove("zieht"); if (!a.an) { z = null; return; }
      if (ev.cancelable) ev.preventDefault(); // kein Klick auf das, was unter dem Finger lag
      var y = hoeheJetzt(el), v = tempo(a.l, "y"); z = null;
      if (y > 8 && (v > .3 || (v > -.1 && y - a.von > 8 && y > Math.min(a.h * .2, o.weg || 110)))) { o.zu(v > .3 ? v : 0); if (el.isConnected && !el.closest("#layer-aus") && !o.selbst) zurueck(); } else zurueck();
    }, { passive: false });
    fl.addEventListener("touchcancel", function () { el.classList.remove("zieht"); if (z && z.an) zurueck(); z = null; }, { passive: true });
  }
  function fensterZug(sh) { if (sh) ziehbar(sh, { flaeche: sh.closest(".scrim"), schleier: $("#layer .schleier"), zu: function (v) { closeSheet(false, v); } }); }
  // „Ich & Haushalt“ = Menschen, Küche, Nährwerte und Design; Einstellungen = wie die App arbeitet, auch vom Profil aus erreichbar. Jede Option gibt es genau einmal (Jakob, Rundgang 25.12.2026).
  // Neue Option? Erst fragen: Ändert sie die Person oder die App? Dann in die passende Seite, nicht in die Übersicht.
  var EINSTELL = {
    aussehen: { t: "Aussehen", i: "bild", s: "Dein Design, hell oder dunkel, Rezepte ohne Foto", h: function () { var p = S.prefs; return designZeilen() +
      '<div class="field"><label>Darstellung</label><div class="seg" role="group" aria-label="Darstellung">' + [["system", "Automatisch"], ["hell", "Hell"], ["dunkel", "Dunkel"]].map(function (x) {
        return '<button data-a="pref-theme" data-v="' + x[0] + '" aria-pressed="' + (p.theme === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="field"><label class="mitinfo">Rezepte ohne Foto' + erklaer("Beispielbilder", '<p>Beispielbilder sind mit KI erstellt und erscheinen, wenn eines zum Gericht passt.</p>') + '</label><div class="seg" role="group" aria-label="Rezepte ohne Foto">' + [["bild", "Beispielbild"], ["farbe", "Farbfläche"], ["symbol", "Symbol"]].map(function (x) {
        return '<button data-a="pref-ohnefoto" data-v="' + x[0] + '" aria-pressed="' + ((p.ohneFoto || "bild") === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div></div>'; } },
    funktionen: { t: "Funktionen", i: "sparkle", s: "Bereiche und Helfer an oder aus", h: function () {
      return '<p class="small muted" style="padding-inline:4px">Was du ausschaltest, verschwindet aus der App.</p>' + '<div class="sec-head"><h2>Bereiche</h2></div>' + funktionsFelder("pref-funktion") + (fnAn("vorrat") ? '<div class="sec-head"><h2>Vorrat schneller füllen</h2></div>' + funktionsFelder("pref-funktion", FUNKTIONEN_EXTRA) : '') + (fnAn("einkauf") && FUNKTIONEN_SPAREN.length ? '<div class="sec-head"><h2>Im Einkauf</h2></div>' + funktionsFelder("pref-funktion", FUNKTIONEN_SPAREN) : '') + '<div class="sec-head"><h2>Im Rezept</h2></div>' + pruefRow() + sprEinstellung(); } },
    holen: { t: "Rezepte holen", i: "share", s: "Kurzbefehl, Instagram-Export, nicht Gespeichertes", h: function () { return (
      '<section class="sec"><div class="sec-head"><h2>Instagram</h2></div>' + '<div class="group"><button class="row" data-a="export-anleitung">' + ic("file") + '<span class="main"><span class="title">Alle aus Instagram holen</span><span class="sub">Instagram-Export (ZIP oder JSON) einlesen – nur neue Rezepte kommen dazu</span></span>' + ic("chev", "chev") + '</button></div>' + '<div class="group"><button class="row" data-a="setup">' + ic("share") + '<span class="main"><span class="title">Kurzbefehl einrichten</span><span class="sub">„In die Kombüse“ im Teilen-Menü' + (scVersion() ? ' · Version ' + (scVersion() === "komplett" ? "Komplett" : "Einfach") : '') + '</span></span>' + ic("chev", "chev") + '</button></div></section>' +
      (verworfene().length ? '<section class="sec"><div class="group"><button class="row" data-a="verworfen-zeigen">' + ic("x") + '<span class="main"><span class="title">Nicht gespeichert</span><span class="sub">' + verworfene().length + ' Rezept' + (verworfene().length === 1 ? '' : 'e') + ', 30 Tage aufgehoben</span></span></button></div></section>' : '') + ''); } },
    einkauf: { t: "Einkauf", i: "bag", s: "Meine Läden, Abteilungen sortieren", h: ladenEinstell },
    sprache: { t: "Sprache und Einheiten", i: "lang", s: "Übersetzen, Titel, Tassen in Gramm", h: function () { var p = S.prefs; return (
      '<section class="sec"><div class="group"><button class="row" data-a="translate">' + ic("lang") + '<span class="main"><span class="title">Zubereitung auf Deutsch übersetzen</span><span class="sub">' + englishEntries().length + (englishEntries().length === 1 ? ' Rezept' : ' Rezepte') + ' noch nicht auf Deutsch · Übersetzung auf dem iPhone (Bergamot)</span></span>' + ic("chev", "chev") + '</button></div></section>' +
      '<div class="field"><label>Titel englischer Rezepte</label><div class="seg" role="group" aria-label="Titel englischer Rezepte">' + [["fragen", "Fragen"], ["de", "Deutsch"], ["en", "Englisch"]].map(function (x) {
        return '<button data-a="pref-titelsprache" data-v="' + x[0] + '" aria-pressed="' + ((p.titelSprache || "fragen") === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="field"><label class="mitinfo">Tassen in den Schritten' + erklaer("Tassen in den Schritten", '<p>Die Zutatenliste rechnet Tassen immer um. Das Original steht klein dahinter.</p>') + '</label><div class="seg" role="group" aria-label="Tassen in den Schritten">' + [["gramm", "In g und ml"], ["original", "Wie im Original"]].map(function (x) { return '<button data-a="pref-tassen" data-v="' + x[0] + '" aria-pressed="' + ((p.tassenOriginal ? "original" : "gramm") === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div></div>' + origRow()); } },
    daten: { t: "Sicherung und Daten", i: "cloud", s: "", h: function () { var n = Object.keys(S.recipes).length; return (
      '<section class="sec"><div class="sec-head"><h2>Sicherung</h2><span class="small muted">zuletzt ' + esc(dateDe(S.meta.lastBackup)) + '</span>' + erklaer("Sicherung", '<p>Eine einzige Datei mit allen ' + n + ' Rezepten, deinem Vorrat und der Einkaufsliste. Speichere sie in iCloud Drive und ersetze die alte. Auf einem zweiten Gerät lädst du sie mit „Sicherung laden“.</p>') + '</div>' +
      '<div class="btnrow"><button class="btn accent" data-a="backup">' + ic("cloud") + 'Jetzt sichern</button><label class="btn soft" for="restorefile">Sicherung laden</label></div>' +
      '<input type="file" id="restorefile" accept=".json,application/json" class="sr"></section>' +
      '<div class="group"><div class="row">' + ic("person") + '<span class="main"><span class="title">Dein Kombüse-Profil · ' + esc(kontoNummer()) + '</span><span class="sub">Aufs zweite Gerät mit „Sicherung laden“</span></span></div></div>' + speicherAnzeige()); } },
    hilfe: { t: "Hilfe und Infos", i: "info", s: "Anleitungen, Datenschutz, Quellen", h: function () { return (
      '<section class="sec"><div class="sec-head"><h2>Anleitungen</h2></div><div class="group"><button class="row" data-a="coach-start" data-k="teilen">' + ic("share") + '<span class="main"><span class="title">So holst du ein Rezept aus Instagram</span><span class="sub">Schritt für Schritt mit Bildern</span></span>' + ic("chev", "chev") + '</button>' +
        (imSafari() ? '<button class="row" data-a="coach-start" data-k="installieren">' + ic("home") + '<span class="main"><span class="title">Als App auf den Home-Bildschirm</span></span>' + ic("chev", "chev") + '</button>' : '') +
        '<button class="row" data-a="einf-ansehen">' + ic("sparkle") + '<span class="main"><span class="title">Einführung ansehen</span><span class="sub">Ausprobieren, Profil und Funktionen einstellen</span></span>' + ic("chev", "chev") + '</button><button class="row" data-a="guides-reset"><span class="main"><span class="title">Anleitungen wieder zeigen</span></span></button></div></section>' +
      '<section class="sec"><div class="sec-head"><h2>Datenschutz und Infos</h2></div><div class="group"><button class="row" data-a="info">' + ic("info") + '<span class="main"><span class="title">So funktioniert die App</span><span class="sub">Datenschutz, Quellen, Regeln von Instagram, Grenzen der Erkennung</span></span>' + ic("chev", "chev") + '</button></div></section>' +
      ''); } }
  };
  function einstellZeile(k) {
    var x = EINSTELL[k]; return '<button class="row" data-a="einstell" data-k="' + k + '">' + ic(x.i) + '<span class="main"><span class="title">' + x.t + '</span><span class="sub">' + (k === "daten" ? "Zuletzt gesichert: " + esc(dateDe(S.meta.lastBackup)) : x.s) + '</span></span>' + ic("chev", "chev") + '</button>'; }
  function einstellSeite(k) {
    var x = EINSTELL[k]; if (!x) return;
    sheet('<button class="btn ghost zurueckzu" data-a="' + (k === "aussehen" ? 'profil">' + ic("back") + 'Ich & Haushalt' : 'settings">' + ic("back") + 'Einstellungen') + '</button><h2>' + x.t + '</h2>' + x.h() + '<button class="btn soft" data-a="close-sheet">Fertig</button>');
  }
  function settingsSheet() {
    var gruppe = function (l) { return '<div class="group">' + l.map(einstellZeile).join("") + '</div>'; };
    sheet('<h2>Einstellungen</h2>' +
      '<input class="input" id="einst-q" type="search" placeholder="Einstellung suchen" autocomplete="off" enterkeyhint="search" aria-label="Einstellung suchen"><div id="einst-treffer" aria-live="polite"></div><div id="einst-alle">' +
      '<div class="group"><button class="row" data-a="neuigkeiten">' + ic("sparkle") + '<span class="main"><span class="title">Neu in der App</span><span class="sub">Version ' + APP_VERSION + '</span></span>' + ic("chev", "chev") + '</button></div>' +
      gruppe(fnAn("einkauf") ? ["funktionen", "holen", "einkauf", "sprache"] : ["funktionen", "holen", "sprache"]) +
      '<div class="group">' + einstellZeile("daten") + '<button class="row" data-a="lern-show">' + ic("sparkle") + '<span class="main"><span class="title">Was die App gelernt hat</span><span class="sub">' + lernZahl() + (lernZahl() === 1 ? ' Regel' : ' Regeln') + ' · ansehen, löschen, an Jakob schicken</span></span>' + ic("chev", "chev") + '</button></div>' + gruppe(["hilfe"]) +
      (TESTPROTOKOLL ? '<section class="sec"><div class="sec-head"><h2>Test</h2></div><div class="group"><button class="row" data-a="frage-test">' + ic("jar") + '<span class="main"><span class="title">Vorrats-Check jetzt zeigen</span><span class="sub">Kommt sonst einmal im Monat</span></span></button><button class="row" data-a="vermutet-test">' + ic("jar") + '<span class="main"><span class="title">„Vermutlich gekocht“ jetzt zeigen</span><span class="sub">Kommt sonst einige Tage nach dem Einkauf</span></span></button><button class="row" data-a="protokoll-show">' + ic("sparkle") + '<span class="main"><span class="title">Testprotokoll</span><span class="sub">' + (S.protokoll || []).length + ' Importe · exportieren für Claude</span></span>' + ic("chev", "chev") + '</button><button class="row" data-a="fuellen">' + ic("book") + '<span class="main"><span class="title">Von vorn beginnen</span><span class="sub">Test-App zurücksetzen, die Einführung startet neu</span></span>' + ic("chev", "chev") + '</button></div></section>' : '') + '</div>' +
      '<p class="foot"><span>' + esc(BLS_HINWEIS) + '</span><span>Kombüse ' + APP_VERSION + ' · Kern ' + esc(K.VERSION) + '</span></p>' +
      '<button class="btn soft" data-a="close-sheet">Fertig</button>');
  }
  // Suche über alle Einstellungen: [Name, Suchwörter, Aktion, Seite]. Neue Option → hier eine Zeile
  var EINST_INDEX = [["Fertige Designs, Farben, Schrift", "aussehen design farbe thema baukasten menü ecken theme", "einstell", "aussehen"], ["Hell oder dunkel", "darstellung dunkelmodus nacht dark", "einstell", "aussehen"], ["Rezepte ohne Foto", "bild beispielbild symbol", "einstell", "aussehen"],
    ["Bereiche an oder aus", "funktionen vorrat wochenplan einkaufsliste kompass reiter ausschalten", "einstell", "funktionen"], ["Kassenbon und Barcode", "scannen kamera bon", "einstell", "funktionen"], ["Rezept fotografieren", "foto kamera kochbuch zeitschrift scannen buch zettel text erkennen", "rf-start", ""], ["Kurzbefehl einrichten", "instagram teilen shortcut", "setup", ""], ["Alle aus Instagram holen", "export import zip", "export-anleitung", ""], ["Nicht gespeicherte Rezepte", "verworfen papierkorb gelöscht", "einstell", "holen"],
    ["Abteilungen sortieren", "gang reihenfolge laden supermarkt einkauf", "einstell", "einkauf"], ["Meine Läden", "ort standort supermarkt laden-modus gps nähe rewe edeka aldi lidl postleitzahl", "einstell", "einkauf"], ["Übersetzen", "sprache englisch niederländisch französisch spanisch deutsch bergamot", "einstell", "sprache"], ["Titel auf Deutsch oder Englisch", "sprache", "einstell", "sprache"], ["Tassen in Gramm", "einheiten cups ml umrechnen mengen", "einstell", "sprache"], ["Originaltext zeigen", "sprache englisch", "einstell", "sprache"],
    ["Sicherung", "backup icloud neues iphone gerät wiederherstellen laden", "einstell", "daten"], ["Speicherplatz", "belegt speicher größe mb", "einstell", "daten"], ["Was die App gelernt hat", "regeln löschen schicken", "lern-show", ""], ["Einführung ansehen", "start tour rundgang", "einf-ansehen", ""], ["Anleitungen", "hilfe tipps erklärung", "einstell", "hilfe"], ["Datenschutz und Quellen", "info einwilligung daten", "info", ""],
    ["Name, Personen, Ernährung", "haushalt profil vegan vegetarisch portionen", "profil", ""], ["Zutaten, die du nicht isst", "allergie ausschließen ohne", "profil", ""], ["Deine Küche", "geräte ofen mixer", "profil", ""], ["Nährwerte und Kompass", "nährwerte anzeigen ausschalten kalorien eiweiß protein ausgewogen mahlzeit eintragen antientzündlich", "profil", ""], ["Hinweise für die Schwangerschaft", "schwanger warnung kompass wunsch", "kp-zeigen", ""]];
  function einstellSuche(q) {
    var A = $("#einst-alle"), T = $("#einst-treffer"), w = String(q || "").toLowerCase().split(/\s+/).filter(Boolean); if (!T) return; A.hidden = !!w.length; if (!w.length) { T.innerHTML = ""; return; }
    var l = EINST_INDEX.filter(function (x) { var t = (x[0] + " " + x[1] + " " + (EINSTELL[x[3]] ? EINSTELL[x[3]].t : "")).toLowerCase(); return (x[3] !== "einkauf" || fnAn("einkauf")) && w.every(function (y) { return t.indexOf(y) !== -1; }); });
    T.innerHTML = l.length ? '<div class="group">' + l.map(function (x) { return '<button class="row" data-a="' + x[2] + '"' + (x[3] ? ' data-k="' + x[3] + '"' : '') + '><span class="main"><span class="title">' + esc(x[0]) + '</span><span class="sub">' + esc(EINSTELL[x[3]] ? EINSTELL[x[3]].t : x[2] === "profil" ? "Ich & Haushalt" : "Einstellungen") + '</span></span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div>' : '<p class="small muted">Dazu gibt es keine Einstellung.</p>';
  }
  // Speicherplatz: eigene Daten gezählt, den Rest (App, Bilder, Übersetzer) meldet das Gerät
  function mb(b) { return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + " KB" : (b / 1048576).toFixed(b < 1e7 ? 1 : 0).replace(".", ",") + " MB"; }
  function speicherAnzeige() {
    var gr = function (x) { return JSON.stringify(x || {}).length; }, rez = gr(S.recipes), fo = gr(S.fotos), rest = gr(S.pantry) + gr(S.shopping) + gr(S.plan) + gr(S.lernen) + gr(S.prefs) + gr(S.meta) + gr(S.listen) + gr(S.zuord) + gr(S.kompass) + gr(S.preise) + gr(S.protokoll);
    var z = function (t, w, id) { return '<div class="row"><span class="main">' + t + '</span><span class="muted num"' + (id ? ' id="' + id + '"' : '') + '>' + w + '</span></div>'; };
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { var a = $("#sp-app"), g = $("#sp-alles"); if (a && e.usage) { a.textContent = mb(Math.max(0, e.usage - rez - fo - rest)); g.textContent = mb(e.usage); } }, function () {});
    return '<section class="sec"><div class="sec-head"><h2>Speicherplatz</h2></div><div class="group">' + z("Rezepte", mb(rez)) + z("Deine Fotos", mb(fo)) + z("Vorrat, Listen, Gelerntes", mb(rest)) + z("App, Bilder und Übersetzer", "unbekannt", "sp-app") + z("<b>Zusammen</b>", "unbekannt", "sp-alles") + '</div></section>';
  }
  // „Ich & Haushalt“ (Jakob, 12.12.): alles, was die Person und ihren Haushalt betrifft – bleibt auf ihren Geräten
  var NIVEAUS = [["einsteiger", "Einsteiger", "einfache Rezepte, mehr Hinweise"], ["geuebt", "Geübt", "koche regelmäßig"], ["profi", "Profi", "darf gern aufwendig sein"]];
  var FUNKTIONEN = [["einkauf", "Einkaufsliste", "bag", "Was dir für Rezepte fehlt"], ["vorrat", "Vorrat", "jar", "Was du zu Hause hast"], ["woche", "Wochenplan", "clock", "Was du wann kochst"], ["kompass", "Kompass", "compass", "Was in deinen Gerichten selten vorkam"]];
  var FUNKTIONEN_EXTRA = [["erzaehlen", "Einsprechen statt eintippen", "mikro", "Deine Stimme bleibt auf dem Gerät"], ["bon", "Kassenbon einlesen", "file", "Foto genügt. Bleibt auf dem Gerät"], ["barcode", "Barcode scannen", "camera", "Nur die Nummer geht an Open Food Facts"]]; var FUNKTIONEN_SPAREN = TESTPROTOKOLL ? [["sparen", "Preise vergleichen", "bag", "Aus deinen Bons. Bleibt auf dem Gerät"]] : []; /* Geldsparen noch nicht in der echten App (Jakob, 27.12.2026) */ // erst einschalten (Jakob, 24.12.); in der Test-App von Anfang an da (Jakob, 25.12.)
  function fnAn(k) { if (k === "kompass") return kpAn(); var f = S.prefs.funktionen || {}; if (k === "bon" || k === "barcode" || k === "erzaehlen") return f[k] !== false && f.vorrat !== false; if (k === "sparen") return TESTPROTOKOLL && f[k] !== false && f.einkauf !== false; return f[k] !== false; }
  // Küchen-Rundgang: eigene 3D-Küche, sechs Bereiche, 54 Geräte. Beim Einrichten und unter „Ich & Haushalt“ → „Deine Küche“ (Jakob, 25.12.2026)
  var KUECHE = [
["Arbeitsplatte","Mixen, rühren, zerkleinern",["Pürierstab","Handrührgerät","Küchenmaschine","Standmixer","Zerkleinerer","Thermomix","Mörser","Gewürzmühle","Passiermühle"]],
["Herd","Kochen, braten, schmoren",["Backofen","Mikrowelle","Heißluftfritteuse","Gusseisenpfanne","Gusseisentopf","Wok","Schnellkochtopf","Bräter","Römertopf"]],
["Backen","Formen und Helfer",["Auflaufform","Nudelholz","Springform","Kastenform","Muffinblech","Tarteform","Gugelhupfform","Pizzastein","Brotbackautomat"]],
["Garen","Geräte, die von allein arbeiten",["Mini-Backofen","Reiskocher","Dampfgarer","Multikocher","Slow Cooker","Sous-vide-Gerät","Fritteuse","Vakuumierer","Bratenthermometer"]],
["Esstisch","Grillen und Gäste",["Raclette","Fondue","Kontaktgrill","Waffeleisen","Crêpes-Maker","Grill"]],
["Schrank","Was nur ab und zu gebraucht wird",["Entsafter","Fleischwolf","Spiralschneider","Nudelmaschine","Kartoffelpresse","Getreidemühle","Eismaschine","Joghurtbereiter","Dörrautomat","Einkochtopf","Popcornmaschine","Milchaufschäumer"]]];
  // je Bereich: Bildausschnitt [Mitte x, Mitte y, Breite] und Lage des Knopfs [x, y], als Anteil des Bildes
  var KUECHE_SICHT = [[.33,.53,.36,.29,.44],[.545,.52,.38,.545,.555],[.81,.44,.40,.80,.36],[.80,.66,.38,.83,.655],[.505,.74,.66,.45,.76],[.13,.42,.36,.125,.33]], KUECHE_FORM = 1800 / 1900;
  var KUECHE_TRENNEN = {"Backofen":"Back&shy;ofen","Pürierstab":"Pürier&shy;stab","Thermomix":"Thermo&shy;mix","Mikrowelle":"Mikro&shy;welle","Römertopf":"Römer&shy;topf","Auflaufform":"Auflauf&shy;form","Nudelholz":"Nudel&shy;holz","Springform":"Spring&shy;form","Kastenform":"Kasten&shy;form","Muffinblech":"Muffin&shy;blech","Tarteform":"Tarte&shy;form","Pizzastein":"Pizza&shy;stein","Reiskocher":"Reis&shy;kocher","Multikocher":"Multi&shy;kocher","Fritteuse":"Frit&shy;teuse","Kontaktgrill":"Kontakt&shy;grill","Waffeleisen":"Waffel&shy;eisen","Entsafter":"Ent&shy;safter","Fleischwolf":"Fleisch&shy;wolf","Einkochtopf":"Einkoch&shy;topf","Mini-Backofen":"Mini-Back&shy;ofen","Standmixer":"Stand&shy;mixer","Getreidemühle":"Getreide&shy;mühle","Vakuumierer":"Vakuu&shy;mierer","Handrührgerät":"Handrühr&shy;gerät","Gewürzmühle":"Gewürz&shy;mühle","Passiermühle":"Passier&shy;mühle","Dampfgarer":"Dampf&shy;garer","Dörrautomat":"Dörr&shy;automat","Eismaschine":"Eis&shy;maschine","Zerkleinerer":"Zerklei&shy;nerer","Gusseisentopf":"Guss&shy;eisen&shy;topf","Küchenmaschine":"Küchen&shy;maschine","Heißluftfritteuse":"Heißluft&shy;fritteuse","Gusseisenpfanne":"Guss&shy;eisen&shy;pfanne","Schnellkochtopf":"Schnell&shy;kochtopf","Brotbackautomat":"Brotback&shy;automat","Bratenthermometer":"Braten&shy;thermo&shy;meter","Popcornmaschine":"Popcorn&shy;maschine","Milchaufschäumer":"Milch&shy;auf&shy;schäumer","Joghurtbereiter":"Joghurt&shy;bereiter","Spiralschneider":"Spiral&shy;schneider","Kartoffelpresse":"Kartoffel&shy;presse","Gugelhupfform":"Gugel&shy;hupf&shy;form","Nudelmaschine":"Nudel&shy;maschine","Sous-vide-Gerät":"Sous-vide-Gerät"};
  var KUECHE_FOTO = ["puerierstab", "handruehrgeraet", "kuechenmaschine", "standmixer", "zerkleinerer", "thermomix", "moerser", "gewuerzmuehle", "passiermuehle", "mini-backofen", "mikrowelle", "heissluftfritteuse", "gusseisenpfanne", "gusseisentopf", "wok", "schnellkochtopf", "braeter", "roemertopf", "auflaufform", "nudelholz", "springform", "kastenform", "muffinblech", "tarteform", "gugelhupfform", "pizzastein", "brotbackautomat"]; // Geräte mit Foto, alle anderen haben (noch) eine Zeichnung
  var KUECHE_START = ["Backofen", "Pürierstab", "Handrührgerät"]; // vorausgewählt, abwählbar
  function geraeteHat(g) { return (S.prefs.geraete || []).indexOf(g) !== -1; }
  function geraeteZahl() { return (S.prefs.geraete || []).length + (S.prefs.geraeteEigen || []).length; }
  function kuecheZeile() {
    var alle = (S.prefs.geraete || []).concat(S.prefs.geraeteEigen || []);
    return '<div class="group"><button class="row" data-a="kueche-profil"><span class="kbild" aria-hidden="true"></span><span class="main"><span class="title">Deine Küche' + (alle.length ? ' · ' + alle.length + (alle.length === 1 ? ' Gerät' : ' Geräte') : '') + '</span><span class="sub">' +
      (alle.length ? esc(alle.slice(0, 5).join(", ")) + (alle.length > 5 ? " und " + (alle.length - 5) + " mehr" : "") : "Einmal durch die Küche gehen und antippen, was du hast") + '</span></span>' + ic("chev", "chev") + '</button></div>';
  }
  function kuecheStart(ort) {
    UI.kueche = { ort: ort, st: -1, pan: 0.5, ende: false, vorher: (S.prefs.geraete || []).slice(), neu: !geraeteZahl() && !S.prefs.kuecheGefragt };
    if (UI.kueche.neu) S.prefs.geraete = KUECHE_START.slice();
    if (ort === "einf" && EINF.kuecheDa && geraeteZahl()) UI.kueche.ende = true; // nur beim Zurückblättern die Übersicht, sonst immer der Rundgang, auch wenn schon Geräte da sind
    kuecheMalen();
    if (ort === "einf" && !UI.kueche.ende) { var Q = UI.kueche; setTimeout(function () { if (UI.kueche === Q && Q.st < 0 && !Q.ende && !Q.gezogen && !Q.war) kuecheGehe(0); }, 2600); } // kurz die ganze Küche, dann von selbst in den ersten Bereich
  }
  function kuecheKachel(g, fest) {
    var k = K.GERAET_KENNUNG[g], foto = KUECHE_FOTO.indexOf(k) !== -1, innen = '<b><img src="kueche/' + k + (foto ? '.jpg" alt="">' : '.svg" class="zeichnung" alt="">') + (fest ? '' : '<i></i>') + '</b>' + (KUECHE_TRENNEN[g] || esc(g));
    return fest ? '<div class="kg">' + innen + '</div>' : '<button class="kg" data-a="kueche-geraet" data-g="' + esc(g) + '" aria-pressed="' + geraeteHat(g) + '">' + innen + '</button>';
  }
  function kuecheEigen() { return (S.prefs.geraeteEigen || []).map(function (n, i) { return '<button class="chip on" data-a="kueche-eigen-weg" data-i="' + i + '" aria-label="' + esc(n) + ' entfernen">' + esc(n) + ic("x") + '</button>'; }).join(""); }
  function kuecheMalen() {
    var Q = UI.kueche, ob = Q.ort === "ob", st = ob ? obSchritte() : [], html;
    if (Q.ende) html = '<div class="kvoll"><div>' + (Q.ort === "einf" ? '<span class="einfwo"><span class="small">Dein Profil</span>' + einfPunkte() + '</span>' : '') + '<h1>Deine Küche</h1><p class="muted">' + geraeteZahl() + (geraeteZahl() === 1 ? ' Gerät' : ' Geräte') + '. Fehlt einem Rezept etwas, schlägt die App einen Ersatz vor. Topf, Pfanne und Backblech setzt sie voraus.</p></div>' +
      (geraeteZahl() ? '<div class="karte"><div class="kraster">' + [].concat.apply([], KUECHE.map(function (b) { return b[2]; })).filter(geraeteHat).map(function (g) { return kuecheKachel(g, true); }).join("") + '</div><div class="wrapchips" id="keigen"' + ((S.prefs.geraeteEigen || []).length ? ' style="margin-top:14px"' : '') + '>' + kuecheEigen() + '</div></div>' : '') + '</div>';
    else html = '<div class="buehne"><div class="welt"><img src="kueche/kueche.jpg" alt="Küche mit Arbeitsplatte, Herd, Regal, Schrank und Esstisch" draggable="false">' + KUECHE_SICHT.map(function (r, i) { return '<button class="punkt" data-a="kueche-punkt" data-i="' + i + '" style="left:' + r[3] * 100 + '%;top:' + r[4] * 100 + '%" aria-label="' + KUECHE[i][0] + '"><span></span></button>'; }).join("") + '</div>' +
      '<div class="koben"><button class="glas" data-a="kueche-zurueck"></button><span class="glas"><span id="kwo"></span>' + (Q.ort === "einf" ? einfPunkte() : '') + '</span>' + (Q.ort === "einf" ? '<button class="glas" data-a="kueche-skip">Überspringen</button>' : '') + '</div><div class="ktitel"><h2></h2><p></p></div></div><div class="blatt"></div>';
    ebeneMerken();
    $("#layer").innerHTML = '<div class="kueche" role="dialog" aria-modal="true" aria-label="Deine Küche" tabindex="-1">' + html + '<div class="kleiste"><div></div></div></div>';
    ebeneRein("kueche"); var d = $("#layer .kueche"); try { d.focus({ preventScroll: true }); } catch (e) { /* egal */ }
    Q.frage = Q.ort === "einf" ? "Dein Profil" : ob ? "Frage " + (UI.ob.i + 1) + " von " + (st.length - (UI.ob.nachtrag ? 0 : 1)) : "";
    ziehbar(d, { weg: 140, darf: function () { return UI.kueche && (UI.kueche.st >= 0 || UI.kueche.ort === "profil"); }, zu: function () { if (UI.kueche.ende || UI.kueche.st < 0) kuecheZu(false); else kuecheGehe(-1); } });
    if (!Q.ende) { kuecheBlatt(); kuecheBlick(true); kuecheZiehen(); } else kuecheLeiste();
  }
  function kuecheLeiste() {
    var Q = UI.kueche, b = function (a, t, go) { return '<button class="' + (go ? "go" : "leise") + '" data-a="' + a + '">' + t + '</button>'; };
    $("#layer .kleiste > div").innerHTML = Q.ende ? b("kueche-aendern", "Etwas ändern") + b("kueche-schluss", Q.ort === "profil" ? "Fertig" : "Weiter", 1) :
      Q.st < 0 ? (Q.ort === "ob" ? b("kueche-skip", "Überspringen") : Q.ort === "einf" ? b("kueche-zurueck", "Zurück") : b("kueche-fertig", "Übersicht")) + b("kueche-weiter", "Rundgang starten", 1) :
      b("kueche-vor", "Zurück") + (Q.st < 5 ? b("kueche-weiter", "Weiter: " + KUECHE[Q.st + 1][0], 1) : b("kueche-fertig", "Fertig", 1));
  }
  function kuecheBlatt() {
    var Q = UI.kueche, i = Q.st, d = $("#layer .kueche"); d.classList.toggle("nah", i >= 0);
    d.querySelector('[data-a="kueche-zurueck"]').textContent = i >= 0 ? "Ganze Küche" : Q.ort === "einf" || Q.ort === "ob" && UI.ob.i ? "Zurück" : "Schließen"; if (Q.ort === "einf") { d.querySelector('[data-a="kueche-zurueck"]').hidden = true; if (i >= 0) Q.war = true; }
    $("#kwo").textContent = i >= 0 ? (Q.ort === "einf" ? "Küche: " : "") + (i + 1) + " von 6" : Q.frage; $("#kwo").parentNode.hidden = !$("#kwo").textContent;
    if (i < 0) d.querySelector(".blatt").innerHTML = '<div><h1>Was hast du in der Küche?</h1><p class="muted">Geh einmal durch und tippe an, welche Geräte du hast.</p></div>';
    else {
      d.querySelector(".ktitel h2").textContent = KUECHE[i][0]; d.querySelector(".ktitel p").textContent = KUECHE[i][1];
      d.querySelector(".blatt").innerHTML = '<p class="kwas">' + (i ? 'Tippe an, was du hast.' : 'Tippe an, was du hast. Fehlt etwas für ein Rezept, schlägt die App einen Ersatz vor.') + '</p><div class="karte"><div class="kraster">' + KUECHE[i][2].map(function (g) { return kuecheKachel(g); }).join("") + '</div></div>' +
        (i === 5 ? '<div class="karte"><h2 style="margin:2px 4px 10px">Fehlt etwas?</h2><div class="addrow"><input class="input" id="kueche-q" aria-label="Eigenes Gerät" placeholder="z. B. Tajine" maxlength="30" autocomplete="off" enterkeyhint="done"><button class="btn soft" data-a="kueche-eigen-add">Hinzufügen</button></div><div class="wrapchips" id="keigen" style="margin-top:10px">' + kuecheEigen() + '</div></div>' : '');
    }
    kuechePunkte(); kuecheLeiste();
  }
  function kuechePunkte() { Array.prototype.forEach.call(document.querySelectorAll("#layer .punkt span"), function (x, i) { var n = KUECHE[i][2].filter(geraeteHat).length; x.className = n ? "da" : ""; x.textContent = KUECHE[i][0] + (n ? " · " + n : ""); }); }
  // Kamera: verschiebt und vergrößert das Bild, bis der Bereich die Bühne füllt
  function kuecheBlick(sofort) {
    var Q = UI.kueche, d = $("#layer .kueche"), b = d && d.querySelector(".buehne"); if (!b) return;
    var w = b.querySelector(".welt"), nah = Q.st >= 0, B = b.clientWidth, H = window.matchMedia("(min-width: 900px) and (min-height: 500px) and (orientation: landscape)").matches ? window.innerHeight /* iPad quer: Bild links über die ganze Höhe, stil.css */ : nah ? Math.min(window.innerHeight * .38, 330) : Math.min(window.innerHeight * .74, 700), W = 1000, h = W / KUECHE_FORM, s = Math.max(B / W, H / h), x, y;
    w.style.width = W + "px"; w.style.height = h + "px";
    if (nah) { var r = KUECHE_SICHT[Q.st]; s = Math.max(s, B / (r[2] * W)); x = B / 2 - r[0] * W * s; y = (H - 20) / 2 - r[1] * h * s; } else { x = (B - W * s) * Q.pan; y = (H - h * s) / 2; }
    x = Math.min(0, Math.max(B - W * s, x)); y = Math.min(0, Math.max(H - h * s, y));
    w.classList.toggle("zieh", !!sofort); w.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")"; Q.weit = W * s - B;
    Array.prototype.forEach.call(w.querySelectorAll(".punkt"), function (p) { p.style.transform = "scale(" + 1 / s + ")"; });
  }
  function kuecheGehe(i) { UI.kueche.st = Math.max(-1, Math.min(5, i)); $("#layer .kueche").scrollTop = 0; kuecheBlatt(); kuecheBlick(); }
  function kuecheZiehen() {
    var b = $("#layer .buehne"), Q = UI.kueche, x0 = null, y0, p0;
    b.onpointerdown = function (e) { x0 = e.clientX; y0 = e.clientY; p0 = Q.pan; Q.gezogen = false; };
    b.onpointermove = function (e) { if (x0 == null) return; var dx = e.clientX - x0; if (Math.abs(dx) > 8) Q.gezogen = true; if (Q.st < 0 && Q.gezogen) { Q.pan = Math.max(0, Math.min(1, p0 - dx / Math.max(1, Q.weit))); kuecheBlick(true); } };
    b.onpointerup = b.onpointercancel = function (e) { if (x0 != null && Q.st >= 0 && e.type === "pointerup") { var dx = e.clientX - x0; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - y0)) kuecheGehe(Q.st + (dx < 0 ? 1 : -1)); } x0 = null; };
  }
  window.addEventListener("resize", function () { if (UI.kueche) kuecheBlick(true); });
  function kuecheSpeichern() { if (UI.kueche) UI.kueche.neu = false; S.prefs.kuecheGefragt = true; save("prefs"); }
  // Schließen: Wer nichts angetippt hat, bekommt die Vorauswahl nicht untergeschoben
  function kuecheZu(weiter) {
    var Q = UI.kueche; if (!Q) return; if (Q.neu) S.prefs.geraete = Q.vorher; UI.kueche = null; if (Q.ort === "einf") { render(); einfNachKueche(weiter); return; } closeSheet(); render();
    if (Q.ort === "ob") { UI.ob.i += weiter ? 1 : -1; if (UI.ob.i >= obSchritte().length) obNachtragFertig(); else { UI.ob.i = Math.max(0, UI.ob.i); onboardSheet(); } } else profilSheet();
  }
  function kuecheEigenAdd() {
    var f = $("#kueche-q"), x = f ? f.value.trim().slice(0, 30) : ""; if (!x) return; var l = S.prefs.geraeteEigen = S.prefs.geraeteEigen || [], klein = x.toLowerCase(), gl = S.prefs.geraete = S.prefs.geraete || [];
    var da = [].concat.apply([], KUECHE.map(function (b) { return b[2]; })).filter(function (g) { return g.toLowerCase() === klein; })[0];
    if (da) { if (gl.indexOf(da) === -1) gl.push(da); } else if (!l.some(function (n) { return n.toLowerCase() === klein; })) l.push(x);
    f.value = ""; kuecheSpeichern(); $("#keigen").innerHTML = kuecheEigen(); kuechePunkte();
    Array.prototype.forEach.call(document.querySelectorAll("#layer .kg[data-g]"), function (b) { b.setAttribute("aria-pressed", String(geraeteHat(b.dataset.g))); });
    if (da) toast(da + " ist ausgewählt");
  }
  function funktionsFelder(dataA, liste) {
    return '<div class="group">' + (liste || FUNKTIONEN).map(function (f) {
      return '<div class="row">' + ic(f[2]) + '<span class="main"><span class="title">' + esc(f[1]) + '</span>' + (f[3] ? '<span class="sub">' + esc(f[3]) + '</span>' : '') + '</span><button class="toggle" role="switch" aria-checked="' + fnAn(f[0]) + '" aria-label="' + esc(f[1]) + '" data-a="' + dataA + '" data-f="' + f[0] + '" data-keep="1"></button></div>'; }).join("") + '</div>';
  }
  function ohneNeuZeigen() { if (UI.ob) onboardSheet(); else profilSheet(); }
  function profilSheet() {
    var p = S.prefs;
    sheet('<div class="sec-head kopfinfo"><h2>Ich & Haushalt</h2>' + erklaer("Dein Profil", '<p>Kein Konto bei uns, keine E-Mail, kein Passwort. Alles bleibt auf deinen Geräten.</p>') + '</div>' +
      '<div class="field"><label for="pname">Vorname (für die Begrüßung, freiwillig)</label><input class="input" id="pname" value="' + esc(p.name) + '" autocomplete="given-name"></div>' +
      '<section class="sec"><div class="sec-head"><h2>Haushalt und Ernährung</h2></div>' +
      '<div class="group"><div class="row"><span class="main"><span class="title">' + (kinderListe().length ? 'Erwachsene' : 'Personen') + ' im Haushalt</span><span class="sub">Rezepte werden darauf umgerechnet</span></span>' +
      '<span class="stepper" role="group" aria-label="Personen"><button data-a="pref-persons" data-d="-1" aria-label="Weniger">−</button><output>' + p.persons + '</output><button data-a="pref-persons" data-d="1" aria-label="Mehr">+</button></span></div></div>' + kinderFelder() +
      '<div class="field"><label>Ernährung</label><div class="seg" role="group" aria-label="Ernährung">' + [["alles", "Alles"], ["pescetarisch", "Pesce\u00adtarisch"], ["vegetarisch", "Vege\u00adtarisch"], ["vegan", "Vegan"]].map(function (x) {
        return '<button data-a="pref-diet" data-v="' + x[0] + '" aria-pressed="' + (p.diet === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div></div></section>' +
      '<section class="sec"><div class="sec-head"><h2>Zutaten, die du nie willst</h2>' + erklaer("Zutaten, die du nie willst", '<p>Rezepte mit diesen Zutaten blendet die App überall aus. Optionale Zutaten zählen nicht.</p>') + '</div>' +
      '<div class="addrow"><input class="input" id="ohne-immer-q" placeholder="z. B. Koriander" autocomplete="off" enterkeyhint="done"><button class="btn soft" data-a="ohne-immer-add">Hinzufügen</button></div>' +
      (S.prefs.ohne.length ? '<div class="wrapchips">' + S.prefs.ohne.map(function (w) { return '<button class="chip on" data-a="ohne-immer-weg" data-w="' + esc(w) + '" aria-label="' + esc(w) + ' wieder erlauben">' + esc(w) + ic("x") + '</button>'; }).join("") + '</div>' : '') +
      '</section>' +
      '<section class="sec"><div class="sec-head"><h2>Kochen</h2></div>' +
      '<div class="field"><label>Zeit unter der Woche</label><div class="seg" role="group" aria-label="Zeit unter der Woche">' + [[20, "20 Min."], [30, "30 Min."], [45, "45 Min."], [0, "Egal"]].map(function (x) {
        return '<button data-a="pref-zeit" data-v="' + x[0] + '" aria-pressed="' + ((p.zeitWoche || 0) === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="field"><label>Kochniveau</label><div class="seg" role="group" aria-label="Kochniveau">' + NIVEAUS.map(function (x) {
        return '<button data-a="pref-niveau" data-v="' + x[0] + '" aria-pressed="' + ((p.niveau || "") === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="field"><label class="mitinfo">Küchengeräte, die du hast' + erklaer("Küchengeräte", '<p>Fehlt dir für ein Rezept ein Gerät, sagt die App Bescheid und schlägt Ersatz vor.</p>') + '</label></div>' + kuecheZeile() + '</section>' +
      kpProfil() + '<div class="group">' + einstellZeile("aussehen") + '<button class="row" data-a="settings">' + ic("gear") + '<span class="main"><span class="title">Einstellungen</span><span class="sub">Funktionen, Rezepte holen, Sicherung, Hilfe</span></span>' + ic("chev", "chev") + '</button></div>' +
      '<section class="sec"><div class="sec-head"><h2>Mit dem Haushalt teilen</h2></div>' + erklaerZeile("share", "So teilst du", "Rezepte, Einkaufsliste und Wochenplan", "Mit dem Haushalt teilen", '<p>Tippe auf „Teilen“ im Rezept, in der Einkaufsliste oder bei „Diese Woche“.</p><p>Die andere Person öffnet den Link in ihrer Kombüse, dann wird alles übernommen.</p>') + '</section>' +
      '<button class="btn soft" data-a="close-sheet">Fertig</button>');
  }
  // Fragen beim ersten Start. Allergien (E2) kommen als eigene Seite mit dem Allergie-Update dazu.
  var OB_FRAGEN = {
    persons: { titel: "Für wen kochst du?", text: "Zähl nur Erwachsene, Kinder ergänzt du später unter „Ich & Haushalt“. Mengen in den Rezepten werden darauf umgerechnet. Geteilte Einkaufslisten und Wochenpläne passen dann für alle.", feld: "persons",
      werte: [[1, "Nur für mich"], [2, "Zu zweit"], [3, "Zu dritt"], [4, "Zu viert"], [5, "5 oder mehr"]] },
    diet: { titel: "Wie ernährst du dich?", text: "Passt ein neues Rezept nicht dazu, fragt die App nach, bevor sie es speichert.", feld: "diet",
      werte: [["alles", "Ich esse alles"], ["pescetarisch", "Pescetarisch", "vegetarisch und Fisch"], ["vegetarisch", "Vegetarisch"], ["vegan", "Vegan"]] },
    zeit: { titel: "Wie viel Zeit hast du unter der Woche zum Kochen?", text: "Danach richtet sich, was als „Schnell“ vorgeschlagen wird.", feld: "zeitWoche",
      werte: [[20, "bis 20 Minuten"], [30, "bis 30 Minuten"], [45, "bis 45 Minuten"], [0, "Ist mir egal"]] },
    niveau: { titel: "Wie gut kochst du?", text: "Bei aufwendigen Rezepten gibt die App Einsteigern mehr Hinweise.", feld: "niveau", werte: NIVEAUS },
    ohne: { titel: "Gibt es Zutaten, die du nie willst?", text: "Rezepte damit blendet die App aus. Antippen oder selbst eintragen.", multi: true },
    geraete: { titel: "Welche Küchengeräte hast du?", text: "Fehlt einem Rezept ein Gerät, sagt die App Bescheid und schlägt Ersatz vor. Pfanne und Topf setzt sie voraus.", multi: true },
    funktionen: { titel: "Was willst du nutzen?", text: "Was du ausschaltest, verschwindet aus der App. Rezepte sammeln und kochen geht immer.", multi: true }
  };
  var OHNE_VORSCHLAG = ["Koriander", "Pilze", "Oliven", "Rosinen", "Nüsse", "Kapern", "Fenchel", "Rosenkohl", "Sellerie", "Ingwer", "Chili", "Fisch"];
  function obSchritte() { return UI.ob && UI.ob.nachtrag ? ["niveau", "geraete", "funktionen"] : ["persons", "diet", "ohne", "zeit", "niveau", "geraete", "funktionen", "ende"].filter(function (k) { var e = S.prefs.einf || {}; return !(k === "persons" && e.personen || (k === "diet" || k === "ohne") && e.ohne || (k === "niveau" || k === "zeit") && e.niveau || k === "geraete" && e.kueche || k === "funktionen" && e.woche); }); }
  function obMulti(k) {
    if (k === "ohne") return '<div class="wrapchips">' + OHNE_VORSCHLAG.concat(S.prefs.ohne.filter(function (w) { return OHNE_VORSCHLAG.indexOf(w) === -1; })).map(function (w) { var on = S.prefs.ohne.indexOf(w) !== -1;
        return '<button class="chip' + (on ? " on" : "") + '" data-a="ob-ohne" data-w="' + esc(w) + '" aria-pressed="' + on + '" data-keep="1">' + esc(w) + '</button>'; }).join("") + '</div>' +
      '<div class="addrow"><input class="input" id="ohne-immer-q" placeholder="Andere Zutat" autocomplete="off" enterkeyhint="done"><button class="btn soft" data-a="ohne-immer-add" data-keep="1">Hinzufügen</button></div>';
    return funktionsFelder("ob-funktion", FUNKTIONEN.filter(function (f) { return f[0] !== "kompass"; })); // nach dem Kompass fragt die letzte Seite
  }
  function onboardStart() { if (S.prefs.designGefragt) onboardSheet(false); else { UI.nachDesign = true; designStart(); } }
  function onboardSheet(nachtrag) {
    if (nachtrag != null || !UI.ob) UI.ob = { i: 0, nachtrag: !!nachtrag };
    if (obSchritte()[UI.ob.i] === "geraete") { kuecheStart("ob"); return; }
    var st = obSchritte(), k = st[UI.ob.i], punkte = '<div class="coach" style="position:static;padding:0;background:none;box-shadow:none"><div class="dots" aria-hidden="true">' + st.map(function (x, n) { return '<i' + (n === UI.ob.i ? ' class="on"' : '') + '></i>'; }).join("") + '</div></div>';
    var kopf = '<p class="small muted" style="margin:0">' + (UI.ob.nachtrag ? "Drei neue Fragen" : "Frage " + Math.min(UI.ob.i + 1, st.length - 1) + " von " + (st.length - 1)) + '</p>';
    if (k !== "ende" && OB_FRAGEN[k].multi) {
      var fm = OB_FRAGEN[k];
      sheet(punkte + kopf + '<h2>' + esc(fm.titel) + '</h2><p class="small muted">' + esc(fm.text) + '</p>' + obMulti(k) +
        '<div class="btnrow">' + (UI.ob.i ? '<button class="btn soft" data-a="ob-zurueck" data-keep="1">Zurück</button>' : '') + '<button class="btn accent" data-a="ob-weiter" data-keep="1">Weiter</button></div>' +
        '<p class="small muted">Alles lässt sich später ändern und bleibt auf diesem iPhone.</p>');
      return;
    }
    if (k !== "ende") {
      var f = OB_FRAGEN[k], akt = S.prefs[f.feld];
      sheet(punkte + kopf + '<h2>' + esc(f.titel) + '</h2><p class="small muted">' + esc(f.text) + '</p><div class="group" role="radiogroup" aria-label="' + esc(f.titel) + '">' +
        f.werte.map(function (w) { var an = String(akt) === String(w[0]) || (k === "persons" && w[0] === 5 && akt >= 5);
          return '<button class="row" role="radio" aria-checked="' + an + '" data-a="ob-wahl" data-k="' + k + '" data-v="' + w[0] + '" data-keep="1"><span class="main"><span class="title">' + esc(w[1]) + '</span>' + (w[2] ? '<span class="sub">' + esc(w[2]) + '</span>' : '') + '</span>' + (an ? ic("check") : '') + '</button>'; }).join("") + '</div>' +
        '<div class="btnrow">' + (UI.ob.i ? '<button class="btn soft" data-a="ob-zurueck" data-keep="1">Zurück</button>' : '') + '<button class="btn ghost" data-a="ob-weiter" data-keep="1">Überspringen</button></div>' +
        '<p class="small muted">Alles lässt sich später in den Einstellungen ändern und bleibt auf diesem iPhone.</p>');
      return;
    }
    var v = scVersion() || (komplettBereit() ? "komplett" : "einfach");
    var opt = function (k, titel, text) { var aus = k === "komplett" && !komplettBereit(); return '<label class="row checkrow"' + (aus ? ' aria-disabled="true" style="opacity:.55"' : '') + '><input type="radio" name="scv" value="' + k + '"' + (v === k ? ' checked' : '') + (aus ? ' disabled' : '') + '><span class="main"><span class="title">' + titel + (k === "komplett" ? (komplettBereit() ? ' <span class="badge ok">Empfohlen</span>' : ' ' + KOMPLETT_BALD) : '') + '</span><span class="sub">' + (aus ? 'Ton und Blog werden noch getestet und kommen mit einem späteren Update.' : text) + '</span></span></label>'; };
    sheet(punkte + '<h2>Fast fertig</h2><p class="small muted">Noch dein Vorname für die Begrüßung (freiwillig), ob Nährwerte angezeigt werden und wie Rezepte aus Instagram kommen.</p>' +
      '<div class="field"><label for="pname">Vorname (freiwillig)</label><input class="input" id="pname" value="' + esc(S.prefs.name) + '" autocomplete="given-name"></div><section class="sec"><div class="sec-head"><h2>Nährwerte und Kompass</h2></div>' + kpStufen() + '</section>' +
      '<section class="sec"><div class="sec-head"><h2>Wie sollen Rezepte aus Instagram kommen?</h2></div><div class="group">' +
      opt("komplett", SC_VERSIONEN.komplett, "Hört bei Reels mit und holt den Blog. Vollständigere Rezepte.") +
      opt("einfach", SC_VERSIONEN.einfach, "Schneller und sparsamer.") + '</div></section>' +
      '<button class="btn accent" data-a="onboard-save" data-sc="1">Speichern und Kurzbefehl einrichten</button><button class="btn ghost" data-a="onboard-save">Kurzbefehl später</button>');
  }
  // Infoseite: Datenschutz, Funktionsweise, Quellen, Regeln – kurz und verständlich
  function infoSheet() {
    var more = !!UI.infoDetail;
    function sec(icon, title, html, open, detail) {
      return '<details' + (open || more ? ' open' : '') + '><summary>' + ic(icon) + esc(title) + '</summary><div class="body">' + html +
        (more && detail ? '<div class="detail">' + detail + '</div>' : '') + '</div></details>';
    }
    sheet('<h2>So funktioniert die App</h2>' +
      '<div class="seg" role="group" aria-label="Umfang"><button data-a="info-detail" data-v="0" aria-pressed="' + !more + '">Kurz</button><button data-a="info-detail" data-v="1" aria-pressed="' + more + '">Ausführlich</button></div>' +
      '<div class="group glance">' +
      '<div>' + ic("check") + '<span>Deine Rezepte, dein Vorrat und deine Einkaufsliste bleiben auf deinem iPhone.</span></div>' +
      '<div>' + ic("check") + '<span>Kein Konto, keine Werbung, kein Tracking, kein eigener Server.</span></div>' +
      '<div>' + ic("check") + '<span>Erkennung und Übersetzung laufen auf deinem Gerät, ohne KI-Dienst im Internet.</span></div>' +
      '<div>' + ic("check") + '<span>Gedacht für die private Nutzung in einem kleinen Kreis.</span></div></div>' +
      '<div class="group info">' +
      sec("person", "Teilnahme am Test", einwilligungText() + (S.prefs.testEinwilligung ? '<p class="small muted">Eingewilligt am ' + esc(dateDe(Date.parse(S.prefs.testEinwilligung.am))) + '.</p>' : ''), false) +
      sec("jar", "Wo deine Daten liegen",
        '<p>Alles, was du in der App speicherst, liegt nur im Speicher dieses Geräts, im Bereich der App. Niemand sonst kann es sehen, auch nicht die Person, die die App bereitstellt.</p>' +
        '<ul><li>Ein Rezept braucht etwa 4 KB, 1.000 Rezepte so viel wie ein Foto.</li><li>Videos speichert die App nicht. Fotos nur, wenn du selbst eins als Titelbild wählst (verkleinert, etwa 200 KB).</li>' +
        '<li>Die Sicherung ist eine einzige Datei, die du selbst ablegst, zum Beispiel in deinem iCloud Drive. Tipp: Schalte in den iCloud-Einstellungen den „Erweiterten Datenschutz“ ein, dann ist sie Ende-zu-Ende-verschlüsselt.</li>' +
        '<li>Löschst du die App vom Home-Bildschirm, sind die Daten weg. Deshalb erinnert die App ans Sichern.</li>' +
        '<li>Nur wenn du bei einer Zutat auf „In Open Food Facts suchen“ tippst, geht der Suchbegriff (z. B. „Kashk“) an Open Food Facts in Frankreich. Beim Barcode geht nur die Nummer dorthin. Ein Foto vom Kassenbon liest die App auf dem Gerät und verwirft es sofort. Auch fotografierte Rezepte liest sie nur auf dem Gerät. Sprichst du mit der App, versteht das Gerät dich selbst. Der Ton wird danach verworfen, der Satz nicht gespeichert. Das Foto bleibt verkleinert beim Rezept, bis du es löschst. Sonst verlässt nichts dein iPhone, außer du teilst es selbst.</li></ul>', true,
        '<p><b>Technisch:</b> Die Daten liegen in der Browser-Datenbank (IndexedDB) der App. Die App bittet iOS um dauerhaften Speicher, damit nichts automatisch gelöscht wird. Die App vom Home-Bildschirm und Safari haben getrennte Speicher, nutze daher immer das App-Symbol.</p>' +
        '<p><b>Sicherung:</b> Eine JSON-Datei mit Rezepten, Vorrat, Einkaufsliste, eigenen Zuordnungen und Folgen-Status. Beim Laden auf einem anderen Gerät kommen neue Rezepte dazu; bei doppelten gewinnt die neuere Fassung. Die App erinnert an die Sicherung, wenn sich seit mehr als 24 Stunden etwas geändert hat.</p>') +
      sec("share", "Wie Rezepte aus Instagram ankommen",
        '<p>Du entscheidest bei jedem Rezept selbst. Nichts passiert im Hintergrund.</p>' +
        '<ul><li><b>Kurzbefehl „In die Kombüse“:</b> Beim Teilen holt dein iPhone einmal die öffentliche Vorschau des Posts, ohne Anmeldung und ohne Zugriff auf dein Instagram-Konto. Private Konten gehen nicht. Steht ein Blog-Link in der Beschreibung, holt es auch diese Seite. Bei Reels wandelt dein iPhone den Ton selbst in Text um (Apples Spracherkennung auf dem Gerät); das Video wird dafür nur kurz geladen und nirgends gespeichert.</li>' +
        '<li><b>Instagram-Export:</b> Die Datei aus „Deine Informationen herunterladen“ liest die App nur auf diesem Gerät. Es kommen nur neue Rezepte dazu, nichts wird überschrieben.</li>' +
        '<li><b>Bilder oder Ton:</b> Wenn ein Rezept nur auf Bildern oder im Video steht, liest dein iPhone den Text bzw. Ton aus und löscht die Datei danach wieder.</li></ul>', false,
        '<p><b>Reihenfolge, wenn Angaben fehlen:</b> 1. Blog des Creators (strukturierte Rezeptdaten der Seite) · 2. Text auf den Bildern des Posts (Live Text) · 3. Ton aus Instagrams offiziellem Download (Transkription). Danach kommt ein Screenshot als Handarbeit. Die App nimmt immer den sparsamsten Weg zuerst.</p>' +
        '<p><b>Was der Kurzbefehl abruft:</b> die öffentliche Einbettungsseite des Posts, die Instagram für andere Webseiten bereitstellt (Meta Platforms, o. J.). Er schickt den Text über die Adresse an die App. Dabei sind keine Anmeldedaten und keine Cookies im Spiel, und kein fremder Server liegt dazwischen.</p>' +
        '<p><b>Blog-Suche:</b> Die App fragt höchstens sechs Mal beim Blog nach (neueste Beiträge, Titel, Hauptzutaten, Hashtag). Einen Treffer übernimmt sie nur, wenn die Zutaten zur Caption passen.</p>') +
      sec("info", "Regeln von Instagram",
        '<p>Instagram verbietet, Inhalte automatisiert und in großer Menge zu sammeln. Die App tut das nicht:</p>' +
        '<ul><li>Ein Abruf pro Tipp, nur für den Post, den du gerade teilst.</li><li>Keine Anmeldung, kein Konto, keine Beiträge, kein automatisches Folgen. Folgen tippst du selbst in Instagram.</li>' +
        '<li>Die App ist für den privaten Gebrauch. Rezepte gehören den Creators: Bitte nicht öffentlich weiterverbreiten. Beim Teilen hängt die App immer den Link zum Original an.</li>' +
        '<li>Der komplett offizielle Weg ist der Instagram-Export. Er funktioniert immer, auch wenn Instagram etwas ändert.</li></ul>', false,
        '<p><b>Einordnung:</b> Die Nutzungsbedingungen von Instagram (Instagram, o. J.) untersagen sinngemäß, Informationen ohne Erlaubnis automatisiert zu erheben. Gemeint ist vor allem massenhaftes Abgreifen. Ein einzelner, von dir ausgelöster Abruf einer öffentlichen Seite für den privaten Gebrauch ist etwas anderes. Eine Garantie, dass Instagram das immer so sieht, gibt es nicht. Ändert Instagram die Seite, bleiben der Export und Screenshots als Wege.</p>' +
        '<p><b>Urheberrecht:</b> Private Kopien für den eigenen Gebrauch sind erlaubt (§ 53 UrhG). Öffentlich weitergeben solltest du fremde Rezepttexte nicht. Die App speichert deshalb immer die Quelle mit.</p>') +
      sec("sparkle", "Wie die Erkennung funktioniert",
        '<p>Die App erkennt Zutaten, Schritte, Zeit, Portionen und Labels mit festen Regeln und Wörterbüchern, ohne KI-Modell. Das ist schnell, sparsam und läuft offline.</p>' +
        '<ul><li>Fehler sind möglich. Was die App schätzt, steht als „geschätzt“ oder „vorgeschlagen“ dabei.</li><li>Titel und Mengen kannst du jederzeit ändern.</li>' +
        '<li>Englische und niederländische Zutaten übersetzt ein Wörterbuch. Die Zubereitung übersetzt der Übersetzer Bergamot auf deinem iPhone, nach dem ersten Laden auch ohne Internet. Das Original bleibt gespeichert („Original zeigen“).</li>' +
        '<li>Allergene erkennt die App noch nicht zuverlässig genug und zeigt sie deshalb nicht an. Bei Allergien bitte immer die Zutaten selbst prüfen.</li></ul>', false,
        '<p><b>Was die Regeln erkennen:</b> Überschriften (Zutaten, Zubereitung …), Mengen mit Einheiten, Zeiten, Portionen, Backformen, zweisprachige Captions und Text ohne Zeilenumbrüche. Mengen in Tassen rechnet die App in Gramm oder ml um.</p>' +
        '<p><b>Portionen ohne Angabe:</b> Backblech 20 Stück, Springform 12, Kastenform 12 Scheiben, Muffinblech 12, Brownie-Form 9, Auflaufform 4 Portionen; Smoothie und Porridge 1 Portion; sonst geschätzt aus der Gesamtmenge.</p>' +
        '<p><b>Labels:</b> neun Gruppen (Gang, Ernährung, Zeit, Hauptzutat, Praktisch, Nährwert-Fokus, Aufwand, Küche, Saison). „vegan“ heißt: keine tierische Zutat erkannt. „glutenfrei laut Zutaten“ heißt: keine glutenhaltige Zutat erkannt, keine Garantie. Ist eine Zutat unklar, steht kein solches Label da.</p>' +
        '<p><b>Übersetzung:</b> Bergamot (Mozilla) übersetzt auf dem iPhone. Übersetzer und Sprachmodell (ca. ' + UEB_MB + ' MB) liegen auf derselben Adresse wie die App und werden einmalig geladen; die Rezepte verlassen das Gerät nicht. Die App setzt die „Sie“-Form in Rezeptsprache um („Die Nudeln kochen“). Bisher: Englisch → Deutsch.</p>') +
      sec("sparkle", "Was die App lernt",
        '<p>Mit jedem Rezept wird die Erkennung auf deinem iPhone etwas besser – ohne KI und ohne dass etwas dein iPhone verlässt.</p>' +
        '<ul><li><b>Floskeln:</b> Schreibt ein Creator in mindestens drei Beiträgen denselben Satz (z. B. „Folge mir für mehr Rezepte“), blendet die App ihn ab dann aus.</li>' +
        '<li><b>Deine Korrekturen:</b> Über „Mehr → Rezept bearbeiten“ löschst oder korrigierst du Zutaten und Schritte. Die App merkt sich das als Regel und wendet sie auf alle Rezepte an.</li>' +
        '<li><b>Nährwerte:</b> Fehlt einer Zutat der Nährwert, ergänzt du ihn im Rezept – aus dem BLS oder von der Verpackung. Die App prüft eigene Angaben auf Plausibilität.</li>' +
        '<li><b>Probleme beim Teilen:</b> Klappt das Teilen aus Instagram nicht oder fehlt etwas, merkt sich die App den Instagram-Link und was ankam (ohne Rezepttext). Über „Problem an Jakob schicken“ oder „Mehr → Problem melden“ geht es direkt an Jakob, der die Erkennung für alle verbessert.</li>' +
        '<li><b>Ansehen und löschen:</b> Einstellungen → „Was die App gelernt hat“. Jede Regel lässt sich einzeln löschen oder alles zurücksetzen.</li>' +
        '<li><b>Für alle besser:</b> Nach 15 neuen Rezepten, 5 Meldungen oder spätestens 14 Tagen erinnert dich die App, das Gelernte an Jakob zu schicken – dringend, wenn der Lernspeicher zu 80 % voll ist. Die Datei enthält nur Regeln und Zutatennamen, keine Rezepte und nichts über dich. Jakob prüft sie, und mit dem nächsten Update bekommen alle die geprüften Regeln.</li></ul>') +
      (showNutri() ? sec("scale", "Woher die Nährwerte kommen",
        '<p>Die Werte berechnet die App aus dem Bundeslebensmittelschlüssel, der amtlichen deutschen Nährwertdatenbank (Max Rubner-Institut, 2025).</p>' +
        '<ul><li>Stück- und Löffelgewichte sind Richtwerte. Die Ergebnisse sind Näherungen, keine Laborwerte.</li><li>„proteinreich“ und „ballaststoffreich“ folgen den EU-Regeln für nährwertbezogene Angaben (Europäisches Parlament &amp; Rat der Europäischen Union, 2006). Labels wie „eisenreich“ gelten je Portion: Eine Portion liefert mindestens 30 % des Tagesbedarfs. Die EU-Regel für Verpackungen gilt je 100 g – die Erklärung beim Antippen zeigt beides.</li>' +
        '<li>Die Werte sind keine Ernährungs- oder Gesundheitsberatung.</li><li>Im Profil unter „Nährwerte und Kompass“ schaltest du alles ab oder die Zahlen offen dazu. Nur den Kompass schaltest du auch unter Einstellungen → „Funktionen“ an oder aus.</li></ul>' +
        '<p class="small muted">' + esc(BLS_HINWEIS) + '</p>', false,
        '<p><b>Schwellen pro Portion:</b> proteinreich ab 20 % der Energie aus Eiweiß · ballaststoffreich ab 3 g je 100 kcal · „…reich“ ab 30 % des Tagesbezugswerts: Eisen 4,2 mg · Calcium 240 mg · Magnesium 112,5 mg · Zink 3 mg · Jod 45 µg · Vitamin B12 0,75 µg · Vitamin D 1,5 µg · Folat 60 µg · Vitamin C 24 mg (Nährstoffbezugswerte nach Europäisches Parlament &amp; Rat der Europäischen Union, 2011, Anhang XIII) · omega-3-reich ab 0,6 g je 100 kcal.</p>' +
        '<p><b>Wann Werte als verlässlich gelten:</b> wenn mindestens 80 % der Zutaten (ohne Gewürze) zugeordnet sind. Sonst steht „teilweise berechnet“ dabei, und die App vergibt keine Labels. Die App unterscheidet roh, gekocht und abgetropft (z. B. Reis, Kichererbsen aus der Dose). Fehlt eine Zutat, ergänzt du sie mit einem Tipp: aus dem BLS oder mit den Werten von der Verpackung.</p>' +
        '<p><b>Wie eigene Angaben geprüft werden:</b> (1) Jeder Wert liegt zwischen 0 und 100 g, höchstens 900 kcal, alles zusammen höchstens 100 g. (2) Zucker ist nicht mehr als Kohlenhydrate, gesättigte Fette nicht mehr als Fett – mit den Toleranzen der EU-Kommission (2012). (3) Die Kalorien müssen zu den Nährstoffen passen (4 kcal je g Kohlenhydrate und Eiweiß, 9 je g Fett, 2 je g Ballaststoffe; Europäisches Parlament &amp; Rat der Europäischen Union, 2011, Anhang XIV). Kilojoule erkennt die App und rechnet um. (4) Vergleich mit ähnlichen Lebensmitteln im BLS. Schickst du dein Gelerntes, prüft Jakob die Werte noch einmal, bevor sie für alle gelten.</p>') :
        sec("scale", "Nährwerte", '<p>Du hast die Nährwerte ausgeblendet. Die App zeigt keine Kalorien, Nährwerte oder Labels wie „proteinreich“. Im Profil unter „Nährwerte und Kompass“ änderst du das jederzeit.</p>')) +
      sec("compass", "Wie der Kompass rechnet",
        '<p>Der Kompass vergleicht, was du in vier Wochen gekocht hast, mit den Empfehlungen der Deutschen Gesellschaft für Ernährung (DGE, Stand ' + esc(KP.STAND) + ').</p>' +
        '<ul><li>Er sieht nur, was du in der App als gekocht markierst oder selbst einträgst. Deshalb nennt er nie einen Mangel, sondern nur, was selten auf dem Teller war.</li><li>Er meldet sich frühestens nach 6 Gerichten und höchstens alle 14 Tage.</li><li>Ob dir ein Nährstoff fehlt, zeigt nur eine ärztliche Untersuchung. Bei Schwangerschaft, Krankheit oder Fragen: Arztpraxis oder Ernährungsberatung.</li>' +
        '<li>Hast du im Kompass „Schwangerschaft“ gewählt, steht am Rezept, welche Zutaten DGE, Bundeszentrum für Ernährung (BZfE) oder Bundesinstitut für Risikobewertung (BfR) nicht empfehlen. Die App vergleicht dafür Zutaten und Schritte mit einer Liste und kann etwas übersehen.</li>' +
        '<li>Verlauf und Wünsche stehen nur auf diesem Gerät und in deiner eigenen Sicherung. Ist der Kompass aus, merkt sich die App nichts dazu.</li></ul>' +
        '<p><b>Quellen, einzeln zum Nachlesen:</b></p><ul>' + Object.keys(KP.QUELLEN).map(function (k) { var q = KP.QUELLEN[k]; return '<li><a href="' + esc(q[1]) + '" target="_blank" rel="noopener">' + esc(q[0]) + '</a></li>'; }).join("") + '</ul>') +
      sec("cloud", "Wo die App herkommt",
        '<p>Die App ist eine Webseite, die du auf den Home-Bildschirm legst (heise online, o. J.). Die Dateien liefert GitHub Pages aus, ein Dienst von GitHub (gehört zu Microsoft, USA; GitHub, o. J.-b).</p>' +
        '<ul><li>Beim Öffnen sieht GitHub wie jeder Webserver deine IP-Adresse, aber nichts von deinen Rezepten.</li><li>Danach läuft die App auch offline. Updates kommen automatisch beim nächsten Öffnen.</li>' +
        '<li>Der Programmcode ist offen einsehbar. Persönliche Daten stehen nicht darin.</li><li>Die App lädt keine Schriften, Skripte oder Werbung von fremden Anbietern.</li></ul>', false,
        '<p><b>Energie und Kosten:</b> keine Server, keine KI im Netz, alles läuft auf dem Gerät. Die App ist eine einzige Datei von etwa 0,4 MB. Die Lebensmittel-Suchliste (ca. 0,3 MB) lädt sie nur, wenn du eine Zutat zuordnest.</p>' +
        '<p><b>Offline:</b> Ein Service Worker speichert die App-Dateien auf dem Gerät. Fremde Adressen fasst er nicht an.</p>') +
      sec("person", "Deine Rechte und Kontrolle",
        '<ul><li>Alle Einstellungen, auch Name, Haushalt und Ernährung, bleiben auf diesem Gerät.</li><li>Du kannst jedes Rezept löschen. Alles auf einmal löschst du, indem du die App vom Home-Bildschirm entfernst und die Website-Daten in den Safari-Einstellungen löschst.</li>' +
        '<li>Weil die App nur privat in einem kleinen Kreis genutzt wird und nichts zentral speichert, gelten die strengen Pflichten für Anbieter nach der DSGVO hier weitgehend nicht (Ausnahme für persönliche und familiäre Tätigkeiten).</li></ul>', false,
        '<p><b>Rechtsgrundlage:</b> Art. 2 Abs. 2 lit. c DSGVO, ausschließlich persönliche oder familiäre Tätigkeiten (Europäisches Parlament &amp; Rat der Europäischen Union, 2016). Von selbst schickt die App nichts an die Person, die sie bereitstellt. Nur wer „An Jakob schicken“ antippt, gibt eine Datei weiter. Für Zugriffe auf die Webseite ist GitHub verantwortlich (GitHub, o. J.-a). Diese Einordnung ist keine Rechtsberatung.</p>') +
      sec("book", "Quellen",
        '<p>Zitierweise nach APA, 7. Auflage. Bei Seiten, die sich ändern können, steht das Abrufdatum dabei.</p><ol class="refs">' + QUELLEN.map(function (q) {
          return '<li>' + q[0] + (q[1] ? ' <a href="' + esc(q[1]) + '" target="_blank" rel="noopener">' + esc(q[1]) + '</a>' : '') + '</li>';
        }).join("") + '</ol>' +
        '<p class="small muted"><b>Wofür:</b> Auswahl der Küchengeräte: Statistisches Bundesamt (EVS 2023), Universität Wien &amp; Arbeiterkammer Wien, Kalmer (2026). Verbrauch im Vorrat: Statistisches Bundesamt (EVS 2013). Übliche Portionsgrößen: Portionsplaner Baden-Württemberg.</p>' +
        '<p class="small muted"><b>Bilder:</b> Die Küche im Rundgang ist ein eigenes, selbst berechnetes 3D-Bild. Beispielbilder der Gerichte und Fotos der Küchengeräte sind mit KI erstellt (Canva). Bilder der Lebensmittelgruppen: Adobe Stock. Geräte ohne Foto sind selbst gezeichnet.</p>' +
        '<p class="small muted">Zutatennamen in anderen Sprachen: Open Food Facts (ODbL 1.0). Rezeptsprache gelernt aus skoenig/kochbuch und based.cooking (beide gemeinfrei). Nährwerte seltener Zutaten: Anses, Ciqual 2025 (Licence Ouverte 2.0). Texterkennung für Kassenbons: Tesseract (Apache-Lizenz 2.0).</p>' +
        '<p class="small muted">Nährwerte von Produkten, die du ausdrücklich aus Open Food Facts übernimmst: Enthält Daten von Open Food Facts, verfügbar unter der Open Database License (ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/). Nur zur Information, nicht für medizinische Zwecke.</p>' +
        '<p class="small muted">Die Nährwertdaten stehen unter der Lizenz CC BY 4.0. Übersetzer: Bergamot-Translator (Mozilla u. a., Mozilla Public License 2.0); Sprachmodelle Englisch→Deutsch sowie Niederländisch, Französisch und Spanisch→Englisch, Version 2 (diese drei werden über Englisch übersetzt): Bergamot-Projekt und Mozilla, Creative Commons BY-SA 4.0.</p>') +
      '</div><p class="foot">Kombüse ' + APP_VERSION + ' · Kern ' + esc(K.VERSION) + '</p><button class="btn soft" data-a="close-sheet">Fertig</button>');
  }
  // Quellen (APA 7), alphabetisch nach Urheber
  var QUELLEN = [
    ["Europäisches Parlament & Rat der Europäischen Union. (2006). Verordnung (EG) Nr. 1924/2006 vom 20. Dezember 2006 über nährwert- und gesundheitsbezogene Angaben über Lebensmittel. <i>Amtsblatt der Europäischen Union, L 404</i>, 9–25.", "https://eur-lex.europa.eu/eli/reg/2006/1924/oj"],
    ["Europäisches Parlament & Rat der Europäischen Union. (2011). Verordnung (EU) Nr. 1169/2011 vom 25. Oktober 2011 betreffend die Information der Verbraucher über Lebensmittel. <i>Amtsblatt der Europäischen Union, L 304</i>, 18–63.", "https://eur-lex.europa.eu/eli/reg/2011/1169/oj"],
    ["Europäische Kommission. (2012). <i>Guidance document for competent authorities for the control of compliance with EU legislation on Regulation (EU) No 1169/2011 … with regard to the setting of tolerances for nutrient values declared on a label</i>.", "https://www.fsai.ie/getmedia/71c87819-77a7-4bf2-b741-2f11cf019c2d/EU-guidance-tolerances.pdf"],
    ["Europäisches Parlament & Rat der Europäischen Union. (2016). Verordnung (EU) 2016/679 vom 27. April 2016 zum Schutz natürlicher Personen bei der Verarbeitung personenbezogener Daten (Datenschutz-Grundverordnung). <i>Amtsblatt der Europäischen Union, L 119</i>, 1–88.", "https://eur-lex.europa.eu/eli/reg/2016/679/oj"],
    ["Gesetz über Urheberrecht und verwandte Schutzrechte (Urheberrechtsgesetz – UrhG) vom 9. September 1965, § 53 Vervielfältigungen zum privaten und sonstigen eigenen Gebrauch.", "https://www.gesetze-im-internet.de/urhg/__53.html"],
    ["GitHub. (o. J.-a). <i>Allgemeine Datenschutzerklärung von GitHub</i>. Abgerufen am 18. Oktober 2026, von", "https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement"],
    ["GitHub. (o. J.-b). <i>Nutzungsbeschränkungen für GitHub Pages</i>. Abgerufen am 18. Oktober 2026, von", "https://docs.github.com/de/pages/getting-started-with-github-pages/github-pages-limits"],
    ["heise online. (o. J.). <i>iOS 26 and iPadOS 26: Changed web app behaviour on the home screen</i>. Abgerufen am 18. Oktober 2026, von", "https://heise.de/-10749652"],
    ["Instagram. (o. J.). <i>Nutzungsbedingungen</i>. Abgerufen am 18. Oktober 2026, von", "https://help.instagram.com/581066165581870"],
    ["Open Food Facts. (o. J.). <i>Open Food Facts – die freie Lebensmitteldatenbank</i> [Datenbank, Open Database License 1.0]. Abgerufen am 20. Oktober 2026, von", "https://de.openfoodfacts.org"],
    ["OpenAI. (2022). <i>Whisper base</i> [Spracherkennung, Apache License 2.0], als ONNX-Datei von onnx-community. Abgerufen am 26. Dezember 2026, von", "https://huggingface.co/openai/whisper-base"],
    ["Microsoft. (2026). <i>ONNX Runtime Web</i> (Version 1.31.1) [Software, MIT License]. Abgerufen am 26. Dezember 2026, von", "https://github.com/microsoft/onnxruntime"],
    ["Bergamot-Projekt. (o. J.). <i>Bergamot translator</i> [Software, Mozilla Public License 2.0] und <i>Bergamot student models</i> [Sprachmodelle, CC BY-SA 4.0]. Abgerufen am 20. Oktober 2026, von", "https://github.com/browsermt/bergamot-translator"],
    ["Kalmer, T. (2026, 18. März). Immer mehr Haushalte nutzen den Airfryer auch zum Backen [Bericht über eine YouGov-Befragung für Dr. Oetker]. <i>Lebensmittel Praxis</i>.", "https://lebensmittelpraxis.de/industrie-aktuell/48028-studie-von-dr-oetker-immer-mehr-haushalte-nutzen-den-airfryer-auch-zum-backen.html"],
    ["Max Rubner-Institut. (2025). <i>Bundeslebensmittelschlüssel (BLS)</i> (Version 4.0) [Datensatz, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/; Werte unverändert übernommen, Stück- und Löffelgewichte sind eigene Richtwerte der App].", "https://doi.org/10.25826/Data20251217-134202-0"],
    ["Meta Platforms. (o. J.). <i>oEmbed – Instagram Platform</i>. Abgerufen am 18. Oktober 2026, von", "https://developers.facebook.com/documentation/instagram-platform/oembed"],
    ["Ministerium für Ernährung, Ländlichen Raum und Verbraucherschutz Baden-Württemberg. (2026). <i>Portionsplaner: Tipps zur Mengenplanung für ein Essen ohne Reste</i>.", "https://mlr.baden-wuerttemberg.de/fileadmin/redaktion/m-mlr/intern/dateien/PDFs/Essen_und_Trinken/2026_02_Portionsplaner.pdf"],
    ["Overture Maps Foundation. (2026, 16. Dezember). <i>Places</i> [Datensatz, CDLA-Permissive 2.0, Teile Apache 2.0 und CC0; übernommen sind Kette, Lage, Straße und Postleitzahl von Supermärkten und Drogerien]. Abgerufen am 25. Dezember 2026, von", "https://overturemaps.org"],
    ["Statistisches Bundesamt. (o. J.). <i>Wirtschaftsrechnungen: Einkommens- und Verbrauchsstichprobe 2013. Aufwendungen privater Haushalte für Nahrungsmittel, Getränke und Tabakwaren</i> (Fachserie 15, Heft 3, Tab. 1.1.2).", ""],
    ["Statistisches Bundesamt. (o. J.). <i>Ausstattung privater Haushalte mit Haushaltsgeräten: Einkommens- und Verbrauchsstichprobe 2023</i>. Abgerufen am 24. Dezember 2026, von", "https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Einkommen-Konsum-Lebensbedingungen/Ausstattung-Gebrauchsgueter/Tabellen/a-evs-haushaltsgeraete-d.html"],
    ["Universität Wien & Arbeiterkammer Wien. (o. J.). <i>Konsummonitor: Küchengeräte</i> [Befragung in Österreich, vermutlich 2019, 528 Befragte]. Abgerufen am 24. Dezember 2026, von", "https://www.konsummonitor.at/ergebnisse/endbericht/kuechengeraete.html"]
  ];
  var SC_NAME = "In die Kombüse"; // Name des Kurzbefehls (Jakob, 26.10.; vorher „In die Kombüse“)
  function snip(t) { return '<div class="snip"><code>' + esc(t) + '</code><button data-a="copy-item" data-t="' + esc(t) + '">Kopieren</button></div>'; }
  function scStartAdresse(text) { return "shortcuts://run-shortcut?name=" + encodeURIComponent(SC_NAME) + (text ? "&input=text&text=" + encodeURIComponent(text) : ""); }
  function runShortcut(text) {
    S.meta.awaitShortcut = Date.now(); save("meta");
    var u = scStartAdresse(text);
    try { var a = document.createElement("a"); a.href = u; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); } catch (x) { try { location.href = u; } catch (y) { /* kein Kurzbefehl */ } }
  }
  // Laden überall gleich (28.12.2026): als Datei unter dem Namen des Kurzbefehls, denn die App startet ihn über den Namen. „?v=“ umgeht eine alte Fassung im Zwischenspeicher.
  function scAdresse(link) { return /\.shortcut$/.test(link) ? link + "?v=" + encodeURIComponent(APP_VERSION) : link; }
  function scLadeKnopf(link, text, art) { return '<a class="btn ' + (art || "accent") + '" href="' + esc(scAdresse(link)) + '"' + (/\.shortcut$/.test(link) ? ' download="' + esc(SC_NAME) + '.shortcut"' : ' target="_blank" rel="noopener"') + '>' + esc(text) + '</a>'; }
  function scLadeBereich(link, ok) {
    if (!link) return "";
    return (ok ? '<p class="small">Klappt etwas nicht? Lade ihn neu und <b>vorher den alten löschen oder ersetzen</b>.</p>' +
        '<div class="btnrow">' + scLadeKnopf(link, "Neu laden") + '<a class="btn soft" href="shortcuts://">Kurzbefehle öffnen</a></div>'
      : '<p class="small">1. „Kurzbefehl laden“ → „Laden“. 2. Oben auf den Pfeil (Downloads) → Datei antippen → „Kurzbefehl hinzufügen“. Gibt es schon einen „' + SC_NAME + '“, ersetze ihn. 3. In Instagram: Teilen → „Teilen über …“ → „' + SC_NAME + '“. Fragt iOS nach dem Zugriff: „Immer erlauben“. 4. Kombüse öffnen → + → „Geteiltes einfügen“.</p>' + scLadeKnopf(link, "Kurzbefehl laden")) +
      '<p class="small">Er muss genau so heißen, ohne Zahl dahinter. Sonst umbenennen:</p>' + snip(SC_NAME) +
      '<button class="btn ghost" data-a="sc-adresse">Lädt nicht? Adresse für Safari kopieren</button>';
  }
  // Kurzbefehl in zwei Versionen (Jakob, 26.10.): „Einfach“ (nur Beschreibung) oder „Komplett“ (mit Blog und Ton)
  var SC_VERSIONEN = { einfach: "Einfach – nur die Beschreibung", komplett: "Komplett – mit Ton und Blog" };
  function komplettBereit() { return !!(window.KURZBEFEHL_LINKS || {}).komplett; }
  // Wirksame Version: „Komplett“ erst, wenn freigegeben (Jakob, 27.10.: nur Getestetes anbieten); sonst „Einfach“
  function scVersion() { var v = S.prefs.kurzbefehl; if (!v) return ""; return v === "komplett" && !komplettBereit() ? "einfach" : v; }
  var KOMPLETT_BALD = '<span class="badge">In Vorbereitung</span>';
  function scWahlSheet() {
    var empf = komplettBereit();
    var kompl = !empf ? '<div class="row" aria-disabled="true" style="opacity:.55">' + ic("sparkle") + '<span class="main"><span class="title">' + SC_VERSIONEN.komplett + ' ' + KOMPLETT_BALD + '</span><span class="sub">Ton und Blog werden noch getestet und kommen mit einem späteren Update.</span></span></div>' : '<button class="row" data-a="sc-version" data-v="komplett">' + ic("sparkle") + '<span class="main"><span class="title">' + SC_VERSIONEN.komplett + (empf ? ' <span class="badge ok">Empfohlen</span>' : '') + '</span><span class="sub">Holt zusätzlich den Blog aus der Beschreibung und wandelt den Ton von Reels auf deinem iPhone in Text um. Dauert etwas länger.</span></span>' + ic("chev", "chev") + '</button>';
    var einf = '<button class="row" data-a="sc-version" data-v="einfach">' + ic("copy") + '<span class="main"><span class="title">' + SC_VERSIONEN.einfach + '</span><span class="sub">Schnell und sparsam. Reicht, wenn das Rezept im Beitragstext steht.</span></span>' + ic("chev", "chev") + '</button>';
    sheet('<h2>Welchen Kurzbefehl möchtest du?</h2><p class="small muted">Beide heißen „' + SC_NAME + '“ und funktionieren mit der Kombüse. Du kannst später jederzeit wechseln.</p>' +
      '<div class="group">' + (empf ? kompl + einf : einf + kompl) + '</div>' +
      (empf ? '<div class="note info"><b>Warum „Komplett“?</b><span>Viele Creator sprechen das Rezept nur im Video. „Komplett“ hört mit und ergänzt Zutaten, Mengen und Schritte. Steht das Rezept auf einem Blog, kommt es gleich mit. Der Ton wird auf deinem iPhone in Text umgewandelt; das Video wird nicht gespeichert.</span></div>' : '') +
      '<button class="btn soft" data-a="close-sheet">Später</button>');
  }

  function setupSheet() {
    var ver = scVersion();
    if (!ver && !komplettBereit()) { ver = S.prefs.kurzbefehl = "einfach"; save("prefs"); }
    if (!ver || UI.scWahl) { UI.scWahl = false; scWahlSheet(); return; }
    var komplett = ver === "komplett";
    var link = (window.KURZBEFEHL_LINKS || {})[ver] || "";
    var ok = !!S.meta.shortcutOk;
    sheet('<h2>Aus Instagram in die Kombüse</h2>' +
      '<div class="row" style="padding:0 4px;min-height:0"><span class="main small muted">Version: <b>' + SC_VERSIONEN[ver] + '</b></span><button class="btn ghost" style="width:auto;min-height:36px;padding:0" data-a="sc-wahl">Ändern</button></div>' +
      '<button class="btn soft" data-a="coach-start" data-k="teilen">' + ic("play") + 'Schritt für Schritt mit Bildern</button>' +
      (ok ? '<div class="note info"><b>Eingerichtet.</b><span>In Instagram: Teilen → „Teilen über …“ → „' + SC_NAME + '“. Dann die Kombüse öffnen und unten auf + und dann auf „Geteiltes einfügen“ tippen (iOS fragt einmal „Einsetzen erlauben?“).</span></div>' : '') +
      scLadeBereich(link, ok) +
      ((ok || link) && !UI.showBuild ? '<button class="btn ghost" data-a="show-build">Selbst bauen (Bauanleitung)</button>' :
      '<p class="small">Einmal in der Kurzbefehle-App anlegen (ca. ' + (komplett ? 5 : 3) + ' Minuten). Danach in Instagram: Teilen → „Teilen über …“ → „' + SC_NAME + '“, dann die Kombüse öffnen und unten auf + und dann auf „Geteiltes einfügen“ tippen.</p>' +
      '<p class="small"><b>Teil A – Beitrag holen</b></p><div class="build"><ol>' +
      '<li>Kurzbefehle-App → „+“ → oben auf den Namen → Umbenennen: <b>' + SC_NAME + '</b>.' + snip(SC_NAME) + '</li>' +
      '<li>Unten auf <b>ⓘ</b> → <b>Im Share-Sheet anzeigen</b> an. Im Block oben: Eingabe nur <b>URLs</b> und <b>Text</b>; „Falls keine Eingabe“: <b>Zwischenablage abrufen</b>.</li>' +
      '<li><b>Text abgleichen</b> in <b>Kurzbefehleingabe</b>, Muster:' + snip("https?://(www\\.)?instagram\\.com/(p|reel|reels|tv)/[A-Za-z0-9_-]+") + '</li>' +
      '<li><b>Objekt aus Liste abrufen</b> (Erstes Objekt von Treffer).</li>' +
      '<li><b>Variable festlegen</b>: Name <b>Link</b>, Wert <b>Objekt aus Liste</b>.</li>' +
      '<li><b>Text</b>: Variable <b>Link</b>, direkt dahinter ohne Leerzeichen' + snip("/embed/captioned/") + '</li>' +
      '<li><b>Inhalte von URL abrufen</b> (Eingabe: der Text).</li>' +
      '<li><b>Variable festlegen</b>: Name <b>Inhalt</b>, Wert <b>Inhalt der URL</b>.</li>' +
      '</ol></div>' +
      (komplett ? '<p class="small"><b>Teil B – Blog-Link aus der Beschreibung mitholen</b></p><div class="build"><ol>' +
      '<li><b>Text abgleichen</b> in <b>Inhalt</b>, Muster:' + snip("(https?://|www\\.)(?![^/\\s\"<>]*(instagram\\.com|instagr\\.am|facebook\\.|fbcdn\\.net|fbsbx\\.com|cdninstagram\\.com|w3\\.org|schema\\.org|ogp\\.me))[^\\s\"<>]+") + '</li>' +
      '<li><b>Wenn</b> → „Treffer“ → <b>hat einen Wert</b> (den „Sonst“-Teil löschen).</li>' +
      '<li>Darin: <b>Erstes Objekt aus Liste abrufen</b> → <b>Variable festlegen</b> „BlogLink“ → <b>Inhalte von URL abrufen</b> (BlogLink) → <b>Variable festlegen</b> „Blog“ (Inhalt der URL).</li>' +
      '</ol></div>' +
      '<p class="small"><b>Teil C – Ton aus dem Video in Text umwandeln</b> (nur bei Reels; das Video bleibt nur kurz im Arbeitsspeicher und wird nirgends gespeichert)</p><div class="build"><ol>' +
      '<li><b>Text abgleichen</b> in <b>Inhalt</b>, Muster:' + snip("video_url[\\\\\":\\s]+(https:[^\"]+)") + '</li>' +
      '<li><b>Wenn</b> → „Treffer“ → <b>hat einen Wert</b> (den „Sonst“-Teil löschen).</li>' +
      '<li>Darin: <b>Gruppe aus übereinstimmendem Text abrufen</b> → „Gruppe bei Index“ <b>1</b>.</li>' +
      '<li><b>Text ersetzen</b>: suchen' + snip("\\\\+u0026") + 'ersetzen durch <code>&amp;</code>, unten <b>Regulärer Ausdruck</b> an.</li>' +
      '<li><b>Text ersetzen</b> (im ersetzten Text): suchen' + snip("\\\\") + 'ersetzen durch nichts (Feld leer lassen), <b>Regulärer Ausdruck</b> an.</li>' +
      '<li><b>Inhalte von URL abrufen</b> (ersetzter Text) → <b>Medien codieren</b> mit <b>Nur Audio</b> an → <b>Audio transkribieren</b> → <b>Variable festlegen</b> „Ton“ (Transkript).</li>' +
      '</ol></div>' : '') +
      '<p class="small"><b>' + (komplett ? 'Teil D' : 'Teil B') + ' – alles an die Kombüse geben</b></p><div class="build"><ol>' +
      '<li>Ganz unten' + (komplett ? ' (nach allen „Ende“)' : '') + ': <b>Text</b> mit genau diesen Zeilen; an die Stellen in [ ] die Variablen setzen:' + snip(komplett ? "REZEPTBUCH\n[Link]\n###TEXT###\n[Inhalt]\n###TON###\n[Ton]\n###BLOG###\n[BlogLink]\n[Blog]" : "REZEPTBUCH\n[Link]\n###TEXT###\n[Inhalt]") + '</li>' +
      '<li><b>In Zwischenablage kopieren</b>. Fertig – kein „URL öffnen“.</li>' +
      '</ol></div>' +
      (komplett ? '<p class="small"><b>Blog direkt aus Safari teilen:</b> direkt nach dem ersten „Text abgleichen“ einfügen:</p><div class="build"><ol>' +
      '<li><b>Wenn</b> → „Treffer“ → <b>hat keinen Wert</b> (den „Sonst“-Teil löschen).</li>' +
      '<li>Darin <b>Inhalte von URL abrufen</b> mit <b>Kurzbefehleingabe</b>.</li>' +
      '<li><b>Text</b>:' + snip("REZEPTBUCH\n[Kurzbefehleingabe]\n###TEXT###\n[Inhalt der URL]") + '(die Wörter in [ ] durch die Variablen ersetzen, ohne Klammern)</li>' +
      '<li><b>In Zwischenablage kopieren</b>, dann <b>Kurzbefehl stoppen</b>. „Ende“ bleibt stehen.</li>' +
      '</ol></div><p class="small muted">Dann: Blog in Safari öffnen → Teilen → „' + SC_NAME + '“ → Kombüse → Einfügen. Die App fragt, zu welchem Rezept der Blog gehört.</p>' : '') +
      '<p class="small muted">Beim ersten Mal fragt iOS, ob der Kurzbefehl instagram.com abrufen und die Seite öffnen darf: „Immer erlauben“. Ist das Rezept deutsch, gibt der Übersetzer den Text unverändert zurück.</p>') +
      '<p class="small muted">Der Kurzbefehl liest nur die öffentliche Vorschau des Posts, den du teilst, ' + (komplett ? 'und den Blog aus der Beschreibung. Den Ton wandelt dein iPhone selbst in Text um; das Video wird nicht gespeichert.' : '– sonst nichts.') + ' Ohne Anmeldung, ohne Zugriff auf dein Instagram-Konto. Alles bleibt auf deinem iPhone.</p>' +
      '<details class="small"><summary><b>Schneller teilen – zwei Tipps</b></summary><div class="build"><ol>' +
      '<li><b>Oben im Teilen-Menü anheften:</b> In Instagram Teilen → „Teilen über …“, ganz nach unten wischen → <b>Aktionen bearbeiten</b> → bei „' + SC_NAME + '“ auf <b>+</b> (Favoriten). Dann steht der Kurzbefehl ganz oben.</li>' +
      '<li><b>Zweimal hinten aufs iPhone tippen:</b> Einstellungen → Bedienungshilfen → Tippen → <b>Auf Rückseite tippen</b> → Doppeltippen → „' + SC_NAME + '“. Danach in Instagram nur <b>Link kopieren</b> und zweimal hinten aufs iPhone tippen – der Kurzbefehl nimmt den Link aus der Zwischenablage.</li>' +
      '</ol></div></details>' +
      '<button class="btn" data-a="sc-test">' + ic("play") + 'Kurzbefehl jetzt testen</button>' +
      '<button class="btn soft" data-a="close-sheet">Schließen</button>');
    S.meta.setupAsked = true; save("meta");
  }
  // Vorschlag zum Folgen nach dem Speichern (5. und 15. Rezept eines Kanals); wartet, bis kein anderes Blatt offen ist
  function folgenPruefen(account) {
    var a = String(account || "").replace(/^@/, ""); if (!a) return;
    var anzahl = entries().filter(function (e) { return !e.example && String((e.recipe.source && e.recipe.source.account) || (e.input && e.input.account) || "").replace(/^@/, "").toLowerCase() === a.toLowerCase(); }).length;
    var fv = K.folgenVorschlag(S.follow, a, anzahl); save("follow");
    if (!fv.fragen) return;
    (function zeigen() { if (!ebeneFrei()) { setTimeout(zeigen, 1500); return; } followSheet(a, fv); })();
  }
  function followSheet(account, fv) {
    fv = fv || {};
    if (fv.manuell) { fv.wieder = false; }
    var kopf = fv.wieder ? (fv.gefolgt ? 'Schon ' + fv.anzahl + ' Rezepte von @' + esc(account) + ' 💛' : 'Schon ' + fv.anzahl + ' Rezepte von @' + esc(account) + '!') : 'Du magst die Küche von @' + esc(account) + ' 💛';
    var text = fv.wieder && fv.gefolgt ? 'Schau doch mal wieder im Kanal vorbei – vielleicht wartet dort schon dein nächstes Lieblingsrezept. Likes und Kommentare zeigen, dass dir die Rezepte gefallen.'
      : 'Du hast schon ' + (fv.anzahl || 5) + ' Rezepte aus diesem Kanal gespeichert. Hinter jedem steckt viel Arbeit. Folge dem Kanal und schau dir die Beiträge noch einmal an – so unterstützt du die Person, die für dich kocht, und siehst neue Rezepte als Erste:r.';
    sheet('<h2>' + kopf + '</h2><p class="small">' + text + '</p>' +
      '<a class="btn accent" href="https://www.instagram.com/' + encodeURIComponent(account) + '/" target="_blank" rel="noopener" data-a="follow-yes" data-acc="' + esc(account) + '">' + ic("person") + (fv.wieder && fv.gefolgt ? 'Kanal ansehen' : 'Folgen & Kanal ansehen') + '</a>' +
      '<div class="btnrow"><button class="btn soft" data-a="follow-ans" data-acc="' + esc(account) + '" data-v="gefolgt">Folge ich schon</button><button class="btn soft" data-a="follow-ans" data-acc="' + esc(account) + '" data-v="später">Später</button></div>' +
      '<button class="btn ghost" data-a="follow-ans" data-acc="' + esc(account) + '" data-v="nie">Für diesen Kanal nicht mehr fragen</button>');
  }
  function confirmSheet(text, action, id, label) {
    sheet('<h2>' + esc(text) + '</h2><button class="btn" style="background:var(--danger);color:#fff" data-a="' + action + '" data-id="' + esc(id || "") + '" data-ok="1">' + esc(label) + '</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  function renameSheet(id) {
    var e = S.recipes[id];
    sheet('<h2>Titel ändern</h2><div class="field"><label for="newtitle">Titel</label><input class="input" id="newtitle" value="' + esc(titleOf(e)) + '"></div>' +
      (e.recipe.titleOriginal ? '<p class="small muted">Original: ' + esc(e.recipe.titleOriginal) + '</p>' : '') +
      '<button class="btn accent" data-a="rename-save" data-id="' + esc(id) + '">Speichern</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  var BLS_SUCHE = null;
  function zuordnenSheet(id, name) {
    sheet('<h2>„' + esc(name) + '“ zuordnen</h2><p class="small muted">Suche wird geladen …</p>');
    var go = function () {
      var key = K.normName(name);
      var sug = K.zuordnungsVorschlaege(name, BLS_SUCHE, 6);
      sheet('<h2>„' + esc(name) + '“ zuordnen</h2><p class="small muted">Welches Lebensmittel passt? Die Wahl gilt ab jetzt für alle Rezepte.</p>' +
        (sug.length ? '<div class="group">' + sug.map(function (s, k) {
          return '<button class="row" data-a="zuord-pick" data-id="' + esc(id) + '" data-key="' + esc(key) + '" data-n="' + k + '"><span class="main"><span>' + esc(s.name) + '</span><span class="sub num">' + Math.round(s.kcal || 0) + ' kcal je 100 g</span></span>' + ic("chev", "chev") + '</button>';
        }).join("") + '</div>' : '<div class="note">Kein passender Eintrag gefunden. Die Zutat bleibt ohne Nährwerte.</div>') +
        '<button class="btn soft" data-a="close-sheet">Abbrechen</button>');
      UI.sug = sug;
    };
    if (BLS_SUCHE) return go();
    fetch("bls-suche.json").then(function (r) { return r.json(); }).then(function (j) { BLS_SUCHE = j; go(); }, function () {
      sheet('<h2>Suche nicht erreichbar</h2><p class="small">Die Lebensmittelliste konnte nicht geladen werden. Prüfe die Internetverbindung und versuche es noch einmal.</p><button class="btn soft" data-a="close-sheet">Schließen</button>');
    });
  }

