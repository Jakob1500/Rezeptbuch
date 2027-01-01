  // ------------------------------------------------------------------ Sicherung mit Code (Jakob, 1.1.2027)
  // Die Datei wird verschlüsselt, bevor sie das Gerät verlässt, auch im Ordner am Rechner. Rechnen: kern/tresor-kern.js. Der Code wird nur einmal gezeigt und nie gespeichert;
  // im Gerät liegt unter „tresor“ nur ein Schlüssel, den auch die App nicht auslesen kann. Der spätere Server-Abgleich nimmt daraus einen eigenen Schlüssel („abgleich“, siehe SICHERHEIT.md).
  var TRESOR = { s: null, neu: "", name: "", nach: "", datei: null, arbeitet: false };
  function tresorStart() { return dbGet("tresor").then(function (x) { if (x && x.haupt && x.salz) TRESOR.s = x; }).catch(function () {}); }
  // Ist der Code an, aber der Schlüssel gerade nicht lesbar: lieber gar nicht sichern als offen
  function sicherungText() { return S.meta.codeAn && !TRESOR.s ? Promise.reject(new Error("Schlüssel fehlt")) : TRESOR.s ? TresorKern.zu(backupData(false, true), TRESOR.s) : Promise.resolve(backupData()); }
  function tresorFragen(nach) { if (TRESOR.s || S.meta.ohneCode) return false; TRESOR.nach = nach; codeSheet(); return true; } // vor der ersten Sicherung: mit oder ohne Code?
  function tresorWeiter() { var n = TRESOR.nach; TRESOR.nach = ""; if (n === "backup") doBackup(); else if (n === "ordner") ordnerWaehlen(); else einstellSeite("daten"); }
  function tresorZeile() {
    return '<button class="row" data-a="code-auf">' + ic("schloss") + '<span class="main"><span class="title">Code für die Sicherung</span><span class="sub">' + (TRESOR.s ? "An. Nur mit deinem Code lesbar" : "Aus. Wer die Datei hat, kann sie lesen") + '</span></span>' + ic("chev", "chev") + '</button>';
  }
  // Passwort-Manager (Jakob, 1.1.2027): nur Apples eigener, also Safari und die App vom Home-Bildschirm. Chrome, Edge & Co. bekommen den Code nie angeboten, dort bleibt „Kopieren“.
  // Die Frage „Passwort sichern?“ stellt das Gerät. Sie kommt, wenn ein Passwortfeld abgeschickt wird. Abgeschickt wird nur in der App, nichts geht ins Netz.
  function codeManager() { var u = navigator.userAgent || ""; return istApple() ? !fremderBrowser() : /Macintosh/.test(u) && /Version\/[\d.]+.*Safari\//.test(u) && !/Chrom|Edg|Firefox|OPR/.test(u) && !navigator.brave; }
  // Jeder Code bekommt einen eigenen Eintrag, sonst überschreibt ein neuer Code den alten und ältere Dateien gehen nicht mehr auf
  function codeName() { if (!TRESOR.name) TRESOR.name = (TESTPROTOKOLL ? "Kombüse Test, Sicherung vom " : "Kombüse, Sicherung vom ") + new Date().toLocaleString("de-DE", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }); return TRESOR.name; }
  function codeForm(was, innen) { return '<form class="codeform" data-codeform="' + was + '">' + innen + '</form>'; }
  function codeKonto() { return '<input class="codestill" type="text" name="username" autocomplete="username" value="' + esc(codeName()) + '" readonly tabindex="-1" aria-hidden="true">'; }
  document.addEventListener("submit", function (ev) { var w = ev.target.dataset && ev.target.dataset.codeform; if (!w) return; ev.preventDefault(); codeKlick(w); });
  function codeSheet() {
    var an = !!TRESOR.s; TRESOR.neu = "";
    sheet('<h2>' + (an ? "Deine Sicherung ist verschlüsselt" : "Sicherung mit Code") + '</h2><p>' + (an ? "Nur mit deinem Code lässt sie sich öffnen." : "Mit einem Code kann niemand sonst deine Sicherung lesen, auch nicht in einer Cloud.") + '</p>' +
      '<div class="btnrow"><button class="btn accent" data-a="' + (an ? "einstell" : "code-neu") + '" data-k="daten">' + (an ? "Fertig" : "Code erstellen") + '</button><button class="btn soft" data-a="' + (an ? "code-neu" : "code-ohne") + '">' + (an ? "Neuen Code erstellen" : "Ohne Code sichern") + '</button></div>' +
      (an ? '<button class="btn soft" data-a="code-ohne">Code ausschalten</button>' : ''));
  }
  function codeZeigen() {
    if (!TRESOR.neu) { TRESOR.neu = TresorKern.codeNeu(); TRESOR.name = ""; } var m = codeManager();
    sheet('<h2>Dein Code</h2><p>' + (m ? "Sichere ihn als Passwort. Fragt dein Gerät nicht, kopiere ihn." : "Speichere ihn jetzt, zum Beispiel in deiner Passwörter-App.") + '</p><p class="codefeld" aria-label="Code">' + TRESOR.neu.split("-").map(function (x) { return '<span>' + x + '</span>'; }).join("") + '</p>' +
      '<button class="btn soft" data-a="code-kopie">' + ic("copy") + 'Kopieren</button><p class="codewarn">' + ic("info") + '<span>Ohne den Code kann niemand die Sicherung öffnen, auch wir nicht.</span></p>' +
      (m ? codeForm("code-weiter", codeKonto() + '<input class="codestill" type="password" name="password" autocomplete="new-password" value="' + TRESOR.neu + '" readonly tabindex="-1" aria-hidden="true"><button class="btn accent" type="submit">Als Passwort sichern</button>') : '<button class="btn accent" data-a="code-weiter">Ich habe ihn gespeichert</button>'));
  }
  function codeEingabe(h, text, aktion, knopf) {
    if (codeManager()) return sheet('<h2>' + h + '</h2><p>' + text + '</p>' + codeForm(aktion, (aktion === "code-pruefen" ? codeKonto() : '') + '<div class="field"><label for="codein">Dein Code</label><div class="codezeile"><input class="input codein" id="codein" type="password" name="password" autocomplete="current-password" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="40" enterkeyhint="done"><button class="btn soft" type="button" data-a="code-sicht">Zeigen</button></div></div><p class="codefehler" role="alert"></p><button class="btn accent" type="submit">' + knopf + '</button>') + (aktion === "code-pruefen" ? '<button class="btn soft" data-a="code-zurueck">Code noch einmal zeigen</button>' : ''));
    sheet('<h2>' + h + '</h2><p>' + text + '</p><div class="field"><label for="codein">Dein Code</label><input class="input codein" id="codein" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="40" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" enterkeyhint="done"></div><p class="codefehler" role="alert"></p><button class="btn accent" data-a="' + aktion + '">' + knopf + '</button>');
  }
  function codeFehler(t) { TRESOR.arbeitet = false; var f = $("#layer .codefehler"); if (f) f.textContent = t; }
  function codeMerken(s) { return ablegen("tresor", s).then(function () { TRESOR.s = s; S.meta.codeAn = true; delete S.meta.ohneCode; save("meta"); }); }
  function codePruefen() {
    var x = ($("#codein") || {}).value || ""; if (TRESOR.arbeitet) return; if (!TresorKern.gleich(x, TRESOR.neu)) { codeFehler("Das ist nicht derselbe Code. Schau noch einmal nach."); return; }
    TRESOR.arbeitet = true; TresorKern.anlegen(x).then(codeMerken).then(function () {
      TRESOR.arbeitet = false; TRESOR.neu = ""; S.meta.lastBackup = 0; save("meta"); var n = TRESOR.nach;
      return ordnerSchreiben().then(ordnerOffene).then(function (alte) {
        sheet('<h2>Der Code passt</h2><p>Ab jetzt ist jede Sicherung verschlüsselt. Ältere Dateien ohne Code bleiben lesbar.</p>' + (alte.length ? '<button class="btn soft" data-a="code-altweg">' + (alte.length === 1 ? "Ältere Datei" : alte.length + " ältere Dateien") + ' ohne Code löschen</button>' : '') +
          '<button class="btn accent" data-a="code-fertig">' + (n === "ordner" ? "Ordner wählen" : n === "backup" || !ORDNER.ok ? "Jetzt sichern" : "Fertig") + '</button>'); if (!n && !ORDNER.ok) TRESOR.nach = "backup";
      });
    }).catch(function () { codeFehler("Das hat auf diesem Gerät nicht geklappt. Deine Daten sind unverändert."); });
  }
  // Eigene ältere Dateien im Ordner, die noch ohne Code lesbar sind; erst wenn die neue verschlüsselte sicher liegt
  async function ordnerOffene() {
    var l = []; if (!TRESOR.s || !ORDNER.h || !ORDNER.ok || !S.meta.lastBackup) return l;
    try { for await (var k of ORDNER.h.keys()) if (StaendeKern.eigene(k)) { var t = await (await (await ORDNER.h.getFileHandle(k)).getFile()).slice(0, 200).text(); if (t.indexOf('{"app":"rezeptbuch",') === 0) l.push(k); } } catch (e) { return []; }
    return l;
  }
  function sicherungLaden(text) { // Datei gewählt: mit oder ohne Code
    var d = TresorKern.lesen(text), ein = function (t, mitCode) { return standAnlegen(true).then(function () { restore(t, mitCode); }); }; if (!d) return ein(text);
    var fragen = function () { TRESOR.datei = d; codeEingabe("Diese Sicherung hat einen Code", codeManager() ? "Tippe ins Feld, dein Gerät schlägt den gesicherten Code vor." : "Gib den Code ein, den du beim Sichern gespeichert hast.", "code-laden", "Sicherung laden"); };
    return TRESOR.s && TRESOR.s.salz === d.k.salz ? TresorKern.auf(d, TRESOR.s).then(function (t) { return ein(t, true); }, fragen) : Promise.resolve(fragen());
  }
  function codeLaden() {
    var x = ($("#codein") || {}).value || "", d = TRESOR.datei, s; if (!d || TRESOR.arbeitet) return; if (!TresorKern.codeRein(x)) { codeFehler("Der Code hat 20 Zeichen."); return; }
    TRESOR.arbeitet = true; codeFehler(""); TRESOR.arbeitet = true;
    TresorKern.anlegen(x, d.k.salz, d.k.runden).then(function (neu) { s = neu; return TresorKern.auf(d, s); }).then(function (t) {
      TRESOR.arbeitet = false; TRESOR.datei = null; var gut = TRESOR.s ? Promise.resolve() : codeMerken(s).catch(function () {}); // zweites Gerät sichert mit demselben Code weiter
      return gut.then(function () { return standAnlegen(true); }).then(function () { restore(t, true); });
    }, function () { codeFehler("Der Code passt nicht zu dieser Datei, oder sie ist beschädigt."); });
  }
  function codeKlick(a) {
    if (a === "code-auf") { TRESOR.nach = ""; codeSheet(); } else if (a === "code-neu") { TRESOR.neu = ""; codeZeigen(); } else if (a === "code-zurueck") codeZeigen();
    else if (a === "code-sicht") { var ci = $("#codein"), zu = ci && ci.type === "password", cb = $('#layer [data-a="code-sicht"]'); if (ci) { ci.type = zu ? "text" : "password"; cb.textContent = zu ? "Verbergen" : "Zeigen"; } } else if (a === "code-kopie") copy(TRESOR.neu, "Kopiert. Jetzt in die Passwörter-App einfügen");
    else if (a === "code-weiter") codeEingabe("Kurz prüfen", codeManager() ? "Tippe ins Feld und wähle den gesicherten Code aus." : "Hol den Code dort, wo du ihn gespeichert hast, und gib ihn hier ein.", "code-pruefen", "Prüfen"); else if (a === "code-pruefen") codePruefen(); else if (a === "code-laden") codeLaden(); else if (a === "code-fertig") tresorWeiter();
    else if (a === "code-altweg") ordnerOffene().then(function (l) { return Promise.all(l.map(function (k) { return ORDNER.h.removeEntry(k); })); }).then(function () { var b = $('#layer [data-a="code-altweg"]'); if (b) b.remove(); toast("Gelöscht"); }, function () { toast("Das hat nicht geklappt"); });
    else if (a === "code-ohne") ablegen("tresor", null).then(function () { TRESOR.s = null; delete S.meta.codeAn; S.meta.ohneCode = true; S.meta.lastBackup = TRESOR.nach ? S.meta.lastBackup : 0; save("meta"); tresorWeiter(); });
  }
