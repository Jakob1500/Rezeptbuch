  // ------------------------------------------------------------------ Meine Läden: einmal in der Nähe suchen und antippen, statt sich in jedem Laden einzeln zu merken (Jakob, 26.12.2026)
  // Gesucht wird im mitgelieferten Verzeichnis (laeden-de.json) auf dem Gerät. Weder Standort noch Postleitzahl werden verschickt. Die Ketten braucht später auch das Sparen.
  var LAEDEN_DE = null, NAH = { stand: "", liste: null, plz: "", mehr: false, wo: "", name: "", treffer: [] };
  function laedenHolen(ok, schade) {
    if (LAEDEN_DE) { ok(LAEDEN_DE); return; }
    fetch("laeden-de.json").then(function (r) { if (!r.ok) throw r; return r.json(); }).then(function (j) { LAEDEN_DE = LaedenKern.lesen(j); if (!LAEDEN_DE.length) throw 0; ok(LAEDEN_DE); }).catch(function () { LAEDEN_DE = null; schade(); });
  }
  function ladenGleich(x) { return laeden().filter(function (l) { return l.kette && l.kette !== "klein" ? l.kette === x.kette && LaedenKern.meter(l, x) < 60 : LaedenKern.meter(l, x) < 60 && l.name === x.name; })[0] || null; }
  function ladenName(l) { return l.name + (l.strasse ? ", " + l.strasse : ""); }
  function nahSuchen(plz) {
    NAH.stand = "sucht"; NAH.liste = null; NAH.mehr = false; NAH.name = ""; nahZeigen();
    var netz = function () { NAH.stand = "netz"; nahZeigen(); };
    var fertig = function (A, p, wo) { NAH.ort = p; NAH.wo = wo; NAH.liste = {}; var n = 0; NAH_ARTEN.forEach(function (a) { n += (NAH.liste[a[0]] = LaedenKern.nahe(A.filter(function (l) { return LaedenKern.art(l) === a[0]; }), p, { jeKette: a[4], umkreis: a[3], hoechstens: 20 })).length; }); NAH.stand = n ? "da" : "leer"; nahZeigen(); };
    if (plz) { laedenHolen(function (A) { var m = LaedenKern.mitte(A, plz); if (m) fertig(A, m, "plz"); else { NAH.stand = "plz"; nahZeigen(); } }, netz); return; }
    standort(function (p) { laedenHolen(function (A) { fertig(A, p, "gps"); }, netz); }, function (c) { NAH.stand = c === 1 ? "nein" : "ort"; nahZeigen(); });
  }
  var NAH_TEXT = { nein: "Der Standort ist nicht erlaubt. Gib stattdessen deine Postleitzahl ein.", ort: "Der Standort wurde nicht gefunden. Versuch es noch einmal oder gib deine Postleitzahl ein.", netz: "Das Verzeichnis lädt gerade nicht. Prüfe dein Internet und versuch es noch einmal.", plz: "Zu dieser Postleitzahl ist kein Laden bekannt. Stimmt sie?", leer: "Hier ist im Umkreis von 15 km kein Laden bekannt." };
  var NAH_ARTEN = [["markt", "", 6, 15000, 3], ["klein", "Kleine Märkte und Feinkost", 4, 15000, 0], ["gross", "Großmärkte", 2, 40000, 1], ["drogerie", "Drogerien", 2, 15000, 1]]; // Art, Überschrift, wie viele zuerst, Umkreis, je Kette
  function nahZeile(x) {
    var an = ladenGleich(x.l); return '<button class="row" role="checkbox" aria-checked="' + !!an + '" data-a="laden-waehlen" data-k="' + NAH.treffer.push(x.l) + '"><span class="main"><span class="title">' + esc(x.l.name) + '</span><span class="sub">' + [esc(x.l.strasse), x.m === null || x.m > 60000 ? esc(x.l.plz) : (NAH.wo === "plz" ? 'etwa ' : '') + LaedenKern.weit(x.m)].filter(Boolean).join(" · ") + '</span></span><span class="check">' + ic("check") + '</span></button>'; }
  function nahListe() {
    NAH.treffer = []; if (NAH.name && LAEDEN_DE) { var t = LaedenKern.suche(LAEDEN_DE, NAH.name, NAH.ort, 12); return t.length ? '<div class="group">' + t.map(nahZeile).join("") + '</div>' : '<p class="small" role="status">„' + esc(NAH.name) + '“ steht nicht im Verzeichnis. Wenn du das nächste Mal dort bist, kannst du dir den Laden selbst merken.</p>'; }
    if (NAH.stand !== "da") return ""; var rest = false;
    var h = NAH_ARTEN.map(function (a) { var l = NAH.liste[a[0]], n = NAH.mehr ? 20 : a[2]; if (l.length > n && !NAH.mehr) rest = true; return l.length ? (a[1] ? '<div class="sec-head"><h2>' + a[1] + '</h2></div>' : '') + '<div class="group">' + l.slice(0, n).map(nahZeile).join("") + '</div>' : ''; }).join("");
    return h + (rest ? '<button class="btn soft" data-a="laden-mehr">Weitere Läden zeigen</button>' : ''); }
  function nahInhalt() {
    var liste = nahListe(), fremd = laeden().filter(function (g) { return !NAH.treffer.some(function (x) { return ladenGleich(x) === g; }); });
    return '<div class="note info nahprivat"><b>Dein Standort bleibt bei dir</b>' + (NAH.stand === "da" ? '<span>Er wird nicht gespeichert und nicht verschickt.</span>' : '<ul><li>Er wird nicht gespeichert und nicht verschickt. Die Suche läuft auf deinem iPhone.</li><li>Gemerkt werden nur die Läden, die du antippst, und wie oft du dort warst. Das steht nur auf diesem iPhone.</li><li>Es gibt keinen Verlauf, wann du wo warst. Niemand kann das nachverfolgen, auch wir nicht.</li></ul>') + '</div>' + (NAH.stand === "da" ? '' : '<button class="btn soft" data-a="laden-suchen"' + (NAH.stand === "sucht" ? ' disabled' : '') + '>' + ic("home") + (NAH.stand === "sucht" ? 'Läden werden gesucht …' : 'Läden in meiner Nähe') + '</button>' + (NAH.stand === "sucht" ? dornLade("laeden", 4000) : '')) +
      '<div class="addrow"><input class="input" id="laden-plz" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" enterkeyhint="search" aria-label="Postleitzahl oder Name des Ladens" placeholder="PLZ oder Name" value="' + esc(NAH.plz) + '"><button class="btn soft" data-a="laden-plz">Suchen</button></div>' +
      (NAH.name && NAH.stand === "da" ? '<button class="btn soft" data-a="laden-alle">Alle Läden in der Nähe zeigen</button>' : '') +
      (NAH_TEXT[NAH.stand] && !NAH.name ? '<p class="small" role="status">' + NAH_TEXT[NAH.stand] + '</p>' : '') + liste +
      (fremd.length ? '<div class="sec-head"><h2>Schon gemerkt</h2></div><div class="wrapchips">' + fremd.map(function (g) { return '<span class="chip on">' + esc(ladenName(g)) + '</span>'; }).join("") + '</div>' : '') +
      '<p class="small muted">Ohne Standort geht es auch: Gib einfach die Postleitzahl ein. Das Verzeichnis ist nicht vollständig.</p>';
  }
  function nahBlock() { return '<div id="nah">' + nahInhalt() + '</div>'; }
  function nahZeigen() { var b = $("#nah"); if (!b) return; var f = document.activeElement && document.activeElement.id === "laden-plz"; b.innerHTML = nahInhalt(); if (f && $("#laden-plz")) try { $("#laden-plz").focus({ preventScroll: true }); } catch (e) { /* egal */ } var w = $("#nah-weiter"); if (w) w.textContent = laeden().length ? "Fertig" : "Schließen"; }
  function ladenFinden() {
    if (NAH.stand !== "da") NAH.stand = "";
    sheet('<h2>Wo kaufst du ein?</h2><p class="small muted">Tippe die Läden an, in die du öfter gehst. Die App erkennt sie danach vor Ort.</p>' + nahBlock() + '<button class="btn soft" data-a="laden-selbst">Mein Laden ist nicht dabei</button><button class="btn accent" id="nah-weiter" data-a="laden-weiter">' + (laeden().length ? 'Fertig' : 'Schließen') + '</button>');
  }
  function ladenWaehlen(i) {
    var x = NAH.treffer[i - 1]; if (!x) return; var da = ladenGleich(x);
    if (da) S.meta.laeden = laeden().filter(function (l) { return l !== da; });
    else { if (laeden().length >= 12) { toast("Mehr als zwölf Läden merkt sich die App nicht"); return; } S.meta.laeden = laeden().concat([{ id: neueId(), name: x.name, kette: x.kette, strasse: x.strasse, lat: x.lat, lon: x.lon }]); if (NAH.wo === "gps") S.meta.ladenOrt = true; }
    save("meta"); if (UI.laden) UI.laden.ort = ladenBei(NAH.ort && NAH.wo === "gps" ? NAH.ort : { lat: 0, lon: 0 }); nahZeigen();
  }
  // Wie oft war man dort? Höchstens einmal je drei Stunden. Nur die Anzahl wird gespeichert, nie Datum oder Uhrzeit: Es soll keinen Verlauf geben, wer wann wo war. Der häufigste Laden steht oben, später beginnt das Sparen dort.
  var LADEN_WAR = {};
  function ladenBesuch(l) { if (!l || Date.now() - (LADEN_WAR[l.id] || 0) < LADEN_PAUSE) return; LADEN_WAR[l.id] = Date.now(); l.n = (+l.n || 0) + 1; save("meta"); }
  function laedenOft() { return laeden().slice().sort(function (a, b) { return (b.n || 0) - (a.n || 0); }); }
  document.addEventListener("input", function (ev) { if (ev.target.id === "laden-plz") NAH.plz = ev.target.value.slice(0, 40); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && ev.target.id === "laden-plz") { ev.preventDefault(); ladenKlick("laden-plz", ev.target); } });
  function nahKlick(a, el) {
    if (a === "laden-finden") ladenFinden();
    else if (a === "laden-suchen") nahSuchen();
    else if (a === "laden-plz") { var q = NAH.plz.trim(); if (/^\d{5}$/.test(q)) nahSuchen(q); else if (/^\d*$/.test(q) || q.length < 2) toast("Gib fünf Ziffern oder einen Namen ein"); else laedenHolen(function () { NAH.name = q; nahZeigen(); }, function () { NAH.stand = "netz"; nahZeigen(); }); }
    else if (a === "laden-alle") { NAH.name = NAH.plz = ""; nahZeigen(); }
    else if (a === "laden-mehr") { NAH.mehr = true; nahZeigen(); }
    else if (a === "laden-waehlen") ladenWaehlen(+el.dataset.k);
    else return false; return true;
  }
