  // ------------------------------------------------------------------ Ansicht: Einkauf
  // Gang je Eintrag (C7): Gelerntes > Regeln > BLS-Warengruppe (sobald die BLS-Suche geladen ist)
  function gangFuer(name, vorschlag) {
    var gl = S.shopping.gaenge || {}, k = K.normName(name);
    if (gl[k]) return gl[k];
    if (vorschlag && vorschlag !== "Sonstiges") return vorschlag;
    var g = K.einkaufsGang ? K.einkaufsGang(name, { gelernt: gl, bls: BLS_SUCHE && BLS_SUCHE.eintraege }) : "Sonstiges";
    if (g === "Sonstiges" && !BLS_SUCHE && !UI.blsLaedt) { UI.blsLaedt = true; fetch("bls-suche.json").then(function (r) { return r.json(); }).then(function (j) { BLS_SUCHE = j; if ((UI.tab === "einkauf" || UI.tab === "vorrat") && !UI.detail && !/^INPUT$/.test((document.activeElement || {}).tagName || "")) render(); }, function () { /* offline: bleibt Sonstiges */ }); }
    return g;
  }
  // Alles, was auf der Liste steht. „2 kg Kartoffeln“ von Hand und Kartoffeln aus einem Rezept sind eine Zeile, solange beide gleich abgehakt sind
  function listeItems() { return shoppingItems().concat(extraItems()); }
  function shoppingItems() {
    var mit = {}, basis = null; extraItems.mit = {}; if (!S.shopping.list.length) return [];
    (S.shopping.extra || []).forEach(function (x) {
      if (x.gebucht || !/^\s*[\d½¼¾]/.test(x.t) || /^\s*[\d.,]+\s*%/.test(x.t) || gangFuer(x.t) === "Drogerie & Haushalt") return; var p = K.parseIngredientLine(x.t); if (!p || p.qty == null || !p.name) return;
      basis = basis || listeRechnen(); var k = K.einkaufsSchluessel(p), it = basis.filter(function (y) { return y.key === k; })[0];
      if (it && !it.have && zaehltZusammen(p, it) && !S.shopping.done[k] === !S.shopping.done["x:" + x.t]) { (mit[k] = mit[k] || []).push(x.t); extraItems.mit[x.t] = p; }
    });
    return basis && !Object.keys(mit).length ? basis : listeRechnen(extraItems.mit, mit);
  }
  // Nur zusammenlegen, was sich wirklich addieren lässt: „1 Packung Reis“ und 400 g oder „2x Milch“ und 500 ml bleiben zwei Zeilen
  function zaehltZusammen(p, it) { return it.einheiten.length === 1 && it.einheiten[0] === String(p.unit || "").replace("Stk", "") || p.unit !== "Pck" && it.gramm != null && K.zutatGramm(p, NW) != null; }
  function hakenSetzen(it, an) { [it.key].concat((it.eigen || []).map(function (t) { return "x:" + t; })).forEach(function (k) { if (an) S.shopping.done[k] = true; else delete S.shopping.done[k]; }); }
  function eigeneWeg(it) { if (it && it.eigen) S.shopping.extra = S.shopping.extra.filter(function (x) { return it.eigen.indexOf(x.t) === -1; }); }
  function listeRechnen(eigene, mit) {
    var list = S.shopping.list.filter(function (x) { return S.recipes[x.id]; }).map(function (x) { return { recipe: S.recipes[x.id].recipe, servings: x.servings }; });
    if (!list.length) return [];
    Object.keys(eigene || {}).forEach(function (t) { list.push({ recipe: { title: "", ingredients: [eigene[t]] } }); });
    var weg = S.shopping.weg || {};
    var items = K.shoppingList(list, S.pantry, NW).filter(function (it) { return !weg[it.key]; }), summe = {};
    items.forEach(function (it) { if (mit && mit[it.key]) { it.eigen = mit[it.key]; it.recipes = it.recipes.filter(Boolean); } });
    // Spaghetti und Penne kommen aus demselben Vorrat: Bedarf zusammenzählen
    items.forEach(function (it) { it.vk = V.schluessel(it.key); if (!(it.vk in summe)) summe[it.vk] = 0; if (it.gramm == null || summe[it.vk] == null) summe[it.vk] = null; else summe[it.vk] += it.gramm; });
    // Geplante Gerichte, die (noch) nicht auf der Liste stehen, brauchen auch etwas davon
    var liste = {}, res = {}; S.shopping.list.forEach(function (x) { var e = S.recipes[x.id]; if (!e) return; var f = e.recipe.servings ? x.servings / e.recipe.servings : 1, g = liste[x.id] = {}; e.recipe.ingredients.forEach(function (i) { if (!K.zaehltMit(i)) return; var k = V.schluessel(i), m = K.zutatGramm(i, NW); if (m) g[k] = (g[k] || 0) + m * f; }); });
    planTermine().forEach(function (t) { Object.keys(t.g).forEach(function (k) { var m = t.g[k], l = liste[t.id]; if (l && l[k]) { var ab = Math.min(l[k], m); l[k] -= ab; m -= ab; } if (m > 1) { var x = res[k] = res[k] || { g: 0, n: [] }; x.g += m; var n = titleOf(S.recipes[t.id]); if (x.n.indexOf(n) === -1) x.n.push(n); } }); });
    vorratStand.einkauf = true; var resDrin = {};
    items.forEach(function (it) { var rs = res[it.vk], st = vorratStand(it.key, summe[it.vk], rs ? rs.g : 0); if (rs) { it.auchFuer = rs; if (!resDrin[it.vk]) { resDrin[it.vk] = 1; it.resG = rs.g; } } it.verplant = !!st.verplant; it.have = st.da && !S.shopping.done[it.key]; it.wohlLeer = st.wohlLeer && fnAn("vorrat"); it.bedarf = summe[it.vk] == null && !rs ? null : (summe[it.vk] || 0) + (rs ? rs.g : 0); it.aisle = gangFuer(it.name, it.aisle); });
    vorratStand.einkauf = false;
    return items;
  }
  function extraItems() {
    return (S.shopping.extra || []).filter(function (x) { return !(x.t in extraItems.mit); }).map(extraItem);
  }
  function extraItem(x) { var it = { key: "x:" + x.t, text: x.t, name: x.t, aisle: gangFuer(x.t), recipes: [], extra: true, have: false };
      var a = extraItems.merk[x.t]; if (a === undefined) a = extraItems.merk[x.t] = V.artikel(x.t, NW.zutaten || NW) || null; if (it.aisle === "Drogerie & Haushalt") a = haushaltArtikel(x.t); if (a && a.key) { it.vk = a.key; it.kaufG = a.g; it.kaufName = a.name; var z = a.gang === "Drogerie & Haushalt" ? null : V.gezaehlt(x.t, a.key, it.aisle, NW.zutaten || NW); if (z) { it.zahl = z; it.kaufG = z.g; } else if (!V.istDauer(a.key, it.aisle)) it.ohneMenge = a.key; } it.gebucht = !!x.gebucht; return it; }
  extraItems.merk = {}; extraItems.mit = {};
  // Abhaken = eingekauft: kommt sofort in den Vorrat; Haken weg = wie vorher
  function einkaufVorrat(vk) {
    if (!fnAn("vorrat")) return; var gk = S.shopping.gekauft = S.shopping.gekauft || {};
    var buch = S.shopping.buch = S.shopping.buch || {}, alt = buch[vk], v = alt && alt.v || null; // buch: was gebucht wurde, damit der Kassenbon es später nicht noch einmal zählt (24e-bon-abgleich.js)
    if (!(vk in gk)) { gk[vk] = S.pantry[vk] ? JSON.parse(JSON.stringify(S.pantry[vk])) : null; v = alt && !alt.b && !alt.a && !alt.o && gk[vk] && gk[vk].kauf === alt.k ? { n: alt.n, g: alt.g, k: alt.k } : null; }
    if (gk[vk]) S.pantry[vk] = JSON.parse(JSON.stringify(gk[vk])); else delete S.pantry[vk];
    var da = "", vor = gk[vk] ? V.rest(gk[vk], vk, Date.now()) || 0 : 0; listeItems().forEach(function (it) { if (it.vk === vk && S.shopping.done[it.key] && !it.gebucht) { da = V.anzeige(vk, it.kaufName || it.name); V.kaufen(S.pantry, vk, Object.assign({}, it.zahl, { bedarf: (it.gramm || 0) + (it.resG || 0), g: it.kaufG, name: da, gang: it.aisle })); } });
    if (da) { var e = S.pantry[vk]; buch[vk] = { n: da, g: e.g == null ? 0 : Math.round(e.g - vor + (v ? v.g : 0)), k: e.kauf }; if (v) buch[vk].v = v; } else if (v) buch[vk] = v; else delete buch[vk];
    if (!da) delete gk[vk]; save("pantry");
  }
  // Kommt ein Rezept dazu, wird für seine Zutaten neu gerechnet (alte Haken und „Diesmal nicht“ gelten nicht mehr)
  function listeNeuRechnen(r) {
    var vks = {}; r.ingredients.forEach(function (i) { vks[V.schluessel(i)] = 1; });
    (S.shopping.extra || []).forEach(function (x) { if (S.shopping.done["x:" + x.t] && vks[extraItem(x).vk]) x.gebucht = 1; }); // liegt schon im Vorrat, sonst zählt es beim nächsten Haken doppelt
    ["done", "weg"].forEach(function (f) { Object.keys(S.shopping[f] || {}).forEach(function (k) { if (!/^x:/.test(k) && vks[V.schluessel(k)]) delete S.shopping[f][k]; }); });
    Object.keys(S.shopping.gekauft || {}).forEach(function (k) { if (vks[k]) delete S.shopping.gekauft[k]; });
  }
  function gangSheet(key, name) {
    var akt = gangFuer(name);
    sheet('<h2>' + esc(name) + '</h2>' + (/^x:/.test(key) || !fnAn("vorrat") ? '' : '<button class="btn accent" data-a="have" data-k="' + esc(key) + '">' + ic("jar") + 'Habe ich, in den Vorrat</button>') + '<h3>Abteilung im Laden</h3><p class="small muted">Die App merkt sich das für das nächste Mal.</p><div class="wrapchips">' +
      K.AISLES.map(function (g) { return '<button class="chip' + (g === akt ? " on" : "") + '" aria-pressed="' + (g === akt) + '" data-a="gang-setzen" data-k="' + esc(key) + '" data-n="' + esc(name) + '" data-g="' + esc(g) + '">' + esc(g) + '</button>'; }).join("") +
      '</div><button class="btn soft" data-a="close-sheet">Fertig</button>');
  }
  function gangSetzen(key, name, gang) {
    S.shopping.gaenge = S.shopping.gaenge || {};
    S.shopping.gaenge[K.normName(name)] = gang; save("shopping");
    if (S.lernen) { S.lernen.gaenge = S.lernen.gaenge || {}; S.lernen.gaenge[K.normName(name)] = gang; save("lernen"); } // geht wie alles Gelernte an Jakob
    closeSheet(); render(); toast(name + " → " + gang);
  }
  // Von Hand in den Vorrat (Jakob, 24.12.): mit Menge genau, ohne Menge eine übliche Packung
  function vorratAdd() {
    var el = $("#vorrat-q"), t = el ? el.value.replace(/\s+/g, " ").trim().slice(0, 60) : ""; if (!t) { if (el) el.focus(); return; }
    var a = V.artikel(t, NW.zutaten || NW); if (a ? a.drogerie : gangFuer(t) === "Drogerie & Haushalt") a = haushaltArtikel(t);
    if (!a) { zutatNeu(t); return; } a.text = t; vorratHand(a);
  }
  // Steht nirgends: trotzdem in den Vorrat, ab jetzt vorschlagen und als Gelerntes mitschicken (Jakob, 25.12.2026)
  function zutatNeu(t) {
    t = String(t || "").replace(/\s+/g, " ").trim().slice(0, 60); if (t.replace(/[^a-zäöüß]/gi, "").length < 2) { toast("Bitte einen Namen eintippen"); return; }
    if (gangFuer(t) === "Drogerie & Haushalt") { vorratHand(haushaltArtikel(t)); return; }
    var a = V.eigenes(t); a.text = t; var neu = K.lerneNeueZutat(S.lernen, a.name, { gang: gangFuer(a.name, a.gang) }); save("lernen");
    vorratHand(a, neu && neu.n === 1 ? " im Vorrat und neu gelernt" : "", neu && neu.n === 1 ? function () { delete S.lernen.neueZutaten[K.produktNorm(a.name)]; save("lernen"); } : null);
  }
  // Putzmittel und Drogerie (Jakob, 24.12.2026): ohne Menge, eigenes Fach, kommt nie in Rezepte
  function haushaltArtikel(t) { var a = V.eigenes(t, "Drogerie & Haushalt"); a.g = null; var h = V.haushalt(t); if (h) a.key = h.key; return a; } // „Klopapier“ auf der Liste = Toilettenpapier auf dem Bon
  function vorratHand(a, text, auch) {
    var alt = S.pantry[a.key] ? JSON.parse(JSON.stringify(S.pantry[a.key])) : null, o = { name: a.name, gang: gangFuer(a.name, a.gang) }, z = a.gang === "Drogerie & Haushalt" ? null : V.gezaehlt(a.text, a.key, o.gang, NW.zutaten || NW);
    if (z) { a.g = z.g; Object.assign(o, z); }
    if (a.g) V.kaufen(S.pantry, a.key, Object.assign({ g: a.g, quelle: "hand" }, o)); else V.setzen(S.pantry, a.key, "da", o);
    save("pantry"); closeSheet(); render(); var n = $("#vorrat-q"); if (n) try { n.focus({ preventScroll: true }); } catch (e) { /* egal */ }
    toastZurueck(a.name + (text || " im Vorrat"), function () { if (auch) auch(); if (alt) S.pantry[a.key] = alt; else delete S.pantry[a.key]; save("pantry"); render(); });
  }
  function extraAdd() {
    var el = $("#extra-q"), t = el ? el.value.replace(/\s+/g, " ").trim().slice(0, 60) : "";
    if (!t) { if (el) el.focus(); return; }
    S.shopping.extra = S.shopping.extra || [];
    var da = S.shopping.extra.filter(function (x) { return x.t.toLowerCase() === t.toLowerCase(); })[0], wagen = da && S.shopping.done["x:" + da.t];
    if (!da) S.shopping.extra.push({ t: t, at: Date.now() });
    else if (wagen) { delete S.shopping.done["x:" + da.t]; if (da.gebucht) delete da.gebucht; else { var vk = extraItem(da).vk; if (vk) einkaufVorrat(vk); } } // wie Haken weg: Vorrat wie vorher
    UI.mengeFuer = !da && extraItem({ t: t }).ohneMenge ? t : null; save("shopping"); render(); if (da) toast("„" + da.t + "“ " + (wagen ? "ist wieder offen" : "steht schon auf der Liste"));
    var n = $("#extra-q"); if (n) try { n.focus({ preventScroll: true }); } catch (e) { /* egal */ }
  }
  function ohneAdd(liste, sel) {
    var el = $(sel), w = el ? el.value.replace(/\s+/g, " ").trim().slice(0, 40) : "";
    if (w.length < 3) { if (w) toast("Mindestens drei Buchstaben"); return; }
    if (!liste.some(function (x) { return x.toLowerCase() === w.toLowerCase(); })) liste.push(w);
  }
  var extraZeile = function () {
    return '<div class="addrow"><div class="feld"><button class="plus" data-a="extra-add" aria-label="Auf die Liste setzen">' + ic("plus") + '</button><input id="extra-q" placeholder="Was brauchst du noch?" autocomplete="off" enterkeyhint="done" aria-label="Eigener Eintrag"></div></div>' +
      mengeLeiste() + (S.meta.guides.einkauf ? guide("extra") : '');
  };
  // Wie viel davon? Übliche Mengen zum Antippen, eigene zum Eintippen. Nichts davon ist Pflicht (28.12.2026)
  function mengeLeiste() {
    var t = UI.mengeFuer, x = t && (S.shopping.extra || []).filter(function (y) { return y.t === t; })[0]; if (!x || S.shopping.done["x:" + t]) { UI.mengeFuer = null; return ""; }
    var it = extraItem(x), n = mengeOhne(t); return '<div class="mengeleiste"><div class="sec-head"><h2>' + esc(n) + ': wie viel?</h2><button class="link" data-a="menge-egal">Egal</button></div><div class="wrapchips">' + V.mengenVorschlag(it.vk, it.aisle, NW.zutaten || NW).map(function (m) { return '<button class="chip" data-a="menge-fuer" data-v="' + esc(m) + '">' + esc(/^\d+$/.test(m) ? m + " Stück" : m) + '</button>'; }).join("") + '<input class="input" id="menge-q" placeholder="z. B. 350 g" maxlength="16" autocomplete="off" enterkeyhint="done" aria-label="Menge ' + esc(n) + '"></div></div>';
  }
  function mengeOhne(t) { return t.replace(/^(?:\d+(?:[.,]\d+)?|½)\s*(?:(?:kg|g|ml|l|stück|strauch|sträuche|netze?|packung(?:en)?|dosen?|bund|schalen?|becher|gläser|glas|flaschen?|beutel)\s+)?(?=\S)/i, "").trim() || t; }
  function mengeSetzen(m) {
    var t = UI.mengeFuer, l = S.shopping.extra || [], x = l.filter(function (y) { return y.t === t; })[0]; if (!x) return; m = m.replace(/\s+/g, " ").trim(); if (!m) { UI.mengeFuer = null; render(); return; }
    var neu = (m.replace(/^(\d+(?:[.,]\d+)?)\s*stück$/i, "$1") + " " + mengeOhne(t)).slice(0, 60); if (!extraItem({ t: neu }).zahl) { toast("Bitte mit Zahl, zum Beispiel 3 oder 350 g"); return; }
    if (l.some(function (y) { return y !== x && y.t.toLowerCase() === neu.toLowerCase(); })) l.splice(l.indexOf(x), 1); else x.t = neu; UI.mengeFuer = null; save("shopping"); render(); var q = $("#extra-q"); if (q) try { q.focus({ preventScroll: true }); } catch (e) { /* egal */ }
  }
  function viewEinkauf() {
    var items = listeItems();
    var need = items.filter(function (i) { return !i.have; }), have = items.filter(function (i) { return i.have; });
    var open = need.filter(function (i) { return !S.shopping.done[i.key]; }), cart = need.filter(function (i) { return S.shopping.done[i.key]; });
    var aisles = {};
    open.forEach(function (i) { (aisles[i.aisle] = aisles[i.aisle] || []).push(i); });
    gangReihe.f = null;
    var recs = S.shopping.list.filter(function (x) { return S.recipes[x.id]; });
    var hatListe = recs.length || (S.shopping.extra || []).length;
    var head = '<header class="topbar"><h1>Einkauf</h1>' + (hatListe ? '<button class="iconbtn" data-a="share-list" aria-label="Liste teilen">' + ic("share") + '</button>' : '') + '</header>' +
      (hatListe ? '<p class="hello">' + (open.length ? open.length + " offen" : "Alles erledigt") + (cart.length ? " · " + cart.length + " im Wagen" : "") + '</p>' : '');
    if (!hatListe && UI.bau) { // Vorschau im Baukasten mit ausgedachten Einträgen
      var bsp = [["Obst & Gemüse", ["500 g Tomaten", "2 Möhren"]], ["Kühlregal", ["200 g Feta"]], ["Trockenware", ["250 g rote Linsen"]]], zeile = function (x) { return '<div class="row"><span class="check"></span><span class="main"><span class="title">' + x + '</span></span></div>'; };
      return head + '<p class="hello">Beispiel</p>' + (dz("eink") === "eine" ? '<div class="group">' + bsp.map(function (g) { return g[1].map(zeile).join(""); }).join("") + '</div>' : bsp.map(function (g) { return '<section class="sec"><div class="sec-head"><h2>' + esc(g[0]) + '</h2></div><div class="group">' + g[1].map(zeile).join("") + '</div></section>'; }).join(""));
    }
    if (!hatListe) return head + guide("einkauf") + extraZeile() + oftChips(items) + '<div class="group empty">' + ic("bag") + '<p><b>Die Einkaufsliste ist leer.</b></p><p class="muted small">Öffne ein Rezept und lege die fehlenden Zutaten auf die Liste.</p><button class="btn soft" style="width:auto" data-a="tab" data-t="rezepte">Zu den Rezepten</button></div>';
    var progress = need.length ? '<div class="progress" aria-hidden="true"><i style="width:' + Math.round(cart.length / need.length * 100) + '%"></i></div>' : '';
    return head + progress + guide("einkauf") + sparKarte() + (open.length ? '<button class="btn accent" data-a="laden-start">' + ic("bag") + 'Im Laden</button>' : '') + monatsKarte() + extraZeile() + oftChips(items) +
      '<div class="wrapchips">' + recs.map(function (x) {
        return '<span class="rchip"><span>' + esc(titleOf(S.recipes[x.id])) + ' · ' + portionText(x.servings) + '</span><button data-a="unlist" data-id="' + esc(x.id) + '" aria-label="' + esc(titleOf(S.recipes[x.id])) + ' von der Liste nehmen">' + ic("x") + '</button></span>';
      }).join("") + '</div>' +
      (dz("eink") === "eine" ? (open.length ? '<div class="group">' + Object.keys(aisles).sort(gangReihe).map(function (a2) { return aisles[a2].map(shopRow).join(""); }).join("") + '</div>' : '') : Object.keys(aisles).sort(gangReihe).map(function (a2) {
        return '<section class="sec"><div class="sec-head"><h2>' + esc(a2) + '</h2><span class="small muted num">' + aisles[a2].length + '</span></div><div class="group">' + aisles[a2].map(shopRow).join("") + '</div></section>';
      }).join("")) +
      (cart.length ? '<section class="sec"><div class="sec-head"><h2>Im Wagen</h2><span class="small muted num">' + cart.length + '</span></div><div class="group">' + cart.map(shopRow).join("") + '</div></section>' : '') +
      '<div class="btnrow"><button class="btn" data-a="copy-all">' + ic("copy") + 'Kopieren</button><button class="btn soft" data-a="clear-list">' + (open.length ? "Liste leeren" : "Einkauf abschließen") + '</button></div>' +
      (have.length ? '<section class="sec"><div class="sec-head"><h2>Schon zu Hause</h2><button class="link" data-a="toggle-have">' + (UI.showHave ? "Ausblenden" : have.length + " anzeigen") + '</button></div>' +
        (UI.showHave ? '<div class="group">' + have.map(function (i) {
          return '<div class="row"><span class="main"><span>' + esc(i.text) + '</span><span class="sub">reicht laut Vorrat</span></span><button class="btn ghost" style="width:auto" data-a="need" data-k="' + esc(i.key) + '">Doch kaufen</button></div>';
        }).join("") + '</div>' : '') + '</section>' : '');
  }
  function shopRow(i) {
    var done = !!S.shopping.done[i.key];
    return '<div class="row' + (done ? " done" : "") + '"' + (done ? '' : ' data-gang="' + esc(i.key) + '" data-n="' + esc(i.name) + '"') + '><button class="check" role="checkbox" aria-checked="' + done + '" data-a="done" data-k="' + esc(i.key) + '" aria-label="' + esc(i.name) + ' in den Wagen">' + ic("check") + '</button>' +
      '<button class="main" style="background:none;border:0;text-align:left;padding:0" data-a="' + (i.extra && !done && (i.zahl || i.ohneMenge) ? 'menge-auf" aria-expanded="' + (UI.mengeFuer === i.text) : 'copy-item') + '" data-t="' + esc(i.text) + '" aria-label="' + esc(i.text) + (i.extra && !done && (i.zahl || i.ohneMenge) ? ': Menge ändern' : ' kopieren') + '"><span class="title">' + esc(i.text) + '</span>' +
      '<span class="sub">' + (i.extra ? done || !i.vk || i.zahl ? "eigener Eintrag" : i.ohneMenge ? "Menge angeben" : "eigener Eintrag" : (i.wohlLeer && !done ? '<b class="wohl">wohl leer</b> · ' : '') + esc(i.partsText ? i.partsText + " · " : "") + esc(i.recipes.length > 1 ? i.recipes.length + " Rezepte" : i.recipes[0] || "") + (i.eigen ? " + eigener Eintrag" : "") + (!done && (S.meta.ladenVon || {})[i.vk] ? ' · zuletzt bei ' + esc(S.meta.ladenVon[i.vk]) : "") + (i.auchFuer && !i.have ? ' · <b class="wohl">+ ' + esc(mengeKurz(Math.round(i.auchFuer.g), i.aisle, i.name)) + '</b> eingeplant für ' + esc(i.auchFuer.n.join(", ")) : "")) + '</span></button>' +
      (i.extra ? '<button class="ibtn" data-a="extra-weg" data-t="' + esc(i.text) + '" aria-label="' + esc(i.text) + ' entfernen" title="Entfernen">' + ic("x") + '</button>' : '') +
      (done ? '' : '<button class="sr" data-a="gang" data-k="' + esc(i.key) + '" data-n="' + esc(i.name) + '" aria-label="' + esc(i.name) + ': Gang ändern (jetzt ' + esc(i.aisle) + ')">Abteilung ändern</button>') +
      (i.extra ? '' : i.wohlLeer && !done ? '<button class="sr" data-a="noch-da" data-k="' + esc(i.key) + '">' + esc(i.name) + ' ist noch da</button>' : '<button class="sr" data-a="diesmal-weg" data-k="' + esc(i.key) + '">' + esc(i.name) + ' diesmal von der Liste nehmen</button>') +
      (done || i.extra ? '' : '<button class="ibtn" hidden data-a="have" data-k="' + esc(i.key) + '" aria-label="' + esc(i.name) + ': habe ich schon zu Hause" title="Habe ich schon">' + ic("home") + '</button>') + '</div>';
  }

