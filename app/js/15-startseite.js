  // ------------------------------------------------------------------ Startseite (Jakob, 26.12.: Gericht, Einkauf und Vorrat, Woche, Kategorien zum Wischen, neu gespeichert; alles Weitere hinter der Lupe)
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
  // Geplante Rezepte der Woche als kleine Karten zum Wischen 
  function wocheBlock(mine) {
    if (!fnAn("woche")) return "";
    var karten = planKarten();
    if (!karten.length) return mine.length < 2 ? "" : '<section class="sec woche"><div class="sec-head"><h2>Diese Woche</h2></div><div class="group"><button class="row" data-a="woche-vorschlag">' + ic("clock") + '<span class="main"><span class="title">Woche vorschlagen</span><span class="sub">Gerichte mit gemeinsamen Zutaten</span></span>' + ic("chev", "chev") + '</button></div></section>'; // ohne Plan ist das der Weg zum Planen
    var oben = heuteKarten(mine).filter(function (k) { return k.d; }), rest = dz("heute") === "wischen" ? karten : karten.filter(function (k) { return !oben.length || k.d !== oben[0].d || k.id !== oben[0].id; }), art = dz("liste");
    var kopf = '<div class="sec-head"><h2>Diese Woche</h2><span style="display:flex;gap:12px;align-items:baseline">' + (karten.length > 1 && fnAn("einkauf") ? '<button class="link" data-a="plan-einkauf">Alles einkaufen</button>' : '<span class="small muted">' + karten.length + ' geplant</span>') + '<button class="link" data-a="share-plan">Teilen</button></span></div>';
    var kauf = function (k) { return fnAn("einkauf") && !k.ok && wocheStand(k).missing ? '<button class="ibtn" data-a="woche-einkauf" data-id="' + esc(k.id) + '" aria-label="' + esc(titleOf(S.recipes[k.id])) + ': fehlende Zutaten einkaufen">' + ic("bag") + '</button>' : ''; };
    var mehr = '<div class="group"><button class="row" data-a="woche-vorschlag">' + ic("clock") + '<span class="main"><span class="title">Weitere Gerichte planen</span><span class="sub">Vorschläge mit gemeinsamen Zutaten</span></span>' + ic("chev", "chev") + '</button></div>';
    if (!rest.length) return '<section class="sec woche">' + kopf + mehr + '</section>';
    return '<section class="sec woche">' + kopf + '<div class="' + (art === "spalten" ? "wspalten" : art === "karten" ? "wkarten" : "group") + '">' + rest.map(function (k) {
      var e = S.recipes[k.id], t = '<span class="wtag">' + esc(k.tag) + '</span><span class="title">' + esc(titleOf(e)) + '</span>', auf = 'data-a="open" data-id="' + esc(k.id) + '"';
      if (art === "karten") return '<div class="hk' + (bildUrl(e) ? '' : ' ohnebild') + '">' + bildFlaeche(e) + '<button class="auf" ' + auf + ' aria-label="' + esc(titleOf(e)) + '"></button><div class="inhalt"><div>' + t + '<span class="sub">' + esc(gerichtInfo(k)) + '</span></div></div>' + kauf(k) + '</div>';
      return '<div' + (art === "spalten" ? '' : ' class="wz"') + '><button class="wk-main" ' + auf + '>' + bildFlaeche(e) + '<span style="min-width:0">' + t + '<span class="sub">' + esc(gerichtInfo(k)) + '</span></span></button>' + kauf(k) + '</div>';
    }).join("") + '</div>' + mehr + '</section>';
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
  function viewRezepte() {
    var all = entries();
    var mine = sichtbare(all), kat = katSeite(); if (kat) return kat;
    if (UI.homeSuche) return suchSeite(mine);
    var acts = '<div class="acts">' +
      '<button class="iconbtn" data-a="home-suche" aria-label="Rezepte suchen">' + ic("search") + '</button>' +
      '<button class="iconbtn" data-a="profil" aria-label="Ich und Haushalt">' + ic("person") + '</button>' +
      '<button class="iconbtn" data-a="settings" aria-label="Einstellungen">' + ic("gear") + '</button></div>';
    var gruss = '<header class="topbar"><span class="datum">' + esc(greeting()) + (all.length ? '<br>' + all.length + (all.length === 1 ? " Rezept" : " Rezepte") : "") + '</span>' + acts + '</header>', head = gruss + '<h1 class="titelzeile">Was kochen wir?</h1>';
    if (!all.length) return head + guide("start") + '<div class="group empty">' + ic("book") + '<p><b>Noch keine Rezepte.</b></p><p class="muted small">Neue Rezepte kommen über das + unten rechts – aus Instagram oder als Text. Schon viele auf Instagram gespeichert? Hol alle auf einmal.</p><div class="btnrow"><button class="btn accent" data-a="tab" data-t="neu">Rezept hinzufügen</button><button class="btn soft" data-a="export-anleitung">Alle aus Instagram holen</button></div></div>';
    planAufraeumen();
    // Höchstens ein Hinweis, über der Woche (Übersetzen wird hier nicht angezeigt)
    var geteilt = UI.shareBanner && !UEB.laeuft ? '<div class="banner">' + ic("share") + '<div class="main"><b>Rezept aus Instagram geteilt?</b> Hier einfügen, dann ist es gespeichert.</div><button class="btn accent" data-a="share-paste">Einfügen</button></div>' : "";
    var banner = [geteilt, onboardBanner(), designBanner(), lernBanner(), kurzbefehlBanner(), backupBanner()].filter(Boolean)[0] || "";
    var neu = mine.slice(0, 3);
    var neuBlock = neu.length ? '<section class="sec"><div class="sec-head"><h2>Neu gespeichert</h2><button class="link" data-a="schnell" data-k="alle">Alle Rezepte</button></div><div class="group">' + neu.map(recipeRow).join("") + '</div></section>' : "";
    if (UI.bau) banner = "";
    var voll = dz("heute") === "voll" && heuteKarten(mine).length;
    return (voll ? heuteBlock(mine, gruss) : head) + banner + guide("start") + vermutetKarte() + (voll ? "" : heuteBlock(mine)) + (banner ? "" : kpKarte()) + kurzBlock(mine) + wocheBlock(mine) + katReihe(mine) + neuBlock + ausblendHinweis(all);
  }
  function relDay(ts) {
    if (!ts) return "";
    var d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 86400000);
    return d <= 0 ? "heute" : d === 1 ? "gestern" : "vor " + d + " Tagen";
  }
