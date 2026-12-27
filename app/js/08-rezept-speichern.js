  // ------------------------------------------------------------------ Rezept speichern
  function addRecipe(res, extra) {
    extra = extra || {};
    var r = res.recipe;
    K.berechneNaehrwerte(r, NW, null, { zuordnungen: Z() });
    if (!extra.example && !extra.still && S.lernen && K.merkeNaehrwertAbweichung && K.merkeNaehrwertAbweichung(S.lernen, r)) save("lernen");
    var id = extra.id || K.recipeId(r); // extra.id: gleicher Titel, anderes Rezept (fotografiert)
    if (S.recipes[id] && S.recipes[id].verworfen) { delete S.recipes[id].verworfen; S.recipes[id].addedAt = Date.now(); save("recipes"); return { id: id, dupe: false }; } // aus „Nicht gespeichert“ zurück
    if (S.recipes[id]) return { id: id, dupe: true };
    S.recipes[id] = { id: id, recipe: r, input: extra.input || null, addedAt: Date.now(), updatedAt: Date.now(), example: !!extra.example, typ: extra.typ || null };
    if (UI.geteiltNext && !extra.example) { S.recipes[id].geteilt = true; UI.geteiltNext = false; }
    save("recipes");
    if (!extra.example && !extra.still && extra.input && !extra.input.paket && S.lernen) lerneNeu(S.recipes[id]);
    return { id: id, dupe: false };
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
