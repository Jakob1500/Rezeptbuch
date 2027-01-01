  // ------------------------------------------------------------------ Aussehen: Standard oder Baukasten (Jakob, 24.12.2026)
  // je Teil: Schlüssel, Name, Bereich der App als Vorschau, Auswahl (erste = Standard)
  var TEILE = [
    ["farbe", "Farbwelt", "rezepte", [["sanddorn", "Sanddorn"], ["nordsee", "Nordsee"], ["salbei", "Salbei"], ["bete", "Rote Bete"], ["lavendel", "Lavendel"], ["safran", "Safran"], ["pflaume", "Pflaume"], ["blaubeere", "Blaubeere"], ["buttermilch", "Buttermilch"]]],
    ["grund", "Hintergrund", "rezepte", [["getoent", "Getönt"], ["weiss", "Weiß"], ["dunkel", "Dunkel"]]],
    ["schrift", "Schrift", "rezepte", [["weich", "Weich"], ["zeitung", "Zeitung"], ["serif", "Mit Serifen"], ["iphone", "iPhone"]]],
    ["heute", "Gericht von heute", "rezepte", [["karte", "Fotokarte"], ["titel", "Foto und Titel"], ["voll", "Foto ganz oben"], ["wischen", "Zum Wischen"]], ".hbild, .hk, .htext"],
    ["ohne", "Rezepte ohne Foto", "rezepte", [["bild", "Beispielbild"], ["farbe", "Farbfläche"], ["symbol", "Symbol"]], ".hbild, .hk, .htext"],
    ["ecke", "Ecken", "rezepte", [["rund", "Rund"], ["leicht", "Leicht rund"], ["kantig", "Kantig"]]],
    ["kurz", "Einkauf und Vorrat", "rezepte", [["karte", "Eine Karte"], ["zeilen", "Zwei Zeilen"], ["aus", "Ohne"]], ".kurzplatz"],
    ["liste", "Diese Woche", "rezepte", [["liste", "Liste"], ["spalten", "Zwei Spalten"], ["karten", "Fotokarten"]], ".woche"],
    ["menu", "Menüleiste", "rezepte", [["schwebend", "Schwebend"], ["fest", "Fest unten"], ["text", "Nur Text"]]],
    ["kat", "Kategorien", "rezepte", [["fotos", "Fotos"], ["liste", "Liste"], ["symbole", "Symbole"]], ".katplatz"],
    ["eink", "Einkaufsliste", "einkauf", [["gang", "Nach Abteilung"], ["eine", "Eine Liste"]]],
    ["vor", "Vorrat", "vorrat", [["zeilen", "Zeilen"], ["schilder", "Schildchen"]]],
    ["det", "Rezeptseite", "detail", [["oben", "Foto oben"], ["titel", "Titel zuerst"], ["klein", "Kleines Foto"]]]
  ];
  // Fertige Designs (Jakob, 25.12.2026): ein Tipp stellt alles um, danach im Baukasten änderbar. Nicht genannte Teile = Standard
  var VORLAGEN = [["sanddorn", "Sanddorn", "Warm und weich", {}], ["klar", "Klar", "Blau auf Weiß", { farbe: "nordsee", grund: "weiss", schrift: "iphone", ecke: "leicht", menu: "fest" }],
    ["garten", "Kräutergarten", "Grün, zum Wischen", { farbe: "salbei", heute: "wischen", liste: "karten" }], ["zeitung", "Zeitung", "Safran, gerade Kanten", { farbe: "safran", schrift: "zeitung", ecke: "kantig", menu: "text", heute: "titel" }]];
  function vorlageJetzt() { var d = S.prefs.design || {}; return (VORLAGEN.filter(function (v) { return TEILE.every(function (t) { return t[0] === "ohne" || (d[t[0]] || t[3][0][0]) === (v[3][t[0]] || t[3][0][0]); }); })[0] || [])[0]; }
  function vorlagenWahl() {
    var akt = vorlageJetzt(), dk = istDunkel(), rund = { rund: 14, leicht: 8, kantig: 0 }, sch = { weich: "inherit", iphone: "-apple-system, system-ui, sans-serif", zeitung: "inherit" };
    return '<div class="vorlagen" role="group" aria-label="Fertige Designs">' + VORLAGEN.map(function (v) {
      var d = v[3], F = FARBWELT[d.farbe || "sanddorn"], weiss = d.grund === "weiss", bg = dk ? "#131211" : weiss ? "#FFFFFF" : F[0], fl = dk ? "#201F1D" : weiss ? "#F5F4F2" : "#FFFFFF", ink = dk ? "#F4F1EB" : F[1], a = F[dk ? 6 : 3], r = rund[d.ecke || "rund"];
      return '<button class="vorlage" data-a="design-vorlage" data-k="' + v[0] + '" aria-pressed="' + (akt === v[0]) + '"><span class="vmini" data-schrift="' + (d.schrift || "weich") + '" aria-hidden="true" style="background:' + bg + ';color:' + ink + ';font-family:' + (sch[d.schrift || "weich"]) + '"><b>Hallo</b><i style="background-image:url(bilder/curry.jpg);border-radius:' + r + 'px"></i><em style="background:' + fl + ';border-radius:' + r + 'px"><u style="background:' + a + '"></u></em><s style="background:' + a + ';border-radius:' + (r ? 99 : 0) + 'px"></s></span><b>' + v[1] + '</b><span class="small muted">' + v[2] + '</span></button>'; }).join("") + '</div>';
  }
  function designVorlage(k) {
    var v = VORLAGEN.filter(function (x) { return x[0] === k; })[0]; if (!v) return; UI.vorlageNeu = true; S.prefs.design = Object.assign({}, v[3]); save("prefs"); applyTheme(); designMerken(); render();
    Array.prototype.forEach.call(document.querySelectorAll(".vorlage"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.k === k)); });
  }
  var TEILE_KURZ = 5; // so viele beim Einrichten, der Rest im Profil
  // Farbwelt: Hintergrund, Schrift, Nebentext, Akzent, helle Fläche, Schrift darauf, Akzent im Dunkeln
  // Die helle Fläche trägt die Gegenfarbe zum Akzent (Jakob, 30.12.2026), im Dunkeln gemischt aus ihr. Sanddorn: Petrolgrün passend zu den Blättern
  var FARBWELT = { sanddorn: ["#F5F3EE", "#1D1916", "#645C54", "#A9531B", "#C4E5D4", "#0C3325", "#EDA06B"], nordsee: ["#F0F4F6", "#0F2030", "#506171", "#1D5C86", "#F6DDB8", "#3F2706", "#8CC4E3"], salbei: ["#F2F5EF", "#16211A", "#526156", "#2C5F46", "#F3D2CF", "#45161A", "#9FD0AF"],
    bete: ["#F8F3F5", "#2A1019", "#6F5560", "#8E2450", "#CDE3C6", "#17301A", "#EBA3BD"], lavendel: ["#F4F3F9", "#1C1830", "#5E5974", "#57469B", "#F5E5A3", "#352A00", "#BBAEF0"], safran: ["#F8F6EE", "#221C08", "#665D42", "#7A5700", "#CADCF4", "#12294A", "#EBC45C"],
    pflaume: ["#F7E2AB", "#2B0A16", "#5E3A40", "#471224", "#C2D6FA", "#471224", "#F7E2AB"], blaubeere: ["#E5EBFD", "#171A2E", "#4E5474", "#A82450", "#B7C8FB", "#1B2560", "#FF92C4"], buttermilch: ["#FAF2CC", "#1A1D2B", "#5A5542", "#2E50A6", "#FBE28A", "#3B2F05", "#9DB4FF"] };
  var dunkelMedium = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : { matches: false };
  function istDunkel() { return S.prefs.theme === "dunkel" || (S.prefs.theme !== "hell" && dunkelMedium.matches); }
  function dz(k) { // gewählter Wert eines Teils
    if (k === "ohne") return S.prefs.ohneFoto || "bild"; if (k === "grund" && istDunkel()) return "dunkel";
    var t = TEILE.filter(function (x) { return x[0] === k; })[0], w = (S.prefs.design || {})[k];
    return t[3].some(function (x) { return x[0] === w; }) ? w : t[3][0][0];
  }
  function dzSetzen(k, w) {
    if (k === "ohne") S.prefs.ohneFoto = w;
    else if (k === "grund" && w === "dunkel") S.prefs.theme = "dunkel";
    else { (S.prefs.design = S.prefs.design || {})[k] = w; if (k === "grund") S.prefs.theme = dunkelMedium.matches ? "hell" : S.prefs.theme === "dunkel" ? "system" : S.prefs.theme; }
    save("prefs"); applyTheme();
  }
  // Aussehen aus einer Sicherung – nur wenn hier noch nichts gewählt ist (z. B. neuer Browser oder neues iPhone); nur bekannte Werte
  function designUebernehmen(p) {
    if (Object.keys(S.prefs.design || {}).length || S.prefs.ohneFoto || !istObjekt(p) || !(istObjekt(p.design) || p.ohneFoto || p.designGefragt)) return false;
    var gut = function (k, w) { var t = TEILE.filter(function (x) { return x[0] === k; })[0]; return !!t && t[3].some(function (x) { return x[0] === w; }); }, d = S.prefs.design = {};
    Object.keys(p.design || {}).forEach(function (k) { if (gut(k, p.design[k])) d[k] = p.design[k]; });
    if (gut("ohne", p.ohneFoto)) S.prefs.ohneFoto = p.ohneFoto; if (/^(system|hell|dunkel)$/.test(p.theme)) S.prefs.theme = p.theme; S.prefs.designGefragt = true; return true;
  }
  function applyTheme() {
    var t = S.prefs.theme, R = document.documentElement, dk = istDunkel(), F = FARBWELT[dz("farbe")], weiss = !dk && dz("grund") === "weiss", misch = function (a, p, b) { return "color-mix(in srgb, " + a + " " + p + "%, " + b + ")"; };
    if (t === "hell") R.setAttribute("data-theme", "light");
    else if (t === "dunkel") R.setAttribute("data-theme", "dark");
    else R.removeAttribute("data-theme");
    var a = dk ? F[6] : F[3], ai = dk ? "#151412" : "#FFFFFF", soft = dk ? misch(F[4], 26, "#201F1D") : F[4], auf = dk ? misch(F[4], 70, "#FFFFFF") : F[5];
    var v = { "accent": a, "brand": a, "brand-text": a, "accent-ink": ai, "brand-ink": ai, "accent-soft": soft, "brand-soft": soft, "auf-soft": auf, "einf-stark": misch(F[6], dk ? 20 : 62, dk ? "#131211" : F[0]), "einf-grund": misch(F[6], dk ? 7 : 16, dk ? "#131211" : F[0]), "einf-karte": dk ? misch(F[6], 9, "#2A2825") : "#FFFFFF", "einf-grau": misch(F[6], dk ? 20 : 34, dk ? "#201F1D" : F[0]),
      "bg": dk ? "#131211" : weiss ? "#FFFFFF" : F[0], "surface": dk ? "#201F1D" : weiss ? "#F5F4F2" : "#FFFFFF", "surface-2": dk ? "#2E2C29" : misch(weiss ? "#F5F4F2" : F[0], 94, F[1]), "ink": dk ? "#F4F1EB" : F[1], "muted": dk ? "#ABA59B" : F[2] };
    Object.keys(v).forEach(function (k) { R.style.setProperty("--" + k, v[k]); });
    ["ecke", "schrift", "menu"].forEach(function (k) { R.setAttribute("data-" + k, dz(k)); });
    Array.prototype.forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (m) { m.setAttribute("content", v.bg); });
  }
  if (dunkelMedium.addEventListener) dunkelMedium.addEventListener("change", function () { applyTheme(); });
  // Startfrage „Wie soll deine Kombüse aussehen?“ – beim Einrichten und einmal für alle, die schon dabei sind
  function designStart() {
    UI.vorlageNeu = false;
    ebeneMerken();
    $("#layer").innerHTML = '<div class="dstart" role="dialog" aria-modal="true" aria-label="Aussehen wählen" tabindex="-1"><span class="bildf" aria-hidden="true" style="background-image:url(bilder/curry.jpg)"></span><div><h2>Wie soll deine Kombüse aussehen?</h2><p class="muted" style="margin-block:0">Such dir eins aus. Ändern geht später jederzeit unter „Ich & Haushalt“ → „Aussehen“.</p>' + vorlagenWahl() +
      '<button class="btn accent" data-a="design-standard">So übernehmen</button><button class="btn soft" data-a="design-selbst">Selbst zusammenstellen</button></div></div>';
    ebeneRein("dstart"); try { $("#layer .dstart").focus({ preventScroll: true }); } catch (e) { /* egal */ }
  }
  function designFertig(text) {
    UI.bau = null; UI.ort = null; S.prefs.designGefragt = true; designMerken(); save("prefs"); bauZeigen(); UI.tab = "rezepte"; UI.detail = null; render(); window.scrollTo(0, 0);
    if (UI.nachDesign) { UI.nachDesign = false; onboardSheet(false); } else toast(text);
  }
  function designStandard() { if (!UI.vorlageNeu) { S.prefs.design = {}; S.prefs.ohneFoto = "bild"; S.prefs.theme = "system"; } applyTheme(); closeSheet(); designFertig(UI.vorlageNeu ? "Dein Design ist gespeichert" : "Standard ist eingestellt"); UI.vorlageNeu = false; }
  // Welche Wahl gefällt: ein Eintrag je Teil, nur nach Einwilligung, geht mit der gezählten Nutzung mit
  function designMerken() {
    var N = nutzungSpeicher(); if (!N) return;
    Object.keys(N.an).forEach(function (k) { if (k.indexOf("Aussehen") === 0) delete N.an[k]; });
    var anders = TEILE.filter(function (t) { return dz(t[0]) !== t[3][0][0]; });
    if (!anders.length) N.an["Aussehen: Standard"] = 1;
    anders.forEach(function (t) { N.an["Aussehen: " + t[1] + " " + t[3].filter(function (w) { return w[0] === dz(t[0]); })[0][1]] = 1; });
    pending.lernen = 1;
  }
  function bauStart(kurz) { closeSheet(); UI.homeSuche = false; UI.kachelEdit = false; UI.bau = { i: 0, teile: TEILE.filter(function (t, n) { return (!kurz || n < TEILE_KURZ) && (t[0] !== "eink" || fnAn("einkauf")) && (t[0] !== "vor" || fnAn("vorrat")) && (t[0] !== "liste" || fnAn("woche")) && (t[0] !== "kurz" || fnAn("einkauf") || fnAn("vorrat")); }) }; bauSchritt(0); }
  function bauSchritt(n) {
    UI.bau.i = n; var t = UI.bau.teile[n], d = t[2] === "detail" ? sichtbare(entries()).filter(bildUrl)[0] || entries()[0] : null;
    UI.detail = d ? d.id : null; UI.tab = d || t[2] === "detail" ? "rezepte" : t[2]; UI.cat = null; UI.liste = null; UI.ort = t[0] === "vor" ? "gewuerz" : null; render(); bauZeigen(true); bauBlick();
  }
  function bauBlick() { var t = UI.bau.teile[UI.bau.i], z = t[4] && document.querySelector("#app " + t[4].split(", ").join(", #app ")); window.scrollTo(0, z ? Math.max(0, z.getBoundingClientRect().top + window.scrollY - 70) : 0); }
  function bauZeigen(fokus) {
    var B = $("#bau"), b = UI.bau; var bauNeu = b && B.hidden; document.body.classList.toggle("bau", !!b); B.hidden = !b; if (bauNeu) rein(B, "translateY(100%)", 300, KURVE.fenster); if (!b) { B.innerHTML = ""; return; }
    var t = b.teile[b.i], letzter = b.i === b.teile.length - 1, akt = dz(t[0]), dk = istDunkel(), alt = B.querySelector(".bwahl"), x = !fokus && alt ? alt.scrollLeft : 0;
    B.innerHTML = '<div class="bkopf"><button class="rund" data-a="bau-zurueck" aria-label="Voriger Teil"' + (b.i ? '' : ' disabled') + '>' + ic("back") + '</button><div><h2 tabindex="-1">' + esc(t[1]) + '</h2><p>Teil ' + (b.i + 1) + ' von ' + b.teile.length + '</p></div><button class="rund hell' + (letzter ? '' : ' vor') + '" data-a="bau-weiter" aria-label="' + (letzter ? 'Fertig' : 'Nächster Teil') + '">' + ic(letzter ? "check" : "back") + '</button></div>' +
      '<div class="bwahl" role="group" aria-label="' + esc(t[1]) + '">' + t[3].map(function (w) { return '<button data-a="bau-wahl" data-v="' + w[0] + '" aria-pressed="' + (akt === w[0]) + '">' + (t[0] === "farbe" ? '<i aria-hidden="true" style="background:' + FARBWELT[w[0]][dk ? 6 : 3] + '"></i>' : '') + esc(w[1]) + '</button>'; }).join("") + '</div>' +
      '<button class="bende" data-a="bau-fertig">' + (letzter ? 'Fertig' : 'Rest überspringen') + '</button>';
    B.querySelector(".bwahl").scrollLeft = x; if (fokus) try { B.querySelector("h2").focus({ preventScroll: true }); } catch (e) { /* egal */ }
  }
  function designZeilen() {
    return '<section class="sec"><div class="sec-head"><h2>Dein Design</h2></div>' + vorlagenWahl() + '<div class="group"><button class="row" data-a="design-bau">' + ic("bild") + '<span class="main"><span class="title">Baukasten öffnen</span><span class="sub">Farben, Schrift, Startseite und mehr</span></span>' + ic("chev", "chev") + '</button>' +
      '<button class="row" data-a="design-standard">' + ic("check") + '<span class="main"><span class="title">Standard wiederherstellen</span><span class="sub">Das Aussehen ist wieder wie am Anfang</span></span></button></div></section>';
  }
  function designBanner() {
    if (S.prefs.designGefragt || !S.prefs.onboarded) return "";
    return '<div class="banner">' + ic("bild") + '<div class="main"><b>Kombüse sieht neu aus.</b> Behalte den Standard oder stell dir das Aussehen selbst zusammen.</div><button class="btn accent" data-a="design-start">Wählen</button></div>';
  }
  function setHave(key, have, o) { o = o || {}; var k = V.schluessel(key); if (S.shopping.gekauft) delete S.shopping.gekauft[k]; V.setzen(S.pantry, k, have ? "da" : "leer", { name: o.name && V.anzeige(k, o.name), gang: o.gang || gangFuer(V.anzeige(k)), bedarf: o.bedarf }); save("pantry"); save("shopping"); }
  function toastZurueck(msg, fn, knopf) { // knopf: anderes Wort als „Rückgängig“, dann meldet fn selbst
    var ersetzt = document.querySelector(".toast"); Array.prototype.forEach.call(document.querySelectorAll(".toast"), function (x) { x.remove(); });
    var t = document.createElement("div"); t.className = "toast mitknopf" + ($("#layer").innerHTML ? " oben" : ""); t.setAttribute("role", "status"); t.innerHTML = "<span>" + esc(msg) + "</span>"; var b = document.createElement("button"); b.type = "button"; b.textContent = knopf || "Rückgängig"; t.appendChild(b);
    b.addEventListener("click", function () { t.remove(); fn(); if (knopf) return; render(); toast("Rückgängig gemacht"); }); toastDa(t, ersetzt); setTimeout(function () { toastWeg(t); }, 7000);
  }
  // Vor dem Löschen Stand merken → Funktion, die ihn zurückholt
  function standMerken(keys) { var alt = {}; keys.forEach(function (k) { alt[k] = JSON.stringify(S[k]); }); return function () { keys.forEach(function (k) { S[k] = JSON.parse(alt[k]); save(k); }); }; }
  // „Gekocht“ und „Fertig gekocht“: ein Weg, und „Rückgängig“ holt alles zurück (Zähler, Vorrat, Woche, Kompass, gemessene Zeit)
  function gekochtEintragen(id, still, wann, statt) { // still: der Aufrufer zeigt selbst „Rückgängig“ (23a-vorrat-erzaehlen.js); wann: Zeitpunkt einer bestätigten Vermutung; statt: { knopf, fn } macht nach dem Zurücknehmen anders weiter
    var e = S.recipes[id], RF = ["cooked", "lastCooked", "kochSpur", "zeiten"], MF = ["tipp", "mahl", "planOk", "verschoben", "vermutet", "kindOk"], alt = JSON.stringify([RF.map(function (k) { return e[k]; }), MF.map(function (k) { return S.meta[k]; }), S.lernen && S.lernen.zeitFaktor, (S.meta.kochen || {}).id === id ? S.meta.kochen : (UI.noch || {}).id === id && UI.noch.stand || null]), at = wann || Date.now(); while (buFinden(id, at)) at++;
    e.cooked = (e.cooked || 0) + 1; e.lastCooked = Math.max(at, wann ? e.lastCooked || 0 : 0); save("recipes"); if (!UI.cook && (S.meta.kochen || {}).id === id) delete S.meta.kochen;
    var t = kpKochen(id, at) || 0, erg = vorratKochen(id, wann), kb = t === -1 ? null : kbAnlegen(id, erg, t), war = JSON.parse(alt)[1], ab0 = erg && erg.schon ? { ab: erg.ab, an: erg.anteil } : null; if (kb) teSchreiben(kb); kindNeueRunde(id); abgezogenMerken(id, erg, war, at, JSON.parse(alt)[0][1]); if (kb) teMerken(kb, at);
    if (still) return erg; var n = erg ? erg.namen : [];
    setTimeout(function () { toastZurueck(n.length ? "Vom Vorrat abgezogen: " + n.slice(0, 2).join(", ") + (n.length > 2 ? " +" + (n.length - 2) : "") : "Als gekocht eingetragen" + warumNichts(id, erg), function () {
      if (UI.kb && UI.kb.id === id) { UI.kb = null; closeSheet(); }
      var a = JSON.parse(alt), setzen = function (o, k, w) { if (w == null) delete o[k]; else o[k] = w; }, x = buFinden(id, at), kt = x && x.kb ? x.kb.t : t;
      if (x) { buRueck(S.pantry, x); if (ab0) buRueck(S.pantry, buUmkehr(ab0)); buWeg(x); } if (kt === -1) teNurGewaehlt(id, at); else if (kt) kpDaten().l = kpDaten().l.filter(function (y) { return y.t !== kt; }); // nur der eigene Eintrag: Was seitdem dazukam, bleibt
      RF.forEach(function (k, i) { setzen(e, k, a[0][i]); }); MF.forEach(function (k, i) { setzen(S.meta, k, a[1][i]); }); if (S.lernen) setzen(S.lernen, "zeitFaktor", a[2]); if (a[3] && !UI.cook && !S.meta.kochen) S.meta.kochen = a[3]; // Weiterkochen steht wieder da
      ["recipes", "meta", "kompass", "lernen", "pantry"].forEach(save); if (statt) { render(); statt.fn(); }
    }, statt && statt.knopf); }, 400); return erg;
  }
  // ---- Buchungen: Was jedes „Gekocht“ vom Vorrat nahm, sieben Tage lang. S.meta.abgezogen ist die letzte, S.meta.buchungen die davor
  function buListe() { return [S.meta.abgezogen].concat(Array.isArray(S.meta.buchungen) ? S.meta.buchungen : []).filter(function (x) { return istObjekt(x) && istObjekt(x.vorher); }); }
  function buFinden(id, at) { return buListe().filter(function (x) { return x.id === id && x.at === at; })[0] || null; }
  function buWeg(x) { S.meta.buchungen = buListe().filter(function (y) { return y !== x; }); S.meta.abgezogen = S.meta.buchungen.shift(); if (!S.meta.abgezogen) delete S.meta.abgezogen; if (!S.meta.buchungen.length) delete S.meta.buchungen; }
  function buUmkehr(x) { var n = function (o) { var r = {}; Object.keys(o || {}).forEach(function (k) { r[k] = -o[k]; }); return r; }; return { vorher: {}, nach: {}, ab: n(x.ab), an: n(x.an) }; }
  function buHand(e, at) { return !!e && (e.bestaetigt > at || e.bestaetigt === 0 && e.at > at); } // seitdem von Hand auf „da“, „wenig“ oder „leer“ gestellt: Das weiß der Mensch besser
  // Eine Buchung zurücknehmen. Unberührt seitdem: genau der alte Stand. Sonst kommt nur die abgezogene Menge zurück, Einkäufe und andere Gerichte bleiben
  function buRueck(pantry, x, nur) { // nur: Liste von Schlüsseln
    var n = 0, k, l = nur || Object.keys(Object.assign({}, x.vorher, x.ab, x.an)); for (var i = 0; i < l.length; i++) {
      k = l[i]; var e = pantry[k], ab = (x.ab || {})[k], an = (x.an || {})[k]; if (!e) continue;
      if (k in (x.vorher || {}) && (x.nach || {})[k] && JSON.stringify(e) === x.nach[k]) { if (x.vorher[k]) pantry[k] = JSON.parse(JSON.stringify(x.vorher[k])); else delete pantry[k]; n++; }
      else if (buHand(e, x.at)) continue;
      else if (ab && e.g != null) { e.g = Math.max(0, Math.round(V.rest(e, k, Date.now()) + ab)); e.stand = Date.now(); if (e.g) { e.have = true; delete e.stufe; } n++; }
      else if (an && V.stufe(e, k, Date.now()) !== "leer") { e.ant = Math.max(0, Math.min(1, KA.anteil(e) + an)); e.stufe = e.ant < 0.2 ? "wenig" : "da"; n++; }
    } return n;
  }
  function abgezogenMerken(id, erg, war, at, davor) {
    var alt = buListe().filter(function (y) { return y.at > Date.now() - 7 * 864e5; }).slice(0, 15); if (alt.length) S.meta.buchungen = alt; else delete S.meta.buchungen;
    var x = S.meta.abgezogen = { id: id, at: at, davor: davor || 0, vorher: {}, nach: {}, ab: {}, an: {}, plan: Object.keys(S.meta.planOk || {}).filter(function (k) { return !(war[2] || {})[k]; }), mahl: (war[1] || []).filter(function (m) { return m.id === id; }) }; if (erg) buNehmen(x, erg); save("meta");
  }
  function buNehmen(x, erg) { Object.keys(erg.vorher).forEach(function (k) { x.vorher[k] = erg.vorher[k]; x.nach[k] = JSON.stringify(S.pantry[k]); }); Object.assign(x.ab, erg.ab); Object.assign(x.an, erg.anteil); }
  // „Gekocht“ zurücksetzen: Heute abgezogene Zutaten kommen zurück. Älteres ist gegessen, frühere Kochtage bleiben im Kompass
  function entkochen(id) {
    var e = S.recipes[id], n = 0; if (!e) return; var x = buFinden(id, e.lastCooked), kt = x && x.kb && x.kb.t, tag = tagKey(new Date(e.lastCooked));
    var MF = ["abgezogen", "buchungen", "verschoben", "planOk", "mahl"], alt = JSON.stringify([e.cooked, e.lastCooked, MF.map(function (k) { return S.meta[k]; })]), stand = standMerken(["pantry", "kompass"]);
    if (x && relDay(x.at) === "heute") {
      n = buRueck(S.pantry, x); S.meta.verschoben = (S.meta.verschoben || []).filter(function (v) { return !(v.w === "koch" && v.k in x.vorher); });
      x.plan.forEach(function (k) { delete (S.meta.planOk || {})[k]; }); if (x.mahl.length) S.meta.mahl = (S.meta.mahl || []).filter(function (m) { return m.id !== id; }).concat(x.mahl);
      buWeg(x); save("pantry"); save("meta");
    }
    if (x && !x.kb) teNurGewaehlt(id, x.at); // im Kompass selbst gewählt: bleibt dort stehen
    kpDaten().l = kpDaten().l.filter(function (y) { return !(kt ? y.t === kt : y.k && y.id === id && tagKey(new Date(y.t)) === tag); }); save("kompass");
    e.cooked = x ? Math.max(0, (e.cooked || 0) - 1) : 0; e.lastCooked = x && e.cooked ? x.davor || 0 : 0; save("recipes"); closeSheet(); render();
    toastZurueck(n ? "Zurückgesetzt, Zutaten wieder im Vorrat" : "„Gekocht“ zurückgesetzt", function () { var a = JSON.parse(alt); e.cooked = a[0]; e.lastCooked = a[1]; MF.forEach(function (k, i) { if (a[2][i] == null) delete S.meta[k]; else S.meta[k] = a[2][i]; }); save("recipes"); save("meta"); stand(); });
  }
  // Nichts abgezogen? Dann sagt die Meldung, warum
  function warumNichts(id, erg) {
    if (!erg) return ""; if (erg.schon) return ". Die Zutaten waren schon abgezogen";
    return ". Im Vorrat war nichts davon";
  }
  // Rezeptmenge still vom Vorrat abziehen (Gewürze, Öle und Soßen als Anteil der Packung). Zuordnung und fehlende Mengen: kochabzug-kern.js
  function vorratKochen(id, wann) {
    if (!fnAn("vorrat")) return; var e = S.recipes[id]; if (!e) return; var v = wann ? vermutetWeg(id, "ja") : !planGekocht(id) && vermutetWeg(id, "getippt"), r = e.recipe, port = v && v.s || kochPortionen(id), f = r.servings ? port / r.servings : 1;
    if (v) { // war schon vermutet und abgezogen: Mengen aus dem Vorrat, wie er davor war, und mit denselben Portionen
      var davor = JSON.parse(JSON.stringify(S.pantry)); buRueck(davor, { vorher: {}, nach: {}, ab: v.ab, an: v.an }); return { vorher: {}, namen: [], schon: true, port: port, ab: v.ab || {}, anteil: v.an || {}, posten: KA.planen(davor, r.ingredients, f, NW, Date.now(), { port: port, standard: K.standardVorrat(), alle: true }) };
    }
    var erg = KA.kochen(S.pantry, r.ingredients, f, NW, Date.now(), { port: kochPortionen(id), standard: Object.keys(S.pantry).length ? K.standardVorrat() : null, alle: true }); save("pantry"); kochLeer(erg);
    return erg;
  }
  function kochLeer(erg) { Object.keys(erg.vorher).forEach(function (k) { if (S.pantry[k] && V.stufe(S.pantry[k], k, Date.now()) === "leer") verschobenMerken(k, erg.vorher[k], "koch"); }); }

