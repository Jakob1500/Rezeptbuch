  // ------------------------------------------------------------------ Nach „Gekocht“: Das Rezept ist schon abgezogen, hier lässt es sich mit einem Tipp oder einem Satz geradeziehen (Jakob, 28.12.2026)
  // UI.kb = { id, port, posten: aus kochabzug-kern.js (aus = nicht verwendet), rez: { gewürz: 1 } aus dem Rezept, erg: was gebucht ist, war, auf: offene Zeile, sagt, weiter }
  // Gelernt wird nur, womit gewürzt wurde, erst nach „Passt“ und nur in S.meta.wuerze: nie im Gelernten, nie im Protokoll, nie in geteilten Links
  function kbAnlegen(id, erg, t) { // gleich beim Eintragen, solange die Portionen vom Kochmodus noch gelten
    var r = S.recipes[id].recipe, port = erg && erg.port || kochPortionen(id), vorrat = !!(erg && erg.posten && Object.keys(S.pantry).length), kb = { id: id, port: port, p: 1, t: t, vorrat: vorrat, schon: !!(erg && erg.schon), rez: {}, wuerz: [], basis: teBasis(r), posten: vorrat ? erg.posten : KA.planen({}, r.ingredients, r.servings ? port / r.servings : 1, NW, Date.now(), { port: port, alle: true }) };
    kb.posten.forEach(function (p) { p.g0 = p.g; if (p.dauer) kb.rez[p.key] = 1; }); return kb;
  }
  function kochBilanz(id, erg, weiter) {
    var x = buFinden(id, S.recipes[id].lastCooked), kb = x && x.kb && JSON.parse(JSON.stringify(x.kb)); if (!kb || !kb.vorrat && !(kb.t && kb.posten.some(function (p) { return !teWasser(p.name); }))) { weiter(); return; }
    UI.kb = Object.assign(kb, { id: id, at: x.at, frisch: true, auf: null, sagt: "", weiter: weiter }); if (!kb.vorrat) { kbZeigen(); return; }
    var r = S.recipes[id].recipe, da = Object.keys(S.pantry).filter(function (k) { var e = S.pantry[k]; return e.have && V.istDauer(k, e.gang) && e.gang !== "Drogerie & Haushalt"; }).map(function (k) { return { key: k, name: V.anzeige(k, S.pantry[k].name) }; });
    var drin = r.ingredients.filter(function (i) { return !i.weg; }).map(function (i) { return V.schluessel(i); }); kb.wuerz = WuerzKern.vorschlag(r, id, da, S.meta.wuerze, { drin: drin.concat(Object.keys(kb.rez)), schluessel: function (n) { return V.schluessel({ name: n }); } });
    var vor = kb.wuerz.filter(function (w) { return w.an; }); vor.forEach(function (w) { kb.posten.push(kbDauer(w.key, w.name)); }); if (vor.length) kbBuchen(); else teMerken(kb, kb.at); kbZeigen();
  }
  function kbDauer(key, name) { var e = S.pantry[key] || {}; return { name: name, key: key, gang: e.gang || "Gewürze, Öle & Saucen", dauer: true, etwa: true, g: KA.dauerWert(key)[2] * UI.kb.port }; }
  // Nur was sich geändert hat: alter Abzug zurück, neuer ab. So stimmt es auch nach der fünften Änderung und wenn inzwischen eingekauft oder anderes gekocht wurde
  function kbBuchen() {
    var kb = UI.kb, x = kb.vorrat && buFinden(kb.id, kb.at); teSchreiben(kb); if (!x) { teMerken(kb, kb.at); return; }
    var je = function (l) { var m = {}; l.forEach(function (p) { if (p.key && !p.aus) m[p.key] = (m[p.key] || 0) + (p.g || 0); }); return m; }, alt = je((x.kb || {}).posten || []), neu = je(kb.posten), l = Object.keys(Object.assign({}, alt, neu)).filter(function (k) { return alt[k] !== neu[k] && !buHand(S.pantry[k], x.at); });
    buRueck(S.pantry, x, l); S.meta.verschoben = (S.meta.verschoben || []).filter(function (v) { return !(v.w === "koch" && l.indexOf(v.k) !== -1); }); l.forEach(function (k) { delete x.vorher[k]; delete x.nach[k]; delete x.ab[k]; delete x.an[k]; });
    var erg = KA.abziehen(S.pantry, kb.posten.filter(function (p) { return l.indexOf(p.key) !== -1; }), Date.now()); kochLeer(erg); buNehmen(x, erg); teMerken(kb, kb.at); save("pantry"); save("meta");
  }
  function kbMenge(p, g) { // „2 Stück“, „250 g“, „ca. 125 g“
    var e = S.pantry[p.key] || {}; return V.stueckText(e, g) && Math.abs(g / e.stk * 4 % 1) < 0.02 ? V.stueckText(e, g) : (p.etwa ? "ca. " : "") + mengeKurz(p.etwa && g >= 100 ? Math.round(g / 10) * 10 : Math.max(1, Math.round(g)), p.gang, p.name);
  }
  function kbZeile(p, n) {
    var kb = UI.kb, e = p.key ? S.pantry[p.key] : null, auf = kb.auf === n && !p.aus, stk = e && e.genau && e.stk, rest = vorratRestText(p.key) || "";
    return '<div class="vepost' + (p.aus ? ' kbaus' : '') + '"><div class="row"><button class="check" role="checkbox" aria-checked="' + !p.aus + '" data-a="kb-an" data-n="' + n + '" aria-label="' + esc(p.name) + ' verwendet">' + (p.aus ? '' : ic("check")) + '</button><button class="vezeile" data-a="kb-auf" data-n="' + n + '" aria-expanded="' + auf + '"><span class="main"><span class="title">' + esc(p.name) + '</span><span class="sub">' + (p.aus ? 'nicht verwendet' : !p.key ? (p.g > 0 ? esc(kbMenge(p, p.g)) : 'Menge offen') + (kb.vorrat ? ' · nicht im Vorrat' : '') : esc(kbMenge(p, p.g)) + ' weg · ' + (rest ? 'noch ' + esc(rest) : 'jetzt leer')) + '</span></span></button></div>' +
      (auf ? '<div class="addrow"><button class="btn soft kbschritt" data-a="kb-minus" data-n="' + n + '" aria-label="Weniger">−</button><input class="input" id="kb-menge" data-n="' + n + '" value="' + (stk ? fmtKomma(p.g / e.stk) : p.g > 0 ? Math.round(p.g) : "") + '" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Menge ' + esc(p.name) + '"><span class="small muted">' + esc(stk ? e.einh || "Stück" : /l$/.test(mengeKurz(100, p.gang, p.name)) ? "ml" : "g") + '</span><button class="btn soft kbschritt" data-a="kb-plus" data-n="' + n + '" aria-label="Mehr">+</button></div>' : '') + '</div>';
  }
  function kbInhalt() {
    var kb = UI.kb, mit = [], ohne = []; kb.posten.forEach(function (p, n) { if (!p.key) { if (teWasser(p.name)) return; if (kb.t) mit.push(kbZeile(p, n)); else if (!p.still && !p.aus) ohne.push(p.name); } else if (!p.dauer) mit.push(kbZeile(p, n)); });
    mit.sort(function (a, b) { return /nicht im Vorrat<\/span>/.test(a) - /nicht im Vorrat<\/span>/.test(b); }); var w = kb.posten.filter(function (p) { return p.dauer; }).map(function (p) { return { key: p.key, name: p.name, an: !p.aus }; }); kb.wuerz.forEach(function (x) { if (!w.some(function (y) { return y.key === x.key; })) w.push({ key: x.key, name: x.name }); });
    return (kb.t ? kbPortion(kb) : '') + (mit.length ? '<div class="group velist">' + mit.join("") + '</div>' : '') + (ohne.length ? '<p class="small muted">Nicht im Vorrat: ' + ohne.map(esc).join(", ") + '</p>' : '') +
      (!kb.vorrat ? '' : '<div class="sec-head"><h2>Womit gewürzt?</h2>' + erklaer("Gewürze, Soßen, Brühe", '<p>Die App zieht einen kleinen Anteil der Packung ab, nach der Menge im Rezept oder dem Üblichen je Portion. Das ist geschätzt.</p><p>Nach „Passt“ merkt sie sich auf diesem Gerät, womit du dieses Gericht würzt, und schlägt es beim nächsten Mal vor.</p>') + '</div><div class="wrapchips">' + w.map(function (x) { return '<button class="chip' + (x.an ? ' on' : '') + '" data-a="kb-wuerz" data-k="' + esc(x.key) + '" data-t="' + esc(x.name) + '" aria-pressed="' + !!x.an + '">' + esc(x.name) + '</button>'; }).join("") + '</div>') +
      '<p class="small' + (kb.sagt ? '' : ' muted') + '" id="kb-sagt" role="status">' + esc(kb.sagt) + '</p>';
  }
  // Wie viel davon selbst gegessen: zählt nur für den Kompass, vom Vorrat geht der ganze Topf ab
  function kbPortion(kb) {
    var x = teEintrag(kb.t), w = kpZahlen() && x && x.w && x.w.kcal != null ? Math.round(x.w.kcal) + " kcal" : "";
    return '<div class="kbport"><span>Von dir gegessen</span><b>' + w + '</b><div class="seg" role="group" aria-label="Gegessene Portionen">' + TE_PORTION.map(function (y) { return '<button data-a="kb-port" data-v="' + y[0] + '" aria-pressed="' + (kb.p === y[0]) + '" aria-label="' + y[1] + (y[0] > 1 ? ' Portionen' : ' Portion') + '">' + y[1] + (y[0] === 1 ? ' Portion' : '') + '</button>'; }).join("") + '</div></div>';
  }
  function kbZeigen() {
    var kb = UI.kb, e = kb.id && S.recipes[kb.id], sub = kb.vorrat ? "Schon vom Vorrat abgezogen." + (kb.t ? " Änderungen gehen auch in den Kompass." : "") : kb.at || !fnAn("vorrat") ? "Für deinen Kompass." : "Mengen für eine Portion. Der Vorrat bleibt, wie er ist.";
    sheet('<h2>' + (kb.at ? 'Stimmt das so?' : esc(e ? titleOf(e) : kpName(teEintrag(kb.t) || {}))) + '</h2><p class="small muted">' + sub + '</p><div id="kb-inhalt">' + kbInhalt() + '</div><div class="addrow"><div class="feld"><button class="plus" data-a="kb-dazu" aria-label="Ergänzen">' + ic("plus") + '</button><input id="kb-was" placeholder="Noch etwas? 100 g Erbsen" maxlength="200" autocomplete="off" enterkeyhint="done" aria-label="Noch etwas dazu, weggelassen oder ersetzt"></div>' + (sprGeht() ? '<button class="iconbtn" data-a="kb-ton" aria-label="Sprechen">' + ic("mikro") + '</button>' : '') + '</div><button class="btn accent" data-a="kb-ok">Passt</button>');
  }
  function kbNeu() { var z = $("#kb-inhalt"); if (z) z.innerHTML = kbInhalt(); }
  // „noch 100 g Erbsen“, „ohne Zwiebel“, „nur ein Ei“, „statt Tofu 200 g Hähnchen“
  function kbSatz(text) {
    var kb = UI.kb; if (!kb) return; var vor = kb.vorrat ? JSON.parse(JSON.stringify(S.pantry)) : {}, dazu = [], weg = [], nicht = [], gleich = function (a, b) { return KA.form(a)[0] === KA.form(b)[0]; }; var bu = kb.vorrat && buFinden(kb.id, kb.at); if (bu) buRueck(vor, bu);
    WuerzKern.satz(text, { K: K, V: V, NW: NW.zutaten || NW, da: S.pantry, gang: gangFuer }).forEach(function (x) {
      var da = kb.posten.filter(function (p) { return p.key === x.key || p.key && gleich(p.key, x.key) || !p.key && gleich(V.schluessel({ name: p.name }), x.key); })[0];
      if (x.tat === "weg") { if (!da) da = kb.posten.filter(function (p) { return p.key && KA.form(p.key)[1] && KA.form(p.key)[1] === KA.form(x.key)[1]; })[0]; if (da) { da.aus = true; weg.push(da.name); } else nicht.push(x.name); return; }
      var neu = KA.einPosten(vor, x.i, 1, NW, Date.now(), { port: kb.port, standard: kb.vorrat ? K.standardVorrat() : null, alle: !!kb.t }); if (!neu && x.dauer && kb.vorrat) neu = kbDauer(x.key, x.name); if (!neu || !neu.key && !x.kennt) { nicht.push(x.name); return; }
      if (neu.key) da = kb.posten.filter(function (p) { return p.key === neu.key; })[0] || da;
      if (!da) kb.posten.push(neu); else if (neu.key && da.key || kb.t && !da.key && neu.g > 0) { da.g = da.g || 0; if (x.tat === "nur" || da.aus) { da.g = neu.g; if (!neu.etwa) delete da.etwa; } else if (!x.dauer || x.menge) da.g += neu.g; delete da.aus; }
      dazu.push(neu.name + (neu.key || !kb.vorrat ? "" : " (nicht im Vorrat)"));
    });
    kb.auf = null; kb.sagt = [dazu.length ? "Übernommen: " + dazu.join(", ") : "", weg.length ? "Nicht verwendet: " + weg.join(", ") : "", nicht.length ? "Nicht verstanden: „" + nicht.join("“, „") + "“" : ""].filter(Boolean).join(". ") || "Nicht verstanden. Zum Beispiel: 100 g Erbsen";
    if (dazu.length || weg.length) kbBuchen(); kbNeu();
  }
  function kbKlick(a, el) {
    var kb = UI.kb, n = +el.dataset.n, p = kb && kb.posten[n]; if (!kb) return;
    if (a === "kb-ok") {
      var feld = $("#kb-was"); if (feld && feld.value.trim()) { kbSatz(feld.value); feld.value = ""; return; } // Getipptes nicht verlieren, erst zeigen
      var extra = kb.posten.filter(function (x) { return x.dauer && !x.aus && !kb.rez[x.key]; }).map(function (x) { return { key: x.key, name: x.name }; });
      if (kb.vorrat && kb.frisch) S.meta.wuerze = WuerzKern.lernen(S.meta.wuerze || {}, kb.id, WuerzKern.arten(S.recipes[kb.id].recipe), extra); save("meta"); UI.kb = null; closeSheet(); render(); kb.weiter(); return;
    }
    if (a === "kb-dazu") { var f = $("#kb-was"); if (f && f.value.trim()) { kbSatz(f.value); f.value = ""; } if (f) f.focus(); return; }
    if (a === "kb-ton") { sprStart(function (t) { UI.kb = kb; kbZeigen(); if (t) kbSatz(t); }, { titel: "Was kam noch dazu?", beispiel: "Noch hundert Gramm Erbsen, aber ohne Zwiebel." }); return; }
    if (a === "kb-port") { kb.p = +el.dataset.v || 1; kb.sagt = ""; teSchreiben(kb); teMerken(kb, kb.at); kbNeu(); var pk = $('#layer [data-a="kb-port"][data-v="' + el.dataset.v + '"]'); if (pk) try { pk.focus({ preventScroll: true }); } catch (x) { /* egal */ } return; }
    if (a === "kb-auf") { if (p) { kb.auf = kb.auf === n || p.aus ? null : n; } kbNeu(); return; }
    if (a === "kb-an") { if (!p) return; if (p.aus) delete p.aus; else p.aus = true; }
    if (a === "kb-wuerz") { var w = kb.posten.filter(function (x) { return x.dauer && x.key === el.dataset.k; })[0]; if (!w) kb.posten.push(kbDauer(el.dataset.k, el.dataset.t)); else if (w.aus) delete w.aus; else w.aus = true; }
    if (a === "kb-minus" || a === "kb-plus") { if (!p) return; p.g = p.g || 0; var e = p.key && S.pantry[p.key] || {}, s = e.genau && e.stk ? e.stk * (e.einh ? 0.5 : 1) : p.g > 100 || p.g === 100 && a === "kb-plus" ? 50 : 10; p.g = Math.max(s, a === "kb-plus" ? p.g + s : p.g - s); delete p.etwa; }
    kb.sagt = ""; kbBuchen(); var stelle = '#layer [data-a="' + a + '"]' + (el.dataset.k ? '[data-k="' + CSS.escape(el.dataset.k) + '"]' : '[data-n="' + n + '"]'); kbNeu(); var wieder = $(stelle); if (wieder) try { wieder.focus({ preventScroll: true }); } catch (x) { /* egal */ }
  }
  function kbMengeLesen(feld) {
    var kb = UI.kb, p = kb && kb.posten[+feld.dataset.n], w = zahlLesen(feld.value); if (!p) return; var e = p.key && S.pantry[p.key] || {}, je = e.genau && e.stk ? e.stk : 1;
    if (w == null || w > 20000) { kbNeu(); return; } if (w === 0) p.aus = true; else { p.g = w * je; delete p.etwa; delete p.aus; } kb.sagt = ""; kbBuchen(); kbNeu();
  }
  document.addEventListener("change", function (ev) { if (ev.target.id === "kb-menge") kbMengeLesen(ev.target); });
  document.addEventListener("keydown", function (ev) { if (ev.key !== "Enter" || !UI.kb) return; if (ev.target.id === "kb-was") { ev.preventDefault(); if (ev.target.value.trim()) { kbSatz(ev.target.value); ev.target.value = ""; } } else if (ev.target.id === "kb-menge") { ev.preventDefault(); ev.target.blur(); } });

  // ------------------------------------------------------------------ Nach „Einkauf abschließen“: Beim nächsten Öffnen kommt zuerst der Bon (Jakob, 28.12.2026). Höchstens dreimal und drei Tage lang, nie im Kochmodus
  function bonFrage(n) {
    clearTimeout(bonFrage.uhr);     var b = S.shopping.bonOffen, jetzt = Date.now(); if (!istObjekt(b)) return; if (jetzt - b.at > 3 * 864e5 || b.n >= 3) { delete S.shopping.bonOffen; save("shopping"); return; }
    if (einwilligungFehlt() || einfOffen() || jetzt - b.at < 45000 || b.n && jetzt - b.z < 36e5 || document.hidden || UI.cook || UI.laden || UI.bon) return;
    if (!ebeneFrei()) { n = n > 0 ? n : 0; if (n < 40) bonFrage.uhr = setTimeout(function () { bonFrage(n + 1); }, 1500); return; } // erst wenn nichts anderes offen ist
    b.n = (b.n || 0) + 1; b.z = jetzt; save("shopping");
    sheet('<h2>Hast du den Bon?</h2><p>Ein Foto genügt. Dann stehen genau die Mengen im Vorrat, die du gekauft hast.</p><button class="btn accent" data-a="bon">' + ic("camera") + 'Bon einlesen</button><button class="btn soft" data-a="close-sheet">Später</button><button class="btn soft" data-a="bon-kein">Kein Bon</button>');
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(bonFrage, 900); });
