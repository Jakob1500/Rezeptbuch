  // ------------------------------------------------------------------ Anleitungen beim ersten Gebrauch
  var GUIDES = {
    start: { t: "Kombüse", s: [
      ["book", "Hier sammelst du Rezepte aus Instagram. Alles bleibt auf deinem iPhone.", "Willkommen in der Kombüse"],
      ["share", "Auf Instagram bei einem Rezept auf Teilen tippen und „In die Kombüse“ wählen. Den Kurzbefehl dafür richtest du einmal über das + unten rechts ein.", "Rezepte speichern"],
      ["sparkle", "Zutaten, Schritte, Zeit, Nährwerte und ob es vegan ist. Englische Rezepte übersetzt die App auf Deutsch – ohne Internet.", "Den Rest erkennt die App"],
      ["bag", "Portionen umrechnen, im Kochmodus mit Timer kochen und nur das einkaufen, was dir noch fehlt.", "Kochen und Einkaufen"],
      ["info", "Stimmt etwas nicht, tippe im Rezept auf „Problem melden“. Gesammelt schickst du alles über „An Jakob schicken“.", "Hilf beim Testen"]] },
    naehrwert: { t: "Nährwerte zuordnen", s: [["search", "Such das Lebensmittel in der amtlichen Datenbank (BLS) und tippe auf den passenden Eintrag."], ["edit", "Findest du nichts, trag die Werte von der Verpackung selbst ein. Die App prüft, ob sie stimmen können."], ["check", "Die Zuordnung gilt danach für alle deine Rezepte."]] },
    rezepte: { t: "So funktioniert dein Rezeptbuch", s: [["share", "Auf Instagram bei einem Rezept auf Teilen tippen und „In die Kombüse“ wählen."], ["sparkle", "Die App erkennt Zutaten, Schritte, Zeit und Labels von selbst."], ["search", "Hier findest du alles wieder: suchen oder nach Labels filtern."]] },
    einkauf: { t: "Einkaufsliste", s: [["tap", "Auf eine Zutat tippen kopiert sie, zum Beispiel für eine Liefer-App."], ["check", "Kreis antippen = eingekauft. Die Zutat liegt dann in deinem Vorrat."], ["home", "„Wohl leer“ heißt: Der Vorrat reicht vermutlich nicht. Ist noch etwas da, wische nach links."], ["edit", "Zutat lange drücken: in den Vorrat legen oder die Abteilung ändern."], ["scale", "Gleiche Zutaten aus mehreren Rezepten werden zusammengerechnet."]] },
    vorrat: { t: "Vorrat", s: [["jar", "Was du beim Einkaufen abhakst, landet hier. Nach dem Kochen zieht die App die Mengen selbst ab."], ["tap", "Alles liegt in Fächern. Stimmt etwas nicht? Fach öffnen und auf da, wenig oder leer tippen."]] },
    neu: { t: "Rezept hinzufügen", s: [["share", "Am schnellsten: in Instagram teilen und „In die Kombüse“ wählen."], ["copy", "Oder hier Text einfügen, etwa eine Caption oder ein Rezept von einer Webseite."], ["file", "Alle gespeicherten Instagram-Rezepte auf einmal holst du unter Einstellungen → „Rezepte holen“."]] },
    kochen: { t: "Kochmodus", s: [["clock", "Zeiten im Schritt werden zum Timer: antippen startet ihn."], ["flame", "Braucht ein späterer Schritt den Ofen, erinnert dich die App rechtzeitig ans Vorheizen."], ["info", "Der Bildschirm bleibt an. Den Ton am Ende hörst du, solange die App offen ist."]] },
    extra: { t: "Eigene Einträge", s: [["plus", "Unter „Was noch?“ trägst du ein, was nicht aus einem Rezept kommt, zum Beispiel Spülmittel."], ["check", "Abhaken, Kopieren und Teilen funktionieren wie bei den anderen Zutaten."]] },
    ohne: { t: "Zutat ausschließen", s: [["search", "Zutat eintippen und „Ausschließen“ antippen: Rezepte damit verschwinden aus der Liste."], ["gear", "Dauerhaft geht das unter „Ich & Haushalt“ bei „Zutaten, die du nie willst“."]] },
    woche: { t: "Wochenplan", s: [["clock", "Tage antippen, an denen du das Rezept kochen willst."], ["home", "Auf der Startseite steht dann „Diese Woche“."], ["bag", "Ein Tipp legt alle geplanten Rezepte auf die Einkaufsliste, ohne was du schon hast."]] },
    listen: { t: "Eigene Listen", s: [["plus", "Lege Listen an, zum Beispiel „Weihnachten“ oder „Meal-Prep“."], ["grid", "Du findest sie hinter der Lupe."]] },
    detail: { t: "Ein Rezept", s: [["scale", "Mit + und − rechnest du die Mengen auf deine Portionen um."], ["bag", "„Auf die Einkaufsliste“ legt nur das an, was dir noch fehlt."]] },
    zutaten: { t: "Zutaten", s: [["check", "Tippe auf den Kreis: Grün heißt, du hast es zu Hause. Es steht dann auch in deinem Vorrat.", "Hast du schon?"], ["x", "Tippe auf die Zutat selbst, um sie wegzulassen. Sie kommt dann nicht auf die Einkaufsliste. Noch einmal tippen holt sie zurück.", "Magst du nicht?"]] },
    // Mit Bild: [Symbol, Text, Titel, Bild (ILL), Knopf]. Startet nicht von selbst, sondern über coachStarten()
    teilen: { t: "Rezept aus Instagram holen", s: [
      ["link", function () { return scLink() ? "Tippe unten auf „Kurzbefehl laden“. In der Kurzbefehle-App dann auf „Kurzbefehl hinzufügen“ tippen und zurück in die Kombüse wechseln." : "Lege den Kurzbefehl einmal in der Kurzbefehle-App an. Die Bauanleitung führt dich durch."; }, "1 · Kurzbefehl holen", "icloud", "sc"],
      ["share", "Öffne in Instagram ein Rezept und tippe beim Beitrag auf das Teilen-Symbol (Papierflieger).", "2 · In Instagram teilen", "ig"],
      ["more", "Unten in der Reihe „Teilen über …“ antippen. Steht es nicht da, die Reihe nach links wischen.", "3 · „Teilen über …“", "igteilen"],
      ["bolt", "Im iPhone-Menü „{SC}“ wählen. Fehlt es, im Menü nach unten wischen.", "4 · „{SC}“ wählen", "sheet"],
      ["check", "Nur beim ersten Mal fragt dein iPhone, ob instagram.com abgerufen werden darf. Tippe auf „Immer erlauben“.", "5 · Einmal erlauben", "erlauben"],
      ["copy", "Zurück in der Kombüse tippst du unten auf + und dann auf „Geteiltes einfügen“.", "6 · In der Kombüse einfügen", "einfuegen"],
      ["check", "Dein iPhone fragt, ob die Kombüse einsetzen darf: „Einsetzen erlauben“. Fertig – das Rezept ist gespeichert.", "7 · Einsetzen erlauben", "einsetzen"]] },
    installieren: { t: "Kombüse als App", s: [
      ["share", function () { return "Die Kombüse läuft als App auf deinem Home-Bildschirm. Tippe dazu " + (istIpad() ? "oben rechts in Safari auf Teilen." : "unten in Safari auf Teilen – bei neueren iPhones erst auf „•••“."); }, "Auf den Home-Bildschirm legen", "safari"],
      ["plus", "Im Menü nach unten wischen und „Zum Home-Bildschirm“ tippen.", "„Zum Home-Bildschirm“", "safarimenue"],
      ["check", "„Als Web-App öffnen“ eingeschaltet lassen und oben rechts auf „Hinzufügen“ tippen.", "„Hinzufügen“", "hinzufuegen"],
      ["home", "Öffne die Kombüse ab jetzt immer über dieses Symbol. Safari und App speichern getrennt: Was du in Safari einträgst, siehst du in der App nicht.", "Immer über das Symbol öffnen", "home"]] }
  };
  // Wohin der Pfeil in der echten App zeigt – je Schritt ein CSS-Selektor (null = ohne), {z, tab} wechselt vorher den Reiter.
  // Gibt es die Stelle gerade nicht (z. B. leere Einkaufsliste), zeigt das Fenster wie bisher Symbol oder Bild.
  var ZIELE = {
    start: [null, '#add-neu', null, '.tab[data-t="einkauf"]', '[data-a="settings"]'],
    naehrwert: ['#nw-such', '[data-a="nw-tab"][data-t="eigen"]', null],
    rezepte: ['#add-neu', null, '[data-a="home-suche"]'],
    einkauf: ['#app [data-a="copy-item"]', '#app .check[data-a="done"]', null, '#app .row[data-gang]', null],
    vorrat: ['.tab[data-t="vorrat"]', '#app .fach'],
    neu: ['#app [data-a="setup"]', '#paste', null],
    kochen: ['[data-a="timer-start"]', null, null],
    extra: ['#extra-q', null],
    ohne: ['#ohne-q', null],
    woche: ['.sheet [data-a="plan-tag"]', null, null],
    listen: ['#liste-neu', null],
    detail: ['#app .sec-head .stepper', '#app [data-a="to-list"]'],
    zutaten: ['#app .row.ing .dabtn', '#app .row.ing .main'],
    teilen: [null, null, null, null, null, { z: '#app [data-a="share-paste"]', tab: "neu" }, null]
  };
  function zielSpec() { var z = (ZIELE[COACH.key] || [])[COACH.i]; return !z ? null : typeof z === "string" ? { z: z } : z; }
  function coachZiel() {
    var sp = zielSpec(); if (!sp) return null;
    var el = document.querySelector(sp.z); if (!el) return null;
    var r = el.getBoundingClientRect(); return r.width && r.height ? el : null;
  }
  // Leuchtrahmen und Pfeil an die echte Stelle legen; das Fenster rückt auf die freie Seite
  function coachPos() {
    var c = $("#coach .coach"), ring = $("#coach .spot-ring"), pf = $("#coach .spot-pfeil");
    if (!c || !ring || !COACH.key) return;
    var el = coachZiel();
    if (!el) { c.classList.remove("spot", "oben"); ring.hidden = true; pf.hidden = true; return; }
    var r = el.getBoundingClientRect(), p = 6, vh = window.innerHeight, vw = window.innerWidth;
    var top = Math.max(r.top - p, 6), bot = Math.min(r.bottom + p, vh - 6), left = Math.max(r.left - p, 4), right = Math.min(r.right + p, vw - 4);
    if (bot - top < 16) bot = top + 16;
    c.classList.add("spot"); ring.hidden = false; pf.hidden = false;
    ring.style.cssText = "top:" + top + "px;left:" + left + "px;width:" + (right - left) + "px;height:" + (bot - top) + "px";
    var unten = vh - bot >= top; // Fenster dorthin, wo mehr Platz ist
    c.classList.toggle("oben", !unten);
    var mx = Math.min(Math.max((left + right) / 2 - 15, 8), vw - 38);
    pf.className = "spot-pfeil " + (unten ? "u" : "o");
    pf.style.cssText = "left:" + mx + "px;top:" + (unten ? bot + 4 : top - 34) + "px";
  }
  window.addEventListener("resize", function () { if (COACH.key) coachPos(); });
  document.addEventListener("scroll", function () { if (COACH.key) coachPos(); }, true);
  function imSafari() { return window.navigator.standalone === false; } // nur iOS-Safari kennt standalone; im Home-Bildschirm-Modus ist es true
  // Andere Browser auf dem iPhone (Ecosia, Chrome, Firefox …): Dort malt iOS beim Hinzufügen nur ein „K“ statt des Logos (Jakob, 25.12.2026)
  function fremderBrowser() { var u = navigator.userAgent || ""; return imSafari() && (/Ecosia|FxiOS|CriOS|EdgiOS|OPiOS|OPT\/|OPX\/|DuckDuckGo|GSA\/|YaBrowser|Focus\/|Brave|Vivaldi/i.test(u) || !!navigator.brave || !/Version\/[\d.]+.*Safari\//.test(u)); }
  if (fremderBrowser()) GUIDES.installieren.s.unshift(["link", "In Safari läuft die Kombüse am besten: alles an seinem Platz, nichts brennt an. Kopiere die Adresse, öffne Safari und setze sie dort oben ein.", "Ab in die Kombüse", null, "adresse"]);
  function scLink() { return (window.KURZBEFEHL_LINKS || {})[scVersion() || "einfach"] || ""; }

  // Kleine Handy-Bilder für die Anleitungen. Die leuchtende Stelle ist antippbar (= Weiter), ein Pfeil zeigt darauf.
  function pfeil(r) { return '<span class="pfeil ' + r + '" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2l8 9h-5v11H9V11H4z"/></svg></span>'; }
  function ziel(cls, inner, r) { return '<span class="ziel ' + cls + '" data-a="coach-next">' + inner + pfeil(r) + '</span>'; }
  function svgL(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var MK = {
    flieger: svgL('<path d="M21 3L10 14"/><path d="M21 3l-6.5 18-4.5-7-7-4.5z"/>'),
    herz: svgL('<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>'),
    blase: svgL('<path d="M20.5 12a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1-4.4A8.5 8.5 0 1 1 20.5 12z"/>'),
    merken: svgL('<path d="M6.5 3.5h11v17l-5.5-4.5-5.5 4.5z"/>'),
    plusq: svgL('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>')
  };
  function tel(lage, inhalt, grund) { return '<div class="ill" aria-hidden="true"><div class="tel ' + lage + '"' + (grund ? ' style="background:' + grund + '"' : '') + '>' + (lage === "oben" ? '<div class="sb"><b>9:41</b><i></i><span>▮▮</span></div>' : '') + inhalt + '</div></div>'; }
  function scKachel() { return '<span class="m-kachel" style="background:linear-gradient(135deg,#FF9F45,#E8590C)">' + ic("bolt") + '</span>'; }
  function kombueseSchirm(extra) { return '<div class="m-pad"><b class="m-h1">Hinzufügen</b>' + extra + '<span class="m-zeile"></span><span class="m-zeile kurz"></span><span class="m-zeile"></span></div>'; }
  var ILL = {
    icloud: function () { return tel("oben", '<div class="m-nav"><span class="m-blau">Abbrechen</span></div><div class="m-mitte"><span class="m-quelle">' + scKachel() + '<span><b>' + SC_NAME + '</b><span class="m-grau">Kurzbefehl</span></span></span>' + ziel("m-knopf", "Kurzbefehl hinzufügen", "u") + '</div>'); },
    ig: function () { return tel("oben", '<div class="m-ig-kopf"><span class="m-avatar"></span><b>kochliebe</b><span class="m-grau">•••</span></div><div class="m-ig-bild">🥘</div><div class="m-ig-leiste">' + MK.herz + MK.blase + ziel("m-icon", MK.flieger, "r") + '<span class="m-rechts">' + MK.merken + '</span></div><span class="m-zeile"></span>'); },
    igteilen: function () { return tel("unten", '<div class="m-blatt"><span class="m-griff"></span><span class="m-suche">Suchen</span><div class="m-reihe">' + [1, 2, 3, 4].map(function () { return '<span class="m-kontakt"><i></i><span class="m-zeile kurz"></span></span>'; }).join("") + '</div><div class="m-reihe m-aktionen"><span class="m-akt"><i>' + ic("plus") + '</i>Story</span><span class="m-akt"><i>' + ic("link") + '</i>Link kopieren</span>' + ziel("m-akt", '<i>' + ic("share") + '</i>Teilen über …', "o") + '<span class="m-akt"><i>' + ic("more") + '</i>Mehr</span></div></div>', "#8a8f98"); },
    sheet: function () { return tel("unten", '<div class="m-blatt"><span class="m-griff"></span><div class="m-quelle"><span class="m-thumb">🥘</span><span><b>instagram.com</b><span class="m-grau">Optionen ›</span></span></div><div class="m-reihe">' + ["#34C759", "#0A84FF", "#FFCC00", "#AF52DE"].map(function (c) { return '<span class="m-app" style="background:' + c + '"></span>'; }).join("") + '</div><div class="m-liste"><span class="m-li">Kopieren<i>' + ic("copy") + '</i></span>' + ziel("m-li", SC_NAME + '<i>' + scKachel() + '</i>', "in") + '<span class="m-li m-blau">Aktionen bearbeiten …</span></div></div>', "#8a8f98"); },
    erlauben: function () { return tel("oben", '<div class="m-dim"><div class="m-alert">' + scKachel() + '<b>Darf „' + SC_NAME + '“ auf „instagram.com“ zugreifen?</b><span class="m-btn">Einmal erlauben</span>' + ziel("m-btn", "Immer erlauben", "in") + '<span class="m-btn">Nicht erlauben</span></div></div>', "#c7c9cc"); },
    einfuegen: function () { return tel("oben", kombueseSchirm('<div class="m-banner">' + ic("copy") + ziel("m-orange", "Geteiltes einfügen", "u") + '</div>')); },
    einsetzen: function () { return tel("oben", '<div class="m-dim leicht">' + kombueseSchirm("") + '<div class="m-alert m-quer"><b>„Kombüse“ möchte aus „Kurzbefehle“ einsetzen</b><div class="m-zwei"><span class="m-btn">Nicht erlauben</span>' + ziel("m-btn", "Einsetzen erlauben", "u") + '</div></div></div>'); },
    safari: function () { if (istIpad()) return tel("oben", '<div class="m-safari"><span class="m-grau">‹</span><span class="m-adresse">jakob1500.github.io</span>' + ziel("m-icon", ic("share"), "u") + '</div><div class="m-pad"><b class="m-h1">Kombüse</b><span class="m-zeile"></span><span class="m-zeile kurz"></span></div>'); return tel("unten", '<div class="m-pad"><b class="m-h1">Kombüse</b><span class="m-zeile"></span><span class="m-zeile kurz"></span></div><div class="m-safari"><span class="m-grau">‹</span><span class="m-adresse">jakob1500.github.io</span>' + ziel("m-icon", ic("share"), "o") + '<span class="m-grau">•••</span></div>'); },
    safarimenue: function () { return tel("unten", '<div class="m-blatt"><span class="m-griff"></span><div class="m-liste"><span class="m-li">Kopieren<i>' + ic("copy") + '</i></span><span class="m-li">Zur Leseliste hinzufügen<i>' + svgL('<circle cx="7" cy="12" r="3"/><circle cx="17" cy="12" r="3"/>') + '</i></span>' + ziel("m-li", 'Zum Home-Bildschirm<i>' + MK.plusq + '</i>', "in") + '<span class="m-li">Lesezeichen hinzufügen<i>' + ic("book") + '</i></span></div></div>', "#8a8f98"); },
    hinzufuegen: function () { return tel("oben", '<div class="m-nav"><span class="m-blau">Abbrechen</span><b>Zum Home-Bildschirm</b>' + ziel("m-blau m-fett", "Hinzufügen", "u") + '</div><div class="m-liste"><span class="m-li m-icon-li"><img src="logo-k-180.png" alt=""><span><b>Kombüse</b><span class="m-grau">jakob1500.github.io</span></span></span><span class="m-li">Als Web-App öffnen<span class="m-schalter"></span></span></div>', "#f2f2f7"); },
    home: function () { var k = []; for (var i = 0; i < 11; i++) k.push(i === 5 ? ziel("m-homeicon", '<img src="logo-k-180.png" alt=""><span>Kombüse</span>', "r") : '<span class="m-homeicon"><i style="background:hsl(' + (i * 37 % 360) + ',55%,70%)"></i><span class="m-zeile kurz"></span></span>'); return tel("oben", '<div class="m-home">' + k.join("") + '</div>', "linear-gradient(160deg,#9ec5e8,#e7b3c5)"); }
  };
  // Einführung als Fenster in Schritten: beim ersten Öffnen der App („start“) und jeder Seite bzw. Funktion
  var COACH = { q: [], key: null, i: 0 };
  function guide(key) { coachMerken(key); return ""; }
  function coachMerken(key) {
    if (!GUIDES[key] || S.meta.guides[key] || COACH.key === key || COACH.q.indexOf(key) >= 0) return;
    COACH.q.push(key); setTimeout(coachZeigen, 350);
  }
  function coachStarten(key) { // auf Wunsch (wieder) zeigen
    if (!GUIDES[key]) return; delete S.meta.guides[key]; closeSheet();
    if (COACH.key === key) return;
    COACH.q = COACH.q.filter(function (k) { return k !== key; }); COACH.q.unshift(key); setTimeout(coachZeigen, 200);
  }
  function coachZeigen() {
    if (COACH.key || !COACH.q.length) return;
    if (COACH.q[0] === "neu" && $("#layer").innerHTML) { setTimeout(coachZeigen, 1500); return; } // Fenster vom Einfügen nicht überdecken
    ["start", "installieren"].forEach(function (k) { var iS = COACH.q.indexOf(k); if (iS > 0) COACH.q.unshift(COACH.q.splice(iS, 1)[0]); }); // „Als App“, dann Willkommen zuerst
    if (einwilligungFehlt() && COACH.q[0] !== "installieren") return;
    COACH.key = COACH.q.shift(); COACH.i = 0;
    if (S.meta.guides[COACH.key]) { COACH.key = null; return coachZeigen(); }
    coachMalen();
  }
  function coachMalen() {
    var g = GUIDES[COACH.key], n = g.s.length, st = g.s[COACH.i], last = COACH.i === n - 1;
    var ende = last ? (COACH.key === "start" && !S.prefs.onboarded ? "Einrichten" : COACH.key === "installieren" ? "Verstanden" : COACH.key === "teilen" ? "Fertig" : "Los geht’s") : "Weiter";
    var sp = zielSpec();
    if (sp && sp.tab && (UI.tab !== sp.tab || UI.detail)) { closeSheet(); UI.detail = null; UI.tab = sp.tab; render(); window.scrollTo(0, 0); }
    var zEl = coachZiel();
    if (zEl && !zEl.closest(".tabbar")) try { zEl.scrollIntoView({ block: "center" }); } catch (e) { /* egal */ }
    var bild = !zEl && st[3] && ILL[st[3]] ? ILL[st[3]]() : "", text = (typeof st[1] === "function" ? st[1]() : st[1]).replace(/\{SC\}/g, SC_NAME), titel = (st[2] || g.t).replace(/\{SC\}/g, SC_NAME);
    var knopf = st[4] === "sc" ? '<button class="btn accent" data-a="coach-sc">' + ic(scLink() ? "link" : "book") + (scLink() ? 'Kurzbefehl laden' : 'Bauanleitung öffnen') + '</button>' : st[4] === "adresse" ? '<button class="btn accent" data-a="coach-adresse">' + ic("copy") + 'Adresse kopieren</button>' : '';
    var coachNeu = !$("#coach .coach");
    $("#coach").innerHTML = '<div class="coach" role="dialog" aria-modal="true" aria-labelledby="coach-t">' +
      '<span class="spot-ring" data-a="coach-ring" hidden></span><span class="spot-pfeil" aria-hidden="true" hidden><svg viewBox="0 0 24 24"><path d="M12 2l8 9h-5v11H9V11H4z"/></svg></span>' +
      '<div class="card' + (bild ? ' mitbild' : '') + '" tabindex="-1">' +
      (bild || (zEl ? '' : '<span class="gi">' + ic(st[0] === "dot" ? "check" : st[0]) + '</span>')) +
      (st[2] ? '<p class="kopf">' + esc(g.t) + '</p>' : '') +
      '<h2 id="coach-t">' + esc(titel) + '</h2><p>' + esc(geraetWort(text)) + '</p>' +
      (bild && COACH.i === 0 ? '<p class="small muted">Tipp: Im Bild kannst du auf die leuchtende Stelle tippen.</p>' : '') + knopf +
      (n > 1 ? '<div class="dots" role="img" aria-label="Schritt ' + (COACH.i + 1) + ' von ' + n + '">' + g.s.map(function (x, k) { return '<i' + (k === COACH.i ? ' class="on"' : '') + '></i>'; }).join("") + '</div>' : '') +
      '<div class="act">' + (last ? '<span></span>' : '<button class="btn ghost" data-a="coach-skip">Überspringen</button>') +
      '<button class="btn ' + (knopf ? 'soft' : 'accent') + '" data-a="coach-next">' + ende + '</button></div></div></div>';
    coachPos();
    var c = $("#coach .card"); ziehbar(c, { flaeche: $("#coach .coach"), selbst: true, zu: function () { var y = hoeheJetzt(c); if (ruhig.matches) { coachFertig(true); return; } lauf(c, { transform: "translateY(" + y + "px)", opacity: 1 }, { transform: "translateY(" + (c.offsetHeight + 40) + "px)", opacity: 0 }, 200, KURVE.fenster, true); setTimeout(function () { if (c.isConnected) coachFertig(true); }, 190); } });
    if (coachNeu) rein(c, "translateY(12px)", 250); if (c) try { c.focus({ preventScroll: true }); } catch (e) { /* egal */ }
  }
  function coachFertig(uebersprungen) {
    var key = COACH.key; if (!key) return; EBENE.zu = Date.now();
    S.meta.guides[key] = true; if (key === "start") S.meta.guides.rezepte = true; if (key === "teilen") { S.meta.setupAsked = true; S.meta.guides.neu = true; COACH.q = COACH.q.filter(function (k) { return k !== "neu"; }); } save("meta");
    COACH.key = null; $("#coach").innerHTML = "";
    if (key === "installieren" && einwilligungFehlt()) { setTimeout(einwilligungSheet, 250); return; }
    if (key === "start" && !S.prefs.onboarded && !uebersprungen) { onboardStart(); return; }
    setTimeout(coachZeigen, 250);
  }


