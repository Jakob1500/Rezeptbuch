  // ------------------------------------------------------------------ Kochmodus mit Stimme: vorlesen und Sprachbefehle (Jakob, 25.12.2026)
  // Vorlesen läuft auf dem Gerät. Zuhören nur nach Antippen; die Spracherkennung kommt vom Browser, dabei kann Ton an Apple oder Google gehen.
  // Jeder Befehl hat auch einen Knopf, weil die Erkennung in installierten Apps auf dem iPhone nicht überall geht. Verstehen: kern/stimme-kern.js
  var STIMME = { liest: false, hoert: false, frage: false, rec: null, status: "", spricht: 0, fehler: 0, schritt: -1, wache: null };
  var HOEREN = window.SpeechRecognition || window.webkitSpeechRecognition || null, SPRECHEN = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
  var STIMME_TEMPO = [0.8, 0.95, 1.1, 1.25];
  function stimmeTempo() { var t = S.prefs.stimmeTempo; return STIMME_TEMPO[t >= 0 && t < 4 ? t : 1]; }
  function stimmeWahl() {
    var l = (SPRECHEN.getVoices() || []).filter(function (v) { return /^de\b/i.test(v.lang); }), gut = function (v) { return (/premium|enhanced|erweitert|natural/i.test(v.name) ? 4 : 0) + (/^de[-_]DE/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0) + (/anna|petra|markus|viktor|helena|martin/i.test(v.name) ? 1 : 0); };
    return l.sort(function (a, b) { return gut(b) - gut(a); })[0] || null;
  }
  function stimmeStill() { STIMME.spricht++; STIMME.redet = false; clearTimeout(STIMME.notaus); if (SPRECHEN) try { SPRECHEN.cancel(); } catch (e) { /* egal */ } }
  // Während die App spricht, ist das Mikrofon aus – sonst hört sie sich selbst zu
  function sagen(text) {
    if (!SPRECHEN || !text) { if (text) stimmeStatus(text); return; } stimmeStill(); hoerenPause();
    var nr = STIMME.spricht, teile = StimmeKern.haeppchen(StimmeKern.vorlesen(text)), v = stimmeWahl(); STIMME.redet = true;
    var fertig = function () { if (nr !== STIMME.spricht) return; STIMME.redet = false; clearTimeout(STIMME.notaus); if (STIMME.hoert) setTimeout(hoerenStart, 250); };
    teile.forEach(function (t, i) { var u = new SpeechSynthesisUtterance(t); u.lang = "de-DE"; if (v) u.voice = v; u.rate = stimmeTempo(); if (i === teile.length - 1) { u.onend = fertig; u.onerror = fertig; } SPRECHEN.speak(u); });
    STIMME.notaus = setTimeout(fertig, 4000 + text.length * 130); // manche Browser melden das Ende nicht
  }
  function kochZutat(r, i, f) { return clean2((i.qty != null ? (i.qtyEstimated ? "etwa " : "") + sq(i, i.qty, f) + " " : "") + unitText(i.unit, i.qty) + " " + i.name); }
  function kochJetzt() {
    var c = UI.cook, r = S.recipes[c.id].recipe, cl = cookList(r), x = cl[c.step], f = r.servings ? (portionenWahl(c.id) || defaultServings(r)) / r.servings : 1, da = {};
    var idx = (x.zutaten || K.stepIngredients(r)[x.k] || []).filter(function (n) { if (da[n] || !r.ingredients[n] || r.ingredients[n].weg) return false; return da[n] = 1; });
    return { r: r, cl: cl, x: x, f: f, vor: cl[0].bereitlegen ? 1 : 0, zutaten: idx.map(function (n) { return kochZutat(r, r.ingredients[n], f); }) };
  }
  function liste(l) { return l.length > 1 ? l.slice(0, -1).join(", ") + " und " + l[l.length - 1] : l[0] || ""; }
  function schrittVorlesen(kurz) {
    var j = kochJetzt(), n = UI.cook.step; STIMME.schritt = n;
    var vh = K.vorheizHinweis(j.r), ofen = vh && (vh.schritt === j.x.k || j.x.bereitlegen && j.cl[1] && vh.schritt === j.cl[1].k) ? vh.text + " " : "";
    sagen(ofen + (j.x.bereitlegen ? "Leg dir alles bereit: " + liste(j.zutaten) + "." : (kurz ? "" : "Schritt " + (n + 1 - j.vor) + ". ") + (j.x.h ? j.x.h + ". " : "") + schrittText(j.x.t)));
  }
  function schrittGehen(n) { var l = cookList(S.recipes[UI.cook.id].recipe).length; UI.cook.step = Math.max(0, Math.min(l - 1, n)); renderCook(); kochSpur(); }
  // Ein Befehl, egal ob gesprochen oder getippt
  function stimmeBefehl(b) {
    if (!UI.cook || !b) return; var j = kochJetzt(), n = UI.cook.step, letzter = n === j.cl.length - 1, sag = function (t) { stimmeStatus(t); sagen(t); };
    switch (b.art) {
      case "weiter": if (letzter) { sag("Das war der letzte Schritt. Tippe auf „Fertig gekocht“."); break; } schrittGehen(n + 1); if (!STIMME.liest) schrittVorlesen(); break;
      case "zurueck": schrittGehen(n - 1); if (!STIMME.liest) schrittVorlesen(); break;
      case "schritt": if (b.n > j.cl.length - j.vor) { sag("Das Rezept hat nur " + (j.cl.length - j.vor) + " Schritte."); break; } schrittGehen(b.n - 1 + j.vor); if (!STIMME.liest || STIMME.schritt !== UI.cook.step) schrittVorlesen(); break;
      case "anfang": schrittGehen(0); if (!STIMME.liest) schrittVorlesen(); break;
      case "ende": schrittGehen(j.cl.length - 1); if (!STIMME.liest) schrittVorlesen(); break;
      case "nochmal": schrittVorlesen(true); break;
      case "zutaten": sag(j.zutaten.length ? "Du brauchst " + liste(j.zutaten) + "." : "Für diesen Schritt brauchst du keine Zutat."); break;
      case "alle-zutaten": sag("Alle Zutaten: " + liste(j.r.ingredients.filter(function (i) { return !i.weg; }).map(function (i) { return kochZutat(j.r, i, j.f); })) + "."); break;
      case "menge": var t = StimmeKern.zutatFinden(j.r.ingredients.filter(function (i) { return !i.weg; }), b.zutat); sag(!t.length ? "„" + b.zutat + "“ steht nicht im Rezept." : t.some(function (i) { return i.qty != null; }) ? liste(t.map(function (i) { return kochZutat(j.r, i, j.f); })) + "." : t[0].name + ": Im Rezept steht keine Menge. Nimm es nach Geschmack."); break;
      case "danach": sag(letzter ? "Danach bist du fertig." : "Danach: " + schrittText(j.cl[n + 1].t)); break;
      case "wo": sag(j.x.bereitlegen ? "Du legst gerade alles bereit. Danach kommen " + (j.cl.length - 1) + " Schritte." : "Schritt " + (n + 1 - j.vor) + " von " + (j.cl.length - j.vor) + "."); break;
      case "temperatur": var g = StimmeKern.grad(j.x.t) || j.cl.map(function (x) { return StimmeKern.grad(x.t); }).filter(Boolean)[0]; sag(g ? g + "." : "Im Rezept steht keine Temperatur."); break;
      case "dauer": var d = K.schrittTimer(j.x.t); sag(d.length ? liste(d.map(function (x) { return x.text; })) + "." : "In diesem Schritt steht keine Zeit."); break;
      case "timer": var m = b.min || (K.schrittTimer(j.x.t)[0] || {}).min; if (!m) { sag("Wie lange? Sag zum Beispiel „Timer 10 Minuten“."); break; } var mt = m < 1 ? Math.round(m * 60) + " Sek." : String(Math.round(m * 10) / 10).replace(".", ",") + " Min."; timerStart(m, mt + " · Schritt " + Math.max(1, n + 1 - j.vor)); sag("Timer läuft, " + mt); break;
      case "timer-weg": var weg = UI.timers.length; UI.timers = []; timerMerken(); timerZeigen(); sag(weg ? "Timer gestoppt." : "Es läuft kein Timer."); break;
      case "timer-rest": var lauf1 = UI.timers.filter(function (x) { return !x.fertig; }); if (!lauf1.length) { stimmeBefehl({ art: "dauer" }); break; } sag(liste(lauf1.map(function (x) { var s = Math.max(0, Math.round((x.end - Date.now()) / 1000)); return s < 90 ? "noch " + s + " Sekunden" : "noch " + Math.round(s / 60) + " Minuten"; })) + "."); break;
      case "langsamer": case "schneller": var i = S.prefs.stimmeTempo >= 0 ? S.prefs.stimmeTempo : 1; S.prefs.stimmeTempo = Math.max(0, Math.min(3, i + (b.art === "schneller" ? 1 : -1))); save("prefs"); sag(b.art === "schneller" ? "Ich lese schneller." : "Ich lese langsamer."); break;
      case "still": stimmeStill(); if (STIMME.hoert) setTimeout(hoerenStart, 250); stimmeStatus("Ich bin still"); break;
      case "mikro-aus": hoerenAus("Mikrofon ist aus"); break;
      case "beenden": endCook(); break;
      case "hilfe": STIMME.hilfe = true; stimmeStatus("Das verstehe ich:"); sagen("Sag zum Beispiel: weiter, zurück, nochmal, was brauche ich, wie viel Salz, oder Timer zehn Minuten."); break;
      default: stimmeStatus("„" + (b.text || "") + "“ kenne ich nicht. Sag „Hilfe“.");
    }
  }
  function hoerenPause() { clearTimeout(STIMME.wache); var r = STIMME.rec; STIMME.rec = null; if (r) { r.onresult = r.onend = r.onerror = null; try { r.abort(); } catch (e) { /* egal */ } } }
  function hoerenAus(text) { STIMME.hoert = false; hoerenPause(); stimmeStatus(text || ""); }
  function hoerenStart() {
    if (!HOEREN || !STIMME.hoert || !UI.cook || STIMME.redet || STIMME.rec || document.hidden) return;
    var r = STIMME.rec = new HOEREN(), neu = function (ms) { if (STIMME.rec !== r) return; STIMME.rec = null; clearTimeout(STIMME.wache); if (STIMME.hoert) setTimeout(hoerenStart, ms); };
    r.lang = "de-DE"; r.continuous = false; r.interimResults = false; r.maxAlternatives = 3;
    r.onresult = function (ev) {
      STIMME.fehler = 0; var e = ev.results[ev.results.length - 1], b = null; for (var i = 0; i < e.length && !b; i++) b = StimmeKern.befehl(e[i].transcript);
      if (b) { stimmeStatus("Verstanden: " + e[0].transcript.trim().slice(0, 60)); stimmeBefehl(b); }
    };
    r.onerror = function (ev) {
      if (/not-allowed|service-not-allowed/.test(ev.error)) { STIMME.gehtNicht = ev.error === "service-not-allowed"; hoerenAus(STIMME.gehtNicht ? "Zuhören geht hier nicht. Nutze die Knöpfe." : "Das Mikrofon ist nicht erlaubt. Nutze die Knöpfe."); return; }
      if (ev.error !== "no-speech" && ev.error !== "aborted" && ++STIMME.fehler >= 4) hoerenAus("Zuhören klappt gerade nicht. Nutze die Knöpfe.");
    };
    r.onend = function () { neu(300); };
    STIMME.wache = setTimeout(function () { if (STIMME.rec !== r) return; r.onresult = r.onend = r.onerror = null; try { r.abort(); } catch (e) { /* egal */ } neu(400); }, 20000); // iOS hört manchmal ohne Meldung auf
    try { r.start(); } catch (e) { STIMME.fehler++; if (STIMME.fehler >= 4) hoerenAus("Zuhören klappt gerade nicht. Nutze die Knöpfe."); else neu(800); }
  }
  function stimmeStatus(t) { STIMME.status = t || ""; if (t !== "Das verstehe ich:") STIMME.hilfe = false; stimmeZeigen(); }
  var STIMME_KNOEPFE = [["nochmal", "Nochmal"], ["zutaten", "Was brauche ich?"], ["danach", "Was kommt danach?"], ["timer", "Timer"], ["hilfe", "Was kann ich sagen?"]];
  var STIMME_HILFE = [["Weiter · Zurück · Nochmal", "durch die Schritte"], ["Schritt 3 · Von vorne", "springen"], ["Was brauche ich? · Alle Zutaten", "Zutaten"], ["Wie viel Salz?", "eine Menge"], ["Was kommt danach?", "Vorschau"], ["Timer 10 Minuten · Wie lange noch? · Timer stopp", "Zeit"], ["Wie viel Grad?", "Ofen"], ["Langsamer · Schneller · Stopp", "Vorlesen"], ["Mikrofon aus · Kochmodus beenden", "Schluss"]];
  function stimmeZeigen() {
    var B = $("#stimme"); if (!B) return; var an = STIMME.liest || STIMME.hoert;
    B.innerHTML = (STIMME.frage ? '<div class="note info"><b>Darf Kombüse zuhören?</b><span>Dein Gerät wandelt Gesprochenes in Text um. Dabei kann der Ton an Apple oder Google gehen. Kombüse speichert nichts davon und hört nur im Kochmodus zu.</span><div class="btnrow"><button class="btn accent" data-a="stimme-ja">Zuhören</button><button class="btn soft" data-a="stimme-nein">Nein</button></div></div>' : '') +
      (STIMME.hilfe ? '<div class="stimmehilfe">' + STIMME_HILFE.map(function (x) { return '<p><b>' + esc(x[0]) + '</b> <span class="muted">' + esc(x[1]) + '</span></p>'; }).join("") + '</div>' : '') +
      (STIMME.status || STIMME.hoert ? '<p class="stimmestatus small" role="status">' + esc(STIMME.status || "Ich höre zu. Sag „Weiter“ oder „Hilfe“.") + '</p>' : '') +
      '<div class="stimmeleiste">' + (SPRECHEN ? '<button class="chip' + (STIMME.liest ? ' on' : '') + '" data-a="stimme-lesen" aria-pressed="' + STIMME.liest + '">' + ic("laut") + 'Vorlesen</button>' : '') +
      (HOEREN && !STIMME.gehtNicht ? '<button class="chip' + (STIMME.hoert ? ' on' : '') + '" data-a="stimme-hoeren" aria-pressed="' + STIMME.hoert + '">' + ic("mikro") + (STIMME.hoert ? 'Hört zu' : 'Zuhören') + '</button>' : '') +
      (an ? STIMME_KNOEPFE.map(function (k) { return '<button class="chip" data-a="stimme-befehl" data-k="' + k[0] + '">' + k[1] + '</button>'; }).join("") : '') + '</div>';
  }
  function stimmeSchritt() { stimmeZeigen(); if (STIMME.liest && UI.cook && STIMME.schritt !== UI.cook.step) schrittVorlesen(); }
  function stimmeAlles() { stimmeStill(); STIMME.hoert = STIMME.frage = STIMME.hilfe = false; hoerenPause(); STIMME.status = ""; STIMME.schritt = -1; }
  function stimmeKlick(a, el) {
    if (a === "stimme-lesen") { STIMME.liest = S.prefs.vorlesen = !STIMME.liest; save("prefs"); if (STIMME.liest) schrittVorlesen(); else stimmeStill(); stimmeStatus(""); }
    else if (a === "stimme-hoeren") { if (STIMME.hoert) hoerenAus(""); else if (!S.meta.mikroOk) { STIMME.frage = !STIMME.frage; stimmeZeigen(); } else { STIMME.hoert = true; STIMME.fehler = 0; stimmeStatus(""); hoerenStart(); } }
    else if (a === "stimme-ja") { S.meta.mikroOk = Date.now(); save("meta"); STIMME.frage = false; STIMME.hoert = true; STIMME.fehler = 0; stimmeStatus(""); hoerenStart(); }
    else if (a === "stimme-nein") { STIMME.frage = false; stimmeZeigen(); }
    else stimmeBefehl({ art: el.dataset.k });
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) { stimmeStill(); hoerenPause(); } else if (UI.cook || UI.laden) { wachAn(); if (STIMME.hoert) hoerenStart(); } });
  // Bildschirm anlassen (Kochmodus, Laden-Modus); das iPhone vergisst es, sobald die App in den Hintergrund geht
  function wachAn() { try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { if (UI.cook || UI.laden) wakeLock = w; else w.release(); }, function () {}); } catch (x) { /* optional */ } }
  function wachAus() { try { if (wakeLock) wakeLock.release(); } catch (x) { /* egal */ } wakeLock = null; }
