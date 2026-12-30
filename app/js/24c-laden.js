  // ------------------------------------------------------------------ Laden (Jakob, 27. und 30.12.2026): Überall, wo etwas lädt, wächst ein kleiner Sanddorn, bis das Ergebnis da ist
  // dornLade(id) gibt das Bild zurück, egal wohin; dornStand(id, 0…1) meldet echte Schritte. Dazwischen kriecht er langsam weiter und wird nie vorzeitig fertig.
  // Gewachsen wird je id: Baut sich eine Seite neu auf, wächst er weiter, statt von vorn zu beginnen
  var LADE = {}, ladeLauf = 0;
  function dornLade(id, dauer) {
    if (!document.querySelector('.ladebild[data-lade="' + id + '"]')) LADE[id] = { von: 0, bis: 0.9, dauer: dauer || 12000, seit: Date.now(), x: 0 };
    if (!ladeLauf) ladeLauf = requestAnimationFrame(ladeBild);
    return '<div class="ladebild" data-lade="' + id + '" aria-hidden="true">' + dornSvg() + '</div>';
  }
  function ladeZiel(l) { return l.von + (l.bis - l.von) * (1 - Math.exp(-(Date.now() - l.seit) / l.dauer * 2)); }
  function dornStand(id, p) { var l = LADE[id]; if (!l) return; l.von = Math.max(ladeZiel(l), Math.min(0.9, p)); l.bis = 0.96; l.seit = Date.now(); }
  function ladeBild(jetzt) {
    var da = document.querySelectorAll(".ladebild[data-lade] svg"); ladeLauf = da.length ? requestAnimationFrame(ladeBild) : 0;
    Array.prototype.forEach.call(da, function (svg) {
      var l = LADE[svg.parentNode.dataset.lade]; if (!l) return;
      // Dauert es länger, wächst er nicht auf der Stelle: kurz zurück und noch einmal von vorn (Jakob, 30.12.2026)
      if (Date.now() - l.seit > l.dauer) { l.von = 0; l.bis = 0.9; l.seit = Date.now(); }
      l.x += (ladeZiel(l) - l.x) * 0.08;
      dornMalen(svg, DORN_FERTIG * (0.12 + 0.88 * l.x), true); if (!ruhig.matches) svg.style.transform = "rotate(" + (1.6 * Math.sin(jetzt / 700)).toFixed(2) + "deg)";
    });
  }
  function ladeSheet(titel, text, knopf, dauer) {
    delete LADE.fenster; Array.prototype.forEach.call(document.querySelectorAll('[data-lade="fenster"]'), function (x) { x.remove(); });
    sheet('<div class="lade">' + dornLade("fenster", dauer) + '<h2>' + esc(titel) + '</h2><p id="ladestand" role="status">' + esc(text) + '</p></div>' + knopf);
    var l = UI.lade = LADE.fenster; l.svg = $("#layer .ladebild svg"); dornMalen(l.svg, DORN_FERTIG * 0.12, true); return l;
  }
  function ladeStand(p, text) { var l = UI.lade, t = $("#ladestand"); if (l && l.svg.isConnected) dornStand("fenster", p); if (t && text && t.textContent !== text) t.textContent = text; }
