  // ------------------------------------------------------------------ Nährwerte ergänzen (Datenbank oder eigene Angabe)
  var NW_FORM = [["kcal", "Energie", "kcal"], ["fat", "Fett", "g"], ["satFat", "davon gesättigte Fettsäuren", "g"], ["carbs", "Kohlenhydrate", "g"], ["sugar", "davon Zucker", "g"], ["fiber", "Ballaststoffe", "g"], ["protein", "Eiweiß", "g"], ["salt", "Salz", "g"]];
  var STUECK_UNITS = { "": 1, Stk: 1, Stange: 1, Scheibe: 1, Pck: 1, "Würfel": 1 };
  function r1(v) { return fmtG(Math.round((v || 0) * 10) / 10); }
  function nwZahl(x) { x = String(x == null ? "" : x).trim().replace(",", "."); return x === "" || isNaN(+x) ? null : +x; }
  function nwLesen() {
    var f = UI.nw; if (!f) return;
    NW_FORM.forEach(function (r) { var el = $("#nw-" + r[0]); if (el) f.werte[r[0]] = el.value; });
    ["stk", "quelle", "notiz", "such"].forEach(function (k) { var el = $("#nw-" + k); if (el) f[k] = el.value; });
  }
  function nwSheet() {
    coachMerken("naehrwert");
    var f = UI.nw, stkNoetig = f.grund === "stueck" || STUECK_UNITS[f.unit] === 1;
    var stkFeld = stkNoetig ? '<div class="field"><label for="nw-stk">Gewicht pro Stück in g' + (f.grund === "stueck" ? "" : " (für Angaben in Stück)") + '</label><input class="input" id="nw-stk" inputmode="decimal" placeholder="z. B. 60" value="' + esc(f.stk || "") + '"></div>' : "";
    var tabs = f.grund === "stueck" ? "" : '<div class="seg" role="group" aria-label="Woher die Werte kommen">' + [["db", "Aus der Datenbank"], ["eigen", "Selbst eintragen"]].map(function (x) { return '<button data-a="nw-tab" data-t="' + x[0] + '" aria-pressed="' + (f.tab === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div>';
    var body = "";
    if (f.grund === "stueck") {
      body = '<p class="small">Die App kennt „' + esc(f.name) + '“ (' + esc(f.bls || "BLS") + '), weiß aber nicht, wie viel ein Stück wiegt. Wiege eines oder nimm die Angabe von der Verpackung.</p>' + stkFeld +
        '<button class="btn accent" data-a="nw-stk-save">Speichern</button>';
    } else if (f.tab === "db") {
      var sug = BLS_SUCHE ? K.zuordnungsVorschlaege(f.such || f.name, BLS_SUCHE, 8) : [];
      UI.sug = sug;
      body = '<p class="small muted">Bundeslebensmittelschlüssel 4.0 (Max Rubner-Institut), Werte je 100 g. Tipp: mit dem Oberbegriff suchen (z. B. „Riegel“ statt Markenname).</p>' + stkFeld +
        '<div class="field"><label for="nw-such">Suchen</label><input class="input" id="nw-such" value="' + esc(f.such || f.name) + '" autocomplete="off"></div>' +
        (BLS_SUCHE ? (sug.length ? '<div class="group">' + sug.map(function (x, k) {
          return '<button class="row" data-a="nw-pick" data-n="' + k + '"><span class="main"><span>' + esc(x.name) + '</span><span class="sub num">' + Math.round(x.kcal || 0) + ' kcal · ' + r1(x.entry.n.protein) + ' g Eiweiß · ' + r1(x.entry.n.carbs) + ' g Kohlenh. · ' + r1(x.entry.n.fat) + ' g Fett</span></span>' + ic("chev", "chev") + '</button>';
        }).join("") + '</div>' : '<div class="note">Nichts gefunden. Versuche ein allgemeineres Wort (z. B. „Joghurt“ statt Markenname) oder trage die Werte selbst ein.</div>') : '<p class="small muted">Datenbank wird geladen …</p>') +
        offBereich(f);
    } else {
      var P = f.pruefung;
      body = '<p class="small">Werte <b>je 100 g</b>. Es muss nicht genau dein Produkt sein: typische Werte für das Lebensmittel reichen (z. B. von irgendeiner Packung „Proteinriegel“).</p>' +
        '<div class="field"><label for="nw-notiz">Oberbegriff des Lebensmittels</label><input class="input" id="nw-notiz" value="' + esc(f.notiz || "") + '" maxlength="60" placeholder="z. B. Proteinriegel, Haferdrink, Skyr"></div>' + stkFeld +
        '<div class="group" style="padding:10px 12px;display:grid;gap:8px">' + NW_FORM.map(function (r) {
          var sub = /^davon/.test(r[1]);
          return '<div class="field" style="grid-template-columns:1fr 110px;align-items:center' + (sub ? ';padding-left:14px' : '') + '"><label for="nw-' + r[0] + '">' + r[1] + (r[0] === "kcal" ? " *" : "") + '</label><input class="input num" id="nw-' + r[0] + '" inputmode="decimal" placeholder="' + r[2] + '" value="' + esc(f.werte[r[0]] == null ? "" : f.werte[r[0]]) + '"></div>';
        }).join("") + '</div>' +
        '<div class="field"><label for="nw-quelle">Woher stammen die Werte?</label><select class="input" id="nw-quelle">' + ["Typische Werte (Oberbegriff)", "Verpackung", "Website des Herstellers", "Andere Quelle"].map(function (q) { return '<option' + (f.quelle === q ? " selected" : "") + '>' + q + '</option>'; }).join("") + '</select></div>' +
        (P && P.fehler.length ? '<div class="note" style="border-left:4px solid var(--danger)"><b>Bitte korrigieren</b>' + P.fehler.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join("") + '</div>' : '') +
        (P && P.hinweise.length ? '<div class="note"><b>Bitte kurz prüfen</b>' + P.hinweise.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join("") + '</div>' : '') +
        (P && P.kcalAusKj ? '<button class="btn soft" data-a="nw-kj">In kcal umrechnen (' + P.kcalAusKj + ' kcal)</button>' : '') +
        (P && P.ok && P.hinweise.length ? '<button class="btn accent" data-a="nw-save" data-ok="1">Werte stimmen – speichern</button>' : '<button class="btn accent" data-a="nw-save">Prüfen und speichern</button>');
    }
    sheet('<h2>Nährwerte für „' + esc(f.name) + '“</h2>' + tabs + body +
      '<p class="small muted">Gilt ab jetzt für alle Rezepte mit dieser Zutat. Eigene Angaben prüft die App mit festen Regeln (Energie aus Nährstoffen nach EU-Lebensmittelinformations-Verordnung, EU-Toleranzen, Vergleich mit dem BLS); Jakob prüft sie zusätzlich, wenn du dein Gelerntes schickst.</p>' +
      '<button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  // Open Food Facts: nur auf Knopfdruck, nur in Deutschland verkaufte Produkte, BLS hat Vorrang
  var OFF_URL = "https://de.openfoodfacts.org/cgi/search.pl";
  function offBereich(f) {
    var o = f.off;
    var kopf = '<p class="small" style="margin-top:14px"><b>Nicht dabei?</b> Produkte aus deutschen Supermärkten in <a href="https://de.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> suchen (offene, von Freiwilligen gepflegte Datenbank).</p>';
    if (!o) return kopf + '<button class="btn soft" data-a="off-suche">In Open Food Facts suchen</button><p class="small muted">Dabei wird nur der Suchbegriff an Open Food Facts (Frankreich) geschickt.</p>';
    if (o.laden) return kopf + '<p class="small muted">Suche läuft …</p>';
    if (o.fehler) return kopf + '<div class="note">' + esc(o.fehler) + '</div><button class="btn soft" data-a="off-suche">Noch einmal versuchen</button>';
    return kopf + (o.treffer.length ? '<div class="group">' + o.treffer.map(function (x, k) {
      return '<button class="row" data-a="off-pick" data-n="' + k + '"><span class="main"><span>' + esc(x.name) + (x.marke ? ' <span class="muted">· ' + esc(x.marke) + '</span>' : '') + '</span><span class="sub num">' + Math.round(x.n.kcal) + ' kcal · ' + r1(x.n.protein) + ' g Eiweiß · ' + r1(x.n.carbs) + ' g Kohlenh. · ' + r1(x.n.fat) + ' g Fett je 100 g</span></span>' + ic("chev", "chev") + '</button>';
    }).join("") + '</div>' : '<div class="note">Keine Produkte mit vollständigen Nährwerten gefunden. Trage typische Werte selbst ein.</div>') +
      '<p class="small muted">Enthält Daten von Open Food Facts, verfügbar unter der <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">Open Database License</a>. Angaben der Hersteller bzw. Freiwilligen, ohne Gewähr; die App prüft sie wie eigene Angaben.</p>';
  }
  function offSuche() {
    var f = UI.nw; nwLesen();
    var q = (f.such || f.name || "").trim(); if (!q) return;
    f.off = { laden: true }; nwSheet();
    var url = OFF_URL + "?search_terms=" + encodeURIComponent(q) + "&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,product_name_de,brands,nutriments,countries_tags";
    var ctl = window.AbortController ? new AbortController() : null; var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
    fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      clearTimeout(tm);
      var zahl = function (x) { return x == null || x === "" || isNaN(+x) ? null : +x; };
      f.off = { treffer: (j.products || []).filter(function (pr) { return (pr.countries_tags || []).indexOf("en:germany") !== -1; }).map(function (pr) {
        var nu = pr.nutriments || {};
        var n = { kcal: zahl(nu["energy-kcal_100g"]), fat: zahl(nu.fat_100g), satFat: zahl(nu["saturated-fat_100g"]), carbs: zahl(nu.carbohydrates_100g), sugar: zahl(nu.sugars_100g), fiber: zahl(nu.fiber_100g), protein: zahl(nu.proteins_100g), salt: zahl(nu.salt_100g) };
        return { code: String(pr.code || ""), name: (pr.product_name_de || pr.product_name || "").trim(), marke: String(pr.brands || "").split(",")[0].trim(), n: n };
      }).filter(function (x) { return x.name && x.n.kcal != null && x.n.fat != null && x.n.carbs != null && x.n.protein != null && K.pruefeNaehrwerte(x.n, {}).ok; }).slice(0, 8) };
      if (UI.nw === f) nwSheet();
    }, function () { clearTimeout(tm); f.off = { fehler: "Open Food Facts ist gerade nicht erreichbar (offline oder zu viele Anfragen). Bitte später noch einmal versuchen." }; if (UI.nw === f) nwSheet(); });
  }
  function nwStart(d) {
    UI.nw = { key: d.key, name: d.name, unit: d.unit || "", grund: d.grund || "unbekannt", rid: d.id || "", tab: "db", werte: {}, quelle: "Typische Werte (Oberbegriff)", such: "" };
    if (UI.nw.grund === "stueck") { var e = Z()[d.key] || (K.findNutrientEntry(d.key, NW.zutaten || NW) || {}).entry; UI.nw.entry = e; UI.nw.bls = e && e.name; }
    nwSheet();
    if (!BLS_SUCHE) fetch("bls-suche.json").then(function (r) { return r.json(); }).then(function (j) { BLS_SUCHE = j; if (UI.nw && UI.nw.tab === "db" && $("#layer .sheet")) { nwLesen(); nwSheet(); } }, function () { /* offline: selbst eintragen geht */ });
  }
  function nwNeuRechnen(key) {
    var z = Z();
    Object.keys(S.recipes).forEach(function (k) { var rr = S.recipes[k].recipe; if (rr.ingredients.some(function (i) { return i.key === key; })) K.berechneNaehrwerte(rr, NW, null, { zuordnungen: z }); });
    save("recipes");
  }
  function nwFertig(entry, msg) {
    var f = UI.nw;
    entry.zutat = f.name; entry.at = Date.now();
    S.zuord[f.key] = entry; save("zuord");
    if (S.lernen && S.lernen.unbekannt) { delete S.lernen.unbekannt[String(f.name).toLowerCase()]; save("lernen"); }
    nwNeuRechnen(f.key);
    UI.nw = null; closeSheet(); render();
    toast(msg || "Gespeichert – gilt für alle Rezepte mit „" + f.name + "“");
  }
  function nwStkPruefen() {
    var f = UI.nw, need = f.grund === "stueck" || STUECK_UNITS[f.unit] === 1, v = nwZahl(f.stk);
    if (!need) return { ok: true, v: null };
    if (v == null || v < 0.5 || v > 3000) { toast("Bitte das Gewicht pro Stück in Gramm eintragen (0,5 bis 3000 g)"); return { ok: false }; }
    return { ok: true, v: v };
  }
