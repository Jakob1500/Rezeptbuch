  // ------------------------------------------------------------------ Aussehen: Standard oder Baukasten (Jakob, 24.12.2026)
  // je Teil: Schlüssel, Name, Bereich der App als Vorschau, Auswahl (erste = Standard)
  var TEILE = [
    ["farbe", "Farbwelt", "rezepte", [["sanddorn", "Sanddorn"], ["nordsee", "Nordsee"], ["salbei", "Salbei"], ["bete", "Rote Bete"], ["lavendel", "Lavendel"], ["safran", "Safran"]]],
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
  var FARBWELT = { sanddorn: ["#F5F3EE", "#1D1916", "#645C54", "#A9531B", "#F3D3B4", "#4A250C", "#EDA06B"], nordsee: ["#F0F4F6", "#0F2030", "#506171", "#1D5C86", "#BEDCEA", "#0D2B40", "#8CC4E3"], salbei: ["#F2F5EF", "#16211A", "#526156", "#2C5F46", "#C3DEC9", "#12291D", "#9FD0AF"],
    bete: ["#F8F3F5", "#2A1019", "#6F5560", "#8E2450", "#F0C8D6", "#3D0A20", "#EBA3BD"], lavendel: ["#F4F3F9", "#1C1830", "#5E5974", "#57469B", "#D6CFF0", "#1F1545", "#BBAEF0"], safran: ["#F8F6EE", "#221C08", "#665D42", "#7A5700", "#F5DF9C", "#332400", "#EBC45C"] };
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
    var a = dk ? F[6] : F[3], ai = dk ? "#151412" : "#FFFFFF", soft = dk ? misch(F[6], 24, "#201F1D") : F[4], auf = dk ? misch(F[6], 55, "#FFFFFF") : F[5];
    var v = { "accent": a, "brand": a, "brand-text": a, "accent-ink": ai, "brand-ink": ai, "accent-soft": soft, "brand-soft": soft, "auf-soft": auf,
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
  function gekochtEintragen(id, still) { // still: der Aufrufer zeigt selbst „Rückgängig“ (23a-vorrat-erzaehlen.js)
    var e = S.recipes[id], RF = ["cooked", "lastCooked", "kochSpur", "zeiten"], MF = ["tipp", "mahl", "planOk", "verschoben", "vermutet", "kindOk"], alt = JSON.stringify([RF.map(function (k) { return e[k]; }), MF.map(function (k) { return S.meta[k]; }), S.kompass, S.lernen && S.lernen.zeitFaktor, (S.meta.kochen || {}).id === id ? S.meta.kochen : null]);
    e.cooked = (e.cooked || 0) + 1; e.lastCooked = Date.now(); save("recipes"); if (!UI.cook && (S.meta.kochen || {}).id === id) delete S.meta.kochen; UI.kpT = kpKochen(id) || 0; var erg = vorratKochen(id); kindNeueRunde(id); abgezogenMerken(id, erg, JSON.parse(alt)[1]); if (erg) erg.war = JSON.parse(alt)[1];
    if (still) return erg; var n = erg ? erg.namen : [];
    setTimeout(function () { toastZurueck(n.length ? "Vom Vorrat abgezogen: " + n.slice(0, 2).join(", ") + (n.length > 2 ? " +" + (n.length - 2) : "") : "Als gekocht eingetragen" + warumNichts(id, erg), function () {
      if (UI.kb && UI.kb.id === id) { UI.kb = null; closeSheet(); }
      var a = JSON.parse(alt), setzen = function (o, k, w) { if (w == null) delete o[k]; else o[k] = w; };
      RF.forEach(function (k, i) { setzen(e, k, a[0][i]); }); MF.forEach(function (k, i) { setzen(S.meta, k, a[1][i]); }); if (a[2]) S.kompass = a[2]; if (S.lernen) setzen(S.lernen, "zeitFaktor", a[3]); if (a[4] && !UI.cook && !S.meta.kochen) S.meta.kochen = a[4]; // Weiterkochen steht wieder da
      delete S.meta.abgezogen; if (erg) V.zurueck(S.pantry, erg.vorher); ["recipes", "meta", "kompass", "lernen", "pantry"].forEach(save);
    }); }, 400); return erg;
  }
  // Merkt sich, was das letzte „Gekocht“ abgezogen hat, damit „zurücksetzen“ es am selben Tag wieder hinlegen kann
  function abgezogenMerken(id, erg, war, frueher) { // frueher: derselbe Kochtag, nur nachgebessert
    var nach = {}; Object.keys(erg ? erg.vorher : {}).forEach(function (k) { nach[k] = JSON.stringify(S.pantry[k]); });
    S.meta.abgezogen = { id: id, at: S.recipes[id].lastCooked, vorher: erg ? erg.vorher : {}, nach: nach, plan: frueher ? frueher.plan : Object.keys(S.meta.planOk || {}).filter(function (k) { return !(war[2] || {})[k]; }), mahl: frueher ? frueher.mahl : (war[1] || []).filter(function (m) { return m.id === id; }) }; save("meta");
  }
  // „Gekocht“ zurücksetzen: Heute abgezogene Zutaten kommen zurück, aber nur die, an denen seitdem nichts geändert wurde. Älteres ist gegessen
  function entkochen(id) {
    var e = S.recipes[id], x = S.meta.abgezogen, n = 0; if (!e) return;
    var MF = ["abgezogen", "verschoben", "planOk", "mahl"], alt = JSON.stringify([e.cooked, e.lastCooked, MF.map(function (k) { return S.meta[k]; })]), stand = standMerken(["pantry", "kompass"]);
    if (istObjekt(x) && x.id === id && x.at === e.lastCooked && relDay(x.at) === "heute") {
      Object.keys(x.vorher).forEach(function (k) { if (JSON.stringify(S.pantry[k]) !== x.nach[k]) return; if (x.vorher[k]) S.pantry[k] = x.vorher[k]; else delete S.pantry[k]; S.meta.verschoben = (S.meta.verschoben || []).filter(function (v) { return !(v.k === k && v.w === "koch"); }); n++; });
      x.plan.forEach(function (k) { delete (S.meta.planOk || {})[k]; }); if (x.mahl.length) S.meta.mahl = (S.meta.mahl || []).filter(function (m) { return m.id !== id; }).concat(x.mahl);
      delete S.meta.abgezogen; save("pantry"); save("meta");
    }
    e.cooked = 0; e.lastCooked = 0; save("recipes"); kpEntkochen(id); closeSheet(); render();
    toastZurueck(n ? "Zurückgesetzt, Zutaten wieder im Vorrat" : "„Gekocht“ zurückgesetzt", function () { var a = JSON.parse(alt); e.cooked = a[0]; e.lastCooked = a[1]; MF.forEach(function (k, i) { if (a[2][i] == null) delete S.meta[k]; else S.meta[k] = a[2][i]; }); save("recipes"); save("meta"); stand(); });
  }
  // Nichts abgezogen? Dann sagt die Meldung, warum
  function warumNichts(id, erg) {
    if (!erg) return ""; if (erg.schon) return ". Die Zutaten waren schon abgezogen";
    return ". Im Vorrat war nichts davon";
  }
  // Rezeptmenge still vom Vorrat abziehen (Gewürze, Öle und Soßen als Anteil der Packung). Zuordnung und fehlende Mengen: kochabzug-kern.js
  function vorratKochen(id) {
    if (!fnAn("vorrat")) return; var e = S.recipes[id]; if (!e) return; if (!planGekocht(id) && vermutetWeg(id, "getippt")) return { vorher: {}, namen: [], schon: true }; // war schon vermutet und abgezogen
    var r = e.recipe, f = r.servings ? kochPortionen(id) / r.servings : 1;
    var erg = KA.kochen(S.pantry, r.ingredients, f, NW, Date.now(), { port: kochPortionen(id), standard: Object.keys(S.pantry).length ? K.standardVorrat() : null, alle: kpAn() }); save("pantry"); kochLeer(erg);
    return erg;
  }
  function kochLeer(erg) { Object.keys(erg.vorher).forEach(function (k) { if (S.pantry[k] && V.stufe(S.pantry[k], k, Date.now()) === "leer") verschobenMerken(k, erg.vorher[k], "koch"); }); }

