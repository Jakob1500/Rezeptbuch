  // ------------------------------------------------------------------ Kassenbon: ein Tipp öffnet die Kamera, gelesen wird im Gerät (lesen/bon-leser.js). Kein Foto gespeichert, nichts verschickt.
  function bonSheet(plus) {
    UI.bonPlusMerk = !!plus; if (kameraErst("bon")) return;
    UI.bonPlus = plus ? UI.bon : null; var alt = $("#bonfoto"); if (alt) alt.remove();
    var i = document.createElement("input"); i.type = "file"; i.id = "bonfoto"; i.accept = "image/*"; i.setAttribute("capture", "environment"); i.className = "sr"; i.setAttribute("aria-label", "Kassenbon fotografieren"); document.body.appendChild(i);
    i.addEventListener("change", function () { var f = i.files && i.files[0]; i.remove(); if (f) bonFoto(f); }); i.click();
  }
  function bonTextSheet() {
    UI.bonPlus = null;
    sheet('<h2>Text vom Bon einsetzen</h2><p>Zweimal ins Feld tippen und <b>Text scannen</b> wählen, oder den Text aus einem Foto kopieren und hier einsetzen.</p>' +
      '<textarea class="input" id="bontext" rows="6" placeholder="Hier erscheint der Text vom Bon" aria-label="Text vom Kassenbon"></textarea>' +
      '<button class="btn accent" data-a="bon-lesen">Auswerten</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  var BON_ORDNER = "lesen/";
  // Foto verkleinern und Schatten herausrechnen: jeder Bildpunkt im Vergleich zu seiner Umgebung
  function bonBild(img) {
    var m = Math.min(1, 2600 / Math.max(img.naturalWidth, img.naturalHeight), Math.sqrt(4.2e6 / (img.naturalWidth * img.naturalHeight))), w = Math.round(img.naturalWidth * m), h = Math.round(img.naturalHeight * m), c = document.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, w, h); var b = x.getImageData(0, 0, w, h), d = b.data, n = w * h, g = new Uint8Array(n), S1 = new Float64Array((w + 1) * (h + 1)), i, y, q;
    for (i = 0; i < n; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
    for (y = 0; y < h; y++) { var z = 0; for (i = 0; i < w; i++) { z += g[y * w + i]; S1[(y + 1) * (w + 1) + i + 1] = S1[y * (w + 1) + i + 1] + z; } }
    var R = Math.max(12, Math.round(w / 45));
    for (y = 0; y < h; y++) { var y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1); for (i = 0; i < w; i++) { var x0 = Math.max(0, i - R), x1 = Math.min(w, i + R + 1), mw = (S1[y1 * (w + 1) + x1] - S1[y0 * (w + 1) + x1] - S1[y1 * (w + 1) + x0] + S1[y0 * (w + 1) + x0]) / ((y1 - y0) * (x1 - x0)); q = (y * w + i) * 4; var v = 235 * Math.min(1, (g[y * w + i] + 6) / Math.max(40, mw)); v = v > 215 ? 255 : v < 90 ? 0 : (v - 90) * 2.04; d[q] = d[q + 1] = d[q + 2] = v; d[q + 3] = 255; } }
    x.putImageData(b, 0, 0); return c;
  }
  function bonFoto(f) {
    var url = URL.createObjectURL(f), img = new Image(), lauf = UI.bonLauf = Date.now(), w = null, uhr = null;
    ladeSheet("Bon wird gelesen …", "Das dauert etwa 10 bis 20 Sekunden. Beim ersten Mal lädt die App dafür einmalig etwa 5 MB.", '<button class="btn soft" data-a="bon-stopp">Abbrechen</button>', 14000);
    function ende() { clearTimeout(uhr); if (w) w.terminate(); w = null; UI.bonWorker = null; }
    function schief(t) { ende(); if (UI.bonLauf !== lauf) return; sheet('<h2>Das hat nicht geklappt</h2><p>' + esc(t) + '</p><button class="btn accent" data-a="bon">Noch einmal</button><button class="btn soft" data-a="bon-text">Text selbst einsetzen</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>'); }
    img.onerror = function () { URL.revokeObjectURL(url); schief("Das Bild lässt sich nicht öffnen."); };
    img.onload = function () {
      URL.revokeObjectURL(url); img.onerror = img.onload = null;
      // Bis zu vier Lesungen: verschieden groß und verschieden hart aufbereitet. Geht die Bonsumme auf, ist Schluss.
      var GAENGE = [[1500, 6, 0], [1100, 4, 1], [1500, 6, 1], [1100, 4, 0]], listen = [], texte = [], n = 0;
      function fertigLesen() {
        var tab = NW.zutaten || NW, b = V.bonLesen(V.bonVereinen(listen, tab), tab, true); if (!b.laden) b.laden = V.ladenErkennen(texte.join("\n"));
        if (!b.stimmt && n < GAENGE.length && !(n >= 2 && !b.artikel.length)) return false;
        ende(); img.removeAttribute("src"); b.unbekannt = b.unbekannt.filter(function (x) { return !b.laden || V.ladenErkennen(x) !== b.laden; }); UI.bon = UI.bonPlus ? V.bonDazu(UI.bonPlus, b) : b; UI.bonPlus = null; bonErgebnis(); return true;
      }
      function weiter() {
        if (UI.bonLauf !== lauf) { ende(); return; } var g = GAENGE[n++], c; if (n > 1) ladeStand([0, 0.45, 0.65, 0.8][n - 1], n === 2 ? "Zur Sicherheit lese ich ein zweites Mal." : "Einiges ist schwer lesbar. Ich lese noch einmal (" + n + " von 4).");
        try { c = bonFotoBild(img, g[0], g[2]); } catch (e) { schief("Das Bild ist zu groß für den Speicher."); return; }
        c.toBlob(function (bl) { c.width = c.height = 1; if (!bl) { schief("Das Bild lässt sich nicht lesen."); return; } bl.arrayBuffer().then(function (buf) { if (UI.bonLauf !== lauf || !w) { ende(); return; } w.postMessage({ bild: buf, psm: g[1] }); }); }, "image/png");
      }
      try { w = UI.bonWorker = new Worker(BON_ORDNER + "bon-leser.js"); } catch (e) { schief("Die Texterkennung startet auf diesem Gerät nicht."); return; }
      uhr = setTimeout(function () { if (listen.length) { n = GAENGE.length; fertigLesen(); } else schief("Das Lesen dauert zu lange. Bitte mit gutem Licht noch einmal."); }, 90000);
      w.onerror = function () { schief(navigator.onLine ? "Die Texterkennung startet gerade nicht." : "Für das erste Mal braucht die App kurz Internet."); };
      w.onmessage = function (ev) {
        if (UI.bonLauf !== lauf) { ende(); return; } if (ev.data.fehler) { schief(navigator.onLine ? "Die Texterkennung startet gerade nicht." : "Für das erste Mal braucht die App kurz Internet."); return; }
        if (ev.data.text == null) return; listen.push(ev.data.zeilen || []); texte.push(ev.data.text); if (n < 2 || !fertigLesen()) weiter();
      };
      setTimeout(weiter, 30);
    };
    img.src = url;
  }
  function bonAuswerten() {
    var t = ($("#bontext") || {}).value || ""; if (t.trim().length < 5) { toast("Noch kein Text im Feld"); return; }
    UI.bon = V.bonLesen(t, NW.zutaten || NW); bonErgebnis();
  }
  var FLUESSIG = /(milch|drink|saft|wasser|sahne|cuisine|öl|essig|bier|sirup|limo|cola|smoothie|(^|[^h])wein|rotwein)$|kefir|buttermilch/i; // Name entscheidet, nicht nur der Gang (Milch steht im Kühlregal)
  function mengeKurz(g, gang, name) { var n = String(name || "").replace(/\s+\d[\d.,]*\s*%.*$/, ""), fl = gang === "Getränke" || FLUESSIG.test(n) && !/saure sahne|schwein/i.test(n); return !g ? "1 Packung" : g >= 1000 ? fmtKomma(g / 1000) + (fl ? " l" : " kg") : g + (fl ? " ml" : " g"); }
  function fmtKomma(x) { return String(Math.round(x * 100) / 100).replace(".", ","); }
  function bonErgebnis() {
    var b = UI.bon; if (!b) return;
    if (!b.artikel.length) { sheet('<h2>Nichts erkannt</h2><p>Halte die Kamera etwas näher und gerade über den Bon, am besten bei gutem Licht. Lange Bons in zwei Teilen fotografieren.</p><button class="btn accent" data-a="bon">Noch einmal</button><button class="btn soft" data-a="bon-text">Text selbst einsetzen</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>'); return; }
    var euro = function (c) { return (c / 100).toFixed(2).replace(".", ",") + " €"; };
    sheet('<h2>' + b.artikel.length + ' Artikel erkannt</h2>' + (b.laden ? '<p class="small muted">Laden: ' + esc(b.laden) + '</p>' : '') +
      (b.stimmt ? '<p class="small bonok">' + ic("check") + '<span>Alles gelesen: ' + b.zeilen + ' Zeilen, Summe ' + euro(b.summe) + ' stimmt.</span></p>' : b.zeilen ? '<p class="small muted">' + (b.stimmt === false ? 'Nicht jeder Betrag war lesbar. Schau kurz, ob etwas fehlt.' : 'Ohne Summe kann die App nicht prüfen, ob etwas fehlt.') + '</p>' : '') + '<div class="group bonliste">' + b.artikel.map(function (x, n) {
      return '<div class="row"><span class="main"><span class="title">' + esc(x.name) + '</span><span class="sub">' + esc((x.anzahl > 1 ? x.anzahl + " × " : "") + (x.gang === "Drogerie & Haushalt" ? "" : mengeKurz(x.g, x.gang, x.allgemein || x.name) + " · ") + sparBonPreis(b, x) + "Bon: " + x.zeile) + '</span></span><button class="ibtn" data-a="bon-weg" data-n="' + n + '" data-k="' + esc(x.key) + '" aria-label="' + esc(x.name) + ' nicht übernehmen">' + ic("x") + '</button></div>'; }).join("") + '</div>' +
      (b.unbekannt.length ? '<p class="small muted">Nicht zugeordnet – antippen und der App zeigen, was es ist:</p><div class="lmvor">' + b.unbekannt.slice(0, 12).map(function (u, n) { return '<button class="chip" data-a="bon-zuordnen" data-n="' + n + '">' + esc(u) + '</button>'; }).join("") + '</div>' : '') +
      (b.kein && b.kein.length ? '<p class="small muted">Wohl kein Lebensmittel, bleibt draußen: ' + b.kein.map(esc).join(", ") + '</p>' : '') +
      sparBon(b) + '<button class="btn accent" data-a="bon-ok">In den Vorrat</button><button class="btn soft" data-a="bon-mehr">Bon geht weiter: noch ein Foto</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  // Eingekauftes übernehmen und auf der Einkaufsliste abhaken
  function eingekauft(liste) {
    var vorP = JSON.stringify(S.pantry), vorS = JSON.stringify(S.shopping), items = listeItems();
    S.shopping.gekauft = S.shopping.gekauft || {};
    liste.forEach(function (x) {
      items.forEach(function (it) { if (it.vk === x.key && !it.have) { if (!S.shopping.done[it.key] && !(x.key in S.shopping.gekauft)) S.shopping.gekauft[x.key] = S.pantry[x.key] ? JSON.parse(JSON.stringify(S.pantry[x.key])) : null; if (S.shopping.done[it.key]) x.schon = true; hakenSetzen(it, true); } });
      if (x.schon && S.shopping.gekauft[x.key] !== undefined) { if (S.shopping.gekauft[x.key]) S.pantry[x.key] = JSON.parse(JSON.stringify(S.shopping.gekauft[x.key])); else delete S.pantry[x.key]; } // schon von Hand abgehakt: nicht doppelt zählen
      V.kaufen(S.pantry, x.key, { g: x.g ? x.g * (x.gewogen ? 1 : x.anzahl || 1) : V.packung(x.key, x.gang) * (x.anzahl || 1), pack: x.pack, name: x.name, gang: gangFuer(x.name, x.gang), quelle: x.quelle }); if (x.laden && S.pantry[x.key]) S.pantry[x.key].laden = x.laden;
    });
    save("pantry"); save("shopping");
    return function () { S.pantry = JSON.parse(vorP); S.shopping = JSON.parse(vorS); save("pantry"); save("shopping"); };
  }
  function bonUebernehmen() {
    var b = UI.bon; if (!b) return; var zurP = sparBonFertig(b); UI.bon = null; b.artikel.forEach(function (x) { x.quelle = "bon"; x.laden = b.laden; });
    var zur = eingekauft(b.artikel); closeSheet(); render(); toastZurueck(b.artikel.length + " Zutaten im Vorrat" + (zurP ? ", Preise gemerkt" : ""), function () { zur(); if (zurP) zurP(); });
  }

