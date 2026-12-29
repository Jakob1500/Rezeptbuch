  // ------------------------------------------------------------------ Mahlzeit eintragen: tippen, sprechen oder antippen (Jakob, 26.12.2026)
  // Aus dem Satz werden Lebensmittel (kern/mahlzeit-kern.js). Was nur vermutet ist, wird gefragt, höchstens zweimal. Der Vorrat ändert sich nur nach einem Ja.
  var KP_LEBENSMITTEL = null;
  function kpMahlNeu() { var h = new Date().getHours(); return { m: h < 5 ? "snack" : h < 11 ? "frueh" : h < 15 ? "mittag" : h < 17 ? "snack" : "abend", g: {}, q: "", nein: {}, ja: {} }; }
  function kpVerstehen(m) {
    KP_LEBENSMITTEL = KP_LEBENSMITTEL || Object.keys(NW.zutaten || NW); var r = MahlzeitKern.verstehen(m.q, KP_LEBENSMITTEL), da = r.liste.filter(function (x) { return x.g.length; });
    return { m: r.m, an: da.filter(function (x) { return !m.nein[x.n] && (x.sicher || m.ja[x.n]); }), frage: da.filter(function (x) { return !x.sicher && !m.nein[x.n] && !m.ja[x.n]; }).slice(0, Math.max(0, 2 - Object.keys(m.ja).length - Object.keys(m.nein).filter(function (n) { return m.nein[n] === 2; }).length)) };
  }
  function kpMahlSheet() {
    var m = UI.kpMahl = UI.kpMahl || kpMahlNeu();
    sheet('<h2>Was gab es?</h2><div class="seg" role="group" aria-label="Mahlzeit">' + KP_MAHL.map(function (x) { return '<button data-a="kp-mahl-m" data-v="' + x[0] + '" aria-pressed="' + (m.m === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div>' +
      '<div class="kpwas"><input class="input" id="kp-was" aria-label="Was gab es?" value="' + esc(m.q) + '" placeholder="Zum Beispiel Haferflocken mit Apfel" maxlength="200" autocomplete="off" enterkeyhint="done"><button class="iconbtn" data-a="kp-mahl-ton" aria-label="Sprechen statt tippen">' + ic("mikro") + '</button></div><div id="kp-treffer">' + kpTreffer(m) + '</div>' +
      '' + kpKacheln(m) + 
      '<button class="btn accent" data-a="kp-mahl-ok">Eintragen</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  // Kacheln nach Ernährung: Was man nicht isst, steht nicht da. Eintippen geht trotzdem
  function kpKacheln(m) {
    var ohne = { vegan: ["milch", "ei", "fisch", "fleisch", "wurst"], vegetarisch: ["fisch", "fleisch", "wurst"], pescetarisch: ["fleisch", "wurst"] }[S.prefs.diet] || [];
    return KP_WAHL.map(function (b) {
      return '<section class="sec kpwahl" role="group" aria-label="' + b[0] + '"><h3>' + b[0] + '</h3><div>' + b[1].filter(function (g) { return ohne.indexOf(g) === -1 || m.g[g]; }).map(function (g) { return '<button data-a="kp-mahl-g" data-g="' + g + '" aria-pressed="' + !!m.g[g] + '">' + kpGruppenBild(g) + '<span>' + KP_KURZ[g] + '</span>' + (m.g[g] ? '<i aria-hidden="true">' + ic("check") + '</i>' : '') + '</button>'; }).join("") + '</div></section>';
    }).join("");
  }
  function kpTreffer(m) {
    var q = m.q.toLowerCase().replace(/(^|[^a-zäöüß])(?:gestern|heute)(?![a-zäöüß])/g, "$1").trim(), l = entries().filter(function (e) { return !e.example && (!q || titleOf(e).toLowerCase().indexOf(q) !== -1); }).sort(function (a, b) { return (b.lastCooked || 0) - (a.lastCooked || 0); }).slice(0, q ? 3 : 2), v = kpVerstehen(m);
    return (l.length ? '<div class="group">' + l.map(function (e) { return '<button class="row" data-a="kp-mahl-r" data-id="' + esc(e.id) + '"><span class="main"><span class="title">' + esc(titleOf(e)) + '</span><span class="sub">Aus deinen Rezepten</span></span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div>' : "") +
      (v.an.length ? '<div class="wrapchips" role="group" aria-label="Verstanden">' + v.an.map(function (x) { return '<button class="chip on" data-a="kp-mahl-x" data-n="' + esc(x.n) + '" aria-label="' + esc(x.n) + ' entfernen">' + esc(x.n) + ic("x") + '</button>'; }).join("") + '</div>' : "") +
      v.frage.map(function (x) { return '<div class="group"><div class="row"><span class="main"><span class="title">Meinst du ' + esc(x.n) + '?</span><span class="sub">Verstanden: „' + esc(x.gehoert) + '“</span></span><button class="btn soft" data-a="kp-mahl-ja" data-n="' + esc(x.n) + '">Ja</button><button class="btn ghost" data-a="kp-mahl-nein" data-n="' + esc(x.n) + '">Nein</button></div></div>'; }).join("");
  }
  function kpTrefferNeu() { var z = $("#kp-treffer"); if (z && UI.kpMahl) z.innerHTML = kpTreffer(UI.kpMahl); }
  document.addEventListener("input", function (ev) { if (ev.target.id !== "kp-was" || !UI.kpMahl) return; UI.kpMahl.q = ev.target.value.slice(0, 200); kpTrefferNeu(); });
  function kpMahlKlick(a, el, k, id) {
    var m = UI.kpMahl, n = el.dataset.n; if (a === "kp-mahl") { UI.kpMahl = null; kpMahlSheet(); return; } if (a === "kp-mahl-vorrat") { kpVorratAb(); return; } if (a === "kp-mahl-v") { var v = UI.kpVorrat && UI.kpVorrat[+n]; if (v) { v.an = !v.an; el.setAttribute("aria-pressed", v.an); el.classList.toggle("on", v.an); } return; } if (!m) return;
    if (a === "kp-mahl-m") { m.m = el.dataset.v; m.fest = true; kpBleib(kpMahlSheet); }
    else if (a === "kp-mahl-g") { var g = el.dataset.g; if (m.g[g]) delete m.g[g]; else m.g[g] = 1; kpBleib(kpMahlSheet); }
    else if (a === "kp-mahl-x") { m.nein[n] = 1; kpTrefferNeu(); } else if (a === "kp-mahl-ja") { m.ja[n] = 1; kpTrefferNeu(); } else if (a === "kp-mahl-nein") { m.nein[n] = 2; kpTrefferNeu(); }
    else if (a === "kp-mahl-ton") sprStart(function (t) { if (UI.kpMahl !== m) return; m.q = t.slice(0, 200); m.nein = {}; m.ja = {}; var w = kpVerstehen(m); if (w.m) m.m = w.m; kpMahlSheet(); });
    else if (a === "kp-mahl-r") teWahl(id);
    else if (a === "kp-mahl-ok") {
      var e = kpVerstehen(m).an, gr = Object.keys(m.g), o = {}, dazu = function (y) { o[y] = Math.max(o[y] || 0, KP_PORTION[y] || KP.GRUPPEN[y][1]); if (y === "vollkorn") dazu("getreide"); }; if (!gr.length && !m.q.trim()) { toast("Schreib kurz, was es gab, oder tippe an, was drin war"); return; }
      var gesagt = kpVerstehen(m).m, t = Date.now(); if (gesagt && !m.fest) m.m = gesagt; if (/\bgestern\b/i.test(m.q)) t -= 864e5; gr.forEach(dazu); e.forEach(function (y) { y.g.forEach(dazu); }); kpFertig(k, { t: t, n: (m.q.trim() || gr.map(function (y) { return KP.GRUPPEN[y][0]; }).join(", ")).slice(0, 120), m: m.m, g: o }, e);
    }
  }
  function kpFertig(k, x, l) {
    while (k.l.some(function (y) { return y.t === x.t; })) x.t++; k.l.push(x); k.l = k.l.filter(function (y) { return y.t > Date.now() - 400 * 864e5; }); save("kompass"); UI.kpMahl = null; render(); toast(tagKey(new Date(x.t)) === tagKey(new Date()) ? "Eingetragen" : "Für gestern eingetragen"); kpVorratFrage(l);
  }
  // Übliche Menge je Portion, für den Abzug vom Vorrat. Nudeln, Reis und Linsen trocken gewogen
  function kpPortion(x) { return /nudel|spaghetti|reis|linse|couscous|bulgur|quinoa|haferflocken|müsli/i.test(x.n) ? 80 : x.g.indexOf("nuss") !== -1 ? 25 : x.g.indexOf("milch") !== -1 ? 100 : KP_PORTION[x.g[0]] || 100; }
  function kpVorratFrage(l) { // nur, wenn etwas davon mit Menge im Vorrat steht
    var jetzt = Date.now(), da = {}, w = !fnAn("vorrat") ? [] : l.map(function (x) { var key = KA.finden(S.pantry, { name: x.n }) || V.schluessel({ name: x.n }), e = S.pantry[key]; if (!e || da[key] || e.g == null || e.stufe || V.istDauer && V.istDauer(key, e.gang) || V.rest(e, key, jetzt) <= 0) return null; da[key] = 1; return { key: key, n: x.n, g: kpPortion(x), an: true }; }).filter(Boolean);
    if (!w.length) { closeSheet(); return; } UI.kpVorrat = w;
    sheet('<h2>Aus deinem Vorrat?</h2><p class="small muted">Was davon war von zu Hause?</p><div class="wrapchips">' + w.map(function (x, i) { return '<button class="chip on" data-a="kp-mahl-v" data-n="' + i + '" aria-pressed="true">' + esc(x.n) + ' · ' + x.g + ' g</button>'; }).join("") + '</div><button class="btn accent" data-a="kp-mahl-vorrat">Vom Vorrat abziehen</button><button class="btn soft" data-a="close-sheet">Nein, Vorrat so lassen</button>');
  }
  function kpVorratAb() {
    var w = (UI.kpVorrat || []).filter(function (x) { return x.an; }), r = V.kochen(S.pantry, w.map(function (x) { return { key: x.key, g: x.g }; })); UI.kpVorrat = null; closeSheet(); if (!r.namen.length) return; save("pantry");
    Object.keys(r.vorher).forEach(function (y) { if (V.stufe(S.pantry[y], y, Date.now()) === "leer") verschobenMerken(y, r.vorher[y], "koch"); }); render(); toastZurueck("Vorrat angepasst: " + r.namen.slice(0, 2).join(", "), function () { V.zurueck(S.pantry, r.vorher); save("pantry"); });
  }
  // Die Blätter im Kompass-Bild auch mit der Tastatur öffnen
  document.addEventListener("keydown", function (ev) { var g = ev.target.closest && ev.target.closest(".kpbild g"); if (g && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); g.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
