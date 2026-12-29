  // ------------------------------------------------------------------ Rezept anpassen (Jakob, 29.12.2026): Mengen ändern, weglassen, ergänzen, in den Portionen, die gerade eingestellt sind
  // Ändert das Rezept selbst: Einkaufsliste, Vorrat, Kochmodus, Nährwerte und Kompass rechnen danach alle mit denselben Zutaten. Gelernt wird daraus nichts
  function anStart(id) {
    var e = S.recipes[id], r = e && e.recipe; if (!r) return; var port = kochPortionen(id), f = r.servings ? port / r.servings : 1;
    UI.an = { id: id, port: port, f: f, auf: null, sagt: "", dazu: [], l: r.ingredients.map(function (i) { return { i: i, aus: !!i.weg, q: i.qty == null ? null : sqZahl(i, i.qtyMax != null ? (i.qty + i.qtyMax) / 2 : i.qty, f), neu: false }; }) }; UI.an.l.forEach(function (x) { x.q0 = x.q; }); anZeigen();
  }
  function anAnders(x) { return x.dazu || x.neu && (x.q !== x.q0 || x.neuU != null && x.neuU !== (x.i.unit || "")); } // steht wieder die alte Zahl da, bleibt die Zeile genau, wie sie war
  function anAlle() { return UI.an.l.concat(UI.an.dazu); }
  function anText(x) { var u = x.neuU != null ? x.neuU : x.i.unit; return x.q == null ? unitText(u) || "ohne Menge" : !anAnders(x) ? mengeVon(x.i, x.dazu ? 1 : UI.an.f) : clean2(K.fmtQty(x.q) + " " + unitText(u, x.q)); }
  function anZeile(x, n) {
    var auf = UI.an.auf === n && !x.aus, u = x.neuU != null ? x.neuU : x.i.unit, g = x.dazu || n && (UI.an.l[n - 1].i.group || "") === (x.i.group || "") || !n && !x.i.group ? "" : '<div class="row kgang"><b>' + esc(x.i.group || "Weitere Zutaten") + '</b></div>';
    return g + '<div class="vepost' + (x.aus ? ' kbaus' : '') + '"><div class="row"><button class="check" role="checkbox" aria-checked="' + !x.aus + '" data-a="an-haken" data-n="' + n + '" aria-label="' + esc(x.i.name) + ' verwenden">' + (x.aus ? '' : ic("check")) + '</button><button class="vezeile" data-a="an-auf" data-n="' + n + '" aria-expanded="' + auf + '"><span class="main"><span class="title">' + esc(x.i.name) + '</span><span class="sub">' + (x.aus ? 'lasse ich weg' : esc(anText(x)) + (x.dazu ? ' · neu' : anAnders(x) ? ' · geändert' : '')) + '</span></span></button></div>' +
      (auf ? '<div class="addrow"><button class="btn soft kbschritt" data-a="an-minus" data-n="' + n + '" aria-label="Weniger">−</button><input class="input" id="an-menge" data-n="' + n + '" value="' + (x.q == null ? '' : fmtKomma(x.q)) + '" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Menge ' + esc(x.i.name) + '"><span class="small muted">' + esc(x.q == null && !u ? "g" : unitText(u, 2) || "Stück") + '</span><button class="btn soft kbschritt" data-a="an-plus" data-n="' + n + '" aria-label="Mehr">+</button></div>' : '') + '</div>';
  }
  function anInhalt() { return '<div class="group velist">' + anAlle().map(anZeile).join("") + '</div><p class="small" id="an-sagt" role="status">' + esc(UI.an.sagt) + '</p>'; }
  function anZeigen() {
    var a = UI.an, e = S.recipes[a.id]; if (!e) return;
    sheet('<h2>Rezept anpassen</h2><p class="small muted">Mengen für ' + portionText(a.port) + (a.port === 1 ? ' Portion' : ' Portionen') + '. Gilt ab jetzt für dieses Rezept.</p><div id="an-inhalt">' + anInhalt() + '</div><div class="addrow"><div class="feld"><button class="plus" data-a="an-dazu" aria-label="Ergänzen">' + ic("plus") + '</button><input id="an-was" placeholder="Noch etwas? 100 g Erbsen" maxlength="200" autocomplete="off" enterkeyhint="done" aria-label="Zutat ergänzen, weglassen oder ersetzen"></div>' + (sprGeht() ? '<button class="iconbtn" data-a="an-ton" aria-label="Sprechen">' + ic("mikro") + '</button>' : '') + '</div>' +
      '<button class="btn accent" data-a="an-ok">Speichern</button>' + (e.input && e.edit && e.edit.ingredients ? '<button class="btn soft" data-a="an-original">Zurück zum Original</button>' : '') + '<button class="btn ghost" data-a="an-zu">Abbrechen</button>');
    UI.beiZu = function () { if (!anGeaendert()) return; var a = UI.an; toastZurueck("Änderungen nicht gespeichert", function () { UI.an = a; anZeigen(); }, "Weiter anpassen"); }; // daneben getippt: nichts verloren
  }
  function anGeaendert() { var a = UI.an; return !!a && (a.dazu.some(function (x) { return !x.aus; }) || a.l.some(function (x) { return !!x.i.weg !== x.aus || !x.aus && anAnders(x); })); }
  function anNeu() { var z = $("#an-inhalt"); if (z && UI.an) z.innerHTML = anInhalt(); }
  function anSetzen(x, q, u) { x.q = q; x.neu = true; if (u != null) x.neuU = u; x.aus = false; }
  // „noch 100 g Erbsen“, „ohne Zwiebel“, „nur ein Ei“, „statt Tofu 200 g Hähnchen“ – dieselbe Sprache wie nach dem Kochen
  function anSatz(text) {
    var a = UI.an, gut = [], weg = [], nicht = []; if (!a) return;
    WuerzKern.satz(text, { K: K, V: V, NW: NW.zutaten || NW, da: S.pantry, gang: gangFuer }).forEach(function (s) {
      var da = anAlle().filter(function (x) { var k = V.schluessel(x.i); return k === s.key || KA.form(k)[0] === KA.form(s.key)[0]; }); if (!da.length && s.tat === "weg" && KA.form(s.key)[1]) da = anAlle().filter(function (x) { return KA.form(V.schluessel(x.i))[1] === KA.form(s.key)[1]; }).slice(0, 1);
      if (s.tat === "weg") { da.forEach(function (x) { x.aus = true; weg.push(x.i.name); }); if (!da.length) nicht.push(s.name); return; }
      if (!s.kennt && !s.menge) { nicht.push(s.name); return; } var x = da[0], q = s.i.qty == null ? null : s.i.qtyMax != null ? (s.i.qty + s.i.qtyMax) / 2 : s.i.qty, u = s.i.unit || "";
      if (x && q != null) {
        var xu = (x.neuU != null ? x.neuU : x.i.unit) || "", alt = x.aus || s.tat === "nur" || x.q == null ? 0 : x.q, g1 = K.zutatGramm(Object.assign({}, x.i, { qty: 1, qtyMax: null, unit: xu }), NW), g2 = K.zutatGramm(Object.assign({}, s.i), NW);
        if (!alt || xu === u || (!xu || xu === "Stk") && (!u || u === "Stk")) anSetzen(x, alt + q, alt ? xu : u); else if (g1 > 0 && g2 > 0) anSetzen(x, alt + g2 / g1, xu); else a.dazu.push({ i: s.i, q: q, aus: false, neu: true, dazu: true });
      } else if (x) x.aus = false; else a.dazu.push({ i: s.i, q: q, aus: false, neu: true, dazu: true });
      gut.push(s.name);
    });
    a.auf = null; a.sagt = [gut.length ? "Übernommen: " + gut.join(", ") : "", weg.length ? "Weggelassen: " + weg.join(", ") : "", nicht.length ? "Nicht verstanden: „" + nicht.join("“, „") + "“" : ""].filter(Boolean).join(". ") || "Nicht verstanden. Zum Beispiel: 100 g Erbsen"; anNeu();
  }
  function anSpeichern() {
    var a = UI.an, e = S.recipes[a.id], r = e && e.recipe; UI.an = null; UI.beiZu = null; if (!e) { closeSheet(); return; } var alt = JSON.stringify([e.recipe, e.edit || null]), text = false, weg = false;
    var genau = function (x) { var u = x.neuU != null ? x.neuU : x.i.unit, q = x.q == null ? null : x.q / a.f; return clean2((q == null ? "" : String(q < 1 ? Math.round(q * 1000) / 1000 : Math.round(q * 100) / 100).replace(".", ",") + " ") + unitText(u, q) + " " + x.i.name + (x.i.note ? ", " + x.i.note : "")); };
    a.l.forEach(function (x) { if (!!x.i.weg !== x.aus) { if (x.aus) x.i.weg = true; else delete x.i.weg; weg = true; } if (anAnders(x) && !x.aus) text = true; });
    var neu = a.dazu.filter(function (x) { return !x.aus; }); if (neu.length) text = true; if (!text && !weg) { closeSheet(); toast("Nichts geändert"); return; }
    if (text) {
      var g = "", z = []; a.l.forEach(function (x) { if ((x.i.group || "") !== g) { g = x.i.group || ""; z.push("## " + (g || "Weitere Zutaten")); } z.push(anAnders(x) && !x.aus ? genau(x) : ingLine(x.i)); });
      if (neu.length && g) z.push("## Weitere Zutaten"); neu.forEach(function (x) { z.push(genau(x)); });
      e.edit = Object.assign({}, e.edit, { ingredients: z, at: Date.now() }); applyEdit(r, e.edit); if (K.klassifiziere) K.klassifiziere(r);
    }
    K.berechneNaehrwerte(r, NW, null, { zuordnungen: Z() }); e.updatedAt = Date.now(); planTermine.l = null; save("recipes"); closeSheet(); render();
    toastZurueck("Rezept angepasst", function () { var o = JSON.parse(alt); e.recipe = o[0]; if (o[1]) e.edit = o[1]; else delete e.edit; e.updatedAt = Date.now(); save("recipes"); });
  }
  function anOriginal() {
    var id = UI.an.id, e = S.recipes[id], alt = JSON.stringify([e.recipe, e.edit || null]); UI.an = null; UI.beiZu = null; delete e.edit.ingredients; if (!e.edit.steps) delete e.edit; e.recipe.ingredients.forEach(function (i) { delete i.weg; });
    if (e.recipe.ingredientsTranslated) e.recipe.ingredientsTranslated = false; reanalyse(e); save("recipes"); closeSheet(); render(); toastZurueck("Wieder wie im Original", function () { var o = JSON.parse(alt); e.recipe = o[0]; e.edit = o[1]; save("recipes"); });
  }
  function anKlick(a, el, id) {
    if (a === "an-start") { anStart(id); return; } var z = UI.an, n = +el.dataset.n, x = z && anAlle()[n]; if (!z) return; var f = $("#an-was");
    if (a === "an-zu") { UI.beiZu = null; UI.an = null; closeSheet(); return; } if (a === "an-original") { anOriginal(); return; }
    if (a === "an-ok" || a === "an-dazu") { if (f && f.value.trim()) { anSatz(f.value); f.value = ""; if (a === "an-dazu") f.focus(); return; } if (a === "an-ok") anSpeichern(); else if (f) f.focus(); return; }
    if (a === "an-ton") { sprStart(function (t) { UI.an = z; anZeigen(); if (t) anSatz(t); }, { titel: "Was ist anders?", beispiel: "Hundert Gramm Erbsen dazu, aber ohne Zwiebel." }); return; }
    if (!x) return; z.sagt = "";
    if (a === "an-auf") z.auf = z.auf === n || x.aus ? null : n; if (a === "an-haken") { x.aus = !x.aus; z.auf = null; }
    if (a === "an-plus" || a === "an-minus") {
      var u = (x.neuU != null ? x.neuU : x.i.unit) || "", ohne = x.q == null && !u, q = x.q || 0, s = ohne || /^(?:g|ml)$/.test(u) ? q > 100 || q === 100 && a === "an-plus" ? 50 : 10 : /^(?:kg|l)$/.test(u) ? 0.1 : /^(?:cl)$/.test(u) ? 1 : (a === "an-plus" ? q >= 1 : q >= 1.5) ? 1 : 0.5;
      if (a === "an-minus" && x.q0 == null && !x.dazu && q <= s) { x.q = null; x.neuU = null; } else anSetzen(x, Math.max(s, Math.round((a === "an-plus" ? q + s : q - s) * 100) / 100), ohne ? "g" : null);
    }
    anNeu(); var w = $('#layer [data-a="' + a + '"][data-n="' + n + '"]'); if (w) try { w.focus({ preventScroll: true }); } catch (e) { /* egal */ }
  }
  function anMengeLesen(feld) {
    var x = UI.an && anAlle()[+feld.dataset.n], t = String(feld.value).trim(), w = zahlLesen(t, x && /^(?:kg|l)$/.test((x.neuU != null ? x.neuU : x.i.unit) || "")); if (!x) return; if (w == null || w > 20000) { anNeu(); return; } if (x.q != null && fmtKomma(x.q) === fmtKomma(w)) return;
    if (w === 0) x.aus = true; else anSetzen(x, w, x.q == null && !(x.neuU || x.i.unit) ? "g" : null); UI.an.sagt = ""; anNeu();
  }
  document.addEventListener("change", function (ev) { if (ev.target.id === "an-menge") anMengeLesen(ev.target); });
  document.addEventListener("keydown", function (ev) { if (ev.key !== "Enter" || !UI.an) return; if (ev.target.id === "an-was") { ev.preventDefault(); if (ev.target.value.trim()) { anSatz(ev.target.value); ev.target.value = ""; } } else if (ev.target.id === "an-menge") { ev.preventDefault(); ev.target.blur(); } });
