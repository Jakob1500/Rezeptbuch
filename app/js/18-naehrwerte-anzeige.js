  // ------------------------------------------------------------------ Nährwerte ein-/ausblenden
  function showNutri() { return S.prefs.nutrition !== false; }
  function nutriRow() {
    return '<div class="group"><div class="row"><span class="main"><span class="title">Nährwerte und Kalorien anzeigen</span><span class="sub">Ausgeschaltet blendet die App kcal, Nährwerte und Labels wie „proteinreich“ überall aus. Gut, wenn du dich beim Kochen lieber nicht mit Zahlen beschäftigen möchtest.</span></span>' +
      '<button class="toggle" role="switch" aria-checked="' + showNutri() + '" aria-label="Nährwerte und Kalorien anzeigen" data-a="nutri-toggle"></button></div></div>';
  }
  // Prüf-Ampel (Jakob, 11.12.): Hinweise, wenn das Rezept nicht zur Beschreibung passt – abschaltbar
  function pruefAn() { return S.prefs.pruefen !== false; }
  function pruefRow() {
    return '<div class="group"><div class="row"><span class="main"><span class="title">Rezepte prüfen (Ampel)</span><span class="sub">Die App vergleicht jedes Rezept mit der Beschreibung und sagt Bescheid, wenn etwas fehlt oder nicht passt. Ändern tut sie nichts.</span></span>' +
      '<button class="toggle" role="switch" aria-checked="' + pruefAn() + '" aria-label="Rezepte prüfen" data-a="pruef-toggle"></button></div></div>';
  }
  function pruefung(e) {
    if (!pruefAn() || !e || e.example || e.pruefOk || !K.pruefeRezept) return null;
    try { var p = K.pruefeRezept(e.recipe, e.input && (e.input.caption || "")); return p.ampel === "gruen" ? null : p; } catch (x) { return null; }
  }
  // Fehlt ein Gerät, das sich nicht ersetzen lässt? Nachfragen, ob es doch da ist (Jakob, 12.12.)
  function geraetBox(id, e) {
    if (!S.prefs.geraete || !S.prefs.geraete.length || !e || e.example || e.geraetOk) return "";
    var g = K.geraeteCheck(e.recipe, S.prefs.geraete);
    var html = "";
    if (g.fehlt.length) html += '<div class="note warn"><b>Dafür fehlt dir ' + (g.fehlt.length === 1 ? 'ein Gerät' : 'etwas') + ': ' + esc(g.fehlt.join(", ")) + '</b><span>Das lässt sich nicht gut ersetzen. Hast du ' + (g.fehlt.length === 1 ? 'es' : 'sie') + ' vielleicht doch?</span>' +
      '<div class="btnrow">' + g.fehlt.map(function (x) { return '<button class="btn soft" data-a="geraet-hab-ich" data-g="' + esc(x) + '">' + esc(x) + ' habe ich</button>'; }).join("") + '<button class="btn soft" data-a="geraet-ok" data-id="' + esc(id) + '">Trotzdem behalten</button></div></div>';
    if (g.ersetzt.length) html += '<p class="have-line">' + g.ersetzt.map(function (x) { return 'Statt ' + esc(x.geraet) + ': ' + esc(x.durch); }).join(" · ") + '</p>';
    return html;
  }
  function niveauBox(e) {
    if (S.prefs.niveau !== "einsteiger" || !e || e.example) return "";
    if (!/anspruchsvoll|aufwendig/i.test(e.recipe.difficulty || "")) return "";
    return '<div class="note info"><b>Etwas aufwendiger</b><span>Lies die Schritte einmal durch und leg alles bereit, bevor du anfängst. Im Kochmodus siehst du jeden Schritt einzeln, mit Timer.</span></div>';
  }
  function pruefBox(id, e) {
    var p = pruefung(e); if (!p) return "";
    return '<div class="note ' + (p.ampel === "rot" ? "warn" : "info") + '"><b>' + (p.ampel === "rot" ? "🔴 Bitte prüfen – hier passt etwas nicht" : "🟡 Bitte kurz prüfen") + '</b>' +
      '<ul style="margin:6px 0 0;padding-left:18px">' + p.hinweise.slice(0, 4).map(function (x) { return '<li>' + esc(x.text) + '</li>'; }).join("") + '</ul>' +
      '<div class="btnrow">' + (e.input && e.input.caption ? '<button class="btn soft" data-a="pruef-original" data-id="' + esc(id) + '">Beschreibung ansehen</button>' : '') +
      '<button class="btn soft" data-a="edit" data-id="' + esc(id) + '">Korrigieren</button><button class="btn soft" data-a="pruef-ok" data-id="' + esc(id) + '">Passt so</button></div></div>';
  }
  // Originalfassung (Englisch usw.) nur auf Wunsch
  function showOrigAllowed() { return S.prefs.showOriginal === true; }
  function origRow() {
    return '<div class="group"><div class="row"><span class="main"><span class="title">Originaltext zusätzlich anzeigen</span><span class="sub">Aus: Rezepte erscheinen nur auf Deutsch. An: Bei übersetzten Rezepten kannst du über „⋯“ die Originalfassung einblenden.</span></span>' +
      '<button class="toggle" role="switch" aria-checked="' + showOrigAllowed() + '" aria-label="Originaltext zusätzlich anzeigen" data-a="orig-toggle"></button></div></div>';
  }
  function nutriConfirmSheet() {
    sheet('<h2>Nährwerte wieder anzeigen?</h2><p class="small">Dann siehst du bei jedem Rezept wieder kcal, Eiweiß, Fett und Kohlenhydrate sowie Labels wie „proteinreich“. Du kannst sie jederzeit wieder ausblenden.</p>' +
      '<button class="btn" data-a="nutri-toggle" data-ok="1">Wieder anzeigen</button><button class="btn soft" data-a="close-sheet">Ausgeblendet lassen</button>');
  }
  function visibleLabels(r) { return (r.labels || []).filter(function (l) { return showNutri() || l.gruppe !== "Nährwert-Fokus"; }); }

