  // ------------------------------------------------------------------ Testphase: Information und Einwilligung (DSGVO Art. 6 Abs. 1 a, Art. 13)
  var EINWILLIGUNG_VERSION = 5; // 5: Zahl der Erwachsenen steht dabei (ging schon vorher mit), 2: geänderte Titel gehen mit, 3: gezählte Nutzung geht mit, 4: gewähltes Aussehen geht mit
  function einwilligungFehlt() { return !S.prefs.testEinwilligung || (S.prefs.testEinwilligung.version || 1) < EINWILLIGUNG_VERSION; }
  function einwilligungText() {
    return '<p class="small">Kombüse ist noch in der Testphase. Damit Fehler schnell behoben werden, sammelt die App, was beim Erkennen passiert. Du schickst es mit einem Tipp an Jakob.</p>' +
      '<ul class="small">' +
      '<li><b>Was:</b> Links und öffentliche Beschreibungen der Instagram-Beiträge, die du speicherst; was die App daraus erkannt hat; Probleme beim Teilen; deine Korrekturen, geänderte Titel (mit Link zum Beitrag) und Nährwert-Angaben; wie oft du welche Bereiche und Funktionen antippst (nur die Anzahl, keine Inhalte und keine Uhrzeiten), welches Aussehen du wählst und wie viele Erwachsene zu deinem Haushalt gehören. <b>Nicht:</b> dein Name, Angaben zu Kindern, Kontakte, Fotos, Standort, deine Stimme oder dein Instagram-Konto.</li>' +
      '<li><b>Wie:</b> gesammelt über „An Jakob schicken“ (Einstellungen → Was die App gelernt hat). Die App erinnert dich daran.</li>' +
      '<li><b>Wozu:</b> nur um Erkennung, Design und Bedienung zu verbessern. Jakob wertet die Daten mit dem KI-Assistenten Claude (Anthropic) aus.</li>' +
      '<li><b>Wie lange:</b> höchstens 3 Monate nach Eingang, dann gelöscht. Auf deinem iPhone löscht die App die Texte nach dem Senden.</li>' +
      '<li><b>Deine Rechte:</b> Auskunft, Löschung und Widerruf jederzeit bei Jakob Teichmann. Ohne diese Einwilligung ist eine Teilnahme am Test nicht möglich.</li></ul>';
  }
  // Kurzfassung für die Einführung. Sagt nichts anderes als der ganze Text oben, der steht direkt darunter hinter „Genau nachlesen“
  function einwilligungKurz() {
    return datenZeilen([["link", "Das geht mit", "Links und Texte deiner Instagram-Rezepte, was die App erkannt hat, deine Korrekturen, gezählte Tipps, dein Aussehen und die Zahl der Erwachsenen."],
      ["schloss", "Das nie", "Name, Kinder, Fotos, Stimme, Standort, Kontakte, Instagram-Konto."],
      ["sparkle", "Wofür", "Nur um die App zu verbessern. Jakob wertet mit dem KI-Assistenten Claude aus."],
      ["trash", "Wie lange", "Höchstens 3 Monate. Widerrufen kannst du jederzeit."]]) + '<p class="small muted">Ohne Einwilligung geht die Teilnahme am Test nicht.</p>';
  }
  function einwilligungSheet() {
    sheet('<h2>Teilnahme am Test</h2>' + (S.prefs.testEinwilligung ? '<p class="small"><b>Neu:</b> Hier steht jetzt auch, dass die Zahl der Erwachsenen in deinem Haushalt mitgeschickt wird. Angaben zu Kindern gehen nie mit. Bitte einmal neu bestätigen.</p>' : '') + einwilligungText() +
      '<button class="btn accent" data-a="einwilligung-ok">Einverstanden</button>' +
      '<p class="small muted">Du kannst das jederzeit unter Info → „Teilnahme am Test“ nachlesen.</p>');
  }
  function onboardBanner() {
    if (S.prefs.onboarded) return "";
    return '<div class="banner">' + ic("person") + '<div class="main"><b>Kombüse einrichten.</b> Ein paar kurze Fragen, damit Portionen, Vorschläge und Hinweise zu dir passen.</div><button class="btn accent" data-a="onboard">Los</button></div>';
  }
  function recipeRow(e) {
    var r = e.recipe;
    var sub = [];
    var diet = (r.diet || [])[0]; if (diet) sub.push(diet);
    // Creator erst im geöffneten Rezept zeigen
    var m = missingOf(r);
    var badge = e.example ? '<span class="badge">Beispiel</span>' : (!K.completeness(r).enough ? '<span class="badge warn">unvollständig</span>' : (m.total >= 3 && m.missing <= 2 ? '<span class="badge ok">' + (m.missing ? m.missing + (m.missing > 1 ? " fehlen" : " fehlt") : "alles da") + '</span>' : ''));
    return '<button class="row' + (bildUrl(e) || S.prefs.ohneFoto === "farbe" ? ' mitfoto' : '') + '" data-a="open" data-id="' + esc(e.id) + '">' + glyph(r, e) +
      '<span class="main"><span class="title">' + titelHtml(e) + (e.fav ? ' <span class="sr">Favorit</span>' : '') + '</span><span class="sub">' + esc(sub.join(" · ")) + '</span>' + (badge ? '<span>' + badge + '</span>' : '') + '</span>' +
      (function () { var zm = zeitAnzeige(e).min; return '<span class="end"><span class="big">' + (zm ? fmtMin(zm) : "–") + '</span><span class="tiny muted">' + (zm ? (zm < 60 ? "Min." : "Std.") : "Zeit") + '</span></span></button>'; })();
  }
  function filterSheet() {
    var all = entries(), counts = {};
    all.forEach(function (e) { (e.recipe.labels || []).forEach(function (l) { var k = l.gruppe + "|" + l.label; counts[k] = (counts[k] || 0) + 1; }); });
    var groups = K.LABEL_GRUPPEN.filter(function (g) { return showNutri() || g !== "Nährwert-Fokus"; });
    var html = groups.map(function (g) {
      var opts = Object.keys(counts).filter(function (k) { return k.indexOf(g + "|") === 0; }).map(function (k) { return [k.split("|")[1], counts[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
      if (!opts.length) return "";
      return '<div class="filtergroup"><span class="lbl">' + esc(g) + '</span><div class="wrapchips">' + opts.map(function (o) {
        return '<button class="chip" data-a="filter" data-g="' + esc(g) + '" data-v="' + esc(o[0]) + '" data-keep="1" aria-pressed="' + (UI.filter[g] === o[0]) + '">' + esc(o[0]) + '<span class="count">' + o[1] + '</span></button>';
      }).join("") + '</div></div>';
    }).join("");
    var n = filteredList(all).length;
    var ohne = '<div class="filtergroup"><span class="lbl">Ohne Zutat</span>' + guide("ohne") +
      '<div class="addrow"><input class="input" id="ohne-q" placeholder="z. B. Koriander" autocomplete="off" enterkeyhint="done"><button class="btn soft" data-a="ohne-add" data-keep="1">Ausschließen</button></div>' +
      (UI.ohne.length ? '<div class="wrapchips">' + UI.ohne.map(function (w) { return '<button class="chip on" data-a="ohne-weg" data-w="' + esc(w) + '" data-keep="1" aria-label="Ohne ' + esc(w) + ' entfernen">ohne ' + esc(w) + ic("x") + '</button>'; }).join("") + '</div>' : '') +
      (S.prefs.ohne.length ? '<p class="small muted">Immer ausgeschlossen: ' + esc(S.prefs.ohne.join(", ")) + ' (unter „Ich & Haushalt“)</p>' : '') + '</div>';
    sheet('<h2>Filter</h2>' + ohne + html + '<div class="btnrow"><button class="btn soft" data-a="filter-reset" data-keep="1">Zurücksetzen</button><button class="btn" data-a="close-sheet">' + n + ' Rezepte zeigen</button></div>');
  }

