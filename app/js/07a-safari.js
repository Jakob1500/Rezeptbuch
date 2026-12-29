  // ------------------------------------------------------------------ Ecosia, Chrome, Firefox … auf dem iPhone: gleich weiter in Safari, nur dort landet das Logo sicher auf dem Home-Bildschirm (Jakob, 29.12.2026)
  // „x-safari-https“ öffnet Safari, ist von Apple aber nicht beschrieben. Deshalb bleibt immer eine Seite mit Knopf und Ausweg stehen, falls sich von selbst nichts tut.
  function safariWeiter() {
    var ls = function (k, v) { try { return v ? sessionStorage.setItem(k, v) : sessionStorage.getItem(k); } catch (x) { return null; } };
    if (!fremderBrowser() || ls("kombuese-hier")) return;
    // Wer hier schon Eigenes gespeichert hat, bleibt: In Safari wäre es nicht da
    if (Object.keys(S.recipes).some(function (k) { return !S.recipes[k].example; }) || Object.keys(S.pantry).length || Object.keys(S.shopping).some(function (k) { var x = S.shopping[k]; return Array.isArray(x) && x.length; })) return;
    var u = location.href.replace(/^http/, "x-safari-http");
    return new Promise(function (weiter) {
      applyTheme(); $("#app").innerHTML = '<div class="safari-weiter"><img src="logo-k-180.png" alt=""><h1>Ab in die Kombüse</h1><p>In Safari läuft sie am besten: alles an seinem Platz, nichts brennt an.</p><a class="btn accent" href="' + esc(u) + '">In Safari öffnen</a><button class="btn ghost" id="safari-hier">Hier bleiben</button></div>';
      $("#safari-hier").addEventListener("click", function () { ls("kombuese-hier", "1"); weiter(); });
      if (!ls("kombuese-safari")) { ls("kombuese-safari", "1"); setTimeout(function () { location.href = u; }, 60); } // von selbst nur einmal, sonst hinge man beim Zurückkommen fest
    });
  }
