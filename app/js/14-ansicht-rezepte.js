  // ------------------------------------------------------------------ Ansicht: Rezepte
  function backupBanner() {
    var due = S.meta.lastChange > S.meta.lastBackup && Date.now() - S.meta.lastBackup > 24 * 3600 * 1000 && Object.keys(S.recipes).some(function (id) { return !S.recipes[id].example; });
    if (!due) return "";
    return '<div class="banner">' + ic("cloud") + '<div class="main"><b>Sicherung fällig.</b> Seit der letzten Sicherung hat sich etwas geändert.</div><button class="btn accent" data-a="backup">Sichern</button></div>';
  }
  function activeFilters() { return Object.keys(UI.filter).filter(function (g) { return UI.filter[g]; }); }
  function filteredList(all, eigeneReihenfolge) {
    var q = UI.q.trim().toLowerCase();
    var list = all.filter(function (e) {
      var r = e.recipe;
      if (!ohneOk(r, S.prefs.ohne) || !ohneOk(r, UI.ohne)) return false;
      for (var g in UI.filter) { if (UI.filter[g] && !(r.labels || []).some(function (l) { return l.gruppe === g && (l.label === UI.filter[g] || (UI.filter[g] === "vegetarisch" && l.label === "vegan")); })) return false; }
      if (!q) return true;
      var hay = (titleOf(e) + " " + (r.titleOriginal || "") + " " + r.source.account + " " + r.ingredients.map(function (i) { return i.name + " " + (i.nameOriginal || "") + " " + (i.marke || ""); }).join(" ") + " " + (r.labels || []).map(function (l) { return l.label; }).join(" ")).toLowerCase();
      return hay.indexOf(q) !== -1;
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
    if (weg) save("plan");
    Object.keys(S.meta.planOk || {}).forEach(function (k) { if (k.slice(0, 10) < heute) { delete S.meta.planOk[k]; save("meta"); } });
  }
  // Was fehlt für genau diesen Termin, wenn die Gerichte davor schon gekocht sind?
  function planFehlt(id, d) {
    var r = S.recipes[id].recipe, f = r.servings ? (UI.servings[id] || defaultServings(r)) / r.servings : 1, res = {};
    planTermine().some(function (t) { if (t.id === id && t.d === d) return true; Object.keys(t.g).forEach(function (k) { res[k] = (res[k] || 0) + t.g[k]; }); return false; });
    var need = r.ingredients.filter(function (i) { return !i.optional && !i.teilrezept; });
    return { total: need.length, missing: need.filter(function (i) { return !vorratStand(i, function () { var g = K.zutatGramm(i, NW); return g == null ? null : g * f; }, res[V.schluessel(i)] || 0).da; }).length };
  }
  function planBlock() {
    if (!fnAn("woche")) return "";
    var tage = planDieseWoche().filter(function (t) { return t.ids.length; });
    if (!tage.length) return "";
    return '<section class="sec"><div class="sec-head"><h2>Diese Woche</h2><span style="display:flex;gap:14px"><button class="link" data-a="share-plan">Teilen</button><button class="link" data-a="plan-einkauf">Alles auf die Einkaufsliste</button></span></div><div class="group">' +
      tage.map(function (t) {
        return t.ids.map(function (id) {
          return '<div class="row"><button class="main" style="background:none;border:0;text-align:left;padding:0" data-a="open" data-id="' + esc(id) + '"><span class="title">' + esc(titleOf(S.recipes[id])) + '</span><span class="sub">' + esc(t.name) + '</span></button>' +
            '<button class="ibtn" data-a="plan-weg" data-id="' + esc(id) + '" data-d="' + t.key + '" aria-label="' + esc(titleOf(S.recipes[id])) + ' am ' + esc(t.name) + ' austragen" title="Austragen">' + ic("x") + '</button></div>';
        }).join("");
      }).join("") + '</div></section>';
  }
  function planSheet(id) {
    var tage = planDieseWoche();
    sheet('<h2>Einplanen</h2><p class="small muted">' + esc(titleOf(S.recipes[id])) + '</p>' + guide("woche") +
      '<div class="wrapchips">' + tage.map(function (t) { var on = t.ids.indexOf(id) !== -1; return '<button class="chip' + (on ? " on" : "") + '" data-a="plan-tag" data-id="' + esc(id) + '" data-d="' + t.key + '" aria-pressed="' + on + '">' + esc(t.name) + '</button>'; }).join("") + '</div>' +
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
  // Seltenes Wiederkochen: gekocht, „Nochmal kochen“ nicht verneint, zuletzt vor mehr als drei Wochen
  function langeNicht(mine) {
    var grenze = Date.now() - 21 * 864e5;
    return mine.filter(function (e) { return e.lastCooked && e.lastCooked < grenze && e.nochmal !== false; })
      .sort(function (a, b) { return (b.nochmal === true) - (a.nochmal === true) || a.lastCooked - b.lastCooked; }).slice(0, 8);
  }
  function tileRow(title, items, subFn) {
    if (!items.length) return "";
    return '<section class="sec"><div class="sec-head"><h2>' + esc(title) + '</h2></div><div class="tiles">' + items.map(function (e) { return tile(e, subFn(e)); }).join("") + '</div></section>';
  }
