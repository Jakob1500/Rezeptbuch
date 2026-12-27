  // ------------------------------------------------------------------ Ansicht: Rezepte
  function backupBanner() {
    var due = S.meta.lastChange > S.meta.lastBackup && Date.now() - S.meta.lastBackup > 24 * 3600 * 1000 && Object.keys(S.recipes).some(function (id) { return !S.recipes[id].example; });
    if (!due) return "";
    return '<div class="banner">' + ic("cloud") + '<div class="main"><b>Sicherung fällig.</b> Seit der letzten Sicherung hat sich etwas geändert.</div><button class="btn accent" data-a="backup">Sichern</button></div>';
  }
  function activeFilters() { return Object.keys(UI.filter).filter(function (g) { return UI.filter[g]; }); }
  function filteredList(all, eigeneReihenfolge, auchNie) { // auchNie: auch Rezepte mit Zutaten, die man nie will
    var q = UI.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var list = all.filter(function (e) {
      var r = e.recipe;
      if (!auchNie && !UI.alleZeigen && !ohneOk(r, S.prefs.ohne) || !ohneOk(r, UI.ohne)) return false;
      for (var g in UI.filter) { if (UI.filter[g] && !(r.labels || []).some(function (l) { return l.gruppe === g && (l.label === UI.filter[g] || (UI.filter[g] === "vegetarisch" && l.label === "vegan")); })) return false; }
      if (!q.length) return true;
      var hay = (titleOf(e) + " " + (r.titleOriginal || "") + " " + r.source.account + " " + r.ingredients.map(function (i) { return i.name + " " + (i.nameOriginal || "") + " " + (i.marke || ""); }).join(" ") + " " + (r.labels || []).map(function (l) { return l.label; }).join(" ")).toLowerCase();
      return q.every(function (w) { return hay.indexOf(w) !== -1; });
    });
    var big = 1e9;
    var by = {
      neu: function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); },
      az: function (a, b) { return titleOf(a).localeCompare(titleOf(b), "de"); },
      zeit: function (a, b) { return (a.recipe.timeTotal || big) - (b.recipe.timeTotal || big); },
      vorrat: function (a, b) { return missingOf(a.recipe).missing - missingOf(b.recipe).missing; }
    };
    return eigeneReihenfolge ? list : list.sort(by[UI.sort] || by.neu);
  }
  function tile(e, sub) {
    var r = e.recipe;
    return '<button class="tile" data-a="open" data-id="' + esc(e.id) + '">' + glyph(r, e) + '<span class="title">' + esc(titleOf(e)) + '</span><span class="sub">' + sub + '</span></button>';
  }
  function tagKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function naechsteTage(n) { var out = [], d = new Date(); d.setHours(12, 0, 0, 0); for (var k = 0; k < n; k++) { out.push(new Date(d)); d.setDate(d.getDate() + 1); } return out; }
  function tagName(d, k) { return k === 0 ? "Heute" : k === 1 ? "Morgen" : d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" }); }
  function planDieseWoche() {
    return naechsteTage(7).map(function (d, k) { var key = tagKey(d); return { key: key, name: tagName(d, k), ids: (S.plan[key] || []).filter(function (id) { return S.recipes[id]; }) }; });
  }
  function planAufraeumen() {
    mahlPruefen(); var heute = tagKey(new Date()), weg = false;
    Object.keys(S.plan).forEach(function (d) { if (d < heute || !S.plan[d].length) { delete S.plan[d]; weg = true; } });
    if (weg) save("plan"); kinderAufraeumen(heute);
    Object.keys(S.meta.planOk || {}).forEach(function (k) { if (k.slice(0, 10) < heute) { delete S.meta.planOk[k]; save("meta"); } });
  }
  // Was fehlt für genau diesen Termin, wenn die Gerichte davor schon gekocht sind?
  function planFehlt(id, d) {
    var r = S.recipes[id].recipe, f = r.servings ? (portionenWahl(id) || defaultServings(r, d)) / r.servings : 1, res = {};
    planTermine().some(function (t) { if (t.id === id && t.d === d) return true; Object.keys(t.g).forEach(function (k) { res[k] = (res[k] || 0) + t.g[k]; }); return false; });
    var need = r.ingredients.filter(function (i) { return !i.optional && !i.teilrezept && !i.weg; });
    return { total: need.length, missing: need.filter(function (i) { return !vorratStand(i, function () { var g = K.zutatGramm(i, NW); return g == null ? null : g * f; }, res[V.schluessel(i)] || 0).da; }).length };
  }
  function planSheet(id) {
    var tage = planDieseWoche();
    sheet('<h2>Einplanen</h2><p class="small muted">' + esc(titleOf(S.recipes[id])) + '</p>' + guide("woche") +
      '<div class="wrapchips">' + tage.map(function (t) { var on = t.ids.indexOf(id) !== -1; return '<button class="chip' + (on ? " on" : "") + '" data-a="plan-tag" data-id="' + esc(id) + '" data-d="' + t.key + '" aria-pressed="' + on + '">' + esc(t.name) + '</button>'; }).join("") + '</div>' +
      (kinderListe().length && tage.some(function (t) { return t.ids.indexOf(id) !== -1; }) ? '<section class="sec"><div class="sec-head"><h2>Wer isst mit?</h2></div>' + tage.filter(function (t) { return t.ids.indexOf(id) !== -1; }).map(function (t) { return '<div class="field"><label>' + esc(t.name) + '</label>' + esserFeld(id, t.key, "plan") + '</div>'; }).join("") + '</section>' : '') +
      '<button class="btn soft" data-a="close-sheet">Fertig</button>');
  }
  function listenSheet(id) {
    var keys = Object.keys(S.listen).sort(function (a, b) { return S.listen[a].name.localeCompare(S.listen[b].name, "de"); });
    sheet('<h2>Zu Liste hinzufügen</h2><p class="small muted">' + esc(titleOf(S.recipes[id])) + '</p>' + guide("listen") +
      (keys.length ? '<div class="group">' + keys.map(function (k) {
        var on = S.listen[k].ids.indexOf(id) !== -1;
        return '<div class="row"><span class="main"><span class="title">' + esc(S.listen[k].name) + '</span><span class="sub">' + S.listen[k].ids.length + (S.listen[k].ids.length === 1 ? " Rezept" : " Rezepte") + '</span></span>' +
          '<button class="toggle" role="switch" aria-checked="' + on + '" aria-label="In ' + esc(S.listen[k].name) + '" data-a="liste-tag" data-id="' + esc(id) + '" data-k="' + esc(k) + '"></button></div>';
      }).join("") + '</div>' : '') +
      '<div class="addrow"><input class="input" id="liste-neu" placeholder="Neue Liste, z. B. Weihnachten" autocomplete="off" enterkeyhint="done" maxlength="40"><button class="btn soft" data-a="liste-neu" data-id="' + esc(id) + '">Anlegen</button></div>' +
      '<button class="btn soft" data-a="close-sheet">Fertig</button>');
  }
  function listeNeu(id) {
    var el = $("#liste-neu"), name = el ? el.value.replace(/\s+/g, " ").trim().slice(0, 40) : "";
    if (!name) return;
    var k = "l" + Date.now().toString(36);
    S.listen[k] = { name: name, ids: id ? [id] : [], at: Date.now() };
    save("listen"); listenSheet(id); toast("Liste „" + name + "“ angelegt");
  }
