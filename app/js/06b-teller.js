  // ------------------------------------------------------------------ Was wirklich auf dem Teller war: hält Vorrat und Kompass nach „Gekocht“ gleich (Jakob, 29.12.2026)
  // Jede Änderung in „Stimmt das so?“ geht an beide. Der Eintrag im Kompass trägt seine Zutaten selbst (x.z), damit er auch stimmt, wenn das Rezept später anders ist
  var TE = TellerKern, TE_PORTION = [[0.5, "½"], [1, "1"], [1.5, "1½"], [2, "2"]];
  function teGruppen(name, g) { return KP.gramm({ servings: 1, ingredients: [{ name: name }] }, function () { return g; }); }
  // Rezept → Basis für eine Portion. z[nr] gehört zur Zutat nr im Rezept; o = Zutaten ohne Menge, nur wenn das Rezept keine verlässlichen Werte hat
  function teBasis(r) {
    var c = JSON.parse(JSON.stringify(r)), p = r.servings > 0 ? r.servings : 2, n = K.berechneNaehrwerte(c, NW, r.servings || null, { zuordnungen: Z(), einzeln: true }), w = kpWerte(r), je = {}, o = []; n.details.forEach(function (d) { je[d.nr] = d; });
    var z = r.ingredients.map(function (i, nr) {
      if (i.weg || i.teilrezept || teWasser(i.name)) return null; var d = je[nr], g = d ? d.g : K.zutatGramm(i, NW); if (g == null && !i.optional && !V.istDauer(V.schluessel(i), i.aisle)) o.push(i.name.slice(0, 60)); if (!(g / p >= 0.5)) return null;
      return TE.zeile(i.name, g / p, d ? TE.FELDER.map(function (k) { return (d.n[k] || 0) * d.g / 100 / p; }) : 0, i.optional);
    }), b = { g: kpGramm(r), w: w, z: z }; if (!w) b.o = o.slice(0, 8); return b;
  }
  function teOhneBeliebiges(b) { var f = {}; b.z.forEach(function (l, n) { if (l && l[3]) f[n] = 0; }); return f; }
  function teWasser(n) { return /^(?:\S+ )?(?:\S*wasser|eiswürfel)$/i.test(n) && !/mineral|sprudel|kokos/i.test(n); }
  function teZeile(name, key, g) { // etwas Zusätzliches, g Gramm je Portion
    var i = K.parseIngredientLine(Math.max(0.1, Math.round(g * 10) / 10).toString().replace(".", ",") + " g " + name); if (!i || i.qty == null) i = { name: name, key: key, qty: g, unit: "g", raw: name, note: "" }; i.name = name; if (key) i.key = key; i.qty = g; i.unit = "g";
    var n = K.berechneNaehrwerte({ servings: 1, ingredients: [i] }, NW, 1, { zuordnungen: Z(), einzeln: true }), d = n.details[0]; return TE.zeile(name, g, d ? TE.FELDER.map(function (k) { return (d.n[k] || 0) * d.g / 100; }) : 0);
  }
  function teEintrag(t) { return kpDaten().l.filter(function (x) { return x.t === t; })[0]; }
  // Fenster → Eintrag im Kompass
  function teRechnen(kb) {
    var fak = teOhneBeliebiges(kb.basis), dazu = [], klar = {}; kb.posten.forEach(function (p) {
      var g = p.aus ? 0 : p.g || 0, ohne = p.von && !p.von.some(function (n) { return kb.basis.z[n]; }); if (p.aus || g > 0 && g !== p.g0) klar[p.name.toLowerCase()] = 1;
      if (p.von && !ohne) p.von.forEach(function (n) { fak[n] = p.aus ? 0 : p.g0 > 0 ? g / p.g0 : 1; }); else if (g > 0 && (!p.von || !p.etwa && !p.dauer && g !== p.g0)) dazu.push(teZeile(p.name, p.key || V.schluessel({ name: p.name }), g / kb.port));
    });
    var e = TE.teller(kb.basis, { fak: fak, dazu: dazu, p: kb.p, gruppen: teGruppen }); if (kb.basis.o) { e.o = kb.basis.o.filter(function (n) { return !klar[n.toLowerCase()]; }); e.w = TE.voll(e) ? TE.summe(e.z, kb.p) : null; } return e;
  }
  function teSchreiben(kb) {
    var x = kb.t && teEintrag(kb.t); if (!x) return; var e = teRechnen(kb); x.z = e.z; x.g = e.g; if (e.o) x.o = e.o; else delete x.o; if (e.w && (kpZahlen() || x.w)) x.w = e.w; else delete x.w; if (kb.p !== 1) x.p = kb.p; else delete x.p; save("kompass");
  }
  // Das Fenster gehört zur Buchung: Damit lässt es sich sieben Tage lang wieder öffnen
  function teMerken(kb, at) { var x = buFinden(kb.id, at); if (!x) return; x.kb = JSON.parse(JSON.stringify({ posten: kb.posten, port: kb.port, rez: kb.rez, wuerz: kb.wuerz || [], basis: kb.basis || null, t: kb.t || 0, p: kb.p, vorrat: kb.vorrat })); save("meta"); }
  // Buchung ohne Eintrag (Kompass war aus oder Eintrag entfernt): nachtragen, mit genau den Mengen, die auch vom Vorrat gingen
  function teAufnehmen(x) {
    if (!x.kb || !kpDarf(x.id)) return; var t = x.at; while (teEintrag(t)) t++; kpDaten().l.push({ t: t, id: x.id, k: 1, n: titleOf(S.recipes[x.id]).slice(0, 120), g: {} }); x.kb.t = t; teSchreiben(Object.assign({ id: x.id }, x.kb)); save("meta");
  }
  // Schon gekocht, doch anders als gedacht: Vorrat und Kompass gehen zusammen mit. t = Eintrag im Kompass, sonst das letzte Mal
  function teWieder(id, t) {
    var e = S.recipes[id], x = t ? buListe().filter(function (y) { return y.kb && y.kb.t === t && y.id === id; })[0] : e && buFinden(id, e.lastCooked);
    if (x && x.kb) { if (!teEintrag(x.kb.t)) { x.kb.t = 0; teAufnehmen(x); } UI.kb = Object.assign(JSON.parse(JSON.stringify(x.kb)), { id: id, at: x.at, auf: null, sagt: "", weiter: function () { toast("Gespeichert"); } }); UI.kb.vorrat = UI.kb.vorrat && fnAn("vorrat"); if (!UI.kb.vorrat && !UI.kb.t) { UI.kb = null; return false; } kbZeigen(); return true; }
    var k = !t && kpAn() && kpHeuteListe(kpDaten()).filter(function (y) { return y.k && y.id === id; }).pop(); if (k) { teAnpassen(k.t); return true; } return false;
  }
  function teNurGewaehlt(id, at) { kpDaten().l.forEach(function (y) { if (y.k && y.id === id && tagKey(new Date(y.t)) === tagKey(new Date(at))) delete y.k; }); save("kompass"); }
  function teHeute(id) { var e = S.recipes[id]; return !!(e && e.lastCooked && relDay(e.lastCooked) === "heute"); }
  // „Fertig gekocht“, aber heute steht es schon da: nicht still doppelt abziehen
  function teFertig(id, weiter) {
    if (!teHeute(id) && !(Date.now() - (S.recipes[id].lastCooked || 0) < 6 * 36e5)) { // auch über Mitternacht
      var erg = gekochtEintragen(id); endCook(); render(); kochBilanz(id, erg, weiter); return true; }
    UI.noch = { id: id, port: kochPortionen(id), weiter: weiter }; endCook(); render(); sheet('<h2>Schon eingetragen</h2><div class="group">' + teZeileKnopf("kp-mahl-alt", id, "check", "Das war dasselbe Mal", buFinden(id, S.recipes[id].lastCooked) ? "Mengen ansehen und anpassen" : "Nichts wird noch einmal abgezogen") + teZeileKnopf("kp-mahl-noch", id, "flame", "Noch einmal gekocht", "Zutaten gehen noch einmal vom Vorrat ab") + '</div>'); UI.beiZu = function () { UI.noch = null; }; return false;
  }
  function teNochmal(id) { var o = UI.noch || { weiter: function () {} }, erg = gekochtEintragen(id); UI.noch = null; render(); kochBilanz(id, erg, o.weiter); }
  // Nur der Kompass: Reste, auswärts gegessen, oder ein älterer Eintrag. Mengen für eine Portion
  function teAnpassen(t, neu) {
    var x = teEintrag(t), r = x && x.id && S.recipes[x.id] && S.recipes[x.id].recipe, p = x && x.p || 1; if (!x) return;
    var b = x.z ? null : r ? teBasis(r) : null, w = x.w || kpVoll(x).w, g = {}, je = function (v) { return v / p; }; Object.keys(x.g || {}).forEach(function (k) { g[k] = je(x.g[k]); });
    var basis = { z: (x.z || b && b.z || []).filter(Boolean), g: g, w: null }; if (w) { basis.w = {}; Object.keys(w).forEach(function (k) { basis.w[k] = je(w[k]); }); } else if (x.o || b && b.o) basis.o = x.o || b.o;
    UI.kb = { id: x.id || "", t: t, neu: neu, port: 1, p: p, basis: basis, rez: {}, wuerz: [], auf: null, sagt: "", vorrat: false, weiter: function () { toast(neu ? "Eingetragen" : "Gespeichert"); },
      posten: basis.z.map(function (l, n) { return l[1] >= 1 ? { name: l[0], key: null, g: l[1], g0: l[1], von: [n] } : null; }).filter(Boolean).concat((basis.o || []).map(function (n) { return { name: n, key: null }; })) };
    kbZeigen();
  }
  // ---- Kompass, „Was gab es?“, eigenes Rezept angetippt
  function teZeileKnopf(a, id, i, t, s) { return '<button class="row" data-a="' + a + '" data-id="' + esc(id) + '">' + ic(i) + '<span class="main"><span class="title">' + t + '</span><span class="sub">' + s + '</span></span>' + ic("chev", "chev") + '</button>'; }
  function teWahl(id) {
    var e = S.recipes[id], m = UI.kpMahl, heute = teHeute(id), zeile = function (a, i, t, s) { return teZeileKnopf(a, id, i, t, s); }; if (!e || !m) return;
    if (!heute && (!fnAn("vorrat") || /\bgestern\b/i.test(m.q))) { teReste(id); return; }
    sheet('<h2>' + esc(titleOf(e)) + '</h2><div class="group">' + (heute ? zeile("kp-mahl-alt", "edit", "Eintrag von heute anpassen", "Steht schon als gekocht drin") + zeile("kp-mahl-rest", "plus", "Noch einmal davon gegessen", "Der Vorrat bleibt, wie er ist") :
      zeile("kp-mahl-frisch", "flame", "Frisch gekocht", "Zutaten gehen vom Vorrat ab") + zeile("kp-mahl-rest", "clock", "Reste oder woanders gegessen", "Der Vorrat bleibt, wie er ist")) + '</div><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  function teFrisch(id) {
    var m = UI.kpMahl, erg = gekochtEintragen(id), bu = buFinden(id, S.recipes[id].lastCooked), x = bu && bu.kb && teEintrag(bu.kb.t); UI.kpMahl = null; if (x && m) { x.m = m.m; save("kompass"); } render(); kochBilanz(id, erg, function () { fotoFrage(id); });
  }
  function teReste(id) {
    var m = UI.kpMahl, k = kpDaten(), zur = standMerken(["kompass"]), t = Date.now(); if (!m) return; if (/\bgestern\b/i.test(m.q)) { var g = new Date(); g.setDate(g.getDate() - 1); t = g.getTime(); }
    while (teEintrag(t)) t++; var x = kpEintrag(id, t); delete x.k; x.m = m.m; k.l.push(x); save("kompass"); UI.kpMahl = null; render(); teAnpassen(t, true);
    setTimeout(function () { toastZurueck(tagKey(new Date(t)) === tagKey(new Date()) ? "Eingetragen" : "Für gestern eingetragen", function () { if (UI.kb && UI.kb.t === t) { UI.kb = null; closeSheet(); } zur(); }); }, 400);
  }
