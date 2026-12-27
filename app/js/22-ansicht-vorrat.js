  // ------------------------------------------------------------------ Ansicht: Vorrat
  var STUFE_TEXT = { da: "da", wenig: "wenig", leer: "leer" };
  // Kreis: voll = da, halb = wenig, leer (Jakob, 24.12.2026)
  function halb(st) { return '<svg class="halb ' + st + '" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="' + (st === "da" ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2"></circle>' + (st === "wenig" ? '<path d="M12 2.500a9.500 9.500 0 0 0 0 19z" fill="currentColor"></path>' : '') + '</svg>'; }
  function stufeKnopf(k, st) { return '<button class="stufe ' + st + '" data-a="vorrat-stufe" data-k="' + esc(k) + '" data-v="' + st + '" aria-label="' + esc(V.anzeige(k, (S.pantry[k] || {}).name)) + ': ' + STUFE_TEXT[st] + '. Tippen zum Ändern">' + halb(st) + STUFE_TEXT[st] + '</button>'; }
  function planNamen(k) { var n = []; planTermine().forEach(function (t) { if (t.g[k]) { var x = titleOf(S.recipes[t.id]); if (n.indexOf(x) === -1) n.push(x); } }); return n.slice(0, 2).join(", ") + (n.length > 2 ? " …" : ""); }
  function vorratSchild(x) { return '<button class="schild" data-a="vorrat-stufe" data-k="' + esc(x.k) + '" data-v="' + x.st + '" aria-label="' + esc(x.name) + ': ' + STUFE_TEXT[x.st] + '. Tippen zum Ändern"' + (UI.ort ? ' data-ort="' + esc(x.k) + '"' : '') + '>' + halb(x.st) + esc(x.name) + vorratRest(x.k, x.st) + '</button>'; }
  // Restmenge nur, wenn die Packung wirklich bekannt ist (Barcode); „ca.“, weil Naschen und Verderb geschätzt sind
  function vorratRest(k, st) { var e = S.pantry[k]; if (!e || !e.packEcht || e.g == null || st === "leer") return ""; var r = V.rest(e, k, Date.now()); r = r >= 100 ? Math.round(r / 10) * 10 : Math.round(r / 5) * 5; return r > 0 ? ' <small class="vrest">ca. ' + esc(mengeKurz(r, e.gang, e.name || k)) + '</small>' : ""; }
  function vorratZeile(x) { return '<div class="row"' + (UI.ort ? ' data-ort="' + esc(x.k) + '"' : '') + '><span class="main"><span>' + esc(x.name) + vorratRest(x.k, x.st) + '</span>' + (x.noch != null && x.noch <= 3 && x.st !== "leer" ? '<span class="sub">hält etwa noch ' + (x.noch <= 1 ? '1 Tag' : x.noch + ' Tage') + '</span>' : x.st !== "leer" && planNamen(x.k) ? '<span class="sub">eingeplant: ' + esc(planNamen(x.k)) + '</span>' : '') + '</span>' + stufeKnopf(x.k, x.st) + (UI.ort ? '<button class="sr" data-a="ort-aendern" data-k="' + esc(x.k) + '">Ort von ' + esc(x.name) + ' ändern</button>' : '') + '</div>'; }
  // Was zuletzt auf „leer“ gewandert ist (drei Tage, höchstens zehn), mit dem Stand davor zum Zurückholen (Jakob, 24.12.)
  function verschobenListe() { return (S.meta.verschoben || []).filter(function (v) { return Date.now() - v.at < 3 * 864e5; }); }
  function verschobenMerken(k, vorher, w) { S.meta.verschoben = [{ k: k, e: vorher || null, at: Date.now(), w: w }].concat(verschobenListe().filter(function (v) { return v.k !== k; })).slice(0, 10); save("meta"); }
  function verschobenZurueck(k) {
    var v = verschobenListe().filter(function (x) { return x.k === k; })[0]; if (!v) return; S.meta.verschoben = S.meta.verschoben.filter(function (x) { return x !== v; });
    if (v.e) S.pantry[k] = JSON.parse(JSON.stringify(v.e)); else delete S.pantry[k]; if (UI.stufeBasis) delete UI.stufeBasis[k]; save("pantry"); save("meta");
  }
