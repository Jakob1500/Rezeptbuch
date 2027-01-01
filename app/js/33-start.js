  // ------------------------------------------------------------------ Start
  // Steckt die App in einer fremden Seite, zeigt sie nichts: Sonst könnte jemand unsichtbar Tipps auf sie umlenken (28.12.2026)
  var fremdDrin = false; try { fremdDrin = window.top !== window.self && window.top.location.origin !== location.origin; } catch (e) { fremdDrin = true; }
  if (fremdDrin) { document.body.textContent = "Bitte öffne die Kombüse direkt."; return; }
  setTimeout(function () { var a = $("#app"); if (a && !a.firstChild && !$("#layer").innerHTML) a.innerHTML = '<div class="lade ladestart">' + dornLade("start", 3000) + '<p role="status">Einen Moment …</p></div>'; }, 700); // nur, wenn das Öffnen spürbar dauert
  dbOpen().then(function () {
    return Promise.all(["fotos", "recipes", "pantry", "shopping", "follow", "zuord", "meta", "prefs", "lernen", "plan", "listen", "konto", "kompass", "zyklus", "preise"].concat(TESTPROTOKOLL ? ["protokoll"] : []).map(function (k) { return dbGet(k).then(function (v) { if (v) S[k] = (k === "meta" || k === "prefs") ? Object.assign(S[k], v) : v; }); }));
  }).then(safariWeiter).then(function () {
    speicherHeilen(); if (listeAufraeumen()) save("shopping");
    if (((S.lernen || {}).fehler || []).filter(fehlerSauber).length) save("lernen");
    if (Object.keys(S.pantry).filter(function (k) { var e = S.pantry[k]; if (!e || !("laden" in e)) return false; ladenVonMerken(k, e.laden); return delete e.laden; }).length) save("pantry"); // Der Laden steht getrennt vom Kaufzeitpunkt (28.12.2026)
    if (!S.lernen || S.lernen.app !== "rezeptbuch-lernen") S.lernen = K.neuerLernspeicher();
    kontoSicherstellen();
    if (S.prefs.kacheln && S.prefs.kacheln.indexOf("neu") === -1 && !S.meta.kachelNeu) { S.prefs.kacheln.unshift("neu"); S.meta.kachelNeu = true; save("prefs"); save("meta"); } // neue Kachel „Zuletzt hinzugefügt“
    // Was Jakob zentral übernommen hat, lokal abräumen (nicht doppelt zählen, nicht erneut senden)
    try { if (K.lernAbgleich(S.lernen, ZENTRAL)) save("lernen"); } catch (x) { /* Lernspeicher bleibt */ }
    verworfenAufraeumen(); rfAufraeumen(); kochLaden(); portionenAufraeumen();
    // einmalig: schon früher geänderte Titel ins Gelernte übernehmen
    if (!S.lernen.titelNachgetragen) { Object.keys(S.recipes).forEach(function (rid) { if (S.recipes[rid].userTitle) titelLernen(rid); }); S.lernen.titelNachgetragen = true; save("lernen"); }
    // Vorrat einmalig auf Stufen und Mengen umstellen (24.12.2026)
    if (V.umstellen(S.pantry, function (k) { return gangFuer(V.anzeige(k)); })) save("pantry");
    if (!S.meta.vorratFrage) { S.meta.vorratFrage = Date.now(); save("meta"); }
    if (S.prefs.geraete) { var gAlt = JSON.stringify(S.prefs.geraete); S.prefs.geraete = K.geraeteUmstellen(S.prefs.geraete); if (JSON.stringify(S.prefs.geraete) !== gAlt) save("prefs"); } // „Mixer oder Pürierstab“ → beide (25.12.2026)
    applyTheme();
    seedExamples();
    var neuGelesen = false;
    reanalyseAll(function (upd) {
      if (uebersetzungHeilen()) setTimeout(function () { startTranslate(null, true); }, 6000);
      if (neuGelesen) (function zeigen() { if (/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || "")) setTimeout(zeigen, 1000); else render(); })();
      if (upd) setTimeout(function () { toast(upd + (upd === 1 ? " Rezept" : " Rezepte") + " mit der verbesserten Erkennung neu ausgewertet"); }, neuGelesen ? 0 : 300);
    });
    neuGelesen = true;
    readHashImport();
    render();
    if (Object.keys(UNLESBAR).length) sheet('<h2>Gerade nicht lesbar</h2><p>Das Gerät gibt deine gespeicherten Daten im Moment nicht heraus. Sie sind nicht gelöscht. Schließ die App ganz und öffne sie neu.</p><button class="btn accent" data-a="close-sheet">Verstanden</button>');
    if (imSafari() && !S.meta.guides.installieren) coachMerken("installieren");
    else if (einwilligungFehlt() || einfOffen()) setTimeout(function () { if ($("#layer").innerHTML) UI.einwilligungSpaeter = true; else ersterStart(); }, 300); // geteilter Inhalt zuerst, Einwilligung danach
    staendeStart(); setTimeout(ladenPruefen, 1000); setTimeout(bonFrage, 1200);
    if (!imSafari()) setTimeout(wasNeuPruefen, 1500);
    if (!imSafari() || TESTPROTOKOLL) setTimeout(neuigkeitenPruefen, 2000);
    if (!imSafari()) setTimeout(erstbefragungNachtrag, 2500);
    if (!imSafari()) setTimeout(lernPopupPruefen, 4000);
  });
    setTimeout(weltLaden, 1200);
  if ("serviceWorker" in navigator && (/^https:/.test(location.protocol) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) && !/claude/.test(location.hostname)) {
    try {
      var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
        // Beim Zurückkehren in die App nach einer neuen Fassung schauen
        document.addEventListener("visibilitychange", function () { if (!document.hidden) { try { reg.update(); } catch (x) { /* egal */ } } });
      }).catch(function () {});
      // Neue Fassung übernommen: einmal neu laden (nicht beim allerersten Start, nicht mitten im Kochmodus)
      navigator.serviceWorker.addEventListener("controllerchange", function () { if (hadSW && !reloaded && !UI.cook && !$("#layer").innerHTML) { reloaded = true; location.reload(); } });
    } catch (e) { /* offline-Funktion optional */ }
  }
})();
