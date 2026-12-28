  // ------------------------------------------------------------------ Bon mit der Einkaufsliste abgleichen (28.12.2026): Was stand drauf und liegt schon im Vorrat, was kam zusätzlich dazu?
  // S.shopping.buch[Vorratsschlüssel] = { n: Name, g: gebuchte Menge, k: Kaufzeitpunkt im Vorrat, v: Buchung davor, s: gescannt, o: gescannt ohne Liste, b: vom Bon bestätigt, a: Einkauf ist mit einem Bon abgeglichen, der Artikel stand nicht darauf }
  // S.shopping.letzte = höchstens zwei geleerte Listen, sieben Tage lang. S.shopping.bons = Fingerabdrücke. Nie mit einem Laden zusammen (SICHERHEIT.md). Rechnen: kern/abgleich-kern.js
  var AK = window.AbgleichKern, LISTE_ZEIT = 7 * 864e5;
  function listeAufraeumen() { var alt = JSON.stringify(S.shopping), s = AK.sauber(S.shopping); ["letzte", "buch", "bons"].forEach(function (f) { if (Object.keys(s[f]).length) S.shopping[f] = s[f]; else delete S.shopping[f]; }); return alt !== JSON.stringify(S.shopping); }
  // Beim Leeren: Gebuchtes und Offenes merken, damit der Bon danach nichts ein zweites Mal zählt
  function listeMerken() {
    var p = bonStehend(true).filter(function (x) { return !x.lose; }).map(function (x) { var r = { key: x.key, n: x.zeig, ok: x.ok && !x.frei ? 1 : 0, g: 0 }; if (x.buch) { r.g = x.buch.g; r.k = x.buch.k; if (x.buch.s) r.s = 1; if (x.buch.a) r.a = 1; } return r; });
    return AK.sauber({ letzte: (p.length ? [{ at: Date.now(), p: p }] : []).concat(S.shopping.letzte || []) }).letzte;
  }
  function buchLose() { var o = {}, b = S.shopping.buch || {}; Object.keys(b).forEach(function (k) { if (b[k].o) o[k] = b[k]; }); return o; } // Gescanntes ohne Liste überlebt das Leeren
  // Abgehakt mit einer Fassung vor dem 28.12.2026: Buchung aus dem Vorrat ablesen
  function buchAusVorrat(vk) {
    var e = S.pantry[vk], g = S.shopping.gekauft || {}; if (!e || !e.kauf || e.g == null) return null; if (e.gs) return { n: "", k: e.kauf, g: e.gs.d }; if (!(vk in g)) return null;
    return { n: "", k: e.kauf, g: Math.max(0, Math.round(e.g - (g[vk] ? V.rest(g[vk], vk, e.kauf) || 0 : 0))) };
  }
  // Posten der stehenden Liste, je Vorratsschlüssel einer. Vom Bon schon Bestätigtes und Haken von vor über einer Woche zählen nicht mehr
  function bonStehend(alle) { // alle: auch, was nach einem abgeglichenen Bon übrig blieb
    var m = {}, l = [], buch = S.shopping.buch || {}, jung = function (b) { return b && b.k > Date.now() - LISTE_ZEIT; };
    var dazu = function (k, n) { if (!m[k]) l.push(m[k] = { key: k, name: n, zeig: n, gramm: 0, ok: true, i: [] }); return m[k]; };
    listeItems().forEach(function (it) {
      if (it.have) return; var k = it.vk || V.schluessel({ name: it.name }), an = !!S.shopping.done[it.key], b = buch[k] || an && buchAusVorrat(k); if (an && b && (b.b || b.a && !alle || !jung(b))) return;
      var p = dazu(k, it.kaufName || it.name); if (it.vk && !it.extra) p.zeig = V.anzeige(k, it.name); if (!it.vk) p.frei = true; p.i.push(it); p.gramm += it.kaufG || it.gramm || 0; p.resG = Math.max(p.resG || 0, it.resG || 0); p.gang = it.aisle; if (an) p.haken = true; else p.ok = false; if (jung(b) && !b.b && (alle || !b.a)) p.buch = b;
    });
    Object.keys(buch).forEach(function (k) { var q = buch[k]; if (m[k] || !jung(q) || q.b || q.a && !alle || q.o && q.k < Date.now() - 864e5) return; var p = dazu(k, q.n || V.anzeige(k)); p.buch = q; if (q.o) p.lose = true; else p.haken = true; }); // von der Liste genommen, liegt aber im Vorrat
    return l;
  }
  /** Womit wird verglichen? stehende Liste → zuletzt geleerte → Rezepte der Woche; null = nichts da */
  function bonBasis(artikel, weiter) { // weiter: der Bon gehört zu einem schon eingetragenen
    var treffer = function (p) { return AK.vergleichen(artikel, p).liste.filter(function (x) { return x.sicher; }).length; }, alles = bonStehend(weiter), st = alles.filter(function (p) { return !p.lose; }), lose = alles.filter(function (p) { return p.lose; });
    var alt = AK.sauber(S.shopping).letzte.slice(0, 1).map(function (l) { return { art: "letzte", at: l.at, p: l.p.filter(function (x) { return weiter || !x.a; }).map(function (x) { return { key: x.key, name: x.n, zeig: x.n, ok: !!x.ok, buch: x.k ? x : null, i: [] }; }) }; }).filter(function (l) { return l.p.length; })[0]; // was nur auf einer noch älteren Liste stand, gilt als neu gekauft
    var mitScan = function (o) { return Object.assign(o, { p: o.p.concat(lose.filter(function (x) { return !o.p.some(function (p) { return p.key === x.key; }); })) }); };
    if (alt && !st.some(function (p) { return p.haken; }) && (!st.length || treffer(alt.p) > treffer(st))) return mitScan(alt); // die neue Liste hat erst angefangen, der Bon gehört zur alten
    if (st.length) return mitScan({ art: "liste", p: st }); if (lose.length) return { art: "scan", p: lose };
    var m = {}, l = []; planTermine().forEach(function (t) { t.r.ingredients.forEach(function (i) { if (!K.zaehltMit(i)) return; var k = V.schluessel(i); if (!m[k]) { m[k] = 1; l.push({ key: k, name: i.name, zeig: V.anzeige(k, i.name), ok: false, i: [] }); } }); });
    return l.length ? { art: "rezepte", p: l } : null;
  }
  function bonAbdruck(b, l) { return AK.abdruck(l || b.artikel, b.liste); }
  // Alles, was Anzeige und Buchung brauchen: je Artikel { x, n, art: "neu" | "liste" | "da", p: Posten, tipp: vielleicht dieser Posten }
  function bonAbgleich(b) {
    var woche = Date.now() - LISTE_ZEIT, schon = AK.bekannt(bonAbdruck(b), S.shopping.bons); var frisch = Object.keys(S.pantry).filter(function (k) { return S.pantry[k].kauf > woche; });
    if (!b.artikel.some(function (x, n) { return schon[n] && frisch.some(function (k) { return k === x.key || AK.beziehung(x.name, S.pantry[k].name || k) > 1; }); })) schon = []; // älter als eine Woche: ein neuer Einkauf
    var z = b.artikel.map(function (x, n) { return { x: x, n: n, art: schon[n] && !b.nochmal ? "da" : "neu" }; }), frei = z.filter(function (y) { return y.art === "neu"; }), basis = bonBasis(frei.map(function (y) { return y.x; }), schon.length > 0);
    var erg = { z: z, basis: basis, schon: schon.filter(Boolean).length, fehlt: [] }; if (!basis) return erg;
    AK.vergleichen(frei.map(function (y) { return y.x; }), basis.p).liste.forEach(function (l) { l.bon.forEach(function (n) { if (l.sicher) { frei[n].art = "liste"; frei[n].p = basis.p[l.posten]; } else frei[n].tipp = basis.p[l.posten]; }); });
    frei.forEach(function (y) { if (y.x.zu === "") { if (y.p) y.tipp = y.p; y.art = "neu"; y.p = null; } else if (y.x.zu) basis.p.forEach(function (p) { if (p.key === y.x.zu) { y.art = "liste"; y.p = p; y.tipp = null; } }); }); // von Hand umsortiert
    if (!z.some(function (y) { return y.p || y.tipp; }) && basis.art === "rezepte") { erg.basis = null; return erg; }
    if (/^l/.test(basis.art) && z.some(function (y) { return y.p; })) erg.fehlt = basis.p.filter(function (p) { return !p.lose && (p.ok || basis.art === "letzte") && !z.some(function (y) { return y.p === p; }); }); return erg;
  }
  function artikelMenge(x) { return x.g ? x.g * (x.anzahl || 1) : V.packung(x.key, x.gang) * (x.anzahl || 1); }
  function artikelKaufen(x, key, g) {
    var e = S.pantry[key], weiss = function (q) { return q && e.kauf === q.k; }; // Die Schätzung vom Abhaken gehört zu einem anderen Einkauf: V.kaufen darf sie nicht noch einmal ersetzen
    if (e && e.gs && (weiss((S.shopping.buch || {})[key]) || (S.shopping.letzte || []).some(function (l) { return l.p.some(function (q) { return q.key === key && weiss(q); }); }))) delete e.gs;
    V.kaufen(S.pantry, key, { g: g || artikelMenge(x), pack: x.pack, name: key === x.key ? x.name : V.anzeige(key, (S.pantry[key] || {}).name || x.name), gang: gangFuer(x.name, x.gang), quelle: x.quelle }); if (x.laden && S.pantry[key]) S.pantry[key].laden = x.laden;
  }
  // Artikel gehören zu einem Posten: abhaken und die geschätzte Buchung durch das Gekaufte ersetzen
  function postenKaufen(p, l, basis, scan) {
    var key = p.frei ? l[0].key : p.key, x = l[0], g = l.reduce(function (s, y) { return s + artikelMenge(y); }, 0), echt = l.every(function (y) { return y.g; }), b = p.buch, vor = S.pantry[key] ? JSON.parse(JSON.stringify(S.pantry[key])) : null, gk = S.shopping.gekauft = S.shopping.gekauft || {};
    p.i.forEach(function (it) { hakenSetzen(it, true); }); if (!fnAn("vorrat")) return;
    if (p.i.length && !(key in gk)) gk[key] = vor;
    if (b) {
      if (!echt && !scan) g = Math.max(g, b.g); // Bon ohne Gewicht: eine Zeile sagt nicht, wie viele Packungen es waren
      if (scan && b.s || !AK.ersetzen(S.pantry, key, b, g, { pack: x.pack }) && scan) { var gilt = b.s && vor && vor.kauf === b.k; artikelKaufen(x, key, g); if (gilt) g += b.g; } // zweimal gescannt = zwei Packungen
      else { var e = S.pantry[key]; if (e && e.kauf === b.k) { e.quelle = x.quelle; if (x.laden) e.laden = x.laden; if (scan && e.g != null) e.name = e.name || x.name; } }
    } else if (!p.ok || p.frei || !S.pantry[key] || scan) { // noch nicht gebucht
      var da = vor ? V.rest(vor, key, Date.now()) || 0 : 0, pk = V.packung(key, x.gang); if (!echt && !scan) g = Math.max(g, Math.ceil(((p.gramm || 0) + (p.resG || 0) - da) / pk) * pk); artikelKaufen(x, key, g);
    }
    var n = S.pantry[key], neu = { n: p.zeig, g: g, k: n && n.kauf || Date.now() }; if (scan) neu.s = 1; else neu.b = 1; if (p.lose && scan) neu.o = 1;
    if (p.lose || basis.art === "liste") { S.shopping.buch = S.shopping.buch || {}; S.shopping.buch[key] = S.shopping.buch[p.key] = neu; }
    else if (basis.art === "letzte") { var q = S.shopping.letzte.filter(function (y) { return y.at === basis.at; })[0]; if (!q) return; if (scan) q.p.forEach(function (y) { if (y.key === p.key) { y.ok = 1; y.g = neu.g; y.k = neu.k; y.s = 1; } }); else q.p = q.p.filter(function (y) { return y.key !== p.key; }); }
  }
  // Barcode: ein Artikel. Steht er abgehakt auf der Liste, ersetzt der erste Scan die Schätzung, jeder weitere kommt dazu
  function eingekauft(liste) {
    var zur = standMerken(["pantry", "shopping"]); liste.forEach(function (x) {
      var b = bonBasis([x]), t = b && b.art !== "rezepte" ? AK.vergleichen([x], b.p).liste.filter(function (l) { return l.sicher; })[0] : null;
      if (t) postenKaufen(b.p[t.posten], [x], b, true); else if (fnAn("vorrat")) { artikelKaufen(x, x.key); var e = S.pantry[x.key]; (S.shopping.buch = S.shopping.buch || {})[x.key] = { n: x.name.slice(0, 60), g: artikelMenge(x), k: e && e.kauf || Date.now(), s: 1, o: 1 }; } // kommt der Bon danach, zählt es nicht doppelt
    }); save("pantry"); save("shopping"); return zur;
  }
  function bonBuchen(b) {
    var zur = standMerken(["pantry", "shopping"]), a = bonAbgleich(b), an = fnAn("vorrat"), druck = bonAbdruck(b), posten = [];
    b.artikel.forEach(function (x) { x.quelle = "bon"; x.laden = b.laden; });
    a.z.forEach(function (y) { if (y.art !== "liste") return; var q = posten.filter(function (o) { return o.p === y.p; })[0]; if (q) q.l.push(y.x); else posten.push({ p: y.p, l: [y.x] }); });
    posten.forEach(function (q) { postenKaufen(q.p, q.l, a.basis, false); });
    var neu = a.z.filter(function (y) { return y.art === "neu"; }); if (an) neu.forEach(function (y) { if ((y.x.zu === "" || b.nochmal) && S.pantry[y.x.key]) delete S.pantry[y.x.key].gs; artikelKaufen(y.x, y.x.key); });
    var gebucht = a.basis ? a.basis.p.filter(function (p) { return p.ok && !p.lose; }).length : 0; if (b.summe != null && posten.length && posten.filter(function (q) { return q.p.ok && !q.p.lose; }).length >= gebucht / 2) bonFertig(a.basis); a.fehlt.forEach(function (p) { if (b.zurueck && b.zurueck[p.key]) postenZurueck(p); });
    if (an && a.z.some(function (y) { return y.art !== "da"; })) S.shopping.bons = (S.shopping.bons || []).concat([druck.concat(b.weg || [])]).slice(-5);
    listeAufraeumen(); save("pantry"); save("shopping"); return { zur: zur, neu: neu.length, liste: posten.reduce(function (n, q) { return n + q.l.length; }, 0) };
  }
  // Bon mit Summe eingetragen: Was von dieser Liste nicht darauf stand, gilt auf dem nächsten Bon als neu gekauft. Ohne Summe folgt wohl noch die zweite Hälfte, und wenn weniger als die Hälfte der Liste darauf steht, war es wohl einer von zwei Läden
  function bonFertig(basis) {
    var buch = S.shopping.buch || {}; Object.keys(buch).forEach(function (k) { if (basis && (basis.art === "liste" || buch[k].o)) buch[k].a = 1; }); if (basis && basis.art === "letzte") S.shopping.letzte.forEach(function (l) { if (l.at === basis.at) l.p.forEach(function (x) { if (x.ok) x.a = 1; }); });
  }
  // Stand abgehakt auf der Liste, fehlt aber auf dem Bon: auf Wunsch wieder offen
  function postenZurueck(p) {
    if (p.i.length) { p.i.forEach(function (it) { hakenSetzen(it, false); }); if (!p.frei) einkaufVorrat(p.key); return; }
    S.shopping.extra = S.shopping.extra || []; if (!S.shopping.extra.some(function (x) { return x.t.toLowerCase() === p.zeig.toLowerCase(); })) S.shopping.extra.push({ t: p.zeig, at: Date.now() }); delete S.shopping.done["x:" + p.zeig];
  }
  // ---------------------------------------------------------------- Anzeige
  function bonReihe(b, y) {
    var x = y.x, schon = y.art === "liste" && y.p.ok, kann = y.art !== "da" && bonWahl().length;
    var text = '<span class="title">' + esc(x.name) + '</span><span class="sub">' + esc((x.anzahl > 1 ? x.anzahl + " × " : "") + (x.gang === "Drogerie & Haushalt" ? "" : mengeKurz(x.g, x.gang, x.allgemein || x.name) + " · ") + (schon && fnAn("vorrat") ? "schon im Vorrat · " : "") + sparBonPreis(b, x) + "Bon: " + x.zeile) + '</span>';
    return '<div class="row' + (y.tipp ? " mitfrage" : "") + '">' + (kann ? '<button class="main" data-a="bon-ordnen" data-n="' + y.n + '" aria-label="' + esc(x.name) + (y.art === "liste" ? ': stand nicht auf der Liste' : ': stand auf der Liste') + '">' + text + '</button>' : '<span class="main">' + text + '</span>') +
      '<button class="ibtn" data-a="bon-weg" data-n="' + y.n + '" data-k="' + esc(x.key) + '" aria-label="' + esc(x.name) + ' nicht übernehmen">' + ic("x") + '</button>' + (y.tipp && x.zu !== "" ? '<button class="chip" data-a="bon-ordnen" data-n="' + y.n + '">Ist das „' + esc(y.tipp.zeig) + '“ von der Liste?</button>' : '') + '</div>';
  }
  function bonWahl() { var a = UI.bonStand; return a && a.basis ? a.basis.p : []; }
  function bonOffen(b, k) { return b.auf && k in b.auf ? b.auf[k] : k === "liste" && fnAn("sparen") && b.stimmt !== true && !!(b.liste || []).length; } // zugeklappt, außer es sind noch Beträge zu vergleichen
  function bonTeil(b, k, titel, n, inhalt, info) {
    var auf = bonOffen(b, k); return '<div class="sec-head bonkopf"><h2>' + titel + ' (' + n + ')</h2>' + (info || '<button class="link" data-a="bon-auf" data-k="' + k + '" aria-expanded="' + !!auf + '">' + (auf ? "Ausblenden" : "Anzeigen") + '</button>') + '</div>' + (info || auf ? '<div class="group bonliste">' + inhalt() + '</div>' : '');
  }
  function bonGruppen(b) {
    var a = UI.bonStand = bonAbgleich(b), art = function (t) { return a.z.filter(function (y) { return y.art === t; }); }, neu = art("neu"), da = art("da"), drauf = art("liste"), reihen = function (l) { return function () { return l.map(function (y) { return bonReihe(b, y); }).join(""); }; };
    var h = a.schon ? '<div class="note info"><b>' + (a.schon === b.artikel.length ? 'Diesen Bon kennt die App schon' : a.schon + ' Artikel sind schon eingetragen') + '</b><span>' + (b.nochmal ? 'Alles zählt jetzt noch einmal.' : 'Nichts zählt doppelt.') + '</span><button class="btn soft" data-a="bon-nochmal">' + (b.nochmal ? 'Doch nicht' : 'Noch einmal eintragen') + '</button></div>' : '';
    if (!a.basis) return h + (neu.length ? '<div class="group bonliste">' + reihen(neu)() + '</div>' : '') + (da.length ? bonTeil(b, "da", "Schon eingetragen", da.length, reihen(da)) : '');
    var rz = a.basis.art === "rezepte", info = erklaer("Bon und Liste", '<p>Die App vergleicht den Bon mit deiner ' + (rz ? 'Wochenplanung' : 'letzten Einkaufsliste und dem, was du gescannt hast') + '. Was schon in den Vorrat kam, zählt nicht doppelt. Es gilt die Menge vom Bon.</p><p>Tippe auf eine Zeile, wenn sie in die andere Gruppe gehört.</p>');
    return h + (neu.length ? bonTeil(b, "neu", "Zusätzlich gekauft", neu.length, reihen(neu), info) : drauf.length ? '<p class="small muted">Nichts zusätzlich gekauft.</p>' : '') + (drauf.length ? bonTeil(b, "liste", rz ? "Für deine Rezepte" : a.basis.art === "scan" ? "Schon eingescannt" : "Stand auf der Liste", drauf.length, reihen(drauf)) : '') + (da.length ? bonTeil(b, "da", "Schon eingetragen", da.length, reihen(da)) : '') +
      (a.fehlt.length ? bonTeil(b, "fehlt", "Nicht auf dem Bon", a.fehlt.length, function () { return a.fehlt.map(function (p) { var an = b.zurueck && b.zurueck[p.key]; return '<div class="row"><span class="main"><span class="title">' + esc(p.zeig) + '</span></span><button class="chip' + (an ? " on" : "") + '" data-a="bon-zurliste" data-k="' + esc(p.key) + '" aria-pressed="' + !!an + '">' + (an ? "Kommt auf die Liste" : "Auf die Liste") + '</button></div>'; }).join(""); }) : '');
  }
  function bonNeuMalen() { // Fenster neu zeichnen, ohne dass die Stelle verloren geht
    var s = $("#layer .sheet"), l = s && s.querySelector(".bonliste"), y = s ? s.scrollTop : 0, z = l ? l.scrollTop : 0; if (UI.bon) sparBonMerker(UI.bon); bonErgebnis(); s = $("#layer .sheet"); if (!s) return; s.scrollTop = y; l = s.querySelector(".bonliste"); if (l) l.scrollTop = z;
  }
  function bonKlick(a, el) {
    var b = UI.bon, x = b && b.artikel[+el.dataset.n], y = x && UI.bonStand && UI.bonStand.z[+el.dataset.n]; if (!b) return;
    if (a === "bon-auf") { var offen = bonOffen(b, el.dataset.k); b.auf = b.auf || {}; b.auf[el.dataset.k] = !offen; }
    else if (a === "bon-nochmal") b.nochmal = !b.nochmal;
    else if (a === "bon-zurliste") { b.zurueck = b.zurueck || {}; b.zurueck[el.dataset.k] = !b.zurueck[el.dataset.k]; }
    else if (a === "bon-posten") { if (x) x.zu = el.dataset.k; }
    else if (!y) return; else if (y.art === "liste") x.zu = ""; else if (y.tipp) x.zu = y.tipp.key;
    else { // steht unter „zusätzlich“, ohne dass die App einen Posten vermutet: aussuchen lassen
      sparBonMerker(b); var w = bonWahl(); if (!w.length) return; sheet('<h2>' + esc(x.name) + '</h2><p>Was war das auf der Liste?</p><div class="group bonliste">' + w.map(function (p) { return '<button class="row" data-a="bon-posten" data-n="' + y.n + '" data-k="' + esc(p.key) + '"><span class="main"><span class="title">' + esc(p.zeig) + '</span></span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div><button class="btn soft" data-a="bon-zurueck">Zurück zum Bon</button>'); return;
    }
    if (a === "bon-posten") bonErgebnis(); else bonNeuMalen();
  }
  function bonWeg(n) { var b = UI.bon; if (!b || !b.artikel[n]) return; (b.weg = b.weg || []).push(bonAbdruck(b, [b.artikel[n]])[0]); sparBonMerker(b); b.artikel.splice(n, 1); bonNeuMalen(); }
