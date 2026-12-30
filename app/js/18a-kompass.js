  // ------------------------------------------------------------------ Kompass „Ausgewogen essen“ (Jakob, 26.12.2026)
  // Drei Stufen: aus, ausgewogen (Worte, vier Wochen), zahlen (dazu Werte, Durchschnitt, Tabelle). Gemerkt wird erst, wenn jemand eine der beiden letzten wählt.
  // S.kompass geht nur in die eigene Sicherungsdatei, nie ins Gelernte, ins Testprotokoll oder in geteilte Links. Regeln und Quellen: kern/ausgewogen-kern.js
  var KP = AusgewogenKern, KP_STUFEN = [["aus", "Aus", "Nur Rezepte, keine Nährwerte"], ["ausgewogen", "Ausgewogen", "Worte statt Zahlen: was über vier Wochen selten vorkam und welche deiner Rezepte passen. Mahlzeiten kannst du eintragen"], ["zahlen", "Mit Zahlen", "Dazu alle Nährwerte offen, Durchschnitt und eine Tabelle zum Herunterladen"]];
  var KP_MAHL = [["frueh", "Frühstück"], ["mittag", "Mittag"], ["abend", "Abend"], ["snack", "Snack"]], KP_WAHL = [["Frisch und knackig", ["gemuese", "obst", "nuss"]], ["Macht satt", ["getreide", "vollkorn", "kartoffel"]], ["Eiweiß", ["huelse", "milch", "ei", "fisch", "fleisch", "wurst"]]],
    KP_KURZ = { gemuese: "Gemüse", obst: "Obst", nuss: "Nüsse", getreide: "Nudeln, Reis", vollkorn: "Vollkorn", kartoffel: "Kartoffeln", huelse: "Linsen, Tofu", milch: "Milch, Käse", ei: "Ei", fisch: "Fisch", fleisch: "Fleisch", wurst: "Wurst" }, KP_PORTION = { fleisch: 120, fisch: 120, wurst: 30, gemuese: 110, obst: 110, kartoffel: 250 };
  function kpStufe() { var s = S.prefs.kompass; return /^(aus|ausgewogen|zahlen)$/.test(s) ? s : S.prefs.nutrition === false ? "aus" : ""; } // "" = noch nie gewählt: Nährwerte zum Aufklappen, gemerkt wird nichts
  // Eigener Reiter und eigener Schalter (Jakob, 26.12.2026): funktionen.kompass === false nimmt nur den Kompass weg, die Nährwerte bleiben, wie die Stufe es sagt
  function kpAn() { var s = kpStufe(); return (s === "ausgewogen" || s === "zahlen") && (S.prefs.funktionen || {}).kompass !== false; }
  function kpZahlen() { return kpStufe() === "zahlen"; }
  function kpDaten() { var k = S.kompass = istObjekt(S.kompass) ? S.kompass : {}; if (!Array.isArray(k.l)) k.l = []; if (!Array.isArray(k.ziele)) k.ziele = []; return k; }
  function kpOpt() { var k = kpDaten(); return { diet: S.prefs.diet, ziele: k.ziele, seit: k.seit, gezeigt: k.gezeigt }; }
  function kpGramm(r) { return KP.gramm(r, function (i) { return K.zutatGramm(i, NW); }); }
  function kpWerte(r) { var n = r.nutrition, w = {}; if (!n || !n.perServing || !n.reliable) return null; ["kcal", "protein", "carbs", "fat", "fiber", "iron", "calcium", "omega3"].forEach(function (k) { if (n.values[k] != null) w[k] = n.values[k]; }); return w; }
  function kpEintrag(id, t) { var e = S.recipes[id], b = teBasis(e.recipe), r = TE.teller(b, { fak: teOhneBeliebiges(b), gruppen: teGruppen }), x = { t: t, id: id, k: 1, n: titleOf(e).slice(0, 120), g: r.g, z: r.z }; if (b.o) { x.o = b.o; r.w = TE.voll(x) ? TE.summe(x.z, 1) : null; } if (kpZahlen() && r.w) x.w = r.w; return x; }
  function kpStufeSetzen(v, an) { // an = true: Kompass ausdrücklich gewünscht; ohne Angabe bleibt ein ausgeschalteter Kompass aus
    var war = kpAn(), k = kpDaten(); if (war && v === "aus") k.bis = Date.now(); if (an) S.prefs.funktionen = Object.assign({}, S.prefs.funktionen, { kompass: true }); S.prefs.kompass = v; S.prefs.nutrition = v !== "aus"; if (v === "aus") delete UI.filter["Nährwert-Fokus"]; save("prefs");
    if (kpAn() && !war) { // Was in den letzten vier Wochen gekocht wurde, steht schon an den Rezepten: damit beginnt der Kompass nicht bei null
      if (!k.seit) k.seit = Date.now(); entries().forEach(function (e) { if (e.lastCooked > Math.max(Date.now() - 28 * 864e5, k.geleert || 0, k.bis || 0) && !e.example && !k.l.some(function (x) { return x.id === e.id && tagKey(new Date(x.t)) === tagKey(new Date(e.lastCooked)); })) { var bu = buFinden(e.id, e.lastCooked); if (bu && bu.kb) teAufnehmen(bu); else k.l.push(kpEintrag(e.id, e.lastCooked)); } });
    }
    save("kompass");
  }
  function kpSchalten(an, el) { // Verlauf und Wünsche bleiben beim Ausschalten liegen
    if (an) kpStufeSetzen(kpZahlen() ? "zahlen" : "ausgewogen", true); else { if (kpAn()) { kpDaten().bis = Date.now(); save("kompass"); } S.prefs.funktionen = Object.assign({}, S.prefs.funktionen, { kompass: false }); save("prefs"); }
    render(); if ($("#layer .kpschalter")) kpBleib(profilSheet); else if (el) el.setAttribute("aria-checked", String(kpAn())); toast(an ? "Kompass an: unten im Menü" : kpDaten().ziele.indexOf("schwanger") !== -1 ? "Kompass aus, auch die Hinweise zur Schwangerschaft" : "Kompass aus");
  }
  // „Gekocht“ getippt: ein Eintrag je Kochen. Behalten wird gut ein Jahr, egal welche Stufe: Ein Wechsel darf nichts löschen
  function kpDarf(id) { return kpAn() && !!S.recipes[id] && !(esser(id) === "kind" && !S.prefs.kindKompass); }
  function kpKochen(id, t) {
    if (!kpDarf(id)) return; var k = kpDaten(), grenze = Date.now() - 400 * 864e5, da = fnAn("vorrat") ? null : k.l.filter(function (x) { return !x.k && x.id === id && tagKey(new Date(x.t)) === tagKey(new Date(t)); })[0];
    if (da) { da.k = 1; save("kompass"); return -1; } // ohne Vorrat: im Kompass schon gewählt und angepasst, „Gekocht“ meint dasselbe Mal
    k.l = k.l.filter(function (x) { return x.t > grenze; }); while (teEintrag(t)) t++; k.l.push(kpEintrag(id, t)); save("kompass"); return t;
  }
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
      (kpAn() ? '<div class="group"><button class="row" data-a="kp-zeigen">' + ic("compass") + '<span class="main"><span class="title">Kompass öffnen</span><span class="sub">Vier Wochen im Blick, Mahlzeiten und deine Wünsche</span></span>' + ic("chev", "chev") + '</button><div class="row"><span class="main"><span class="title">Tipp des Tages</span><span class="sub">Kleines Fenster beim Öffnen, passend zu deiner Ernährung</span></span><button class="toggle" role="switch" aria-checked="' + (S.prefs.kompassTipp !== false) + '" aria-label="Tipp des Tages" data-a="kp-tipp" data-keep="1"></button></div></div>' : '') + '</section>';
  }

  function kpPassend(h) { return kpListe().filter(function (x) { var da = KP.gruppen(x.g); return h.sucht.some(function (k) { return da.indexOf(k) !== -1; }) && !(h.ohne || []).some(function (k) { return da.indexOf(k) !== -1; }); }).sort(function (a, b) { return (a.e.lastCooked || 0) - (b.e.lastCooked || 0); }).slice(0, 12); }
  // Reiter „Kompass“; ist er aus, bietet ein kleines Fenster das Einschalten an (Suche in den Einstellungen)
  function kpOeffnen() { if (!kpAn()) { kpAusSheet(); return; } closeSheet(); UI.tab = "kompass"; UI.detail = null; UI.ort = null; UI.homeSuche = false; UI.kpSeite = ""; render(); window.scrollTo(0, 0); }
  function kpAusSheet() { sheet('<h2>Kompass</h2><p class="small muted">Er zeigt, was in deinen Gerichten der letzten vier Wochen selten vorkam, und findet passende Rezepte bei dir. Ohne Tagebuch und ohne Tagesziel. Gemerkt wird erst etwas, wenn er an ist, und nur auf diesem Gerät.</p><button class="btn accent" data-a="kp-an">Kompass einschalten</button><button class="btn soft" data-a="close-sheet">Schließen</button>'); }
  // Erste Seite nach Jakobs Artefakt „Kompass“ (27.12.2026): ein Bild, ein Hinweis, der Rest auf eigenen Seiten (UI.kpSeite). Erklärungen und Quellen stehen dort, nicht hier
  var KP_WORT = ["selten", "ab und zu", "oft"], KP_BLATT = { huelse: "Hülsenfrüchte", gemuese: "Gemüse", vollkorn: "Vollkorn", nuss: "Nüsse", fisch: "Fisch", omega: "Omega-3" };
  // Wunsch und Wirklichkeit (Jakob, 27.12.2026): Der Bogen am Rand markiert, worauf man achtet; reicht das Blatt heran, war es oft dabei. Darunter je Wunsch, in wie vielen Gerichten
  function kpZielStand(z) { return KP.zielStand(kpDaten().l.map(function (x) { return kpVoll(x); }), z); }
  // Einträge aus der Zeit ohne Zahlen: Werte aus den eigenen Zutaten, sonst aus dem Rezept
  function kpVoll(x) { if (x.w) return x; var p = x.p || 1, w = x.z ? TE.voll(x) ? TE.ausZeilen(x.z) : null : x.id && S.recipes[x.id] ? kpWerte(S.recipes[x.id].recipe) : null; if (!w) return x; var o = {}; Object.keys(w).forEach(function (k) { o[k] = (k === "kcal" ? Math.round(w[k] * p) : Math.round(w[k] * p * 100) / 100); }); return Object.assign({}, x, { w: o }); }
  function kpZielText(z, s) { return s.treffer + " von " + s.n + (z === "wfleisch" ? " ohne Fleisch" : ""); }
  function kpZielSaeulen(s) { return '<span class="kpwo" aria-hidden="true">' + s.wochen.map(function (w) { return '<i' + (w.n ? '' : ' class="leer"') + '><b style="height:' + (w.n ? Math.round(w.t / w.n * 100) : 0) + '%"></b></i>'; }).join("") + '</span>'; }
  function kpZiele(ziele) {
    var l = ziele.map(function (z) { return [z, kpZielStand(z)]; }).filter(function (x) { return x[1] && x[1].n; }); if (!l.length) return "";
    return '<div class="kpziele"><p class="small muted">So oft war dabei, worauf du achtest</p>' + l.map(function (x) { var t = KP.ZIELE.filter(function (y) { return y[0] === x[0]; })[0][1]; return '<button data-a="kp-seite" data-v="ziel:' + x[0] + '" aria-label="' + esc(t) + ': ' + kpZielText(x[0], x[1]) + ' Gerichten"><span class="t">' + esc(t) + '</span><span class="z">' + x[1].treffer + ' von ' + x[1].n + (x[0] === "wfleisch" ? ' ohne' : '') + '</span>' + kpZielSaeulen(x[1]) + '</button>'; }).join("") + '</div>';
  }
  function kpBild(r, ziele) {
    var achte = {}; (ziele || []).forEach(function (z) { (KP.ZIEL_BLATT[z] || []).forEach(function (k) { achte[k] = 1; }); });
    var W = [44, 70, 98], P = function (a, x) { return (170 + x * Math.cos(a)).toFixed(1) + " " + (140 + x * Math.sin(a)).toFixed(1); }, T = [[170, 26, "middle"], [286, 108, "start"], [240, 250, "start"], [100, 250, "end"], [54, 108, "end"]], n = 0;
    var h = [30, 64, 98].map(function (x) { return '<circle class="ring" cx="170" cy="140" r="' + x + '"/>'; }).join("") + r.l.map(function (b, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / 5, w = W[b.s], t = T[i]; if (b.k === r.zeigt) n = i * 72;
      return '<g data-a="kp-seite" data-v="' + b.k + '" role="button" tabindex="0" aria-label="' + KP_BLATT[b.k] + ': ' + KP_WORT[b.s] + (achte[b.k] ? ", darauf achtest du" : "") + '"><path fill="transparent" d="M170 140L' + P(a - .62, 126) + 'A126 126 0 0 1 ' + P(a + .62, 126) + 'Z"/><path class="blatt s' + b.s + '" d="M170 140L' + P(a - .5, w) + 'A' + w + ' ' + w + ' 0 0 1 ' + P(a + .5, w) + 'Z"/><text x="' + t[0] + '" y="' + t[1] + '" text-anchor="' + t[2] + '">' + KP_BLATT[b.k] + '</text>' + (achte[b.k] ? '<path class="achte' + (b.s === 2 ? ' da' : '') + '" d="M' + P(a - .5, 105) + 'A105 105 0 0 1 ' + P(a + .5, 105) + '"/>' : '') + '</g>';
    }).join("");
    return '<svg class="kpbild" viewBox="-30 6 400 256" role="group" aria-label="Deine vier Wochen als Kompass">' + h + (r.zeigt ? '<path class="nadel" transform="rotate(' + n + ' 170 140)" d="M170 58L178 140L170 160L162 140Z"/>' : '') + '<circle class="mitte" cx="170" cy="140" r="6"/></svg>';
  }
  function kpZeile(v, titel, sub, icon) { return '<button class="row" data-a="kp-seite" data-v="' + v + '">' + ic(icon) + '<span class="main"><span class="title">' + titel + '</span><span class="sub">' + esc(sub) + '</span></span>' + ic("chev", "chev") + '</button>'; }
  // ---- Fokus: vier Kacheln, genau eine ist an
  var KP_FOKUS = [["", "Ausgewogen", "Von allem etwas", "gemuese"], ["eiweiss", "Eiweißreich", "Hülsenfrüchte, Fisch, Milch", "huelse"], ["ballast", "Ballaststoffreich", "Vollkorn, Linsen, Gemüse", "vollkorn"], ["abnehmen", "Abnehmen", "Bei Adipositas", "obst"]];
  function kpFokusAn(k) { return KP.FOKUS.filter(function (f) { return k.ziele.indexOf(f) !== -1; }); }
  function kpZielSatz(ziele) { var f = KP_FOKUS.filter(function (x) { return x[0] ? ziele.indexOf(x[0]) !== -1 : !ziele.some(function (z) { return KP.FOKUS.indexOf(z) !== -1; }); }).map(function (x) { return x[1]; }); return "Fokus: " + f.concat(ziele.filter(function (z) { return KP.FOKUS.indexOf(z) === -1; }).map(function (z) { return KP.ZIELE.filter(function (y) { return y[0] === z; })[0][1]; })).join(", "); }
  function kpFokusKacheln(k) {
    var da = kpFokusAn(k); return '<section class="sec kpwahl kpfokus" role="group" aria-label="Mein Fokus"><h2>Mein Fokus</h2><div>' + KP_FOKUS.map(function (f) { var an = f[0] ? da.indexOf(f[0]) !== -1 : !da.length; return '<button data-a="kp-fokus" data-z="' + f[0] + '" aria-pressed="' + an + '">' + kpGruppenBild(f[3]) + '<span>' + f[1] + '<small>' + f[2] + '</small></span>' + (an ? '<i aria-hidden="true">' + ic("check") + '</i>' : '') + '</button>'; }).join("") + '</div></section>';
  }
  function kpFokusSetzen(k, z) {
    if (z && KP.FOKUS.indexOf(z) === -1) return; if (z === "abnehmen" && k.ziele.indexOf("schwanger") !== -1) { toast("In der Schwangerschaft bitte nicht abnehmen. Sprich mit deiner Praxis"); return; }
    k.ziele = k.ziele.filter(function (x) { return KP.FOKUS.indexOf(x) === -1; }); if (z) k.ziele.push(z); save("kompass"); render();
  }
  // Was die Kombüse dazu nicht weiß: Kalorienziel und Behandlung gehören in die Praxis
  function kpAbnehmen() {
    return '<section class="group kph"><b>Hol dir Hilfe dazu</b><span>Adipositas ist eine Krankheit, ab einem BMI von 30. Behandelt wird sie langfristig, mit Ernährung, Bewegung und Verhalten zusammen. Deine Arztpraxis hilft dir weiter.</span>' + kpQuelle("adipositas") + '</section>' + erklaer("Für wen das nicht passt", '<p>Nicht für Kinder, Jugendliche, in Schwangerschaft und Stillzeit oder bei einer Essstörung. Mit Diabetes oder Medikamenten vorher in der Praxis fragen.</p><p>Die App nennt dir kein Kalorienziel, denn dafür kennt sie dich nicht gut genug. Bei den Rezepten stehen die mit wenig Kalorien je Portion vorn.</p>', "Für wen das nicht passt");
  }
  function kpHeuteListe(k) { var heute = tagKey(new Date()); return k.l.filter(function (x) { return tagKey(new Date(x.t)) === heute; }); }
  function viewKompass() {
    if (UI.kpSeite) return kpUnterseite(UI.kpSeite); var seit = Date.now(); setTimeout(function () { if (!(UI.finger > seit)) kpTipp(); }, 350); // nur, wenn noch nichts angetippt wurde
    var k = kpDaten(), a = kpAuswertung(), r = KP.rose(a, S.prefs.diet), x = a.hinweise[0], h = "", heute = kpHeuteListe(k), ziele = k.ziele.filter(function (z) { return z !== "schwanger"; });
    h += '<button class="btn accent" data-a="kp-mahl">' + ic("plus") + 'Mahlzeit eintragen</button>';
    h += '<section class="group kpkopf"><div class="sec-head"><h2>Deine letzten vier Wochen</h2>' + erklaer("So liest du das Bild", '<p>Je länger ein Blatt, desto öfter war es dabei. Die Nadel zeigt auf das, was öfter sein darf. Tippe ein Blatt an, dann siehst du Empfehlung, Quelle und passende Rezepte.</p>' + (ziele.length ? '<p>Der Bogen am Rand zeigt, worauf du achtest. Reicht das Blatt bis dorthin, war es oft dabei. Die vier Säulen darunter sind die vier Wochen: je voller, desto mehr Gerichte passten.</p>' : '') + '<p>Ein einzelner Tag entscheidet nichts, die Mischung über Wochen zählt.</p>') + '</div>' + kpBild(r, ziele) + kpZiele(ziele) + '</section>';
    if (kpZahlen()) h += kzKarte(k);
    if (!a.genug) h += '<section class="group kph"><b>' + (a.n ? 'Noch ' + a.fehlen + (a.fehlen === 1 ? ' Gericht' : ' Gerichte') : 'Koch erst einmal los') + '</b><span>Ab ' + KP.MIN_GERICHTE + ' Gerichten zeigt die Nadel eine Richtung.</span></section>';
    else if (!x) h += '<section class="group kph"><b>Schön gemischt</b><span>Von allem war etwas dabei. Weiter so.</span></section>';
    else { var p = kpPassend(x)[0]; h += '<section class="group kph"><b>' + esc(x.titel) + '</b><span>' + (p ? esc(titleOf(p.e)) + ' passt gut.' : 'Dazu hast du noch kein Rezept.') + '</span><button class="btn soft" data-a="kp-seite" data-v="' + x.k + '">' + (p ? 'Rezepte ansehen' : 'Mehr dazu') + '</button></section>'; }
    h += '<div class="group">' + kpZeile("ziele", "Worauf ich achte", kpZielSatz(ziele), "check") +
      (k.ziele.indexOf("schwanger") !== -1 ? kpZeile("schwanger", "Schwangerschaft", "Offizielle Hinweise", "heart") : '') +
      (zyAn() ? zyZeile() : '') + kpZeile("heute", "Heute", heute.length ? heute.map(kpName).join(", ") : "Noch nichts eingetragen", "clock") +
      (kpZahlen() ? kpZeile("zahlen", "Statistik", "Nach Tag, Gericht und Zutat", "scale") : '<button class="row" data-a="kz-an">' + ic("scale") + '<span class="main"><span class="title">Zahlen einschalten</span><span class="sub">Nach Tag, Gericht und Zutat</span></span>' + ic("chev", "chev") + '</button>') + '</div>';
    return '<header class="topbar"><h1>Kompass</h1>' + kpInfo() + '</header><div class="kpseite">' + h + '<p class="small muted kpfuss">Für gesunde Erwachsene. Ersetzt keinen ärztlichen Rat.</p></div>';
  }
  function kpInfo() { return erklaer("So funktioniert der Kompass", '<p>Er vergleicht deine letzten vier Wochen mit den Empfehlungen der Deutschen Gesellschaft für Ernährung (DGE).</p><p>Die App sieht nur, was du hier kochst oder einträgst. Was du auswärts isst und nicht einträgst, fehlt. ' + (kinderListe().length ? 'Gerichte nur für Kinder zählen ' + (S.prefs.kindKompass ? 'mit' : 'nicht mit') + '. ' : '') + 'Die Empfehlungen gelten für gesunde Erwachsene und sagen nicht, ob dir etwas fehlt. Das kann nur eine Ärztin oder ein Arzt klären. Stand der Quellen: ' + KP.STAND + '.</p>'); }
  // Was die DGE je Gruppe rät: kurz, die Quelle steht darunter
  var KP_RAT = { huelse: ["Mindestens einmal in der Woche Linsen, Bohnen, Erbsen oder Kichererbsen.", "huelse"], gemuese: ["Fünf Portionen Obst und Gemüse am Tag, je etwa 110 Gramm.", "kreis"], vollkorn: ["Mindestens ein Drittel von Brot, Nudeln, Reis und Mehl.", "kreis"], nuss: ["Etwa 25 Gramm am Tag, auch Kerne und Samen.", "huelse"], fisch: ["Ein- bis zweimal in der Woche. Ohne Fisch: Leinöl, Rapsöl und Walnussöl.", "fisch"], omega: ["Leinöl, Rapsöl, Walnüsse, Lein- oder Hanfsamen.", "vegan"], blatt: ["Spinat, Brokkoli oder Grünkohl liefern Eisen und Calcium.", "kreis"], fleisch: ["Höchstens 300 Gramm Fleisch und Wurst in der Woche.", "fleisch"] };
  function kpSeiteKopf(t, info) { return '<header class="topbar kpunter"><button class="iconbtn" data-a="kp-seite-zu" aria-label="Zurück zum Kompass">' + ic("back") + '</button><h1>' + esc(t) + '</h1>' + (info || "") + '</header>'; }
  function kpUnterseite(v) {
    var k = kpDaten(), leer = '<p class="small muted">Dazu hast du noch kein passendes Rezept.</p>';
    if (KP_RAT[v]) {
      var a = kpAuswertung(), h = a.hinweise.filter(function (x) { return x.k === v; })[0], b = KP.rose(a, S.prefs.diet).l.filter(function (x) { return x.k === v; })[0], l = kpPassend(h || { sucht: [v] });
      return kpSeiteKopf(KP_BLATT[v] || KP.GRUPPEN[v][0]) + '<div class="kpseite">' + (a.genug ? '<section class="group kph"><b>In vier Wochen: ' + (b ? KP_WORT[b.s] : h && h.art === "viel" ? "oft" : "selten") + '</b><span>' + esc(h ? h.text : "In " + a.n + " Gerichten " + (a.zahl[v] === 1 ? "einmal" : a.zahl[v] + "-mal") + ".") + '</span></section>' : '') +
        '<section class="group kph"><b>Empfohlen</b><span>' + esc(KP_RAT[v][0]) + '</span>' + kpQuelle(KP_RAT[v][1]) + '</section><section class="sec"><div class="sec-head"><h2>Passt aus deinen Rezepten</h2></div>' + (l.length ? kpRezeptZeilen(l.slice(0, 8)) : leer) + '</section></div>';
    }
    if (v === "ziele") return kpSeiteKopf("Worauf ich achte") + '<div class="kpseite">' + kpFokusKacheln(k) + '<div class="sec-head"><h2>Außerdem achte ich auf</h2></div><div class="wrapchips">' + KP.ZIELE.map(function (z) { if (KP.FOKUS.indexOf(z[0]) !== -1) return ""; var an = k.ziele.indexOf(z[0]) !== -1; if (z[0] === "wfleisch" && /^veg/.test(S.prefs.diet) && !an) return ""; return '<button class="chip' + (an ? " on" : "") + '" data-a="kp-ziel" data-z="' + z[0] + '" aria-pressed="' + an + '">' + esc(z[1]) + '</button>'; }).join("") + '</div>' +
      (k.ziele.length ? '<div class="group">' + KP.ZIELE.filter(function (z) { return k.ziele.indexOf(z[0]) !== -1; }).map(function (z) { return kpZeile(z[0] === "schwanger" ? "schwanger" : "ziel:" + z[0], esc(z[1]), z[0] === "schwanger" ? "Offizielle Hinweise" : "Erklärung und Rezepte", z[0] === "schwanger" ? "heart" : "check"); }).join("") + '</div>' : '<p class="small muted">Wochenvorschläge richten sich ein wenig danach.</p>') + '</div>';
    if (v === "schwanger") return kpSeiteKopf("Schwangerschaft") + '<div class="kpseite"><section class="group kpk"><ul class="tippliste">' + KP.SCHWANGER.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul></section><p class="small">An jedem Rezept steht jetzt oben, worauf du achten solltest.</p>' + erklaer("Was die App dabei nicht kann", '<p>Die App liest dafür nur Zutaten und Schritte und kann etwas übersehen. Besprich alles mit deiner Ärztin, deinem Arzt oder deiner Hebamme.</p>', "Grenzen") + '<div class="kpquellen">' + kpQuelle("schwanger") + kpQuelle("roh") + kpQuelle("gegart") + '</div></div>';
    if (v.indexOf("ziel:") === 0 && KP.ZIEL[v.slice(5)]) { var z = KP.ZIELE.filter(function (y) { return y[0] === v.slice(5); })[0], p = KP.passend(kpListe(), z[0]).slice(0, 8); var st = kpZielStand(z[0]); return kpSeiteKopf(z[1]) + '<div class="kpseite">' + (st && st.n ? '<section class="group kph kpzs"><b>In vier Wochen: ' + kpZielText(z[0], st) + '</b>' + kpZielSaeulen(st) + '<span>' + (st.treffer ? 'Zuletzt: ' + esc(st.l.map(kpName).filter(function (n, i, a) { return a.indexOf(n) === i; }).slice(0, 3).join(", ")) : 'Bisher war nichts Passendes dabei.') + '</span></section>' : '') + '<section class="group kph"><span>' + esc(z[2].text) + '</span>' + kpQuelle(z[2].q) + '</section>' + (z[0] === "abnehmen" ? kpAbnehmen() : '') + '<section class="sec"><div class="sec-head"><h2>Passt aus deinen Rezepten</h2></div>' + (p.length ? kpRezeptZeilen(p) : leer) + '</section></div>'; }
    if (v === "heute") return kpSeiteKopf("Heute") + '<div class="kpseite">' + kpHeute(k) + (k.l.length && !kpZahlen() ? '<button class="btn ghost" data-a="kp-leeren">Verlauf löschen</button>' : '') + '</div>';
    if (v === "zahlen" && kpZahlen()) return kzSeite(k);
    UI.kpSeite = ""; return viewKompass();
  }
  // Wissens-Tipp: nur beim Öffnen des Kompasses, höchstens einmal am Tag, abschaltbar (Jakob, 26.12.2026)
  function kpTipp() {
    var k = kpDaten(), heute = tagKey(new Date()); if (UI.tab !== "kompass" || UI.detail || UI.kpSeite || !kpAn() || S.prefs.kompassTipp === false || k.tipp === heute || $("#layer").innerHTML || $("#tipp").innerHTML || UI.einf) return;
    k.tipp = heute; save("kompass"); var a = kpAuswertung(), w = KP.happen(Date.now() - new Date().getTimezoneOffset() * 6e4, S.prefs.diet, a.hinweise.map(function (x) { return x.k; }).concat(k.ziele)), g = w.zu.filter(function (z) { return KP_RAT[z] && z !== "fleisch"; }), r = g.length ? kpPassend({ sucht: g, ohne: /fleisch/.test(w.zu.join()) ? ["fleisch", "wurst"] : [] })[0] : null; // dazu gleich ein eigenes Rezept
    tippAuf(w.titel, '<p>' + esc(w.text) + '</p>' + (r ? '<div class="group"><button class="row" data-a="kp-tipp-rezept" data-id="' + esc(r.e.id) + '">' + ic("flame") + '<span class="main"><span class="title">' + esc(titleOf(r.e)) + '</span><span class="sub">Passt dazu, aus deinen Rezepten</span></span>' + ic("chev", "chev") + '</button></div>' : '') + kpQuelle(w.q) + '<button class="btn ghost" data-a="kp-tipp-aus">Nicht mehr zeigen</button>'); var b = $("#tipp .btn.soft"); if (b) b.textContent = "Alles klar";
  }

  function kpGruppenBild(g) { return '<img src="bilder/gruppe-' + g + '.jpg" alt="" width="420" height="300" decoding="async">'; }
  // Kleines Bild zum Eintrag: Foto des Rezepts, sonst die typische Gruppe (Lachs mit Brokkoli: Fisch)
  function kpKlein(x) {
    var e = x.id && S.recipes[x.id], u = e && bildUrl(e), d = KP.gruppen(x.g || {}), g = ["fisch", "fleisch", "wurst", "huelse", "ei", "vollkorn", "kartoffel", "getreide", "gemuese", "obst", "milch", "nuss"].filter(function (y) { return d.indexOf(y) !== -1; })[0];
    return '<span class="kpklein" aria-hidden="true">' + (u ? '<img src="' + esc(u) + '" alt="" decoding="async">' : g ? kpGruppenBild(g) : ic("compass")) + '</span>';
  }
  // ---- Stufe „Mit Zahlen“: Mahlzeiten, Durchschnitt, Tabelle
  function kpName(x) { return x.n || (x.id && S.recipes[x.id] ? titleOf(S.recipes[x.id]) : "Gericht"); }
  function kpHeute(k) {
    var heute = tagKey(new Date()), l = k.l.filter(function (x) { return tagKey(new Date(x.t)) === heute; }).map(kpZahlen() ? kpVoll : function (x) { return x; }), mit = l.filter(function (x) { return x.w && x.w.kcal != null; }), sum = function (f) { return Math.round(mit.reduce(function (s, x) { return s + (x.w[f] || 0); }, 0)); };
    return '<section class="sec"><div class="sec-head"><h2>Heute</h2>' + (!kpZahlen() ? '<span class="small muted">wenn du magst</span>' : mit.length ? '<span class="small muted">' + sum("kcal") + ' kcal · ' + sum("protein") + ' g Eiweiß</span>' : '') + '</div><div class="group">' + l.map(function (x) { var m = KP_MAHL.filter(function (y) { return y[0] === x.m; })[0]; return '<div class="row"><button class="vezeile" data-a="kp-eintrag" data-t="' + (+x.t) + '">' + kpKlein(x) + '<span class="main"><span class="title">' + esc(kpName(x)) + '</span><span class="sub">' + esc([m ? m[1] : x.k ? "Gekocht" : "", !kpZahlen() ? KP.gruppen(x.g).slice(0, 3).map(function (g) { return KP.GRUPPEN[g][0]; }).join(", ") : x.w && x.w.kcal != null ? Math.round(x.w.kcal) + " kcal" : "ohne Zahlen", x.p ? fmtKomma(x.p) + " Portionen" : ""].filter(Boolean).join(" · ")) + '</span></span></button><button class="ibtn" data-a="kp-weg" data-t="' + (+x.t) + '" aria-label="' + esc(kpName(x)) + ' entfernen">' + ic("x") + '</button></div>'; }).join("") +
      '<button class="row" data-a="kp-mahl">' + ic("plus") + '<span class="main"><span class="title">Mahlzeit eintragen</span><span class="sub">Eigenes Rezept oder nur, was drin war</span></span>' + ic("chev", "chev") + '</button></div></section>';
  }
  function zahlDe(n, ein, mehr) { return n + " " + (n === 1 ? ein : mehr); }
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
    return erklaerZeile("info", l.length ? "Schwangerschaft: darauf achten" : "Schwangerschaft: bitte selbst prüfen", l.length ? l.map(function (w) { return w.name; }).join(", ") : "Die App hat nichts gefunden, übersieht aber manches", l.length ? "Schwangerschaft: darauf achten" : "Schwangerschaft: bitte selbst prüfen", h, "ssw");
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
    else if (a === "kp-seite") { UI.kpVon = UI.kpSeite || ""; UI.kpSeite = el.dataset.v; if (UI.kpSeite === "zahlen") kzStart(); render(); window.scrollTo(0, 0); }
    else if (a === "kp-seite-zu") { UI.kpSeite = UI.kpVon === "ziele" && UI.kpSeite !== "ziele" ? "ziele" : ""; UI.kpVon = ""; render(); window.scrollTo(0, 0); }
    else if (a === "kp-tipp") { S.prefs.kompassTipp = S.prefs.kompassTipp === false; save("prefs"); kpBleib(profilSheet); }
    else if (a === "kp-tipp-aus") { S.prefs.kompassTipp = false; save("prefs"); tippZu(); toast("Wieder einschalten: Ich & Haushalt, „Tipp des Tages“"); }
    else if (a === "kp-tipp-rezept") { tippZu(true); if (S.recipes[id]) { UI.detail = id; render(); window.scrollTo(0, 0); } }
    else if (a === "kp-fokus") kpFokusSetzen(k, el.dataset.z);
    else if (a === "kp-ziel") { var z = el.dataset.z, i = k.ziele.indexOf(z); if (!KP.ZIEL[z]) return; if (z === "schwanger" && i === -1 && k.ziele.indexOf("abnehmen") !== -1) { k.ziele = k.ziele.filter(function (x) { return x !== "abnehmen"; }); toast("Fokus „Abnehmen“ ist jetzt aus"); } if (i === -1) k.ziele.push(z); else k.ziele.splice(i, 1); save("kompass"); render(); }
    else if (a === "kp-karte-rezepte") kpRezepteSheet(kpAuswertung().hinweise.filter(function (h) { return k.karte && h.k === k.karte.k; })[0]);
    else if (a === "kp-schnell") { UI.tab = "rezepte"; UI.cat = null; UI.liste = null; UI.homeSuche = true; UI.sucheDirekt = true; UI.chip = "schnell"; render(); window.scrollTo(0, 0); }
    else if (a === "kp-karte-weg") { if (k.karte) k.karte.weg = 1; save("kompass"); render(); }
    else if (a === "kp-b12") { k.b12 = Date.now(); save("kompass"); render(); }
    else if (a === "nw-auf") { UI.nwAuf = UI.nwAuf === id ? null : id; render(); }
    else if (/^kp-mahl/.test(a)) kpMahlKlick(a, el, k, id);
    else if (a === "kp-eintrag") { var ke = teEintrag(+el.dataset.t); if (ke && !(ke.k && S.recipes[ke.id] && teWieder(ke.id, ke.t))) teAnpassen(ke.t); }
    else if (a === "kp-weg") { var zur = standMerken(["kompass"]), t = +el.dataset.t; k.l = k.l.filter(function (y) { return y.t !== t; }); save("kompass"); render(); toastZurueck("Entfernt", zur); }
    else if (a === "kp-leeren") { if (!el.dataset.ok) { el.dataset.ok = "1"; (el.querySelector(".title") || el).textContent = "Wirklich löschen? Noch einmal tippen"; return; } var alt = standMerken(["kompass"]); k.l = []; k.geleert = Date.now(); delete k.karte; save("kompass"); render(); toastZurueck("Verlauf gelöscht", alt); }
    else if (a === "kp-tabelle") kpTabelle(k);
  }
  function kpTabelle(k) {
    var text = KP.tabelle(k.l.map(function (x) { return Object.assign({}, x, { n: kpName(x) }); })), name = "Kombuese-Kompass.csv"; if (/claude|claudeusercontent/.test(location.hostname)) { toast("Herunterladen funktioniert in der installierten App"); return; }
    var weg = function () { try { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast("Tabelle gespeichert"); } catch (e) { toast("Herunterladen ist hier nicht möglich"); } };
    try { var file = new File([text], name, { type: "text/csv" }); if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).then(function () { toast("Tabelle gespeichert"); }, function (e) { if (e && e.name !== "AbortError") weg(); }); return; } } catch (e) { /* weiter mit Download */ } weg();
  }
