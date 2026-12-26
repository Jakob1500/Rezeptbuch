  // ------------------------------------------------------------------ Laden-Modus: große Liste, Bildschirm bleibt an, eigener Laden wird am Standort erkannt (Jakob, 25.12.2026)
  // Gemerkte Läden und der Standort bleiben auf diesem Gerät: S.meta geht weder in die Sicherung noch ins Gelernte noch ins Testprotokoll.
  var LADEN_NAH = 150, LADEN_PAUSE = 3 * 36e5;
  function laeden() { return Array.isArray(S.meta.laeden) ? S.meta.laeden : []; }
  function meter(a, b) { var r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.sqrt(x * x + y * y) * 6371000; }
  function standort(ok, schade) { if (!navigator.geolocation) { schade(0); return; } navigator.geolocation.getCurrentPosition(function (p) { ok({ lat: p.coords.latitude, lon: p.coords.longitude, genau: p.coords.accuracy || 0 }); }, function (e) { schade(e.code); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }); }
  function ladenBei(p) { return laeden().map(function (l) { return { l: l, m: meter(l, p) }; }).filter(function (x) { return x.m <= LADEN_NAH + Math.min(100, p.genau || 0); }).sort(function (a, b) { return a.m - b.m; }).map(function (x) { return x.l; })[0] || null; }
  function offeneAnzahl() { return shoppingItems().concat(extraItems()).filter(function (i) { return !i.have && !S.shopping.done[i.key]; }).length; }
  // Beim Öffnen der App: nur wenn eingeschaltet, ein Laden gemerkt ist und etwas auf der Liste steht. Höchstens alle drei Stunden von selbst.
  function ladenPruefen() {
    if (!S.meta.ladenOrt || !laeden().length || UI.laden || UI.cook || !fnAn("einkauf") || document.hidden || Date.now() - (S.meta.ladenAuto || 0) < LADEN_PAUSE || !offeneAnzahl()) return;
    standort(function (p) { var l = ladenBei(p); if (!l || UI.laden || UI.cook || $("#layer").innerHTML) return; S.meta.ladenAuto = Date.now(); save("meta"); UI.tab = "einkauf"; UI.detail = null; render(); ladenStart(l); toast("Du bist bei " + l.name); }, function () { /* kein Standort: nichts tun */ });
  }
  function gangFolge() { var l = UI.laden && UI.laden.ort, e = ((l && l.reihe) || S.shopping.reihe || []).filter(function (g) { return K.AISLES.indexOf(g) !== -1; }); return e.concat(K.AISLES.filter(function (g) { return e.indexOf(g) === -1; })); }
  function gangReihe(a, b) { var F = gangReihe.f = gangReihe.f || gangFolge(), ia = F.indexOf(a), ib = F.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); }
  function ladenStart(l) { UI.laden = { ort: l || null }; ladenBesuch(l); ladenMalen(true); wachAn(); }
  function ladenZu() { UI.laden = null; ebeneWeg(); wachAus(); render(); }
  function ladenZeile(i) {
    var d = !!S.shopping.done[i.key];
    return '<button class="ladenzeile' + (d ? ' done' : '') + '" role="checkbox" aria-checked="' + d + '" data-a="done" data-k="' + esc(i.key) + '"><span class="check">' + ic("check") + '</span><span class="main"><b>' + esc(i.text) + '</b>' + (i.auchFuer && !d ? '<span class="small muted">+ ' + esc(mengeKurz(Math.round(i.auchFuer.g), i.aisle)) + ' für ' + esc(i.auchFuer.n.join(", ")) + '</span>' : '') + '</span></button>';
  }
  function ladenMalen(neu) {
    if (!UI.laden) return; gangReihe.f = null;
    var alle = shoppingItems().concat(extraItems()).filter(function (i) { return !i.have; }), offen = alle.filter(function (i) { return !S.shopping.done[i.key]; }), wagen = alle.filter(function (i) { return S.shopping.done[i.key]; }), g = {}, ort = UI.laden.ort;
    offen.forEach(function (i) { (g[i.aisle] = g[i.aisle] || []).push(i); });
    var html = '<div class="progress" aria-hidden="true"><i style="width:' + (alle.length ? Math.round(wagen.length / alle.length * 100) : 0) + '%"></i></div>' +
      (offen.length ? Object.keys(g).sort(gangReihe).map(function (a) { return '<section><h2 class="stephead">' + esc(a) + '</h2>' + g[a].map(ladenZeile).join("") + '</section>'; }).join("") : '<div class="ladenfertig">' + ic("check") + '<h2>Alles im Wagen</h2><p class="muted">Mit „Einkauf abschließen“ kommt alles in den Vorrat.</p></div>') +
      (wagen.length ? '<section><h2 class="stephead">Im Wagen</h2>' + wagen.map(ladenZeile).join("") + '</section>' : '') +
      '<div class="ladenmehr">' + (ort ? '' : '<button class="btn soft" data-a="laden-merken">' + ic("home") + 'Diesen Laden merken</button>') + '<button class="btn soft" data-a="gang-reihe">' + ic("sliders") + 'Abteilungen sortieren</button></div>';
    var kopf = '<span class="stepno">' + (ort ? esc(ort.name) + ' · ' : '') + (offen.length ? 'noch ' + offen.length : 'fertig') + '</span>', da = $("#layer .laden");
    if (da && !neu) { var b = da.querySelector(".body"), y = b.scrollTop; da.querySelector(".stepno").outerHTML = kopf; b.innerHTML = html; b.scrollTop = y; da.querySelector(".foot2").innerHTML = ladenFuss(offen.length); return; }
    ebeneMerken();
    $("#layer").innerHTML = '<div class="cook laden" role="dialog" aria-modal="true" aria-label="Laden-Modus"><div class="bar"><button class="iconbtn" data-a="laden-zu" aria-label="Laden-Modus beenden">' + ic("x") + '</button>' + kopf + '<span style="width:44px"></span></div><div class="body">' + html + '</div><div class="foot2">' + ladenFuss(offen.length) + '</div></div>';
    ebeneRein("cook"); ziehbar($("#layer .cook"), { weg: 140, zu: ladenZu });
  }
  function ladenFuss(n) { return n ? '<button class="btn soft" style="grid-column:1/-1" data-a="laden-zu">Zur Einkaufsliste</button>' : '<button class="btn soft" data-a="laden-zu">Zurück</button><button class="btn accent" data-a="laden-fertig">Einkauf abschließen</button>'; }
  function ladenMerkenSheet() {
    sheet('<h2>Diesen Laden merken</h2><p class="small muted">Die App merkt sich diesen Punkt als Ort des Ladens. Öffnest du sie das nächste Mal hier, startet der Laden-Modus von selbst. Das klappt nur bei geöffneter App.</p><div class="field"><label for="laden-name">Name</label><input class="input" id="laden-name" maxlength="30" placeholder="zum Beispiel Rewe" autocomplete="off"></div>' +
      '<p class="small muted">Der Punkt steht nur auf diesem Gerät. Er kommt nicht in die Sicherung und wird nie verschickt. Mach das nur im Laden, nicht zu Hause.</p><button class="btn accent" data-a="laden-merken-ok">Merken</button><button class="btn soft" data-a="laden-weiter">Abbrechen</button>');
  }
  function ladenMerken(el) {
    var n = (($("#laden-name") || {}).value || "").replace(/\s+/g, " ").trim().slice(0, 30) || "Mein Laden"; el.disabled = true; el.textContent = "Standort wird gesucht …";
    standort(function (p) {
      var l = ladenBei(p); if (l) l.name = n; else { l = { id: neueId(), name: n, lat: p.lat, lon: p.lon }; S.meta.laeden = laeden().concat([l]).slice(-12); }
      S.meta.ladenOrt = true; S.meta.ladenAuto = Date.now(); save("meta"); if (UI.laden) { UI.laden.ort = l; ladenMalen(true); } else einstellSeite("einkauf"); toast(n + " ist gemerkt");
    }, function (c) { el.disabled = false; el.textContent = "Merken"; toast(c === 1 ? "Der Standort ist nicht erlaubt. Ändern kannst du das in den iPhone-Einstellungen." : "Der Standort wurde nicht gefunden. Probier es am Eingang noch einmal."); });
  }
  // Abteilungen sortieren: am Griff ziehen oder mit den Pfeilen. Im gemerkten Laden gilt es nur dort, sonst überall
  function gangReiheSheet() {
    var l = UI.laden && UI.laden.ort; gangReihe.f = null;
    sheet('<h2>Abteilungen sortieren</h2><p class="small muted">' + (l ? "Gilt für " + esc(l.name) + "." : "Zieh sie in die Reihenfolge, in der du durch den Laden gehst.") + '</p><div class="group sortliste" id="sortliste">' + gangFolge().map(function (g) {
      return '<div class="row" data-g="' + esc(g) + '"><span class="griff" aria-hidden="true">' + ic("griff") + '</span><span class="main"><span class="title">' + esc(g) + '</span></span><button class="ibtn" data-a="gang-hoch" aria-label="' + esc(g) + ' nach oben">' + ic("hoch") + '</button><button class="ibtn" data-a="gang-runter" aria-label="' + esc(g) + ' nach unten">' + ic("runter") + '</button></div>'; }).join("") + '</div>' +
      '<div class="btnrow"><button class="btn accent" data-a="laden-weiter">Fertig</button><button class="btn soft" data-a="gang-reihe-weg">Zurücksetzen</button></div>');
    var L = $("#sortliste"), z = null;
    L.addEventListener("touchstart", function (e) { if (e.target.closest(".griff")) { e.stopPropagation(); e.preventDefault(); } }, { passive: false });
    L.addEventListener("pointerdown", function (e) { var g = e.target.closest(".griff"); if (!g) return; z = { el: g.closest(".row"), y: e.clientY }; try { g.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } z.el.classList.add("zieht"); });
    L.addEventListener("pointermove", function (e) {
      if (!z) return; var d = e.clientY - z.y, h = z.el.offsetHeight, nb = d > 0 ? z.el.nextElementSibling : z.el.previousElementSibling;
      if (nb && Math.abs(d) > h * .6) { if (d > 0) { L.insertBefore(nb, z.el); z.y += h; } else { L.insertBefore(z.el, nb); z.y -= h; } d = e.clientY - z.y; }
      z.el.style.transform = "translateY(" + d + "px)";
    });
    var ab = function () { if (!z) return; z.el.style.transform = ""; z.el.classList.remove("zieht"); z = null; reiheMerken(); }; L.addEventListener("pointerup", ab); L.addEventListener("pointercancel", ab);
  }
  function reiheMerken() { var r = Array.prototype.map.call(document.querySelectorAll("#sortliste .row"), function (x) { return x.dataset.g; }), l = UI.laden && UI.laden.ort; if (l) { l.reihe = r; save("meta"); } else { S.shopping.reihe = r; save("shopping"); } gangReihe.f = null; }
  function ladenEinstell() {
    var l = laedenOft(); return '<div class="group"><button class="row" data-a="gang-reihe">' + ic("sliders") + '<span class="main"><span class="title">Abteilungen sortieren</span><span class="sub">In der Reihenfolge deines Ladens</span></span>' + ic("chev", "chev") + '</button></div>' +
      '<div class="sec-head"><h2>Meine Läden</h2></div>' + (l.length ? '<label class="row checkrow"><input type="checkbox" id="laden-ort"' + (S.meta.ladenOrt ? ' checked' : '') + '><span class="main"><span class="title">Laden am Standort erkennen</span><span class="sub">Beim Öffnen der App startet dort der Laden-Modus</span></span></label><div class="group">' + l.map(function (x) { return '<div class="row">' + ic("home") + '<span class="main"><span class="title">' + esc(x.name) + '</span><span class="sub">' + (x.strasse ? esc(x.strasse) + ' · ' : '') + (x.n ? (x.n === 1 ? 'einmal' : x.n + '-mal') + ' dort eingekauft' : x.reihe ? "Eigene Reihenfolge" : "Allgemeine Reihenfolge") + '</span></span><button class="ibtn" data-a="laden-weg" data-k="' + esc(x.id) + '" aria-label="' + esc(x.name) + ' löschen">' + ic("trash") + '</button></div>'; }).join("") + '</div>' : '') +
      '<button class="btn soft" data-a="laden-finden">' + ic("plus") + (l.length ? 'Weitere Läden suchen' : 'Läden in der Nähe suchen') + '</button><p class="small muted">Dein Standort wird nicht gespeichert. Gemerkte Läden stehen nur auf diesem Gerät, kommen nicht in die Sicherung und werden nie verschickt.</p>';
  }
  // Häufig gekauft: zählt beim Abschließen mit, ab zweimal erscheint es zum Antippen; frisch Gekauftes, das noch da ist, erst nach vier Tagen wieder
  function oftZaehlen(l) {
    var o = S.shopping.oft = istObjekt(S.shopping.oft) ? S.shopping.oft : {}; l.forEach(function (i) { var t = i.extra ? i.text : i.name, k = K.normName(t); if (!k) return; var x = o[k] = istObjekt(o[k]) ? o[k] : { t: t, n: 0 }; x.n = (+x.n || 0) + 1; x.at = Date.now(); x.vk = i.vk || ""; });
    var ks = Object.keys(o); if (ks.length > 250) ks.sort(function (a, b) { return o[a].at - o[b].at; }).slice(0, ks.length - 250).forEach(function (k) { delete o[k]; });
  }
  function oftChips(items) {
    var o = istObjekt(S.shopping.oft) ? S.shopping.oft : {}, da = {}; items.forEach(function (i) { da[K.normName(i.name)] = 1; if (i.vk) da["v:" + i.vk] = 1; });
    var l = Object.keys(o).filter(function (k) { var x = o[k]; return istObjekt(x) && x.n >= 2 && typeof x.t === "string" && !da[k] && !(x.vk && (da["v:" + x.vk] || Date.now() - x.at < 4 * 864e5 && S.pantry[x.vk] && V.stufe(S.pantry[x.vk], x.vk, Date.now()) === "da")); }).sort(function (a, b) { return o[b].n - o[a].n || o[b].at - o[a].at; }).slice(0, 8);
    return l.length ? '<section class="oft"><p class="small muted">Häufig gekauft</p><div class="wrapchips">' + l.map(function (k) { return '<button class="chip" data-a="oft-dazu" data-t="' + esc(o[k].t.slice(0, 60)) + '">' + ic("plus") + esc(o[k].t.slice(0, 60)) + '</button>'; }).join("") + '</div></section>' : "";
  }
  function ladenKlick(a, el) {
    if (nahKlick(a, el)) return;
    if (a === "laden-start") ladenStart(null), S.meta.ladenOrt && laeden().length && standort(function (p) { var l = ladenBei(p); if (l && UI.laden && !UI.laden.ort) { UI.laden.ort = l; ladenBesuch(l); if ($("#layer .laden")) ladenMalen(); } }, function () { /* ohne Standort geht es auch */ });
    else if (a === "laden-zu") ladenZu();
    else if (a === "laden-fertig") { if (!offeneAnzahl()) { UI.laden = null; ebeneWeg(); wachAus(); var c = document.querySelector('#app [data-a="clear-list"]'); if (c) c.click(); else render(); } else ladenZu(); }
    else if (a === "laden-merken") { ladenFinden(); if (NAH.stand !== "da" || NAH.wo !== "gps") nahSuchen(); }
    else if (a === "laden-selbst") ladenMerkenSheet();
    else if (a === "laden-merken-ok") ladenMerken(el);
    else if (a === "laden-weiter") { if (UI.laden) ladenMalen(true); else einstellSeite("einkauf"); render(); }
    else if (a === "laden-weg") { S.meta.laeden = laeden().filter(function (x) { return x.id !== el.dataset.k; }); save("meta"); einstellSeite("einkauf"); toast("Laden gelöscht"); }
    else if (a === "gang-reihe") gangReiheSheet();
    else if (a === "gang-reihe-weg") { var l = UI.laden && UI.laden.ort; if (l) { delete l.reihe; save("meta"); } else { delete S.shopping.reihe; save("shopping"); } gangReiheSheet(); }
    else if (a === "gang-hoch" || a === "gang-runter") { var r = el.closest(".row"), n = a === "gang-hoch" ? r.previousElementSibling : r.nextElementSibling; if (n) { r.parentNode.insertBefore(a === "gang-hoch" ? r : n, a === "gang-hoch" ? n : r); reiheMerken(); el.focus(); } }
    else if (a === "oft-dazu") { S.shopping.extra = S.shopping.extra || []; S.shopping.extra.push({ t: el.dataset.t, at: Date.now() }); save("shopping"); render(); toast(el.dataset.t + " steht auf der Liste"); }
  }
  document.addEventListener("change", function (ev) { if (ev.target.id === "laden-ort") { S.meta.ladenOrt = ev.target.checked; save("meta"); } });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(ladenPruefen, 800); });
