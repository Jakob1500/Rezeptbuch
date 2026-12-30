  // ------------------------------------------------------------------ Zubereitung auf Deutsch: Bergamot (Mozilla, Open Source)
  // Übersetzt komplett auf dem iPhone. Übersetzer und Sprachmodell liegen unter bergamot/ auf derselben Adresse
  // wie die App und werden beim ersten fremdsprachigen Rezept einmalig geladen, danach offline aus dem Speicher.
  var LANG_NAME = { en: "Englisch", nl: "Niederländisch", fr: "Französisch", es: "Spanisch" };
  var UEB_SPRACHEN = { en: 1, nl: 1, fr: 1, es: 1 }; // Englisch → Deutsch direkt; die anderen über Englisch (z. B. nl→en→de, das Modell wird erst beim ersten Rezept dieser Sprache geladen)
  var UEB = { laden: null, laeuft: false, fertig: 0, gesamt: 0, versucht: {} };
  // Sprachen ohne Übersetzer: ehrlich beim Namen nennen statt durch das englische Modell schicken
  var FREMD_NAME = { it: "Italienisch", pl: "Polnisch", tr: "Türkisch" };
  function fremdName(r, text) { return FREMD_NAME[r.fremd] || K.fremdSprache(r.steps.concat(r.ingredients.map(function (i) { return i.raw || i.name; }), text || "").join(" ")); }
  function titleForeign(r, e) { return !!(r && !FREMD_NAME[r.fremd] && !r.titleTranslated && !(e && e.userTitle) && K.isEnglishTitle(r.title)); }
  function foreignLang(r, e) {
    var l = K.detectLang(r);
    if (r.steps.length && !r.stepsTranslated && LANG_NAME[l]) return l;
    return titleForeign(r, e) ? "en" : "";
  }
  function englishEntries() { return entries().filter(function (e) { return !!foreignLang(e.recipe, e); }); }
  function uebersetzbar() { return englishEntries().filter(function (e) { return UEB_SPRACHEN[foreignLang(e.recipe, e)]; }); }
  function uebersetzerLaden() {
    if (UEB.laden) return UEB.laden;
    UEB.laden = import("./bergamot/translator.js").then(function (m) {
      var tr = new m.BatchTranslator({ registryUrl: "bergamot/registry.json", workers: 1, batchSize: 4, downloadTimeout: 300000 });
      tr.onerror = function (err) { try { console.warn("Übersetzer:", err); } catch (x) { /* egal */ } }; // nicht in die Optionen: die gehen an den Worker
      return tr;
    });
    UEB.laden.catch(function () { UEB.laden = null; });
    return UEB.laden;
  }
  function uebersetze(tr, lang, text) {
    // kleine Vorbereitung, die dem Modell hilft ("Rinse + drain" -> "Rinse and drain", Szene-Wörter ausschreiben)
    var vor = K.vorUebersetzung ? K.vorUebersetzung(text, lang) : String(text);
    return tr.translate({ from: lang, to: "de", text: vor, html: false, qualityScores: false }).then(function (res) { return res && res.target && res.target.text ? res.target.text : text; });
  }
  // Niederländisch: selbst über Englisch gehen (nl→en, dann der englische Weg mit Vorbereitung und Glossar), damit alle
  // Korrekturen für englische Rezepte greifen. Ergebnis { de, en } – en dient dem Glossar im Kern als „Original“.
  function uebersetzeZwei(tr, lang, text) {
    if (lang === "en") return uebersetze(tr, lang, text).then(function (de) { return { de: de, en: "" }; });
    var vor = K.vorUebersetzung ? K.vorUebersetzung(text, lang) : String(text);
    var fertig = lang !== "nl" && window.RomanischKern ? RomanischKern.schonEnglisch(vor, lang) : "";
    return (fertig ? Promise.resolve({ target: { text: fertig } }) : tr.translate({ from: lang, to: "en", text: vor, html: false, qualityScores: false })).then(function (res) {
      var en = res && res.target && res.target.text ? res.target.text : "";
      if (!en) return { de: text, en: "" };
      if (lang === "nl") en = K.nlEnKorrektur(text, en);
      return uebersetze(tr, "en", en).then(function (de) { return { de: de, en: en }; });
    });
  }
  // Wächter (Jakob, 24.12.): Fehlt eine Zutat des Rezepts im deutschen Satz, wird er mit einem sicheren Platzhalter neu übersetzt. Klappt auch das nicht, steht das Original dabei.
  // Schiedsrichter davor: Klingt ein Satz nicht nach Rezept, übersetzt die App ihn in fünf sinngleichen Fassungen und nimmt die, die am besten nach Küche klingt.
  var MODELL_LADEN = null;
  function modellLaden() { return MODELL_LADEN = MODELL_LADEN || fetch("kuechen-modell.json").then(function (a) { if (!a.ok) throw 0; return a.json(); }).then(function (d) { K.modellSetzen(d, NW); }).catch(function () { MODELL_LADEN = null; }); }
  function schiedsrichter(tr, lang, r, original, x) {
    return modellLaden().then(function () {
      var en = x.en || original, erste = K.nachUebersetzung(en, x.de); if (!K.uebVerdacht(erste, r).length) return x;
      return Promise.all(K.uebVarianten(en).map(function (v, k) { return uebersetze(tr, "en", v).then(function (de) { return K.nachUebersetzung(en, K.uebVarianteZurueck(de, k)); }); })).then(function (l) { return { de: K.uebWaehlen(erste, l, r), en: x.en }; });
    }).catch(function () { return x; });
  }
  function waechter(tr, lang, r, original, x) {
    var fertig = function (y) { return K.nachUebersetzung ? K.nachUebersetzung(y.en || original, y.de) : y.de; }, fehlt = K.uebPruefen(r, original, fertig(x)); if (!fehlt.length) { x.zweifel = K.uebFremd(fertig(x)); return x; }
    var p = K.uebPlatzhalter(original, fehlt, lang); x.zweifel = true; if (!p) return x;
    return uebersetzeZwei(tr, lang, p.text).then(function (y) { var de = K.uebEinsetzen(K.nachUebersetzung ? K.nachUebersetzung(y.en || p.text, y.de) : y.de, p.karten); if (!de || K.uebPruefen(r, original, de).length) return x; return { de: de, en: x.en, zweifel: K.uebFremd(de) }; }, function () { return x; });
  }
  function nochFremd(schritte, lang) { var t = schritte.join(" ").replace(/##/g, " "); return t.split(/\s+/).length >= 6 && K.langOfText(t) === lang; }
  // Rezepte, die fälschlich als übersetzt gelten, aber noch englische Schritte haben, wieder freigeben
  function uebersetzungHeilen() {
    var n = 0; entries().forEach(function (e) { var r = e.recipe; if (!r.stepsTranslated || !r.stepsOriginal || !nochFremd(r.steps, K.langOfText(r.stepsOriginal.join(" "))) || K.langOfText(r.stepsOriginal.join(" ")) === "?") return; r.steps = r.stepsOriginal; delete r.stepsOriginal; r.stepsTranslated = false; delete r.uebZweifel; r.lang = K.langOfText(r.steps.join(" ")); n++; });
    if (n) save("recipes"); return n;
  }
  function uebersetzerNeu(tr) { try { tr.delete(); } catch (x) { /* egal */ } UEB.laden = null; return uebersetzerLaden(); }
  function uebProtokoll(e, neustart, err) {
    if (!TESTPROTOKOLL) return; var p = (S.protokoll || []).filter(function (x) { return x.ergebnis.some(function (y) { return y.id === e.id; }); }).pop(); if (!p) return;
    p.uebersetzung = { ok: !err, neustart: !!neustart, fehler: err ? String(err.message || err).slice(0, 200) : null, titel: titleOf(e), schritte: e.recipe.steps.slice(), zweifel: e.recipe.uebZweifel || [] }; save("protokoll");
  }
  function uebersetzeRezept(tr, e) {
    var r = e.recipe, lang = foreignLang(r, e) || "en";
    var titel = titleForeign(r, e) ? r.title : (!r.titleTranslated && r.titleOriginal && !/[äöüß]/i.test(titleOf(e)) && K.isEnglishTitle(r.titleOriginal) ? r.titleOriginal : "");
    if (lang !== "en" && !titel && !r.titleTranslated && !e.userTitle && r.title && !/[äöüß]/i.test(r.title) && !r.titleFromIngredients && /\s/.test(r.title.trim())) titel = r.title; // ein Wort („Zuurkoolsoep“) bleibt: das kleine Modell lässt dort Teile weg // niederländischer Titel (aus Zutaten gebaute Titel sind schon deutsch)
    var steps = r.stepsTranslated || FREMD_NAME[r.fremd] ? [] : r.steps.slice(), rom = lang === "fr" || lang === "es"; // Französisch, Spanisch: nur die Zutaten, die das Wörterbuch nicht kennt
    // Niederländisch: auch die Zutatenzeilen übersetzen (für Englisch gibt es dafür das Wörterbuch im Kern)
    // (Zeilen, die das Wörterbuch im Kern schon übersetzt hat, bleiben wie sie sind – das ist verlässlicher als das kleine Modell)
    var zutaten = lang === "nl" && !r.ingredientsTranslated ? r.ingredients.map(function (i) { return i.nameOriginal ? "" : (i.raw || i.name || ""); }) : [];
    if (!zutaten.some(Boolean)) zutaten = [];
    if (rom) zutaten = r.ingredients.map(function (i) { return i.fremd ? i.fremd.name : ""; });
    return Promise.all(steps.map(function (st) {
      var kopf = /^## /.test(st);
      return uebersetzeZwei(tr, lang, kopf ? st.slice(3) : st).then(function (x) { return kopf ? x : schiedsrichter(tr, lang, r, st, x).then(function (y) { return rom && y.en ? Promise.resolve(waechter(tr, "en", r, y.en, y)).then(function (w) { w.en = w.en || y.en; return w; }) : waechter(tr, lang, r, st, y); }); }).then(function (x) { return { de: kopf ? "## " + x.de : x.de, en: x.en, zweifel: x.zweifel }; });
    })).then(function (neu) {
      // Kommt alles unverändert englisch zurück, hat der Übersetzer versagt: nicht als „übersetzt“ speichern (Test Jakob, 24.12.)
      if (neu.length && nochFremd(neu.map(function (x) { return x.de; }), lang)) throw new Error("Übersetzer lieferte keinen deutschen Text");
      var zw = steps.filter(function (st, k) { return neu[k].zweifel; }); if (zw.length) r.uebZweifel = zw; else delete r.uebZweifel;
      if (neu.length) K.uebersetzeSchritte(r, neu.map(function (x) { return x.de; }), lang !== "en" ? neu.map(function (x) { return x.en; }) : null);
      return Promise.all(zutaten.map(function (z, k) { return z ? uebersetzeZwei(tr, lang, z).then(function (x) { return rom ? r.ingredients[k].fremd.vorn + " " + x.de.replace(/[.]$/, "") : x.de; }) : Promise.resolve(""); }));
    }).then(function (zDe) {
      if (zDe.length && K.uebersetzeZutaten) { K.uebersetzeZutaten(r, zDe); try { K.berechneNaehrwerte(r, NW, null, { zuordnungen: Z() }); } catch (x) { /* Nährwerte bleiben */ } katAnwenden(e); }
      if (titel && !e.userTitle) return uebersetzeZwei(tr, lang, titel).then(function (x) { var t = x.de; r.titleOriginal = r.titleOriginal || r.title; r.title = K.polishTitle(t); if (lang === "en") r.title = K.nachUebersetzung(titel, r.title); r.titleTranslated = true; if (lang !== "en") r.titleAus = lang; });
    }).then(function () { e.updatedAt = Date.now(); });
  }
  // Übersetzt alle offenen Rezepte (oder zuerst firstId). still = automatisch nach dem Import, ohne Meldungen
  function startTranslate(firstId, still) {
    if (UEB.laeuft) { if (!still) toast("Übersetzung läuft schon …"); return; }
    var list = uebersetzbar();
    if (firstId) list.sort(function (a, b) { return (b.id === firstId) - (a.id === firstId); });
    if (!list.length) { if (!still) toast(englishEntries().length ? "Für diese Sprache gibt es noch keinen Übersetzer" : "Alle Rezepte sind schon auf Deutsch"); return; }
    var ersteMal = !S.meta.uebGeladen;
    if (!S.meta.uebInfo) { S.meta.uebInfo = Date.now(); save("meta"); setTimeout(uebersetzerInfoSheet, 400); }
    UEB.laeuft = true; UEB.fertig = 0; UEB.gesamt = list.length; UEB.ersteMal = ersteMal; render();
    uebersetzerLaden().then(function (tr) {
      var kette = Promise.resolve();
      list.forEach(function (e) {
        UEB.versucht[e.id] = 1;
        kette = kette.then(function () { return uebersetzeRezept(tr, e); }).then(function () { uebProtokoll(e); }, function () { // einmal frisch starten, dann erst aufgeben
          return uebersetzerNeu(tr).then(function (t2) { tr = t2; return uebersetzeRezept(tr, e); }).then(function () { uebProtokoll(e, true); }, function (err) { uebProtokoll(e, true, err); UEB.laden = null; throw err; });
        }).then(function () {
          UEB.fertig++; if (!S.meta.uebGeladen) { S.meta.uebGeladen = Date.now(); save("meta"); } UEB.ersteMal = false; save("recipes"); render();
        });
      });
      return kette;
    }).then(function () {
      UEB.laeuft = false; render();
      toast(UEB.fertig + (UEB.fertig === 1 ? " Rezept" : " Rezepte") + " auf Deutsch übersetzt");
      // Während der Übersetzung neu geteilte Rezepte gleich hinterher übersetzen (vorher blieben sie liegen)
      var neu = uebersetzbar().filter(function (x) { return !UEB.versucht[x.id]; });
      if (neu.length) setTimeout(function () { startTranslate(neu[0].id, true); }, 300);
    }, function (err) {
      UEB.laeuft = false; render();
      if (!still || !navigator.onLine) toast(navigator.onLine ? "Der Übersetzer konnte nicht starten. Bitte später noch einmal versuchen." : "Für das erste Übersetzen braucht die App einmal Internet.");
      merkeFehler("uebersetzer", null, { notiz: String((err && err.message) || err).slice(0, 300) + " · " + navigator.userAgent.slice(0, 120) });
    });
  }
  function uebLaedt() { return '<div class="group lade ladekarte">' + dornLade("ueb", UEB.ersteMal ? 60000 : 15000) + '<p class="small" role="status">' + (UEB.ersteMal ? "Der Übersetzer lädt einmalig etwa " + UEB_MB + " MB." : "Wird ins Deutsche übersetzt …") + '</p></div>'; }
  var UEB_MB = 37; // Modelle Version 2 (wie im aktuellen Firefox), Jakob Runde 4: A. Niederländisch braucht zusätzlich nl→en (ca. 37 MB)
  function uebersetzerInfoSheet() {
    sheet('<h2>Übersetzung auf deinem iPhone</h2>' +
      '<p class="small">Fremdsprachige Rezepte übersetzt die App jetzt selbst ins Deutsche. Dafür lädt sie <b>einmalig</b> den Übersetzer (ca. ' + UEB_MB + ' MB, am besten im WLAN). Danach funktioniert er auch ohne Internet.</p>' +
      '<ul class="small"><li><b>Privat:</b> Die Rezepte verlassen dein iPhone nicht. Es gibt keinen Übersetzungsdienst im Internet.</li>' +
      '<li><b>Technik:</b> Bergamot von Mozilla (Firefox), Open Source, ein reines Übersetzungsmodell – keine KI zum Chatten.</li>' +
      '<li><b>Qualität:</b> gut für Kochschritte; einzelne Sätze können holprig sein. Das Original bleibt gespeichert („Original zeigen“).</li>' +
      '<li><b>Speicher:</b> ca. ' + UEB_MB + ' MB im Speicher der App, für Rezepte auf Niederländisch, Französisch und Spanisch je Sprache einmalig ca. ' + UEB_MB + ' MB mehr. Wird er von iOS geleert, lädt die App ihn beim nächsten Mal neu.</li></ul>' +
      '<button class="btn soft" data-a="close-sheet">Verstanden</button>');
  }

