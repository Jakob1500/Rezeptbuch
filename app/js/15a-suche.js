  // ------------------------------------------------------------------ Suche hinter der Lupe (Jakob, 26.12.2026)
  // Offen, ohne Eingabe: Kacheln, darunter Listen und alle Kategorien. Mit Eingabe, Kachel oder Filter: Treffer.
  function suchSeite(mine) {
    if (UI.kachelEdit) return kachelBlock(mine);
    return suchKopf() + (suchAktiv() ? suchErgebnis(mine) : kachelBlock(mine) + katGitter(mine));
  }
  function suchKopf() {
    var nf = activeFilters().length + UI.ohne.length, chip = UI.chip && UI.chip !== "alle" ? UI.chip === "nichtdiaet" ? nichtDiaetName() : SCHNELL_NAME[UI.chip] : "";
    return '<header class="toolbar suchleiste"><button class="iconbtn" data-a="suche-zu" aria-label="Zurück">' + ic("back") + '</button><label class="search"><span class="sr">Suche</span>' + ic("search") + '<input id="q" type="search" placeholder="Rezept oder Zutat" value="' + esc(UI.q) + '" autocomplete="off" enterkeyhint="search"></label>' +
      '<button class="fbtn" data-a="filters" aria-label="Filter">' + ic("sliders") + (nf ? '<span class="n">' + nf + '</span>' : '') + '</button></header>' + suchVorschlaege() +
      (nf || chip ? '<div class="wrapchips">' + (chip ? '<button class="chip on" data-a="schnell-chip" data-k="' + UI.chip + '" aria-label="' + esc(chip) + ' entfernen">' + esc(chip) + ic("x") + '</button>' : '') + activeFilters().map(function (g) { return '<button class="chip on" data-a="filter" data-g="' + esc(g) + '" data-v="' + esc(UI.filter[g]) + '" aria-label="Filter ' + esc(UI.filter[g]) + ' entfernen">' + esc(UI.filter[g]) + ic("x") + '</button>'; }).join("") +
        UI.ohne.map(function (w) { return '<button class="chip on" data-a="ohne-weg" data-w="' + esc(w) + '" aria-label="Ohne ' + esc(w) + ' entfernen">ohne ' + esc(w) + ic("x") + '</button>'; }).join("") + '</div>' : '');
  }
  function sucheLeer() { UI.q = ""; UI.chip = null; UI.filter = {}; UI.ohne = []; }
  // Die Lupe: das Feld muss noch im Fingertipp den Fokus bekommen, sonst öffnet das iPhone die Tastatur nicht
  function sucheAuf() { sucheLeer(); UI.homeSuche = true; UI.sucheDirekt = false; UI.cat = null; UI.liste = null; render(); window.scrollTo(0, 0); var q = $("#q"); if (q) q.focus({ preventScroll: true }); }
  // Eine Ebene zurück: Treffer, dann offene Suche, dann Startseite. Kam man direkt zu den Treffern („Alle Rezepte“), gleich zur Startseite
  function sucheZurueck() { var offen = suchAktiv() && !UI.sucheDirekt; sucheLeer(); UI.sucheDirekt = false; UI.homeSuche = offen; render(); window.scrollTo(0, 0); }
  // Wer mit dem Finger rollt, will lesen: Tastatur zu, sobald der Finger klar rollt (24 px, mehr hoch oder runter als seitwärts)
  (function () {
    var a = null;
    document.addEventListener("touchstart", function (ev) { var f = document.activeElement, t = ev.touches[0]; a = f && f.id === "q" && ev.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
    document.addEventListener("touchmove", function (ev) { if (!a) return; var t = ev.touches[0], y = Math.abs(t.clientY - a.y); if (y > 24 && y > Math.abs(t.clientX - a.x)) { a = null; var q = $("#q"); if (q) q.blur(); } }, { passive: true });
  })();
  // Kacheln: Auswahl per langem Drücken anpassen (wie auf dem iPhone-Home-Bildschirm)
  var KACHEL_EXTRA = [["reste", "Ich habe …", "search", "Reste verwerten", "reste"], ["woche", "Woche vorschlagen", "clock", "mit gemeinsamen Zutaten", "woche-vorschlag"]];
  var KACHEL_STANDARD = ["neu", "fav", "schnell", "vorrat", "gekocht"];
  function kachelAlle() { return SCHNELL.map(function (x) { return { k: x[0], titel: x[1], icon: x[2], schnell: true }; }).concat(KACHEL_EXTRA.map(function (x) { return { k: x[0], titel: x[1], icon: x[2], sub: x[3], a: x[4] }; })); }
  function kachelAktiv() { var alle = kachelAlle().map(function (x) { return x.k; }); return (S.prefs.kacheln || KACHEL_STANDARD).filter(function (k) { return alle.indexOf(k) !== -1 && (k !== "woche" || fnAn("woche")) && (k !== "vorrat" || fnAn("vorrat")); }); }
  function kachelBlock(mine) {
    var alle = kachelAlle(), aktiv = kachelAktiv(), edit = !!UI.kachelEdit;
    var kachel = function (x) {
      var sub = x.schnell ? schnellSub(x.k, schnellListe(x.k, mine)) : x.sub;
      return '<button class="kachel' + (edit ? ' wackel' : '') + '" data-kachel="' + x.k + '" data-a="' + (edit ? 'kachel-weg' : x.schnell ? 'schnell' : x.a) + '" data-k="' + x.k + '"' + (edit ? ' aria-label="' + esc(x.titel) + ' entfernen"' : '') + '>' +
        (edit ? '<span class="kweg" aria-hidden="true">−</span>' : '') + '<span class="ki">' + ic(x.icon) + '</span><span><span class="title" style="display:block">' + esc(x.titel) + '</span><span class="sub">' + esc(sub) + '</span></span></button>';
    };
    var html = '<section class="sec">' + (edit ? '<div class="sec-head"><h2>Kacheln anpassen</h2><button class="link" data-a="kachel-fertig">Fertig</button></div>' : '') +
      '<div class="kacheln">' + aktiv.map(function (k) { return kachel(alle.filter(function (x) { return x.k === k; })[0]); }).join("") + '</div>';
    if (edit) {
      var weg = alle.filter(function (x) { return aktiv.indexOf(x.k) === -1; });
      html += weg.length ? '<p class="small muted" style="margin:12px 4px 6px">Hinzufügen:</p><div class="wrapchips">' + weg.map(function (x) { return '<button class="chip" data-a="kachel-dazu" data-k="' + x.k + '">＋ ' + esc(x.titel) + '</button>'; }).join("") + '</div>' : '<p class="small muted" style="margin:12px 4px">Alle Kacheln sind da.</p>';
    } else if (!S.meta.kachelTipp) html += '<p class="small muted" style="margin:8px 4px 0">Tipp: Kachel lange drücken, um die Auswahl anzupassen.</p>';
    return html + '</section>';
  }
  // Langes Drücken (0,55 s) startet das Anpassen; der Klick danach wird geschluckt
  (function () {
    var tm = null, lang = false;
    var weg = function () { clearTimeout(tm); tm = null; };
    document.addEventListener("pointerdown", function (ev) {
      var k = ev.target.closest && ev.target.closest("[data-kachel]"); if (!k || UI.kachelEdit) return;
      lang = false; weg(); tm = setTimeout(function () { lang = true; UI.kachelEdit = true; S.meta.kachelTipp = true; save("meta"); try { if (navigator.vibrate) navigator.vibrate(20); } catch (e) { /* egal */ } render(); }, 550);
    });
    ["pointerup", "pointercancel", "pointerleave", "scroll"].forEach(function (t) { document.addEventListener(t, function (ev) { if (t === "pointerleave" && !(ev.target.hasAttribute && ev.target.hasAttribute("data-kachel"))) return; weg(); if (lang) setTimeout(function () { lang = false; }, 450); }, true); }); // die Kachel schrumpft beim Drücken: nur ganz verlassen bricht ab
    document.addEventListener("click", function (ev) { if (lang) { lang = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
    document.addEventListener("contextmenu", function (ev) { if (ev.target.closest && ev.target.closest("[data-kachel]")) ev.preventDefault(); });
  })();
