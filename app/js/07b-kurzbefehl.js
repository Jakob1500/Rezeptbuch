  // ------------------------------------------------------------------ Kurzbefehl holen (Jakob, 30.12.2026: „Der Bildschirm wird weiß“)
  // Vom Home-Bildschirm aus öffnet iOS neue Fenster in einer eingebauten Ansicht, die keine Dateien laden kann. Deshalb geht es im echten Safari weiter (kurzbefehl/index.html).
  // „x-safari-https“ ist von Apple nicht beschrieben. Tut sich nichts, erscheint ein Fenster mit einem zweiten Weg: die Datei über das Teilen-Menü.
  function kurzbefehlSeite() { return new URL("kurzbefehl/", location.href.split("#")[0]).href; }
  function kurzbefehlLaden() {
    S.meta.setupAsked = true; save("meta"); var link = scLink();
    if (/^https:\/\/www\.icloud\.com\/shortcuts\//.test(link)) { window.open(link, "_blank", "noopener"); return; }
    if (!(/iPhone|iPod/.test(navigator.userAgent || "") || istIpad()) || !alsApp()) { window.open(kurzbefehlSeite(), "_blank", "noopener"); return; }
    kurzbefehlDatei(); var weg = false, knopf = COACH.key ? $('#coach [data-a="coach-sc"]') : null, alt = knopf ? knopf.innerHTML : "";
    // Bis Safari da ist, vergeht oft ein Moment: gleich nach dem Tippen etwas zeigen (Jakob, 30.12.2026)
    if (knopf) { knopf.textContent = "Safari öffnet sich …"; knopf.disabled = true; } else ladeSheet("Safari öffnet sich …", "Dort lädst du den Kurzbefehl.", '<button class="btn soft" data-a="close-sheet">Abbrechen</button>', 2500);
    var bild = knopf ? null : $("#layer .lade"), merk = function () {
      if (document.hidden) { weg = true; return; } if (!weg) return; document.removeEventListener("visibilitychange", merk);
      if (knopf) { knopf.innerHTML = alt; knopf.disabled = false; } else if (bild && bild.isConnected) kurzbefehlZurueck();
    };
    document.addEventListener("visibilitychange", merk);
    var a = document.createElement("a"); a.href = kurzbefehlSeite().replace(/^http/, "x-safari-http"); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { if (weg || document.hidden) return; document.removeEventListener("visibilitychange", merk); if (knopf || bild && bild.isConnected) kurzbefehlSheet(); }, 2500);
  }
  function kurzbefehlZurueck() { // aus Safari zurück: gleich der nächste Schritt
    sheet('<h2>Hat es geklappt?</h2><p class="small">Dann hol dir jetzt dein erstes Rezept aus Instagram.</p><button class="btn accent" data-a="coach-start" data-k="teilen">' + ic("play") + 'So geht’s</button><button class="btn soft" data-a="kb-laden">Noch einmal laden</button><button class="btn ghost" data-a="close-sheet">Fertig</button>');
  }
  // Während der Kurzbefehl in seiner eigenen App arbeitet, wächst hier der Sanddorn. Zurück in der Kombüse liegt der nächste Knopf schon bereit
  function kurzbefehlWarten(u) {
    runShortcut(u); render();
    ladeSheet("Dein Rezept wird geholt", "Warte auf die Meldung „fertig“. Mit Video dauert es länger.", '<button class="btn accent" data-a="share-paste">Geteiltes einfügen</button><button class="btn soft" data-a="close-sheet">Schließen</button>', 7000);
  }
  // Große Blogseiten brauchen auf dem Handy ein bis drei Sekunden: erst das Ladebild malen lassen, dann rechnen
  function lesenDann(t, tun) {
    var los = function () { if ($("#layer .lade")) closeSheet(true); tun(); };
    if (t.length < 150000) { los(); return; } ladeSheet("Rezept wird gelesen …", "Einen Moment.", "", 2500); setTimeout(los, 80);
  }
  var KB_DATEI = null;
  function kurzbefehlDatei() { // vorab holen: Das Teilen-Menü darf nur direkt nach dem Tippen aufgehen
    if (!KB_DATEI) KB_DATEI = fetch("kurzbefehl/In-die-Kombuese.shortcut").then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { return new File([b], SC_NAME + ".shortcut", { type: "application/octet-stream" }); });
    KB_DATEI.catch(function () { KB_DATEI = null; }); return KB_DATEI;
  }
  function kurzbefehlSheet() {
    if (COACH.key) { COACH.key = null; $("#coach").innerHTML = ""; }
    sheet('<h2>Kurzbefehl holen</h2><p class="small">Hat sich Safari geöffnet? Dann tippe dort auf „Kurzbefehl laden“.</p>' +
      '<a class="btn accent" href="' + esc(kurzbefehlSeite().replace(/^http/, "x-safari-http")) + '">In Safari öffnen</a>' +
      '<button class="btn soft" data-a="kb-teilen">' + ic("share") + 'Als Datei sichern</button>' + erklaer("So geht’s als Datei", '<p class="small">Tippe auf „In Dateien sichern“. Öffne danach die App „Dateien“ und tippe die Datei an. Dann „Kurzbefehl hinzufügen“.</p>') +
      '<button class="btn ghost" data-a="kb-adresse">Adresse für Safari kopieren</button>');
  }
  function kurzbefehlTeilen() {
    kurzbefehlDatei().then(function (d) {
      if (!navigator.canShare || !navigator.canShare({ files: [d] })) { toast("Das geht hier nicht. Kopiere die Adresse und öffne sie in Safari."); return; }
      return navigator.share({ files: [d] }).catch(function (e) { if (e && e.name !== "AbortError") toast("Bitte noch einmal tippen"); });
    }, function () { toast("Gerade kein Internet. Bitte später noch einmal."); });
  }
