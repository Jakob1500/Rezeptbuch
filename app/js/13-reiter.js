  // ------------------------------------------------------------------ Tabs
  var TABS = [["rezepte", "Kombüse", "book"], ["einkauf", "Einkauf", "bag"], ["vorrat", "Vorrat", "jar"], ["kompass", "Kompass", "compass"]]; // „Neu“ ist seit 0.20.34 der +-Knopf (Jakob, 11.12.). „Rezepte“ und „Kategorien“ sind seit 0.20.88 ein Reiter, Kacheln und alle Kategorien stehen in der Suche (Jakob, 26.12.)
  function renderTabs() {
    var shopCount = offeneAnzahl(); // wie „… offen“ auf der Liste, auch eigene Einträge
    $("#tabs").innerHTML = TABS.filter(function (t) { return fnAn(t[0]); }).map(function (t) {
      var cur = UI.tab === t[0] && !UI.detail;
      return '<button class="tab" data-a="tab" data-t="' + t[0] + '"' + (cur ? ' aria-current="page"' : '') + '>' + ic(t[2]) + '<span>' + t[1] + '</span>' +
        (t[0] === "einkauf" && shopCount ? '<span class="pill">' + shopCount + '</span>' : '') + '</button>';
    }).join("");
  }
  // Plus-Knopf: klappt auf und zu; nur dort, wo Rezepte stehen
  function renderFab() {
    var f = $("#fab"), an = UI.tab === "rezepte" && !UI.detail && !UI.homeSuche && !UI.kachelEdit; if (!an) UI.fab = false; f.hidden = !an; document.body.classList.toggle("mitfab", an); f.className = UI.fab ? "auf" : "";
    if (!an) { f.innerHTML = ""; return; }
    var menu = UI.fab ? '<div class="fabzu" data-a="fab"></div><div class="fabmenu"><button data-a="fab-einfuegen">' + ic("copy") + 'Geteiltes einfügen</button><button data-a="rf-start">' + ic("camera") + 'Rezept fotografieren</button><button data-a="es-start">' + ic("bild") + 'Gericht fotografieren</button><button data-a="fab-neu">' + ic("edit") + 'Rezept selbst eingeben</button></div>' : '', alt = f.querySelector(".fab");
    if (!alt) f.innerHTML = '<div class="fabplatz"></div><button class="fab" data-a="fab" id="add-neu">' + ic("plus") + '</button>';
    var platz = f.querySelector(".fabplatz"), offen = platz.querySelector(".fabmenu:not([inert])");
    if (offen && !menu) { // schließen: kurz zurück zum Knopf, die App ist sofort frei
      Array.prototype.forEach.call(platz.children, function (x) { x.setAttribute("inert", ""); x.style.pointerEvents = "none"; Array.prototype.forEach.call([x].concat(Array.prototype.slice.call(x.querySelectorAll("[data-a]"))), function (y) { y.removeAttribute("data-a"); }); lauf(x, { opacity: 1 }, x.className === "fabmenu" && !ruhig.matches ? { opacity: 0, transform: "scale(.95)" } : { opacity: 0 }, 120, null, true); setTimeout(function () { x.remove(); }, 120); });
    } else { platz.innerHTML = menu; if (menu && !offen) { rein(platz.querySelector(".fabmenu"), "scale(.95)", 180); lauf(platz.querySelector(".fabzu"), { opacity: 0 }, { opacity: 1 }, 180, "ease"); } }
    alt = f.querySelector(".fab"); alt.setAttribute("aria-expanded", UI.fab ? "true" : "false"); alt.setAttribute("aria-label", UI.fab ? "Schließen" : "Rezept hinzufügen");
  }
  function render() {
    V.personen(haushaltPortionen());
    if (UI.tab === "kompass" && !kpAn()) UI.tab = "rezepte";
    if (UI.tab === "kategorien") { UI.tab = "rezepte"; UI.homeSuche = true; } // früherer eigener Reiter
    renderFab(); planTermine.l = null; planAufraeumen(); renderTabs();
    var html = UI.detail ? viewDetail(UI.detail) : ({ rezepte: viewRezepte, einkauf: viewEinkauf, vorrat: viewVorrat, kompass: viewKompass, neu: viewNeu })[UI.tab]();
    $("#app").innerHTML = geraetWort(html);
    setTimeout(teilenVorbereiten, 0);
    if (COACH.key) setTimeout(coachPos, 0);
    if (UI.detail && !$("#layer").innerHTML) setTimeout(function () { if (UI.detail && !$("#layer").innerHTML) originalHinweis(UI.detail); }, 400);
  }

