  // ------------------------------------------------------------------ Kind und Baby im Haushalt (Jakob, 26.12.2026)
  // S.prefs.persons = Erwachsene, S.prefs.kinder = [{ s: Stufe, p: eigene Portionsgröße, seit: "2026-12" }]. Kein Name, kein Geburtstag. Regeln und Quellen: kern/kinder-kern.js
  // Nichts davon ins Gelernte, in gezählte Tipps, ins Protokoll oder in geteilte Links. Nur in die eigene Sicherung.
  // S.meta.esser["2026-12-27|id"] = "gross" | "kind" (sonst essen alle mit) · S.meta.kindOk[id] = Hinweise gelesen, gilt bis zum Kochen oder bis neu eingeplant
  var KI = KinderKern, KIND_OK = 8 * 864e5, ESSER = [["alle", "Alle"], ["gross", "Ohne Kinder"], ["kind", "Nur Kinder"]];
  function kinderListe() { return S.prefs.kinder || []; }
  function haushaltPortionen(wer) { return KI.portionen(S.prefs.persons || 2, kinderListe(), wer || "alle"); }
  // Am Rezept gewählte Portionen: S.meta.portionen[id] = { n, at }. Bleibt über einen Neustart, solange das Rezept auf der Liste steht, geplant oder eingekauft ist, sonst einen Tag
  function portionenWahl(id) { var p = S.meta.portionen, x = p && Object.prototype.hasOwnProperty.call(p, id) && p[id]; return x && x.n || 0; }
  function portionenSetzen(id, n) { var p = S.meta.portionen = istObjekt(S.meta.portionen) ? S.meta.portionen : {}; if (n) p[id] = { n: n, at: Date.now() }; else delete p[id]; if ((S.meta.kochen || {}).id === id) delete S.meta.kochen.serv; save("meta"); }
  function portionenLeer() { S.meta.portionen = {}; save("meta"); }
  function portionenSichern(p) { // aus Speicher oder Sicherung: nur bekannte Rezepte und sinnvolle Zahlen
    var o = {}; if (istObjekt(p)) Object.keys(p).forEach(function (id) { var x = p[id]; if (Object.prototype.hasOwnProperty.call(S.recipes, id) && istObjekt(x) && typeof x.n === "number" && x.n >= 0.5 && x.n <= 100) o[id] = { n: x.n, at: x.at > 0 && x.at <= Date.now() ? +x.at : Date.now() }; }); return o;
  }
  function portionenAufraeumen(sofort) { // sofort = Rezepte, die gerade von der Liste kamen
    var alt = S.meta.portionen = portionenSichern(S.meta.portionen), ok = S.meta.planOk || {}, heute = tagKey(new Date()), n = 0;
    Object.keys(alt).forEach(function (id) {
      if ((S.meta.kochen || {}).id === id || S.shopping.list.some(function (x) { return x.id === id; }) || (S.meta.mahl || []).some(function (m) { return m.id === id; }) || Object.keys(S.plan).some(function (d) { return d >= heute && S.plan[d].indexOf(id) !== -1 && !ok[d + "|" + id]; })) return;
      if (sofort ? sofort.indexOf(id) !== -1 : Date.now() - alt[id].at > 864e5) { delete alt[id]; n++; }
    });
    if (n) save("meta");
  }
  function portionText(n) { return String(n).replace(".", ","); }
  function kinderText(n) { return n + (n === 1 ? " Kind" : " Kinder"); }
  function haushaltText(wer) {
    var e = S.prefs.persons || 2, k = kinderListe().length; if (!k) return e + (e === 1 ? " Person" : " Personen"); var gr = e + (e === 1 ? " Erwachsener" : " Erwachsene");
    return wer === "kind" ? kinderText(k) : wer === "gross" ? gr : gr + " und " + kinderText(k);
  }
  // Wer isst mit? Geplant: gilt für diesen Tag; sonst nur für heute
  function esserTag(id, d) { if (d) return d; var t = fnAn("woche") ? planDieseWoche().filter(function (x) { return x.ids.indexOf(id) !== -1 && !(S.meta.planOk || {})[x.key + "|" + id]; })[0] : null; return t ? t.key : tagKey(new Date()); }
  function esser(id, d) { var m = S.meta.esser; return kinderListe().length && m && Object.keys(m).length && m[esserTag(id, d) + "|" + id] || "alle"; }
  function esserVon(r, d) { var m = S.meta.esser; if (!kinderListe().length || !m || !Object.keys(m).length) return "alle"; var id = Object.keys(S.recipes).filter(function (k) { return S.recipes[k].recipe === r; })[0]; return id ? esser(id, d) : "alle"; }
  function esserSetzen(id, d, w) { var m = S.meta.esser = S.meta.esser || {}, k = esserTag(id, d) + "|" + id; if (w === "alle") delete m[k]; else m[k] = w; portionenSetzen(id); planTermine.l = null; save("meta"); }
  function esserFeld(id, d, wo) { var w = esser(id, d); return '<div class="seg esser" role="group" aria-label="Wer isst mit?">' + ESSER.map(function (x) { return '<button data-a="kind-esser" data-id="' + esc(id) + '" data-d="' + (d || "") + '" data-w="' + x[0] + '" data-wo="' + (wo || "") + '" aria-pressed="' + (w === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div>'; }
  function kinderAufraeumen(heute) { ["esser"].forEach(function (f) { Object.keys(S.meta[f] || {}).forEach(function (k) { if (k.slice(0, 10) < heute) { delete S.meta[f][k]; save("meta"); } }); }); }

  // ---- Hinweise am Rezept
  var KIND_KURZ = { honig: "Nicht fürs Baby", alkohol: "Alkohol, nichts für Kinder", roh: "Fürs Kind nur durchgegart", stueck: "Fürs Kind zerkleinern", salz: "Scharf, fürs Kind vorher abnehmen", mag: "Steht auf der Kinderliste" };
  function kindHinweise(id, d) { var e = S.recipes[id]; if (!e || !kinderListe().length || esser(id, d) === "gross") return []; return KI.hinweise(e.recipe, kinderListe(), { aus: S.prefs.kindAus, mag: S.prefs.kindMag, passt: K.enthaeltZutat }); }
  function kindGelesen(id) { var t = (S.meta.kindOk || {})[id]; return !!t && Date.now() - t < KIND_OK; }
  function kindNeueRunde(id) { if (S.meta.kindOk && S.meta.kindOk[id]) { delete S.meta.kindOk[id]; save("meta"); } }
  function kindOk(ids) { S.meta.kindOk = S.meta.kindOk || {}; ids.forEach(function (id) { S.meta.kindOk[id] = Date.now(); }); Object.keys(S.meta.kindOk).forEach(function (id) { if (!S.recipes[id] || !kindGelesen(id)) delete S.meta.kindOk[id]; }); save("meta"); }
  function kindQuelle(q) { var x = KI.QUELLEN[q]; return x ? '<a class="kpq" href="' + x[1] + '" target="_blank" rel="noopener">Quelle: ' + esc(x[0]) + '</a>' : ""; }
  function kindListe(l, ohneQuelle) { return '<ul>' + l.map(function (h) { return '<li><b>' + esc(h.titel) + '</b>' + (h.zutaten.length ? '<span class="small muted">' + esc(h.zutaten.join(", ")) + '</span>' : '') + '<span>' + esc(h.text) + '</span>' + (ohneQuelle ? '' : kindQuelle(h.q)) + '</li>'; }).join("") + '</ul>'; }
  var KIND_WORT = { honig: "Honig", alkohol: "Alkohol", roh: "durchgaren", stueck: "kleine Stücke", salz: "Schärfe", baby: "Babyportion ohne Salz", mag: "mag nicht jeder" };
  var KIND_GRENZE = "Die App liest nur Zutaten und Schritte und kann etwas übersehen. Allergien prüft sie nicht. Im Zweifel frag die Kinderarztpraxis.";
  function kindKarte(id) { // am Rezept nur eine Zeile, alles Weitere auf Tipp
    var l = kindHinweise(id); if (!l.length) return ""; var n = l.map(function (h) { return KIND_WORT[h.k]; });
    return erklaerZeile("person", "Fürs Kind beachten", n.filter(function (x, i) { return n.indexOf(x) === i; }).join(", "), "Fürs Kind beachten", '<div class="kpwarn">' + kindListe(l) + '</div><p class="small muted">' + KIND_GRENZE + '</p>', "kindkarte");
  }
  function kindZutat(l, n) { var h = l.filter(function (x) { return x.idx.indexOf(n) !== -1; })[0]; return h ? '<span class="sub kindz">' + KIND_KURZ[h.k] + '</span>' : ""; }
  function kindSchritt(id, cl, k) { // Kochmodus: beim ersten Schritt, in dem es darauf ankommt
    if (cl[k].bereitlegen) return ""; var hat = function (c, h) { return !c.bereitlegen && (c.zutaten || []).some(function (n) { return h.idx.indexOf(n) !== -1; }); };
    var l = kindHinweise(id).filter(function (h) { return h.k === "baby" ? (h.schritt === cl[k].k || (cl[k].auch || []).indexOf(h.schritt) !== -1) && !cl.slice(0, k).some(function (c) { return !c.bereitlegen && c.k === h.schritt; }) : h.k !== "mag" && hat(cl[k], h) && !cl.slice(0, k).some(function (c) { return hat(c, h); }); }).sort(function (a, b) { return (b.k === "baby") - (a.k === "baby"); });
    return l.length ? '<div class="note info kindschritt">' + l.map(function (h) { return '<b>' + esc(h.titel) + '</b><span>' + esc(h.text) + '</span>'; }).join("") + '</div>' : "";
  }
  // Einmal je Runde als Fenster: vor dem Kochen oder beim Einplanen. true = Fenster steht, die Aktion läuft nach „Verstanden“ weiter
  function kindErst(id, wo) {
    var l = kindHinweise(id); if (!l.length || kindGelesen(id)) return false;
    sheet('<div class="kpwarn"><h2>Kurz fürs Kind</h2><p class="small muted">' + esc(titleOf(S.recipes[id])) + '</p>' + kindListe(l, true) + '<p class="small muted">' + KIND_GRENZE + ' Die Quellen stehen am Rezept.</p></div><button class="btn accent" data-a="kind-ok" data-id="' + esc(id) + '" data-wo="' + wo + '">' + (wo === "kochen" ? 'Verstanden, los geht’s' : 'Verstanden') + '</button><button class="btn soft" data-a="kind-ohne" data-id="' + esc(id) + '" data-wo="' + wo + '">Diesmal isst kein Kind mit</button>');
    return true;
  }
  function kindWocheSheet(ids) { // mehrere Gerichte auf einmal eingeplant: ein Fenster für alle
    var l = ids.map(function (id) { return [id, kindHinweise(id)]; }).filter(function (x) { return x[1].length; }); if (!l.length) return false;
    sheet('<h2>Kurz fürs Kind</h2><p class="small muted">Bei diesen Gerichten gibt es etwas zu beachten. Was genau, steht am Rezept.</p><div class="group">' + l.map(function (x) { return '<button class="row" data-a="open" data-id="' + esc(x[0]) + '"><span class="main"><span class="title">' + esc(titleOf(S.recipes[x[0]])) + '</span><span class="sub">' + esc(x[1].map(function (h) { return h.titel; }).join(", ")) + '</span></span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div><button class="btn accent" data-a="close-sheet">Alles klar</button>'); return true;
  }

  // ---- Eingeben: in der Einführung und unter „Ich & Haushalt“
  function kindName(n) { var l = kinderListe(), s = l[n].s, gl = l.filter(function (k) { return k.s === s; }); return KI.STUFE[s][1] + (gl.length > 1 ? " " + (l.slice(0, n + 1).filter(function (k) { return k.s === s; }).length) : ""); }
  function kindPortion(k) { return k.s === "baby" && k.p == null ? "zählt bei den Portionen nicht mit" : k.p != null ? ({ 0.25: "eine Viertelportion", 0.5: "eine halbe Portion", 0.75: "eine Dreiviertelportion", 1: "eine ganze Portion" })[k.p] : k.s === "jugend" ? "eine ganze Portion" : "Portion automatisch, etwa " + Math.round(KI.anteil(k) * 100) + " % von Erwachsenen"; }
  function kindAlt(k) { var t = new Date(); return k.seit && k.s !== "jugend" && (t.getFullYear() - +k.seit.slice(0, 4)) * 12 + t.getMonth() + 1 - +k.seit.slice(5) >= (k.s === "baby" ? 6 : 12); }
  function kinderFelder(kurz) {
    var l = kinderListe(), auf = UI.kindAuf, stufen = function (n, s) { return '<div class="group" role="radiogroup" aria-label="Wie alt ist das Kind?">' + KI.STUFEN.map(function (x) { return '<button class="row" role="radio" aria-checked="' + (x[0] === s) + '" data-a="kind-stufe" data-n="' + n + '" data-v="' + x[0] + '"><span class="main"><span class="title">' + x[1] + '</span><span class="sub">' + x[2] + '</span></span>' + (x[0] === s ? ic("check") : '') + '</button>'; }).join("") + '</div>'; };
    return '<div class="kinder" data-kurz="' + (kurz ? 1 : "") + '"><div class="sec-head"><h2>' + (kurz ? 'Kinder' : 'Isst ein Kind mit?') + '</h2>' + erklaer("Kinder im Haushalt", '<p>Kinder essen kleinere Portionen. Die App rechnet das nach Alter aus und rundet auf halbe Portionen. Zähl sie bei den Erwachsenen nicht noch einmal mit.</p><p>Ein Baby zählt bei den Portionen nicht mit. Dafür sagt dir die App beim Kochen, wann du etwas abnehmen kannst.</p><p>Kein Name, kein Geburtstag. Die Angabe bleibt auf deinem Gerät und wird nie verschickt.</p>') + '</div>' +
      (l.length ? '<div class="group">' + l.map(function (k, n) { return '<button class="row" data-a="kind-auf" data-n="' + n + '" aria-expanded="' + (auf === n) + '">' + ic("person") + '<span class="main"><span class="title">' + kindName(n) + '</span><span class="sub">' + KI.STUFE[k.s][2] + ', ' + kindPortion(k) + (kindAlt(k) ? '. Passt die Stufe noch?' : '') + '</span></span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div>' : '') +
      (typeof auf === "number" && l[auf] ? '<div class="kindauf"><b>' + kindName(auf) + '</b>' + stufen(auf, l[auf].s) + '<div class="field"><label class="mitinfo">Wie viel isst es?' + erklaer("Wie viel isst ein Kind?", '<p>„Auto“ rechnet nach Alter mit den Energie-Richtwerten der DGE.</p><p>Faustregel: Eine Portion Beilage passt in die Hände des Kindes, wenn es sie zur Schale formt.</p><p>Kinder spüren selbst, wann sie satt sind. Isst deins mehr oder weniger, wähl es hier.</p>' + kindQuelle("energie") + kindQuelle("hand")) + '</label><div class="seg" role="group" aria-label="Portionsgröße">' + [["", "Auto"], ["0.25", "¼"], ["0.5", "½"], ["0.75", "¾"], ["1", "1"]].map(function (x) { return '<button data-a="kind-portion" data-n="' + auf + '" data-v="' + x[0] + '" aria-pressed="' + (String(l[auf].p == null ? "" : l[auf].p) === x[0]) + '"' + (x[0] ? ' aria-label="' + kindPortion({ s: l[auf].s, p: +x[0] }) + '"' : ' aria-label="Automatisch nach Alter"') + '>' + x[1] + '</button>'; }).join("") + '</div></div><div class="btnrow"><button class="btn soft" data-a="kind-auf" data-n="' + auf + '">Fertig</button><button class="btn ghost" data-a="kind-weg" data-n="' + auf + '">Kind entfernen</button></div></div>' : '') +
      (auf === "neu" ? '<div class="kindauf"><b>Wie alt ist das Kind?</b>' + stufen("neu", "") + '</div>' : l.length < 8 ? '<button class="btn soft" data-a="kind-auf" data-n="neu">' + ic("plus") + (l.length ? 'Weiteres Kind' : 'Kind hinzufügen') + '</button>' : '') +
      '<p class="small muted" role="status">' + (l.length ? portionText(haushaltPortionen()) + ' Portionen für ' + haushaltText() : 'Kein Name, kein Geburtstag.') + '</p>' +
      (l.length && !kurz ? '<div class="group"><button class="row" data-a="kind-mehr">' + ic("info") + '<span class="main"><span class="title">Hinweise, Vorlieben und Ideen</span></span>' + ic("chev", "chev") + '</button></div>' : '') + '</div>';
  }
  function kinderMalen() { Array.prototype.forEach.call(document.querySelectorAll("#layer .kinder"), function (d) { d.outerHTML = kinderFelder(!!d.dataset.kurz); }); }
  function kindGeaendert() { S.meta.kindOk = {}; V.personen(haushaltPortionen()); portionenLeer(); planTermine.l = null; save("prefs"); save("meta"); render(); kinderMalen(); }
  function kindMehrSheet() {
    var l = kinderListe(), aus = S.prefs.kindAus || {}, st = l.map(function (k) { return k.s; }), mag = S.prefs.kindMag || [];
    sheet('<h2>Hinweise und Ideen</h2>' +
      '<section class="sec"><div class="sec-head"><h2>Wovor soll die App warnen?</h2>' + erklaer("Wann kommt ein Hinweis?", '<p>Nur wenn er zum Alter passt: einmal als Fenster, bevor du kochst oder etwas einplanst. Dazu kurz an der Zutat und beim passenden Schritt.</p><p>' + KIND_GRENZE + '</p>') + '</div><div class="group kindwarn">' + KI.WARNEN.map(function (w) { var da = w[3].some(function (s) { return st.indexOf(s) !== -1; }), alt = w[3].map(function (s) { return KI.STUFE[s]; }), bis = w[3].length > 5 ? "in jedem Alter" : alt.length === 1 ? alt[0][2] : "bis " + alt[alt.length - 1][2].replace(/^.*bis /, "");
        return '<div class="row"><span class="main"><span class="title">' + w[1] + '</span><span class="sub">' + bis.charAt(0).toUpperCase() + bis.slice(1) + (da ? '' : ', bei dir gerade nicht') + '</span></span>' + erklaer(w[1], '<p>' + w[2] + '</p>' + kindQuelle(w[4])) + '<button class="toggle" role="switch" aria-checked="' + !aus[w[0]] + '" aria-label="' + w[1] + '" data-a="kind-warn" data-k="' + w[0] + '"></button></div>'; }).join("") + '</div></section>' +
      '<section class="sec"><div class="sec-head"><h2>Was ein Kind nicht mag</h2>' + erklaer("Was ein Kind nicht mag", '<p>Rezepte damit bleiben sichtbar, du siehst nur einen Hinweis.</p><p>Trag hier auch ein, was du sonst fürs Kind im Blick behalten willst. Für Allergien reicht das nicht.</p>') + '</div><div class="addrow"><input class="input" id="kind-mag" placeholder="z. B. Pilze" aria-label="Zutat, die ein Kind nicht mag" autocomplete="off" enterkeyhint="done" maxlength="40"><button class="btn soft" data-a="kind-mag-neu">Hinzufügen</button></div>' + (mag.length ? '<div class="wrapchips">' + mag.map(function (w) { return '<button class="chip on" data-a="kind-mag-weg" data-w="' + esc(w) + '" aria-label="' + esc(w) + ' entfernen">' + esc(w) + ic("x") + '</button>'; }).join("") + '</div>' : '') + '</section>' +
      '<section class="sec"><div class="sec-head"><h2>Rezepte für Kinder finden</h2>' + erklaer("Rezepte für Kinder finden", '<p>Tipp einen Begriff an, dann sucht Qwant (Frankreich) danach. Du kannst ihn auch bei Instagram eingeben.</p>' + (st.indexOf("baby") !== -1 ? '<p>Die App hat selbst keine Breirezepte. Sie sagt dir beim Kochen, wann du etwas fürs Baby abnehmen kannst.</p>' + kindQuelle("beikost") : '') + '<p>Außer dem offiziellen Kanal empfiehlt die App keine Kanäle, weil niemand hier prüft, was dort steht.</p>') + '</div><div class="wrapchips">' + KI.suchen(l).map(function (x) { return '<a class="chip" href="https://www.qwant.com/?q=' + encodeURIComponent(x) + '" target="_blank" rel="noopener">' + esc(x) + '</a>'; }).join("") + '</div><div class="group"><a class="row" href="https://www.instagram.com/' + KI.KANAL[0] + '/" target="_blank" rel="noopener"><span class="main"><span class="title">@' + KI.KANAL[0] + '</span><span class="sub">' + KI.KANAL[1] + '</span></span>' + ic("chev", "chev") + '</a></div></section>' +
      '<section class="sec"><div class="sec-head"><h2>Kompass</h2>' + erklaer("Kindergerichte im Kompass", '<p>Die Empfehlungen im Kompass gelten für Erwachsene. Darum zählen Gerichte, die nur für Kinder gekocht wurden, sonst nicht mit.</p>') + '</div><div class="group"><div class="row"><span class="main"><span class="title">Gerichte nur für Kinder mitzählen</span></span><button class="toggle" role="switch" aria-checked="' + !!S.prefs.kindKompass + '" aria-label="Gerichte nur für Kinder mitzählen" data-a="kind-kompass"></button></div></div></section>' +
      '<button class="btn soft" data-a="profil">Zurück zu „Ich & Haushalt“</button>');
  }
  function kindMagNeu() { S.prefs.kindMag = (S.prefs.kindMag || []).slice(0, 29); ohneAdd(S.prefs.kindMag, "#kind-mag"); S.meta.kindOk = {}; save("prefs"); save("meta"); render(); kpBleib(kindMehrSheet); }
  document.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && ev.target.id === "kind-mag") { ev.preventDefault(); kindMagNeu(); } });
  function kindWeiter(wo, id) { if (wo === "kochen") { closeSheet(true); render(); startCook(id); } else if (wo === "plan") { render(); planSheet(id); } else { if ($("#layer .sheet")) closeSheet(); render(); } }
  function kindKlick(a, el) {
    var id = el.dataset.id, n = el.dataset.n === "neu" ? "neu" : +el.dataset.n, l = kinderListe().slice(), jetzt = tagKey(new Date()).slice(0, 7);
    if (a === "kind-auf") { UI.kindAuf = UI.kindAuf === n ? null : n; kinderMalen(); }
    else if (a === "kind-stufe") { if (!KI.STUFE[el.dataset.v]) return; if (n === "neu") { l.push({ s: el.dataset.v, seit: jetzt }); UI.kindAuf = null; } else if (l[n]) l[n] = Object.assign({}, l[n], { s: el.dataset.v, seit: jetzt }); S.prefs.kinder = KI.sauber(l); kindGeaendert(); }
    else if (a === "kind-portion") { if (!l[n]) return; l[n] = { s: l[n].s, seit: l[n].seit }; if (el.dataset.v) l[n].p = +el.dataset.v; S.prefs.kinder = KI.sauber(l); kindGeaendert(); }
    else if (a === "kind-weg") { l.splice(n, 1); S.prefs.kinder = l; UI.kindAuf = null; if (!l.length) S.meta.esser = {}; kindGeaendert(); }
    else if (a === "kind-mehr") kindMehrSheet();
    else if (a === "kind-warn") { S.prefs.kindAus = Object.assign({}, S.prefs.kindAus); if (S.prefs.kindAus[el.dataset.k]) delete S.prefs.kindAus[el.dataset.k]; else S.prefs.kindAus[el.dataset.k] = true; S.meta.kindOk = {}; save("prefs"); save("meta"); el.setAttribute("aria-checked", String(!S.prefs.kindAus[el.dataset.k])); render(); }
    else if (a === "kind-kompass") { S.prefs.kindKompass = !S.prefs.kindKompass; save("prefs"); el.setAttribute("aria-checked", String(S.prefs.kindKompass)); render(); }
    else if (a === "kind-mag-neu") kindMagNeu();
    else if (a === "kind-mag-weg") { S.prefs.kindMag = (S.prefs.kindMag || []).filter(function (w) { return w !== el.dataset.w; }); save("prefs"); render(); kpBleib(kindMehrSheet); }
    else if (a === "kind-esser") { esserSetzen(id, el.dataset.d, el.dataset.w); render(); if (el.dataset.wo === "plan") kpBleib(function () { planSheet(id); }); }
    else if (a === "kind-ok") { kindOk([id]); kindWeiter(el.dataset.wo, id); }
    else if (a === "kind-ohne") { esserSetzen(id, "", "gross"); kindWeiter(el.dataset.wo, id); }
  }
