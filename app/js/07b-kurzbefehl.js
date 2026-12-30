  // ------------------------------------------------------------------ Kurzbefehl holen (Jakob, 30.12.2026: „Der Bildschirm wird weiß“)
  // Vom Home-Bildschirm aus öffnet iOS neue Fenster in einer eingebauten Ansicht, die keine Dateien laden kann. Deshalb geht es im echten Safari weiter (kurzbefehl/index.html).
  // „x-safari-https“ ist von Apple nicht beschrieben. Tut sich nichts, erscheint ein Fenster mit einem zweiten Weg: die Datei über das Teilen-Menü.
  function kurzbefehlSeite() { return new URL("kurzbefehl/", location.href.split("#")[0]).href; }
  function kurzbefehlLaden() {
    S.meta.setupAsked = true; save("meta"); var link = scLink();
    if (/^https:\/\/www\.icloud\.com\/shortcuts\//.test(link)) { window.open(link, "_blank", "noopener"); return; }
    if (!(/iPhone|iPod/.test(navigator.userAgent || "") || istIpad()) || !alsApp()) { window.open(kurzbefehlSeite(), "_blank", "noopener"); return; }
    kurzbefehlDatei(); var weg = false, merk = function () { if (document.hidden) weg = true; };
    document.addEventListener("visibilitychange", merk);
    var a = document.createElement("a"); a.href = kurzbefehlSeite().replace(/^http/, "x-safari-http"); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { document.removeEventListener("visibilitychange", merk); if (!weg && !document.hidden) kurzbefehlSheet(); }, 2500);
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
