  // ------------------------------------------------------------------ Hilfen
  // Bewegung an einer Stelle: nur transform und opacity, jederzeit unterbrechbar. Regeln und Werte: BEWEGUNG.md
  // Auf dem iPad steht überall „iPad“ statt „iPhone“, auf einem Android-Tablet „Tablet“ (Jakob, 27.12.2026)
  function istApple() { return /iPhone|iPod/.test(navigator.userAgent || "") || istIpad(); }
  function geraetWort(h) { if (Array.isArray(h)) return h.map(geraetWort); if (typeof h !== "string") return h; /* Einführungsseiten sind Listen: Titel, Text, Inhalt (29.12.2026) */ var w = istIpad() ? "iPad" : /Android/.test(navigator.userAgent || "") && !/Mobile/.test(navigator.userAgent) ? "Tablet" : ""; return w ? String(h).replace(/\b(diesem|deinem|dein|dem|das|am|im|vom|aufs|ein|neues|Dein|Das|Im|Am|Auf dem) iPhone\b/g, "$1 " + w) : h; }
  var KURVE = { raus: "cubic-bezier(.23,1,.32,1)", fenster: "cubic-bezier(.32,.72,0,1)" }, ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
  function lauf(el, von, nach, ms, kurve, bleibt) { return el && el.animate ? el.animate([von, nach], { duration: ms, easing: kurve || KURVE.raus, fill: bleibt ? "forwards" : "none" }) : null; }
  // Hereinkommen: aus „von“ in die Ruhelage; bei „Bewegung reduzieren“ nur sanft einblenden
  function rein(el, von, ms, kurve) {
    if (!el) return; if (ruhig.matches) { lauf(el, { opacity: 0 }, { opacity: 1 }, 150, "ease"); return; }
    var a = { transform: von, opacity: 0 }, b = { transform: getComputedStyle(el).transform, opacity: 1 }; if (b.transform === "none") b.transform = "translate(0,0)"; if (kurve === KURVE.fenster) { delete a.opacity; delete b.opacity; } lauf(el, a, b, ms, kurve);
  }
  function hoeheJetzt(el) { var m = getComputedStyle(el).transform; return m && m !== "none" ? new DOMMatrix(m).m42 : 0; }
  function stopp(el) { if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); }); }
  // Geschwindigkeit des Fingers in Pixel je Millisekunde aus den letzten 100 ms
  function tempoNeu(x, y) { return [{ t: performance.now(), x: x, y: y }]; }
  function tempoDazu(l, x, y) { var t = performance.now(); l.push({ t: t, x: x, y: y }); while (l.length > 2 && t - l[0].t > 100) l.shift(); }
  function tempo(l, achse) { var a = l[0], b = l[l.length - 1], t = performance.now(); return t - b.t > 40 || b.t === a.t ? 0 : (b[achse] - a[achse]) / (b.t - a.t); }
  function toastDa(t, ersetzt) { document.body.appendChild(t); if (ersetzt) lauf(t, { opacity: 0 }, { opacity: 1 }, 150, "ease"); else rein(t, "translate(-50%," + (t.classList.contains("oben") ? "-100%" : "100%") + ")", 400, "ease"); toastWisch(t); }
  function toastWeg(t) {
    if (!t.isConnected || t.dataset.weg) return; t.dataset.weg = "1"; t.style.pointerEvents = "none"; var s = getComputedStyle(t), a = { opacity: s.opacity, transform: s.transform };
    lauf(t, a, ruhig.matches ? { opacity: 0, transform: s.transform } : { opacity: 0, transform: "translate(-50%," + (t.classList.contains("oben") ? "-100%" : "100%") + ")" }, 200, "ease", true); setTimeout(function () { t.remove(); }, 200);
  }
  // Meldung wegwischen: dorthin, wo sie herkam. Weg ab 45 px oder schnellem Schwung, sonst federt sie zurück
  function toastWisch(t) {
    var y0 = null, l, y = 0, ri = t.classList.contains("oben") ? -1 : 1;
    t.addEventListener("pointerdown", function (e) { if (y0 != null) return; y0 = e.clientY; y = 0; l = tempoNeu(0, e.clientY); });
    t.addEventListener("pointermove", function (e) {
      if (y0 == null) return; var d = (e.clientY - y0) * ri; if (!y && Math.abs(d) < 6) return; if (!y) { stopp(t); try { t.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } }
      tempoDazu(l, 0, e.clientY); y = d > 0 ? d : d / (1.5 + Math.abs(d) / 20) || .1; t.style.transform = "translate(-50%," + y * ri + "px)";
    });
    var ende = function (e) {
      if (y0 == null) return; y0 = null; if (!y) return;
      if (e.type === "pointerup" && y > 0 && (y >= 45 || tempo(l, "y") * ri > .11)) { toastWeg(t); return; }
      var s = getComputedStyle(t).transform; t.style.transform = ""; lauf(t, { transform: s }, { transform: getComputedStyle(t).transform }, 250);
    };
    t.addEventListener("pointerup", ende); t.addEventListener("pointercancel", ende);
  }
  // Fenster und Vollbild-Ansichten: Die App ist beim Schließen sofort frei, nur ein Abbild gleitet noch hinaus (in #layer-aus)
  var EBENE = { frisch: 0 };
  function ebeneRein(voll) {
    var L = $("#layer"), el = L.firstElementChild, sh = L.querySelector(".sheet"), alt = EBENE.vorher, y = EBENE.y || 0; EBENE.vorher = null; EBENE.y = 0;
    if (!el || (!voll && alt === "sheet" && !y) || (voll && alt === voll)) return;
    if (voll === "cook") { rein(el, "translateY(100%)", 400, KURVE.fenster); return; }
    if (voll) { lauf(el, { opacity: 0 }, { opacity: 1 }, 200, "ease"); return; }
    if (y && !ruhig.matches) lauf(sh, { transform: "translateY(" + y + "px)" }, { transform: "translateY(0)" }, 300, KURVE.fenster); else rein(sh, "translateY(100%)", 400, KURVE.fenster);
    if (alt !== "sheet") lauf(el.querySelector(".schleier"), { opacity: 0 }, { opacity: 1 }, 300, "ease");
  }
  // Vor dem Neuzeichnen merken, was offen ist: Fenster → Fenster tauscht den Inhalt ohne neues Hereingleiten
  function ebeneMerken() {
    var L = $("#layer"), sh = L.querySelector(".sheet"), a = L.firstElementChild;
    EBENE.vorher = sh ? "sheet" : a ? (a.classList.contains("cook") ? "cook" : a.classList.contains("kueche") ? "kueche" : a.classList.contains("dstart") ? "dstart" : "") : null; EBENE.y = sh ? hoeheJetzt(sh) : 0;
    if (!sh && EBENE.frisch === 1) { EBENE.vorher = "sheet"; $("#layer-aus").innerHTML = ""; }
  }
  // Solange etwas davor liegt, bleibt der Hintergrund stehen (Jakob, 25.12.2026). Safari reicht das Wischen sonst weiter, wenn das Fenster
  // nicht rollt oder am Ende ist – „overscroll-behavior“ und „overflow: hidden“ allein reichen dort nicht. Neue Ebenen brauchen nichts weiter.
  (function () {
    var DAVOR = "#layer > *, #coach > *, #tipp > *, .fabzu", x0 = 0, y0 = 0, frei = null;
    function kann(el, dy, dx) { // rollt hier noch etwas in Wischrichtung?
      for (var p = el; p && p !== document.body; p = p.parentElement) {
        if (p.type === "range") return true; var s = getComputedStyle(p);
        if (dx) { if (p.scrollWidth > p.clientWidth + 1 && /auto|scroll/.test(s.overflowX)) return true; }
        else if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(s.overflowY) && (dy < 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 1 : p.scrollTop > 0)) return true;
      } return false;
    }
    document.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; frei = document.querySelector(DAVOR) ? null : true; }, { passive: true, capture: true });
    document.addEventListener("touchmove", function (e) {
      if (frei) return; var dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (frei === null) { if (e.touches.length > 1) { frei = true; return; } if (!dx && !dy) return; frei = kann(e.target, dy, Math.abs(dx) > Math.abs(dy)); }
      if (!frei && e.cancelable) e.preventDefault();
    }, { passive: false, capture: true });
    var los = function () { document.documentElement.classList.toggle("davor", !!document.querySelector("#layer > *, #coach > *, #tipp > *")); };
    ["layer", "coach", "tipp"].forEach(function (id) { var el = document.getElementById(id); if (el) new MutationObserver(los).observe(el, { childList: true }); });
  })();
  // Hinweise, die von selbst kommen, warten: nichts offen und seit dem letzten Schließen 2,5 s Ruhe –
  // und ohne Frist, sonst ersetzt ein Hinweis nach einer Minute ein offenes Fenster; sonst sieht es aus, als ließe sich ein Fenster nicht wegwischen (Jakob, 25.12.2026)
  function ebeneFrei() { return !$("#layer").innerHTML && !$("#coach").innerHTML && !$("#tipp").innerHTML && Date.now() - (EBENE.zu || 0) > 2500; }
  function ebeneWeg(sofort, schwung) {
    EBENE.zu = Date.now();
    var L = $("#layer"), G = $("#layer-aus"), alt = L.firstElementChild; G.innerHTML = "";
    if (!alt || sofort || !alt.animate || document.hidden) { L.innerHTML = ""; return; }
    var sh = alt.querySelector(".sheet"), ziel = sh || alt, sl = alt.querySelector(".schleier"), y = hoeheJetzt(ziel), h = ziel.offsetHeight, slo = sl ? getComputedStyle(sl).opacity : 1, op = getComputedStyle(ziel).opacity;
    var rollen = [ziel].concat(Array.prototype.slice.call(ziel.querySelectorAll("*"))).filter(function (x) { return x.scrollTop; }).map(function (x) { return [x, x.scrollTop]; });
    G.appendChild(alt); L.innerHTML = ""; alt.setAttribute("inert", ""); alt.setAttribute("aria-hidden", "true"); alt.removeAttribute("role"); alt.removeAttribute("data-a"); if (sh) sh.removeAttribute("role");
    Array.prototype.forEach.call(alt.querySelectorAll("[id]"), function (x) { x.removeAttribute("id"); }); Array.prototype.forEach.call(alt.querySelectorAll("[data-a]"), function (x) { x.removeAttribute("data-a"); });
    rollen.forEach(function (x) { x[0].scrollTop = x[1]; }); stopp(ziel);
    var ms = schwung ? Math.max(140, Math.min(260, (h - y) / schwung)) : 260, gleiten = !ruhig.matches && (sh || alt.classList.contains("cook")); if (!gleiten) ms = 150;
    if (gleiten) lauf(ziel, { transform: "translateY(" + y + "px)" }, { transform: "translateY(" + h + "px)" }, ms, schwung ? KURVE.raus : KURVE.fenster, true); else lauf(ziel, { opacity: op }, { opacity: 0 }, ms, "ease", true);
    if (sl) { stopp(sl); lauf(sl, { opacity: slo }, { opacity: 0 }, ms, "ease", true); }
    if (sh) { EBENE.frisch = 1; setTimeout(function () { EBENE.frisch = 0; }, 0); }
    setTimeout(function () { if (alt.parentNode === G) alt.remove(); }, ms);
  }
  function toast(msg) {
    var ersetzt = document.querySelector(".toast:not(.mitknopf)");
    Array.prototype.forEach.call(document.querySelectorAll(".toast:not(.mitknopf)"), function (x) { x.remove(); }); // Meldungen nicht übereinander stapeln
    var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    var k = document.querySelector(".toast.mitknopf:not(.oben)"); if (k) t.style.marginBottom = k.offsetHeight + 8 + "px"; // „Rückgängig“ bleibt lesbar und antippbar
    toastDa(t, ersetzt); setTimeout(function () { toastWeg(t); }, 2200);
  }
  function copy(text, okMsg) {
    var done = function () { toast(okMsg || "Kopiert"); };
    try {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } catch (e) { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) { /* nichts */ } ta.remove();
  }
  function fmtMin(m) { if (!m) return "–"; return m < 60 ? m + "" : (Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0")); }
  function minUnit(m) { return !m ? "Minuten" : m < 60 ? "Minuten" : "Stunden"; }
  function dateDe(ts) { if (!ts) return "noch nie"; var d = new Date(ts); return d.toLocaleDateString("de-DE", { day: "numeric", month: "long" }) + ", " + d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); }
  function mahlMengen(r, portionen) {
    var f = r.servings ? (portionen || defaultServings(r)) / r.servings : 1, g = {};
    r.ingredients.forEach(function (i) { if (!K.zaehltMit(i)) return; var k = V.schluessel(i), m = K.zutatGramm(i, NW); if (m && !V.istDauer(k, i.aisle)) g[k] = (g[k] || 0) + m * f; });
    return g;
  }
  // Wochenplan reserviert Vorrat (Jakob, 24.12.): alle geplanten, noch nicht gekochten Gerichte ab heute, der Reihe nach
  function planTermine() {
    if (planTermine.l) return planTermine.l; var l = [], heute = tagKey(new Date()), ok = S.meta.planOk || {};
    // Eingekauft, aber nicht im Wochenplan: automatisch reserviert, bis es gekocht ist (Jakob, 24.12.)
    var geplant = {}; if (fnAn("woche")) Object.keys(S.plan).forEach(function (d) { if (d >= heute) (S.plan[d] || []).forEach(function (id) { if (!ok[d + "|" + id]) geplant[id] = 1; }); });
    if (fnAn("vorrat")) (S.meta.mahl || []).forEach(function (m) { var e = S.recipes[m.id]; if (e && !geplant[m.id]) l.push({ id: m.id, d: "0", m: m, r: e.recipe, g: mahlMengen(e.recipe, m.s) }); });
    if (fnAn("vorrat") && fnAn("woche")) Object.keys(S.plan).sort().forEach(function (d) { if (d < heute) return; (S.plan[d] || []).forEach(function (id) {
      var e = S.recipes[id]; if (!e || ok[d + "|" + id]) return; l.push({ id: id, d: d, r: e.recipe, g: mahlMengen(e.recipe, portionenWahl(id) || defaultServings(e.recipe, d)) });
    }); });
    return planTermine.l = l;
  }
  // Was ist für andere geplante Gerichte vergeben? Ist das Rezept selbst geplant, zählen nur die Gerichte davor.
  function reserviert(k, r) { var sum = 0; planTermine().some(function (t) { if (t.r === r) return true; sum += t.g[k] || 0; return false; }); return sum; }
  function planGekocht(id) { // gekocht: heutiger, sonst nächster Termin gilt als erledigt und reserviert nichts mehr
    planTermine.l = null; var t = planTermine().filter(function (x) { return x.id === id; })[0]; S.meta.mahl = (S.meta.mahl || []).filter(function (m) { return m.id !== id; }); if (S.recipes[id]) delete S.recipes[id].kochSpur;
    if (!t) { // nach Mitternacht fertig: der Termin von gestern ist damit erledigt, sonst vermutet die App ihn gleich noch einmal und zieht doppelt ab
      var ok = S.meta.planOk || {}, heute = tagKey(new Date()), g = Object.keys(S.plan).sort().filter(function (d) { return d < heute && S.plan[d].indexOf(id) !== -1 && !ok[d + "|" + id]; }).pop(); if (!g || !fnAn("woche")) return false;
      t = { d: g };
    }
    S.meta.tipp = V.tippMerken(S.meta.tipp, true); var k = t.d + "|" + id; if (!t.m) (S.meta.planOk = S.meta.planOk || {})[k] = 1; planTermine.l = null; save("meta"); return true;
  }
  // Nach „Einkauf abschließen“: Gerichte, deren Zutaten (fast) alle im Wagen waren, sind ohne Wochenplan reserviert
  function mahlEinkauf() {
    if (!fnAn("vorrat")) return 0; var items = shoppingItems(), n = 0; if (!items.some(function (it) { return S.shopping.done[it.key]; })) return 0;
    S.shopping.list.forEach(function (x) {
      var e = S.recipes[x.id]; if (!e) return; var vks = {}, alle = 0, offen = 0, tage = 10; e.recipe.ingredients.forEach(function (i) { if (!i.optional && !i.teilrezept && !i.weg) vks[V.schluessel(i)] = i.aisle || ""; });
      items.forEach(function (it) { if (!(it.vk in vks) || it.have) return; alle++; if (!S.shopping.done[it.key]) offen++; }); if (offen > alle * 0.3) return;
      Object.keys(vks).forEach(function (k) { tage = Math.min(tage, V.haltbar(k, vks[k])); }); // das Frischeste gibt das Tempo vor: 4 bis 10 Tage
      S.meta.mahl = (S.meta.mahl || []).filter(function (m) { return m.id !== x.id; }); S.meta.mahl.push({ id: x.id, s: x.servings, at: Date.now(), bis: Date.now() + Math.max(4, tage) * 864e5 }); n++;
    });
    if (n) { planTermine.l = null; save("meta"); } return n;
  }
  // Kochmodus zu mehr als der Hälfte durchgeblättert, aber nie „Fertig gekocht“: starke Spur
  function kochSpur() {
    if (!UI.cook || !fnAn("vorrat")) return; var id = UI.cook.id, e = S.recipes[id]; if (!e || UI.cook.spur || Date.now() - UI.cook.start < 180000 || UI.cook.step < (cookList(e.recipe).length - 1) * 0.6) return;
    UI.cook.spur = 1; e.kochSpur = Date.now(); save("recipes"); if ((S.plan[tagKey(new Date())] || []).indexOf(id) !== -1) return;
    var m = (S.meta.mahl || []).filter(function (x) { return x.id === id; })[0]; if (!m) (S.meta.mahl = S.meta.mahl || []).push(m = { id: id, s: kochPortionen(id), at: Date.now() }); m.bis = Date.now() + 4 * 36e5; m.koch = 1; save("meta");
  }
  // Tag vorbei, niemand hat „Gekocht“ getippt: Die App entscheidet nach Spuren und danach, wie oft hier sonst getippt wird
  function mahlVorbei(x) {
    var e = S.recipes[x.id]; if (!e) return; var spur = e.kochSpur && (x.koch || tagKey(new Date(e.kochSpur)) === x.d) ? "koch" : e.viewedAt && (x.d ? tagKey(new Date(e.viewedAt)) === x.d : e.viewedAt > x.at + 6e5) ? "offen" : "", v = V.vermutlichGekocht(S.meta.tipp, spur); delete e.kochSpur;
    S.meta.tipp = V.tippMerken(S.meta.tipp, false, v.c); if (!(v.ja || x.sicher) || x.fest) return;
    var r = e.recipe, erg = KA.kochen(S.pantry, r.ingredients, r.servings ? (x.s || defaultServings(r)) / r.servings : 1, NW, Date.now(), { port: x.s || defaultServings(r), standard: K.standardVorrat() }), ab = erg.ab;
    if (erg.namen.length && !Object.keys(ab).length) { V.zurueck(S.pantry, erg.vorher); return; } // nur Gewürze oder Öl getroffen: zu wenig für eine Vermutung
    if (erg.namen.length) { S.meta.vermutet = (S.meta.vermutet || []).filter(function (y) { return y.id !== x.id; }).slice(-2).concat([{ id: x.id, s: x.s, d: x.d || "", at: Date.now(), ab: ab, an: erg.anteil, c: v.c }]); save("pantry"); }
  }
  function mahlPruefen() {
    if (!fnAn("vorrat")) return; var jetzt = Date.now(), heute = tagKey(new Date()), ok = S.meta.planOk || {}, faellig = [];
    if (fnAn("woche")) Object.keys(S.plan).sort().forEach(function (d) { if (d < heute) S.plan[d].forEach(function (id) { if (!ok[d + "|" + id]) { faellig.push({ id: id, d: d }); S.meta.mahl = (S.meta.mahl || []).filter(function (m) { return m.id !== id; }); } }); });
    S.meta.mahl = (S.meta.mahl || []).filter(function (m) { if (!S.recipes[m.id]) return false; if (m.bis > jetzt) return true; faellig.push(m); return false; });
    if (!faellig.length) return; faellig.forEach(mahlVorbei); planTermine.l = null; save("meta"); save("recipes");
  }
  function vermutetKarte() {
    var l = (S.meta.vermutet || []).filter(function (x) { return S.recipes[x.id] && Date.now() - x.at < 3 * 864e5; }); if (!l.length || !fnAn("vorrat")) return "";
    return l.map(function (x) { return '<section class="note info vermutet"><b>Vermutlich gekocht: ' + esc(titleOf(S.recipes[x.id])) + '</b><span>Die Zutaten sind vom Vorrat abgezogen.</span><div class="btnrow"><button class="btn soft" data-a="vermutet-nein" data-id="' + esc(x.id) + '">Nicht gekocht</button><button class="btn soft" data-a="vermutet-ja" data-id="' + esc(x.id) + '">Stimmt</button></div></section>'; }).join("");
  }
  function vermutetWeg(id, war) {
    var x = (S.meta.vermutet || []).filter(function (y) { return y.id === id; })[0]; if (!x) return false; S.meta.vermutet = S.meta.vermutet.filter(function (y) { return y !== x; });
    if (war === "getippt" && Date.now() - x.at > 3 * 864e5) return false; // alte Vermutung, die Karte ist längst weg: Heute wurde neu gekocht, also wird auch abgezogen
    var t = S.meta.tipp; if (war === "getippt" && t) S.meta.tipp = { t: t.t + 1, u: Math.max(0, t.u - x.c), n: t.n };
    if (war === "nein") { // zurücklegen und noch drei Tage reservieren, danach nicht noch einmal vermuten
      if (t) S.meta.tipp = { t: t.t, u: Math.max(0, t.u - x.c), n: t.n };
      Object.keys(x.ab).forEach(function (k) { var e = S.pantry[k]; if (e && e.g != null && x.ab[k]) { e.g = Math.round(V.rest(e, k, Date.now()) + x.ab[k]); e.stand = Date.now(); e.have = true; } }); Object.keys(x.an || {}).forEach(function (k) { var e = S.pantry[k]; if (e && e.ant != null) { e.ant = Math.min(1, e.ant + x.an[k]); e.stufe = e.ant < 0.2 ? "wenig" : "da"; } });
      (S.meta.mahl = S.meta.mahl || []).push({ id: id, s: x.s, at: Date.now(), bis: Date.now() + 3 * 864e5, fest: 1 }); save("pantry");
    }
    planTermine.l = null; save("meta"); return x;
  }
  function standAus(e, k, gramm, res) { var gb = typeof gramm === "function" ? gramm() : gramm, st = V.reicht(e, k, res ? (gb || 0) + res : gb, Date.now()); if (res && !st.da && V.reicht(e, k, gb, Date.now()).da) { st.verplant = true; st.wohlLeer = false; } return st; }
  // „Ramen Nudeln“ im Vorrat, „Ramennudeln“ im Rezept: dieselbe Ware. Verzeichnis je Vorratsstand, wird beim Zeichnen für jede Zutat gefragt
  function vorratGleich(x, k) {
    var m = vorratGleich, n = Object.keys(S.pantry).length; if (m.p !== S.pantry || m.n !== n) { m.p = S.pantry; m.n = n; m.i = Object.create(null); Object.keys(S.pantry).forEach(function (y) { [y].concat(S.pantry[y].name && y !== "dosentomaten" ? S.pantry[y].name : []).forEach(function (t) { var f = KA.form(t)[0]; if (f && (m.i[f] = m.i[f] || []).indexOf(y) === -1) m.i[f].push(y); }); }); }
    if (!m.i[KA.form(k)[0]] && !(x && x.name && m.i[KA.form(x.name)[0]])) return null; var z = KA.finden(S.pantry, x, true); return z && z !== k && S.pantry[z] ? z : null;
  }
  // Ist eine Zutat da – und reicht sie? x = Zutat aus einem Rezept oder Schlüssel; gramm = benötigte Menge (null = unbekannt); res = für andere Gerichte reserviert
  function vorratStand(x, gramm, res) {
    var k = V.schluessel(x), e = S.pantry[k];
    var g0 = (S.shopping.gekauft || {}); if (vorratStand.einkauf && k in g0) e = g0[k]; // während des Einkaufs zählt der Stand davor, sonst springt die Liste
    if (e && V.stufe(e, k, Date.now()) !== "leer") return standAus(e, k, gramm, res); var gl = vorratGleich(x, k), ge = gl && (vorratStand.einkauf && gl in g0 ? g0[gl] : S.pantry[gl]); if (ge && !(e && e.bestaetigt === 0 && e.at > (ge.at || 0))) return standAus(ge, gl, gramm, res); if (e) return standAus(e, k, gramm, res); // andere Schreibweise derselben Ware
    var std = K.standardVorrat()[k];
    return { da: std ? !!std.have : /^(wasser|eiswürfel|nudelwasser)$/.test(k), wohlLeer: false };
  }
  // Bedarf aus einem Vorratsfach wie auf der Einkaufsliste: mehrere Zeilen zusammen, „etwas“ zählt nicht mit, Unumrechenbares = unbekannt
  function bedarfAus(r, f, vk) {
    var je = {}, sum = 0; r.ingredients.forEach(function (i) {
      if (!K.zaehltMit(i) || V.schluessel(i) !== vk) return; var k = K.einkaufsSchluessel(i), g = i.qty == null ? 0 : K.zutatGramm(i, NW);
      if (!(k in je)) je[k] = 0; je[k] = g == null || je[k] == null ? null : je[k] + g * f;
    });
    Object.keys(je).forEach(function (k) { sum = sum == null || !je[k] ? null : sum + je[k]; }); return sum;
  }
  function zutatDa(i, r, f, res) { // Optionales braucht nur seine eigene Menge
    var vk = V.schluessel(i); return vorratStand(i, function () { if (K.zaehltMit(i)) return bedarfAus(r, f, vk); var g = K.zutatGramm(i, NW); return g == null ? null : g * f; }, res).da;
  }
  function haveKey(i, faktor, r) { return zutatDa(i, r, faktor || 1, reserviert(V.schluessel(i), r)); }
  function fehltAus(r, da) { // jede Zutat einmal, auch wenn sie zweimal im Rezept steht
    var ein = {}, need = r.ingredients.filter(function (i) { var k = K.einkaufsSchluessel(i); return K.zaehltMit(i) && !ein[k] && (ein[k] = 1); }), miss = need.filter(function (i) { return !da(i); });
    return { missing: miss.length, total: need.length, names: miss.map(function (i) { return i.name; }) };
  }
  // Wie viele Zutaten fehlen dir für ein Rezept? (Grundvorrat und eigener Vorrat zählen als vorhanden, wenn die Menge wohl reicht)
  function missingOf(r, portionen) {
    var f = r.servings ? (portionen || defaultServings(r)) / r.servings : 1; return fehltAus(r, function (i) { return haveKey(i, f, r); });
  }
  // Großes Zutaten-Verzeichnis (24.12.): eigene Datei, wird nach dem Start im Hintergrund geladen; ohne sie läuft alles wie bisher
  function weltLaden() { fetch("zutaten-welt.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { lebensmittelNamen.l = null; if (K.weltSetzen(j, NW) && UI.detail && !$("#layer").innerHTML) render(); }).catch(function () { /* offline beim ersten Mal: nächster Start */ }); }
  function greeting() {
    var h = new Date().getHours(), n = S.prefs.name ? ", " + S.prefs.name : "";
    return (h < 11 ? "Guten Morgen" : h < 17 ? "Hallo" : "Guten Abend") + n;
  }
  // Titel als HTML: nur sehr lange Wörter („Süßkartoffelkichererbsencurry“) darf der Browser mit Trennstrich teilen
  function titelHtml(e) { return esc(titleOf(e)).replace(/[a-zäöüß]{17,}/gi, '<span class="lw" lang="de">$&</span>'); }
  var UNIT_TEXT = { "Stk": "", "Pck": "Pck.", "Msp": "Msp.", "Messlöffel": "Messl." };
  // Mehrzahl bei Stück-Einheiten: „2 Zehen“, „3 Scheiben“, „2 Dosen“ (12.12.2026)
  // „1.000“, „1,5“, „1/2“, „1½“, „200 g“ → Zahl; alles andere null, nie geraten
  function zahlLesen(t, komma) { // komma: Feld in kg oder l, dort ist „1.250“ eins Komma zwei fünf
    t = String(t).trim().replace(/\s*(?:g|ml|gramm|milliliter|stück|stk\.?)$/i, ""); var B = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 }, m;
    if (!komma && /^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/.test(t)) return parseFloat(t.replace(/\./g, "").replace(",", ".")); if (/^\d*[.,]?\d+$/.test(t)) return parseFloat(t.replace(",", "."));
    if ((m = t.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/)) && +m[3]) return (+m[1] || 0) + m[2] / m[3]; if ((m = t.match(/^(\d*)\s*([½¼¾⅓⅔])$/))) return (+m[1] || 0) + B[m[2]]; return null;
  }
  function unitText(u, q) { if (q != null && q > 1 && K.EINHEIT_MEHRZAHL[u]) return K.EINHEIT_MEHRZAHL[u]; return Object.prototype.hasOwnProperty.call(UNIT_TEXT, u) ? UNIT_TEXT[u] : (u || ""); }
  function ohneOk(r, liste) { return !(liste || []).some(function (w) { return K.enthaeltZutat(r, w); }); }
  // Nichts Unpassendes erkannt, aber eine Zutat ist unklar („Brühe“): nachfragen statt „passt nicht“ behaupten (27.12.2026)
  function nurUnsicher(r) { var d = S.prefs.diet, ev = r.dietEvidence || {}; return !!(r.dietUnsicher || []).length && !ev.meat && !(d !== "pescetarisch" && ev.fish) && !(d === "vegan" && (ev.dairy || ev.egg || ev.honey)); }
  function dietOk(r) {
    if (!ohneOk(r, S.prefs.ohne)) return false;
    var d = S.prefs.diet;
    if (r.ernaehrungBewusst) return true; // bewusst trotz Ernährung gespeichert (Pop-up beim Import)
    if (!(r.ingredients || []).length) return true; // keine Zutaten erkannt (z. B. „Link in Bio“): Ernährung unbekannt, nicht ausblenden
    if (d === "vegan") return (r.diet || []).indexOf("vegan") !== -1;
    if (d === "vegetarisch") return (r.diet || []).indexOf("vegetarisch") !== -1;
    if (d === "pescetarisch") return (r.diet || []).indexOf("vegetarisch") !== -1 || (r.diet || []).indexOf("pescetarisch") !== -1;
    return true;
  }
  // Warum ein Rezept wegen der Einstellungen ausgeblendet ist ("" = nicht ausgeblendet)
  function ausblendGrund(r) {
    var w = (S.prefs.ohne || []).filter(function (x) { return K.enthaeltZutat(r, x); });
    if (w.length) return "enthält " + w.join(", ") + " (Zutaten, die du nie willst)";
    if (!dietOk(r) && nurUnsicher(r)) return "unklar, ob " + S.prefs.diet + ": " + r.dietUnsicher.join(", ");
    if (!dietOk(r)) return "nicht " + S.prefs.diet + " (deine Ernährung)";
    return "";
  }
  // Startseite und Kategorien: ausgeblendete Rezepte nie stillschweigend weglassen
  function sichtbare(all) { return UI.alleZeigen ? all : all.filter(function (e) { return dietOk(e.recipe); }); }
  function ausblendHinweis(all, zahl) {
    var n = zahl != null ? zahl : all.filter(function (e) { return !dietOk(e.recipe); }).length;
    if (!n && (!UI.alleZeigen || zahl != null)) return "";
    var grund = [S.prefs.diet !== "alles" ? S.prefs.diet : "", S.prefs.ohne.length ? "ohne " + S.prefs.ohne.join(", ") : ""].filter(Boolean).join(" · ");
    return '<p class="foot">' + (UI.alleZeigen ? 'Alle Rezepte werden gezeigt, auch die ' + n + ' ausgeblendeten (' + esc(grund) + '). <button class="btn ghost" style="width:auto;display:inline;padding:0;min-height:0" data-a="ausgeblendet-zeigen">Wieder ausblenden</button>'
      : n + (n === 1 ? ' Rezept ist' : ' Rezepte sind') + ' ausgeblendet (' + esc(grund) + '). <button class="btn ghost" style="width:auto;display:inline;padding:0;min-height:0" data-a="ausgeblendet-zeigen">Trotzdem zeigen</button> · Ändern unter „Ich & Haushalt“.') + '</p>';
  }
  // Neues Rezept passt nicht zur Ernährung: nachfragen, ob es trotzdem in die Kombüse soll (Jakob, 06.11.)
  function ernaehrungFragen(id) {
    var e = S.recipes[id]; if (!e || e.example || !nichtDiaetName() || passtZurDiaet(e.recipe)) return false;
    var ev = e.recipe.dietEvidence || {}, wo = [ev.meat, ev.fish, ev.dairy, ev.egg, ev.honey].filter(Boolean).join(", "), offen = nurUnsicher(e.recipe) ? e.recipe.dietUnsicher.join(", ") : "";
    sheet('<h2>' + (offen ? 'Vielleicht nicht ' + esc(S.prefs.diet) : esc(nichtDiaetName())) + '</h2><p>„' + esc(titleOf(e)) + '“ ' + (offen ? 'passt vielleicht nicht zu deiner Ernährung (' + esc(S.prefs.diet) + '). Unklar ist: ' + esc(offen) : 'passt nicht zu deiner Ernährung (' + esc(S.prefs.diet) + ')' + (wo ? ' – erkannt: ' + esc(wo) : '')) + '.</p>' +
      '<p class="small muted">Gespeichert erscheint es überall wie die anderen Rezepte und zusätzlich unter „' + esc(nichtDiaetName()) + '“ in der Suche.</p>' +
      '<div class="btnrow"><button class="btn soft" data-a="ernaehrung-nein" data-id="' + id + '">Nicht speichern</button><button class="btn" data-a="ernaehrung-ja" data-id="' + id + '">Trotzdem speichern</button></div>');
    return true;
  }
  // Fenster „Alle Nährwerte“ (Runde 2 Nr. 4 A). Bezugswerte: LMIV (VO (EU) 1169/2011) Anhang XIII –
  // Teil A Vitamine/Mineralstoffe (NRV), Teil B Referenzmengen für Energie und Makronährstoffe (Erwachsene).
  var NW_ALLE = [["Energie und Makronährstoffe", [["kcal", "Energie", "kcal", 2000], ["protein", "Eiweiß", "g", 50], ["carbs", "Kohlenhydrate", "g", 260], ["sugar", "davon Zucker", "g", 90], ["fat", "Fett", "g", 70], ["satFat", "davon gesättigte Fettsäuren", "g", 20], ["omega3", "Omega-3-Fettsäuren", "g", null], ["fiber", "Ballaststoffe", "g", null], ["salt", "Salz", "g", 6]]],
    ["Mineralstoffe", [["iron", "Eisen", "mg", 14], ["calcium", "Calcium", "mg", 800], ["magnesium", "Magnesium", "mg", 375], ["zinc", "Zink", "mg", 10], ["potassium", "Kalium", "mg", 2000], ["iodine", "Jod", "µg", 150]]],
    ["Vitamine", [["vitB2", "Vitamin B2", "mg", 1.4], ["vitB12", "Vitamin B12", "µg", 2.5], ["vitC", "Vitamin C", "mg", 80], ["vitD", "Vitamin D", "µg", 5], ["folate", "Folat", "µg", 200]]]];
  function alleNaehrwerteSheet(id) {
    var e = S.recipes[id], n = e && e.recipe.nutrition; if (!n) return;
    var v = n.values, per = n.perServing ? "je " + (n.perUnit === "Stück" ? "Stück" : "Portion") : "für das ganze Rezept";
    var zahl = function (x, u) { return x == null ? "–" : String(u === "kcal" || x >= 100 ? Math.round(x) : x >= 10 ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100).replace(".", ",") + " " + u; };
    sheet('<h2>Alle Nährwerte</h2><p class="small muted">' + esc(titleOf(e)) + ' · ' + per + '</p>' + NW_ALLE.map(function (g) {
      return '<section class="sec"><div class="sec-head"><h2>' + g[0] + '</h2></div><div class="group">' + g[1].map(function (x) {
        var w = v[x[0]], pz = x[3] && w != null && n.perServing ? Math.round(w / x[3] * 100) + " %" : "";
        return '<div class="row"><span class="main"><span class="title">' + x[1] + '</span></span><span class="num">' + zahl(w, x[2]) + (pz ? ' <span class="muted small">· ' + pz + '</span>' : '') + '</span></div>';
      }).join("") + '</div></section>'; }).join("") +
      '<p class="small muted">% = Anteil am Tagesbezugswert für Erwachsene nach der EU-Lebensmittelinformationsverordnung (LMIV, Anhang XIII). Werte aus dem Bundeslebensmittelschlüssel 4.0 (Max Rubner-Institut); Zutaten ohne Nährwert fehlen in der Summe.' + (n.reliable ? '' : ' Dieses Rezept ist nur teilweise berechnet.') + '</p>' +
      '<div class="btnrow"><button class="btn" data-a="close-sheet">Fertig</button></div>');
  }
  // Bereich „Nicht gespeichert“ (Jakob, Runde 2 Nr. 1 C): 30 Tage aufheben, dann löschen
  function verworfene() { return Object.keys(S.recipes).map(function (k) { return S.recipes[k]; }).filter(function (e) { return e.verworfen; }).sort(function (a, b) { return b.verworfen - a.verworfen; }); }
  function verworfenAufraeumen() { var grenze = Date.now() - 30 * 864e5, n = 0; verworfene().forEach(function (e) { if (e.verworfen < grenze) { delete S.recipes[e.id]; n++; } }); if (n) save("recipes"); }
  function verworfenSheet() {
    var v = verworfene();
    sheet('<h2>Nicht gespeichert</h2><p class="small muted">Rezepte, bei denen du „Nicht speichern“ gewählt hast. Sie bleiben 30 Tage hier und werden dann gelöscht.</p>' +
      (v.length ? '<div class="group">' + v.map(function (e) { var tage = Math.max(0, 30 - Math.floor((Date.now() - e.verworfen) / 864e5));
        return '<div class="row"><span class="main"><span class="title">' + titelHtml(e) + '</span><span class="sub">noch ' + tage + (tage === 1 ? ' Tag' : ' Tage') + '</span></span>' +
          '<button class="btn soft" style="width:auto" data-a="verworfen-doch" data-id="' + esc(e.id) + '" data-keep="1">Doch speichern</button>' +
          '<button class="ibtn" data-a="verworfen-weg" data-id="' + esc(e.id) + '" data-keep="1" aria-label="' + esc(titleOf(e)) + ' endgültig löschen">' + ic("x") + '</button></div>'; }).join("") + '</div>'
        : '<p class="muted">Gerade nichts.</p>') + '<div class="btnrow"><button class="btn" data-a="close-sheet">Fertig</button></div>');
  }
  // Nach dem Speichern sagen, wenn das neue Rezept ausgeblendet wird
  function gespeichertText(id, basis) {
    var e = S.recipes[id], g = e ? ausblendGrund(e.recipe) : "";
    return g && !UI.alleZeigen ? basis + " – auf Startseite und in Kategorien ausgeblendet: " + g : basis;
  }
  function defaultServings(r, d) { // d = Tag im Wochenplan, sonst der nächste geplante oder heute
    if (!r.servings) return haushaltPortionen(esserVon(r, d));
    if (r.servingsUnit === "Stück" || r.servingsUnit === "Scheiben" || r.servingsBasis === "Einzelportion") return r.servings;
    return haushaltPortionen(esserVon(r, d));
  }
