  // ------------------------------------------------------------------ Ansicht: Hinzufügen
  function viewNeu() {
    var d = UI.draft, ir = UI.importRes;
    var preview = "";
    if (d) {
      var r = d.res.recipe, c = d.res.completeness, like = d.like;
      preview = '<section class="sec"><div class="sec-head"><h2>Erkannt</h2><span class="small muted num">' + c.score + ' % vollständig</span></div>' +
        '<div class="progress" aria-hidden="true"><i style="width:' + c.score + '%"></i></div>' +
        (like && !like.recipe ? '<div class="note">' + (fremdName(r, UI.draft.text) ? 'Das ist auf ' + fremdName(r, UI.draft.text) + '. Diese Sprache versteht die App noch nicht.' : 'Das sieht nicht nach einem Rezept aus.') + ' Du kannst es trotzdem speichern.</div>' : '') +
        (S.meta.lastImport && Date.now() - S.meta.lastImport.at < 600000 && !r.ingredients.length ? '<p class="small muted" style="padding-inline:4px">Empfangen vom Kurzbefehl: Link ' + S.meta.lastImport.u + ' · Text ' + S.meta.lastImport.t + ' · Übersetzung ' + S.meta.lastImport.d + ' Zeichen</p>' : '') +
        '<div class="field"><label for="dtitle">Titel</label><input class="input" id="dtitle" value="' + esc(r.title) + '"></div>' +
        (r.titleOriginal && r.titleOriginal !== r.title ? '<p class="small muted" style="padding-inline:4px">Original: ' + esc(r.titleOriginal) + '</p>' : '') +
        '<div class="group">' +
        [["Zutaten", r.ingredients.length], ["Schritte", r.steps.length], ["Portionen", r.servings ? String(r.servings) : "fehlt"], ["Zeit", r.timeTotal ? r.timeTotal + " Min." + (r.timeEstimated ? " (geschätzt)" : "") : "fehlt"]]
          .map(function (x) { return '<div class="row"><span class="main"><span>' + x[0] + '</span></span><span class="end"><span class="big">' + esc(x[1]) + '</span></span></div>'; }).join("") + '</div>' +
        (d.res.next ? '<div class="note info"><b>Nächster Schritt</b><span>' + esc(d.res.next.hint) + '</span></div>' : '') +
        '<div class="btnrow"><button class="btn accent" data-a="save-draft">Speichern</button><button class="btn soft" data-a="drop-draft">Verwerfen</button></div></section>';
    }
    var imp = "";
    if (ir) {
      imp = '<section class="sec"><div class="sec-head"><h2>Export gelesen</h2></div><div class="group">' +
        [["Gespeicherte Posts", ir.posts], ["davon Rezepte", ir.recipes], ["schon in der Kombüse", ir.known], ["neu", ir.neu.length]].map(function (x) { return '<div class="row"><span class="main"><span>' + x[0] + '</span></span><span class="end"><span class="big">' + x[1] + '</span></span></div>'; }).join("") + '</div>' +
        (ir.neu.length ? '<button class="btn accent" data-a="import-commit">' + ir.neu.length + ' neue Rezepte übernehmen</button>' : '<p class="small muted">Es gibt keine neuen Rezepte.</p>') +
        '<button class="btn soft" data-a="import-drop">Abbrechen</button></section>';
    }
    return '<header class="topbar"><button class="iconbtn" data-a="tab" data-t="rezepte" aria-label="Zurück zu Rezepte">' + ic("back") + '</button><h1 style="flex:1">Hinzufügen</h1></header>' + guide("neu") + rfWeiter() +
      '<div class="neuwahl"><button class="gross" data-a="share-paste">' + ic("copy") + '<span><b>Geteiltes einfügen</b><span>' + (S.meta.awaitShortcut && Date.now() - S.meta.awaitShortcut < 600000 ? 'Kurzbefehl fertig? Hier antippen.' : 'Aus Instagram, vom Blog oder aus einer Nachricht') + '</span></span></button>' +
      '<button class="breit" data-a="rf-start">' + ic("camera") + '<span><b>Rezept fotografieren</b><span>Aus Kochbuch oder Zeitschrift. Bleibt auf dem Gerät</span></span></button>' +
      '<button data-a="setup">' + ic("share") + '<span><b>Kurzbefehl</b><span>Einmal einrichten, dann immer teilen</span></span></button><button data-a="export-anleitung">' + ic("file") + '<span><b>Alle holen</b><span>Alles Gespeicherte aus Instagram</span></span></button></div>' +
      '<section class="sec"><div class="field"><label for="paste">Oder selbst schreiben</label><textarea class="input" id="paste" placeholder="Zum Beispiel: Linsen-Curry · Zutaten: 250 g rote Linsen …">' + esc(UI.pasteText || "") + '</textarea></div>' +
      '<button class="btn" data-a="analyse">' + ic("sparkle") + 'Erkennen</button></section>' + preview +
      imp;
  }

