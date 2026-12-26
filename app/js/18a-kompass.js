  // ------------------------------------------------------------------ Kompass „Ausgewogen essen“ (Jakob, 26.12.2026)
  // Drei Stufen: aus, ausgewogen (Worte, vier Wochen), zahlen (dazu Werte, Durchschnitt, Tabelle). Gemerkt wird erst, wenn jemand eine der beiden letzten wählt.
  // S.kompass geht nur in die eigene Sicherungsdatei, nie ins Gelernte, ins Testprotokoll oder in geteilte Links. Regeln und Quellen: kern/ausgewogen-kern.js
  var KP = AusgewogenKern, KP_STUFEN = [["aus", "Aus", "Nur Rezepte, keine Nährwerte"], ["ausgewogen", "Ausgewogen", "Worte statt Zahlen: was über vier Wochen selten vorkam und welche deiner Rezepte passen. Mahlzeiten kannst du eintragen"], ["zahlen", "Mit Zahlen", "Dazu alle Nährwerte offen, Durchschnitt und eine Tabelle zum Herunterladen"]];
  var KP_MAHL = [["frueh", "Frühstück"], ["mittag", "Mittag"], ["abend", "Abend"], ["snack", "Snack"]], KP_WAHL = ["gemuese", "obst", "huelse", "vollkorn", "getreide", "kartoffel", "nuss", "milch", "ei", "fisch", "fleisch", "wurst"], KP_PORTION = { fleisch: 120, fisch: 120, wurst: 30, gemuese: 110, obst: 110, kartoffel: 250 };
  function kpStufe() { var s = S.prefs.kompass; return /^(aus|ausgewogen|zahlen)$/.test(s) ? s : S.prefs.nutrition === false ? "aus" : ""; } // "" = noch nie gewählt: Nährwerte zum Aufklappen, gemerkt wird nichts
  // Eigener Reiter und eigener Schalter (Jakob, 26.12.2026): funktionen.kompass === false nimmt nur den Kompass weg, die Nährwerte bleiben, wie die Stufe es sagt
  function kpAn() { var s = kpStufe(); return (s === "ausgewogen" || s === "zahlen") && (S.prefs.funktionen || {}).kompass !== false; }
  function kpZahlen() { return kpStufe() === "zahlen"; }
  function kpDaten() { var k = S.kompass = istObjekt(S.kompass) ? S.kompass : {}; if (!Array.isArray(k.l)) k.l = []; if (!Array.isArray(k.ziele)) k.ziele = []; return k; }
  function kpOpt() { var k = kpDaten(); return { diet: S.prefs.diet, ziele: k.ziele, seit: k.seit, gezeigt: k.gezeigt }; }
  function kpGramm(r) { return KP.gramm(r, function (i) { return K.zutatGramm(i, NW); }); }
  function kpWerte(r) { var n = r.nutrition, w = {}; if (!n || !n.perServing || !n.reliable) return null; ["kcal", "protein", "carbs", "fat", "fiber", "iron", "calcium", "omega3"].forEach(function (k) { if (n.values[k] != null) w[k] = n.values[k]; }); return w; }
  function kpEintrag(id, t) { var e = S.recipes[id], x = { t: t, id: id, k: 1, g: kpGramm(e.recipe) }; if (kpZahlen()) { x.n = titleOf(e).slice(0, 120); var w = kpWerte(e.recipe); if (w) x.w = w; } return x; }
  function kpStufeSetzen(v, an) { // an = true: Kompass ausdrücklich gewünscht; ohne Angabe bleibt ein ausgeschalteter Kompass aus
    var war = kpAn(), k = kpDaten(); if (an) S.prefs.funktionen = Object.assign({}, S.prefs.funktionen, { kompass: true }); S.prefs.kompass = v; S.prefs.nutrition = v !== "aus"; if (v === "aus") delete UI.filter["Nährwert-Fokus"]; save("prefs");
    if (kpAn() && !war) { // Was in den letzten vier Wochen gekocht wurde, steht schon an den Rezepten: damit beginnt der Kompass nicht bei null
      if (!k.seit) k.seit = Date.now(); entries().forEach(function (e) { if (e.lastCooked > Date.now() - 28 * 864e5 && !e.example && !k.l.some(function (x) { return x.id === e.id && tagKey(new Date(x.t)) === tagKey(new Date(e.lastCooked)); })) k.l.push(kpEintrag(e.id, e.lastCooked)); });
    }
    save("kompass");
  }
  function kpSchalten(an, el) { // Verlauf und Wünsche bleiben beim Ausschalten liegen
    if (an) kpStufeSetzen(kpZahlen() ? "zahlen" : "ausgewogen", true); else { S.prefs.funktionen = Object.assign({}, S.prefs.funktionen, { kompass: false }); save("prefs"); }
    render(); if ($("#layer .kpschalter")) kpBleib(profilSheet); else if (el) el.setAttribute("aria-checked", String(kpAn())); toast(an ? "Kompass an: unten im Menü" : "Kompass aus");
  }
  // „Gekocht“ getippt: einmal je Rezept und Tag. „Ausgewogen“ behält zwei Monate, „Mit Zahlen“ gut ein Jahr
  function kpKochen(id) {
    if (!kpAn() || !S.recipes[id] || esser(id) === "kind" && !S.prefs.kindKompass) return; var k = kpDaten(), jetzt = Date.now(), heute = tagKey(new Date()), grenze = jetzt - (kpZahlen() ? 400 : 60) * 864e5;
    k.l = k.l.filter(function (x) { return x.t > grenze && !(x.k && x.id === id && tagKey(new Date(x.t)) === heute); }); k.l.push(kpEintrag(id, jetzt)); save("kompass");
  }
  function kpEntkochen(id) { var k = kpDaten(), n = k.l.length; k.l = k.l.filter(function (x) { return !(x.k && x.id === id); }); if (k.l.length !== n) save("kompass"); }
  function kpAuswertung() { return KP.auswertung(kpDaten().l, kpOpt()); }
  function kpQuelle(q) { var x = KP.QUELLEN[q]; return x ? '<a class="kpq" href="' + x[1] + '" target="_blank" rel="noopener">Quelle: ' + esc(x[0]) + '</a>' : ""; }
  function kpEigene() { return entries().filter(function (e) { return !e.example && dietOk(e.recipe) && e.nochmal !== false && K.completeness(e.recipe).enough && !/Getränk|Sauce & Dip/.test(e.recipe.category || ""); }); }
  function kpListe() { return kpEigene().map(function (e) { return { e: e, g: kpGramm(e.recipe), werte: kpWerte(e.recipe) }; }); }
  function kpRezeptZeilen(l) { return '<div class="group">' + l.map(function (x) { var z = zeitAnzeige(x.e).min; return '<button class="row" data-a="open" data-id="' + esc(x.e.id) + '"><span class="main"><span class="title">' + esc(titleOf(x.e)) + '</span><span class="sub">' + esc([KP.anzeige(x.g).slice(0, 3).map(function (k) { return KP.GRUPPEN[k][0]; }).join(", "), z ? fmtMin(z) + " " + minUnit(z) : ""].filter(Boolean).join(" · ")) + '</span></span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div>'; }

  // Auswahl der Stufe: Ich & Haushalt, Einführung und letzte Startfrage
  function kpStufen(aktion) {
    var s = kpStufe(), ohne = !aktion && (S.prefs.funktionen || {}).kompass === false, KURZ = { ausgewogen: "Was drinsteckt in Worten, Nährwerte zum Aufklappen", zahlen: "Alle Nährwerte offen am Rezept" }; if (aktion && s !== "aus" && !kpAn()) s = "";
    return '<div class="group" role="radiogroup" aria-label="Nährwerte und Kompass">' + KP_STUFEN.map(function (x) { var an = s === x[0]; return '<button class="row" role="radio" aria-checked="' + an + '" data-a="' + (aktion || "kp-stufe") + '" data-v="' + x[0] + '" data-keep="1"><span class="main"><span class="title">' + x[1] + '</span><span class="sub">' + (ohne && KURZ[x[0]] || x[2]) + '</span></span>' + (an ? ic("check") : '') + '</button>'; }).join("") + '</div>';
  }
  function kpProfil() {
    return '<section class="sec"><div class="sec-head"><h2>Nährwerte und Kompass</h2>' + erklaer("Was merkt sich der Kompass?", '<p>' + (kpAn() ? 'Was du kochst, merkt sich die App nur auf diesem Gerät.' : 'Gemerkt wird erst etwas, wenn der Kompass an ist. Es bleibt auf diesem Gerät.') + '</p>') + '</div>' + kpStufen() + '<div class="kpschalter">' + funktionsFelder("pref-funktion", FUNKTIONEN.filter(function (f) { return f[0] === "kompass"; })) + '</div>' +
      (kpAn() ? '<div class="group"><button class="row" data-a="kp-zeigen">' + ic("compass") + '<span class="main"><span class="title">Kompass öffnen</span><span class="sub">Vier Wochen im Blick, Mahlzeiten und deine Wünsche</span></span>' + ic("chev", "chev") + '</button></div>' : '') + '</section>';
  }

  function kpHinweis(h, i) {
    var pass = kpPassend(h).length; return '<div class="kph"><b>' + esc(h.titel) + '</b><span>' + esc(h.text) + '</span><div class="kpf">' + (pass ? '<button class="btn soft" data-a="kp-rezepte" data-n="' + i + '">Passende Rezepte</button>' : '<span class="small muted">Du hast noch kein Rezept dazu gespeichert.</span>') + kpQuelle(h.q) + '</div></div>';
  }
  function kpPassend(h) { return kpListe().filter(function (x) { var da = KP.gruppen(x.g); return h.sucht.some(function (k) { return da.indexOf(k) !== -1; }) && !(h.ohne || []).some(function (k) { return da.indexOf(k) !== -1; }); }).sort(function (a, b) { return (a.e.lastCooked || 0) - (b.e.lastCooked || 0); }).slice(0, 12); }
  // Reiter „Kompass“; ist er aus, bietet ein kleines Fenster das Einschalten an (Suche in den Einstellungen)
  function kpOeffnen() { if (!kpAn()) { kpAusSheet(); return; } closeSheet(); UI.tab = "kompass"; UI.detail = null; UI.ort = null; UI.homeSuche = false; UI.kpAlle = false; render(); window.scrollTo(0, 0); }
  function kpAusSheet() { sheet('<h2>Kompass</h2><p class="small muted">Er zeigt, was in deinen Gerichten der letzten vier Wochen selten vorkam, und findet passende Rezepte bei dir. Ohne Tagebuch und ohne Tagesziel. Gemerkt wird erst etwas, wenn er an ist, und nur auf diesem Gerät.</p><button class="btn accent" data-a="kp-an">Kompass einschalten</button><button class="btn soft" data-a="close-sheet">Schließen</button>'); }
  function viewKompass() {
    var k = kpDaten(), a = kpAuswertung(), h = "", w = KP.happen(Date.now(), S.prefs.diet); UI.kpHinweise = a.hinweise;
    if (S.prefs.diet === "vegan") h += '<div class="note"><b>' + esc(KP.B12.titel) + '</b><span>' + esc(KP.B12.text) + '</span>' + kpQuelle(KP.B12.q) + '</div>';
    if (kpZahlen()) h += kpHeute(k); // Bei „Ausgewogen“ steht der Vier-Wochen-Blick zuerst, Eintragen bleibt freiwillig
    if (!a.genug) h += '<section class="sec"><div class="sec-head"><h2>Deine vier Wochen</h2></div><div class="group kpk"><div class="kph"><b>' + (a.n ? 'Noch ' + a.fehlen + (a.fehlen === 1 ? ' Gericht' : ' Gerichte') : 'Koch erst einmal los') + '</b><span>Ab ' + KP.MIN_GERICHTE + ' Gerichten in vier Wochen zeigt der Kompass eine Richtung. Tippe nach dem Kochen auf „Gekocht“, mehr brauchst du nicht zu tun.</span></div></div></section>';
    else {
      h += '<section class="sec"><div class="sec-head"><h2>' + (a.hinweise.length ? 'Darf öfter sein' : 'Schön gemischt') + '</h2><span class="small muted">' + a.n + ' Gerichte</span></div><div class="group kpk">' +
        (a.hinweise.length ? a.hinweise.slice(0, UI.kpAlle ? 9 : 2).map(kpHinweis).join("") + (a.hinweise.length > 2 && !UI.kpAlle ? '<button class="row" data-a="kp-alle"><span class="main"><span class="title">' + (a.hinweise.length - 2) + ' weitere</span></span>' + ic("chev", "chev") + '</button>' : '') : '<div class="kph"><span>In deinen letzten Gerichten war von allem etwas dabei. Weiter so.</span></div>') + '</div>' +
        (a.gut.length ? '<p class="small muted" style="padding-inline:4px">Kam gut vor: ' + esc(a.gut.map(function (x) { return x === "fleisch" ? "Fleisch in Maßen" : KP.GRUPPEN[x][0]; }).join(", ")) + '</p>' : '') + '</section>';
    }
    if (!kpZahlen()) h += kpHeute(k);
    h += '<section class="sec"><div class="sec-head"><h2>Worauf willst du achten?</h2></div><div class="wrapchips">' + KP.ZIELE.map(function (z) { var an = k.ziele.indexOf(z[0]) !== -1; if (z[0] === "wfleisch" && /^veg/.test(S.prefs.diet) && !an) return ""; return '<button class="chip' + (an ? " on" : "") + '" data-a="kp-ziel" data-z="' + z[0] + '" aria-pressed="' + an + '">' + esc(z[1]) + '</button>'; }).join("") + '</div>' + kpZiele(k) + '</section>';
    h += '<section class="sec"><div class="sec-head"><h2>Gut zu wissen</h2><span class="small muted">jede Woche neu</span></div><div class="group kpk"><div class="kph"><b>' + esc(w.titel) + '</b><span>' + esc(w.text) + '</span>' + kpQuelle(w.q) + '</div></div></section>';
    return '<header class="topbar"><h1>Kompass</h1>' + erklaer("So funktioniert der Kompass", '<p>Ein einzelner Tag entscheidet nichts, die Mischung über Wochen zählt.</p><p>Die App sieht nur, was du hier kochst oder einträgst. Was du auswärts isst und nicht einträgst, fehlt. ' + (kinderListe().length ? 'Gerichte nur für Kinder zählen ' + (S.prefs.kindKompass ? 'mit' : 'nicht mit') + '. ' : '') + 'Die Empfehlungen gelten für gesunde Erwachsene und sagen nicht, ob dir etwas fehlt. Das kann nur eine Ärztin oder ein Arzt klären. Stand der Quellen: ' + KP.STAND + '.</p>') + '</header><div class="kpseite">' + h +
      (kpZahlen() ? kpVerlauf(k) : '') +
      '<p class="small muted" style="padding-inline:4px">Für gesunde Erwachsene. Ersetzt keinen ärztlichen Rat.</p>' +
      (k.l.length && !kpZahlen() ? '<button class="btn ghost" data-a="kp-leeren">Verlauf löschen</button>' : '') + '</div>';
  }
  function kpZiele(k) {
    if (!k.ziele.length) return '<p class="small muted" style="padding-inline:4px">Tippe an, was dir wichtig ist. Wochenvorschläge richten sich ein wenig danach.</p>'; var l = null;
    return KP.ZIELE.filter(function (z) { return k.ziele.indexOf(z[0]) !== -1; }).map(function (z) {
      if (z[0] === "schwanger") return '<div class="group kpk"><div class="kph"><b>In der Schwangerschaft</b><ul class="tippliste">' + KP.SCHWANGER.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul><span>An jedem Rezept steht jetzt oben, worauf du achten solltest. Die App liest dafür nur Zutaten und Schritte und kann etwas übersehen. Besprich alles mit deiner Ärztin, deinem Arzt oder deiner Hebamme.</span>' + kpQuelle("schwanger") + kpQuelle("roh") + kpQuelle("gegart") + '</div></div>';
      l = l || kpListe(); var p = KP.passend(l, z[0]).slice(0, 3); return '<div class="group kpk"><div class="kph"><b>' + esc(z[1]) + '</b><span>' + esc(z[2].text) + '</span>' + kpQuelle(z[2].q) + '</div></div>' + (p.length ? kpRezeptZeilen(p) : '<p class="small muted" style="padding-inline:4px">Dazu hast du noch kein passendes Rezept.</p>');
    }).join("");
  }

  // ---- Stufe „Mit Zahlen“: Mahlzeiten, Durchschnitt, Tabelle
  function kpName(x) { return x.n || (x.id && S.recipes[x.id] ? titleOf(S.recipes[x.id]) : "Gericht"); }
  function kpHeute(k) {
    var heute = tagKey(new Date()), l = k.l.filter(function (x) { return tagKey(new Date(x.t)) === heute; }), mit = l.filter(function (x) { return x.w && x.w.kcal != null; }), sum = function (f) { return Math.round(mit.reduce(function (s, x) { return s + (x.w[f] || 0); }, 0)); };
    return '<section class="sec"><div class="sec-head"><h2>Heute</h2>' + (!kpZahlen() ? '<span class="small muted">wenn du magst</span>' : mit.length ? '<span class="small muted">' + sum("kcal") + ' kcal · ' + sum("protein") + ' g Eiweiß</span>' : '') + '</div><div class="group">' + l.map(function (x) { var m = KP_MAHL.filter(function (y) { return y[0] === x.m; })[0]; return '<div class="row"><span class="main"><span class="title">' + esc(kpName(x)) + '</span><span class="sub">' + esc([m ? m[1] : x.k ? "Gekocht" : "", !kpZahlen() ? KP.gruppen(x.g).slice(0, 3).map(function (g) { return KP.GRUPPEN[g][0]; }).join(", ") : x.w && x.w.kcal != null ? Math.round(x.w.kcal) + " kcal" : "ohne Zahlen"].filter(Boolean).join(" · ")) + '</span></span><button class="ibtn" data-a="kp-weg" data-t="' + (+x.t) + '" aria-label="' + esc(kpName(x)) + ' entfernen">' + ic("x") + '</button></div>'; }).join("") +
      '<button class="row" data-a="kp-mahl">' + ic("plus") + '<span class="main"><span class="title">Mahlzeit eintragen</span><span class="sub">Eigenes Rezept oder nur, was drin war</span></span>' + ic("chev", "chev") + '</button></div></section>';
  }
  function kpVerlauf(k) {
    var jetzt = Date.now(), mit = k.l.filter(function (x) { return x.t > jetzt - 28 * 864e5 && x.w && x.w.kcal != null; }), d = function (f, n) { var l = mit.filter(function (x) { return x.w[f] != null; }); if (!l.length) return "–"; var v = l.reduce(function (s, x) { return s + x.w[f]; }, 0) / l.length; return String(n ? Math.round(v * 10) / 10 : Math.round(v)).replace(".", ","); };
    return '<section class="sec"><div class="sec-head"><h2>Im Schnitt je Gericht</h2><span class="small muted">' + mit.length + ' mit Zahlen</span></div><div class="group">' + (mit.length ? '<div class="nutri">' + [[d("kcal"), "kcal"], [d("protein"), "Eiweiß g"], [d("fiber", 1), "Ballastst. g"], [d("iron", 1), "Eisen mg"]].map(function (x) { return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join("") + '</div>' : '') +
      '<button class="row" data-a="kp-tabelle"' + (k.l.length ? '' : ' disabled') + '>' + ic("file") + '<span class="main"><span class="title">Tabelle herunterladen</span><span class="sub">' + zahlDe(k.l.length, "Eintrag", "Einträge") + ' für Numbers oder Excel. Nur auf diesem Gerät gespeichert</span></span></button>' +
      (k.l.length ? '<button class="row" data-a="kp-leeren">' + ic("trash") + '<span class="main"><span class="title">Verlauf löschen</span></span></button>' : '') + '</div></section>';
  }
  function zahlDe(n, ein, mehr) { return n + " " + (n === 1 ? ein : mehr); }
  function kpMahlSheet() {
    var m = UI.kpMahl = UI.kpMahl || { m: (function (h) { return h < 11 ? "frueh" : h < 15 ? "mittag" : h < 17 ? "snack" : "abend"; })(new Date().getHours()), g: {}, q: "" }, q = m.q.toLowerCase().trim(), l = entries().filter(function (e) { return !e.example && (!q || titleOf(e).toLowerCase().indexOf(q) !== -1); }).sort(function (a, b) { return (b.lastCooked || 0) - (a.lastCooked || 0); }).slice(0, q ? 5 : 3);
    sheet('<h2>Mahlzeit eintragen</h2><div class="seg" role="group" aria-label="Mahlzeit">' + KP_MAHL.map(function (x) { return '<button data-a="kp-mahl-m" data-v="' + x[0] + '" aria-pressed="' + (m.m === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div>' +
      '<div class="field"><label for="kp-was">Was gab es?</label><input class="input" id="kp-was" value="' + esc(m.q) + '" placeholder="z. B. Haferflocken mit Apfel" maxlength="120" autocomplete="off" enterkeyhint="search"></div><div id="kp-treffer">' + kpTreffer(l) + '</div>' +
      '<section class="sec"><div class="sec-head"><h2>Oder: Was war drin?</h2></div><div class="wrapchips">' + KP_WAHL.map(function (g) { return '<button class="chip' + (m.g[g] ? " on" : "") + '" data-a="kp-mahl-g" data-g="' + g + '" aria-pressed="' + !!m.g[g] + '">' + esc(KP.GRUPPEN[g][0]) + '</button>'; }).join("") + '</div><p class="small muted" style="padding-inline:4px">Ohne Gramm und ohne Kalorien. Für den Vier-Wochen-Blick reicht das.</p></section>' +
      '<button class="btn accent" data-a="kp-mahl-ok">Eintragen</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  function kpTreffer(l) { return l.length ? '<div class="group">' + l.map(function (e) { return '<button class="row" data-a="kp-mahl-r" data-id="' + esc(e.id) + '"><span class="main"><span class="title">' + esc(titleOf(e)) + '</span><span class="sub">Eine Portion aus deinen Rezepten</span></span>' + ic("plus") + '</button>'; }).join("") + '</div>' : ""; }
  document.addEventListener("input", function (ev) { if (ev.target.id !== "kp-was" || !UI.kpMahl) return; var q = (UI.kpMahl.q = ev.target.value.slice(0, 120)).toLowerCase().trim(), z = $("#kp-treffer"); if (z) z.innerHTML = kpTreffer(entries().filter(function (e) { return !e.example && titleOf(e).toLowerCase().indexOf(q) !== -1; }).slice(0, 5)); });

  // ---- Startseite: höchstens ein Hinweis, höchstens alle zwei Wochen (Jakob: „soll nicht oft erscheinen“); B12 bei vegan genau einmal
  function kpKarte() {
    if (!kpAn() || UI.bau) return ""; var k = kpDaten(), jetzt = Date.now();
    if (S.prefs.diet === "vegan" && !k.b12) return '<section class="note info kpkarte"><b>' + esc(KP.B12.titel) + '</b><span>' + esc(KP.B12.text) + '</span>' + kpQuelle(KP.B12.q) + '<div class="btnrow"><button class="btn soft" data-a="kp-b12">Verstanden</button></div></section>';
    var c = k.karte && jetzt - k.karte.t < 2 * 864e5 ? k.karte : null; if (c && c.weg) return "";
    if (!c) { var x = KP.karte(k.l, kpOpt()); if (!x) return ""; c = k.karte = { t: jetzt, art: x.art, k: x.h ? x.h.k : "" }; k.gezeigt = jetzt; save("kompass"); }
    var h = c.art === "hinweis" ? kpAuswertung().hinweise.filter(function (y) { return y.k === c.k; })[0] : null; if (c.art === "hinweis" && !h) return "";
    return '<section class="note info kpkarte"><b>' + (h ? esc(h.titel) : 'Diese Woche mal wieder kochen?') + '</b><span>' + (h ? esc(h.text) : 'In den letzten zwei Wochen stand wenig auf dem Herd. Such dir ein schnelles Gericht aus deiner Sammlung.') + '</span>' + (h ? kpQuelle(h.q) : '') +
      '<div class="btnrow"><button class="btn accent" data-a="' + (h ? 'kp-karte-rezepte' : fnAn("woche") ? 'woche-vorschlag' : 'kp-schnell') + '">' + (h ? 'Rezepte' : fnAn("woche") ? 'Woche vorschlagen' : 'Schnelle Rezepte') + '</button><button class="btn soft" data-a="kp-karte-weg">Ausblenden</button></div></section>';
  }
  function kpRezepteSheet(h) {
    var l = h ? kpPassend(h) : []; sheet('<h2>Passende Rezepte</h2><p class="small muted">' + esc(h ? h.titel : "") + '. Oben steht, was du am längsten nicht gekocht hast.</p>' + (l.length ? kpRezeptZeilen(l) : '<p class="muted">Dazu hast du noch kein Rezept gespeichert.</p>') + '<button class="btn soft" data-a="close-sheet">Schließen</button>');
  }

  // Unter dem Wochenvorschlag: Was davon in letzter Zeit selten vorkam
  function kpWoche(l) {
    if (!kpAn() || !l.length) return ""; var h = kpAuswertung().hinweise.filter(function (x) { return x.art === "selten"; }), neu = h.filter(function (x) { return l.some(function (e) { var da = KP.gruppen(kpGramm(e.recipe)); return x.sucht.some(function (k) { return da.indexOf(k) !== -1; }); }); }).map(function (x) { return KP.GRUPPEN[x.k][0]; });
    return neu.length ? '<p class="small">Kam zuletzt selten vor und ist jetzt dabei: ' + esc(neu.slice(0, 3).join(", ")) + '</p>' : "";
  }

  // ---- Im Rezept, vor den Zutaten: nur mit Wunsch „Schwangerschaft“, weg bei Stufe „Aus“
  function kpWarnung(r) {
    if (!kpAn() || kpDaten().ziele.indexOf("schwanger") === -1) return ""; var l = KP.warnungen(r);
    var h = (l.length ? '<div class="kpwarn"><ul>' + l.map(function (w) { return '<li><b>' + esc(w.name) + '</b><span class="small muted">' + esc(w.zutaten.join(", ")) + '</span><span>' + esc(w.text) + '</span>' + kpQuelle(w.q) + '</li>'; }).join("") + '</ul></div>' : '<p>Trotzdem gilt: Fleisch, Fisch und Ei ganz durchgaren, Obst und Gemüse gründlich waschen.</p>') + '<p class="small muted">Die App liest nur Zutaten und Schritte und kann etwas übersehen. Im Zweifel frag deine Arztpraxis oder Hebamme.</p>';
    return erklaerZeile("info", l.length ? "Schwangerschaft: darauf achten" : "Schwangerschaft: nichts erkannt", l.length ? l.map(function (w) { return w.name; }).join(", ") : "Trotzdem alles gut durchgaren", l.length ? "Schwangerschaft: darauf achten" : "Schwangerschaft: nichts erkannt", h, "ssw");
  }

  // ---- Im Rezept: Gruppen in Worten; Nährwerte zum Aufklappen, außer bei „Mit Zahlen“
  function kpRezept(id, r, nut) {
    if (!showNutri()) return ""; var g = KP.anzeige(kpGramm(r));
    var worte = g.length ? '<section class="sec"><div class="sec-head"><h2>Was drinsteckt</h2></div><div class="tags">' + g.map(function (k) { return '<span class="tag">' + esc(KP.GRUPPEN[k][0]) + '</span>'; }).join("") + '</div></section>' : ""; if (!nut) return worte; if (kpZahlen()) return worte + nut;
    var auf = UI.nwAuf === id; return worte + '<div class="group"><button class="row" data-a="nw-auf" data-id="' + esc(id) + '" aria-expanded="' + auf + '">' + ic("scale") + '<span class="main"><span class="title">Nährwerte ' + (auf ? 'ausblenden' : 'ansehen') + '</span><span class="sub">Kalorien, Eiweiß, Vitamine und mehr</span></span>' + ic("chev", "chev") + '</button></div>' + (auf ? nut : "");
  }

  // Ein Tipp auf Stufe, Wunsch oder Gruppe baut das Fenster neu auf: an derselben Stelle bleiben
  function kpBleib(fn) { var s = $("#layer .sheet"), y = s ? s.scrollTop : 0; fn(); s = $("#layer .sheet"); if (s) s.scrollTop = y; }
  function kpKlick(a, el) {
    var k = kpDaten(), id = el.dataset.id;
    if (a === "kp-stufe") { kpStufeSetzen(el.dataset.v); render(); kpBleib(function () { if (UI.ob) onboardSheet(); else profilSheet(); }); toast(el.dataset.v === "aus" ? "Nährwerte ausgeblendet" : !kpAn() ? (el.dataset.v === "zahlen" ? "Nährwerte offen" : "Nährwerte zum Aufklappen") : el.dataset.v === "zahlen" ? "Kompass an, mit Zahlen" : "Kompass an"); }
    else if (a === "kp-zeigen") kpOeffnen();
    else if (a === "kp-an") { kpSchalten(true); kpOeffnen(); }
    else if (a === "kp-alle") { UI.kpAlle = true; render(); }
    else if (a === "kp-ziel") { var z = el.dataset.z, i = k.ziele.indexOf(z); if (!KP.ZIEL[z]) return; if (i === -1) k.ziele.push(z); else k.ziele.splice(i, 1); save("kompass"); render(); }
    else if (a === "kp-rezepte") kpRezepteSheet((UI.kpHinweise || [])[+el.dataset.n]);
    else if (a === "kp-karte-rezepte") kpRezepteSheet(kpAuswertung().hinweise.filter(function (h) { return k.karte && h.k === k.karte.k; })[0]);
    else if (a === "kp-schnell") { UI.homeSuche = true; UI.chip = "schnell"; render(); }
    else if (a === "kp-karte-weg") { if (k.karte) k.karte.weg = 1; save("kompass"); render(); }
    else if (a === "kp-b12") { k.b12 = Date.now(); save("kompass"); render(); }
    else if (a === "nw-auf") { UI.nwAuf = UI.nwAuf === id ? null : id; render(); }
    else if (a === "kp-mahl") { UI.kpMahl = null; kpMahlSheet(); }
    else if (a === "kp-mahl-m") { UI.kpMahl.m = el.dataset.v; kpBleib(kpMahlSheet); }
    else if (a === "kp-mahl-g") { var g = el.dataset.g; if (UI.kpMahl.g[g]) delete UI.kpMahl.g[g]; else UI.kpMahl.g[g] = 1; kpBleib(kpMahlSheet); }
    else if (a === "kp-mahl-r") { var x = kpEintrag(id, Date.now()); delete x.k; x.m = UI.kpMahl.m; kpFertig(k, x); }
    else if (a === "kp-mahl-ok") {
      var m = UI.kpMahl, gr = Object.keys(m.g), o = {}; if (!gr.length && !m.q.trim()) { toast("Schreib kurz, was es gab, oder tippe an, was drin war"); return; }
      gr.forEach(function (y) { o[y] = KP_PORTION[y] || KP.GRUPPEN[y][1]; if (y === "vollkorn") o.getreide = KP.GRUPPEN.getreide[1]; }); if (!gr.length) m.q.split(/,|\bmit\b|\bund\b|\s\+\s/i).forEach(function (t) { KP.gruppeVon(t).forEach(function (y) { o[y] = KP_PORTION[y] || KP.GRUPPEN[y][1]; }); });
      kpFertig(k, { t: Date.now(), n: m.q.trim() || gr.map(function (y) { return KP.GRUPPEN[y][0]; }).join(", "), m: m.m, g: o });
    }
    else if (a === "kp-weg") { var zur = standMerken(["kompass"]), t = +el.dataset.t; k.l = k.l.filter(function (y) { return y.t !== t; }); save("kompass"); render(); toastZurueck("Entfernt", zur); }
    else if (a === "kp-leeren") { if (!el.dataset.ok) { el.dataset.ok = "1"; (el.querySelector(".title") || el).textContent = "Wirklich löschen? Noch einmal tippen"; return; } var alt = standMerken(["kompass"]); k.l = []; delete k.karte; save("kompass"); render(); toastZurueck("Verlauf gelöscht", alt); }
    else if (a === "kp-tabelle") kpTabelle(k);
  }
  function kpFertig(k, x) { while (k.l.some(function (y) { return y.t === x.t; })) x.t++; k.l.push(x); k.l = k.l.filter(function (y) { return y.t > Date.now() - (kpZahlen() ? 400 : 60) * 864e5; }); save("kompass"); UI.kpMahl = null; closeSheet(); render(); toast("Eingetragen"); }
  function kpTabelle(k) {
    var text = KP.tabelle(k.l.map(function (x) { return Object.assign({}, x, { n: kpName(x) }); })), name = "Kombuese-Kompass.csv"; if (/claude|claudeusercontent/.test(location.hostname)) { toast("Herunterladen funktioniert in der installierten App"); return; }
    var weg = function () { try { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast("Tabelle gespeichert"); } catch (e) { toast("Herunterladen ist hier nicht möglich"); } };
    try { var file = new File([text], name, { type: "text/csv" }); if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).then(function () { toast("Tabelle gespeichert"); }, function (e) { if (e && e.name !== "AbortError") weg(); }); return; } } catch (e) { /* weiter mit Download */ } weg();
  }
