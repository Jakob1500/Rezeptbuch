  // ------------------------------------------------------------------ Vorrat erzählen: sprechen oder tippen, was gekauft, gekocht oder verbraucht wurde (Jakob, 28.12.2026)
  // kern/vorratssatz-kern.js teilt den Satz in Posten. Gebucht wird erst nach „Übernehmen“, unsichere Posten erst nach einem Ja, alles zusammen mit einem „Rückgängig“.
  // Der Satz wird nicht gespeichert und nicht gelernt: Verhörtes darf nie in das, was an Jakob geht. Die Stimme bleibt auf dem Gerät (18c-sprache.js).
  var VE_ART = { gekauft: "Gekauft", verbraucht: "Verbraucht", leer: "Leer", da: "Noch da" };
  var VE_REZEPTE = {};
  function veAuf() { UI.ve = { q: "", l: [], auf: null }; veZeigen(); }
  function veLesen(q) {
    KP_LEBENSMITTEL = KP_LEBENSMITTEL || Object.keys(NW.zutaten || NW);
    var rz = entries().filter(function (e) { return !e.example; }).map(function (e) { return { id: e.id, titel: titleOf(e) }; }), sig = JSON.stringify(rz);
    if (VE_REZEPTE.sig === sig) rz = VE_REZEPTE.l; else VE_REZEPTE = { sig: sig, l: rz }; // gleiche Liste weitergeben, sonst baut der Kern seinen Wortschatz jedes Mal neu
    return VorratssatzKern.lesen(q, { K: K, V: V, MK: MahlzeitKern, NW: NW, woerter: KP_LEBENSMITTEL, rezepte: rz, vorrat: S.pantry }).slice(0, 30).map(function (x) {
      var o = { art: x.art, name: x.name, key: x.key, g: x.g, menge: x.menge, gehoert: x.gehoert, ja: !!x.sicher, rezepte: (x.rezepte || []).slice(0, 4), id: "" };
      if (o.art === "gekocht") { if (o.rezepte.length === 1) o.id = o.rezepte[0]; if (o.id && relDay((S.recipes[o.id] || {}).lastCooked || 0) === "heute") { o.ja = false; o.schon = true; } }
      return o;
    });
  }
  function veFertig(x) { return x.ja && (x.art !== "gekocht" || !!x.id); } // wird gebucht
  function veText(x) {
    if (x.art === "gekocht") return x.id ? "Gekocht. Die Zutaten gehen vom Vorrat ab" : x.rezepte.length ? "Gekocht. Welches Rezept war es?" : "Gekocht. Nicht in deinen Rezepten, der Vorrat bleibt so";
    return VE_ART[x.art] + (x.art === "leer" ? "" : x.menge ? " · " + x.menge : x.art === "gekauft" ? " · übliche Packung" : x.art === "verbraucht" ? " · geht zur Neige" : "");
  }
  function vePosten(x, n) {
    var titel = x.art === "gekocht" && x.id ? titleOf(S.recipes[x.id]) : x.name, zu = UI.ve.auf !== n;
    if (!x.ja) return '<div class="vepost frag"><div class="row"><span class="main"><span class="title">' + (x.schon ? esc(titel) + ' noch einmal?' : esc(titel) + ', stimmt das?') + '</span><span class="sub">' + (x.schon ? 'Heute schon als gekocht eingetragen' : 'Verstanden: „' + esc(x.gehoert) + '“') + '</span></span></div><div class="btnrow"><button class="btn soft" data-a="ve-weg" data-n="' + n + '">Nein</button><button class="btn soft" data-a="ve-ja" data-n="' + n + '">Ja</button></div></div>';
    return '<div class="vepost"><div class="row"><button class="vezeile" data-a="ve-auf" data-n="' + n + '"' + (x.art === "gekocht" ? '' : ' aria-expanded="' + !zu + '"') + '><span class="main"><span class="title">' + esc(titel) + '</span><span class="sub">' + esc(veText(x)) + '</span></span></button><button class="iconbtn" data-a="ve-weg" data-n="' + n + '" aria-label="' + esc(titel) + ' entfernen">' + ic("x") + '</button></div>' +
      (x.art === "gekocht" && x.rezepte.length > 1 ? '<div class="wrapchips">' + x.rezepte.map(function (id) { return '<button class="chip' + (x.id === id ? ' on' : '') + '" data-a="ve-rezept" data-n="' + n + '" data-id="' + esc(id) + '" aria-pressed="' + (x.id === id) + '">' + esc(titleOf(S.recipes[id])) + '</button>'; }).join("") + '</div>' : '') +
      (zu || x.art === "gekocht" ? '' : '<div class="seg" role="group" aria-label="Was ist damit?">' + Object.keys(VE_ART).map(function (a) { return '<button data-a="ve-art" data-n="' + n + '" data-v="' + a + '" aria-pressed="' + (x.art === a) + '">' + VE_ART[a] + '</button>'; }).join("") + '</div>' +
        (x.art === "leer" ? '' : '<div class="field"><label for="ve-menge">Menge (freiwillig)</label><input class="input" id="ve-menge" data-n="' + n + '" value="' + esc(x.menge) + '" placeholder="Zum Beispiel 500 g" maxlength="24" autocomplete="off" enterkeyhint="done"></div>')) + '</div>';
  }
  function veListe() {
    var v = UI.ve, n = v.l.filter(veFertig).length;
    return (v.ton && v.q ? '<p class="small muted">Die App verhört sich noch manchmal. Schau kurz drüber. Oben kannst du den Text ändern.</p>' : '') + (v.l.length ? '<div class="group velist">' + v.l.map(vePosten).join("") + '</div>' : v.q.trim() ? '<p class="small muted">Noch nichts verstanden. Zum Beispiel: „2 Liter Milch gekauft, Eier sind leer.“</p>' : '') +
      (v.l.length ? '<button class="btn accent" data-a="ve-ok"' + (n ? '' : ' disabled') + '>' + (n ? n + (n === 1 ? ' Eintrag' : ' Einträge') + ' übernehmen' : 'Bitte erst bestätigen') + '</button>' : '');
  }
  function veZeigen() {
    sheet('<h2>Was hat sich getan?</h2><p class="small muted">Sag oder schreib, was du gekauft, gekocht oder aufgebraucht hast.</p><button class="btn accent" data-a="ve-ton">' + ic("mikro") + (UI.ve.q ? 'Noch etwas sagen' : 'Sprechen') + '</button>' +
      '<textarea class="input" id="ve-was" rows="3" maxlength="600" aria-label="Was hat sich getan?" placeholder="2 Liter Milch gekauft und das Chili gekocht">' + esc(UI.ve.q) + '</textarea><div id="ve-liste" aria-live="polite">' + veListe() + '</div><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
    if (UI.ve.l.length) $('#layer [data-a="ve-ton"]').className = "btn soft";
  }
  function veNeu() { var z = $("#ve-liste"); if (z) z.innerHTML = veListe(); }
  document.addEventListener("input", function (ev) {
    var t = ev.target; if (!UI.ve) return;
    if (t.id === "ve-was") { UI.ve.q = t.value.slice(0, 600); clearTimeout(UI.ve.uhr); UI.ve.uhr = setTimeout(function () { if (!UI.ve) return; UI.ve.l = veLesen(UI.ve.q); UI.ve.auf = null; veNeu(); }, 350); }
  });
  document.addEventListener("change", function (ev) { // Menge von Hand: „500 g“, „2 Liter“, „3“
    var t = ev.target, x = UI.ve && t.id === "ve-menge" && UI.ve.l[+t.dataset.n]; if (!x) return; var m = t.value.trim(); if (!m) { x.g = null; x.menge = ""; }
    else { var i = K.parseIngredientLine(m + " " + x.name), g = i && K.zutatGramm(i, NW); if (!g || g > 1e5) { toast("Bitte mit Menge, zum Beispiel 500 g"); return; } x.g = Math.round(g); x.menge = m; }
    setTimeout(veNeu, 0);
  });
  function veKlick(a, el) {
    if (a === "ve-auf-machen") { veAuf(); return; } var v = UI.ve, n = +el.dataset.n, x = v && v.l[n]; if (!v) return;
    if (a === "ve-ton") sprStart(function (t) { if (UI.ve !== v) return; v.q = (v.q.trim() ? v.q.trim().replace(/[.,]?$/, ". ") : "") + t.slice(0, 400); var neu = veLesen(t); v.l = v.l.concat(neu); v.auf = null; v.ton = true; veZeigen(); }, { titel: "Ich höre zu", beispiel: "Zwei Liter Milch gekauft und das Chili gekocht." });
    else if (a === "ve-ok") veBuchen(); else if (!x) return;
    else if (a === "ve-ja") { x.ja = true; x.schon = false; veNeu(); } else if (a === "ve-weg") { v.l.splice(n, 1); v.auf = null; veNeu(); }
    else if (a === "ve-auf") { if (x.art !== "gekocht") { v.auf = v.auf === n ? null : n; veNeu(); } } else if (a === "ve-art") { x.art = el.dataset.v; veNeu(); }
    else if (a === "ve-rezept") { x.id = el.dataset.id; if (relDay((S.recipes[x.id] || {}).lastCooked || 0) === "heute") { x.ja = false; x.schon = true; } veNeu(); }
  }
  function veBuchen() {
    var l = UI.ve.l.filter(veFertig); if (!l.length) return; clearTimeout(UI.ve.uhr); var alt = standMerken(["pantry", "recipes", "meta", "kompass", "lernen", "shopping"]), jetzt = Date.now();
    l.sort(function (a, b) { return (a.art === "gekauft" ? 0 : a.art === "gekocht" ? 1 : 2) - (b.art === "gekauft" ? 0 : b.art === "gekocht" ? 1 : 2); }).forEach(function (x) { // erst einkaufen, dann kochen, dann was übrig ist
      if (x.art === "gekocht") { if (S.recipes[x.id]) gekochtEintragen(x.id, true); return; }
      if (x.art !== "gekauft") { var da = KA.finden(S.pantry, { key: x.key, name: x.name }, true); if (da && da !== x.key) { x.key = da; x.name = S.pantry[da].name || V.anzeige(da); } }
      var o = { name: x.name, gang: gangFuer(x.name, (S.pantry[x.key] || {}).gang) };
      var z = x.g && x.menge ? V.gezaehlt(x.menge + " " + x.name, x.key, o.gang, NW.zutaten || NW) : null; // „3 Zwiebeln“ bleiben 3 Stück, auch nach dem Kochen
      if (x.art === "gekauft") { if (z) Object.assign(o, z); else if (x.g) o.g = x.g; V.kaufen(S.pantry, x.key, o); if (S.shopping.gekauft) delete S.shopping.gekauft[x.key]; }
      else if (x.art === "leer") { var vor = S.pantry[x.key]; if (vor) verschobenMerken(x.key, JSON.parse(JSON.stringify(vor)), "hand"); V.setzen(S.pantry, x.key, "leer", o); }
      else if (x.art === "verbraucht") { if (x.g && S.pantry[x.key] && S.pantry[x.key].g != null) V.kochen(S.pantry, [{ key: x.key, g: x.g, gang: o.gang }]); else V.setzen(S.pantry, x.key, "wenig", o); }
      else { V.setzen(S.pantry, x.key, "da", o); var e = S.pantry[x.key]; if (x.g && !e.stufe) { e.g = z ? z.g : x.g; ["genau", "stk", "einh"].forEach(function (f) { if (z && z[f]) e[f] = z[f]; else delete e[f]; }); e.stand = e.kauf = jetzt; } }
    });
    ["pantry", "shopping", "meta"].forEach(save); UI.ve = null; closeSheet(); render(); toastZurueck(l.length + (l.length === 1 ? " Eintrag" : " Einträge") + " übernommen", alt);
  }
