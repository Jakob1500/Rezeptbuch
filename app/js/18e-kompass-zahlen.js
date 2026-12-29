  // ------------------------------------------------------------------ Kompass, Seite „Zahlen“ (Jakob, 29.12.2026: „detaillierte Aufschlüsselung, gute Übersicht, interaktiv“)
  // Ein Satz, ein Bild, dann die Liste dazu. Antippen führt vier Wochen → Woche → Tag → Gericht → Zutat. Kein Tagesziel, keine Note
  var KZ = { kcal: ["Kalorien", "kcal", 0], protein: ["Eiweiß", "g", 0], carbs: ["Kohlenhydrate", "g", 0], fat: ["Fett", "g", 0], fiber: ["Ballaststoffe", "g", 1], iron: ["Eisen", "mg", 1], calcium: ["Calcium", "mg", 0], omega3: ["Omega-3", "g", 1] };
  var KZ_RAT = { fiber: ["Die DGE empfiehlt mindestens 30 Gramm am Tag.", "ballast"], calcium: ["Die DGE empfiehlt Erwachsenen 1000 Milligramm am Tag.", "calcium"] };
  function kzStand() { return UI.kz = UI.kz || { feld: "kcal", art: "woche", n: 0, tag: null, auf: null, nach: "zutat" }; }
  function kzStart() { var z = kzStand(); z.n = 0; z.auf = null; z.tag = null; }
  function kzWert(v, f, kurz) { var k = KZ[f], s = Math.max(0, v), r = k[2] && s < 100 ? Math.round(s * 10) / 10 : Math.round(s); return r.toLocaleString("de-DE") + (kurz ? "" : " " + k[1]); }
  function kzDatum(t, o) { return new Date(t).toLocaleDateString("de-DE", o); }
  function kzTitel(z, raum) {
    if (z.art === "tag") return z.n === 0 ? "Heute" : z.n === -1 ? "Gestern" : kzDatum(raum.von, { weekday: "long", day: "numeric", month: "long" }); if (z.art === "woche" && !z.n) return "Diese Woche"; if (z.art === "woche" && z.n === -1) return "Letzte Woche";
    var a = new Date(raum.von), b = new Date(raum.tage[raum.tage.length - 1]); return a.getDate() + "." + (a.getMonth() === b.getMonth() ? "" : " " + kzDatum(a, { month: "long" })) + " bis " + b.getDate() + ". " + kzDatum(b, { month: "long" });
  }
  // Säulen: je Tag, bei vier Wochen je Woche (Schnitt pro Tag). Die Teile einer Säule sind die Gerichte
  function kzBild(z, l) {
    var max = Math.max.apply(null, l.map(function (d) { return d.v; }).concat(1));
    return '<div class="kzbild" role="group" aria-label="' + KZ[z.feld][0] + (z.art === "monat" ? ' je Woche, Schnitt pro Tag' : ' je Tag') + '">' + l.map(function (d) {
      return '<button data-a="kz-saeule" data-n="' + d.nr + '" aria-pressed="' + !!d.an + '"' + (d.zukunft ? ' disabled' : '') + ' aria-label="' + esc(d.lang) + ': ' + (d.mit ? kzWert(d.v, z.feld) : 'keine Zahlen') + '"><span class="z">' + (d.mit && (d.an || l.length < 5) ? kzWert(d.v, z.feld, true) : '') + '</span><span class="s">' + (d.mit ? d.teile.map(function (v) { return '<i style="height:' + (v / max * 100).toFixed(2) + '%"></i>'; }).join("") : '') + '</span><span class="t">' + esc(d.kurz) + '</span></button>';
    }).join("") + '</div>';
  }
  function kzTeile(l, feld) { return l.filter(function (x) { return x.w && x.w[feld] > 0; }).map(function (x) { return x.w[feld]; }); }
  function kzAnteil(v, ganz) { return '<span class="kzan" aria-hidden="true"><i style="width:' + Math.max(1, Math.min(100, ganz > 0 ? v / ganz * 100 : 0)).toFixed(1) + '%"></i></span>'; }
  function kzZutaten(x, feld) {
    var q = TE.quellen([x], feld, "zutat"), l = q.l.slice(0, 6), rest = q.l.slice(6).reduce(function (s, y) { return s + y.v; }, 0) + q.offen;
    return '<div class="kzdrin">' + (l.length ? l.map(function (y) { return '<div><span>' + esc(y.n) + ' <small>' + mengeKurz(Math.max(1, Math.round(y.g)), "", y.n) + '</small></span><b>' + kzWert(y.v, feld) + '</b>' + kzAnteil(y.v, q.summe) + '</div>'; }).join("") + (rest >= (KZ[feld][2] ? 0.1 : 1) ? '<div><span>Alles andere</span><b>' + kzWert(rest, feld) + '</b></div>' : '') : '<p class="small muted">Dazu gibt es keine Zutaten mit Zahlen.</p>') +
      '<button class="btn soft" data-a="kp-eintrag" data-t="' + (+x.t) + '">Mengen anpassen</button></div>';
  }
  function kzGerichte(d, z) {
    if (!d.l.length) return '<p class="small muted">Nichts eingetragen.</p>';
    return '<div class="group kzliste">' + d.l.map(function (x) {
      var m = KP_MAHL.filter(function (y) { return y[0] === x.m; })[0], da = x.w && x.w[z.feld] != null, auf = z.auf === x.t;
      return '<div class="kzg"><button class="row" data-a="kz-gericht" data-t="' + (+x.t) + '" aria-expanded="' + auf + '">' + kpKlein(x) + '<span class="main"><span class="title">' + esc(kpName(x)) + '</span><span class="sub">' + esc([m ? m[1] : x.k ? "Gekocht" : "", x.p ? fmtKomma(x.p) + " Portionen" : ""].filter(Boolean).join(" · ") || "Eingetragen") + '</span></span><b class="kzv">' + (da ? kzWert(x.w[z.feld], z.feld) : 'offen') + '</b>' + ic("chev", "chev") + '</button>' + (auf ? da ? kzZutaten(x, z.feld) : '<div class="kzdrin"><p class="small muted">' + (x.o && x.o.length ? 'Menge fehlt: ' + esc(x.o.join(", ")) + '.' : x.o ? 'Zu wenige Zutaten mit bekannten Nährwerten.' : 'Keine Mengen eingetragen.') + '</p><button class="btn soft" data-a="kp-eintrag" data-t="' + (+x.t) + '">' + (x.o && !x.o.length ? 'Mengen anpassen' : 'Mengen eintragen') + '</button></div>' : '') + '</div>';
    }).join("") + '</div>';
  }
  function kzMahlzeit(x) { var m = KP_MAHL.filter(function (y) { return y[0] === x.m; })[0], h = new Date(x.t).getHours(); return m ? m[1] : h < 11 ? "Frühstück" : h < 15 ? "Mittag" : h < 17 ? "Snack" : "Abend"; }
  function kzQuellen(l, z) {
    var q = TE.quellen(l, z.feld, z.nach === "zutat" ? "zutat" : "gericht", z.nach === "mahlzeit" ? kzMahlzeit : kpName), top = q.l.slice(0, z.mehr ? 20 : 5); if (!q.summe) return "";
    return '<section class="sec"><div class="sec-head"><h2>Woher es kommt</h2></div><div class="seg" role="group" aria-label="Woher es kommt">' + [["zutat", "Zutaten"], ["gericht", "Gerichte"], ["mahlzeit", "Mahlzeiten"]].map(function (y) { return '<button data-a="kz-nach" data-v="' + y[0] + '" aria-pressed="' + (z.nach === y[0]) + '">' + y[1] + '</button>'; }).join("") + '</div><div class="group kzdrin kzq">' + (top.length ? '' : '<p class="small muted">Dazu gibt es keine Zutaten mit Zahlen.</p>') +
      top.map(function (y) { return '<div><span>' + esc(y.n) + (y.mal > 1 ? ' <small>' + y.mal + '-mal</small>' : '') + '</span><b>' + Math.max(1, Math.round(y.v / q.summe * 100)) + ' %</b>' + kzAnteil(y.v, q.summe) + '</div>'; }).join("") + (q.l.length > 5 ? '<button class="link" data-a="kz-mehr">' + (z.mehr ? 'Weniger' : 'Alle zeigen') + '</button>' : '') + '</div></section>';
  }
  // Woraus die Kalorien kommen: Eiweiß und Kohlenhydrate 4 kcal je Gramm, Fett 9 (EU-Verordnung 1169/2011, Anhang XIV)
  function kzMix(l) {
    var t = [["protein", 4], ["carbs", 4], ["fat", 9]].map(function (y) { return { f: y[0], v: l.reduce(function (s, x) { return s + (x.w && x.w[y[0]] || 0) * y[1]; }, 0) }; }), alle = t.reduce(function (s, y) { return s + y.v; }, 0); if (!alle) return "";
    var p = t.map(function (y) { return Math.round(y.v / alle * 100); }); p[1] = 100 - p[0] - p[2];
    return '<div class="kzmix"><div aria-hidden="true">' + t.map(function (y, n) { return '<i style="flex-grow:' + Math.max(1, p[n]) + '"></i>'; }).join("") + '</div><p>' + t.map(function (y, n) { return '<span><i aria-hidden="true"></i>' + KZ[y.f][0] + ' <b>' + p[n] + ' %</b></span>'; }).join("") + '</p></div>';
  }
  // Karte auf der ersten Seite: die Woche auf einen Blick, antippen öffnet die Statistik
  function kzKarte(k) {
    var jetzt = Date.now(), alle = k.l.map(kpVoll), raum = TE.zeitraum("woche", 0, jetzt), s = TE.stand(alle, raum, "kcal"), heute = tagKey(new Date()), max = Math.max.apply(null, s.tage.map(function (d) { return d.summe; }).concat(1));
    var l = alle.filter(function (x) { return x.t >= raum.von && x.t < raum.bis; });
    return '<button class="group kzkarte" data-a="kp-seite" data-v="zahlen"><span class="kopf"><b>Diese Woche</b>' + ic("chev", "chev") + '</span>' + (s.schnitt == null ? '<span class="sub">Trag etwas aus deinen Rezepten ein, dann stehen hier deine Zahlen.</span>' :
      '<span class="wert"><b>' + kzWert(s.schnitt, "kcal") + '</b><span class="sub">am Tag, im Schnitt aus ' + s.n + (s.n === 1 ? ' Tag' : ' Tagen') + '</span></span><span class="saeulen" aria-hidden="true">' + s.tage.map(function (d) { return '<span' + (tagKey(new Date(d.t)) === heute ? ' class="heute"' : '') + '><i style="height:' + (d.mit ? Math.max(4, d.summe / max * 100).toFixed(1) : 0) + '%"></i><small>' + kzDatum(d.t, { weekday: "short" }) + '</small></span>'; }).join("") + '</span>' + kzMix(l)) + '</button>';
  }
  function kzSeite(k) {
    var z = kzStand(), jetzt = Date.now(), alle = k.l.map(kpVoll), raum = TE.zeitraum(z.art, z.n, jetzt), s = TE.stand(alle, raum, z.feld), f = KZ[z.feld], heute = tagKey(new Date()), l, wahl = null, erste = k.l.reduce(function (a, x) { return Math.min(a, x.t); }, jetzt);
    var vor = z.art === "tag" ? null : TE.stand(alle, TE.zeitraum(z.art, z.n - 1, jetzt), z.feld);
    if (z.art === "woche") { if (z.tag == null || !s.tage[z.tag]) { z.tag = 0; s.tage.forEach(function (d, n) { if (d.l.length || !z.n && tagKey(new Date(d.t)) === heute) z.tag = n; }); } wahl = s.tage[z.tag]; }
    else if (z.art === "tag") wahl = s.tage[0];
    if (z.art === "monat") l = [0, 1, 2, 3].map(function (w) { var t = s.tage.slice(w * 7, w * 7 + 7), mit = t.filter(function (d) { return d.mit; }), v = mit.reduce(function (a, d) { return a + d.summe; }, 0) / (mit.length || 1); return { nr: w, v: v, mit: mit.length, teile: [v], kurz: kzDatum(t[0].t, { day: "numeric", month: "numeric" }), lang: "Woche ab " + kzDatum(t[0].t, { day: "numeric", month: "long" }), zukunft: t[0].t > jetzt }; });
    else if (z.art === "woche") l = s.tage.map(function (d, n) { return { nr: n, v: d.summe, mit: d.mit, an: n === z.tag, teile: kzTeile(d.l, z.feld), kurz: kzDatum(d.t, { weekday: "short" }), lang: kzDatum(d.t, { weekday: "long", day: "numeric", month: "long" }), zukunft: d.t > jetzt }; });
    var tage = s.n + (s.n === 1 ? " Tag" : " Tagen"), satz = s.schnitt == null ? "Noch keine Zahlen in dieser Zeit" : z.art === "tag" ? f[0] + " aus " + (s.gerichte - s.ohne) + (s.gerichte - s.ohne === 1 ? " Gericht" : " Gerichten") : f[0] + " am Tag, im Schnitt aus " + tage + " mit Einträgen";
    var h = '<div class="katreihe liste kzfeld" role="group" aria-label="Was anzeigen?">' + Object.keys(KZ).map(function (y) { return '<button class="chip' + (z.feld === y ? ' on' : '') + '" data-a="kz-feld" data-v="' + y + '" aria-pressed="' + (z.feld === y) + '">' + KZ[y][0] + '</button>'; }).join("") + '</div>' +
      '<section class="group kzkopf"><div class="seg" role="group" aria-label="Zeitraum">' + [["tag", "Tag"], ["woche", "Woche"], ["monat", "4 Wochen"]].map(function (y) { return '<button data-a="kz-art" data-v="' + y[0] + '" aria-pressed="' + (z.art === y[0]) + '">' + y[1] + '</button>'; }).join("") + '</div>' +
      '<div class="kzzeit"><button class="ibtn" data-a="kz-weiter" data-v="-1" aria-label="Davor"' + (raum.von <= erste ? ' disabled' : '') + '>' + ic("back") + '</button><h2>' + esc(kzTitel(z, raum)) + '</h2><button class="ibtn rechts" data-a="kz-weiter" data-v="1" aria-label="Danach"' + (z.n >= 0 ? ' disabled' : '') + '>' + ic("back") + '</button></div>' +
      '<p class="kzzahl"><b>' + (s.schnitt == null ? '–' : kzWert(s.schnitt, z.feld)) + '</b><span>' + satz + '</span></p>' + (l ? kzBild(z, l) : '') +
      (vor && vor.schnitt != null && s.schnitt != null ? '<p class="small muted">Davor: ' + kzWert(vor.schnitt, z.feld) + ' am Tag</p>' : '') + (s.ohne ? '<p class="small muted">' + s.ohne + ' von ' + s.gerichte + (s.gerichte === 1 ? ' Eintrag' : ' Einträgen') + ' ohne Zahlen</p>' : '') + '</section>';
    if (wahl) h += '<section class="sec">' + (z.art === "woche" ? '<div class="sec-head"><h2>' + esc(kzDatum(wahl.t, { weekday: "long", day: "numeric", month: "long" })) + '</h2>' + (wahl.mit ? '<span class="small muted">' + kzWert(wahl.summe, z.feld) + '</span>' : '') + '</div>' : '') + kzGerichte(wahl, z) + '</section>';
    var drin = alle.filter(function (x) { return x.t >= raum.von && x.t < raum.bis; }), mix = kzMix(drin); if (mix) h += '<section class="sec"><div class="sec-head"><h2>Woraus die Kalorien kommen</h2></div><div class="group kzmixk">' + mix + '</div></section>';
    h += kzQuellen(drin, z);
    if (KZ_RAT[z.feld]) h += '<section class="group kph"><b>Zur Einordnung</b><span>' + KZ_RAT[z.feld][0] + ' Was du nicht einträgst, fehlt hier.</span>' + kpQuelle(KZ_RAT[z.feld][1]) + '</section>';
    h += '<div class="group"><button class="row" data-a="kp-tabelle"' + (k.l.length ? '' : ' disabled') + '>' + ic("file") + '<span class="main"><span class="title">Tabelle herunterladen</span><span class="sub">' + zahlDe(k.l.length, "Eintrag", "Einträge") + ' für Numbers oder Excel</span></span></button>' +
      '<div class="row"><span class="main"><span class="title">Zahlen zeigen</span><span class="sub">Aus: der Kompass bleibt, nur ohne Zahlen</span></span><button class="toggle" role="switch" aria-checked="true" aria-label="Zahlen zeigen" data-a="kz-aus"></button></div>' + (k.l.length ? '<button class="row" data-a="kp-leeren">' + ic("trash") + '<span class="main"><span class="title">Verlauf löschen</span></span></button>' : '') + '</div>';
    return kpSeiteKopf("Statistik", erklaer("So wird gerechnet", '<p>Die Werte stammen aus deinen Rezepten und dem Bundeslebensmittelschlüssel. Jede Säule besteht aus den Gerichten des Tages.</p><p>Der Schnitt zählt nur Tage, an denen etwas mit Zahlen eingetragen ist. Was du nebenbei isst, fehlt, wenn du es nicht einträgst. Die Zahlen sind eine gute Schätzung, keine Messung.</p><p>Alles bleibt auf diesem Gerät.</p>')) + '<div class="kpseite kzseite">' + h + '</div>';
  }
  function kzKlick(a, el) {
    var z = kzStand(), v = el.dataset.v, n = +el.dataset.n, y = window.scrollY;
    if (a === "kz-an") { kpStufeSetzen("zahlen"); kzStart(); UI.kpVon = ""; UI.kpSeite = "zahlen"; render(); window.scrollTo(0, 0); return; }
    if (a === "kz-aus") { kpStufeSetzen("ausgewogen"); UI.kpSeite = ""; render(); window.scrollTo(0, 0); toast("Zahlen aus. Wieder einschalten kannst du sie hier im Kompass"); return; }
    if (a === "kz-feld" && KZ[v]) z.feld = v; else if (a === "kz-art") { z.art = v; z.n = 0; z.tag = null; z.auf = null; } else if (a === "kz-nach") z.nach = v; else if (a === "kz-mehr") z.mehr = !z.mehr;
    else if (a === "kz-weiter") { z.n = Math.min(0, z.n + +v); z.tag = null; z.auf = null; } else if (a === "kz-gericht") z.auf = z.auf === +el.dataset.t ? null : +el.dataset.t;
    else if (a === "kz-saeule") { z.auf = null; if (z.art === "monat") { var t = TE.zeitraum("monat", z.n, Date.now()).tage[n * 7]; z.art = "woche"; z.n = Math.round((t - TE.zeitraum("woche", 0, Date.now()).von) / (7 * 864e5)); z.tag = null; } else z.tag = n; }
    var reihe = $(".kzfeld"), x = reihe ? reihe.scrollLeft : 0, sel = '#app [data-a="' + a + '"]' + (v != null ? '[data-v="' + v + '"]' : el.dataset.n != null ? '[data-n="' + n + '"]' : el.dataset.t ? '[data-t="' + el.dataset.t + '"]' : ''); render(); window.scrollTo(0, y); reihe = $(".kzfeld"); if (reihe) reihe.scrollLeft = x; var w = $(sel); if (w) try { w.focus({ preventScroll: true }); } catch (e) { /* egal */ }
  }
