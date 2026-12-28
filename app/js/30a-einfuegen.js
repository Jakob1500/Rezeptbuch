  // ------------------------------------------------------------------ Einfügen: ein Weg für „Geteiltes einfügen“, das Fenster zum Einsetzen und das Textfeld (28.12.2026)
  // Was im Text steckt, entscheidet kern/nachricht-kern.js. An den Kurzbefehl geht nur der bereinigte Link, nie die Nachricht; gespeichert wird von ihr nichts.
  function importFromClipboard() {
    var go = function (txt) { eingefuegtVerarbeiten(txt, "ablage"); };
    try { navigator.clipboard.readText().then(go, function () { pasteSheet(); }); } catch (x) { pasteSheet(); }
  }
  function eingefuegtVerarbeiten(txt, weg) {
    txt = String(txt || "");
    var gewartet = !!S.meta.awaitShortcut && Date.now() - S.meta.awaitShortcut < 600000, letzter = S.meta.awaitLink || "";
    if (geteiltVerarbeiten(txt)) { UI.pasteText = ""; if ($("#paste")) $("#paste").value = ""; return; }
    var pf = payloadFields(txt);
    S.meta.awaitShortcut = null; S.meta.awaitLink = ""; UI.shareBanner = false; save("meta");
    if (pf) {
      UI.pasteText = ""; var ok = handleImport(pf, true);
      render(); window.scrollTo(0, 0);
      if (!ok) diagSheet("Das Rezept konnte nicht gelesen werden.", /^\s*REZEPTBUCH/i.test(txt) ? txt : payloadHash(txt)); // bei „#u=…“ in einer Nachricht nur den Link-Teil
      return;
    }
    if (/class="Caption"|Mehr auf Instagram ansehen|View more on Instagram|Profil ansehen|View profile|^\s*Gefällt \d|^\s*Liked by /m.test(txt)) { // kopierte Instagram-Seite
      var emb = K.parseInstagramEmbed(txt); if (emb && emb.caption) { textLesen(emb.caption, "", emb.account); return; }
    }
    var n = NachrichtKern.lesen(txt);
    if (n.art === "rezept") { textLesen(n.text, n.link); return; }
    if (n.art === "link") {
      if (weg !== "feld" && gewartet && letzter === n.link) { nichtsZurueckSheet(n.link); return; } // sonst startet der Kurzbefehl im Kreis
      if (S.meta.shortcutOk) { if (weg !== "ablage" || tippFrisch()) toast(n.mehrere > 1 ? "Mehrere Links gefunden. Der Kurzbefehl holt einen davon …" : "Link gefunden. Der Kurzbefehl holt das Rezept …"); linkHolen(n.link, weg === "ablage"); return; }
      sheet('<h2>Link erkannt</h2><p class="small">Das Rezept dahinter holt der Kurzbefehl „' + SC_NAME + '“. Er bekommt nur diesen Link:</p><p class="small" style="overflow-wrap:anywhere"><b>' + esc(n.link.replace(/^https:\/\/(www\.)?/, "").slice(0, 120)) + '</b></p>' +
        '<button class="btn accent" data-a="setup">Einrichten</button><button class="btn soft" data-a="sc-run-link" data-t="' + esc(n.link) + '">' + ic("play") + 'Schon eingerichtet: starten</button><button class="btn soft" data-a="close-sheet">Schließen</button>');
      return;
    }
    if (n.grund === "leer") { render(); diagSheet("Die Zwischenablage war leer. Lief der Kurzbefehl bis zum Ende?", "", "zwischenablage-leer"); return; }
    if (weg !== "feld" && n.grund === "kein-link") merkeFehler("keine-daten", null, { privat: true, notiz: "Text ohne Rezept und Link", diagnose: { laenge: txt.length, zeilen: txt.split("\n").length } });
    render(); nichtsSheet(n.grund, txt, weg !== "feld" && gewartet);
  }
  // Nach dem Lesen der Zwischenablage (iOS fragt dazwischen „Einsetzen?“) gilt der Tipp oft nicht mehr, dann darf die Seite keine andere App öffnen.
  function tippFrisch() { var a = navigator.userActivation; return !!(a && a.isActive); }
  function linkHolen(link, spaet) { // spaet: nicht direkt aus einem Tippen
    link = sichereUrl(link); if (!link) return;
    UI.pasteText = ""; S.meta.awaitLink = link; render();
    if (spaet && !tippFrisch()) { holenSheet(link); return; }
    var weg = false, merke = function () { if (document.hidden) weg = true; };
    if (spaet) { // bleibt die Kombüse trotzdem vorn, hilft ein echter Link
      document.addEventListener("visibilitychange", merke);
      setTimeout(function () { document.removeEventListener("visibilitychange", merke); if (!weg && !document.hidden && S.meta.awaitLink === link && !$("#layer").innerHTML && !$("#coach").innerHTML) holenSheet(link); }, 1800);
    }
    runShortcut(link); // speichert meta
  }
  function holenSheet(link) { // ein echter Link: den öffnet iOS immer
    save("meta");
    sheet('<h2>Link gefunden</h2><p class="small">Der Kurzbefehl „' + SC_NAME + '“ holt das Rezept. Danach hier „Einfügen“ tippen.</p>' +
      '<a class="btn accent" data-a="sc-link" href="' + esc(scStartAdresse(link)) + '">' + ic("play") + 'Rezept holen</a><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  // Rezepttext als Entwurf zeigen; der Link aus der Nachricht bleibt als Quelle
  function textLesen(text, link, konto) {
    var inp = { caption: text, account: konto || "", url: sichereUrl(link) }, mr = K.mehrereRezepte(text);
    UI.pasteText = "";
    if (mr && mr.teile.length >= 2) { render(); mehrereSheet(inp, mr); return; }
    UI.tab = "neu"; UI.detail = null; startDraft(inp); render();
  }
  var NICHTS_TEXT = {
    profil: "Der Link führt zu einem Profil. Öffne dort den Beitrag mit dem Rezept und kopiere dessen Link.",
    story: "Storys kann die App nicht holen. Kopiere den Link zum Beitrag oder den Rezepttext.",
    video: "Links zu Videoseiten kann die App nicht holen. Kopiere stattdessen den Rezepttext.",
    shop: "Der Link führt zu einem Shop, nicht zu einem Rezept.",
    karte: "Der Link führt zu einer Karte, nicht zu einem Rezept.",
    startseite: "Der Link führt zur Startseite. Öffne dort das Rezept und kopiere dessen Link.",
    anderes: "Hinter diesem Link findet die App kein Rezept. Kopiere den Link zum Rezept oder den Text."
  };
  function nichtsSheet(grund, txt, gewartet) {
    UI.nachricht = txt;
    sheet('<h2>Kein Rezept gefunden</h2><p class="small">' + esc(NICHTS_TEXT[grund] || "In dem Text steht kein Rezept und kein Link dazu. Kopiere die ganze Nachricht oder nur den Link.") + '</p>' +
      (gewartet ? '<button class="btn" data-a="setup">Kurzbefehl prüfen oder neu laden</button>' : '') +
      '<button class="btn soft" data-a="text-lesen">Trotzdem als Rezept lesen</button><button class="btn ghost" data-a="close-sheet">Schließen</button>');
  }
  function nichtsZurueckSheet(link) {
    sheet('<h2>Es kam nichts zurück</h2><p class="small">Der Kurzbefehl hat für diesen Link kein Rezept geliefert. Versuch es noch einmal oder lade ihn neu.</p>' +
      '<button class="btn accent" data-a="sc-run-link" data-t="' + esc(link) + '">' + ic("play") + 'Noch einmal</button><button class="btn soft" data-a="setup">Kurzbefehl neu laden</button><button class="btn soft" data-a="close-sheet">Schließen</button>');
  }
