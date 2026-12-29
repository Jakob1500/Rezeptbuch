  // ------------------------------------------------------------------ Aktionen
  // Wischen vom linken Rand nach rechts = zurück (wie in iOS-Apps). Offenes Fenster wird geschlossen; im Kochmodus aus,
  // damit man beim Kochen nicht versehentlich herausfällt.
  (function () {
    var start = null, ziel = null, RAND = 28, WEG = 80;
    function zurueckfedern() { var a = $("#app"), t = a.style.transform; a.style.transform = ""; if (t && !ruhig.matches) lauf(a, { transform: t }, { transform: "translateX(0)" }, 200); }
    function zurueckZiel() {
      if ($("#tipp .sheet")) return "tipp"; if ($("#layer .cook") || $("#layer .kueche")) return null;
      if ($("#layer .sheet")) return "sheet";
      var sel = ['[data-a="back"]', '[data-a="cat-back"]', '[data-a="liste-zurueck"]', '[data-a="suche-zu"]', '[data-a="kp-seite-zu"]'];
      for (var k = 0; k < sel.length; k++) { var b = $("#app " + sel[k]); if (b) return b; }
      return null;
    }
    document.addEventListener("touchstart", function (ev) {
      var t = ev.touches[0]; start = null;
      if (ev.touches.length !== 1 || t.clientX > RAND) return;
      ziel = zurueckZiel(); if (ziel) start = { x: t.clientX, y: t.clientY, l: tempoNeu(t.clientX, t.clientY) };
    }, { passive: true });
    document.addEventListener("touchmove", function (ev) {
      if (!start) return; var t = ev.touches[0], dx = t.clientX - start.x, dy = Math.abs(t.clientY - start.y); tempoDazu(start.l, t.clientX, t.clientY);
      if (dy > 40 && dy > dx) { start = null; zurueckfedern(); return; }
      if (ziel !== "sheet" && ziel !== "tipp" && dx > 0) $("#app").style.transform = "translateX(" + Math.min(dx * 0.35, 60) + "px)";
    }, { passive: true });
    document.addEventListener("touchend", function (ev) {
      if (!start) return; var t = ev.changedTouches[0], dx = t.clientX - start.x, dy = Math.abs(t.clientY - start.y);
      var z = ziel, v = tempo(start.l, "x"); start = null; ziel = null;
      if (!(dx >= WEG && v > -.1 || dx >= 30 && v > .4) || dy > dx * 0.6) { zurueckfedern(); return; }
      $("#app").style.transform = "";
      if (z === "tipp") tippZu(); else if (z === "sheet") closeSheet(); else if (z && document.contains(z)) z.click();
    }, { passive: true });
    document.addEventListener("touchcancel", function () { start = null; zurueckfedern(); }, { passive: true });
  })();
  // Weitere Wischaktionen (Entscheidungen 06.11.): Kochmodus links/rechts = Schritt, Einkaufsliste rechts = abhaken
  // (links = eigenen Eintrag löschen). Offenes Fenster nach unten ziehen: fensterZug().
  (function () {
    var w = null, WEG = 70;
    // Weit genug gezogen, oder kurz und schnell in dieselbe Richtung
    function weit(a, dx) { var v = tempo(a.l, "x"); return Math.abs(dx) >= WEG ? v * dx >= -.1 * Math.abs(dx) : Math.abs(dx) >= 45 && Math.abs(v) > .4 && v * dx > 0; }
    document.addEventListener("touchstart", function (ev) {
      w = null; if (ev.touches.length !== 1) return;
      var t = ev.touches[0], tgt = ev.target, art = null, el = null;
      if (t.clientX <= 28) return; // Rand gehört dem Zurück-Wischen
      if (tgt.closest("#layer .cook")) { art = "koch"; el = tgt.closest(".cook"); }
      else if ((el = tgt.closest("#app .row")) && el.querySelector('[data-a="done"]')) art = "einkauf";
      if (art && !tgt.closest("input, textarea, select, .timer")) w = { art: art, el: el, x: t.clientX, y: t.clientY, l: tempoNeu(t.clientX, t.clientY) };
    }, { passive: true });
    document.addEventListener("touchmove", function (ev) {
      if (!w) return; var t = ev.touches[0], dx = t.clientX - w.x, dy = t.clientY - w.y;
      tempoDazu(w.l, t.clientX, t.clientY);
      if (Math.abs(dy) > 30 && Math.abs(dy) > Math.abs(dx)) { if (w.art === "einkauf") wischEnde(w, false, 0); if (w.tipp) w.tipp.remove(); w = null; return; }
      if (w.art === "einkauf") wischZeigen(w, dx);
      if (w.art === "koch") kochTipp(w, dx);
    }, { passive: true });
    // Einkaufsliste: Zeile folgt dem Finger, dahinter steht farbig die Aktion; ab der Schwelle wird sie hervorgehoben
    function wischZeigen(w, dx) {
      // Rechts = „Habe ich zu Hause“ (Abhaken geht schon per Tipp, Jakob 15.12.), links = Löschen bzw. Diesmal nicht
      var el = w.el, links = el.querySelector('[data-a="extra-weg"]') ? "Löschen" : el.querySelector('[data-a="noch-da"]') ? "Ist noch da" : el.querySelector('[data-a="diesmal-weg"]') ? "Diesmal nicht" : null, rechtsGeht = !!el.querySelector('[data-a="have"]');
      if (dx < 0 && !links) dx = Math.max(dx, -12);
      if (dx > 0 && !rechtsGeht) dx = Math.min(dx, 12);
      if (!w.hinter) {
        var g = el.parentNode; if (getComputedStyle(g).position === "static") g.style.position = "relative";
        w.hinter = document.createElement("div"); w.hinter.className = "wisch-hinter"; g.insertBefore(w.hinter, el);
        el.classList.add("wischt"); el.style.transition = "none";
      }
      w.hinter.style.top = el.offsetTop + "px"; w.hinter.style.height = el.offsetHeight + "px";
      var rechts = dx > 0;
      w.hinter.className = "wisch-hinter " + (rechts ? "rechts" : "links" + (links === "Diesmal nicht" ? " diesmal" : links === "Ist noch da" ? " nochda" : "")) + (Math.abs(dx) >= WEG ? " bereit" : "");
      w.hinter.innerHTML = rechts ? "<span>" + (rechtsGeht ? ic("home") + "Habe ich zu Hause" : "") + "</span>" : "<span>" + (links ? ic(links === "Ist noch da" ? "home" : "x") + links : "") + "</span>";
      var weit = Math.min(220, el.offsetWidth * 0.6); // genug Platz, damit die Beschriftung lesbar ganz zu sehen ist (16.12.)
      el.style.transform = "translateX(" + Math.max(-weit, Math.min(weit, dx)) + "px)";
    }
    function wischEnde(w, ausloesen, dx) {
      var el = w.el, h = w.hinter;
      if (!h) { el.style.transform = ""; return false; }
      el.style.transition = ruhig.matches ? "none" : "transform .18s " + KURVE.raus;
      el.style.transform = ausloesen ? "translateX(" + (dx > 0 ? 110 : -110) + "%)" : "";
      setTimeout(function () { if (h.parentNode) h.parentNode.removeChild(h); el.classList.remove("wischt"); el.style.transition = ""; if (!ausloesen) el.style.transform = ""; }, 200);
      return true;
    }
    // Kochmodus: kurz einblenden, wohin der Wisch führt
    function kochTipp(w, dx) {
      if (!w.tipp) { w.tipp = document.createElement("div"); w.tipp.className = "wisch-tipp"; w.el.appendChild(w.tipp); }
      var hat = $("#layer " + (dx < 0 ? '[data-a="cook-next"]' : '[data-a="cook-prev"]'));
      w.tipp.textContent = dx < 0 ? "Nächster Schritt ›" : "‹ Vorheriger Schritt";
      w.tipp.style.left = dx < 0 ? "" : "12px"; w.tipp.style.right = dx < 0 ? "12px" : "";
      w.tipp.className = "wisch-tipp" + (hat && Math.abs(dx) >= 30 ? " an" : "");
    }
    document.addEventListener("touchend", function (ev) {
      if (!w) return; var t = ev.changedTouches[0], dx = t.clientX - w.x, dy = t.clientY - w.y, a = w; w = null;
      if (a.tipp) a.tipp.remove();
      if (a.art === "einkauf") {
        var hatLinks = a.el.querySelector('[data-a="extra-weg"], [data-a="diesmal-weg"], [data-a="noch-da"]'), hatRechts = a.el.querySelector('[data-a="have"]');
        var los = weit(a, dx) && Math.abs(dy) <= Math.abs(dx) * 0.6 && (dx > 0 ? hatRechts : hatLinks);
        if (wischEnde(a, los, dx)) { if (los) setTimeout(function () { var b = a.el.querySelector(dx > 0 ? '[data-a="have"]' : '[data-a="extra-weg"], [data-a="diesmal-weg"], [data-a="noch-da"]'); if (b) b.click(); }, 190); return; }
      }
      if (a.el) a.el.style.transform = "";
      var klick = function (sel) { var b = a.el.querySelector(sel) || (a.art === "koch" ? $("#layer " + sel) : null); if (b) b.click(); };
      if (!weit(a, dx) || Math.abs(dy) > Math.abs(dx) * 0.6) return;
      if (a.art === "koch") klick(dx < 0 ? '[data-a="cook-next"]' : '[data-a="cook-prev"]');
      else if (a.art === "einkauf") { if (dx > 0) klick('[data-a="done"]'); else klick('[data-a="extra-weg"], [data-a="diesmal-weg"], [data-a="noch-da"]'); }
    }, { passive: true });
    document.addEventListener("touchcancel", function () { if (w && w.art === "einkauf") wischEnde(w, false, 0); else if (w && w.el) w.el.style.transform = ""; if (w && w.tipp) w.tipp.remove(); w = null; }, { passive: true });
  })();
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-a]");
    if (!el) return;
    if (/^(close-sheet|tipp-zu)$/.test(el.dataset.a) && ev.target.closest("[data-stop]") && el.classList.contains("scrim")) return;
    var a = el.dataset.a, id = el.dataset.id;
    nutzungZaehlen(a, el);
    if (a === "tipp-auf") { tippAuf(el.dataset.t, el.dataset.h, el); return; }
    if (a === "tipp-zu") { tippZu(); return; }
    if (/^einf-/.test(a)) { einfKlick(a, el); return; }
    if (/^kp-|^nw-auf$/.test(a)) { kpKlick(a, el); return; } if (/^kz-/.test(a)) { kzKlick(a, el); return; } if (/^an-/.test(a)) { anKlick(a, el, id); return; } if (/^spr-/.test(a)) { sprKlick(a, el); return; } if (/^ve-/.test(a)) { veKlick(a, el); return; }
    if (/^kind-/.test(a)) { kindKlick(a, el); return; }
    if (/^spar-/.test(a)) { sparKlick(a, el); return; }
    if (/^rf-/.test(a)) { rfKlick(a, el); return; }
    if (/^stimme-/.test(a)) { stimmeKlick(a, el); return; }
    if (/^(laden-|gang-(reihe|hoch|runter)|oft-)/.test(a)) { ladenKlick(a, el); return; }
    switch (a) {
      case "tab": UI.detailY = 0; UI.tab = el.dataset.t; UI.detail = null; UI.ort = null; UI.vkam = false; UI.neigeMehr = false; UI.kpSeite = ""; 
        UI.cat = null; UI.liste = null; UI.homeSuche = false; UI.kachelEdit = false; sucheLeer();
        render(); window.scrollTo(0, 0); break;
      case "fab": UI.fab = !UI.fab; renderFab(); break;
      case "fab-einfuegen": UI.fab = false; UI.tab = "neu"; render(); window.scrollTo(0, 0); importFromClipboard(); break;
      case "fab-neu": UI.fab = false; UI.tab = "neu"; render(); window.scrollTo(0, 0); var fp = $("#paste"); if (fp) { fp.scrollIntoView({ block: "center" }); fp.focus(); } break;
      case "home-suche": sucheAuf(); break;
      case "suche-zu": sucheZurueck(); break;
      case "schnell": UI.sucheDirekt = !UI.homeSuche; UI.tab = "rezepte"; UI.cat = null; UI.liste = null; UI.homeSuche = true; UI.chip = el.dataset.k; render(); window.scrollTo(0, 0); break;
      case "schnell-chip":
        UI.chip = UI.chip === el.dataset.k ? null : el.dataset.k; UI.sucheDirekt = false; render(); window.scrollTo(0, 0); break;
      case "woche-einkauf":
        var we = S.recipes[id];
        if (we && !S.shopping.list.some(function (x) { return x.id === id; })) { listeNeuRechnen(we.recipe); S.shopping.list.push({ id: id, servings: portionenWahl(id) || defaultServings(we.recipe) }); save("shopping"); }
        UI.tab = "einkauf"; UI.detail = null; render(); window.scrollTo(0, 0); toast("Fehlende Zutaten stehen auf der Einkaufsliste"); break;
      case "cat": UI.katY = window.scrollY; UI.katX = ($("#app .katreihe") || {}).scrollLeft; UI.cat = el.dataset.c; render(); window.scrollTo(0, 0); break;
      case "cat-back": UI.cat = null; render(); if ($("#app .katreihe")) $("#app .katreihe").scrollLeft = UI.katX || 0; window.scrollTo(0, UI.katY || 0); break;
      case "ausgeblendet-zeigen": UI.alleZeigen = !UI.alleZeigen; render(); break;
      case "ernaehrung-ja": var ej = S.recipes[el.dataset.id]; if (ej) { ej.ernaehrungBewusst = true; ej.recipe.ernaehrungBewusst = true; save("recipes"); } closeSheet(); render(); toast("In der Kombüse gespeichert"); break;
      case "ernaehrung-nein": var en = el.dataset.id; if (S.recipes[en]) { S.recipes[en].verworfen = Date.now(); save("recipes"); } UI.detail = null; closeSheet(); render(); toast("Nicht gespeichert – 30 Tage unter Einstellungen → „Rezepte holen“"); break;
      case "verworfen-zeigen": verworfenSheet(); break;
      case "alle-naehrwerte": alleNaehrwerteSheet(el.dataset.id); break;
      case "verworfen-doch": var vd = S.recipes[el.dataset.id]; if (vd) { delete vd.verworfen; vd.ernaehrungBewusst = true; vd.recipe.ernaehrungBewusst = true; vd.addedAt = Date.now(); save("recipes"); } render(); verworfenSheet(); toast("In der Kombüse gespeichert"); break;
      case "verworfen-weg": var vwI = el.dataset.id, vwR = S.recipes[vwI]; delete S.recipes[vwI]; save("recipes"); render(); verworfenSheet(); toastZurueck("Gelöscht", function () { S.recipes[vwI] = vwR; save("recipes"); if ($("#layer").innerHTML) verworfenSheet(); }); break;
      case "translate": startTranslate(el.dataset.id); break;
      case "orig-toggle": S.prefs.showOriginal = !showOrigAllowed(); if (!S.prefs.showOriginal) UI.showOrig = {}; save("prefs"); el.setAttribute("aria-checked", String(S.prefs.showOriginal)); render(); break;
      case "einwilligung-ok": S.prefs.testEinwilligung = { version: EINWILLIGUNG_VERSION, am: new Date().toISOString() }; if (S.prefs.designGefragt) designMerken(); save("prefs"); if (UI.einfNochmal === false && $("#layer .einf")) { S.meta.guides.start = S.meta.guides.rezepte = true; save("meta"); einfEinverstanden(); break; } closeSheet(); render(); setTimeout(coachZeigen, 300); setTimeout(wasNeuPruefen, 800); break;
      case "begriff": begriffSheet(el.dataset.b); break;
      case "kachel-weg": S.prefs.kacheln = kachelAktiv().filter(function (k) { return k !== el.dataset.k; }); save("prefs"); render(); break;
      case "kachel-dazu": S.prefs.kacheln = kachelAktiv().concat([el.dataset.k]); save("prefs"); render(); break;
      case "kachel-fertig": UI.kachelEdit = false; render(); break;
      case "label-info": labelSheet(id, el.dataset.g, el.dataset.l); break;
      case "label-falsch": var le = S.recipes[id], lr = le.recipe, lv = lr.nutrition && lr.nutrition.values;
        merkeFehler("label", null, { link: (lr.source && lr.source.url) || "", art: el.dataset.g, notiz: ("Rechnung falsch: " + el.dataset.g + " – " + el.dataset.l + " · " + (UI.labelKurz || "")).slice(0, 900), rezept: { titel: titleOf(le), zutaten: lr.ingredients.map(function (i) { return i.raw; }).slice(0, 40), schritte: lr.steps.slice(0, 30) } });
        save("lernen"); closeSheet(); toast("Gemeldet – geht gesammelt mit „An Jakob schicken“ raus"); break;
      case "zeit": zeitSheet(id); break;
      case "zeit-ok": var zm = parseInt((($("#zeit-q") || {}).value || ""), 10); if (zm >= 5 && zm <= 360) { zeitMerken(S.recipes[id], zm, "eingetragen"); save("recipes"); closeSheet(); render(); toast("Gemerkt: " + zm + " Minuten"); } else toast("Bitte Minuten zwischen 5 und 360"); break;
      case "ersatz": ersatzSheet(id, +el.dataset.n); break;
      case "ersatz-nehmen": ersatzNehmen(id, +el.dataset.n, +el.dataset.k); break;
      case "original-auf": if (S.recipes[id]) { S.recipes[id].originalGeoeffnet = true; save("recipes"); } if (el.closest("#layer")) setTimeout(closeSheet, 300); break;
      case "gang": gangSheet(el.dataset.k, el.dataset.n); break;
      case "gang-setzen": gangSetzen(el.dataset.k, el.dataset.n, el.dataset.g); break;
      case "reste": resteSheet(); break;
      case "reste-suchen": UI.reste = (($("#reste-q") || {}).value || "").trim(); resteSheet(); break;
      case "woche-vorschlag": wocheSheet(); break;
      case "woche-neu": UI.wocheSeed = (UI.wocheSeed || 0) + 1; wocheSheet(); break;
      case "woche-nehmen": wocheNehmen(); break;
      case "open": closeSheet(); if (!UI.detail) UI.detailY = window.scrollY; UI.detail = id; if (S.recipes[id]) { S.recipes[id].viewedAt = Date.now(); save("recipes"); } render(); window.scrollTo(0, 0); break;
      case "filters": filterSheet(); break;
      case "sort": UI.sort = el.dataset.v; render(); break;
      case "onboard": onboardStart(); break;
      case "design-start": designStart(); break;
      case "design-standard": designStandard(); break;
      case "design-selbst": bauStart(!!UI.nachDesign || !S.prefs.designGefragt); break;
      case "design-bau": bauStart(false); break;
      case "design-vorlage": designVorlage(el.dataset.k); break;
      case "pref-tassen": S.prefs.tassenOriginal = el.dataset.v === "original"; save("prefs"); Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute("aria-pressed", String(b === el)); }); render(); break;
      case "bau-wahl": dzSetzen(UI.bau.teile[UI.bau.i][0], el.dataset.v); render(); bauZeigen(); bauBlick(); break;
      case "bau-zurueck": bauSchritt(Math.max(0, UI.bau.i - 1)); break;
      case "bau-weiter": if (UI.bau.i < UI.bau.teile.length - 1) bauSchritt(UI.bau.i + 1); else designFertig("Dein Design ist gespeichert"); break;
      case "bau-fertig": designFertig("Dein Design ist gespeichert"); break;
      case "ob-wahl": var obk = el.dataset.k, obv = el.dataset.v, obf = OB_FRAGEN[obk].feld;
        S.prefs[obf] = obk === "diet" || obk === "niveau" ? obv : +obv; if (obk === "persons") { portionenLeer(); V.personen(haushaltPortionen()); } save("prefs"); render();
        UI.ob.i++; if (UI.ob.i >= obSchritte().length) { obNachtragFertig(); break; } setTimeout(function () { onboardSheet(); }, 180); break;
      case "ob-weiter": UI.ob.i++; if (UI.ob.i >= obSchritte().length) { obNachtragFertig(); break; } onboardSheet(); break;
      case "ob-zurueck": UI.ob.i = Math.max(0, UI.ob.i - 1); onboardSheet(); break;
      case "onboard-save":
        var nm = $("#pname"); if (nm) S.prefs.name = nm.value.trim().slice(0, 30);
        var scv = document.querySelector('input[name="scv"]:checked'); if (scv) S.prefs.kurzbefehl = scv.value;
        S.prefs.onboarded = true; S.prefs.erstbefragung = ERSTBEFRAGUNG_VERSION; UI.ob = null; S.meta.wasNeu = WASNEU_VERSION; save("prefs"); save("meta"); closeSheet(); render();
        // Erster Gebrauch: einmal alle gespeicherten Instagram-Rezepte holen (Jakob, 11.12.) – danach ggf. Kurzbefehl Schritt für Schritt
        if (!S.meta.exportHinweisWeg && !Object.keys(S.recipes).some(function (k) { return !S.recipes[k].example; })) { exportAnleitungSheet(el.dataset.sc ? "teilen" : ""); break; }
        if (el.dataset.sc) coachStarten("teilen"); // Schritt für Schritt mit Bildern, Schritt 1 lädt den Kurzbefehl
        break;
      case "pref-persons": S.prefs.persons = Math.max(1, Math.min(12, (S.prefs.persons || 2) + (+el.dataset.d))); V.personen(haushaltPortionen()); save("prefs"); el.parentNode.querySelector("output").textContent = S.prefs.persons; portionenLeer(); render(); break;
      case "pref-diet": S.prefs.diet = el.dataset.v; save("prefs"); Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute("aria-pressed", String(b === el)); }); render(); break;
      case "pref-ohnefoto": S.prefs.ohneFoto = el.dataset.v; save("prefs"); Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute("aria-pressed", String(b === el)); }); render(); break;
      case "pref-theme": S.prefs.theme = el.dataset.v; save("prefs"); applyTheme(); Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute("aria-pressed", String(b === el)); }); break;
      case "fav": S.recipes[id].fav = !S.recipes[id].fav; save("recipes"); render(); toast(S.recipes[id].fav ? "Zu Favoriten hinzugefügt" : "Aus Favoriten entfernt"); break;
      case "more": moreSheet(id); break;
      case "cook": if (!kindErst(id, "kochen")) startCook(id); break;
      case "add-text":
        sheet('<h2>Fehlenden Text einfügen</h2><p class="small">Kopiere den Rest des Rezepts, zum Beispiel aus dem angepinnten Kommentar, der Nachricht oder vom Blog, und füge ihn hier ein. Die App liest Zutaten und Schritte daraus und ergänzt das Rezept.</p>' +
          '<div class="field"><label for="addtext">Text</label><textarea class="input" id="addtext" placeholder="Zutaten … / Zubereitung …"></textarea></div>' +
          '<div class="btnrow"><button class="btn" data-a="add-text-save" data-id="' + esc(id) + '">Übernehmen</button><button class="btn soft" data-a="close-sheet">Abbrechen</button></div>');
        break;
      case "add-text-save":
        var at = (($("#addtext") || {}).value || "").trim(), ae = S.recipes[id];
        if (at && ae && ae.input) toast(ergaenzen(ae, { commentText: (ae.input.commentText ? ae.input.commentText + "\n\n" : "") + at }, "Rezept ergänzt"));
        closeSheet(); render(); break;
      case "cook-next": if (!UI.cook || UI.cook.step >= cookList(S.recipes[UI.cook.id].recipe).length - 1) break; UI.cook.step++; renderCook(); kochSpur(); break;
      case "vermutet-ja": var vj = (S.meta.vermutet || []).filter(function (x) { return x.id === id; })[0]; if (vj && S.recipes[id]) gekochtEintragen(id, true, vj.d ? Math.min(vj.at, new Date(vj.d + "T19:00").getTime() || vj.at) : vj.at); render(); toast("Eingetragen"); break;
      case "vermutet-nein": vermutetWeg(id, "nein"); render(); toast("Zurück im Vorrat, noch 3 Tage reserviert"); break;
      case "vermutet-test": var vtN = (S.meta.mahl || []).length; (S.meta.mahl || []).forEach(function (m) { m.bis = 0; m.sicher = 1; }); mahlPruefen(); closeSheet(); UI.detail = null; UI.tab = "vorrat"; render(); toast(vtN ? "So sieht es aus, wenn „Gekocht“ nie getippt wird" : "Erst einen Einkauf abschließen"); break;
      case "cook-prev": if (UI.cook.step > 0) { UI.cook.step--; renderCook(); } break;
      case "cook-close": endCook(); break;
      case "cook-done": if (!UI.cook || Date.now() - UI.cook.seit < 500) break; // zweiter Tipp auf „Weiter“ trifft sonst „Fertig gekocht“
        var cid = UI.cook.id, ce = S.recipes[cid];
        var cmin = Math.round((Date.now() - (UI.cook.start || Date.now())) / 60000), cr = ce.recipe;
        var cpr = K.zeitAusreisser({ min: cmin, geschaetzt: cr.timeTotal && !cr.timeOvernight ? cr.timeTotal : null, schritte: cookList(cr).length, besucht: Object.keys(UI.cook.besucht || {}).length,
          aktionen: [UI.cook.start].concat(UI.cook.aktionen || []), ende: Date.now(), laengsterSchritt: Math.max.apply(null, [0].concat((cr.steps || []).map(function (st) { return K.schrittMinutenAngabe(st) || 0; }))) });
        teFertig(cid, function () { if (cpr.ok || cpr.grund === "kurz") fotoFrage(cid); else zeitFrageSheet(cid, cmin, cpr); }); if (cpr.ok) zeitMerken(ce, cmin, "kochmodus"); break;
      case "kb-ok": case "kb-dazu": case "kb-ton": case "kb-auf": case "kb-an": case "kb-wuerz": case "kb-minus": case "kb-plus": case "kb-port": kbKlick(a, el); break;
      case "bon-kein": delete S.shopping.bonOffen; save("shopping"); closeSheet(); break;
      case "zeit-ja": zeitMerken(S.recipes[id], +el.dataset.min, "kochmodus-bestaetigt"); save("recipes"); closeSheet(); if (S.recipes[id].nochmal == null) nochmalSheet(id); else toast("Gemerkt: " + el.dataset.min + " Minuten"); break;
      case "zeit-nein": closeSheet(); if (S.recipes[id].nochmal == null) nochmalSheet(id); else toast("Okay, diese Zeit zählt nicht"); break;
      case "nochmal-frage": nochmalSheet(id); break;
      case "nochmal": S.recipes[id].nochmal = el.dataset.v === "ja"; save("recipes"); closeSheet(); render(); toast(el.dataset.v === "ja" ? "Gemerkt: kommt wieder in die Vorschläge" : "Gemerkt: taucht in Vorschlägen nicht mehr auf"); break;
      case "plan": planSheet(id); break;
      case "plan-tag": var pd = el.dataset.d, pl = S.plan[pd] = S.plan[pd] || [], pi = pl.indexOf(id); if (pi === -1 && !planDieseWoche().some(function (t) { return t.ids.indexOf(id) !== -1; })) kindNeueRunde(id); if (pi === -1) pl.push(id); else { pl.splice(pi, 1); if (S.meta.esser) { delete S.meta.esser[pd + "|" + id]; save("meta"); } } planTermine.l = null; save("plan"); render(); if (pi !== -1 || !kindErst(id, "plan")) planSheet(id); break;
      case "plan-einkauf":
        var pn = 0, pz = {}; planTermine.l = null;
        planDieseWoche().forEach(function (t) { t.ids.forEach(function (pid) { if (!(S.meta.planOk || {})[t.key + "|" + pid]) pz[pid] = (pz[pid] || 0) + (portionenWahl(pid) || defaultServings(S.recipes[pid].recipe, t.key)); }); }); // zweimal geplant = doppelte Menge
        Object.keys(pz).forEach(function (pid) {
          var pr = S.recipes[pid].recipe, ps = pz[pid], px = S.shopping.list.filter(function (x) { return x.id === pid; })[0];
          if (px && px.servings >= ps) return; listeNeuRechnen(pr); if (px) px.servings = ps; else S.shopping.list.push({ id: pid, servings: ps }); pn++; });
        UI.tab = "einkauf"; UI.detail = null; save("shopping"); render(); toast(pn ? pn + (pn === 1 ? " Rezept" : " Rezepte") + " auf der Einkaufsliste, ohne was du schon hast" : "Schon alles auf der Liste"); break;
      case "listen": listenSheet(id); break;
      case "kat-waehlen": UI.katWahl = null; katSheet(id); break;
      case "kat-toggle": (function () { var w = UI.katWahl && UI.katWahl.id === id ? UI.katWahl.k : [], c = el.dataset.c, i = w.indexOf(c); if (i === -1) w.push(c); else w.splice(i, 1); UI.katWahl = { id: id, k: w }; katSheet(id); })(); break;
      case "kat-speichern": katSpeichern(id); break;
      case "paket-kopie": (function () {
        var p = UI.paketKopie && (typeof UI.paketKopie === "string" ? K.paketLesen(UI.paketKopie) : K.paketPruefen(UI.paketKopie)); if (!p) { closeSheet(); return; }
        var res = A({ paket: p }), r = res.recipe; r.title = (r.title || "Rezept") + " (Kopie)";
        K.berechneNaehrwerte(r, NW, null, { zuordnungen: Z() });
        var nid = K.recipeId(r) + "-k" + Date.now().toString(36);
        S.recipes[nid] = { id: nid, recipe: r, input: { paket: p, url: p.u || "", account: p.a || "" }, addedAt: Date.now(), updatedAt: Date.now(), geteilt: true, userTitle: r.title };
        UI.paketKopie = null; save("recipes"); closeSheet(); UI.tab = "rezepte"; UI.detail = nid; render(); toast("Kopie gespeichert – so sieht es bei der Empfängerin aus");
      })(); break;
      case "liste-tag": var lk = S.listen[el.dataset.k]; if (lk) { var li = lk.ids.indexOf(id); if (li === -1) lk.ids.push(id); else lk.ids.splice(li, 1); save("listen"); listenSheet(id); } break;
      case "liste-neu": listeNeu(id); break;
      case "liste-zeigen": UI.katY = window.scrollY; UI.liste = el.dataset.k; render(); window.scrollTo(0, 0); break;
      case "liste-zurueck": UI.liste = null; render(); window.scrollTo(0, UI.katY || 0); break;
      case "liste-loeschen":
        var lname = (S.listen[el.dataset.k] || {}).name || "";
        if (!el.dataset.ok) { el.dataset.ok = "1"; el.textContent = "Wirklich löschen? Die Rezepte bleiben."; break; }
        var llZ = standMerken(["listen"]); delete S.listen[el.dataset.k]; save("listen"); UI.liste = null; render(); toastZurueck("Liste „" + lname + "“ gelöscht", llZ); break;
      case "uncook": entkochen(id); break;
      case "back": UI.detail = null; render(); window.scrollTo(0, UI.detailY || 0); UI.detailY = 0; break;
      case "settings": settingsSheet(); break;
      case "neuigkeiten": neuigkeitenSheet(); break;
      case "einstell": einstellSeite(el.dataset.k); break;
      case "profil": profilSheet(); break;
      case "pref-zeit": S.prefs.zeitWoche = +el.dataset.v; save("prefs"); Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute("aria-pressed", String(b === el)); }); render(); break;
      case "pref-niveau": S.prefs.niveau = el.dataset.v; save("prefs"); Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute("aria-pressed", String(b === el)); }); render(); break;
      case "kueche-profil": kuecheStart("profil"); break;
      case "kueche-geraet":
        var gl = S.prefs.geraete || [], gg = el.dataset.g, gi = gl.indexOf(gg);
        if (gi === -1) gl.push(gg); else gl.splice(gi, 1); S.prefs.geraete = gl; kuecheSpeichern();
        el.setAttribute("aria-pressed", String(gi === -1)); kuechePunkte(); break;
      case "kueche-punkt": if (!UI.kueche.gezogen) kuecheGehe(+el.dataset.i); break;
      case "kueche-weiter": if (UI.kueche.st < 0) kuecheSpeichern(); kuecheGehe(UI.kueche.st + 1); break;
      case "kueche-vor": kuecheGehe(UI.kueche.st - 1); break;
      case "kueche-zurueck": if (UI.kueche.st >= 0) kuecheGehe(-1); else kuecheZu(false); break;
      case "kueche-skip": kuecheZu(true); break;
      case "kueche-fertig": UI.kueche.ende = true; kuecheMalen(); break;
      case "kueche-aendern": UI.kueche.ende = false; UI.kueche.st = -1; kuecheMalen(); break;
      case "kueche-schluss": kuecheSpeichern(); kuecheZu(true); break;
      case "kueche-eigen-add": kuecheEigenAdd(); break;
      case "kueche-eigen-weg": S.prefs.geraeteEigen.splice(+el.dataset.i, 1); kuecheSpeichern(); if (UI.kueche.ende) kuecheMalen(); else $("#keigen").innerHTML = kuecheEigen(); break;
      case "pref-funktion": case "ob-funktion":
        var fu = S.prefs.funktionen || {}, fk = el.dataset.f; if (fk === "kompass") { kpSchalten(!kpAn(), el); break; } fu[fk] = !fnAn(fk); S.prefs.funktionen = fu; save("prefs");
        el.setAttribute("aria-checked", String(fnAn(fk))); if (!fnAn(UI.tab)) UI.tab = "rezepte"; render(); break;
      case "geraet-hab-ich": var gl2 = S.prefs.geraete || []; if (gl2.indexOf(el.dataset.g) === -1) gl2.push(el.dataset.g); S.prefs.geraete = gl2; save("prefs"); render(); toast(el.dataset.g + " ist jetzt in deiner Küche"); break;
      case "geraet-ok": if (S.recipes[id]) { S.recipes[id].geraetOk = true; save("recipes"); render(); } break;
      case "setup": setupSheet(); render(); break;
      case "share-paste": importFromClipboard(); break;
      case "blog-fetch": toast("Der Kurzbefehl holt die Blog-Seite …"); runShortcut(sichereUrl(el.dataset.t)); break;
      case "kommentar":
        var kw = el.dataset.t, ku = sichereUrl(el.dataset.u); if (!ku) break;
        var oeffne = function () { try { var a2 = document.createElement("a"); a2.href = ku; a2.target = "_blank"; a2.rel = "noopener"; document.body.appendChild(a2); a2.click(); a2.remove(); } catch (x) { location.href = ku; } };
        if (kw) { try { navigator.clipboard.writeText(kw).then(function () { toast("„" + kw + "“ kopiert – in Instagram als Kommentar einfügen"); setTimeout(oeffne, 600); }, oeffne); } catch (x) { oeffne(); } } else oeffne();
        break;
      case "blog-zu": var bz = S.recipes[id]; if (bz && UI.blogPending) { var mB = blogAnhaengen(bz, UI.blogPending); UI.blogPending = null; closeSheet(); UI.tab = "rezepte"; UI.detail = id; render(); toast(mB !== "Rezept vom Blog ergänzt" || K.completeness(bz.recipe).enough ? mB : "Blog angehängt – Rezept noch unvollständig"); if (!K.completeness(bz.recipe).enough) merkeFehler("blog-unvollstaendig", null, { link: bz.recipe.source.url, notiz: "Blog: " + String(bz.recipe.source.blogUrl || "").slice(0, 120) }); } break;
      case "blog-neu":
        var bp2 = UI.blogPending; UI.blogPending = null; closeSheet();
        var bIn = bp2.isHtml ? { caption: "", blogHtml: bp2.text, blogUrl: bp2.url, url: bp2.url } : { caption: "", commentText: bp2.text, blogUrl: bp2.url, url: bp2.url };
        startDraft(bIn); if (UI.draft && UI.draft.res.recipe.ingredients.length >= 2) { var bo = addRecipe(UI.draft.res, { input: bIn }); UI.draft = null; UI.tab = "rezepte"; UI.detail = bo.id; toast("Rezept vom Blog gespeichert"); } else { UI.tab = "neu"; }
        render(); break;
      case "trotzdem-speichern": var tsp = UI.keinRezept; UI.keinRezept = null; closeSheet(); if (tsp) { handleImport(tsp, "sicher"); render(); } break;
      case "share-apply": var stx = (($("#sharetext") || {}).value || ""); closeSheet(); if (geteiltVerarbeiten(stx)) break; var sf = payloadFields(stx); if (sf && handleImport(sf, true)) render(); else diagSheet("Kein geteiltes Rezept erkannt.", stx, !stx.trim() ? "zwischenablage-leer" : sf ? "nicht-gelesen" : "keine-daten"); break;
      case "sc-version": if (el.dataset.v === "komplett" && !komplettBereit()) break; S.prefs.kurzbefehl = el.dataset.v; save("prefs"); UI.showBuild = false; setupSheet(); break;
      case "sc-wahl": UI.scWahl = true; setupSheet(); break;
      case "kb-tipp-weg": S.meta.kbTippWeg = true; save("meta"); render(); break;
      case "mark-cooked":
        var mc = S.recipes[id];
        if (mc.lastCooked && relDay(mc.lastCooked) === "heute") { if (!teWieder(id)) toast("Für heute schon eingetragen"); break; }
        if (kpAn() && teArt(id, {}) === "rest") { UI.kpMahl = kpMahlNeu(); teReste(id); break; } // vom letzten Mal ist noch etwas da und zum Kochen fehlt das meiste
        var mcE = gekochtEintragen(id); render(); setTimeout(function () { kochBilanz(id, mcE, function () { fotoFrage(id); }); }, 300); break;
      case "abhaken": // Zutat durchstreichen = „lasse ich weg“: bleibt gespeichert, gilt für Einkaufsliste, Vorrat und Nährwerte (Jakob, 25.12.2026)
        var abE = S.recipes[id], abI = abE && abE.recipe.ingredients[+el.dataset.n]; if (!abI) break;
        if (abI.weg) delete abI.weg; else abI.weg = true;
        K.berechneNaehrwerte(abE.recipe, NW, null, { zuordnungen: Z() }); planTermine.l = null; save("recipes"); render();
        if (S.shopping.list.some(function (x) { return x.id === id; })) toast(abI.weg ? abI.name + " von der Einkaufsliste genommen" : abI.name + " steht wieder auf der Einkaufsliste");
        break;
      case "ing-da": // Punkt im Rezept: hast du / fehlt – direkt im Vorrat
        var idE = S.recipes[id], idI = idE && idE.recipe.ingredients[+el.dataset.n]; if (!idI) break;
        var idF = idE.recipe.servings ? (portionenWahl(id) || defaultServings(idE.recipe)) / idE.recipe.servings : 1, idHat = haveKey(idI, idF, idE.recipe), idZ = standMerken(["pantry", "shopping"]), idG = K.zutatGramm(idI, NW), idR = reserviert(V.schluessel(idI), idE.recipe) || 0;
        setHave(V.schluessel(idI), !idHat, { name: idI.name, gang: idI.aisle, bedarf: idG == null ? null : idG * idF + idR }); render();
        toastZurueck(idI.name + (idHat ? " → Nicht zu Hause" : " ist jetzt im Vorrat"), idZ); break;
      case "schritte-zusammen":
        var sz = S.recipes[id]; if (!sz) break; sz.schritteZusammen = true; K.schritteZusammenfuehren(sz.recipe); sz.updatedAt = Date.now(); save("recipes");
        merkeFehler("schritte-zusammengefuehrt", null, { link: (sz.recipe.source && sz.recipe.source.url) || "", notiz: "Automatisch geteilte Schritte wieder zusammengeführt" });
        render(); toast("Zusammengeführt – die App lernt daraus"); break;
      case "foto-machen": fotoAufnehmen(id); break;
      case "foto-album": fotoAufnehmen(id, true); break;
      case "doppelt-wahl": (function () {
        var e = S.recipes[id], i = e && e.recipe.ingredients[+el.dataset.n], q = parseFloat(el.dataset.q); if (!i || !i.doppelt || isNaN(q)) return;
        e.doppelt = e.doppelt || {}; e.doppelt[i.key] = q; i.qty = q; i.doppelt.gewaehlt = true;
        K.berechneNaehrwerte(e.recipe, NW, null, { zuordnungen: Z() }); save("recipes"); render(); toast("Menge übernommen: " + K.fmtQty(q) + " " + i.name);
      })(); break;
      case "foto-nein": if (S.recipes[id]) { S.recipes[id].fotoNein = true; save("recipes"); } closeSheet(); if (S.recipes[id] && S.recipes[id].nochmal == null) setTimeout(function () { nochmalSheet(id); }, 300); break;
      case "foto-weg": var fwF = S.fotos[id]; delete S.fotos[id]; save("fotos"); closeSheet(); render(); toastZurueck("Foto entfernt", function () { S.fotos[id] = fwF; save("fotos"); }); break;
      case "export-anleitung": exportAnleitungSheet(); break;
      case "wasneu-ok": S.meta.wasNeu = WASNEU_VERSION; save("meta"); closeSheet(); break;
      case "wasneu-version": S.prefs.kurzbefehl = el.dataset.v; save("prefs"); closeSheet(); wasNeuPruefen(); break;
      case "export-spaeter": S.meta.exportHinweisWeg = true; save("meta"); closeSheet(); if (el.dataset.weiter) coachStarten(el.dataset.weiter); break;
      case "show-build": UI.showBuild = true; setupSheet(); break;
      case "sc-run-link": closeSheet(); UI.pasteText = ""; runShortcut(el.dataset.t); break;
      case "sc-test": closeSheet(); toast("Kurzbefehl wird mit einem Beispiel-Link gestartet …"); setTimeout(function () { runShortcut("https://www.instagram.com/p/C0Test/"); }, 400); break;
      case "protokoll-show": protokollSheet(); break;
      case "fuellen": fuellenSheet(); break;
      case "fuellen-los": fuellenLaden(); break;
      case "fuellen-leer": el.disabled = true; UI.fuellen = { da: {}, reihe: [], fehler: [] }; fuellenSetzen(); break;
      case "fuellen-trotzdem": fuellenSetzen(); break;
      case "protokoll-export": protokollExport(); break;
      case "protokoll-leeren": if (confirm("Testprotokoll leeren?")) { S.protokoll = []; save("protokoll"); protokollSheet(); } break;
      case "close-sheet": closeSheet(); if (einwilligungFehlt()) setTimeout(ersterStart, 50); break;
      case "titel-sprache":
        S.recipes[id].titelSprache = el.dataset.s; save("recipes");
        if ($("#ts-immer") && $("#ts-immer").checked) { S.prefs.titelSprache = el.dataset.s; save("prefs"); }
        closeSheet(); render(); break;
      case "pref-titelsprache": if (el.dataset.v === "fragen") delete S.prefs.titelSprache; else S.prefs.titelSprache = el.dataset.v; save("prefs"); Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute("aria-pressed", String(b === el)); }); render(); break;
      case "mehrere-alle": Array.prototype.forEach.call(document.querySelectorAll(".mw"), function (c) { c.checked = true; }); /* weiter wie Speichern */
      case "mehrere-save":
        var mws = Array.prototype.filter.call(document.querySelectorAll(".mw"), function (c) { return c.checked; }).map(function (c) { return +c.dataset.k; });
        if (!mws.length) { toast("Bitte mindestens ein Rezept auswählen"); break; }
        var mm = UI.mehrere, erstes = null;
        mws.forEach(function (k) {
          var tl = mm.mr.teile[k], inpT = Object.assign({}, mm.input, { caption: tl.text, captionDe: "", teil: k + 1, teilVon: mm.mr.anzahl, teilTitel: tl.titel });
          var outT = addRecipe(A(inpT), { input: inpT }); if (!erstes) erstes = outT.id;
        });
        UI.mehrere = null; closeSheet(); UI.tab = "rezepte"; UI.detail = erstes; render();
        toast(mws.length === 1 ? "1 Rezept gespeichert" : mws.length + " Rezepte gespeichert");
        if (mm.input.account) setTimeout(function () { folgenPruefen(mm.input.account); }, 1800);
        setTimeout(function () { titelSpracheFragen(erstes); }, 700);
        break;
      case "coach-next": if (COACH.key && COACH.i < GUIDES[COACH.key].s.length - 1) { COACH.i++; coachMalen(); } else coachFertig(); break;
      case "coach-skip": coachFertig(true); break;
      case "coach-ring": if (COACH.key && COACH.i < GUIDES[COACH.key].s.length - 1) { COACH.i++; coachMalen(); } else coachFertig(); break;
      case "coach-adresse": copy(location.origin + location.pathname, "Kopiert – jetzt Safari öffnen und oben einsetzen"); break;
      case "coach-sc": S.meta.setupAsked = true; save("meta");
        if (scLink()) { try { window.open(scLink(), "_blank", "noopener"); } catch (x) { location.href = scLink(); } }
        else { COACH.key = null; $("#coach").innerHTML = ""; UI.showBuild = true; setupSheet(); }
        break;
      case "coach-start": if (el.dataset.wn) { S.meta.wasNeu = WASNEU_VERSION; save("meta"); } coachStarten(el.dataset.k); break;
      case "info": infoSheet(); break;
      case "info-detail": UI.infoDetail = el.dataset.v === "1"; infoSheet(); break;
      case "guides-reset": S.meta.guides = {}; save("meta"); closeSheet(); render(); toast("Anleitungen werden wieder gezeigt"); break;
      case "filter": var g = el.dataset.g, v = el.dataset.v; UI.filter[g] = UI.filter[g] === v ? null : v; render(); if (el.dataset.keep) filterSheet(); break;
      case "filter-reset": UI.filter = {}; UI.ohne = []; render(); if (el.dataset.keep) filterSheet(); break;
      case "ohne-add": ohneAdd(UI.ohne, "#ohne-q"); render(); filterSheet(); break;
      case "ohne-weg": UI.ohne = UI.ohne.filter(function (w) { return w !== el.dataset.w; }); render(); if (el.dataset.keep) filterSheet(); break;
      case "ohne-immer-add": ohneAdd(S.prefs.ohne, "#ohne-immer-q"); save("prefs"); render(); ohneNeuZeigen(); break;
      case "ohne-immer-weg": S.prefs.ohne = S.prefs.ohne.filter(function (w) { return w !== el.dataset.w; }); save("prefs"); render(); ohneNeuZeigen(); break;
      case "ob-ohne": if (S.prefs.ohne.indexOf(el.dataset.w) === -1) S.prefs.ohne.push(el.dataset.w); else S.prefs.ohne = S.prefs.ohne.filter(function (w) { return w !== el.dataset.w; }); save("prefs"); onboardSheet(); break;
      case "menge-auf": UI.mengeFuer = UI.mengeFuer === el.dataset.t ? null : el.dataset.t; render(); var mlN = $(".mengeleiste"); if (mlN) mlN.scrollIntoView({ block: "center" }); break;
      case "menge-egal": UI.mengeFuer = null; render(); break;
      case "menge-fuer": mengeSetzen(el.dataset.v); break;
      case "extra-add": extraAdd(); break;
      case "vorrat-add": vorratAdd(); break;
      case "diesmal-weg": var dwZ = standMerken(["shopping", "pantry"]), dwI = shoppingItems().filter(function (x) { return x.key === el.dataset.k; })[0]; S.shopping.weg = S.shopping.weg || {};
        if (dwI && S.shopping.done[dwI.key]) { hakenSetzen(dwI, false); einkaufVorrat(dwI.vk); } eigeneWeg(dwI); // lag schon im Wagen: Vorrat wie vorher
        S.shopping.weg[el.dataset.k] = true; delete S.shopping.done[el.dataset.k]; save("shopping"); render(); toastZurueck("Diesmal von der Liste genommen", dwZ); break;
      case "extra-weg": var exZ = standMerken(["shopping"]); S.shopping.extra = (S.shopping.extra || []).filter(function (x) { return x.t !== el.dataset.t; }); delete S.shopping.done["x:" + el.dataset.t]; save("shopping"); render(); toastZurueck("„" + el.dataset.t + "“ gelöscht", exZ); break;
      case "timer-start": timerStart(+el.dataset.min, el.dataset.t); break;
      case "timer-stop": UI.timers = UI.timers.filter(function (t) { return String(t.id) !== el.dataset.id; }); timerMerken(); timerZeigen(); break;
      case "koch-weiter": kochWeiter(); break;
      case "koch-weg": delete S.meta.kochen; UI.timers = UI.timers.filter(function (t) { return !t.fertig; }); timerMerken(); render(); break;
      case "remove-examples": var reR = {}, reZ = standMerken(["shopping"]); Object.keys(S.recipes).forEach(function (k) { if (S.recipes[k].example) reR[k] = S.recipes[k]; }); Object.keys(S.recipes).forEach(function (k) { if (S.recipes[k].example) delete S.recipes[k]; }); S.shopping.list = S.shopping.list.filter(function (x) { return S.recipes[x.id]; }); save("recipes"); save("shopping"); render(); toastZurueck("Beispiele entfernt", function () { Object.assign(S.recipes, reR); save("recipes"); reZ(); }); break;
      case "orig": UI.showOrig[id] = !UI.showOrig[id]; closeSheet(); render(); break;
      case "serv": var e = S.recipes[id], cur = portionenWahl(id) || defaultServings(e.recipe); portionenSetzen(id, +el.dataset.d > 0 ? Math.min(100, Math.floor(cur + 1)) : Math.max(kinderListe().length ? 0.5 : 1, Math.ceil(cur - 1))); render(); break; // 2,5 → 3 oder 2
      case "to-list":
        var e2 = S.recipes[id], sv = portionenWahl(id) || defaultServings(e2.recipe);
        var ex = S.shopping.list.filter(function (x) { return x.id === id; })[0];
        if (!ex || ex.servings !== sv) listeNeuRechnen(e2.recipe);
        if (ex) ex.servings = sv; else S.shopping.list.push({ id: id, servings: sv });
        save("shopping"); render();
        var tlN = missingOf(e2.recipe, sv).missing; toast(tlN + (tlN === 1 ? " Zutat" : " Zutaten") + " auf der Einkaufsliste");
        break;
      case "text-zutat": if (extraDrauf(el.dataset.t)) S.shopping.extra = S.shopping.extra.filter(function (x) { return x.t.toLowerCase() !== el.dataset.t.toLowerCase(); }); else (S.shopping.extra = S.shopping.extra || []).push({ t: el.dataset.t, at: Date.now() }); save("shopping"); render(); break;
      case "unlist": var ulZ = standMerken(["shopping"]), ulP = portionenWahl(id); S.shopping.list = S.shopping.list.filter(function (x) { return x.id !== id; }); portionenAufraeumen([id]); save("shopping"); render(); toastZurueck("Von der Liste genommen", function () { ulZ(); if (ulP) portionenSetzen(id, ulP); }); break;
      case "clear-list":
        var altL = JSON.stringify(S.shopping), gekN = Object.keys(S.shopping.gekauft || {}).length, altP = JSON.stringify(S.pantry);
        var altMa = JSON.stringify(S.meta.mahl || []), mahlN = mahlEinkauf(), altPo = JSON.stringify(S.meta.portionen || {}), altIds = S.shopping.list.map(function (x) { return x.id; });
        var letzteL = listeMerken(); oftZaehlen(listeItems().filter(function (i) { return S.shopping.done[i.key]; }));
        S.shopping = { list: [], done: {}, extra: [], gaenge: S.shopping.gaenge || {}, oft: S.shopping.oft, reihe: S.shopping.reihe, letzte: letzteL, buch: buchLose(), bons: S.shopping.bons || [] }; if (gekN && fnAn("vorrat")) S.shopping.bonOffen = { at: Date.now(), n: 0, z: 0 }; else if (JSON.parse(altL).bonOffen) S.shopping.bonOffen = JSON.parse(altL).bonOffen; portionenAufraeumen(altIds); save("shopping"); render();
        toastZurueck(gekN ? gekN + (gekN === 1 ? " Zutat" : " Zutaten") + " im Vorrat" + (mahlN ? ", reserviert für " + mahlN + (mahlN === 1 ? " Gericht" : " Gerichte") : "") : "Liste geleert", function () { S.meta.mahl = JSON.parse(altMa); S.meta.portionen = JSON.parse(altPo); save("meta"); S.shopping = JSON.parse(altL); S.pantry = JSON.parse(altP); save("shopping"); save("pantry"); }); break;
      case "done":
        var dIt = listeItems().filter(function (x) { return x.key === el.dataset.k; })[0];
        if (!dIt) break; hakenSetzen(dIt, !S.shopping.done[dIt.key]);
        if (dIt.vk) einkaufVorrat(dIt.vk); save("shopping"); render(); if (UI.laden) ladenMalen(); break;
      case "have": case "noch-da":
        var hIt = shoppingItems().filter(function (x) { return x.key === el.dataset.k; })[0] || { key: el.dataset.k };
        hakenSetzen(hIt, false); eigeneWeg(hIt); setHave(el.dataset.k, true, { name: hIt.name, gang: hIt.aisle, bedarf: hIt.bedarf }); save("shopping"); if (el.closest && el.closest("#layer")) closeSheet(); render(); toast(a === "noch-da" ? "Gemerkt: ist noch da" : "Im Vorrat gemerkt"); break;
      case "need": setHave(el.dataset.k, false); render(); break;
      case "vorrat-stufe":
        var vsK = el.dataset.k, vsF = { da: "wenig", wenig: "leer", leer: "da" }, vsA = el.dataset.v || "leer", vsN = vsF[vsA];
        if (S.shopping.gekauft) delete S.shopping.gekauft[vsK];
        var vsB = UI.stufeBasis = UI.stufeBasis || {}; if (!vsB[vsK] || Date.now() - vsB[vsK].at > 6e5) vsB[vsK] = { at: Date.now(), e: S.pantry[vsK] ? JSON.parse(JSON.stringify(S.pantry[vsK])) : null };
        V.setzen(S.pantry, vsK, vsN, { basis: vsB[vsK].e, name: (S.pantry[vsK] || {}).name, gang: (S.pantry[vsK] || {}).gang || gangFuer(V.anzeige(vsK)) });
        save("pantry"); save("shopping");
        if (vsN === "leer") { verschobenMerken(vsK, vsB[vsK].e, "hand"); render(); toastZurueck(V.anzeige(vsK, (S.pantry[vsK] || {}).name) + " → Nicht zu Hause", function () { verschobenZurueck(vsK); }); } else render();
        break;
      case "verschoben-zurueck": verschobenZurueck(el.dataset.k); render(); toast("Wieder im Vorrat"); break;
      case "ort-auf": UI.ortY = window.scrollY; UI.ort = el.dataset.k; render(); window.scrollTo(0, 0); break;
      case "ort-zu": UI.ort = null; render(); window.scrollTo(0, UI.ortY || 0); break;
      case "ort-aendern": ortSheet(el.dataset.k); break;
      case "ort-setzen": ortSetzen(UI.ortK, el.dataset.o); break;
      case "ort-neu": ortNeu(); break;
      case "vorrat-kamera": UI.vkam = !UI.vkam; render(); if (UI.vkam) rein($("#app .addrow + .btnrow"), "scale(.97)", 160); break;
      case "neige-mehr": UI.neigeMehr = true; render(); break;
      case "bald-rezept": UI.reste = baldListe(vorratListe()).slice(0, 4).map(function (x) { return x.name; }).join(", "); resteSheet(); break;
      case "frage-setzen": V.setzen(S.pantry, el.dataset.k, el.dataset.v, { name: (S.pantry[el.dataset.k] || {}).name, gang: (S.pantry[el.dataset.k] || {}).gang || gangFuer(V.anzeige(el.dataset.k)) }); save("pantry"); UI.frageOk = UI.frageOk || {}; UI.frageOk[el.dataset.k] = el.dataset.v; if (UI.frage && UI.frage.every(function (x) { return UI.frageOk[x]; })) frageZu("Danke – Vorrat ist aktuell"); else render(); break;
      case "frage-zu": frageZu(""); break;
      case "frage-test": UI.frage = null; S.meta.vorratFrage = 1; UI.frageTest = true; closeSheet(); UI.detail = null; UI.ort = null; UI.tab = "vorrat"; render(); break;
      case "kamera-ok": kameraOk(el.dataset.k); break;
      case "kamera-ohne": barcodeSheet(true); break;
      case "bon": bonSheet(); break;
      case "bon-mehr": bonSheet(true); break;
      case "bon-text": bonTextSheet(); break;
      case "bon-stopp": UI.bonLauf = 0; if (UI.bonWorker) { UI.bonWorker.terminate(); UI.bonWorker = null; } closeSheet(); break;
      case "bon-lesen": bonAuswerten(); break;
      case "bon-ordnen": case "bon-da": case "bon-auf": case "bon-nochmal": case "bon-zurliste": case "bon-haken": case "bon-fehlt": case "bon-posten": bonKlick(a, el); break;
      case "bon-ok": bonUebernehmen(); break;
      case "barcode": barcodeSheet(); break;
      case "barcode-nr": var bn = (($("#ean") || {}).value || "").replace(/\D/g, ""); if (/^(\d{8}|\d{12,13})$/.test(bn) && V.pruefziffer(bn.length === 12 ? "0" + bn : bn)) barcodeSuchen(bn.length === 12 ? "0" + bn : bn); else toast("Bitte alle Ziffern unter dem Strichcode eingeben"); break;
      case "bar-anzahl": barcodeAnzahl(+el.dataset.d); break;
      case "barcode-ok": barcodeUebernehmen(); break;
      case "produkt-merken": produktMerken(); break;
      case "zutat-neu": zutatNeu(($("#vorrat-q") || {}).value || ""); break;
      case "zutat-produkt": allgemeinSheet("hand:", (($("#vorrat-q") || {}).value || "").trim(), "", ""); break;
      case "treffer-alle": var trE = $("#vorrat-q"); UI.trefferAlle = suchForm(trE.value.replace(/\d+([.,]\d+)?\s*(kg|g|ml|l|x)?\b/gi, "").trim()); vorschlagZeigen(trE); break;
      case "lm-vorschlag": vorschlagNehmen(el.dataset.f, el.dataset.n); break;
      case "such-vorschlag": UI.q = el.dataset.n; render(); break;
      case "allgemein-ok": allgemeinFertig(false); break;
      case "allgemein-ohne": allgemeinFertig(true); break;
      case "bon-zuordnen": var bzU = UI.bon && UI.bon.unbekannt[+el.dataset.n]; if (bzU) sheet('<h2>Was steht da?</h2><p>Bon: ' + esc(bzU) + '</p>' + zuordnenFeld("bon:" + el.dataset.n, { produkt: bzU, g: V.mengeText(bzU) }) + '<button class="btn soft" data-a="bon-zurueck">Zurück zum Bon</button>'); break;
      case "bon-zurueck": bonErgebnis(); break;
      case "produkt-falsch": var pfP = (S.meta.produkte || {})[el.dataset.code] || {}; sheet('<h2>Zutat ändern</h2>' + (pfP.produkt ? '<p>' + esc(pfP.produkt) + '</p>' : '') + zuordnenFeld(el.dataset.code, pfP)); break;
      case "toggle-have": UI.showHave = !UI.showHave; render(); break;
      case "copy-item": copy(el.dataset.t, "„" + el.dataset.t + "“ kopiert"); break;
      case "copy-all": copy(K.shoppingText(listeItems().filter(function (i) { return !S.shopping.done[i.key]; })), "Einkaufsliste kopiert"); break;
      case "share-list":
        var lp = listePaket(), offen = lp.offen;
        var lLink = teilLink("l", lp.paket), txt = K.shoppingText(offen) + "\n\nIn deiner Kombüse übernehmen:\n" + lLink;
        try { if (navigator.share) { navigator.share({ title: "Einkaufsliste", text: "Einkaufsliste (" + offen.length + ") – in deiner Kombüse übernehmen:", url: lLink }).catch(function () {}); break; } } catch (x) { /* weiter */ }
        copy(txt, "Einkaufsliste kopiert"); break;
      case "share-plan":
        var wp = wochePaket(), tageP = wp.tage;
        var linkP = teilLink("w", wp.paket);
        var txtP = "Unser Wochenplan:\n" + tageP.map(function (t) { return "- " + t.name + ": " + t.ids.map(function (i2) { return titleOf(S.recipes[i2]); }).join(", "); }).join("\n") + "\n\nIn deiner Kombüse übernehmen (mit allen Rezepten):\n" + linkP;
        try { if (navigator.share) { navigator.share({ title: "Wochenplan", text: "Unser Wochenplan (" + tageP.reduce(function (n, t) { return n + t.ids.length; }, 0) + " Gerichte, mit Rezepten) – in deiner Kombüse übernehmen:", url: linkP }).catch(function () {}); break; } } catch (x) { /* weiter */ }
        copy(txtP, "Wochenplan kopiert"); break;
      case "teil-uebernehmen": teilUebernehmen(); break;
      // Ein Tipp (Jakob 15.12.2026): kopieren (Rückfallweg) und die installierte Kombüse direkt öffnen.
      // iOS 26+ kennt dafür „webapp://<Adresse>“; klappt das nicht, bleibt das Blatt mit der Anleitung stehen.
      case "uebergabe-kopieren": if (UI.uebergabe) copy(UI.uebergabe.link, "Kopiert – jetzt die Kombüse öffnen → „+“ → „Geteiltes einfügen“"); break;
      case "uebergabe-hier": if (UI.uebergabe) { var uh = UI.uebergabe.hier; UI.uebergabe = null; closeSheet(); setTimeout(uh, 350); } break;
      case "share-recipe":
        var r = S.recipes[id].recipe, t = K.toCookidoo(r).fullText.replace(/^.*\n/, titleOf(S.recipes[id]) + "\n");
        // Kombüse-Link (B6): Daten hinter „#“, gehen an keinen Server; Original-Link immer dabei
        t = titleOf(S.recipes[id]) + "\n\nIn Kombüse öffnen (oder Link kopieren und in Kombüse auf + und „Geteiltes einfügen“ tippen):\n" + kombueseLink(S.recipes[id]) + (r.source.url ? "\n\nOriginal" + (r.source.account ? " von @" + r.source.account : "") + ": " + r.source.url : "") + "\n\n" + t.replace(/^.*\n/, "");
        // Kurz teilen (15.12.): Titel + Original im Text, Kombüse-Link als Vorschaukarte; ganzer Rezepttext nur beim Kopieren
        var kL = kombueseLink(S.recipes[id]);
        try { if (navigator.share) { navigator.share({ title: titleOf(S.recipes[id]), text: titleOf(S.recipes[id]) + (r.source.url ? "\nOriginal" + (r.source.account ? " von @" + r.source.account : "") + ": " + r.source.url : "") + "\n\nIn deiner Kombüse übernehmen:", url: kL }).catch(function () {}); break; } } catch (x) { /* weiter */ }
        copy(t, "Rezept kopiert"); break;
      case "rename": renameSheet(id); break;
      case "edit": editSheet(id); break;
      case "pruef-ok": if (S.recipes[id]) { S.recipes[id].pruefOk = true; save("recipes"); render(); toast("Alles klar – Hinweis ausgeblendet"); } break;
      case "pruef-toggle": S.prefs.pruefen = !pruefAn(); save("prefs"); el.setAttribute("aria-checked", String(pruefAn())); render(); break;
      case "pruef-original": if (S.recipes[id] && S.recipes[id].input) sheet('<h2>Beschreibung aus dem Beitrag</h2><p class="small muted">So stand es im Original. Fehlt etwas im Rezept, tippe auf „Korrigieren“.</p><div class="group" style="padding:12px;white-space:pre-wrap;font-size:.9rem;max-height:55vh;overflow:auto">' + esc(S.recipes[id].input.caption || "") + '</div><div class="btnrow"><button class="btn accent" data-a="edit" data-id="' + esc(id) + '">Korrigieren</button><button class="btn soft" data-a="close-sheet">Schließen</button></div>'); break;
      case "nw-add": nwStart(el.dataset); break;
      case "fehler-del": S.lernen.fehler.splice(+el.dataset.n, 1); save("lernen"); lernSheet(); break;
      case "titel-del": S.lernen.titel.splice(+el.dataset.n, 1); save("lernen"); lernSheet(); break;
      case "fehler-later": S.meta.fehlerSnooze = offeneFehler().length + 2; save("meta"); render(); break;
      case "melden": meldenSheet(id); break;
      case "melden-send":
        var me = S.recipes[id], mr = me.recipe, wahl = [].map.call(document.querySelectorAll("#layer [data-mg][aria-pressed=true]"), function (b) { return b.dataset.mg; });
        var mf = merkeFehler("gemeldet", null, { link: (mr.source && mr.source.url) || "", notiz: (wahl.join(", ") + ((($("#meldetext") || {}).value || "").trim() ? " – " + $("#meldetext").value.trim().slice(0, 200) : "")) || "ohne Angabe", rezept: { zutaten: mr.ingredients.length, schritte: mr.steps.length, wo: (mr.elsewhere && mr.elsewhere.wo) || "" } });
        if (mf && me.input) mf.beschreibung = String(me.input.caption || "").slice(0, 6000) + (me.input.captionDe ? "\n\n--- Übersetzung ---\n" + String(me.input.captionDe).slice(0, 4000) : "");
        save("lernen"); closeSheet(); render(); toast(mf ? "Gespeichert – geht gesammelt mit „An Jakob schicken“ raus" : "Konnte nicht gespeichert werden"); break;
      case "melden-toggle": el.setAttribute("aria-pressed", el.getAttribute("aria-pressed") === "true" ? "false" : "true"); break;
      case "off-suche": offSuche(); break;
      case "off-pick":
        nwLesen(); var sko = nwStkPruefen(); if (!sko.ok) break;
        var ot = UI.nw.off && UI.nw.off.treffer[+el.dataset.n]; if (!ot) break;
        var opr = K.pruefeNaehrwerte(ot.n, { name: UI.nw.name, suche: BLS_SUCHE, stk: sko.v });
        var oe = K.eigenerNaehrwert(UI.nw.name, ot.n, { stk: sko.v, quelle: "Open Food Facts (ODbL)", notiz: ot.name + (ot.marke ? " · " + ot.marke : ""), off: ot.code, hinweise: opr.hinweise });
        oe.art = "off"; oe.name = ot.name + " (Open Food Facts)";
        nwFertig(oe, "Gespeichert – Werte aus Open Food Facts für „" + UI.nw.name + "“"); break;
      case "nw-tab": nwLesen(); UI.nw.tab = el.dataset.t; UI.nw.pruefung = null; nwSheet(); break;
      case "nw-pick":
        nwLesen(); var sk = nwStkPruefen(); if (!sk.ok) break;
        var pk = UI.sug[+el.dataset.n]; if (!pk) break;
        var pe = { bls: pk.entry.bls, name: pk.entry.name, n: pk.entry.n, art: "bls" }; if (sk.v != null) pe.stk = sk.v;
        nwFertig(pe); break;
      case "nw-stk-save":
        nwLesen(); var sk2 = nwStkPruefen(); if (!sk2.ok) break;
        var base = UI.nw.entry || {}; nwFertig(Object.assign({}, base, { stk: sk2.v, art: base.art === "eigen" ? "eigen" : "stueck", geprueft: false })); break;
      case "nw-kj": nwLesen(); UI.nw.werte.kcal = String(UI.nw.pruefung.kcalAusKj); UI.nw.pruefung = null; nwSheet(); break;
      case "nw-save":
        nwLesen(); var fw = UI.nw, w = {}; K.NW_FELDER.forEach(function (k) { w[k] = nwZahl(fw.werte[k]); });
        var sk3 = nwStkPruefen(); if (!sk3.ok) break;
        var pr = K.pruefeNaehrwerte(w, { name: (fw.notiz || "").trim() || fw.name, suche: BLS_SUCHE, stk: sk3.v });
        if (!pr.ok || (pr.hinweise.length && !el.dataset.ok)) { fw.pruefung = pr; nwSheet(); var nt = $("#layer .note"); if (nt) nt.scrollIntoView({ block: "center" }); break; }
        nwFertig(K.eigenerNaehrwert(fw.name, w, { stk: sk3.v, quelle: fw.quelle, notiz: (fw.notiz || "").trim(), hinweise: pr.hinweise }), "Gespeichert – eigene Angabe für „" + fw.name + "“"); break;
      case "edit-save": saveEdit(id); break;
      case "lern-show": lernSheet(); break;
      case "lern-send": lernSenden(); break;
      case "lern-later": S.meta.lernSpaeter = K.lernSpaeter(S.lernen, S.meta.lernSpaeter); save("meta"); closeSheet(); render(); toast("Okay, ich erinnere dich nach 5 Rezepten oder in 3 Tagen"); break;
      case "lern-popup": memeOrdnerLaden().then(function () { lernPopup(); }); break;
      case "meme-next": var mn = memeWahl(lernStand().grund, el.dataset.id); var mel = $("#layer .meme"); if (mn && mel) { mel.outerHTML = memeHtml(mn, lernStand()); S.meta.lernMeme = mn.id; save("meta"); } break;
      case "lern-reset":
        if (!el.dataset.ok) { confirmSheet("Alles Gelernte zurücksetzen?", "lern-reset", "", "Zurücksetzen"); break; }
        var keep = { rezepte: S.lernen.rezepte, gesendetAm: S.lernen.gesendetAm }; S.lernen = Object.assign(K.neuerLernspeicher(), keep); save("lernen"); reanalyseAlle(); closeSheet(); render(); toast("Zurückgesetzt"); break;
      case "lern-del":
        var it = lernListe()[+el.dataset.n];
        if (it) {
          if (it.k === "floskel") { var c = S.lernen.creator[it.a]; if (c && c.zeilen) c.zeilen[it.v] = 0; (S.lernen.keineFloskel = S.lernen.keineFloskel || {})[it.v] = 1; }
          else if (it.k === "zuord") { delete S.zuord[it.v]; save("zuord"); nwNeuRechnen(it.v); }
          else if (it.k === "verbrauch") { delete S.pantry[it.v].v; save("pantry"); }
          else if (it.k === "nutzung") delete S.lernen.nutzung;
          else if (S.lernen[it.k]) delete S.lernen[it.k][it.v];
          extraItems.merk = {}; save("lernen"); reanalyseAlle(); lernSheet(); render();
        }
        break;
      case "rename-save": var nt = ($("#newtitle").value || "").trim(); if (nt) { S.recipes[id].userTitle = nt; S.recipes[id].updatedAt = Date.now(); save("recipes"); titelLernen(id); } closeSheet(); render(); break;
      case "delete":
        if (!el.dataset.ok) { confirmSheet("Rezept löschen?", "delete", id, "Löschen"); break; }
        var delR = S.recipes[id], delP = portionenWahl(id), delM = (S.meta.mahl || []).filter(function (m) { return m.id === id; }), delZ = standMerken(["shopping", "plan", "listen"]);
        delete S.recipes[id]; S.shopping.list = S.shopping.list.filter(function (x) { return x.id !== id; }); save("recipes"); save("shopping");
        Object.keys(S.plan).forEach(function (d) { S.plan[d] = S.plan[d].filter(function (x) { return x !== id; }); }); save("plan");
        Object.keys(S.listen).forEach(function (k) { S.listen[k].ids = S.listen[k].ids.filter(function (x) { return x !== id; }); }); save("listen"); portionenSetzen(id); UI.detail = null; closeSheet(); render(); toastZurueck("Rezept gelöscht", function () { S.recipes[id] = delR; save("recipes"); if (delP) portionenSetzen(id, delP); if (delM.length) { S.meta.mahl = (S.meta.mahl || []).filter(function (m) { return m.id !== id; }).concat(delM); save("meta"); } delZ(); }); break;
      case "zuordnen": zuordnenSheet(id, el.dataset.name); break;
      case "zuord-pick":
        var s = UI.sug[+el.dataset.n]; S.zuord[el.dataset.key] = s.entry; save("zuord");
        Object.keys(S.recipes).forEach(function (k) { var rr = S.recipes[k].recipe; if (rr.ingredients.some(function (i) { return i.key === el.dataset.key; })) K.berechneNaehrwerte(rr, NW, null, { zuordnungen: Z() }); });
        save("recipes"); closeSheet(); render(); toast("Zugeordnet: " + s.name); break;
      case "analyse":
        var txt2 = ($("#paste").value || "").trim(); UI.pasteText = txt2;
        if (!txt2) { toast("Bitte erst Text einfügen"); break; }
        if (geteiltVerarbeiten(txt2)) { UI.pasteText = ""; $("#paste").value = ""; break; }
        if (payloadFields(txt2)) { UI.pasteText = ""; var okP = handleImport(payloadFields(txt2), true); render(); if (!okP) diagSheet("Das Rezept konnte nicht gelesen werden.", txt2); break; }
        if (/^https?:\/\/(www\.)?instagram\.com\/\S+$/i.test(txt2)) {
          // Link aus Instagram („Link kopieren“): der Kurzbefehl holt die Beschreibung und kommt zurück
          if (S.meta.shortcutOk) { UI.pasteText = ""; runShortcut(txt2); break; }
          sheet('<h2>Link erkannt</h2><p class="small">Den Text hinter dem Link holt der Kurzbefehl „' + SC_NAME + '“. Ist er schon eingerichtet, starte ihn direkt. Sonst richte ihn einmal ein.</p>' +
            '<button class="btn accent" data-a="sc-run-link" data-t="' + esc(txt2) + '">' + ic("play") + 'Kurzbefehl starten</button><button class="btn" data-a="setup">Einrichten</button><button class="btn soft" data-a="close-sheet">Schließen</button>');
          break;
        }
        var emb2 = /Gefällt|Liked by|class="Caption"/.test(txt2) ? K.parseInstagramEmbed(txt2) : null;
        var mr2 = K.mehrereRezepte(emb2 ? emb2.caption : txt2); if (mr2 && mr2.teile.length >= 2) { UI.pasteText = ""; mehrereSheet({ caption: emb2 ? emb2.caption : txt2, account: emb2 ? emb2.account : "", url: "" }, mr2); break; }
        startDraft({ caption: emb2 ? emb2.caption : txt2, account: emb2 ? emb2.account : "", url: "" }); render(); break;
      case "drop-draft": UI.draft = null; UI.pasteText = ""; render(); break;
      case "save-draft":
        var d = UI.draft, nt2 = ($("#dtitle").value || "").trim();
        var out = addRecipe(d.res, { input: d.input });
        if (out.dupe) { toast("Das Rezept ist schon in der Kombüse"); UI.draft = null; UI.detail = out.id; render(); break; }
        if (nt2 && nt2 !== d.res.recipe.title) { S.recipes[out.id].userTitle = nt2; titelLernen(out.id); }
        save("recipes"); UI.draft = null; UI.pasteText = ""; UI.detail = out.id; render(); window.scrollTo(0, 0); if (!ernaehrungFragen(out.id)) toast(gespeichertText(out.id, "Gespeichert"));
        var acc = d.res.recipe.source.account;
        if (acc) setTimeout(function () { folgenPruefen(acc); }, 600);
        break;
      case "follow-zeigen": var accZ = el.dataset.acc; followSheet(accZ, { anzahl: entries().filter(function (e) { return !e.example && String((e.recipe.source || {}).account || "").toLowerCase() === accZ.toLowerCase(); }).length, manuell: true }); break;
      case "follow-yes": K.folgenAntwort(S.follow, el.dataset.acc, "gefolgt"); save("follow"); setTimeout(closeSheet, 300); break;
      case "follow-ans": K.folgenAntwort(S.follow, el.dataset.acc, el.dataset.v); save("follow"); closeSheet(); break;
      case "import-commit":
        var n2 = 0; UI.importRes.neu.forEach(function (x) { var o = addRecipe(x.res, { input: { caption: x.p.caption, url: x.p.url, account: x.p.account, ownerUrl: x.p.ownerUrl }, typ: x.like.typ }); if (!o.dupe) n2++; });
        save("recipes"); UI.importRes = null; UI.tab = "rezepte"; render(); toast(n2 + " Rezepte übernommen"); break;
      case "import-drop": UI.importRes = null; render(); break;
      case "backup": doBackup(); break;
    }
  });
  document.addEventListener("input", function (ev) {
    if (ev.target.id in VORSCHLAG_FELDER) vorschlagZeigen(ev.target);
    if (ev.target.id === "q") { UI.q = ev.target.value; var pos = ev.target.selectionStart; render(); var q = $("#q"); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (e) { /* egal */ } } }
    if (ev.target.id === "paste") UI.pasteText = ev.target.value;
    if (ev.target.id === "einst-q") einstellSuche(ev.target.value);
    if (ev.target.id === "nw-such" && UI.nw) { clearTimeout(UI.nwT); UI.nwT = setTimeout(function () { nwLesen(); nwSheet(); var q = $("#nw-such"); if (q) { q.focus(); var L2 = q.value.length; try { q.setSelectionRange(L2, L2); } catch (e) { /* egal */ } } }, 250); }
    if (ev.target.id === "pname") { S.prefs.name = ev.target.value.trim().slice(0, 30); save("prefs"); }
  });
  document.addEventListener("change", function (ev) {
    if (ev.target.id === "expfile") { S.meta.exportHinweisWeg = true; save("meta"); closeSheet(); handleExportFiles(ev.target.files); }
    if (ev.target.id === "restorefile" && ev.target.files[0]) ev.target.files[0].text().then(restore);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && $("#tipp").innerHTML) { tippZu(true); return; }
    if (UI.cook) { if (ev.key === "Escape") endCook(); if (ev.key === "ArrowRight" && UI.cook.step < cookList(S.recipes[UI.cook.id].recipe).length - 1) { UI.cook.step++; renderCook(); } if (ev.key === "ArrowLeft" && UI.cook.step > 0) { UI.cook.step--; renderCook(); } return; }
    if (ev.key === "Escape" && UI.laden) { if ($("#layer .laden")) ladenZu(); else ladenMalen(true); return; }
    if (ev.key === "Escape" && $("#layer .einf")) return; // die Einführung hat eigene Knöpfe
    if (ev.key === "Escape" && $("#layer").innerHTML) closeSheet(true); // Taste: ohne Bewegung
    else if (ev.key === "Escape" && UI.fab) { UI.fab = false; renderFab(); }
    if (ev.key === "Enter" && ev.target && ev.target.id === "vorrat-q") { ev.preventDefault(); vorratAdd(); }
    if (ev.key === "Enter" && ev.target && ev.target.id === "ort-q") { ev.preventDefault(); ortNeu(); }
    if (ev.key === "Enter" && ev.target && ev.target.id === "extra-q") { ev.preventDefault(); extraAdd(); }
    if (ev.key === "Enter" && ev.target && ev.target.id === "menge-q") { ev.preventDefault(); mengeSetzen(ev.target.value); }
    if (ev.key === "Enter" && ev.target && ev.target.id === "reste-q") { ev.preventDefault(); UI.reste = ev.target.value.trim(); resteSheet(); }
    if (ev.key === "Enter" && ev.target && ev.target.id === "liste-neu") { ev.preventDefault(); var lb = $('[data-a="liste-neu"]'); listeNeu(lb ? lb.dataset.id : ""); }
    if (ev.key === "Enter" && ev.target && ev.target.id === "ohne-q") { ev.preventDefault(); ohneAdd(UI.ohne, "#ohne-q"); render(); filterSheet(); }
    if (ev.key === "Enter" && ev.target && ev.target.id === "kueche-q") { ev.preventDefault(); kuecheEigenAdd(); }
    if (ev.key === "Enter" && ev.target && ev.target.id === "ohne-immer-q") { ev.preventDefault(); ohneAdd(S.prefs.ohne, "#ohne-immer-q"); save("prefs"); render(); ohneNeuZeigen(); }
  });
  window.addEventListener("hashchange", function () { if (readHashImport()) render(); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) return;
    if (S.meta.awaitShortcut && Date.now() - S.meta.awaitShortcut < 600000 && !UEB.laeuft) { UI.detail = null; UI.tab = "neu"; }
    render();
    setTimeout(lernPopupPruefen, 2500);
  });

