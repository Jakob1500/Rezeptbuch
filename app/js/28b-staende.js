  // ------------------------------------------------------------------ Frühere Stände und Sicherungsordner (Jakob, 1.1.2027)
  // Stände: einmal am Tag legt die App selbst eine Kopie an, ohne Fotos und Kompass (Gelöschtes soll gelöscht bleiben), nur in ihrem eigenen Speicher. Fünf bleiben, ältere löscht sie.
  // Die App schreibt direkt auf die Festplatte, nichts geht dabei an Google oder Microsoft. translate="no" und spellcheck="false" in der Seite (build-app.js) verhindern, dass der Browser Texte zum Übersetzen oder Prüfen verschickt.
  // Ordner: Chrome und Edge dürfen nach einmaligem Erlauben in einen gewählten Ordner schreiben. iPhone und iPad können das nicht, dort bleibt „Jetzt sichern“.
  var ORDNER = { h: null, ok: false, name: "", laeuft: false }, ORDNER_NAME = TESTPROTOKOLL ? "Kombüse Test" : "Kombüse";
  function ablegen(k, v) { // v === null löscht
    return new Promise(function (ja, nein) { if (!DB) return nein(new Error("kein Speicher")); var t = DB.transaction("kv", "readwrite"), s = t.objectStore("kv"); t.oncomplete = function () { ja(); }; t.onabort = t.onerror = function () { nein(t.error); }; if (v === null) s.delete(k); else s.put(v, k); });
  }
  function staende() { return Array.isArray(S.meta.staende) ? S.meta.staende : []; }
  function eigeneRezepte() { return Object.keys(S.recipes).filter(function (k) { return !S.recipes[k].example; }).length; }
  function standAnlegen(immer) {
    var n = eigeneRezepte(), jetzt = Date.now(), zeiten = staende().map(function (x) { return x.t; });
    if (!DB || !n && !Object.keys(S.pantry).length || Object.keys(UNLESBAR).length || !immer && !StaendeKern.faellig(zeiten, S.meta.lastChange || 0, jetzt)) return Promise.resolve(false);
    var text = backupData(true);
    return ablegen("stand-" + jetzt, text).then(function () {
      S.meta.staende = [{ t: jetzt, n: n }].concat(staende()); save("meta");
      return Promise.all(StaendeKern.alt(staende().map(function (x) { return x.t; })).map(standLoeschen));
    }).then(function () { return true; }, function () { return false; }); // voller Speicher: die Daten selbst sind nicht betroffen
  }
  function standLoeschen(t) { return ablegen("stand-" + t, null).then(function () { S.meta.staende = staende().filter(function (x) { return x.t !== t; }); save("meta"); }, function () {}); }
  function standHolen(t) { dbGet("stand-" + t).then(function (text) { if (typeof text !== "string") { toast("Dieser Stand ist nicht mehr da"); return; } standAnlegen(true).then(function () { restore(text); }); }); }
  function staendeSheet() {
    var l = staende();
    sheet('<h2>Frühere Stände</h2><p class="small muted">' + (l.length ? "Einmal am Tag, die fünf neuesten bleiben." : "Noch keiner da. Der erste kommt von selbst.") + '</p>' + (l.length ? '<div class="group">' + l.map(function (x) { var d = new Date(x.t), wann = d.toLocaleDateString("de-DE", { day: "numeric", month: "long" }), uhr = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
      return '<div class="row"><span class="main"><span class="title">' + esc(wann) + '</span><span class="sub">' + uhr + ' · ' + x.n + (x.n === 1 ? " Rezept" : " Rezepte") + '</span></span><button class="chip" data-a="stand-holen" data-t="' + x.t + '">Zurückholen</button><button class="ibtn" data-a="stand-weg" data-t="' + x.t + '" aria-label="Stand vom ' + esc(wann) + ' löschen">' + ic("trash") + '</button></div>'; }).join("") + '</div>' : '') +
      '<div class="btnrow"><button class="btn accent" data-a="einstell" data-k="daten">Fertig</button>' + (l.length > 1 ? '<button class="btn soft" data-a="stand-alte-weg">Ältere löschen</button>' : '') + '</div>');
  }
  function sicherungTeil() { // Teil der Seite „Sicherung und Daten“
    var n = staende().length, kann = !!window.showDirectoryPicker, z = function (a, i, t, s, h) { return '<button class="row" data-a="' + a + '">' + ic(i) + '<span class="main"><span class="title">' + t + '</span><span class="sub">' + s + '</span></span>' + (h || ic("chev", "chev")) + '</button>'; };
    return '<div class="group">' + tresorZeile() + (!kann ? '' : !ORDNER.h ? z("ordner-waehlen", "jar", "Ordner wählen", TRESOR.s ? "Dann sichert die App von selbst, verschlüsselt" : "Einen auf deinem Rechner. In OneDrive oder Google Drive nur mit Code") : ORDNER.ok ? z("ordner-aus", "check", "Sichert von selbst", "Ordner „" + esc(ORDNER.name) + "“ · antippen zum Ausschalten") : z("ordner-erlauben", "jar", "Ordner wieder erlauben", "Der Browser fragt nach „" + esc(ORDNER.name) + "“")) +
      z("staende", "clock", "Frühere Stände", n ? n + (n === 1 ? " Stand" : " Stände") + " auf diesem Gerät" : "Kommen von selbst, einmal am Tag") + '</div>';
  }
  function ordnerSchreiben() {
    if (!ORDNER.h || !ORDNER.ok || ORDNER.laeuft || !eigeneRezepte() || (S.meta.lastChange || 0) <= (S.meta.lastBackup || 0) || Object.keys(UNLESBAR).length) return Promise.resolve(false);
    ORDNER.laeuft = true; var jetzt = Date.now(), text, namen = [];
    return sicherungText().then(function (t) { text = t; return ORDNER.h.getFileHandle(StaendeKern.datei(jetzt), { create: true }); }).then(function (f) { return f.createWritable(); }).then(function (w) { return w.write(text).then(function () { return w.close(); }); }).then(async function () {
      S.meta.lastBackup = jetzt; save("meta"); for await (var k of ORDNER.h.keys()) namen.push(k);
      for (var a of StaendeKern.alteDateien(namen)) await ORDNER.h.removeEntry(a);
      ORDNER.laeuft = false; return true;
    }).catch(function () { ORDNER.laeuft = false; if (S.meta.lastBackup !== jetzt) { ORDNER.ok = false; toast("Der Sicherungsordner ist nicht erreichbar"); } return false; });
  }
  function ordnerWaehlen() {
    if (tresorFragen("ordner")) return;
    window.showDirectoryPicker({ id: "kombuese", mode: "readwrite", startIn: "documents" }).then(function (d) { return d.name === ORDNER_NAME ? d : d.getDirectoryHandle(ORDNER_NAME, { create: true }); }).then(function (h) {
      return ablegen("ordner", h).then(function () { ORDNER.h = h; ORDNER.name = h.name; ORDNER.ok = true; S.meta.lastBackup = 0; return ordnerSchreiben(); });
    }).then(function () { einstellSeite("daten"); toast("Die App sichert jetzt von selbst"); }, function (e) { if (!e || e.name !== "AbortError") toast("Dieser Ordner geht nicht. Nimm einen anderen"); });
  }
  function staendeKlick(a, el) {
    var t = +el.dataset.t;
    if (a === "staende") staendeSheet(); else if (a === "stand-holen") standHolen(t); else if (a === "stand-weg") standLoeschen(t).then(staendeSheet);
    else if (a === "stand-alte-weg") Promise.all(staende().slice(1).map(function (x) { return standLoeschen(x.t); })).then(staendeSheet);
    else if (a === "ordner-waehlen") ordnerWaehlen();
    else if (a === "ordner-erlauben") ORDNER.h.requestPermission({ mode: "readwrite" }).then(function (r) { ORDNER.ok = r === "granted"; return ordnerSchreiben(); }).then(function () { einstellSeite("daten"); }, function () { toast("Das hat nicht geklappt"); });
    else if (a === "ordner-aus") ablegen("ordner", null).then(function () { ORDNER.h = null; ORDNER.ok = false; einstellSeite("daten"); toast("Aus. Deine Dateien bleiben im Ordner"); });
  }
  function staendeStart() { tresorStart().then(ordnerStart); }
  function ordnerStart() {
    setTimeout(standAnlegen, 6000); setInterval(ordnerSchreiben, 60000); document.addEventListener("visibilitychange", function () { if (document.hidden) ordnerSchreiben(); else standAnlegen(); });
    if (window.showDirectoryPicker) dbGet("ordner").then(function (h) { if (!h || !h.queryPermission) return; ORDNER.h = h; ORDNER.name = h.name; return h.queryPermission({ mode: "readwrite" }).then(function (r) { ORDNER.ok = r === "granted"; ordnerSchreiben(); }); }).catch(function () {});
  }
