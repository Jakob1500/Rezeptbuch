  // ------------------------------------------------------------------ Bon mit der Einkaufsliste abgleichen (28.12.2026): Was stand drauf und liegt schon im Vorrat, was kam zusätzlich dazu?
  // S.shopping.buch[Vorratsschlüssel] = { n: Name, g: gebuchte Menge, k: Kaufzeitpunkt im Vorrat, v: Buchung davor, s: gescannt, o: gescannt ohne Liste, b: vom Bon bestätigt (Zeitpunkt, nach einem Tag nur noch 1), a: ein Bon ist eingetragen, der Artikel stand nicht darauf (vielleicht aus einem anderen Laden) }
  // S.shopping.letzte = höchstens zwei geleerte Listen, sieben Tage lang. S.shopping.bons = Fingerabdrücke. Nie mit einem Laden zusammen (SICHERHEIT.md). Rechnen: kern/abgleich-kern.js
  var AK = window.AbgleichKern, LISTE_ZEIT = 7 * 864e5;
  function listeAufraeumen() { var alt = JSON.stringify(S.shopping), s = AK.sauber(S.shopping); ["letzte", "buch", "bons"].forEach(function (f) { if (Object.keys(s[f]).length) S.shopping[f] = s[f]; else delete S.shopping[f]; }); return alt !== JSON.stringify(S.shopping); }
  // Beim Leeren: Gebuchtes und Offenes merken, damit der Bon danach nichts ein zweites Mal zählt
  function listeMerken() {
    var p = bonStehend(true).filter(function (x) { return !x.lose; }).map(function (x) { var r = { key: x.key, n: x.zeig, ok: x.ok && !x.frei ? 1 : 0, g: 0 }; if (x.buch) { r.g = x.buch.g; r.k = x.buch.k; if (x.buch.s) r.s = 1; if (x.buch.a) r.a = 1; } return r; });
    return AK.sauber({ letzte: (p.length ? [{ at: Date.now(), p: p }] : []).concat(S.shopping.letzte || []) }).letzte;
  }
  function buchLose() { var o = {}, b = S.shopping.buch || {}; Object.keys(b).forEach(function (k) { if (b[k].o || heute(b[k].b)) o[k] = b[k]; }); return o; } // Gescanntes ohne Liste und heute vom Bon Gebuchtes überleben das Leeren
  function heute(t) { return t > 1 && new Date(t).toDateString() === new Date().toDateString(); }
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
  // Abgehakt und gebucht, stand aber nicht auf dem Bon, der schon eingetragen ist: kam vielleicht aus einem zweiten Laden
  function bonRest(basis) {
    var da = {}, l = []; ((basis || {}).p || []).forEach(function (p) { da[p.key] = 1; });
    bonStehend(true).forEach(function (p) { if (p.ok && p.buch && p.buch.a && !da[p.key]) { da[p.key] = 1; p.rest = { art: "liste" }; l.push(p); } });
    AK.sauber(S.shopping).letzte.slice(0, 1).forEach(function (q) { q.p.forEach(function (x) { if (x.ok && x.a && x.k && !da[x.key]) { da[x.key] = 1; l.push({ key: x.key, name: x.n, zeig: x.n, ok: true, buch: x, i: [], rest: { art: "letzte", at: q.at } }); } }); });
    return l;
  }
  function bonAbdruck(b, l) { return AK.abdruck(l || b.artikel, b.liste); }
  // Alles, was Anzeige und Buchung brauchen: je Artikel { x, n, art: "neu" | "liste" | "da", p: Posten, tipp: vielleicht dieser Posten, frage: Rest von einem schon abgeglichenen Einkauf, x.ja = Antwort }
  function bonAbgleich(b) {
    var woche = Date.now() - LISTE_ZEIT, schon = AK.bekannt(bonAbdruck(b), S.shopping.bons); var frisch = Object.keys(S.pantry).filter(function (k) { return S.pantry[k].kauf > woche; });
    if (!b.artikel.some(function (x, n) { return schon[n] && frisch.some(function (k) { return k === x.key || AK.beziehung(x.name, S.pantry[k].name || k) > 1; }); })) schon = []; // älter als eine Woche: ein neuer Einkauf
    var z = b.artikel.map(function (x, n) { return { x: x, n: n, art: schon[n] && !b.nochmal ? "da" : "neu" }; }), frei = z.filter(function (y) { return y.art === "neu"; }), basis = bonBasis(frei.map(function (y) { return y.x; }), schon.length > 0);
    var erg = { z: z, basis: basis, schon: schon.filter(Boolean).length, fehlt: [] }, rest = erg.rest = bonRest(basis); if (!basis && !rest.length) return erg; if (!basis) basis = erg.basis = { art: "rest", p: [] };
    AK.vergleichen(frei.map(function (y) { return y.x; }), basis.p).liste.forEach(function (l) { l.bon.forEach(function (n) { if (l.sicher) { frei[n].art = "liste"; frei[n].p = basis.p[l.posten]; } else frei[n].tipp = basis.p[l.posten]; }); });
    var offen = frei.filter(function (y) { return y.x.zu == null && (!y.p || basis.art === "rezepte"); }); // Was auf der laufenden Liste steht, braucht keine Frage
    AK.vergleichen(offen.map(function (y) { return y.x; }), rest).liste.forEach(function (l) { l.bon.forEach(function (n) { var y = offen[n], p = rest[l.posten]; if (!l.sicher) { if (!y.p && !y.tipp) y.tipp = p; return; } y.frage = p; y.tipp = null; if (y.x.ja == null ? heute(p.buch.k) : y.x.ja) { y.art = "liste"; y.p = p; } }); }); // ohne Antwort: am Tag des Abhakens gehört es dazu, später ist es neu gekauft
    frei.forEach(function (y) { if (y.x.zu === "") { if (y.p) y.tipp = y.p; y.art = "neu"; y.p = null; } else if (y.x.zu) basis.p.concat(rest).forEach(function (p) { if (p.key === y.x.zu) { y.art = "liste"; y.p = p; y.tipp = null; } }); }); // von Hand umsortiert
    if (!z.some(function (y) { return y.p || y.tipp || y.frage; }) && /^re/.test(basis.art)) { erg.basis = null; return erg; }
    if (/^l/.test(basis.art) && z.some(function (y) { return y.p && !y.p.rest; })) erg.fehlt = basis.p.filter(function (p) { return !p.lose && (p.ok || basis.art === "letzte") && !z.some(function (y) { return y.p === p; }); }); return erg;
  }
  // Vom Bon gelesen: Gewicht oder ausdrücklich mehrere Stück. Alles andere ist eine übliche Packung und bleibt geschätzt
  function artikelGenau(x) { if (x.haushalt || x.schaetz) return {}; if (x.g) return x.key === "ei" ? { genau: true, stk: 55 } : { genau: true }; if (x.anzahl > 1 && x.gang === "Obst & Gemüse") { var s = V.stueckGramm(x.key, NW.zutaten || NW); if (s >= 40) return { genau: true, stk: s }; } return {}; }
  function artikelMenge(x) { var z = !x.g && artikelGenau(x); return z && z.stk ? z.stk * x.anzahl : x.g ? x.g * (x.anzahl || 1) : V.packung(x.key, x.gang) * (x.anzahl || 1); }
  // Wo zuletzt gekauft? Nur auf diesem Gerät, ohne Datum, nicht in Sicherung, Links oder Gelerntem
  function ladenVonMerken(key, laden) { if (!laden) return; var l = S.meta.ladenVon = S.meta.ladenVon || {}; l[key] = String(laden).slice(0, 40); save("meta"); }
  function artikelKaufen(x, key, g, genau) {
    var e = S.pantry[key], weiss = function (q) { return q && e.kauf === q.k; }; // Die Schätzung vom Abhaken gehört zu einem anderen Einkauf: V.kaufen darf sie nicht noch einmal ersetzen
    if (e && e.gs && (weiss((S.shopping.buch || {})[key]) || (S.shopping.letzte || []).some(function (l) { return l.p.some(function (q) { return q.key === key && weiss(q); }); }))) delete e.gs;
    ladenVonMerken(key, x.laden); V.kaufen(S.pantry, key, Object.assign({}, genau || artikelGenau(x), { g: g || artikelMenge(x), pack: x.pack, name: key === x.key ? x.name : V.anzeige(key, (S.pantry[key] || {}).name || x.name), gang: gangFuer(x.name, x.gang), quelle: x.quelle }));
  }
  // Artikel gehören zu einem Posten: abhaken und die geschätzte Buchung durch das Gekaufte ersetzen
  function postenKaufen(p, l, basis, scan) {
    var key = p.frei ? l[0].key : p.key, x = l[0], g = l.reduce(function (s, y) { return s + artikelMenge(y); }, 0), echt = l.every(function (y) { return y.g || artikelGenau(y).stk; }), zahl = p.i.length === 1 && p.i[0].zahl || null, gz = echt ? artikelGenau(x) : zahl || {}, b = p.buch, vor = S.pantry[key] ? JSON.parse(JSON.stringify(S.pantry[key])) : null; ladenVonMerken(key, x.laden); var gk = S.shopping.gekauft = S.shopping.gekauft || {};
    p.i.forEach(function (it) { hakenSetzen(it, true); }); if (!fnAn("vorrat")) return;
    if (p.i.length && !(key in gk)) gk[key] = vor;
    if (b) {
      if (!echt && zahl) g = b.g; else if (!echt && !scan) g = Math.max(g, b.g); // Bon ohne Gewicht: eine Zeile sagt nicht, wie viele Packungen es waren
      if (scan && b.s || !AK.ersetzen(S.pantry, key, b, g, Object.assign({ pack: x.pack }, gz)) && scan) { var gilt = b.s && vor && vor.kauf === b.k; artikelKaufen(x, key, g); if (gilt) g += b.g; } // zweimal gescannt = zwei Packungen
      else { var e = S.pantry[key]; if (e && e.kauf === b.k) { e.quelle = x.quelle; if (scan && e.g != null) e.name = e.name || x.name; } }
    } else if (!p.ok || p.frei || !S.pantry[key] || scan) { // noch nicht gebucht
      var da = vor ? V.rest(vor, key, Date.now()) || 0 : 0, pk = V.packung(key, x.gang); if (!echt && zahl) g = zahl.g; else if (!echt && !scan) g = Math.max(g, Math.ceil(((p.gramm || 0) + (p.resG || 0) - da) / pk) * pk); artikelKaufen(x, key, g, gz);
    }
    var n = S.pantry[key], neu = { n: p.zeig, g: g, k: n && n.kauf || Date.now() }, wo = p.rest || basis; if (scan) neu.s = 1; else neu.b = Date.now(); if (p.lose && scan) neu.o = 1;
    if (!scan || p.lose || wo.art === "liste") { S.shopping.buch = S.shopping.buch || {}; S.shopping.buch[key] = S.shopping.buch[p.key] = neu; }
    if (!p.lose && wo.art === "letzte") { var q = S.shopping.letzte.filter(function (y) { return y.at === wo.at; })[0]; if (!q) return; if (scan) q.p.forEach(function (y) { if (y.key === p.key) { y.ok = 1; y.g = neu.g; y.k = neu.k; y.s = 1; } }); else q.p = q.p.filter(function (y) { return y.key !== p.key; }); }
  }
  // Heute schon mit dem Bon gebucht? → Vorratsschlüssel
  function schonAufBon(x) {
    if (!fnAn("vorrat")) return ""; var b = S.shopping.buch || {}, p = Object.keys(b).filter(function (k) { return heute(b[k].b) && S.pantry[k] && S.pantry[k].have; }).map(function (k) { return { key: k, name: b[k].n || k }; }), t = AK.vergleichen([x], p).liste.filter(function (l) { return l.sicher; })[0]; return t ? p[t.posten].key : "";
  }
  function trotzdemKaufen(x, key) { // eine Packung mehr, als auf dem Bon stand
    var offen = bonStehend().filter(function (p) { return !p.ok && !p.frei; }), t = AK.vergleichen([x], offen).liste.filter(function (l) { return l.sicher; })[0], zur = standMerken(["pantry", "shopping"]);
    if (t) postenKaufen(offen[t.posten], [x], { art: "liste" }, true); else { artikelKaufen(x, key); var q = S.shopping.buch[key]; q.k = S.pantry[key].kauf; q.g += artikelMenge(x); } save("pantry"); save("shopping"); return zur;
  }
  // Barcode: ein Artikel. Steht er abgehakt auf der Liste, ersetzt der erste Scan die Schätzung, jeder weitere kommt dazu
  function eingekauft(liste) {
    var zur = standMerken(["pantry", "shopping"]); liste.forEach(function (x) {
      var b = bonBasis([x]), t = b && b.art !== "rezepte" ? AK.vergleichen([x], b.p).liste.filter(function (l) { return l.sicher; })[0] : null, r = t ? [] : bonRest(b).filter(function (p) { return heute(p.buch.k); }), u = AK.vergleichen([x], r).liste.filter(function (l) { return l.sicher; })[0];
      if (t) postenKaufen(b.p[t.posten], [x], b, true); else if (u) postenKaufen(r[u.posten], [x], b, true); else if (fnAn("vorrat")) { artikelKaufen(x, x.key); var e = S.pantry[x.key]; (S.shopping.buch = S.shopping.buch || {})[x.key] = { n: x.name.slice(0, 60), g: artikelMenge(x), k: e && e.kauf || Date.now(), s: 1, o: 1 }; } // kommt der Bon danach, zählt es nicht doppelt
    }); save("pantry"); save("shopping"); return zur;
  }
  // Haken weg: Was dafür schon in den Vorrat kam, geht wieder heraus. Was davor da war, bleibt
  function postenRaus(p) {
    var q = p.buch, key = p.key, e = S.pantry[key]; if (!q || !e || e.kauf !== q.k) return; if (V.istDauer(key, e.gang)) V.setzen(S.pantry, key, "leer", { basis: null }); else AK.ersetzen(S.pantry, key, q, 0);
    delete (S.shopping.buch || {})[key]; (S.shopping.letzte || []).forEach(function (l) { l.p = l.p.filter(function (x) { return !(x.key === key && x.k === q.k); }); });
  }
  function bonBuchen(b) {
    var zur = standMerken(["pantry", "shopping"]), nein = b.artikel.filter(function (x) { return x.nein; }), raus = [];
    if (nein.length) { bonAbgleich(b).z.forEach(function (y) { if (y.x.nein && y.art === "liste") raus.push(y.p); }); b.weg = (b.weg || []).concat(bonAbdruck(b, nein)); b.artikel = b.artikel.filter(function (x) { return !x.nein; }); }
    delete S.shopping.bonOffen; var a = bonAbgleich(b), an = fnAn("vorrat"), druck = bonAbdruck(b), posten = [];
    b.artikel.forEach(function (x) { x.quelle = "bon"; x.laden = b.laden || b.ladenWahl; }); if (an) raus.forEach(postenRaus); a.fehlt = a.fehlt.filter(function (p) { return !raus.some(function (q) { return q.key === p.key; }); });
    a.z.forEach(function (y) { if (y.art !== "liste") return; var q = posten.filter(function (o) { return o.p === y.p; })[0]; if (q) q.l.push(y.x); else posten.push({ p: y.p, l: [y.x] }); });
    posten.forEach(function (q) { postenKaufen(q.p, q.l, a.basis, false); });
    var neu = a.z.filter(function (y) { return y.art === "neu"; }); if (an) neu.forEach(function (y) { if ((y.x.zu === "" || b.nochmal) && S.pantry[y.x.key]) delete S.pantry[y.x.key].gs; var k = y.frage && !y.frage.frei ? y.frage.key : y.x.key, buch = S.shopping.buch = S.shopping.buch || {}, q = buch[k]; artikelKaufen(y.x, k); if (!q || q.b || q.a || q.o || q.k < Date.now() - LISTE_ZEIT) buch[k] = { n: y.x.name.slice(0, 60), g: artikelMenge(y.x), k: S.pantry[k].kauf, b: Date.now() }; });
    a.z.forEach(function (y) { var p = y.frage; if (!p || !an || posten.some(function (q) { return q.p === p; })) return; var q = (S.shopping.buch || {})[p.key]; if (q && !q.b) q.b = 1; if (p.rest.art === "letzte") S.shopping.letzte.forEach(function (l) { if (l.at === p.rest.at) l.p = l.p.filter(function (x) { return x.key !== p.key; }); }); }); // beantwortet: nicht beim nächsten Bon wieder fragen
    var gebucht = a.basis ? a.basis.p.filter(function (p) { return p.ok && !p.lose; }).length : 0; var eigene = posten.filter(function (q) { return !q.p.rest; }); if (b.summe != null && eigene.length && eigene.filter(function (q) { return q.p.ok && !q.p.lose; }).length >= gebucht / 2) bonFertig(a.basis); a.fehlt.forEach(function (p) { var z = b.zurueck && b.zurueck[p.key]; if (an && (z || b.ohne && b.ohne[p.key])) postenRaus(p); if (z) postenZurueck(p); });
    if (an && a.z.some(function (y) { return y.art !== "da"; })) S.shopping.bons = (S.shopping.bons || []).concat([druck.concat(b.weg || [])]).slice(-5);
    listeAufraeumen(); save("pantry"); save("shopping"); return { zur: zur, neu: neu.length, liste: posten.reduce(function (n, q) { return n + q.l.length; }, 0) };
  }
  // Bon mit Summe eingetragen: Was von dieser Liste nicht darauf stand, wird beim nächsten Bon gefragt (bonRest). Ohne Summe folgt wohl noch die zweite Hälfte, und wenn weniger als die Hälfte der Liste darauf steht, war es wohl einer von zwei Läden
  function bonFertig(basis) {
    var buch = S.shopping.buch || {}; Object.keys(buch).forEach(function (k) { if (basis && (basis.art === "liste" || buch[k].o)) buch[k].a = 1; }); if (basis && basis.art === "letzte") S.shopping.letzte.forEach(function (l) { if (l.at === basis.at) l.p.forEach(function (x) { if (x.ok) x.a = 1; }); });
  }
  // Stand abgehakt auf der Liste, fehlt aber auf dem Bon: auf Wunsch wieder offen
  function postenZurueck(p) {
    if (p.i.length) { p.i.forEach(function (it) { hakenSetzen(it, false); }); if (!p.frei) einkaufVorrat(p.key); return; }
    S.shopping.extra = S.shopping.extra || []; if (!S.shopping.extra.some(function (x) { return x.t.toLowerCase() === p.zeig.toLowerCase(); })) S.shopping.extra.push({ t: p.zeig, at: Date.now() }); delete S.shopping.done["x:" + p.zeig];
  }
  // ---------------------------------------------------------------- Anzeige
  function bonHaken(a, daten, name, an) { return '<button class="check" role="checkbox" aria-checked="' + an + '" data-a="' + a + '"' + daten + ' aria-label="' + esc(name) + (fnAn("vorrat") ? ' in den Vorrat' : ' übernehmen') + '">' + (an ? ic("check") : '') + '</button>'; }
  function bonReihe(b, y) {
    var x = y.x, schon = y.art === "liste" && y.p.ok, kann = y.art !== "da" && bonWahl().length;
    var text = '<span class="title">' + esc(x.name) + '</span><span class="sub">' + esc((x.anzahl > 1 ? x.anzahl + " × " : "") + (x.gang === "Drogerie & Haushalt" ? "" : mengeKurz(x.g, x.gang, x.allgemein || x.name) + " · ") + (schon && fnAn("vorrat") ? "schon im Vorrat · " : "") + sparBonPreis(b, x) + "Bon: " + x.zeile) + '</span>';
    return '<div class="row' + (y.tipp || y.frage ? " mitfrage" : "") + (x.nein ? " kbaus" : "") + '">' + (y.art === "da" ? '' : bonHaken("bon-haken", ' data-n="' + y.n + '" data-k="' + esc(x.key) + '"', x.name, !x.nein)) + (kann ? '<button class="main" data-a="bon-ordnen" data-n="' + y.n + '" aria-label="' + esc(x.name) + (y.art === "liste" ? ': stand nicht auf der Liste' : ': stand auf der Liste') + '">' + text + '</button>' : '<span class="main">' + text + '</span>') +
      (y.tipp && x.zu !== "" ? '<button class="chip" data-a="bon-ordnen" data-n="' + y.n + '">Ist das „' + esc(y.tipp.zeig) + '“ von der Liste?</button>' : '') + (y.frage ? '<span class="small bonfrage" id="bf' + y.n + '">' + (y.frage.lose ? 'Schon eingescannt?' : 'Schon im Vorrat von deiner Liste?') + '</span>' + [1, 0].map(function (w) { var an = (y.p === y.frage) === !!w; return '<button class="chip' + (an ? ' on' : '') + '" data-a="bon-da" data-n="' + y.n + '" data-v="' + w + '" aria-pressed="' + an + '" aria-describedby="bf' + y.n + '">' + (w ? 'Ja' : 'Nein') + '</button>'; }).join('') : '') + '</div>';
  }
  function bonWahl() { var a = UI.bonStand; return a && a.basis ? a.basis.p.concat(a.rest || []) : []; }
  function bonOffen(b, k) { return b.auf && k in b.auf ? b.auf[k] : k === "fehlt" ? true : k === "liste" && (fnAn("sparen") && b.stimmt !== true && !!(b.liste || []).length || !!UI.bonStand && UI.bonStand.z.some(function (y) { return y.frage && y.p; })); } // zugeklappt, außer es sind noch Beträge zu vergleichen oder eine Frage steht darin
  function bonTeil(b, k, titel, n, inhalt, info) {
    var auf = bonOffen(b, k); return '<div class="sec-head bonkopf"><h2>' + titel + ' (' + n + ')</h2>' + (info || '<button class="link" data-a="bon-auf" data-k="' + k + '" aria-expanded="' + !!auf + '">' + (auf ? "Ausblenden" : "Anzeigen") + '</button>') + '</div>' + (info || auf ? '<div class="group bonliste">' + inhalt() + '</div>' : '');
  }
  function bonGruppen(b) {
    var a = UI.bonStand = bonAbgleich(b), art = function (t) { return a.z.filter(function (y) { return y.art === t; }); }, z0 = a.z, neu = art("neu"), da = art("da"), drauf = art("liste"), reihen = function (l) { return function () { return l.map(function (y) { return bonReihe(b, y); }).join(""); }; };
    var h = a.schon ? '<div class="note info"><b>' + (a.schon === b.artikel.length ? 'Diesen Bon kennt die App schon' : a.schon + ' Artikel sind schon eingetragen') + '</b><span>' + (b.nochmal ? 'Alles zählt jetzt noch einmal.' : a.schon === b.artikel.length ? 'Nichts zählt doppelt.' : 'Nur das Neue kommt in den Vorrat.') + '</span><button class="btn soft" data-a="bon-nochmal">' + (b.nochmal ? a.schon === b.artikel.length ? 'Doch nicht' : 'Nur das Neue eintragen' : a.schon === b.artikel.length ? 'Noch einmal eintragen' : 'Alles eintragen') + '</button></div>' : '';
    if (!a.basis) return h + (neu.length ? '<div class="group bonliste">' + reihen(neu)() + '</div>' : '') + (da.length ? bonTeil(b, "da", "Schon eingetragen", da.length, reihen(da)) : '');
    var vonListe = drauf.some(function (y) { return y.p.rest && !y.p.lose; }) || z0.some(function (y) { return y.frage; }), rz = a.basis.art === "rezepte" && !vonListe, info = erklaer("Bon und Liste", '<p>Die App vergleicht den Bon mit deiner ' + (rz ? 'Wochenplanung' : 'letzten Einkaufsliste und dem, was du gescannt hast') + '. Was schon in den Vorrat kam, zählt nicht doppelt. Es gilt die Menge vom Bon.</p><p>Tippe auf eine Zeile, wenn sie in die andere Gruppe gehört.</p>');
    return h + (neu.length ? bonTeil(b, "neu", "Zusätzlich gekauft", neu.length, reihen(neu), info) : drauf.length ? '<p class="small muted">Nichts zusätzlich gekauft.</p>' : '') + (drauf.length ? bonTeil(b, "liste", rz ? "Für deine Rezepte" : a.basis.art === "scan" && !vonListe ? "Schon eingescannt" : "Stand auf der Liste", drauf.length, reihen(drauf)) : '') + (da.length ? bonTeil(b, "da", "Schon eingetragen", da.length, reihen(da)) : '') +
      (a.fehlt.length ? bonTeil(b, "fehlt", "Nicht auf dem Bon", a.fehlt.length, function () { return a.fehlt.map(function (p) { var an = b.zurueck && b.zurueck[p.key], da = !an && !(b.ohne && b.ohne[p.key]), buch = fnAn("vorrat") && p.buch; return '<div class="row' + (buch && !da ? ' kbaus' : '') + '">' + (buch ? bonHaken("bon-fehlt", ' data-k="' + esc(p.key) + '"', p.zeig, da) : '') + '<span class="main"><span class="title">' + esc(p.zeig) + '</span>' + (buch ? '<span class="sub">' + (da ? 'bleibt im Vorrat' : 'kommt aus dem Vorrat') + '</span>' : '') + '</span><button class="chip' + (an ? " on" : "") + '" data-a="bon-zurliste" data-k="' + esc(p.key) + '" aria-pressed="' + !!an + '">' + (an ? "Kommt auf die Liste" : "Auf die Liste") + '</button></div>'; }).join(""); }) : '');
  }
  function bonNeuMalen() { // Fenster neu zeichnen, ohne dass die Stelle verloren geht
    var s = $("#layer .sheet"), l = s && s.querySelector(".bonliste"), y = s ? s.scrollTop : 0, z = l ? l.scrollTop : 0; if (UI.bon) sparBonMerker(UI.bon); bonErgebnis(); s = $("#layer .sheet"); if (!s) return; s.scrollTop = y; l = s.querySelector(".bonliste"); if (l) l.scrollTop = z;
  }
  function bonKlick(a, el) {
    var b = UI.bon, x = b && b.artikel[+el.dataset.n], y = x && UI.bonStand && UI.bonStand.z[+el.dataset.n]; if (!b) return;
    if (a === "bon-auf") { var offen = bonOffen(b, el.dataset.k); b.auf = b.auf || {}; b.auf[el.dataset.k] = !offen; }
    else if (a === "bon-nochmal") b.nochmal = !b.nochmal;
    else if (a === "bon-haken") { if (x) x.nein = !x.nein; }
    else if (a === "bon-fehlt") { var k0 = el.dataset.k; b.ohne = b.ohne || {}; if (b.zurueck && b.zurueck[k0]) { b.zurueck[k0] = false; b.ohne[k0] = false; } else b.ohne[k0] = !b.ohne[k0]; }
    else if (a === "bon-zurliste") { b.zurueck = b.zurueck || {}; b.zurueck[el.dataset.k] = !b.zurueck[el.dataset.k]; }
    else if (a === "bon-da") { if (x) x.ja = el.dataset.v === "1"; }
    else if (a === "bon-posten") { if (x) x.zu = el.dataset.k; }
    else if (!y) return; else if (y.frage) x.ja = y.p !== y.frage; else if (y.art === "liste") x.zu = ""; else if (y.tipp) x.zu = y.tipp.key;
    else { // steht unter „zusätzlich“, ohne dass die App einen Posten vermutet: aussuchen lassen
      sparBonMerker(b); var w = bonWahl(); if (!w.length) return; sheet('<h2>' + esc(x.name) + '</h2><p>Was war das auf der Liste?</p><div class="group bonliste">' + w.map(function (p) { return '<button class="row" data-a="bon-posten" data-n="' + y.n + '" data-k="' + esc(p.key) + '"><span class="main"><span class="title">' + esc(p.zeig) + '</span></span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div><button class="btn soft" data-a="bon-zurueck">Zurück zum Bon</button>'); return;
    }
    if (a === "bon-posten") bonErgebnis(); else bonNeuMalen();
  }
