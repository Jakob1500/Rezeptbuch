  // ------------------------------------------------------------------ Rezept speichern
  function addRecipe(res, extra) {
    extra = extra || {};
    var r = res.recipe;
    K.berechneNaehrwerte(r, NW, null, { zuordnungen: Z() });
    if (!extra.example && !extra.still && S.lernen && K.merkeNaehrwertAbweichung && K.merkeNaehrwertAbweichung(S.lernen, r)) save("lernen");
    var id = extra.id || K.recipeId(r), stamm = id, n = 1; // extra.id: gleicher Titel, anderes Rezept (fotografiert)
    // Ohne Link zählt der Titel: zweimal „Tomatensuppe“ mit anderem Inhalt sind zwei Rezepte
    if (!extra.id && !extra.example && /^t:/.test(id)) { while (S.recipes[id] && !gleichesRezept(S.recipes[id], r)) id = stamm + "-" + ++n; }
    if (S.recipes[id] && S.recipes[id].verworfen) { delete S.recipes[id].verworfen; S.recipes[id].addedAt = Date.now(); save("recipes"); return { id: id, dupe: false }; } // aus „Nicht gespeichert“ zurück
    if (S.recipes[id]) return { id: id, dupe: true };
    S.recipes[id] = { id: id, recipe: r, input: extra.input || null, addedAt: Date.now(), updatedAt: Date.now(), example: !!extra.example, typ: extra.typ || null };
    if (UI.geteiltNext && !extra.example) { S.recipes[id].geteilt = true; UI.geteiltNext = false; }
    save("recipes");
    if (!extra.example && !extra.still && extra.input && !extra.input.paket && S.lernen) lerneNeu(S.recipes[id]);
    return { id: id, dupe: false };
  }
  function gleichesRezept(e, r) {
    var kurz = function (x) { return JSON.stringify([x.ingredients.map(function (i) { return [i.key, i.qty, i.unit || ""].join("|"); }).sort(), x.steps.join(" ").toLowerCase().replace(/[^a-zäöüß0-9]/g, "")]); }, k = kurz(r);
    if (kurz(e.recipe) === k) return true;
    try { return !!(e.input && (e.edit || e.recipe.stepsTranslated || e.recipe.ingredientsTranslated || e.schritteZusammen || e.doppelt) && kurz(A(e.input).recipe) === k); } catch (x) { return false; }
  }
  // Neuer Text zu einem gespeicherten Rezept. Was du geändert hast, bleibt; Neues kommt dazu. Gibt zurück, was wirklich passiert ist.
  function ergaenzen(e, neu, gut) {
    var norm = function (x) { return String(x).toLowerCase().replace(/[^a-zäöüß0-9]/g, ""); }, bild = function () { return JSON.stringify([zutatZeilen(e.recipe), e.recipe.steps, e.recipe.servings, e.recipe.timeTotal]); }, davor = bild(), ed = e.edit, offen = [];
    var vor = ed ? A(e.input).recipe : null; Object.assign(e.input, neu); var nach = ed ? A(e.input).recipe : null;
    if (ed) {
      if (ed.steps) {
        var da = {}, alt = {}; ed.steps.forEach(function (s) { da[norm(s)] = 1; }); vor.steps.forEach(function (s) { alt[norm(s)] = 1; });
        var mehr = nach.steps.filter(function (s) { return !alt[norm(s)] && !da[norm(s)]; }), blieb = nach.steps.filter(function (s) { return alt[norm(s)]; }).length === vor.steps.length;
        if (JSON.stringify(ed.steps) === JSON.stringify(vor.steps)) delete ed.steps; // früher wurde auch Unverändertes gemerkt
        else if (mehr.length && blieb && vor.steps.length) ed.steps = ed.steps.concat(mehr);
        else if (mehr.length) offen.push("Zubereitung");
      }
      if (ed.ingredients) {
        var zeilen = ed.ingredients.slice(), kennt = {}; vor.ingredients.concat(zutatenAusZeilen(zeilen, vor.ingredients)).forEach(function (i) { kennt[i.key] = 1; });
        nach.ingredients.forEach(function (i) {
          if (kennt[i.key]) return; var g = "", platz = -1, ziel = i.group || "";
          zeilen.forEach(function (l, k) { if (/^##/.test(l)) { g = l.replace(/^#+\s*/, ""); if (g === "Weitere Zutaten") g = ""; } if (g === ziel) platz = k; });
          if (platz >= 0) zeilen.splice(platz + 1, 0, ingLine(i)); else zeilen.push("## " + (ziel || "Weitere Zutaten"), ingLine(i));
        });
        if (JSON.stringify(ed.ingredients) === JSON.stringify(vor.ingredients.map(ingLine))) delete ed.ingredients; else ed.ingredients = zeilen;
      }
      if (!ed.steps && !ed.ingredients) delete e.edit;
    }
    reanalyse(e); save("recipes");
    return offen.length ? "Deine " + offen[0] + " bleibt, die neue wurde nicht übernommen" : bild() === davor ? "Nichts Neues gefunden" : gut;
  }
  // Nach jedem neuen Rezept lernen; neue Creator-Floskeln gleich bei dessen anderen Rezepten anwenden
  function lerneNeu(e) {
    var neu = K.lerneAusRezept(S.lernen, e.input, e.recipe);
    // Testphase: vollständige Beschreibung mitschicken, damit jeder Fall nachgestellt werden kann
    var pr = S.lernen.protokoll && S.lernen.protokoll[S.lernen.protokoll.length - 1];
    if (pr && e.input && e.input.url) pr.beschreibung = String(e.input.caption || "").slice(0, 6000) + (e.input.captionDe ? "\n--- Übersetzung ---\n" + String(e.input.captionDe).slice(0, 4000) : "") + (e.input.commentText ? "\n--- Blog/Ergänzung ---\n" + String(e.input.commentText).slice(0, 4000) : "");
    save("lernen");
    if (neu.length) {
      var acc = String(e.input.account || e.recipe.source.account || "").toLowerCase();
      entries().forEach(function (x) { if (x.input && String(x.input.account || x.recipe.source.account || "").toLowerCase() === acc) { try { reanalyse(x, true); } catch (z) { /* bleibt */ } } });
      save("recipes");
      setTimeout(function () { toast("Gelernt: " + neu.length + (neu.length === 1 ? " Floskel" : " Floskeln") + " von @" + acc + " wird ab jetzt ausgeblendet"); }, 1600);
    }
  }
  function reanalyseAlle() { entries().forEach(function (x) { if (x.input) { try { reanalyse(x, true); } catch (z) { /* bleibt */ } } }); save("recipes"); }
  function reanalyse(e, still) { // still: nur neu gelesen, nichts von dir geändert (sonst verliert eine ältere Sicherung gegen das Datum)
    if (!e.input) return;
    var old = e.recipe;
    var res = A(e.input), r = res.recipe;
    if (e.schritteZusammen && K.schritteZusammenfuehren) K.schritteZusammenfuehren(r); // deine Korrektur gilt auch nach einem Update
    if (e.doppelt && K.doppeltWahl) K.doppeltWahl(r, e.doppelt); // V6: deine Wahl bei doppelten Zutaten bleibt
    // Übersetzungen behalten, solange sich der Originaltext nicht geändert hat
    if (old && old.stepsTranslated && old.stepsOriginal && JSON.stringify(old.stepsOriginal) === JSON.stringify(r.steps)) {
      r.stepsOriginal = old.stepsOriginal; r.steps = old.steps; r.stepsTranslated = true; r.lang = "de";
    }
    if (old && old.ingredientsTranslated && JSON.stringify(old.ingredients.map(function (i) { return i.rawOriginal || i.raw; })) === JSON.stringify(r.ingredients.map(function (i) { return i.raw; }))) {
      r.ingredients = old.ingredients; r.ingredientsTranslated = true;
      if (K.klassifiziere) K.klassifiziere(r); // Ernährung/Allergene aus den übersetzten Zutaten
    }
    if (old && old.source && old.source.blogUrl && !r.source.blogUrl) r.source.blogUrl = old.source.blogUrl;
    // vom Apple-Übersetzer übersetzter Titel bleibt, solange der Originaltitel gleich ist
    if (old && old.titleTranslated && old.titleOriginal && old.titleOriginal === (r.titleOriginal || r.title) && (K.isEnglishTitle(r.title) || /^(nl|fr|es)$/.test(old.titleAus || ""))) { r.titleOriginal = old.titleOriginal; r.title = old.title; r.titleTranslated = true; }
    K.berechneNaehrwerte(r, NW, null, { zuordnungen: Z() });
    if (!e.example && S.lernen && K.merkeNaehrwertAbweichung) K.merkeNaehrwertAbweichung(S.lernen, r);
    if (e.input.caption) { try { e.typ = K.recipeLikelihood(res, e.input.caption, e.input.url).typ || e.typ; } catch (x) { /* egal */ } }
    if (e.edit) applyEdit(r, e.edit);
    if (wegMitnehmen(old, r)) K.berechneNaehrwerte(r, NW, null, { zuordnungen: Z() });
    if (e.ernaehrungBewusst) r.ernaehrungBewusst = true;
    e.recipe = r; if (!still) e.updatedAt = Date.now();
    katAnwenden(e);
  }
