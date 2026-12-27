  // ------------------------------------------------------------------ Ansicht: Kategorien
  var KAT_ORDER = ["Hauptgericht", "Frühstück", "Salat & Bowl", "Suppe & Eintopf", "Snack", "Beilage", "Dessert", "Backen", "Getränk", "Sauce & Dip"];
  var KAT_BILD = { "Hauptgericht": "curry", "Frühstück": "fruehstueck", "Salat & Bowl": "salat", "Suppe & Eintopf": "suppe", "Snack": "snack", "Beilage": "kartoffeln", "Dessert": "dessert", "Backen": "kuchen", "Getränk": "getraenk", "Sauce & Dip": "dip" };
  function inCat(e, c) { var r = e.recipe; return r.category === c || (r.categoryAlso || []).indexOf(c) !== -1; }
  // "Nicht zugeordnet": die App hat keinen Hinweis gefunden und nur "Hauptgericht" angenommen
  function katOffen(e) { return !e.example && !(e.kategorien && e.kategorien.length) && e.recipe.categoryBasis === "Standard"; }
  // Von Hand gewählte Kategorien gelten immer (auch nach neuer Analyse); erste = Hauptkategorie
  function katAnwenden(e) {
    var k = e.kategorien, r = e.recipe;
    if (!k || !k.length || !r) return;
    r.category = k[0]; r.categoryAlso = k.slice(1); r.categoryBasis = "von dir";
    r.labels = (r.labels || []).filter(function (l) { return l.gruppe !== "Gang"; });
    r.labels = k.map(function (c) { return { gruppe: "Gang", label: c, basis: "von dir" }; }).concat(r.labels);
  }
  function katSheet(id) {
    var e = S.recipes[id]; if (!e) return;
    var wahl = UI.katWahl && UI.katWahl.id === id ? UI.katWahl.k : (e.kategorien && e.kategorien.slice()) || (katOffen(e) ? [] : [e.recipe.category].concat(e.recipe.categoryAlso || []));
    UI.katWahl = { id: id, k: wahl };
    sheet('<h2>Kategorie wählen</h2><p class="small muted">' + esc(titleOf(e)) + '</p>' +
      '<div class="wrapchips">' + KAT_ORDER.map(function (c) { var i = wahl.indexOf(c); return '<button class="chip' + (i !== -1 ? " on" : "") + '" aria-pressed="' + (i !== -1) + '" data-a="kat-toggle" data-id="' + esc(id) + '" data-c="' + esc(c) + '">' + esc(c) + (i === 0 && wahl.length > 1 ? " · zuerst" : "") + '</button>'; }).join("") + '</div>' +
      '<p class="small muted">Mehrere sind möglich, zum Beispiel Frühstück und Backen. Die App merkt sich die Wörter im Titel und ordnet ähnliche Rezepte künftig selbst zu.</p>' +
      '<div class="btnrow"><button class="btn" data-a="kat-speichern" data-id="' + esc(id) + '"' + (wahl.length ? '' : ' disabled') + '>Speichern</button><button class="btn soft" data-a="close-sheet">Abbrechen</button></div>');
  }
  function katSpeichern(id) {
    var e = S.recipes[id], w = UI.katWahl && UI.katWahl.id === id ? UI.katWahl.k : null;
    if (!e || !w || !w.length) return;
    var war = katOffen(e);
    e.kategorien = w.slice(0, 4); katAnwenden(e); e.updatedAt = Date.now();
    var neu = 0;
    if (S.lernen && K.lerneKategorie) {
      K.lerneKategorie(S.lernen, e.recipe, e.kategorien);
      (S.lernen.protokoll = S.lernen.protokoll || []).push({ art: "kategorie", titel: e.recipe.title || "", kategorien: e.kategorien, vorher: war ? "nicht zugeordnet" : "", datum: new Date().toISOString().slice(0, 10) });
      save("lernen");
      // Gelerntes gleich bei den übrigen nicht zugeordneten Rezepten anwenden
      entries().forEach(function (x) { if (x.id !== id && katOffen(x) && x.input) { try { reanalyse(x, true); if (!katOffen(x)) neu++; } catch (z) { /* bleibt */ } } });
    }
    UI.katWahl = null; save("recipes"); closeSheet(); render();
    toast("Gespeichert: " + e.kategorien.join(", ") + (neu ? " · " + neu + (neu === 1 ? " weiteres Rezept" : " weitere Rezepte") + " gleich mit zugeordnet" : ""));
  }
  // Seite einer Kategorie oder eigenen Liste (sonst leer)
  function katSeite() {
    if (!UI.cat && !(UI.liste && S.listen[UI.liste])) return "";
    var alle = entries(), all = sichtbare(alle);
    if (UI.liste && S.listen[UI.liste]) {
      var L = S.listen[UI.liste], inL = filteredList(all.filter(function (e) { return L.ids.indexOf(e.id) !== -1; }));
      return '<header class="topbar"><button class="iconbtn" data-a="liste-zurueck" aria-label="Zurück">' + ic("back") + '</button></header>' +
        '<section class="hero"><h1>' + esc(L.name) + '</h1><p class="small muted">' + inL.length + (inL.length === 1 ? " Rezept" : " Rezepte") + ' · eigene Liste</p></section>' +
        (inL.length ? '<div class="group">' + inL.map(recipeRow).join("") + '</div>' : '<div class="group empty">' + ic("grid") + '<p class="muted small">Noch leer. Im Rezept unter „⋯ → Zu Liste hinzufügen“ füllst du sie.</p></div>') + ausblendHinweis(alle.filter(function (e) { return L.ids.indexOf(e.id) !== -1; })) +
        '<div class="btnrow"><button class="btn ghost" data-a="liste-loeschen" data-k="' + esc(UI.liste) + '">Liste löschen</button></div>';
    }
    if (UI.cat === "__offen") {
      var offen = all.filter(katOffen);
      return '<header class="topbar"><button class="iconbtn" data-a="cat-back" aria-label="Zurück">' + ic("back") + '</button></header>' +
        '<section class="hero"><h1>Nicht zugeordnet</h1>' + (offen.length ? '<p class="small muted">' + offen.length + (offen.length === 1 ? " Rezept" : " Rezepte") + ' ohne erkennbare Kategorie. Wähle eine – die App lernt daraus und ordnet ähnliche Rezepte künftig selbst zu.</p>' : '') + '</section>' +
        (offen.length ? '<div class="group">' + offen.map(function (e) { return '<div class="katzeile">' + recipeRow(e) + '<button class="btn soft small" data-a="kat-waehlen" data-id="' + esc(e.id) + '">Kategorie wählen</button></div>'; }).join("") + '</div>'
          : '<div class="group empty">' + ic("check") + '<p class="muted small">Alles zugeordnet.</p></div>');
    }
    if (UI.cat) {
      var list = filteredList(all.filter(function (e) { return inCat(e, UI.cat); }));
      var sortSeg = '<div class="seg" role="group" aria-label="Sortierung">' + [["neu", "Neueste"], ["zeit", "Schnellste"], ["vorrat", "Vorrat"], ["az", "A–Z"]].filter(function (x) { return x[0] !== "vorrat" || fnAn("vorrat"); }).map(function (x) {
        return '<button data-a="sort" data-v="' + x[0] + '" aria-pressed="' + (UI.sort === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div>';
      return '<header class="topbar"><button class="iconbtn" data-a="cat-back" aria-label="Zurück">' + ic("back") + '</button></header>' +
        '<section class="hero"><h1>' + esc(UI.cat) + '</h1><p class="small muted">' + list.length + (list.length === 1 ? " Rezept" : " Rezepte") + '</p></section>' +
        (list.length > 1 ? sortSeg : '') +
        (list.length ? '<div class="group">' + list.map(recipeRow).join("") + '</div>' : '<div class="group empty">' + ic(GANG_ICON[UI.cat] || "g_haupt") + '<p class="muted small">In dieser Kategorie ist noch nichts.</p></div>') +
        ausblendHinweis(alle.filter(function (e) { return inCat(e, UI.cat); }));
    }
    return "";
  }
  function katZahlen(all) { var z = {}; KAT_ORDER.forEach(function (c) { z[c] = all.filter(function (e) { return inCat(e, c); }).length; }); return z; }
  // Startseite: eine Reihe zum Wischen, nur Kategorien mit Rezepten; Aussehen wie im Baukasten gewählt
  function katReihe(all) {
    var z = katZahlen(all), art = dz("kat"), l = KAT_ORDER.filter(function (c) { return z[c]; }); if (!l.length) return "";
    return '<section class="sec katplatz"><div class="sec-head"><h2>Kategorien</h2>' + (art === "fotos" ? '<span class="small muted">Beispielbilder (KI)</span>' : '') + '</div><div class="katreihe ' + art + '">' + l.map(function (c) {
      return '<button class="cat" data-a="cat" data-c="' + esc(c) + '">' + (art === "fotos" ? '<span class="bildf" aria-hidden="true" style="background-image:url(bilder/' + KAT_BILD[c] + '.jpg)"></span>' : art === "symbole" ? '<span class="glyph" aria-hidden="true">' + ic(GANG_ICON[c]) + '</span>' : '') + '<span><b>' + esc(c) + '</b><span class="c">' + z[c] + (art === "liste" ? '' : z[c] === 1 ? " Rezept" : " Rezepte") + '</span></span></button>'; }).join("") + '</div></section>';
  }
  // In der offenen Suche: eigene Listen und alle Kategorien
  function katGitter(all) {
    var counts = katZahlen(all), nd = nichtDiaetName() ? nichtDiaetListe().length : 0;
    return (function () { var ks = Object.keys(S.listen).sort(function (a, b) { return S.listen[a].name.localeCompare(S.listen[b].name, "de"); });
        return ks.length ? '<section class="sec"><div class="sec-head"><h2>Deine Listen</h2></div><div class="group">' + ks.map(function (k) {
          var n = all.filter(function (e) { return S.listen[k].ids.indexOf(e.id) !== -1; }).length;
          return '<button class="row" data-a="liste-zeigen" data-k="' + esc(k) + '">' + ic("grid") + '<span class="main"><span class="title">' + esc(S.listen[k].name) + '</span><span class="sub">' + n + (n === 1 ? " Rezept" : " Rezepte") + '</span></span>' + ic("chev", "chev") + '</button>';
        }).join("") + '</div></section>' : ''; })() +
      (function () { var n = all.filter(katOffen).length; return n ? '<div class="group"><button class="row" data-a="cat" data-c="__offen">' + ic("info") + '<span class="main"><span class="title">Nicht zugeordnet</span><span class="sub">' + n + (n === 1 ? " Rezept" : " Rezepte") + ' – Kategorie wählen, die App lernt mit</span></span>' + ic("chev", "chev") + '</button></div>' : ''; })() +
      (nd ? '<div class="group"><button class="row" data-a="schnell-chip" data-k="nichtdiaet">' + ic("info") + '<span class="main"><span class="title">' + esc(nichtDiaetName()) + '</span><span class="sub">' + nd + (nd === 1 ? " Rezept" : " Rezepte") + '</span></span>' + ic("chev", "chev") + '</button></div>' : '') +
      '<div class="sec-head"><h2>Kategorien</h2><button class="link" data-a="schnell-chip" data-k="alle">Alle Rezepte</button></div>' +
      (dz("kat") === "liste" ? '<div class="group katplatz">' + KAT_ORDER.map(function (c) { return '<button class="row cat-zeile" data-a="cat" data-c="' + esc(c) + '"' + (counts[c] ? '' : ' disabled style="opacity:.5"') + '><span class="main"><span class="title">' + esc(c) + '</span></span><span class="muted num">' + (counts[c] === 1 ? "1 Rezept" : counts[c] + " Rezepte") + '</span></button>'; }).join("") + '</div>' :
      dz("kat") === "fotos" ? '<div class="catgrid catfoto katplatz">' + KAT_ORDER.map(function (c) { return '<button class="cat" data-a="cat" data-c="' + esc(c) + '"' + (counts[c] ? '' : ' disabled') + '><span class="bildf" aria-hidden="true" style="background-image:url(bilder/' + KAT_BILD[c] + '.jpg)"></span><span><b>' + esc(c) + '</b><span class="c">' + (counts[c] === 1 ? "1 Rezept" : counts[c] + " Rezepte") + '</span></span></button>'; }).join("") + '</div><p class="foot">Beispielbilder (KI)</p>' :
      '<div class="catgrid katplatz">' + KAT_ORDER.map(function (c) {
        return '<button class="cat" data-a="cat" data-c="' + esc(c) + '"' + (counts[c] ? '' : ' disabled') + '><span class="glyph" aria-hidden="true">' + ic(GANG_ICON[c]) + '</span><span><b>' + esc(c) + '</b><span class="c">' + (counts[c] === 1 ? "1 Rezept" : counts[c] + " Rezepte") + '</span></span></button>';
      }).join("") + '</div>') +
      ausblendHinweis(entries());
  }

