  // ------------------------------------------------------------------ Bearbeiten (die App lernt aus Korrekturen)
  function ingLine(i) { return clean2((i.qty != null ? K.fmtQty(i.qty) + (i.qtyMax != null ? "-" + K.fmtQty(i.qtyMax) : "") + " " : "") + unitText(i.unit, i.qty) + " " + i.name + (i.note ? ", " + i.note : "")); }
  // Durchgestrichene Zutaten („lasse ich weg“) bleiben es, auch wenn das Rezept neu gelesen oder bearbeitet wird
  function wegMitnehmen(alt, neu) {
    var w = {}, n = 0; ((alt && alt.ingredients) || []).forEach(function (i) { if (i.weg) w[(i.group || "") + "|" + i.key] = 1; });
    neu.ingredients.forEach(function (i) { if (w[(i.group || "") + "|" + i.key] || w["|" + i.key]) { i.weg = true; n++; } }); return n;
  }
  function applyEdit(r, ed) {
    var vorher = { ingredients: r.ingredients };
    if (ed.ingredients) r.ingredients = ed.ingredients.map(function (l) { return K.parseIngredientLine(l); }).filter(Boolean);
    if (ed.ingredients) K.produkteAllgemein(r, [ZENTRAL, S.lernen]);
    if (ed.ingredients) wegMitnehmen(vorher, r);
    if (ed.steps) { r.steps = ed.steps.slice(); r.stepsTranslated = r.stepsTranslated || false; }
    K.berechneNaehrwerte(r, NW, null, { zuordnungen: Z() });
  }
  function editSheet(id) {
    var e = S.recipes[id], r = e.recipe;
    sheet('<h2>Rezept bearbeiten</h2><p class="small">Eine Zeile pro Zutat und pro Schritt. Lösche, was nicht dazugehört, und korrigiere Namen. Die App merkt sich das als Regel für andere Rezepte.</p>' +
      '<div class="field"><label for="edIng">Zutaten (eine pro Zeile)</label><textarea class="input" id="edIng" style="min-height:220px">' + esc(r.ingredients.map(ingLine).join("\n")) + '</textarea></div>' +
      '<div class="field"><label for="edSteps">Schritte (einer pro Zeile; „## “ am Anfang = Zwischenüberschrift)</label><textarea class="input" id="edSteps" style="min-height:260px">' + esc(r.steps.join("\n")) + '</textarea></div>' +
      (r.description ? '<p class="small muted">Nicht übernommen (Beschreibung): ' + esc(r.description.slice(0, 300)) + '</p>' : '') +
      '<div class="btnrow"><button class="btn" data-a="edit-save" data-id="' + esc(id) + '">Speichern</button><button class="btn soft" data-a="close-sheet">Abbrechen</button></div>');
  }
  function saveEdit(id) {
    var e = S.recipes[id], alt = JSON.parse(JSON.stringify(e.recipe));
    var ing = (($("#edIng") || {}).value || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    var st = (($("#edSteps") || {}).value || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    e.edit = { ingredients: ing, steps: st, at: Date.now() };
    applyEdit(e.recipe, e.edit);
    var regeln = K.lerneKorrektur(S.lernen, alt, e.recipe);
    save("lernen");
    e.updatedAt = Date.now();
    if (regeln.length) reanalyseAlle(); else save("recipes");
    closeSheet(); render();
    toast(regeln.length ? "Gespeichert · " + regeln.length + (regeln.length === 1 ? " Regel" : " Regeln") + " gelernt" : "Gespeichert");
  }
  function meldenSheet(id) {
    sheet('<h2>Problem melden</h2><p class="small">Was stimmt nicht? Jakob bekommt den Instagram-Link und kann die Erkennung für alle verbessern. Selbst korrigieren kannst du über „Rezept bearbeiten“.</p>' +
      '<div class="chips" style="display:flex;flex-wrap:wrap;gap:8px">' + ["Zutaten fehlen", "Zutaten falsch", "Schritte fehlen", "Schritte falsch", "Titel falsch", "Fremder Text im Rezept"].map(function (x) { return '<button class="chip" data-a="melden-toggle" data-mg="' + esc(x) + '" aria-pressed="false">' + esc(x) + '</button>'; }).join("") + '</div>' +
      '<div class="field"><label for="meldetext">Kurz beschreiben (freiwillig)</label><textarea class="input" id="meldetext" maxlength="200" style="min-height:80px"></textarea></div>' +
      '<button class="btn accent" data-a="melden-send" data-id="' + esc(id) + '">Problem speichern</button><p class="small muted">Gespeicherte Probleme gehen gesammelt mit „An Jakob schicken“ raus.</p><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
