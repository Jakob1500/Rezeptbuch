  // ------------------------------------------------------------------ Ladebildschirm (Jakob, 27.12.2026): Kamera zu, dann wächst ein kleiner Sanddorn, bis das Ergebnis da ist
  // Er wächst mit dem Fortschritt: ladeStand(0…1, Text) meldet echte Schritte, dazwischen kriecht er langsam weiter und wird nie vorzeitig fertig.
  function ladeSheet(titel, text, knopf, dauer) {
    sheet('<div class="lade"><div class="ladebild" aria-hidden="true">' + dornSvg() + '</div><h2>' + esc(titel) + '</h2><p id="ladestand" role="status">' + esc(text) + '</p></div>' + knopf);
    var svg = $("#layer .ladebild svg"), l = UI.lade = { svg: svg, von: 0, bis: 0.9, dauer: dauer || 12000, seit: Date.now() }, an = null, x = 0;
    var bild = function (jetzt) {
      if (!svg.isConnected || UI.lade !== l) return; if (an === null) an = jetzt;
      var ziel = l.von + (l.bis - l.von) * (1 - Math.exp(-(Date.now() - l.seit) / l.dauer * 2)); x += (ziel - x) * 0.08;
      dornMalen(svg, DORN_FERTIG * (0.12 + 0.88 * x), true); if (!ruhig.matches) svg.style.transform = "rotate(" + (1.6 * Math.sin((jetzt - an) / 700)).toFixed(2) + "deg)";
      requestAnimationFrame(bild);
    };
    dornMalen(svg, DORN_FERTIG * 0.12, true); requestAnimationFrame(bild); return l;
  }
  function ladeStand(p, text) { var l = UI.lade, t = $("#ladestand"); if (l && l.svg.isConnected) { var da = l.von + (l.bis - l.von) * (1 - Math.exp(-(Date.now() - l.seit) / l.dauer * 2)); l.von = Math.max(da, Math.min(0.9, p)); l.bis = 0.96; l.seit = Date.now(); } if (t && text && t.textContent !== text) t.textContent = text; }
