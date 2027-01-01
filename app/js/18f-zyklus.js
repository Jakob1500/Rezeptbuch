  // ------------------------------------------------------------------ Zyklus und Geschlecht (Jakob, 30.12.2026)
  // S.zyklus liegt für sich: nie in der Sicherung, im Gelernten, im Testprotokoll, in der Zählung oder in geteilten Links. Aus, bis jemand es einschaltet; ein Knopf löscht alles.
  // Kein Eisprung-Datum, keine fruchtbaren Tage. Mit Pille, in Schwangerschaft und Stillzeit keine Phasen. Rechnen: kern/zyklus-kern.js.
  // Die Lebensmittel stehen nur in kern/zyklus-liste.js (Schalter dort). Ohne Liste ist ZL null und alle Vorschläge verschwinden.
  var ZY = window.ZyklusKern, ZL = window.ZyklusListe || null;
  var ZY_G = [["w", "Weiblich"], ["m", "Männlich"], ["d", "Divers"], ["x", "Möchte ich nicht sagen"]];
  var ZY_PHASE = { menstruation: "Periode", follikel: "Nach der Periode", mitte: "Zyklusmitte", luteal: "Vor der Periode" };
  var ZY_STARK = [["tipps", "Nur Tipps", "Passende Rezepte stehen nur beim Zyklus"], ["rezepte", "Passende Rezepte zuerst", "Auch die Idee für heute richtet sich danach"], ["woche", "Ganze Woche danach planen", "Dazu auch der Wochenvorschlag"]];
  function zyDaten() { if (!istObjekt(S.zyklus) || !Array.isArray(S.zyklus.l)) S.zyklus = ZY.pruefen(S.zyklus); return S.zyklus; }
  function zyHeute() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function zyAn() { var z = zyDaten(); return z.an && z.g !== "m"; }
  function zyOhne() { return zyDaten().ohne || kpDaten().ziele.indexOf("schwanger") !== -1; }
  function zyStand() { return zyAn() && !zyOhne() ? ZY.stand(zyDaten().l, zyHeute()) : null; }
  function zyMerken() { UI.ideen = null; save("zyklus"); }
  function zyDatum(d, monat) { var x = new Date(d + "T12:00:00"); return x.getDate() + "." + (monat === false ? "" : " " + x.toLocaleDateString("de-DE", { month: "long" })); }
  function zySpanne(s) { return zyDatum(s.von, s.von.slice(0, 7) !== s.bis.slice(0, 7)) + " bis " + zyDatum(s.bis); }
  // Passt laut Liste: mindestens zwei Zutaten daraus, Zwiebel, Knoblauch und Zitrone zählen nicht
  function zyPasst(r, phase) {
    if (!ZL || !phase) return []; var l = ZL.passt((r.ingredients || []).filter(function (i) { return K.zaehltMit(i); }).map(function (i) { return K.einkaufsSchluessel(i); }), phase).markanteNamen;
    return l.length < 2 ? [] : l.map(function (n) { return /^[A-ZÄÖÜ]/.test(n) ? n : V.anzeige(n); }).filter(function (n, i, a) { return a.indexOf(n) === i; });
  }
  function zyRezepte(phase) { return kpEigene().map(function (e) { return { e: e, m: zyPasst(e.recipe, phase) }; }).filter(function (x) { return x.m.length; }).sort(function (a, b) { return b.m.length - a.m.length || (a.e.lastCooked || 0) - (b.e.lastCooked || 0); }); }
  function zyVorn(art) { var s = ZL && zyStand(), w = zyDaten().stark; return s && s.phase && (w === "woche" || art === "heute" && w === "rezepte") ? function (e) { return zyPasst(e.recipe, s.phase).length > 0; } : null; } // Startseite und Wochenvorschlag
  function zyWahl(l, wert, aktion, name) { return '<div class="group" role="radiogroup" aria-label="' + name + '">' + l.map(function (w) { var an = wert === w[0]; return '<button class="row" role="radio" aria-checked="' + an + '" data-a="' + aktion + '" data-v="' + w[0] + '" data-keep="1"><span class="main"><span class="title">' + w[1] + '</span>' + (w[2] ? '<span class="sub">' + w[2] + '</span>' : '') + '</span>' + (an ? ic("check") : '') + '</button>'; }).join("") + '</div>'; }
  function zySchalter(z) { return '<div class="group"><div class="row"><span class="main"><span class="title">Pille, schwanger oder Stillzeit</span><span class="sub">Dann rechnet die App keine Phasen aus</span></span><button class="toggle" role="switch" aria-checked="' + z.ohne + '" aria-label="Pille, schwanger oder Stillzeit" data-a="zy-ohne" data-keep="1"></button></div></div>'; }
  function zyInfo() { return erklaer("Zyklus in der Kombüse", '<p>Alles bleibt auf diesem Gerät. Es steht in keinem Link und in keinem Protokoll. In deine Sicherung kommt es nur, wenn sie mit einem Code verschlüsselt ist.</p><p>Die Tage sind geschätzt, aus deinen eigenen Einträgen. Bis zwei Zyklen da sind, rechnet die App mit 29 Tagen. <b>Nicht zur Verhütung geeignet.</b></p>' + (ZL ? '<p>„Passt laut Liste“ heißt nur: Das Gericht enthält Zutaten aus einer Lebensmittelliste je Zyklusphase. Dass Essen nach Phasen Beschwerden lindert, ist wissenschaftlich nicht gut belegt.</p>' : '') + '<p>Starke Schmerzen, sehr starke Blutungen oder eine Periode, die ausbleibt? Dann frag deine Arztpraxis.</p>'); }

  function zyProfil() {
    var z = zyDaten(); return '<section class="sec"><div class="sec-head"><h2>Geschlecht und Zyklus</h2>' + zyInfo() + '</div><div class="wrapchips" role="group" aria-label="Geschlecht">' + ZY_G.map(function (g) { var an = z.g === g[0]; return '<button class="chip' + (an ? ' on' : '') + '" data-a="zy-g" data-v="' + g[0] + '" data-keep="1" aria-pressed="' + an + '">' + g[1] + '</button>'; }).join("") + '</div>' +
      (z.g === "m" ? '' : '<div class="group">' + zyZeile() + '</div>') + '</section>';
  }
  function zyZeile() {
    var s = zyStand(); return '<button class="row" data-a="zy-auf">' + ic("clock") + '<span class="main"><span class="title">Zyklus</span><span class="sub">' + (!zyAn() ? (ZL ? 'Rezepte passend zur Phase' : 'Beginn und Ende eintragen') : zyOhne() ? 'An, ohne Phasen' : !s ? 'Noch nichts eingetragen' : 'Tag ' + s.tag + (s.phase ? ', ' + ZY_PHASE[s.phase] : '')) + '</span></span>' + ic("chev", "chev") + '</button>';
  }
  function zyklusSheet() {
    var z = zyDaten(), s = zyStand(), h = '<div class="sec-head kopfinfo"><h2>Zyklus</h2>' + zyInfo() + '</div>', zu = '<button class="btn soft" data-a="close-sheet">Fertig</button>';
    if (!zyAn()) { sheet(h + '<p class="small muted">Trag ein, wann deine Periode beginnt und endet. Es bleibt auf diesem Gerät.</p><button class="btn accent" data-a="zy-an">Einschalten</button>' + zu); return; }
    if (!zyOhne()) {
      h += '<section class="group kph"><b>' + (s ? 'Tag ' + s.tag + (s.phase ? ': ' + ZY_PHASE[s.phase] : '') : 'Noch nichts eingetragen') + '</b><span>' + (!s ? 'Wann hat deine letzte Periode begonnen?' : s.phase ? 'Nächste Periode etwa ' + zySpanne(s) + '.' : 'Deine Periode ist später dran als geschätzt. Trag sie ein, sobald sie beginnt.') + '</span>' +
        '<button class="btn accent" data-a="' + (s && s.laeuft ? 'zy-ende">Periode ist heute vorbei' : 'zy-beginn">Periode hat heute begonnen') + '</button>' + (UI.zyTag ? '<div class="addrow"><input class="input" type="date" id="zy-tag" max="' + zyHeute() + '" value="' + zyHeute() + '" aria-label="' + (s && s.laeuft ? 'Letzter Tag' : 'Erster Tag') + '"><button class="btn soft" data-a="' + (s && s.laeuft ? 'zy-ende' : 'zy-beginn') + '" data-tag="1">Eintragen</button></div>' : '<button class="btn soft" data-a="zy-tag">An einem anderen Tag</button>') + '</section>';
      if (ZL && s && s.phase) { var l = zyRezepte(s.phase).slice(0, 8), namen = ZL[s.phase].filter(function (x) { return !x.alltag; }).map(function (x) { return x.name; });
        h += '<section class="sec"><div class="sec-head"><h2>Passt laut Liste</h2></div><p class="small">' + esc(namen.slice(0, 8).join(", ")) + '</p>' + (namen.length > 8 ? erklaerZeile("info", "Ganze Liste", ZY_PHASE[s.phase], ZY_PHASE[s.phase], '<p>' + esc(namen.join(", ")) + '</p>') : '') +
          (l.length ? '<div class="group">' + l.map(function (x) { return '<button class="row" data-a="open" data-id="' + esc(x.e.id) + '"><span class="main"><span class="title">' + titelHtml(x.e) + '</span><span class="sub">Mit ' + esc(x.m.slice(0, 3).join(", ")) + '</span></span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div>' : '<p class="small muted">Dazu hast du noch kein passendes Rezept.</p>') + '</section>'; }
    } else h += '<p class="small muted">Mit Pille, in Schwangerschaft und Stillzeit rechnet die App keine Phasen aus.</p>';
    if (ZL && !zyOhne()) h += '<section class="sec"><div class="sec-head"><h2>Wie stark?</h2></div>' + zyWahl(ZY_STARK, z.stark, "zy-stark", "Wie stark") + '</section>';
    if (kpDaten().ziele.indexOf("schwanger") === -1) h += zySchalter(z);
    if (z.l.length) h += '<section class="sec"><div class="sec-head"><h2>Deine Einträge</h2></div><div class="group">' + z.l.slice(-6).reverse().map(function (x) { return '<div class="row"><span class="main"><span class="title">' + zyDatum(x.a) + (x.e ? ' bis ' + zyDatum(x.e) : '') + '</span></span><button class="iconbtn" data-a="zy-weg" data-v="' + x.a + '" aria-label="Eintrag vom ' + zyDatum(x.a) + ' löschen">' + ic("trash") + '</button></div>'; }).join("") + '</div></section>';
    sheet(h + '<button class="btn soft" data-a="zy-aus">Ausschalten</button><button class="btn ghost" data-a="zy-loeschen">Alles zum Zyklus löschen</button>' + zu);
  }
  function zyNeu() { render(); if ($("#layer .einf")) einfZeigen(); else if (UI.zyOrt === "zyklus") kpBleib(zyklusSheet); else kpBleib(profilSheet); }
  function zyKlick(a, el) {
    var z = zyDaten(), v = el.dataset.v, tag = $("#zy-tag") && el.dataset.tag ? $("#zy-tag").value : zyHeute(), x = z.l[z.l.length - 1], zur;
    if (a === "zy-auf") { UI.zyOrt = "zyklus"; UI.zyTag = false; UI.beiZu = null; zyklusSheet(); return; }
    if (a === "zy-g") { if (!ZY_G.some(function (g) { return g[0] === v; })) return; z.g = v; if (v === "m") z.an = false; if (!$("#layer .einf")) UI.zyOrt = "profil"; }
    else if (a === "zy-an") z.an = true;
    else if (a === "zy-aus") z.an = false;
    else if (a === "zy-wahl") z.an = v === "1";
    else if (a === "zy-ohne") z.ohne = !z.ohne;
    else if (a === "zy-stark") { if (ZY_STARK.some(function (w) { return w[0] === v; })) z.stark = v; }
    else if (a === "zy-tag") UI.zyTag = true;
    else if (a === "zy-beginn" || a === "zy-ende") {
      if (!ZY.gut(tag) || tag > zyHeute()) { toast("Wähle einen Tag bis heute"); return; } zur = standMerken(["zyklus"]); UI.zyTag = false;
      if (a === "zy-ende") { if (!x || tag < x.a || ZY.abstand(x.a, tag) > 20) { toast("Das passt nicht zum Beginn am " + (x ? zyDatum(x.a) : "")); return; } x.e = tag; }
      else if (x && ZY.abstand(x.a, tag) < 10 && ZY.abstand(x.a, tag) > -8) { x.a = tag; if (x.e && x.e < tag) x.e = ""; } // dieselbe Periode, Beginn berichtigt
      else z.l.push({ a: tag, e: "" });
      z.l = ZY.sauber(z.l); zyMerken(); zyNeu(); toastZurueck("Eingetragen", function () { zur(); UI.ideen = null; if ($("#layer .sheet") && UI.zyOrt === "zyklus") kpBleib(zyklusSheet); }); return;
    }
    else if (a === "zy-weg") z.l = z.l.filter(function (y) { return y.a !== v; });
    else if (a === "zy-loeschen") { S.zyklus = ZY.pruefen(null); zyMerken(); closeSheet(); render(); toast("Alles zum Zyklus ist gelöscht"); return; }
    zyMerken(); zyNeu();
  }

  // ---- Einführung: Geschlecht, Zyklus, wie stark, zum Schluss das ganze Profil (Jakob: später die letzte Seite vor der Bezahlseite)
  var ZY_EINF = ["geschlecht", "zyklus", "staerke"]; // werden nie gezählt und nie als letzte Seite gemerkt
  function zyEinfZeigen(k) { var z = zyDaten(); return k === "zyklus" ? z.g !== "m" : k === "staerke" ? !!ZL && zyAn() && !z.ohne : true; }
  function zyEinf(k) {
    var z = zyDaten();
    if (k === "geschlecht") return ['Welches Geschlecht hast du?', 'Danach richtet sich, ob wir nach dem Zyklus fragen.', zyWahl(ZY_G, z.g, "zy-g", "Geschlecht") + '<p class="small muted">Bleibt auf diesem Gerät.</p>'];
    if (k === "zyklus") return [ZL ? 'Soll dein Essen zum Zyklus passen?' : 'Willst du deinen Zyklus eintragen?', ZL ? 'Du trägst deine Periode ein, die App zeigt passende Rezepte.' : 'Du trägst Beginn und Ende deiner Periode ein.', zyWahl([["1", "Ja, gern", "Eintragen kannst du später im Profil"], ["0", "Nein, danke", ""]], z.an ? "1" : "0", "zy-wahl", "Zyklus") + (z.an ? zySchalter(z) : '') + zyInfo()];
    if (k === "staerke") return ['Wie stark halten wir uns daran?', 'Was du nicht isst, bleibt immer draußen.', zyWahl(ZY_STARK, z.stark, "zy-stark", "Wie stark")];
    var P = S.prefs, wort = function (l, v) { return (l.filter(function (x) { return x[0] === v; })[0] || ["", ""])[1]; }, kn = kinderListe().length, an = FUNKTIONEN.filter(function (f) { return f[0] !== "kompass" && fnAn(f[0]); }).map(function (f) { return f[1]; }), la = laeden().map(function (l) { return l.name; }).filter(function (n, i, a) { return a.indexOf(n) === i; });
    var l = [["personen", "Haushalt", !gewaehlt("persons") ? "Noch offen" : P.persons + (P.persons === 1 ? " Person" : kn ? " Erwachsene" : " Personen") + (kn ? ", " + kn + (kn === 1 ? " Kind" : " Kinder") : "")], ["ohne", "Ernährung", !gewaehlt("diet") ? "Noch offen" : P.diet === "alles" ? "Ich esse alles" : wort(OB_FRAGEN.diet.werte, P.diet)], ["ohne", "Mag ich nicht", P.ohne.join(", ") || "Nichts ausgeschlossen"], ["niveau", "Kochen", wort(NIVEAUS, P.niveau) || "Noch offen"], ["zeit", "Unter der Woche", P.zeitWoche ? "Bis " + P.zeitWoche + " Minuten" : gewaehlt("zeit") ? "Zeit egal" : "Noch offen"], ["", "Küche", geraeteZahl() + (geraeteZahl() === 1 ? " Gerät" : " Geräte")],
      ["laeden", "Läden", la.join(", ") || "Noch keine"], ["einkauf", "Dabei", an.join(", ") || "Nur Rezepte"], ["naehrwerte", "Kompass", kpAn() ? (kpZahlen() ? "Mit Zahlen" : "Ausgewogen") : "Aus"], ["design", "Aussehen", wort(TEILE.filter(function (t) { return t[0] === "farbe"; })[0][3], dz("farbe"))], ["geschlecht", "Geschlecht", z.g && z.g !== "x" ? wort(ZY_G, z.g) : "Keine Angabe"]];
    if (z.g !== "m") l.push(["zyklus", "Zyklus", !z.an ? "Aus" : z.ohne ? "An, ohne Phasen" : ZL ? wort(ZY_STARK, z.stark) : "An"]);
    var da = einfSeiten(); return [(P.name ? esc(P.name) + ', das' : 'Das') + ' ist deine Kombüse', 'Tippe an, was du ändern willst.', '<div class="group einfprofil">' + l.map(function (x) { var auf = x[0] && da.indexOf(x[0]) !== -1, t = '<span class="main"><span class="sub">' + x[1] + '</span><span class="title">' + esc(x[2]) + '</span></span>'; return auf ? '<button class="row" data-a="einf-zu" data-k="' + x[0] + '">' + t + ic("chev", "chev") + '</button>' : '<div class="row">' + t + '</div>'; }).join("") + '</div>'];
  }
