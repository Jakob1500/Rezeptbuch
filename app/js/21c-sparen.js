  // ------------------------------------------------------------------ Einkauf: Preise vergleichen (Jakob, 27.12.2026). Alles auf dem Gerät, keine geschätzten Preise.
  // Rechnen: kern/sparen-kern.js · Speicher ohne Datum: kern/preise-kern.js · Shop-Text: kern/shopseite-kern.js
  var PK = window.PreiseKern, SK = window.SparenKern, SPAR_N = [[1, "Ein Laden"], [2, "Zwei"], ["egal", "Egal"]];
  function eur(c) { return (c / 100).toFixed(2).replace(".", ",") + "\u00a0€"; }
  function kettenVon() { var o = []; laedenOft().forEach(function (l) { var id = SK.ladenId(l.kette || l.name); if (id && o.indexOf(id) === -1) o.push(id); }); return o; }
  // Verglichen werden deine Läden und die, aus denen du selbst Preise hast. Sind das weniger als zwei, alle bekannten.
  function sparLaeden() {
    var q = PK.pruefen(S.preise), mein = kettenVon(), da = {}; q.p.concat(q.o || []).forEach(function (x) { da[x.l] = 1; if (x.q !== "liste" && mein.indexOf(x.l) === -1) mein.push(x.l); });
    if (mein.filter(function (l) { return da[l]; }).length < 2) mein = mein.concat(Object.keys(da).filter(function (l) { return mein.indexOf(l) === -1; })); return mein;
  }
  function sparListe() { return listeItems().filter(function (i) { return !i.have && !S.shopping.done[i.key]; }).map(function (i) { return { key: i.vk || i.key.replace(/^x:/, ""), vk: i.vk, name: i.name, text: i.text, gramm: i.gramm || i.kaufG || null }; }); }
  function sparRechnen() {
    var l = sparListe(), n = S.prefs.sparLaeden || 1, merk = JSON.stringify([l, n, kettenVon(), new Date().getDate()]), alt = sparRechnen.merk; if (alt && alt.k === merk && alt.p === S.preise) return alt.r;
    var r = SK.vergleichen({ liste: l, preise: PK.quellen(S.preise), laeden: sparLaeden().map(function (id) { return { id: id, name: PK.ladenName(id) }; }), lieblingsladen: kettenVon()[0], hoechstens: n });
    sparRechnen.merk = { k: merk, p: S.preise, r: r }; return r;
  }
  function namenVon(l) { var n = l.map(PK.ladenName); return n.length > 1 ? n.slice(0, -1).join(", ") + " und " + n[n.length - 1] : n[0] || ""; }
  // Der Rat in zwei Sätzen: { t, s, c (Betrag), l (Läden) }
  function sparRat(r) {
    var e = r.empfehlung, ab = e.begruendung.filter(function (x) { return x.code === "abdeckung"; })[0] || {}, kennt = "Bekannt: " + (ab.artikel || 0) + " von " + r.artikel + " Preisen";
    if (e.status === "zu-knapp") return { t: e.lieblingsladenReicht ? "Bleib bei " + PK.ladenName(r.lieblingsladen) : "Fast gleich teuer", s: (e.gleichauf.length > 3 ? e.gleichauf.slice(0, 3).map(PK.ladenName).join(", ") + " und weitere" : namenVon(e.gleichauf)) + " liegen gleichauf" };
    if (e.status !== "empfehlung") return { t: "Noch zu wenig Preise", s: e.status === "nur-ein-laden" ? "Nur von einem Laden genug bekannt" : kennt };
    var g = e.begruendung.filter(function (x) { return x.code === "gegen-lieblingsladen"; })[0] || e.begruendung.filter(function (x) { return x.gegen; })[0];
    return { t: e.laeden.length > 1 ? namenVon(e.laeden) : "Am günstigsten: " + PK.ladenName(e.laeden[0]), c: e.korb.cent, l: e.laeden, s: g ? "etwa " + eur(Math.abs(g.cent)) + " weniger als " + PK.ladenName(g.gegen) + (g.artikel < r.artikel ? ", verglichen über " + g.artikel + " Sachen" : "") : kennt };
  }
  function budgetText(r) {
    var b = S.prefs.sparBudget, k = r.empfehlung.korb || r.jeLaden.slice().sort(function (a, c) { return c.abdeckung.echt - a.abdeckung.echt || a.cent - c.cent; })[0]; if (!b || !k || !k.abdeckung.echt) return "";
    return "Liste " + eur(k.cent) + " von " + eur(b) + (k.fehlt.length ? ", " + (k.fehlt.length === 1 ? "1 Preis fehlt" : k.fehlt.length + " Preise fehlen") : "") + (k.cent > b ? ". Über dem Budget" : "");
  }
  function preisZahl() { var s = S.preise || {}; return (s.p || []).length + (s.o || []).length; }
  // Karte oben im Einkauf
  function sparKarte() {
    if (!fnAn("sparen")) return ""; var p = preisZahl(), t = "Preise vergleichen", s = "Kassenbon einlesen, dann kennt die App deine Preise", x;
    if (p) { if (!sparListe().length) return ""; var r = sparRechnen(); x = sparRat(r); t = x.t; s = budgetText(r) || x.s; }
    return '<div class="group sparkarte"><button class="row" data-a="spar-auf">' + ic("bag") + '<span class="main"><span class="title">' + esc(t) + '</span><span class="sub">' + esc(s) + '</span></span>' + (x && x.c ? '<b class="num">' + eur(x.c) + '</b>' : '') + ic("chev", "chev") + '</button></div>';
  }
  // ---------------------------------------------------------------- Fenster: eine Fläche, mehrere Seiten
  function sparSheet(seite, x) {
    var war = $("#sparblatt"); UI.spar = { s: seite || "start", x: x }; var h = (SPAR_SEITEN[UI.spar.s] || SPAR_SEITEN.start)(x);
    if (!war) { sheet('<div id="sparblatt">' + h + '</div>'); return; }
    war.innerHTML = h; var d = war.closest(".sheet"); if (d) { d.scrollTop = 0; try { d.focus({ preventScroll: true }); } catch (e) { /* egal */ } }
  }
  function sparKopf(t, zu, zx, i) { return (zu ? '<button class="link sparzur" data-a="spar-geh" data-s="' + zu + '"' + (zx ? ' data-x="' + esc(zx) + '"' : '') + '>' + ic("back") + 'Zurück</button>' : '') + '<div class="sec-head kopfinfo"><h2>' + esc(t) + '</h2>' + (i || '') + '</div>'; }
  function sparZeile(s, x, t, sub, wert, icon, leise) { return '<button class="row" data-a="spar-geh" data-s="' + s + '"' + (x != null ? ' data-x="' + esc(x) + '"' : '') + '>' + (icon ? ic(icon) : '') + '<span class="main"><span class="title">' + esc(t) + '</span>' + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</span>' + (wert ? leise ? '<span class="num muted">' + wert + '</span>' : '<b class="num">' + wert + '</b>' : '') + ic("chev", "chev") + '</button>'; }
  function grundText(x) { var g = PK.grund(x); return g ? eur(Math.round(g.c)) + " je " + g.je : ""; }
  function alterText(a) { return a < 1 ? "diesen Monat" : a === 1 ? "vor 1 Monat" : "vor " + a + " Monaten"; }
  function packText(x) { return x.lose ? "je kg" : x.g ? mengeKurz(x.g, "", "") : x.ml ? (x.ml >= 1000 ? fmtKomma(x.ml / 1000) + " l" : x.ml + " ml") : x.stk ? x.stk + " Stück" : "Packung unbekannt"; }
  var SPAR_HERKUNFT = { bon: "dein Bon", hand: "von dir", shop: "Shop-Seite", liste: "Preisliste" };
  function gegenText(d, lieb) { return !d ? "" : d.urteil === "selbst" ? "dein häufigster Laden" : d.urteil === "zu-wenig-preise" ? "zu wenig gleiche Preise" : d.urteil === "zu-knapp" ? "fast gleich wie " + PK.ladenName(lieb) : "etwa " + eur(Math.abs(d.cent)) + (d.cent < 0 ? " weniger als " : " mehr als ") + PK.ladenName(lieb); }
  function sparRezepte() {
    var je = PK.nachZutat(S.preise); return sichtbare(entries()).map(function (e) {
      var r = e.recipe || {}, z = (r.ingredients || []).filter(K.zaehltMit).map(function (i) { return { key: i.key, vk: V.schluessel(i), gramm: K.zutatGramm(i, NW) }; }), k = PK.rezept(z, r.servings, je); return k ? { e: e, k: k } : null;
    }).filter(Boolean).sort(function (a, b) { return a.k.cent - b.k.cent; });
  }
  var SPAR_INFO = '<p>Verglichen werden nur Preise, die du kennst: von deinen Bons, von Hand oder aus einer Liste, die du geladen hast. Geschätzt wird nichts. Was fehlt, steht da.</p><p>Preise ändern sich. Darum rechnet die App bei älteren mit einer Spanne und rät nur, wenn der Unterschied sie übersteht.</p><p>Gespeichert sind Kette, Ware, Preis und das Alter in Monaten. Kein Tag, keine Filiale. Nichts davon wird verschickt.</p>';
  var SPAR_SEITEN = {
    start: function () {
      var leer = !preisZahl(), ang = PK.pruefen(S.preise).o || [], dazu = '<div class="sec-head"><h2>Preise dazu</h2></div><div class="group">' + (fnAn("bon") ? '<button class="row" data-a="bon">' + ic("camera") + '<span class="main"><span class="title">Kassenbon</span><span class="sub">Bleibt auf dem Gerät</span></span>' + ic("chev", "chev") + '</button>' : '') +
        sparZeile("prospekt", null, "Prospekt", "Als PDF einlesen", "", "book") + sparZeile("neu", null, "Von Hand", "Ein Preis, ein Laden", "", "edit") + (TESTPROTOKOLL ? sparZeile("shop", null, "Shop-Seite", "Text der Seite einfügen", "", "file") : '') + sparZeile("preise", null, "Gemerkte Preise", leer ? "noch keine" : S.preise.p.length + (S.preise.p.length === 1 ? " Preis" : " Preise"), "", "sliders") + '</div>';
      if (leer) return sparKopf("Preise vergleichen", "", "", erklaer("So wird verglichen", SPAR_INFO)) + '<p>Lies nach dem Einkauf den Bon ein. Ab dem zweiten Laden zeigt die App, wo deine Liste weniger kostet.</p>' + dazu;
      var r = sparRechnen(), x = sparRat(r), n = S.prefs.sparLaeden || 1, bud = budgetText(r), h = sparKopf("Preise vergleichen", "", "", erklaer("So wird verglichen", SPAR_INFO));
      if (r.artikel) {
        h += '<div class="seg" role="group" aria-label="Wie viele Läden?">' + SPAR_N.map(function (y) { return '<button data-a="spar-n" data-v="' + y[0] + '" aria-pressed="' + (n === y[0]) + '">' + y[1] + '</button>'; }).join("") + '</div>' +
          '<section class="note info sparrat"><b>' + esc(x.t) + '</b>' + (x.c ? '<span class="sparsumme num">' + eur(x.c) + '</span>' : '') + '<span>' + esc(x.s) + '</span>' + sparZusatz(r, n) + '</section>';
        var l = r.jeLaden.filter(function (y) { return y.abdeckung.echt; }).sort(function (a, b) { return b.abdeckung.echt - a.abdeckung.echt || a.cent - b.cent; }), voll = l.length ? l[0].abdeckung.echt : 0; /* meiste Preise zuerst: eine kleine Summe aus wenigen Sachen ist kein guter Preis */
        h += '<div class="sec-head"><h2>Deine Liste</h2></div><div class="group">' + l.slice(0, 8).map(function (y) { var genug = y.abdeckung.echt * 2 >= r.artikel, d = genug && gegenText(y.gegenLieblingsladen, r.lieblingsladen); return sparZeile("laden", y.laden, y.name, (d ? d + " · " : "") + "für " + y.abdeckung.echt + " von " + r.artikel + " Sachen", genug ? eur(y.cent) : "", "", y.abdeckung.echt < voll); }).join("") + sparZeile("liste", null, "Preise je Zutat", "", "", "") + '</div>';
      } else h += '<p class="muted">Deine Einkaufsliste ist leer.</p>';
      var tipps = sparListe().map(function (i) { return PK.guenstiger(S.preise, i.vk || i.key); }).filter(Boolean).sort(function (a, b) { return b.d - a.d; }).slice(0, 3), zuhaus = listeItems().filter(function (i) { return i.have && i.gramm; }), je = PK.nachZutat(S.preise), sp = 0, sn = 0;
      zuhaus.forEach(function (i) { var c = PK.anteil(i, je); if (c) { sp += c; sn++; } });
      if (tipps.length) h += '<div class="sec-head"><h2>Günstiger im selben Laden</h2></div><div class="group">' + tipps.map(function (g) { return sparZeile("zutat", g.nimm.k, g.nimm.n, PK.ladenName(g.nimm.l) + " · statt " + g.statt.n, "−" + eur(g.d)); }).join("") + '</div>';
      var rez = sparRezepte().length, bald = fnAn("vorrat") ? baldListe(vorratListe()).length : 0;
      h += '<div class="sec-head"><h2>Mehr sparen</h2></div><div class="group">' + (sn ? '<div class="row">' + ic("jar") + '<span class="main"><span class="title">Aus dem Vorrat</span><span class="sub">' + (sn === 1 ? "1 Zutat" : sn + " Zutaten") + ' von deiner Liste schon zu Hause</span></span><b class="num">' + eur(Math.round(sp)) + '</b></div>' : '') +
        (bald ? '<button class="row" data-a="bald-rezept">' + ic("clock") + '<span class="main"><span class="title">Bald aufbrauchen</span><span class="sub">Rezept dafür finden</span></span>' + ic("chev", "chev") + '</button>' : '') +
        (rez ? sparZeile("rezepte", null, "Günstige Rezepte", rez === 1 ? "1 Rezept mit bekannten Preisen" : rez + " Rezepte mit bekannten Preisen", "", "book") : '') + sparZeile("budget", null, "Wochenbudget", bud || "Aus", "", "sliders") + '</div>';
      return h + (ang.length ? '<div class="group">' + sparZeile("angebote", null, "Angebote", ang.length + " aus Prospekten", "", "clock") + '</div>' : "") + dazu;
    },
    laden: function (id) {
      var r = sparRechnen(), l = r.jeLaden.filter(function (y) { return y.laden === id; })[0]; if (!l) return SPAR_SEITEN.start();
      return sparKopf(l.name, "start") + '<p class="muted">' + l.abdeckung.echt + ' von ' + r.artikel + ' Preisen bekannt, zusammen <b class="num">' + eur(l.cent) + '</b></p><div class="group">' + l.wo.map(function (w) {
        var z = r.zeilen.filter(function (y) { return y.key === w.key; })[0], p = z.preise.filter(function (y) { return y.laden === id; })[0]; return sparZeile("zutat", w.key, z.name, p.produkt + (p.packungen > 1 ? " · " + p.packungen + " Packungen" : ""), eur(w.cent)); }).join("") + '</div>' +
        (l.fehlt.length ? '<p class="small muted">Nicht mitgerechnet: ' + l.fehlt.map(function (f) { return esc(f.name); }).join(", ") + '</p>' : '');
    },
    liste: function () { var r = sparRechnen(); return sparKopf("Preise je Zutat", "start") + '<div class="group">' + r.zeilen.map(function (z) { var p = z.preise[0]; return sparZeile("zutat", z.key, z.name, p ? PK.ladenName(p.laden) : "noch kein Preis", p ? eur(p.cent) : ""); }).join("") + '</div>'; },
    zutat: function (k) {
      var rein = PK.pruefen(S.preise), an = (rein.o || []).filter(function (x) { return x.k === k; }), l = rein.p.filter(function (x) { return x.k === k; }).sort(function (a, b) { var x = PK.grund(a), y = PK.grund(b); return (x ? x.c : 1e9) - (y ? y.c : 1e9); }), i = sparListe().filter(function (y) { return y.key === k || y.vk === k; })[0], n = i ? i.name : V.anzeige(k, "");
      return sparKopf(n, "liste") + (an.length ? '<div class="sec-head"><h2>Angebote</h2></div><div class="group">' + an.map(angebotZeile).join("") + '</div>' : "") + (l.length ? '<div class="group">' + l.slice(0, 40).map(function (x) { return '<div class="row"><span class="main"><span class="title">' + esc(PK.ladenName(x.l)) + ' · ' + eur(x.c) + '</span><span class="sub">' + esc([x.n, packText(x), x.lose ? "" : grundText(x), SPAR_HERKUNFT[x.q] + ", " + alterText(x.a) + (x.u ? ", unsicher" : "")].filter(Boolean).join(" · ")) + '</span></span><button class="ibtn" data-a="spar-weg" data-x="' + esc(JSON.stringify([x.l, x.k, x.n, x.c])) + '" aria-label="Preis von ' + esc(PK.ladenName(x.l)) + ' löschen">' + ic("x") + '</button></div>'; }).join("") + '</div>' : an.length ? '' : '<p class="muted">Noch kein Preis bekannt.</p>') + '<button class="btn soft" data-a="spar-geh" data-s="neu" data-x="' + esc(k) + '">' + ic("plus") + 'Preis eintragen</button>';
    },
    neu: function (k) {
      var i = k && sparListe().filter(function (y) { return y.key === k || y.vk === k; })[0];
      return sparKopf("Preis eintragen", k ? "zutat" : "start", k) + '<div class="field"><label for="sp-n">Zutat</label><input class="input" id="sp-n" autocomplete="off" maxlength="60" value="' + esc(k ? i ? i.name : V.anzeige(k, "") : "") + '"' + (k ? ' data-k="' + esc(k) + '"' : '') + '></div>' + ladenFeld("sp-l") +
        '<div class="sparfelder"><div class="field"><label for="sp-c">Preis in €</label><input class="input num" id="sp-c" inputmode="decimal" autocomplete="off" placeholder="1,99"></div><div class="field"><label for="sp-m">Packung</label><input class="input num" id="sp-m" inputmode="decimal" autocomplete="off" placeholder="500"></div><div class="field"><label for="sp-e">Einheit</label><select class="input" id="sp-e">' + [["g", "g"], ["kg", "kg"], ["ml", "ml"], ["l", "l"], ["stk", "Stück"]].map(function (e) { return '<option value="' + e[0] + '">' + e[1] + '</option>'; }).join("") + '</select></div></div>' +
        '<button class="btn accent" data-a="spar-neu-ok">Merken</button>';
    },
    shop: function () {
      return sparKopf("Shop-Seite einlesen", "start", "", erklaer("So geht es", '<p>Öffne im Browser eine Seite mit Produkten deines Ladens. Markiere alles, kopiere es und füge es hier ein.</p><p>Die App öffnet die Seite nicht selbst und schickt nichts weg. Diese Funktion gibt es nur in der Test-App.</p>')) + ladenFeld("sp-l") +
        '<div class="field"><label for="sp-t">Text der Seite</label><textarea class="input" id="sp-t" rows="6"></textarea></div><button class="btn accent" data-a="spar-shop-lesen">Auswerten</button>';
    },
    shopda: function (l) {
      return sparKopf(l.length + (l.length === 1 ? " Preis erkannt" : " Preise erkannt"), "shop") + (l.length ? '<p class="small muted">Haken weg, was nicht stimmt.</p><div class="group">' + l.map(function (x, n) { return '<label class="row checkrow"><input type="checkbox" data-shop="' + n + '"' + (x.ok ? ' checked' : '') + '><span class="main"><span class="title">' + esc(x.p.n) + '</span><span class="sub">' + esc(V.anzeige(x.p.k, "") + " · " + packText(x.p) + (x.ok ? "" : " · bitte prüfen")) + '</span></span><b class="num">' + eur(x.p.c) + '</b></label>'; }).join("") + '</div><button class="btn accent" data-a="spar-shop-ok">Merken</button>' : '<p class="muted">Aktionspreise und Waren, die keine Zutat sind, lässt die App weg.</p>');
    },
    rezepte: function () { return sparKopf("Günstige Rezepte", "start", "", erklaer("So wird gerechnet", '<p>Gerechnet wird, was du anteilig verbrauchst, nicht die ganze Packung. Gezeigt werden Rezepte, bei denen mindestens vier von fünf Zutaten einen Preis haben.</p>')) + '<div class="group">' + sparRezepte().slice(0, 20).map(function (x) { return '<button class="row" data-a="open" data-id="' + esc(x.e.id) + '"><span class="main"><span class="title">' + titelHtml(x.e) + '</span><span class="sub">je Portion' + (x.k.mit < x.k.von ? ', ' + (x.k.von - x.k.mit === 1 ? '1 Preis fehlt' : (x.k.von - x.k.mit) + ' Preise fehlen') : '') + '</span></span><b class="num">' + eur(x.k.cent) + '</b></button>'; }).join("") + '</div>'; },
    budget: function () { return sparKopf("Wochenbudget", "start") + '<p class="muted">Die App vergleicht deine Liste damit. Was du ausgibst, schreibt sie nicht mit.</p><div class="field"><label for="sp-b">Budget in €</label><input class="input num" id="sp-b" inputmode="decimal" autocomplete="off" placeholder="60" value="' + (S.prefs.sparBudget ? (S.prefs.sparBudget / 100).toFixed(2).replace(".", ",") : "") + '"></div><button class="btn accent" data-a="spar-budget-ok">Merken</button>' + (S.prefs.sparBudget ? '<button class="btn soft" data-a="spar-budget-weg">Ausschalten</button>' : ''); },
    preise: function () {
      var p = PK.pruefen(S.preise).p, je = {}, li = S.meta.preisliste, vl = p.filter(function (x) { return x.q === "liste"; }).length; p.forEach(function (x) { je[x.l] = (je[x.l] || 0) + 1; });
      return sparKopf("Gemerkte Preise", "start") + (p.length ? '<div class="group">' + Object.keys(je).sort(function (a, b) { return je[b] - je[a]; }).map(function (l) { return '<div class="row"><span class="main">' + esc(PK.ladenName(l)) + '</span><span class="muted num">' + je[l] + '</span></div>'; }).join("") + '</div>' : '<p class="muted">Noch keine.</p>') +
        (vl && li ? '<p class="small muted">' + esc(li.name + (li.von ? ". " + li.von : "")) + '</p>' : '') + '<label class="btn soft" for="sp-datei">' + ic("file") + 'Preisliste laden</label><input type="file" id="sp-datei" class="sr" accept=".json,application/json">' +
        (vl ? '<button class="btn soft" data-a="spar-liste-weg">Preisliste entfernen</button>' : '') + (preisZahl() ? '<button class="btn ghost" data-a="spar-alle-weg">Alle Preise löschen</button>' : '');
    }
  };
  function sparZusatz(r, n) { var z = n === 1 ? r.aufteilung.length > 1 && r.zusatz[0] : null; return z && z.urteil !== "zu-wenig-preise" ? '<span class="small">' + (z.lohnt ? 'Ein zweiter Laden brächte noch etwa ' + eur(z.bringtCent) + '.' : 'Ein zweiter Laden lohnt sich nicht.') + '</span>' : ''; }
  function ladenFeld(id, wahl) { var l = kettenVon(); Object.keys(PK.NAMEN).forEach(function (k) { var i = SK.ladenId(k); if (l.indexOf(i) === -1) l.push(i); }); return '<div class="field"><label for="' + id + '">Laden</label><select class="input" id="' + id + '">' + (wahl ? '<option value="">Bitte wählen</option>' : '') + l.map(function (x) { return '<option value="' + esc(x) + '">' + esc(PK.ladenName(x)) + '</option>'; }).join("") + '</select></div>'; }
  function preiseDazu(l) { var alt = S.preise; S.preise = PK.merken(S.preise, l); save("preise"); return function () { S.preise = alt; save("preise"); }; }
  function zutatKey(t) { var a = V.artikel(t, NW.zutaten || NW); return a && !a.drogerie && a.key ? a.key : gangFuer(t) === "Drogerie & Haushalt" ? haushaltArtikel(t).key : ""; }
  // ---------------------------------------------------------------- Kassenbon: Preise gleich mitmerken
  function sparBonPreis(b, a) { if (!fnAn("sparen")) return ""; var p = PK.ausBon({ laden: "x", artikel: [a], liste: b.liste, stimmt: b.stimmt }, { packung: V.packung })[0]; return p ? eur(p.c) + (p.lose ? " je kg" : "") + " · " : ""; }
  function sparBonMerker(b) { var h = $("#bonpreise"), l = $("#bonladen"); if (h) b.preiseAn = h.checked; if (l) b.ladenWahl = l.value; }
  function sparBon(b) {
    if (!fnAn("sparen")) return ""; var n = PK.ausBon(b, { laden: b.laden || "x", packung: V.packung }).length; if (!n) return "";
    return '<label class="row checkrow"><input type="checkbox" id="bonpreise"' + ((b.preiseAn == null ? b.stimmt === true : b.preiseAn) ? ' checked' : '') + '><span class="main"><span class="title">' + (n === 1 ? '1 Preis merken' : n + ' Preise merken') + '</span><span class="sub">' + (b.stimmt === true ? 'Ohne Tag und Filiale, nur auf diesem Gerät' : 'Bitte erst die Beträge oben vergleichen') + '</span></span></label>' + (b.laden ? '' : ladenFeld("bonladen", true));
  }
  function sparBonFertig(b) { sparBonMerker(b); if (!fnAn("sparen") || !(b.preiseAn == null ? b.stimmt === true : b.preiseAn)) return null; var l = PK.ausBon(b, { laden: b.laden || b.ladenWahl, packung: V.packung }); return l.length ? preiseDazu(l) : null; }
  // ---------------------------------------------------------------- Tippen
  function sparZahl(id) { var t = String(($("#" + id) || {}).value || "").trim().replace(/\s*€$/, "").replace(",", "."); return /^\d{1,5}(\.\d{1,3})?$/.test(t) ? +t : null; }
  function sparKlick(a, el) {
    if (!fnAn("sparen")) return;
    var x = el.dataset.x;
    if (/^spar-(pdf|an)-/.test(a)) { prospektKlick(a, el); return; }
    if (a === "spar-auf") sparSheet("start"); else if (a === "spar-geh") sparSheet(el.dataset.s, x);
    else if (a === "spar-n") { S.prefs.sparLaeden = el.dataset.v === "egal" ? "egal" : +el.dataset.v; save("prefs"); sparSheet("start"); render(); }
    else if (a === "spar-weg") { var w = JSON.parse(x), alt = S.preise; S.preise = Object.assign({}, PK.pruefen(S.preise)); S.preise.p = S.preise.p.filter(function (y) { return !(y.l === w[0] && y.k === w[1] && y.n === w[2] && y.c === w[3]); }); save("preise"); sparSheet("zutat", w[1]); render(); toastZurueck("Preis gelöscht", function () { S.preise = alt; save("preise"); if ($("#sparblatt")) sparSheet("zutat", w[1]); render(); }); }
    else if (a === "spar-neu-ok") {
      var f = $("#sp-n"), n = f.value.replace(/\s+/g, " ").trim(), k = f.dataset.k && f.defaultValue === f.value ? f.dataset.k : zutatKey(n), c = sparZahl("sp-c"), m = sparZahl("sp-m"), e = $("#sp-e").value, p = { l: $("#sp-l").value, k: k, n: n, a: 0, c: c == null ? 0 : Math.round(c * 100), q: "hand" };
      if (!k) { toast(n ? "Diese Zutat kennt die App nicht" : "Bitte eine Zutat eintragen"); return; } if (!(p.c > 0)) { toast("Bitte einen Preis eintragen, zum Beispiel 1,99"); return; } if (!(m > 0)) { toast("Bitte die Packung eintragen, zum Beispiel 500 g"); return; }
      p[e === "kg" ? "g" : e === "l" ? "ml" : e] = e === "kg" || e === "l" ? m * 1000 : m; var z = preiseDazu([p]); sparSheet("zutat", k); render(); toastZurueck("Preis gemerkt", function () { z(); if ($("#sparblatt")) sparSheet("zutat", k); render(); });
    }
    else if (a === "spar-shop-lesen") {
      var t = $("#sp-t").value.slice(0, 400000), l = $("#sp-l").value; if (t.trim().length < 20) { toast("Noch kein Text im Feld"); return; } var da = {};
      UI.sparShop = window.ShopseiteKern.lesen(t, l === "aldi" ? "ALDI Nord" : PK.ladenName(l)).filter(function (y) { return !y.reduziert && !y.aktion && !y.widerspruch; }).map(function (y) { var k2 = zutatKey(y.name), q = Object.assign({ l: l, k: k2, n: y.name, a: 0, c: y.c, q: "shop" }, y.p || {}); return { p: q, ok: !!y.sicher }; }).filter(function (y) { return !PK.fertigware(y.p.n, y.p.k + " " + V.anzeige(y.p.k, "")); }).filter(function (y) { var g = y.p.n + "|" + y.p.c; return y.p.k && !da[g] && (da[g] = 1); }).slice(0, 300); sparSheet("shopda", UI.sparShop);
    }
    else if (a === "spar-shop-ok") { var g = (UI.sparShop || []).filter(function (y, i) { var h = $('#sparblatt [data-shop="' + i + '"]'); return h && h.checked; }).map(function (y) { return y.p; }); UI.sparShop = null; if (!g.length) { sparSheet("start"); return; } var zs = preiseDazu(g); sparSheet("start"); render(); toastZurueck(g.length === 1 ? "1 Preis gemerkt" : g.length + " Preise gemerkt", function () { zs(); if ($("#sparblatt")) sparSheet("start"); render(); }); }
    else if (a === "spar-budget-ok") { var b = sparZahl("sp-b"); if (!(b > 0)) { toast("Bitte einen Betrag eintragen, zum Beispiel 60"); return; } S.prefs.sparBudget = Math.round(b * 100); save("prefs"); sparSheet("start"); render(); }
    else if (a === "spar-budget-weg") { delete S.prefs.sparBudget; save("prefs"); sparSheet("start"); render(); }
    else if (a === "spar-liste-weg" || a === "spar-alle-weg") { var v = S.preise; S.preise = PK.pruefen(a === "spar-alle-weg" ? null : { m: S.preise.m, o: S.preise.o, p: S.preise.p.filter(function (y) { return y.q !== "liste"; }) }); save("preise"); sparSheet("preise"); render(); toastZurueck("Gelöscht", function () { S.preise = v; save("preise"); if ($("#sparblatt")) sparSheet("preise"); render(); }); }
  }
  document.addEventListener("change", function (ev) {
    var f = ev.target; if (!f || f.id !== "sp-datei" || !f.files || !f.files[0]) return; if (f.files[0].size > 5e6) { toast("Die Datei ist zu groß"); return; }
    f.files[0].text().then(function (t) { var l = null; try { l = PK.listeLesen(JSON.parse(t)); } catch (e) { /* unten */ } if (!l) { toast("Das ist keine Preisliste für die Kombüse"); return; } preiseDazu(l.p); S.meta.preisliste = { name: l.name, von: l.von }; save("meta"); if ($("#sparblatt")) sparSheet("preise"); render(); toast(l.p.length + " Preise geladen"); }, function () { toast("Die Datei lässt sich nicht lesen"); });
  });
