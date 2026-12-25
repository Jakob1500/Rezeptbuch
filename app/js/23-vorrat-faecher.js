  // ------------------------------------------------------------------ Fächer im Vorrat (Jakob, 24.12.2026): oben was eilt, darunter die Orte
  var ORTE = [["kuehl", "Kühlschrank"], ["obst", "Obst und Gemüse"], ["brot", "Brotkasten"], ["schrank", "Schrank"], ["frost", "Gefrierfach"], ["gewuerz", "Gewürze und Öle"], ["getraenk", "Getränke"], ["snack", "Süßes und Snacks"], ["haushalt", "Putzmittel und Drogerie"]];
  var GANG_ORT = { "Obst & Gemüse": "obst", "Kühlregal": "kuehl", "Fleisch & Fisch": "kuehl", "Brot & Backwaren": "brot", "Trockenware & Konserven": "schrank", "Gewürze, Öle & Saucen": "gewuerz", "Tiefkühl": "frost", "Getränke": "getraenk", "Süßes & Snacks": "snack", "Drogerie & Haushalt": "haushalt" };
  var ORTBILD = { kuehl: '<rect x="11" y="3" width="26" height="40" rx="6" style="fill:var(--accent)"/><path d="M11 17h26" style="stroke:var(--surface)" stroke-width="2"/><path d="M16.5 9v4M16.5 22v7" style="stroke:var(--brand-soft)" stroke-width="3" stroke-linecap="round"/><path d="M16 45h4M28 45h4" stroke="#7A5236" stroke-width="3" stroke-linecap="round"/>',
    obst: '<circle cx="16" cy="18" r="8" fill="#C4472B"/><circle cx="31" cy="17" r="9" fill="#6E8F4E"/><path d="M31 9c0-3 2-5 5-5" stroke="#7A5236" stroke-width="2.5" fill="none" stroke-linecap="round"/><rect x="4" y="22" width="40" height="22" rx="4" fill="#E0A06A"/><path d="M4 33h40M13 22v22M35 22v22" stroke="#A9531B" stroke-width="2.5"/>',
    brot: '<path d="M6 21c0-7 5-11 18-11s18 4 18 11c0 3-1.5 5-3 6v11a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V27c-1.5-1-3-3-3-6z" fill="#C98343"/><path d="M10 21c0-5 4-7.5 14-7.500S38 16 38 21c0 2-1 3.5-2.5 4.500V37a2 2 0 0 1-2 2h-19a2 2 0 0 1-2-2V25.500C11 24.5 10 23 10 21z" fill="#F0C98F"/><path d="M19 22v6M24 20v6M29 22v6" stroke="#C98343" stroke-width="2.5" stroke-linecap="round"/>',
    schrank: '<rect x="4" y="4" width="40" height="40" rx="6" fill="#E0A06A"/><rect x="8" y="8" width="32" height="14" rx="2" fill="#7A3C12"/><rect x="8" y="26" width="32" height="14" rx="2" fill="#7A3C12"/><rect x="12" y="12" width="7" height="10" rx="1.5" fill="#F3D3B4"/><rect x="22" y="14" width="6" height="8" rx="1.5" fill="#6E8F4E"/><rect x="31" y="11" width="6" height="11" rx="1.5" fill="#F5E9D8"/><rect x="12" y="31" width="11" height="9" rx="1.5" fill="#F5E9D8"/><rect x="28" y="29" width="8" height="11" rx="1.5" fill="#D9772F"/>',
    frost: '<rect x="5" y="9" width="38" height="32" rx="6" fill="#8FB6C6"/><rect x="5" y="9" width="38" height="9" rx="4.5" fill="#4F7F93"/><path d="M24 22v16M17 26l14 8M31 26l-14 8" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M11 44h4M33 44h4" stroke="#4F7F93" stroke-width="3" stroke-linecap="round"/>',
    gewuerz: '<rect x="6" y="16" width="16" height="28" rx="4" fill="#F5E9D8" stroke="#E0A06A" stroke-width="2"/><path d="M7 28h14v12a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3z" fill="#D9772F"/><rect x="7" y="8" width="14" height="8" rx="2.5" fill="#7A5236"/><rect x="27" y="20" width="15" height="24" rx="4" fill="#F5E9D8" stroke="#E0A06A" stroke-width="2"/><path d="M28 32h13v8a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3z" fill="#6E8F4E"/><rect x="28" y="12" width="13" height="8" rx="2.5" fill="#7A5236"/>',
    getraenk: '<path d="M13 3h8v8c0 3 4 5 4 10v19a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4V21c0-5 4-7 4-10z" fill="#6E8F4E"/><rect x="12.5" y="2" width="9" height="5" rx="1.5" fill="#7A5236"/><rect x="9" y="25" width="16" height="10" fill="#F5E9D8"/><path d="M29 23h14l-2 19a2.5 2.5 0 0 1-2.5 2h-5a2.5 2.5 0 0 1-2.5-2z" fill="#DCE8EC"/><path d="M29.8 30h12.400l-1.3 11.500a2.5 2.5 0 0 1-2.5 2.500h-5a2.5 2.5 0 0 1-2.5-2.500z" fill="#E3A03C"/>',
    snack: '<rect x="8" y="3" width="32" height="30" rx="3" fill="#7A3C12"/><path d="M8 13h32M8 23h32M18.7 3v30M29.3 3v30" stroke="#A56236" stroke-width="2"/><path d="M6 24l5 3 4.5-3 4.5 3 4-3 4 3 4.5-3 4.5 3 5-3v18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#C4472B"/><rect x="13" y="32" width="22" height="7" rx="2" fill="#F5E9D8"/>',
    haushalt: '<path d="M15 4h15a3 3 0 0 1 3 3v3h-8v5h-9V9h-1z" fill="#C4472B"/><path d="M33 7h5" stroke="#C4472B" stroke-width="3" stroke-linecap="round"/><path d="M25 12c1 3 4 4 5 7" stroke="#C4472B" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M16 15h9c0 5 7 6 7 13v13a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V28c0-6 6-8 6-13z" fill="#8FB6C6"/><rect x="10" y="29" width="22" height="9" fill="#F5E9D8"/><path d="M41 15v4M41 24v.200M44 20h.2" stroke="#8FB6C6" stroke-width="2.5" stroke-linecap="round"/>',
    kiste: '<path d="M5 17h38v23a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="#C98343"/><path d="M9 6h30l4 11H5z" fill="#E0A06A"/><path d="M24 6v11" stroke="#C98343" stroke-width="2"/><rect x="17" y="25" width="14" height="5" rx="2.5" fill="#7A3C12"/>',
    weg: '<rect x="11" y="13" width="26" height="31" rx="7" fill="none" stroke="#A39A90" stroke-width="2.5" stroke-dasharray="5 4"/><rect x="14" y="5" width="20" height="8" rx="3" fill="#B9B1A5"/>' };
  function ortBild(o) { return '<svg class="ortbild" viewBox="0 0 48 48" aria-hidden="true">' + (ORTBILD[o] || ORTBILD.kiste) + '</svg>'; }
  function ortName(o) { var x = ORTE.filter(function (y) { return y[0] === o; })[0]; return x ? x[1] : o === "weg" ? "Nicht zu Hause" : o; } // eigene Orte heißen wie ihr Schlüssel
  function ortVon(k, gang) { return (S.prefs.orte || {})[k] || (gang === "Getränke" && /(milch|drink)$/.test(k) ? "kuehl" : GANG_ORT[gang]) || "schrank"; }
  function eigeneOrte() { var o = {}; Object.keys(S.prefs.orte || {}).forEach(function (k) { var n = S.prefs.orte[k]; if (!ORTE.some(function (x) { return x[0] === n; })) o[n] = 1; }); return Object.keys(o).sort(function (a, b) { return a.localeCompare(b, "de"); }); }
  function ortHalt() { Object.keys(S.prefs.orte || {}).forEach(function (k) { var e = S.pantry[k]; if (e && S.prefs.orte[k] === "frost" && e.g != null && !e.halt) e.halt = 180; }); } // Eingefrorenes hält länger
  function ortSetzen(k, o) {
    var e = S.pantry[k], alt = ortVon(k, gangFuer(V.anzeige(k, e && e.name), e && e.gang)); S.prefs.orte = S.prefs.orte || {}; if (o === alt) { closeSheet(); return; }
    var vorO = S.prefs.orte[k], vorE = e ? JSON.parse(JSON.stringify(e)) : null; S.prefs.orte[k] = o;
    if (e && alt === "frost" && e.halt) { delete e.halt; e.kauf = Date.now(); } // aufgetaut: Haltbarkeit zählt ab heute
    ortHalt(); save("prefs"); save("pantry"); closeSheet(); render();
    toastZurueck(V.anzeige(k, e && e.name) + " → " + ortName(o), function () { if (vorO) S.prefs.orte[k] = vorO; else delete S.prefs.orte[k]; if (vorE) S.pantry[k] = vorE; save("prefs"); save("pantry"); });
  }
  function ortSheet(k) {
    var e = S.pantry[k], n = V.anzeige(k, e && e.name), akt = ortVon(k, gangFuer(n, e && e.gang)), l = ORTE.map(function (x) { return x[0]; }).concat(eigeneOrte()); ["Keller", "Speisekammer"].forEach(function (x) { if (l.indexOf(x) === -1) l.push(x); });
    UI.ortK = k; sheet('<h2>Wo liegt das?</h2><p class="small muted">' + esc(n) + ' – die App merkt sich den Ort.</p><div class="wrapchips">' + l.map(function (o) { return '<button class="chip' + (o === akt ? ' on' : '') + '" aria-pressed="' + (o === akt) + '" data-a="ort-setzen" data-o="' + esc(o) + '">' + esc(ortName(o)) + '</button>'; }).join("") + '</div>' +
      '<div class="addrow"><div class="feld"><button class="plus" data-a="ort-neu" aria-label="Ort anlegen">' + ic("plus") + '</button><input id="ort-q" maxlength="24" placeholder="Anderer Ort" autocomplete="off" enterkeyhint="done" aria-label="Anderer Ort"></div></div><button class="btn soft" data-a="close-sheet">Schließen</button>');
  }
  function ortNeu() { var el = $("#ort-q"), n = el ? el.value.replace(/\s+/g, " ").trim().slice(0, 24) : ""; if (n.length < 2) { if (el) el.focus(); return; } var da = ORTE.filter(function (x) { return x[1].toLowerCase() === n.toLowerCase(); })[0]; if (n.toLowerCase() === "nicht zu hause" || n === "weg") return; ortSetzen(UI.ortK, da ? da[0] : eigeneOrte().filter(function (x) { return x.toLowerCase() === n.toLowerCase(); })[0] || n); }
  // Lange drücken auf eine Zutat im Fach: Ort ändern
  (function () {
    var tm = null, lang = false, x0 = 0, y0 = 0, weg = function () { clearTimeout(tm); tm = null; };
    document.addEventListener("pointerdown", function (ev) { var z = ev.target.closest && ev.target.closest("[data-ort],[data-gang]"); weg(); lang = false; if (!z) return; x0 = ev.clientX; y0 = ev.clientY; tm = setTimeout(function () { lang = true; try { if (navigator.vibrate) navigator.vibrate(20); } catch (e) { /* egal */ } if (z.dataset.gang) gangSheet(z.dataset.gang, z.dataset.n); else ortSheet(z.dataset.ort); }, 550); });
    document.addEventListener("pointermove", function (ev) { if (tm && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) > 12) weg(); });
    ["pointerup", "pointercancel", "scroll"].forEach(function (t) { document.addEventListener(t, function () { weg(); if (lang) setTimeout(function () { lang = false; }, 450); }, true); });
    document.addEventListener("click", function (ev) { if (lang) { lang = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
    document.addEventListener("contextmenu", function (ev) { if (ev.target.closest && ev.target.closest("[data-ort]")) ev.preventDefault(); });
  })();
  function vorratListe() {
    var jetzt = Date.now(), std = K.standardVorrat(), l = [], keys = {}; ortHalt();
    Object.keys(S.pantry).concat(Object.keys(std).filter(function (k) { return !S.pantry[k]; })).forEach(function (k) {
      if (keys[k]) return; keys[k] = 1; var e = S.pantry[k], st = e ? V.stufe(e, k, jetzt) : std[k].have ? "da" : "leer", name = V.anzeige(k, e && e.name), gang = gangFuer(name, e && e.gang);
      l.push({ k: k, st: st, name: name, ort: ortVon(k, gang), noch: e && e.g != null && e.kauf && st !== "leer" ? Math.ceil((e.halt || V.haltbar(k, e.gang)) - (jetzt - e.kauf) / 864e5) : null });
    });
    return l.sort(function (a, b) { return a.name.localeCompare(b.name, "de"); });
  }
  function baldListe(l) { return l.filter(function (x) { return x.noch != null && x.noch <= 3; }).sort(function (a, b) { return a.noch - b.noch; }); }
  function vorratGruppe(l) { return dz("vor") === "schilder" ? '<div class="schilder">' + l.map(vorratSchild).join("") + '</div>' : '<div class="group">' + l.map(vorratZeile).join("") + '</div>'; }
  function viewVorrat() {
    var l = vorratListe(), da = l.filter(function (x) { return x.st !== "leer"; }), leer = l.filter(function (x) { return x.st === "leer"; }), zahl = function (n, o) { return n + (o === "haushalt" || o === "alles" ? " Artikel" : n === 1 ? " Zutat" : " Zutaten"); };
    var weg = verschobenListe().filter(function (v) { return leer.some(function (x) { return x.k === v.k; }); }), reihe = ORTE.map(function (x) { return x[0]; }).concat(eigeneOrte());
    if (UI.ort) {
      var f = (UI.ort === "weg" ? leer : da.filter(function (x) { return x.ort === UI.ort; }));
      return '<header class="topbar"><button class="iconbtn" data-a="ort-zu" aria-label="Zurück zum Vorrat">' + ic("back") + '</button></header><section class="fachkopf">' + ortBild(UI.ort) + '<div><h1>' + esc(ortName(UI.ort)) + '</h1><p class="muted" style="margin:4px 0 0">' + zahl(f.length, UI.ort) + '</p></div></section>' +
        (UI.ort === "weg" && weg.length ? '<section class="sec"><div class="sec-head"><h2>Gerade verschoben</h2></div>' + '<div class="group">' + weg.map(function (v) { return '<div class="row"><span class="main"><span>' + esc(V.anzeige(v.k, v.e && v.e.name)) + '</span><span class="sub">' + (v.w === "koch" ? "beim Kochen aufgebraucht" : "auf „leer“ gesetzt") + '</span></span><button class="btn soft" style="width:auto;flex:none;min-height:44px;padding:0 14px;font-size:.95rem" data-a="verschoben-zurueck" data-k="' + esc(v.k) + '" aria-label="' + esc(V.anzeige(v.k, v.e && v.e.name)) + ' zurückholen">Zurückholen</button></div>'; }).join("") + '</div>' + '</section>' : '') +
        (UI.ort === "weg" ? reihe.map(function (o) { var g = f.filter(function (x) { return x.ort === o; }); return g.length ? '<section class="sec"><div class="sec-head"><h2>' + esc(ortName(o)) + '</h2></div>' + vorratGruppe(g) + '</section>' : ''; }).join("") : f.length ? vorratGruppe(f) : '<div class="group empty"><p class="muted">Hier liegt gerade nichts.</p></div>') +
        (f.length ? '<p class="foot">Lange drücken, um den Ort zu ändern.</p>' : '');
    }
    var bald = baldListe(da).slice(0, 4), wenig = da.filter(function (x) { return x.st === "wenig" && bald.indexOf(x) === -1; }), kocht = sichtbare(entries()).filter(function (e) { var m = missingOf(e.recipe); return m.total >= 3 && !m.missing; }).length;
    var bon = fnAn("bon"), bar = fnAn("barcode"), kam = '';
    if (bon && bar) kam = '<button class="iconbtn kamera" data-a="vorrat-kamera" aria-label="Kassenbon oder Barcode" aria-expanded="' + !!UI.vkam + '">' + ic("camera") + '</button>';
    else if (bon || bar) kam = '<button class="iconbtn kamera" data-a="' + (bon ? 'bon' : 'barcode') + '" aria-label="' + (bon ? 'Kassenbon fotografieren' : 'Barcode scannen') + '">' + ic("camera") + '</button>';
    return '<header class="topbar"><h1>Vorrat</h1></header><p class="hello">' + (kocht ? 'Reicht für ' + kocht + ' deiner Rezepte' : zahl(da.length, "alles") + ' zu Hause') + '</p>' + guide("vorrat") + vermutetKarte() + monatsKarte() +
      '<div class="addrow"><div class="feld"><button class="plus" data-a="vorrat-add" aria-label="In den Vorrat">' + ic("plus") + '</button><input id="vorrat-q" placeholder="Was hast du da?" autocomplete="off" enterkeyhint="done" aria-label="Was hast du da? Zum Beispiel Reis 1 kg"></div>' + kam + '</div>' +
      (bon && bar && UI.vkam ? '<div class="btnrow"><button class="btn soft" data-a="bon">Kassenbon</button><button class="btn soft" data-a="barcode">Barcode</button></div>' : '') +
      (bald.length ? '<section class="bald"><div class="sec-head"><h2>Bald aufbrauchen</h2><button class="link" data-a="bald-rezept">Rezept finden</button></div>' + bald.map(vorratZeile).join("") + '</section>' : '') +
      (wenig.length ? '<section class="sec"><div class="sec-head"><h2>Geht zur Neige</h2></div><div class="schilder">' + (UI.neigeMehr ? wenig : wenig.slice(0, 8)).map(vorratSchild).join("") + (wenig.length > 8 && !UI.neigeMehr ? '<button class="schild" data-a="neige-mehr">+ ' + (wenig.length - 8) + ' weitere</button>' : '') + '</div></section>' : '') +
      '<div class="faecher">' + reihe.map(function (o) { var n = da.filter(function (x) { return x.ort === o; }).length; return n ? fachKachel(o, zahl(n, o)) : ''; }).join("") + (leer.length ? fachKachel("weg", weg.length ? weg.length + " gerade verschoben" : zahl(leer.length)) : '') + '</div>';
  }
  function fachKachel(o, sub) { return '<button class="fach" data-a="ort-auf" data-k="' + esc(o) + '">' + ortBild(o) + '<span><b>' + esc(ortName(o)) + '</b><span class="sub">' + esc(sub) + '</span></span></button>'; }
  // Einmal im Monat (Idee Jakob, 23.12.): höchstens fünf Zutaten, die am längsten nicht bestätigt wurden – Gewürze und Öle zuerst
  function monatsKarte() {
    if (!fnAn("vorrat")) return "";
    if (!UI.frage) { UI.frage = V.monatsfrage(S.pantry, K.standardVorrat(), S.meta.vorratFrage); UI.frageOk = {}; if (UI.frageTest && !UI.frage.length) UI.frageTest = false; }
    if (!UI.frage.length) return "";
    return '<section class="note info monat" aria-label="Vorrats-Check"><b>Kurzer Vorrats-Check</b><span>Einmal im Monat: Was ist davon noch da?</span>' + UI.frage.map(function (k) {
      return '<div class="frage"><span>' + esc(V.anzeige(k, (S.pantry[k] || {}).name)) + '</span><div class="seg" role="group" aria-label="' + esc(V.anzeige(k)) + '">' + ["da", "wenig", "leer"].map(function (v) { return '<button data-a="frage-setzen" data-k="' + esc(k) + '" data-v="' + v + '" aria-pressed="' + ((UI.frageOk || {})[k] === v) + '">' + v + '</button>'; }).join("") + '</div></div>'; }).join("") +
      '<button class="btn soft" data-a="frage-zu">Fertig</button></section>';
  }
  function frageZu(msg) { S.meta.vorratFrage = Date.now(); save("meta"); UI.frage = []; UI.frageTest = false; render(); if (msg) toast(msg); }

