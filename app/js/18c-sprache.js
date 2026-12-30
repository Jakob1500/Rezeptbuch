  // ------------------------------------------------------------------ Spracheingabe auf dem Gerät (Jakob, 27.12.2026: „ohne dass es an Apple geht“, „durch Popup gefragt werden“)
  // Whisper (OpenAI) mit onnxruntime-web (Microsoft), beide liegen unter sprache/ auf derselben Adresse wie die App. Herkunft und Lizenzen: app/sprache/LIZENZEN.txt
  // Geladen wird erst nach einem Ja. Jede Datei wird vor dem Speichern gegen ihre Prüfsumme gehalten. Der Ton bleibt im Arbeitsspeicher und wird nach dem Erkennen verworfen.
  // tools/sprache-test.js prüft Herkunft (Prüfsummen), dass nichts ins Netz geht und echte gesprochene Sätze.
  var SPR = { weg: "sprache/", dateien: [["wasm", "ort-wasm-simd-threaded.wasm", 14848852, "4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d"], ["hoeren", "hoeren.onnx", 23201314, "5862993336bf33acd23736071aae2b32261d3b1b2f37780194460d4ef974dd46"], ["schreiben", "schreiben.onnx", 53693315, "fa3ef9902734ce5ae6f9ef2bdb2ba9a6c4b5785b09f4f420ce036573dc9d090b"], ["woerter", "woerter.json", 545609, "7baaf455d7dbd322009367c82d933042cc89bed36bfe69962150c8d20b48a6f1"]], werk: null, nr: 0, offen: {}, laedt: null, auf: null, probe: 16000, lang: 20 };
  function sprGroesse() { return Math.round(SPR.dateien.reduce(function (s, d) { return s + d[2]; }, 0) / 1e6); }
  function sprGeht() { return !!(window.Worker && window.WebAssembly && window.crypto && crypto.subtle && window.MediaRecorder && window.OfflineAudioContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  function sprBereit() { return S.prefs.sprache === SPR.dateien[2][3].slice(0, 12); }
  // Eigene Datenbank: überlebt App-Aktualisierungen und lässt sich als Ganzes löschen
  function sprDb(modus, tu) {
    return new Promise(function (ja, nein) {
      var o = indexedDB.open("kombuese-sprache", 1); o.onupgradeneeded = function () { o.result.createObjectStore("d"); }; o.onerror = function () { nein(o.error); };
      o.onsuccess = function () { var db = o.result, t = db.transaction("d", modus), r = tu(t.objectStore("d")); t.oncomplete = function () { db.close(); ja(r && r.result); }; t.onerror = t.onabort = function () { db.close(); nein(t.error); }; };
    });
  }
  function sprLoeschen() { sprEnde(); delete S.prefs.sprache; save("prefs"); return new Promise(function (ja) { var r = indexedDB.deleteDatabase("kombuese-sprache"); r.onsuccess = r.onerror = r.onblocked = function () { ja(); }; }); }
  function sprHolen(melden) {
    var fertig = 0, alle = SPR.dateien.reduce(function (s, d) { return s + d[2]; }, 0), stopp = SPR.laedt = new AbortController();
    var eine = function (d) {
      return sprDb("readonly", function (s) { return s.get(d[0]); }).then(function (da) {
        if (da && da.byteLength === d[2]) { fertig += d[2]; melden(fertig / alle); return; } // schon geladen: nach einem Abbruch geht es hier weiter
        return fetch("sprache/" + d[1], { signal: stopp.signal, cache: "no-store" }).then(function (r) {
          if (!r.ok || !r.body) throw new Error("Datei fehlt"); var l = r.body.getReader(), u = new Uint8Array(d[2]), n = 0;
          return (function weiter() { return l.read().then(function (x) { if (x.done) return; if (n + x.value.length > d[2]) throw new Error("Datei passt nicht"); u.set(x.value, n); n += x.value.length; melden((fertig + n) / alle); return weiter(); }); })().then(function () { return crypto.subtle.digest("SHA-256", u); }).then(function (h) {
            if (Array.prototype.map.call(new Uint8Array(h), function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("") !== d[3]) throw new Error("Prüfsumme passt nicht"); fertig += d[2]; return sprDb("readwrite", function (s) { s.put(u.buffer, d[0]); });
          });
        });
      });
    };
    return SPR.dateien.reduce(function (p, d) { return p.then(function () { return eine(d); }); }, Promise.resolve()).then(function () { S.prefs.sprache = SPR.dateien[2][3].slice(0, 12); save("prefs"); }).finally(function () { SPR.laedt = null; });
  }
  function sprRuf(was, d) {
    return new Promise(function (ja, nein) { var n = ++SPR.nr; SPR.offen[n] = [ja, nein]; SPR.werk.postMessage({ nr: n, was: was, d: d }); });
  }
  function sprWerk() { // erst beim ersten Sprechen, danach bleibt es bereit, solange das Fenster offen ist
    if (SPR.start) return SPR.start; var w = SPR.werk = new Worker(SPR.weg + "hoeren-werk.js", { type: "module" }), alle = function (t) { Object.keys(SPR.offen).forEach(function (n) { SPR.offen[n][1](new Error(t)); }); SPR.offen = {}; };
    w.onmessage = function (e) { var o = SPR.offen[e.data.nr]; delete SPR.offen[e.data.nr]; if (o) e.data.fehler ? o[1](new Error(e.data.fehler)) : o[0](e.data.ok); }; w.onerror = function () { alle("Spracherkennung startet nicht"); };
    return SPR.start = Promise.all(SPR.dateien.map(function (d) { return sprDb("readonly", function (s) { return s.get(d[0]); }); })).then(function (l) { var d = {}; SPR.dateien.forEach(function (x, i) { if (!l[i]) throw new Error("Datei fehlt"); d[x[0]] = new Uint8Array(l[i]); }); return sprRuf("laden", d); }).catch(function (e) { sprEnde(); throw e; });
  }
  function sprStopp() { SPR.lauf = (SPR.lauf || 0) + 1; if (SPR.auf) SPR.auf.weg(); } // Fenster zu: Mikrofon sofort aus
  function sprEnde() { if (SPR.auf) SPR.auf.weg(); if (SPR.laedt) SPR.laedt.abort(); if (SPR.werk) SPR.werk.terminate(); SPR.werk = SPR.start = null; SPR.offen = {}; }
  // Aufnehmen: bis noch einmal getippt wird, höchstens 20 Sekunden. Danach ist das Mikrofon sofort aus
  function sprAufnehmen(zeit) {
    if (SPR.auf) SPR.auf.weg(); var nr = SPR.lauf = (SPR.lauf || 0) + 1; // eine Aufnahme zur Zeit; Schließen oder Neustart beendet die alte sofort
    return navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, echoCancellation: false } }).then(function (strom) {
      if (nr !== SPR.lauf) { strom.getTracks().forEach(function (t) { t.stop(); }); throw new Error("abgebrochen"); }
      return new Promise(function (ja, nein) {
        var teile = [], r = new MediaRecorder(strom), t0 = Date.now(), verworfen = false, aus = function () { clearInterval(uhr); strom.getTracks().forEach(function (t) { t.stop(); }); if (SPR.auf === ich) SPR.auf = null; }, ich, uhr = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000); zeit(s); if (s >= SPR.lang) ich.fertig(); }, 250);
        r.ondataavailable = function (e) { if (e.data.size) teile.push(e.data); }; r.onerror = function () { aus(); nein(new Error("Aufnahme bricht ab")); }; r.onstop = function () { aus(); if (verworfen) nein(new Error("abgebrochen")); else ja(new Blob(teile, { type: r.mimeType })); };
        ich = SPR.auf = { fertig: function () { if (r.state !== "inactive") r.stop(); }, weg: function () { verworfen = true; if (r.state !== "inactive") r.stop(); aus(); } }; r.start();
      });
    });
  }
  function sprTon(blob) { // beliebige Aufnahme → 16 000 Werte je Sekunde, ein Kanal
    var C = window.AudioContext || window.webkitAudioContext, c = new C();
    return blob.arrayBuffer().then(function (b) { return c.decodeAudioData(b); }).then(function (a) { if (a.duration < 0.4) throw new Error("zu kurz"); var o = new OfflineAudioContext(1, Math.ceil(a.duration * SPR.probe), SPR.probe), q = o.createBufferSource(); q.buffer = a; q.connect(o.destination); q.start(); return o.startRendering(); }).then(function (a) { return a.getChannelData(0); }).finally(function () { try { c.close(); } catch (e) { /* egal */ } });
  }
  function sprErkennen(ton) {
    var laut = 0; for (var i = 0; i < ton.length; i++) laut = Math.max(laut, Math.abs(ton[i])); if (laut < 0.01) return Promise.resolve(""); if (laut < 0.5) for (i = 0; i < ton.length; i++) ton[i] *= 0.5 / laut; // leise Aufnahmen anheben
    return sprWerk().then(function () { return sprRuf("hoeren", { ton: ton }); }).then(function (r) { return r.sicher < 0.3 ? "" : r.text.replace(/(^|[^a-zäöüß])sex\s*(?=$|[^a-zäöüß]|[a-zäöüß]{3})/gi, "$1sechs ").replace(/ {2,}/g, " ").replace(/ ([.,!?])/g, "$1").trim(); }); // „sechs“ schreibt es oft als „Sex“. Bei Stille erfindet das Modell Sätze, aber mit wenig Sicherheit
  }

  // ---- Fragen, laden, sprechen. ziel(text) bekommt das Gehörte
  function sprStart(ziel, wort) { // wort = { titel, beispiel } für das Hörfenster
    SPR.ziel = ziel; SPR.wort = wort || { titel: "Was gab es?", beispiel: "Mittags Linsensuppe mit Karotten und Brot." }; SPR.nach = null; if (!sprGeht()) { tippAuf("Sprechen geht hier nicht", "<p>Dieser Browser kann nicht auf dem Gerät zuhören. Eintippen geht immer.</p>"); return; }
    if (!sprBereit()) { sprFrage(); return; } sprHoeren();
  }
  function sprFrage() {
    if (SPR.nach) tippAuf("Darf die Kombüse zuhören?", '<p>Deine Stimme bleibt auf diesem Gerät. Nichts geht an Apple oder Google.</p><p>Dafür lädt die App einmal <b>' + sprGroesse() + ' MB</b>, am besten im WLAN.</p><p class="small muted">Das Mikrofon ist nur im Kochmodus an.</p><div id="spr-stand" role="status"></div><button class="btn accent" data-a="spr-laden">Laden und zuhören</button>');
    else tippAuf("Sprechen statt tippen?", '<p>Dafür lädt die App einmal eine Spracherkennung herunter, etwa <b>' + sprGroesse() + ' MB</b>. Am besten im WLAN.</p><p>Deine Stimme bleibt auf diesem Gerät. Nichts geht an Apple, Google oder Jakob.</p><p class="small muted">Das ist eine Probe: Sie verhört sich noch öfter. Du siehst immer erst, was sie verstanden hat.</p><div id="spr-stand" role="status"></div><button class="btn accent" data-a="spr-laden">Herunterladen</button>'); var z = $("#tipp .btn.soft"); if (z) z.textContent = SPR.nach ? "Nein" : "Nein, ich tippe lieber";
  }
  function sprStand(t, anteil) { var s = $("#spr-stand"); if (!s) return; if (anteil != null) { if (s.querySelector(".ladebild")) { s.lastChild.textContent = t; dornStand("sprache", anteil); return; } } s.innerHTML = (anteil == null ? "" : dornLade("sprache", 60000)) + '<p class="small">' + esc(t) + '</p>'; }
  function sprLaden(el) {
    el.disabled = true; el.textContent = "Lädt …"; var alt = -1, z = $("#tipp .btn.soft"); if (z) z.textContent = "Abbrechen"; sprStand("Startet …", 0);
    sprHolen(function (a) { if (!$("#spr-stand")) { if (SPR.laedt) SPR.laedt.abort(); return; } var p = Math.round(a * 100); if (p !== alt) { alt = p; sprStand(p + " % von " + sprGroesse() + " MB", a); } }).then(function () { if (!$("#spr-stand")) return; if (SPR.nach) { tippZu(); SPR.nach(); } else sprHoeren(); }, function (e) {
      if (e && e.name === "AbortError") return; sprStand(/quota/i.test(e && e.name) ? "Auf dem Gerät ist nicht genug Platz." : navigator.onLine === false ? "Du bist offline. Versuch es später noch einmal." : "Das Laden hat nicht geklappt. Was schon da ist, bleibt."); el.disabled = false; el.textContent = "Noch einmal";
    });
  }
  function sprHoeren() {
    tippAuf(SPR.wort.titel, '<div class="sprhoer"><button class="sprknopf" data-a="spr-fertig" aria-label="Fertig gesprochen">' + ic("mikro") + '</button><p id="spr-stand" role="status" class="small">Mikrofon startet …</p></div><p class="small muted">Zum Beispiel: „' + esc(SPR.wort.beispiel) + '“</p>'); var z = $("#tipp .btn.soft"); if (z) z.textContent = "Abbrechen";
    var st = function (t) { var s = $("#spr-stand"); if (s) s.textContent = t; return !!s; }; sprWerk().catch(function () { /* meldet sich beim Erkennen */ });
    sprAufnehmen(function (s) { if (!st("Ich höre zu, " + s + " s. Tippe zum Beenden.") && SPR.auf) SPR.auf.weg(); }).then(function (b) { st("Einen Moment, ich schreibe mit …"); var k = $(".sprknopf"); if (k) { k.classList.add("denkt"); k.insertAdjacentHTML("afterend", dornLade("hoeren", 5000)); } return sprTon(b); }).then(sprErkennen).then(function (t) {
      if (!$("#tipp .sprhoer")) return; if (!t) { st("Ich habe nichts verstanden. Versuch es noch einmal."); sprNochmal(); return; } tippZu(); if (SPR.ziel) SPR.ziel(t);
    }).catch(function (e) { if (/abgebrochen/.test(e && e.message)) return; if (/Datei fehlt/.test(e && e.message) && navigator.onLine !== false) { delete S.prefs.sprache; save("prefs"); tippZu(true); sprFrage(); return; } st(/NotFound/.test(e && e.name) ? "Kein Mikrofon gefunden." : /NotAllowed|Permission/.test(e && e.name) ? "Das Mikrofon ist nicht erlaubt. Auf dem iPhone: Einstellungen, Apps, Safari, Mikrofon." : /zu kurz/.test(e && e.message) ? "Das war zu kurz." : "Das hat nicht geklappt. Eintippen geht immer."); sprNochmal(); });
  }
  function sprNochmal() { var k = $(".sprknopf"), d = $(".sprhoer .ladebild"); if (d) d.remove(); if (k) { k.classList.remove("denkt"); k.dataset.a = "spr-neu"; k.setAttribute("aria-label", "Noch einmal sprechen"); } }
  function sprKlick(a, el) {
    if (a === "spr-laden") sprLaden(el); else if (a === "spr-fertig") { if (SPR.auf) SPR.auf.fertig(); } else if (a === "spr-neu") sprHoeren();
    else if (a === "spr-weg") sprLoeschen().then(function () { toast("Spracherkennung gelöscht"); if ($("#layer .sheet")) einstellSeite("funktionen"); });
  }
  function sprEinstellung() { return sprBereit() ? '<div class="group"><button class="row" data-a="spr-weg">' + ic("trash") + '<span class="main"><span class="title">Spracherkennung löschen</span><span class="sub">Macht etwa ' + sprGroesse() + ' MB frei</span></span></button></div>' : ""; }
