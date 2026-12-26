  // ------------------------------------------------------------------ Startseite (Jakob, 26.10.: Variante C mit Woche, sechs Schnellzugriffen und Suche hinter der Lupe)
  var SCHNELL = [["neu", "Zuletzt hinzugefügt", "plus"], ["gekocht", "Zuletzt gekocht", "clock"], ["fav", "Favoriten", "heart"], ["schnell", "Schnell", "bolt"], ["vorrat", "Mit deinem Vorrat", "jar"], ["nie", "Noch nie gekocht", "neu"], ["lange", "Lange nicht gekocht", "history"]];
  var SCHNELL_NAME = {}; SCHNELL.forEach(function (x) { SCHNELL_NAME[x[0]] = x[1]; });
  // Rezepte eines Schnellzugriffs, in seiner eigenen Reihenfolge (null = alle, normal sortiert)
  function schnellListe(k, mine) {
    if (k === "neu") return mine.filter(function (e) { return !e.example && e.addedAt; }).sort(function (a, b) { return b.addedAt - a.addedAt; }).slice(0, 30);
    if (k === "gekocht") return mine.filter(function (e) { return e.lastCooked; }).sort(function (a, b) { return b.lastCooked - a.lastCooked; });
    if (k === "fav") return mine.filter(function (e) { return e.fav; });
    if (k === "schnell") return mine.filter(function (e) { return e.recipe.timeTotal && e.recipe.timeTotal <= schnellGrenze() && K.completeness(e.recipe).enough && e.nochmal !== false; }).sort(function (a, b) { return a.recipe.timeTotal - b.recipe.timeTotal; });
    if (k === "vorrat") return mine.map(function (e) { return { e: e, m: missingOf(e.recipe) }; }).filter(function (x) { return x.m.total >= 3 && x.e.nochmal !== false && K.completeness(x.e.recipe).enough; })
      .sort(function (a, b) { return a.m.missing - b.m.missing || (a.e.recipe.timeTotal || 999) - (b.e.recipe.timeTotal || 999); }).map(function (x) { return x.e; });
    if (k === "nie") return mine.filter(function (e) { return !e.cooked && !e.lastCooked && !e.example && K.completeness(e.recipe).enough; });
    if (k === "lange") { var grenze = Date.now() - 21 * 864e5; return mine.filter(function (e) { return e.lastCooked && e.lastCooked < grenze && e.nochmal !== false; }).sort(function (a, b) { return a.lastCooked - b.lastCooked; }); }
    return null;
  }
  function schnellSub(k, list) {
    if (k === "schnell") return "bis " + schnellGrenze() + " Min.";
    if (k === "neu") { var wo = list.filter(function (e) { return e.addedAt > Date.now() - 7 * 864e5; }).length; return wo ? wo + " in den letzten 7 Tagen" : list.length ? "zuletzt " + relDay(list[0].addedAt) : "noch keine"; }
    if (k === "lange") return list.length ? "seit über 3 Wochen" : "noch keine";
    if (k === "vorrat") { var fast = list.filter(function (e) { return missingOf(e.recipe).missing <= 2; }).length; return fast ? fast + " fast komplett" : "noch keine"; }
    return list.length ? list.length + (list.length === 1 ? " Rezept" : " Rezepte") : "noch keine";
  }
  // Rezepte, die nicht zur eingestellten Ernährung passen (auch die bewusst gespeicherten) – eigenes Label in der Suche
  // Zeit unter der Woche (Erstbefragung E5): Grenze für „Schnell“; „egal“ = 20 Minuten wie bisher
  function schnellGrenze() { return S.prefs.zeitWoche || 20; }
  function nichtDiaetName() { return S.prefs.diet === "vegan" ? "Nicht vegan" : S.prefs.diet === "vegetarisch" ? "Nicht vegetarisch" : S.prefs.diet === "pescetarisch" ? "Nicht pescetarisch" : ""; }
  function passtZurDiaet(r) { var d = r.diet || []; return !(r.ingredients || []).length || d.indexOf(S.prefs.diet) !== -1 || (S.prefs.diet === "pescetarisch" && d.indexOf("vegetarisch") !== -1); }
  function nichtDiaetListe() { return nichtDiaetName() ? entries().filter(function (e) { return !e.example && !passtZurDiaet(e.recipe); }) : []; }
  function suchAktiv() { return !!(UI.q.trim() || activeFilters().length || UI.ohne.length || UI.chip); }
  // Dieselbe Suche auf „Rezepte“ (hinter der Lupe) und auf „Kategorien“ (oben)
  function suchKopf() {
    var nf = activeFilters().length + UI.ohne.length;
    return '<div class="toolbar"><label class="search"><span class="sr">Suche</span>' + ic("search") + '<input id="q" type="search" placeholder="Rezept, Zutat oder Creator" value="' + esc(UI.q) + '" autocomplete="off" enterkeyhint="search"></label>' +
      '<button class="fbtn" data-a="filters" aria-label="Filter">' + ic("sliders") + (nf ? '<span class="n">' + nf + '</span>' : '') + '</button></div>' + suchVorschlaege() +
      '<div class="schnellchips" role="group" aria-label="Schnellauswahl">' +
      '<button class="chip" data-a="schnell-chip" data-k="alle" aria-pressed="' + (UI.chip === "alle") + '">Alle</button>' +
      SCHNELL.map(function (x) { return '<button class="chip" data-a="schnell-chip" data-k="' + x[0] + '" aria-pressed="' + (UI.chip === x[0]) + '">' + ic(x[2]) + esc(x[1]) + '</button>'; }).join("") +
      (nichtDiaetName() && nichtDiaetListe().length ? '<button class="chip" data-a="schnell-chip" data-k="nichtdiaet" aria-pressed="' + (UI.chip === "nichtdiaet") + '">' + esc(nichtDiaetName()) + '</button>' : '') + '</div>' +
      (nf ? '<div class="wrapchips">' + activeFilters().map(function (g) { return '<button class="chip on" data-a="filter" data-g="' + esc(g) + '" data-v="' + esc(UI.filter[g]) + '" aria-label="Filter ' + esc(UI.filter[g]) + ' entfernen">' + esc(UI.filter[g]) + ic("x") + '</button>'; }).join("") +
        UI.ohne.map(function (w) { return '<button class="chip on" data-a="ohne-weg" data-w="' + esc(w) + '" aria-label="Ohne ' + esc(w) + ' entfernen">ohne ' + esc(w) + ic("x") + '</button>'; }).join("") + '</div>' : '');
  }
  function suchErgebnis(basis) {
    var all = entries();
    var mine = all.filter(function (e) { return dietOk(e.recipe); });
    var eigen = UI.chip === "nichtdiaet" ? nichtDiaetListe() : UI.chip && UI.chip !== "alle" ? schnellListe(UI.chip, mine) : null;
    var list = filteredList(eigen || (UI.q.trim() || activeFilters().length || UI.ohne.length ? all : (basis || mine)), !!eigen && UI.chip !== "fav");
    var sortSeg = !eigen && list.length > 1 ? '<div class="seg" role="group" aria-label="Sortierung">' + [["neu", "Neueste"], ["zeit", "Schnellste"], ["vorrat", "Vorrat"], ["az", "A–Z"]].map(function (x) {
      return '<button data-a="sort" data-v="' + x[0] + '" aria-pressed="' + (UI.sort === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div>' : '';
    var titel = eigen ? (UI.chip === "nichtdiaet" ? nichtDiaetName() : SCHNELL_NAME[UI.chip]) : UI.q.trim() || activeFilters().length || UI.ohne.length ? list.length + " gefunden" : "Alle Rezepte";
    var hidden = !UI.q.trim() && (S.prefs.diet !== "alles" || S.prefs.ohne.length) ? all.length - mine.length : 0;
    var ex = all.some(function (e) { return e.example; });
    return '<section class="sec"><div class="sec-head"><h2>' + esc(titel) + '</h2>' + (eigen ? '<span class="small muted">' + list.length + '</span>' : (activeFilters().length || UI.ohne.length ? '<button class="link" data-a="filter-reset">Filter löschen</button>' : '')) + '</div>' + sortSeg +
      (list.length ? '<div class="group">' + list.map(recipeRow).join("") + '</div>' :
        '<div class="group empty">' + ic("search") + '<p><b>Nichts gefunden.</b></p><p class="muted small">' + (eigen ? "Hier ist noch nichts." : "Andere Suche oder weniger Filter probieren.") + '</p></div>') +
      (hidden ? '<p class="foot">' + hidden + (hidden === 1 ? ' Rezept ist' : ' Rezepte sind') + ' ausgeblendet (' + esc([S.prefs.diet !== "alles" ? S.prefs.diet : "", S.prefs.ohne.length ? "ohne " + S.prefs.ohne.join(", ") : ""].filter(Boolean).join(" · ")) + '). Ändern kannst du das unter „Ich & Haushalt“.</p>' : '') +
      '</section>' +
      (ex && !eigen ? '<p class="foot">Die Rezepte mit „Beispiel“ sind Muster zum Ausprobieren. <button class="btn ghost" style="width:auto;display:inline;padding:0;min-height:0" data-a="remove-examples">Beispiele entfernen</button></p>' : '');
  }
  // Geplante Rezepte der Woche als kleine Karten zum Wischen (nur wenn etwas geplant ist)
  function wocheBlock(mine) {
    if (!fnAn("woche")) return "";
    var karten = planKarten(); if (!karten.length) return "";
    var oben = heuteKarten(mine).filter(function (k) { return k.d; }), rest = dz("heute") === "wischen" ? karten : karten.filter(function (k) { return !oben.length || k.d !== oben[0].d || k.id !== oben[0].id; }), art = dz("liste");
    var kopf = '<div class="sec-head"><h2>Diese Woche</h2><span style="display:flex;gap:12px;align-items:baseline">' + (karten.length > 1 && fnAn("einkauf") ? '<button class="link" data-a="plan-einkauf">Alles einkaufen</button>' : '<span class="small muted">' + karten.length + ' geplant</span>') + '<button class="link" data-a="share-plan">Teilen</button></span></div>';
    var kauf = function (k) { return fnAn("einkauf") && !k.ok && wocheStand(k).missing ? '<button class="ibtn" data-a="woche-einkauf" data-id="' + esc(k.id) + '" aria-label="' + esc(titleOf(S.recipes[k.id])) + ': fehlende Zutaten einkaufen">' + ic("bag") + '</button>' : ''; };
    if (!rest.length) return '<section class="sec woche">' + kopf + '<div class="group"><button class="row" data-a="woche-vorschlag">' + ic("clock") + '<span class="main"><span class="title">Weitere Gerichte planen</span><span class="sub">Vorschläge mit gemeinsamen Zutaten</span></span>' + ic("chev", "chev") + '</button></div></section>';
    return '<section class="sec woche">' + kopf + '<div class="' + (art === "spalten" ? "wspalten" : art === "karten" ? "wkarten" : "group") + '">' + rest.map(function (k) {
      var e = S.recipes[k.id], t = '<span class="wtag">' + esc(k.tag) + '</span><span class="title">' + esc(titleOf(e)) + '</span>', auf = 'data-a="open" data-id="' + esc(k.id) + '"';
      if (art === "karten") return '<div class="hk' + (bildUrl(e) ? '' : ' ohnebild') + '">' + bildFlaeche(e) + '<button class="auf" ' + auf + ' aria-label="' + esc(titleOf(e)) + '"></button><div class="inhalt"><div>' + t + '<span class="sub">' + esc(gerichtInfo(k)) + '</span></div></div>' + kauf(k) + '</div>';
      return '<div' + (art === "spalten" ? '' : ' class="wz"') + '><button class="wk-main" ' + auf + '>' + bildFlaeche(e) + '<span style="min-width:0">' + t + '<span class="sub">' + esc(gerichtInfo(k)) + '</span></span></button>' + kauf(k) + '</div>';
    }).join("") + '</div></section>';
  }
  function planKarten() {
    var l = []; if (!fnAn("woche")) return l;
    planDieseWoche().forEach(function (t) { t.ids.forEach(function (id) { l.push({ tag: t.name, id: id, d: t.key, ok: !!(S.meta.planOk || {})[t.key + "|" + id] }); }); });
    if (UI.bau && l.length < 3) { var tage = naechsteTage(7); sichtbare(entries()).filter(function (e) { return !l.some(function (k) { return k.id === e.id; }); }).slice(0, 4 - l.length).forEach(function (e) { var n = l.length; l.push({ tag: tagName(tage[n], n), id: e.id, d: tagKey(tage[n]) }); }); } // Vorschau im Baukasten, wird nicht gespeichert
    return l;
  }
  function wocheStand(k) { return k.d ? planFehlt(k.id, k.d) : missingOf(S.recipes[k.id].recipe); }
  function gerichtInfo(k) {
    if (k.ok) return "Gekocht"; var z = zeitAnzeige(S.recipes[k.id]).min, m = wocheStand(k), w = k.d ? esser(k.id, k.d) : "alle";
    return [w === "kind" ? "Nur Kinder" : w === "gross" ? "Ohne Kinder" : "", z ? fmtMin(z) + " " + minUnit(z) : "", m.total ? (m.missing ? (m.missing === 1 ? "1 Zutat fehlt" : m.missing + " Zutaten fehlen") : "alles da") : ""].filter(Boolean).join(", ");
  }
  // Oben auf der Startseite: das nächste geplante Gericht, sonst eine Idee, für die viel da ist (einen Tag lang dieselbe)
  function heuteKarten(mine) {
    var l = planKarten().filter(function (k) { return !k.ok; }), wischen = dz("heute") === "wischen"; if (l.length && (!wischen || l.length > 1)) return wischen ? l : l.slice(0, 1);
    var tag = tagKey(new Date()), frisch = Date.now() - 6 * 864e5;
    if (!UI.ideen || UI.ideen.tag !== tag || UI.ideen.n !== mine.length || UI.ideen.ids.some(function (id) { return !mine.some(function (e) { return e.id === id; }); })) {
      var w = mine.filter(function (e) { return e.nochmal !== false && !(e.lastCooked > frisch) && K.completeness(e.recipe).enough && (!/Getränk|Sauce & Dip|Dessert|Snack|Backen|Beilage/.test(e.recipe.category)); }).map(function (e) { var m = missingOf(e.recipe); return { id: e.id, a: m.total ? m.missing / m.total : 1 }; }).sort(function (a, b) { return a.a - b.a; }).slice(0, 8);
      var dreh = w.length ? new Date().getDate() % Math.min(w.length, 5) : 0; UI.ideen = { tag: tag, n: mine.length, ids: w.slice(dreh).concat(w.slice(0, dreh)).map(function (x) { return x.id; }) };
    }
    return l.concat(UI.ideen.ids.filter(function (id) { return !l.some(function (k) { return k.id === id; }); }).slice(0, wischen ? 5 : 1).map(function (id) { return { tag: "Idee für heute", id: id }; }));
  }
  function heuteBlock(mine, kopf) {
    var art = dz("heute"), l = heuteKarten(mine); if (!l.length) return "";
    var karte = function (k) {
      var e = S.recipes[k.id], auf = ' data-a="open" data-id="' + esc(k.id) + '"', titel = esc(titleOf(e)), info = esc(gerichtInfo(k)), kauf = k.d && fnAn("einkauf") && wocheStand(k).missing;
      if (art === "titel" || art === "wischen") return '<button class="hbild"' + auf + ' aria-label="' + titel + '">' + bildFlaeche(e) + '</button><div class="htext"><div><span class="wann">' + esc(k.tag) + '</span><span class="title">' + titel + '</span><span class="sub">' + info + '</span></div>' + (art === "titel" ? '<button class="btn accent"' + auf + '>Kochen</button>' : '') + '</div>';
      return '<section class="hk' + (art === "voll" ? ' voll' : '') + (bildUrl(e) ? '' : ' ohnebild') + '">' + bildFlaeche(e) + '<button class="auf"' + auf + ' aria-label="' + titel + '"></button><div class="inhalt">' + (art === "voll" ? kopf : '<span class="wann">' + esc(k.tag) + '</span>') + '<div>' + (art === "voll" ? '<span class="wann">' + esc(k.tag) + '</span>' : '') + '<span class="title">' + titel + '</span><span class="sub">' + info + '</span><div class="hakt"><button class="glasbtn"' + auf + '>' + ic("play") + 'Kochen</button>' + (kauf ? '<button class="glasbtn" data-a="woche-einkauf" data-id="' + esc(k.id) + '">' + ic("bag") + 'Einkaufen</button>' : '') + '</div></div></div></section>';
    };
    if (art === "wischen") return '<section class="wisch" aria-label="Gerichte zum Wischen">' + l.map(function (k) { return '<div>' + karte(k) + '</div>'; }).join("") + '</section>';
    return art === "titel" ? '<section class="sec">' + karte(l[0]) + '</section>' : karte(l[0]);
  }
  function kurzBlock(mine) {
    var art = dz("kurz"), z = []; if (art === "aus") return UI.bau ? '<div class="kurzplatz"></div>' : "";
    if (fnAn("einkauf")) { var n = shoppingItems().concat(extraItems()).filter(function (i) { return !i.have && !S.shopping.done[i.key]; }).length; z.push(["einkauf", "bag", "Einkauf", n ? n + (n === 1 ? " Ding" : " Dinge") : "Liste leer"]); }
    if (fnAn("vorrat")) { var v = mine.filter(function (e) { var m = missingOf(e.recipe); return m.total >= 3 && !m.missing; }).length; z.push(["vorrat", "jar", "Vorrat", v ? "reicht für " + v : "ansehen"]); }
    if (!z.length) return "";
    if (art === "zeilen") return '<div class="group kurzplatz">' + z.map(function (x) { return '<button class="row" data-a="tab" data-t="' + x[0] + '"><span class="main"><span class="title">' + x[2] + '</span></span><span class="muted">' + x[3] + '</span></button>'; }).join("") + '</div>';
    return '<div class="kurz kurzplatz">' + z.map(function (x) { return '<button data-a="tab" data-t="' + x[0] + '"><span class="ki">' + ic(x[1]) + '</span><span><b>' + x[2] + '</b><span class="sub">' + x[3] + '</span></span></button>'; }).join("") + '</div>';
  }
  // Reste-Suche „Ich habe …“ (C8)
  function resteSheet() {
    var q = UI.reste || "", res = q ? K.resteSuche(entries().filter(function (e) { return dietOk(e.recipe); }), q, { hat: haveKey }).slice(0, 12) : [];
    sheet('<h2>Was hast du noch?</h2><p class="small muted">Zutaten mit Komma trennen.</p>' +
      '<div class="addrow"><input class="input" id="reste-q" placeholder="z. B. Zucchini, Feta, Reis" value="' + esc(q) + '" autocomplete="off" enterkeyhint="search" aria-label="Zutaten, die du hast"><button class="btn accent" style="width:auto" data-a="reste-suchen">Suchen</button></div>' +
      (q ? (res.length ? '<div class="group">' + res.map(function (x) {
        return '<button class="row" data-a="open" data-id="' + esc(x.e.id) + '"><span class="main"><span class="title">' + esc(titleOf(x.e)) + '</span><span class="sub">Mit ' + esc(x.treffer.join(", ")) + (x.fehlt.length ? ' · es fehlt: ' + esc(x.fehlt.slice(0, 4).join(", ")) + (x.fehlt.length > 4 ? " …" : "") : ' · sonst alles da') + '</span></span>' + ic("chev", "chev") + '</button>';
      }).join("") + '</div>' : '<p class="muted">Kein Rezept mit diesen Zutaten.</p>') : '') +
      '<button class="btn soft" data-a="close-sheet">Schließen</button>');
    if (!q) setTimeout(function () { var el = $("#reste-q"); if (el) el.focus(); }, 60);
  }
  // Woche vorschlagen (C10): Rezepte, die sich Zutaten teilen
  function wocheVorschlag() {
    var mine = entries().filter(function (e) { return dietOk(e.recipe) && !e.example; });
    var seed = UI.wocheSeed || 0, schon = {}; planDieseWoche().forEach(function (t) { t.ids.forEach(function (id) { schon[id] = 1; }); });
    // „Anderer Vorschlag“: zuletzt vorgeschlagene Rezepte weglassen
    var weg = seed && UI.wocheLetzte ? UI.wocheLetzte : [];
    return K.wochenVorschlag(mine.filter(function (e) { return !schon[e.id] && weg.indexOf(e.id) === -1; }), { anzahl: 4, hat: haveKey, punkte: kpAn() ? (function () { var a = kpAuswertung(), z = kpDaten().ziele; return function (e) { return KP.punkte(kpGramm(e.recipe), a, z); }; })() : null });
  }
  function wocheSheet() {
    var v = wocheVorschlag(); UI.wocheAktuell = v.rezepte.map(function (e) { return e.id; });
    var frei = planDieseWoche().filter(function (t) { return !t.ids.length; });
    sheet('<h2>Woche vorschlagen</h2><p class="small muted">' + (v.rezepte.length ? 'Diese Rezepte teilen sich Zutaten – das macht die Einkaufsliste kürzer und es bleibt weniger übrig.' : 'Dafür braucht die App mindestens zwei vollständige Rezepte.') + '</p>' +
      (v.rezepte.length ? '<div class="group">' + v.rezepte.map(function (e, k) {
        var m = missingOf(e.recipe);
        return '<button class="row" data-a="open" data-id="' + esc(e.id) + '"><span class="main"><span class="title">' + esc(titleOf(e)) + '</span><span class="sub">' + esc((frei[k] ? frei[k].name + " · " : "") + (m.total ? (m.missing ? m.missing + " fehlen" : "alles da") : "")) + '</span></span>' + ic("chev", "chev") + '</button>';
      }).join("") + '</div>' + (v.geteilt.length ? '<p class="small">Gemeinsam: ' + esc(v.geteilt.slice(0, 8).join(", ")) + '</p>' : '') + kpWoche(v.rezepte) +
      '<div class="btnrow"><button class="btn accent" data-a="woche-nehmen">' + ic("clock") + 'Einplanen</button><button class="btn soft" data-a="woche-neu">Anderer Vorschlag</button></div>' : '') +
      '<button class="btn ghost" data-a="close-sheet">Schließen</button>');
  }
  function wocheNehmen() {
    var frei = planDieseWoche().filter(function (t) { return !t.ids.length; }), ids = UI.wocheAktuell || [], n = 0;
    ids.forEach(function (id, k) { var t = frei[k]; if (!t) return; (S.plan[t.key] = S.plan[t.key] || []).push(id); n++; });
    UI.wocheLetzte = ids; ids.slice(0, n).forEach(kindNeueRunde); save("plan"); render(); if (!kindWocheSheet(ids.slice(0, n))) closeSheet(); toast(n ? n + " Rezepte eingeplant · „Alles einkaufen“ steht bei „Diese Woche“" : "Diese Woche ist schon voll");
  }
  // Kacheln auf der Startseite: Auswahl per langem Drücken anpassen (wie auf dem iPhone-Home-Bildschirm)
  var KACHEL_EXTRA = [["reste", "Ich habe …", "search", "Reste verwerten", "reste"], ["woche", "Woche vorschlagen", "clock", "mit gemeinsamen Zutaten", "woche-vorschlag"]];
  var KACHEL_STANDARD = ["neu", "fav", "schnell", "vorrat", "woche", "gekocht"];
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
      html += weg.length ? '<p class="small muted" style="margin:12px 4px 6px">Hinzufügen:</p><div class="wrapchips">' + weg.map(function (x) { return '<button class="chip" data-a="kachel-dazu" data-k="' + x.k + '">＋ ' + esc(x.titel) + '</button>'; }).join("") + '</div>' : '<p class="small muted" style="margin:12px 4px">Alle Kacheln sind auf der Startseite.</p>';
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
  function viewRezepte() {
    var all = entries();
    var mine = sichtbare(all);
    var acts = '<div class="acts">' +
      '<button class="iconbtn" data-a="' + (UI.homeSuche ? 'suche-zu' : 'home-suche') + '" aria-label="' + (UI.homeSuche ? 'Suche schließen' : 'Rezepte suchen') + '">' + ic(UI.homeSuche ? "x" : "search") + '</button>' +
      '<button class="iconbtn" data-a="profil" aria-label="Ich und Haushalt">' + ic("person") + '</button>' +
      '<button class="iconbtn" data-a="settings" aria-label="Einstellungen">' + ic("gear") + '</button></div>';
    var gruss = '<header class="topbar"><span class="datum">' + esc(greeting()) + (all.length ? '<br>' + all.length + (all.length === 1 ? " Rezept" : " Rezepte") : "") + '</span>' + acts + '</header>', head = gruss + '<h1 class="titelzeile">Was kochen wir?</h1>';
    if (UI.homeSuche) return '<header class="topbar"><h1>Rezepte</h1>' + acts + '</header>' + suchKopf() + suchErgebnis(mine);
    if (!all.length) return head + guide("start") + '<div class="group empty">' + ic("book") + '<p><b>Noch keine Rezepte.</b></p><p class="muted small">Neue Rezepte kommen über das + unten rechts – aus Instagram oder als Text. Schon viele auf Instagram gespeichert? Hol alle auf einmal.</p><div class="btnrow"><button class="btn accent" data-a="tab" data-t="neu">Rezept hinzufügen</button><button class="btn soft" data-a="export-anleitung">Alle aus Instagram holen</button></div></div>';
    planAufraeumen();
    // Höchstens ein Hinweis, über der Woche (Übersetzen wird hier nicht angezeigt)
    var geteilt = UI.shareBanner && !UEB.laeuft ? '<div class="banner">' + ic("share") + '<div class="main"><b>Rezept aus Instagram geteilt?</b> Hier einfügen, dann ist es gespeichert.</div><button class="btn accent" data-a="share-paste">Einfügen</button></div>' : "";
    var banner = [geteilt, onboardBanner(), designBanner(), lernBanner(), kurzbefehlBanner(), backupBanner()].filter(Boolean)[0] || "";
    var kacheln = kachelBlock(mine);
    var neu = mine.slice(0, 3);
    var neuBlock = neu.length ? '<section class="sec"><div class="sec-head"><h2>Neu gespeichert</h2><button class="link" data-a="schnell" data-k="alle">Alle Rezepte</button></div><div class="group">' + neu.map(recipeRow).join("") + '</div></section>' : "";
    if (UI.bau) banner = "";
    var voll = dz("heute") === "voll" && heuteKarten(mine).length;
    return (voll ? heuteBlock(mine, gruss) : head) + banner + guide("start") + vermutetKarte() + (voll ? "" : heuteBlock(mine)) + (banner ? "" : kpKarte()) + kurzBlock(mine) + wocheBlock(mine) + kacheln + neuBlock + ausblendHinweis(all);
  }
  function relDay(ts) {
    if (!ts) return "";
    var d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 86400000);
    return d <= 0 ? "heute" : d === 1 ? "gestern" : "vor " + d + " Tagen";
  }
