  // ------------------------------------------------------------------ Was wirklich auf dem Teller war: hält Vorrat und Kompass nach „Gekocht“ gleich (Jakob, 29.12.2026)
  // Jede Änderung in „Stimmt das so?“ geht an beide. Der Eintrag im Kompass trägt seine Zutaten selbst (x.z), damit er auch stimmt, wenn das Rezept später anders ist
  var TE = TellerKern, TE_PORTION = [[0.5, "½"], [1, "1"], [1.5, "1½"], [2, "2"]];
  function teGruppen(name, g) { return KP.gramm({ servings: 1, ingredients: [{ name: name }] }, function () { return g; }); }
  // Rezept → Basis für eine Portion. z[nr] gehört zur Zutat nr im Rezept
  function teBasis(r) {
    var c = JSON.parse(JSON.stringify(r)), p = r.servings > 0 ? r.servings : 2, n = K.berechneNaehrwerte(c, NW, r.servings || null, { zuordnungen: Z(), einzeln: true }), w = kpWerte(r), je = {}; n.details.forEach(function (d) { je[d.nr] = d; });
    return { g: kpGramm(r), w: w, z: r.ingredients.map(function (i, nr) {
      if (i.weg || i.teilrezept || teWasser(i.name)) return null; var d = je[nr], g = d ? d.g : K.zutatGramm(i, NW); if (!(g / p >= 0.5)) return null;
      return TE.zeile(i.name, g / p, w && d ? TE.FELDER.map(function (k) { return (d.n[k] || 0) * d.g / 100 / p; }) : 0, i.optional);
    }) };
  }
  function teWasser(n) { return /^(?:\S+ )?(?:\S*wasser|eiswürfel)$/i.test(n) && !/mineral|sprudel|kokos/i.test(n); }
  function teZeile(name, key, g) { // etwas Zusätzliches, g Gramm je Portion
    var i = K.parseIngredientLine(Math.max(0.1, Math.round(g * 10) / 10).toString().replace(".", ",") + " g " + name); if (!i || i.qty == null) i = { name: name, key: key, qty: g, unit: "g", raw: name, note: "" }; i.name = name; if (key) i.key = key; i.qty = g; i.unit = "g";
    var n = K.berechneNaehrwerte({ servings: 1, ingredients: [i] }, NW, 1, { zuordnungen: Z(), einzeln: true }), d = n.details[0]; return TE.zeile(name, g, d ? TE.FELDER.map(function (k) { return (d.n[k] || 0) * d.g / 100; }) : 0);
  }
  function teEintrag(t) { return kpDaten().l.filter(function (x) { return x.t === t; })[0]; }
  // Fenster → Eintrag im Kompass
  function teRechnen(kb) {
    var fak = {}, dazu = []; kb.posten.forEach(function (p) {
      var g = p.aus ? 0 : p.g || 0, ohne = p.von && !p.von.some(function (n) { return kb.basis.z[n]; });
      if (p.von && !ohne) p.von.forEach(function (n) { fak[n] = p.aus ? 0 : p.g0 > 0 ? g / p.g0 : 1; }); else if (g > 0 && (!p.von || !p.etwa && !p.dauer && g !== p.g0)) dazu.push(teZeile(p.name, p.key || V.schluessel({ name: p.name }), g / kb.port));
    });
    return TE.teller(kb.basis, { fak: fak, dazu: dazu, p: kb.p, gruppen: teGruppen });
  }
  function teSchreiben(kb) {
    var x = kb.t && teEintrag(kb.t); if (!x) return; var e = teRechnen(kb); x.z = e.z; x.g = e.g; if (e.w && (kpZahlen() || x.w)) x.w = e.w; else delete x.w; if (kb.p !== 1) x.p = kb.p; else delete x.p; save("kompass");
  }
  // Für „noch einmal öffnen“ am selben Tag
  function teMerken(kb) { var x = S.meta.abgezogen; if (kb.vorrat && istObjekt(x) && x.id === kb.id) { x.kb = JSON.parse(JSON.stringify({ posten: kb.posten, port: kb.port, rez: kb.rez, wuerz: kb.wuerz || [], basis: kb.basis || null, t: kb.t || 0, p: kb.p })); save("meta"); } }
  // Heute schon gekocht, doch anders als gedacht: Vorrat und Kompass gehen zusammen mit, solange im Vorrat seitdem nichts anderes passiert ist
  function teWieder(id) {
    var x = S.meta.abgezogen, e = S.recipes[id], c = istObjekt(x) && x.id === id && x.at === e.lastCooked && relDay(x.at) === "heute" && istObjekt(x.kb) && fnAn("vorrat") ? x.kb : null;
    if (c && Object.keys(x.vorher).every(function (k) { return JSON.stringify(S.pantry[k]) === x.nach[k]; })) {
      UI.kb = Object.assign(JSON.parse(JSON.stringify(c)), { id: id, erg: { vorher: JSON.parse(JSON.stringify(x.vorher)), namen: [] }, alt: x, auf: null, sagt: "", vorrat: true, wieder: true, weiter: function () { toast("Gespeichert"); } }); if (!teEintrag(UI.kb.t)) UI.kb.t = 0; kbZeigen(); return true;
    }
    var k = teGekochtHeute(id); if (k) { teAnpassen(k.t); return true; } return false;
  }
  function teGekochtHeute(id) { return kpAn() && kpHeuteListe(kpDaten()).filter(function (x) { return x.k && x.id === id; }).pop() || null; }
  // Nur der Kompass: Reste, auswärts gegessen, oder ein älterer Eintrag. Mengen für eine Portion
  function teAnpassen(t, neu) {
    var x = teEintrag(t), r = x && x.id && S.recipes[x.id] && S.recipes[x.id].recipe, p = x && x.p || 1; if (!x) return;
    var b = x.z ? null : r ? teBasis(r) : null, w = x.w || kpZahlen() && x.z && TE.ausZeilen(x.z.map(function (l) { return l && l[2] ? [l[0], l[1], l[2].map(function (v) { return v * p; })] : l; })), g = {}, je = function (v) { return v / p; }; Object.keys(x.g || {}).forEach(function (k) { g[k] = je(x.g[k]); });
    var basis = { z: (x.z || b && b.z || []).filter(Boolean), g: g, w: null }; if (w) { basis.w = {}; Object.keys(w).forEach(function (k) { basis.w[k] = je(w[k]); }); } else if (b && b.w && kpZahlen()) basis.w = b.w;
    UI.kb = { id: x.id || "", t: t, neu: neu, port: 1, p: p, basis: basis, rez: {}, wuerz: [], auf: null, sagt: "", vorrat: false, weiter: function () { toast(neu ? "Eingetragen" : "Gespeichert"); },
      posten: basis.z.map(function (l, n) { return l[1] >= 1 ? { name: l[0], key: null, g: l[1], g0: l[1], von: [n] } : null; }).filter(Boolean) };
    kbZeigen();
  }
  // ---- Kompass, „Was gab es?“, eigenes Rezept angetippt
  function teWahl(id) {
    var e = S.recipes[id], m = UI.kpMahl, heute = teGekochtHeute(id), zeile = function (a, i, t, s) { return '<button class="row" data-a="' + a + '" data-id="' + esc(id) + '">' + ic(i) + '<span class="main"><span class="title">' + t + '</span><span class="sub">' + s + '</span></span>' + ic("chev", "chev") + '</button>'; }; if (!e || !m) return;
    if (!heute && (!fnAn("vorrat") || /\bgestern\b/i.test(m.q))) { teReste(id); return; }
    sheet('<h2>' + esc(titleOf(e)) + '</h2><div class="group">' + (heute ? zeile("kp-mahl-alt", "edit", "Eintrag von heute anpassen", "Steht schon als gekocht drin") + zeile("kp-mahl-rest", "plus", "Noch einmal davon gegessen", "Der Vorrat bleibt, wie er ist") :
      zeile("kp-mahl-frisch", "flame", "Frisch gekocht", "Zutaten gehen vom Vorrat ab") + zeile("kp-mahl-rest", "clock", "Reste oder woanders gegessen", "Der Vorrat bleibt, wie er ist")) + '</div><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  function teFrisch(id) {
    var m = UI.kpMahl, erg = gekochtEintragen(id), x = teEintrag(UI.kpT); UI.kpMahl = null; if (x && m) { x.m = m.m; save("kompass"); } render(); kochBilanz(id, erg, function () { fotoFrage(id); });
  }
  function teReste(id) {
    var m = UI.kpMahl, k = kpDaten(), zur = standMerken(["kompass"]), t = Date.now(); if (!m) return; if (/\bgestern\b/i.test(m.q)) { var g = new Date(); g.setDate(g.getDate() - 1); t = g.getTime(); }
    while (teEintrag(t)) t++; var x = kpEintrag(id, t); delete x.k; x.m = m.m; k.l.push(x); save("kompass"); UI.kpMahl = null; render(); teAnpassen(t, true);
    setTimeout(function () { toastZurueck(tagKey(new Date(t)) === tagKey(new Date()) ? "Eingetragen" : "Für gestern eingetragen", function () { if (UI.kb && UI.kb.t === t) { UI.kb = null; closeSheet(); } zur(); }); }, 400);
  }
