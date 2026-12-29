  // ------------------------------------------------------------------ Gericht fotografieren (Jakob, 29.12.2026): Foto machen, Gericht antippen, gespeichert. Bleibt auf dem Gerät
  function esStart() {
    var alt = $("#esfoto"); if (alt) alt.remove(); var i = document.createElement("input"); i.type = "file"; i.id = "esfoto"; i.accept = "image/*"; i.className = "sr"; i.setAttribute("aria-label", "Gericht fotografieren oder Foto wählen"); document.body.appendChild(i);
    i.addEventListener("change", function () { var f = i.files && i.files[0]; i.remove(); if (f) fotoKlein(f, esDirekt); }); i.click();
  }
  // Heute genau ein Gericht gekocht, noch ohne eigenes Foto: sofort dort speichern
  function esDirekt(bild) {
    var l = entries().filter(function (e) { return !e.example && teHeute(e.id) && !S.fotos[e.id]; }); if (l.length !== 1) { esWohin(bild); return; } var id = l[0].id; S.fotos[id] = bild; save("fotos"); UI.tab = "rezepte"; UI.detail = id; render(); window.scrollTo(0, 0);
    toastZurueck("Foto gespeichert bei „" + titleOf(l[0]) + "“", function () { delete S.fotos[id]; save("fotos"); render(); esWohin(bild); }, "Anderes Gericht");
  }
  function esWohin(bild) { UI.es = { bild: bild, q: "" }; sheet('<h2>Welches Gericht ist das?</h2><img class="esbild" src="' + bild + '" alt="Dein Foto"><div class="feld">' + ic("search") + '<input id="es-q" placeholder="Suchen oder neuer Name" maxlength="120" autocomplete="off" aria-label="Gericht suchen oder neu benennen"></div><div id="es-liste">' + esListe() + '</div><button class="btn soft" data-a="es-zu">Abbrechen</button>'); UI.beiZu = function () { UI.es = null; toastZurueck("Foto nicht gespeichert", function () { esWohin(bild); }, "Zuordnen"); }; }
  function esListe() {
    var q = UI.es.q.toLowerCase().trim(), l = entries().filter(function (e) { return !e.example && (!q || titleOf(e).toLowerCase().indexOf(q) !== -1); }).sort(function (a, b) { return Math.max(b.lastCooked || 0, q ? 0 : b.addedAt || 0) - Math.max(a.lastCooked || 0, q ? 0 : a.addedAt || 0); }).slice(0, 5);
    return '<div class="group">' + l.map(function (e) { return '<button class="row" data-a="es-nimm" data-id="' + esc(e.id) + '"><span class="main"><span class="title">' + esc(titleOf(e)) + '</span><span class="sub">' + (S.fotos[e.id] ? 'Ersetzt das Foto von dir' : e.lastCooked ? 'Gekocht ' + esc(relDay(e.lastCooked)) : 'Aus deinen Rezepten') + '</span></span>' + ic("check") + '</button>'; }).join("") +
      (q && !l.some(function (e) { return titleOf(e).toLowerCase() === q; }) ? '<button class="row" data-a="es-neu">' + ic("plus") + '<span class="main"><span class="title">„' + esc(UI.es.q.trim()) + '“ neu anlegen</span><span class="sub">Zutaten kannst du später ergänzen</span></span></button>' : '') + (!l.length && !q ? '<div class="row"><span class="muted">Schreib oben, wie das Gericht heißt.</span></div>' : '') + '</div>';
  }
  document.addEventListener("input", function (ev) { if (ev.target.id !== "es-q" || !UI.es) return; UI.es.q = ev.target.value; var z = $("#es-liste"); if (z) z.innerHTML = esListe(); });
  function esFertig(id) { UI.beiZu = null; var alt = S.fotos[id], neu = UI.es.neu; S.fotos[id] = UI.es.bild; save("fotos"); UI.es = null; UI.rf = null; UI.tab = "rezepte"; UI.detail = id; closeSheet(); render(); window.scrollTo(0, 0); toastZurueck("Foto gespeichert", function () { if (alt) S.fotos[id] = alt; else delete S.fotos[id]; save("fotos"); if (neu) { delete S.recipes[id]; UI.detail = null; save("recipes"); } }); }
  function esKlick(a, el, id) {
    if (a === "es-start") { UI.fab = false; renderFab(); esStart(); return; } if (a === "es-ausrf") { if (UI.rf && UI.rf.bilder[0]) esWohin(UI.rf.bilder[0]); return; } if (!UI.es) return;
    if (a === "es-zu") { UI.beiZu = null; UI.es = null; closeSheet(); } else if (a === "es-nimm" && S.recipes[id]) esFertig(id);
    else if (a === "es-neu") { var t = UI.es.q.trim(), ein = { caption: t, url: "", account: "" }, res = A(ein); res.recipe.title = t; var stamm = K.recipeId({ title: t }), nid = stamm, n = 1; while (S.recipes[nid]) nid = stamm + "-" + ++n; addRecipe(res, { input: ein, still: true, id: nid }); S.recipes[nid].userTitle = t; save("recipes"); UI.es.neu = true; esFertig(nid); }
  }
