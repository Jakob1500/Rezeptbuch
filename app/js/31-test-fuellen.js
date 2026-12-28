  // ------------------------------------------------------------------ Test-App: zurücksetzen und mit Blog-Rezepten füllen (Jakob, 25.12.2026)
  // blog-rezepte.json (nur in der Test-App) enthält nur Nummern der Beiträge. Den Text holt das iPhone selbst beim Blog, gebündelt in wenigen Abrufen.
  // Blog-Beitrag aus der WordPress-Schnittstelle → derselbe Rezeptblock (schema.org), den sonst der Kurzbefehl liefert
  function blogBeitragZuSchema(post) {
    var d = new DOMParser().parseFromString((post.content && post.content.rendered) || "", "text/html"), k = d.querySelector(".wprm-recipe-container");
    if (!k) return null;
    Array.prototype.forEach.call(k.querySelectorAll(".sr-only,.screen-reader-text,.wprm-checkbox-container,sup,script,style,button,input"), function (x) { x.remove(); });
    var T = function (x) { return x ? x.textContent.replace(/\s+/g, " ").trim() : ""; };
    var zahl = function (feld, teil) { var x = k.querySelector(".wprm-recipe-" + feld + "-" + teil); return x ? parseInt(T(x), 10) || 0 : 0; };
    var dauer = function (feld) { var m = zahl(feld, "days") * 1440 + zahl(feld, "hours") * 60 + zahl(feld, "minutes"); return m ? "PT" + m + "M" : undefined; };
    var z = Array.prototype.map.call(k.querySelectorAll("li.wprm-recipe-ingredient"), function (li) {
      var t = function (n) { return T(li.querySelector(".wprm-recipe-ingredient-" + n)); }, n = t("notes");
      return [t("amount"), t("unit"), t("name")].filter(Boolean).join(" ") + (n ? " (" + n.replace(/^\(|\)$/g, "") + ")" : "");
    }).filter(Boolean);
    var s = Array.prototype.map.call(k.querySelectorAll(".wprm-recipe-instruction-text"), T).filter(Boolean);
    if (z.length < 2 || !s.length) return null;
    var p = parseInt(T(k.querySelector(".wprm-recipe-servings")), 10) || 0, pe = T(k.querySelector(".wprm-recipe-servings-unit")); if (p > 60 && !pe) p = 0; // „350“ ohne Einheit sind g oder ml, keine Portionen
    return { "@context": "https://schema.org", "@type": "Recipe", name: T(k.querySelector(".wprm-recipe-name")) || T(new DOMParser().parseFromString(post.title && post.title.rendered || "", "text/html").body), url: post.link,
      recipeYield: p ? (p + " " + pe).trim() : undefined, totalTime: dauer("total_time"), prepTime: dauer("prep_time"), cookTime: dauer("cook_time"), recipeIngredient: z,
      recipeInstructions: s.map(function (x) { return { "@type": "HowToStep", text: x }; }) };
  }
  function fuellenSheet() {
    sheet('<h2>Von vorn beginnen</h2><p class="small">Die Test-App startet wie beim ersten Mal, mit der Einführung. Leer oder mit 100 Rezepten von Eat This, Bianca Zapatka, Dr. Vegan, Nora Cooks und ElaVegan.</p>' +
      '<div class="note warn"><b>Wird gelöscht</b><span>Alle Rezepte, Fotos, Vorrat, Einkaufsliste, Wochenplan, Listen und Einstellungen der Test-App.</span></div>' +
      '<div class="note info"><b>Bleibt</b><span>Alles Gelernte, auch Produkte, Verbrauch, Nährwerte und Vorratsorte, sowie das Testprotokoll. Deine echte Kombüse ist nicht betroffen.</span></div>' +
      '<p class="small muted">Mit Rezepten braucht es Internet und etwa eine Minute. Gelöscht wird dann erst, wenn sie da sind.</p>' +
      '<button class="btn accent" data-a="fuellen-leer">Löschen und leer starten</button><button class="btn soft" data-a="fuellen-los">Löschen und mit 100 Rezepten starten</button><button class="btn ghost" data-a="close-sheet">Abbrechen</button>');
  }
  function fuellenStand(t, n, von) { sheet('<h2>' + esc(t) + '</h2><p class="small muted" role="status">' + n + ' von ' + von + '</p><progress max="' + von + '" value="' + n + '" style="width:100%;accent-color:var(--brand)"></progress><p class="small muted">Bitte die App offen lassen.</p>'); $("#layer .scrim").removeAttribute("data-a"); }
  function fuellenLaden() {
    var holen = [], kat = {}, F = UI.fuellen = { da: {}, reihe: [], soll: 0, fehler: [] };
    fuellenStand("Rezepte werden geholt", 0, 100);
    fetch("blog-rezepte.json").then(function (x) { return x.json(); }).then(function (B) {
      var je = {};
      KAT_ORDER.forEach(function (c) { Object.keys(B[c]).forEach(function (h) { B[c][h].forEach(function (id) { var k = h + "|" + id; kat[k] = c; F.reihe.push(k); (je[h] = je[h] || []).push(id); }); }); });
      F.soll = F.reihe.length; F.kat = kat;
      Object.keys(je).forEach(function (h) { for (var i = 0; i < je[h].length; i += 12) holen.push([h, je[h].slice(i, i + 12)]); });
      var n = 0;
      return holen.reduce(function (kette, b) {
        return kette.then(function () { return fuellenAbruf(b[0], b[1], 1); }).then(function (l) {
          l.forEach(function (post) { var z = blogBeitragZuSchema(post); if (z) F.da[b[0] + "|" + post.id] = z; }); n += b[1].length; fuellenStand("Rezepte werden geholt", n, F.soll);
        }, function (e) { F.fehler.push(b[0] + ": " + (e && e.message || e)); n += b[1].length; });
      }, Promise.resolve());
    }).then(function () {
      var da = Object.keys(F.da).length;
      if (da === F.soll) { fuellenSetzen(); return; }
      sheet('<h2>' + (da ? "Nicht alle Rezepte sind da" : "Keine Verbindung zu den Blogs") + '</h2><p class="small">' + da + ' von ' + F.soll + ' Rezepten kamen an. Gelöscht ist noch nichts.</p>' + (F.fehler.length ? '<p class="small muted" style="overflow-wrap:anywhere">' + esc(F.fehler.join(" · ")) + '</p>' : '') +
        '<button class="btn accent" data-a="fuellen-los">Noch einmal versuchen</button>' + (da ? '<button class="btn soft" data-a="fuellen-trotzdem">Mit ' + da + ' Rezepten weitermachen</button>' : '') + '<button class="btn ghost" data-a="close-sheet">Abbrechen</button>');
    }).catch(function (e) { sheet('<h2>Das hat nicht geklappt</h2><p class="small">Gelöscht ist nichts. Prüfe dein Internet und versuch es noch einmal.</p><p class="small muted">' + esc(e && e.message || e) + '</p><button class="btn soft" data-a="close-sheet">Schließen</button>'); });
  }
  function fuellenAbruf(h, ids, nochmal) {
    return netzHolen(h, "/wp-json/wp/v2/posts?per_page=100&include=" + ids.join(",") + "&_fields=id,link,title,content", { warten: 30000, maxMB: 20 })
      .catch(function (e) { if (!nochmal) throw e; return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return fuellenAbruf(h, ids, 0); }); });
  }
  function fuellenSetzen() {
    var F = UI.fuellen, P = S.prefs, M = S.meta, jetzt = Date.now(), verbrauch = {};
    Object.keys(S.pantry).forEach(function (k) { var e = S.pantry[k]; if (e.v) verbrauch[k] = { have: false, at: jetzt, g: 0, v: e.v, name: e.name, gang: e.gang }; }); // gelernter Verbrauch hängt an der Zutat
    S.recipes = {}; S.fotos = {}; S.pantry = verbrauch; S.shopping = { list: [], done: {}, extra: [] }; S.follow = {}; S.plan = {}; S.listen = {}; S.kompass = { l: [], ziele: [] };
    // Ohne testEinwilligung: Einführung und Einwilligung kommen wieder wie bei einem neuen Gerät
    S.prefs = { name: "", persons: 2, diet: "alles", theme: "system", onboarded: false, nutrition: true, showOriginal: false, ohne: [] };
    ["orte", "melden", "funktionen"].forEach(function (k) { if (P[k] != null) S.prefs[k] = P[k]; });
    S.meta = { guides: {}, lastBackup: 0, lastChange: jetzt, setupAsked: false, examples: true, kachelNeu: true, vorratFrage: jetzt, kern: K.VERSION };
    ["tipp", "produkte", "gemeldet", "lernSpaeter", "lernPopupTag", "lernMeme", "dornSeit", "dornStufe", "fehlerSnooze", "shortcutOk", "uebGeladen", "uebInfo"].forEach(function (k) { if (M[k] != null) S.meta[k] = M[k]; });
    UI.filter = {}; UI.ohne = []; UI.detail = null;
    var reihe = F.reihe.filter(function (k) { return F.da[k]; }), i = 0;
    (function weiter() {
      for (var bis = Math.min(reihe.length, i + 5); i < bis; i++) {
        var z = F.da[reihe[i]], u = z.url, inp = { caption: "", blogHtml: '<script type="application/ld+json">' + JSON.stringify(z).replace(/</g, "\\u003c") + '</' + 'script>', blogUrl: u, url: u };
        try { var a = addRecipe(A(inp), { input: inp, still: true }), e = S.recipes[a.id]; e.kategorien = [F.kat[reihe[i]]]; katAnwenden(e); e.addedAt = jetzt - ((i * 37) % 100) * 36e5; } catch (x) { F.fehler.push(u + ": " + x.message); } // gemischte Reihenfolge, nicht nach Kategorie
      }
      fuellenStand("Rezepte werden ausgewertet", i, reihe.length);
      if (i < reihe.length) { setTimeout(weiter, 0); return; }
      ["recipes", "fotos", "pantry", "shopping", "follow", "plan", "listen", "prefs", "meta"].forEach(function (k) { pending[k] = 1; }); sofortSpeichern();
      dbGet("recipes").then(function () { UI.fuellen = null; location.reload(); });
    })();
  }
  function handleImportEcht(p, forceSave) {
    ["u", "bu"].forEach(function (k) { if (p[k]) p[k] = sichereUrl(p[k]); }); ["t", "d", "o", "s", "a", "b"].forEach(function (k) { if (p[k]) p[k] = String(p[k]).slice(0, k === "b" || k === "t" ? 3e6 : 1e5); }); // Eingang vom Kurzbefehl
    UI.geteiltNext = !!(p && p.g); // kommt von einem geteilten Kombüse-Link (B6)
    S.meta.lastImport = { at: Date.now(), u: (p.u || "").length, t: (p.t || "").length, d: (p.d || "").length, o: (p.o || "").length, s: (p.s || "").length }; save("meta");
    var text = p.t || "", url = p.u || "";
    // Testlauf aus der Einrichtung: Den Beitrag gibt es nicht, deshalb vor jeder Prüfung des Textes (sonst kam „nicht erreichbar“ statt „funktioniert“)
    if (/instagram\.com\/p\/C0Test\/?(?:\?|$)/.test(url)) { S.meta.shortcutOk = true; save("meta"); setTimeout(function () { toast("Der Kurzbefehl funktioniert. Jetzt in Instagram teilen."); }, 300); return true; }
    // Profil oder Startseite statt eines Beitrags geteilt: kein leeres Rezept „Instagram“ anlegen
    if (/instagram\.com/.test(url) && !/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv|share)\//.test(url)) {
      setTimeout(function () { diagSheet("Das war ein Profil und kein Beitrag. Öffne in Instagram den Beitrag mit dem Rezept und tippe dort auf „Teilen“ → „" + SC_NAME + "“.", text, "kein-beitrag", { link: url }); }, 250);
      return true;
    }
    // Blog-Seite (Kurzbefehl mit einem Nicht-Instagram-Link): zum passenden Rezept hinzufügen
    if (url && !/instagram\.com/.test(url) && text) {
      var norm = function (x) { return String(x || "").replace(/^https?:\/\/(www\.)?/, "").replace(/[?#].*$/, "").replace(/\/$/, "").toLowerCase(); };
      var owner = entries().filter(function (e) { var r0 = e.recipe; return (r0.links || []).concat([r0.source.blogUrl, r0.elsewhere && r0.elsewhere.url]).some(function (l) { return l && norm(l) === norm(url); }); })[0];
      var isHtml = /<(html|body|div|script)[\s>]/i.test(text);
      if (owner && owner.input) {
        var mO = ergaenzen(owner, isHtml ? { blogHtml: text, blogUrl: url } : { commentText: text, blogUrl: url }, "Rezept vom Blog ergänzt"); // blogUrl auch bei Text: Kern nimmt dann nur die Rezeptkarte (14.12.2026)
        owner.recipe.source.blogUrl = url; save("recipes");
        UI.tab = "rezepte"; UI.detail = owner.id;
        setTimeout(function () { toast(mO); }, 300);
        return true;
      }
      var bPr = A(isHtml ? { caption: "", blogHtml: text, blogUrl: url, url: url } : { caption: "", commentText: text, blogUrl: url, url: url }), bZahl = (bPr.recipe.elsewhere || {}).wo === "bezahlseite";
      // Übersicht („25 Beilagen zu Weihnachten“) oder Seite ganz ohne Rezept: nichts Falsches anlegen, sagen was zu tun ist (28.12.2026)
      var bViele = !bPr.completeness.enough && K.istSammelseite(text);
      if (!bZahl && (bViele || !bPr.recipe.ingredients.length && !bPr.recipe.steps.length && !(bPr.recipe.elsewhere && bPr.recipe.elsewhere.url))) {
        UI.tab = "rezepte"; UI.detail = null; setTimeout(function () { sheet(bViele ? '<h2>Hier stehen mehrere Rezepte</h2><p class="small">Öffne auf der Seite das Rezept, das du möchtest, und teile dann diese Seite.</p><button class="btn soft" data-a="close-sheet">Schließen</button>' : '<h2>Kein Rezept gefunden</h2><p class="small">Auf dieser Seite stehen keine Zutaten und keine Zubereitung.</p><button class="btn soft" data-a="close-sheet">Schließen</button>'); }, 300); return true;
      }
      // Link noch keinem Rezept zugeordnet („Link in Bio“): fragen, zu welchem unvollständigen Rezept der Blog gehört
      var kandidaten = entries().filter(function (e) { return e.input && !e.example && !K.completeness(e.recipe).enough; }).sort(function (a, b) { return b.addedAt - a.addedAt; }).slice(0, 4);
      if (kandidaten.length) { // Vollständiges Rezept, dessen Name zu keinem offenen passt: das ist ein neues, keine Frage nötig
        var bW = (String(bPr.recipe.title || "").toLowerCase().match(/[a-zäöüß]{4,}/g) || []).filter(function (w) { return !/^(?:vegan|vegetar|einfach|schnell|lecker|rezept|recipe|easy|best|quick|simple|healthy|gesund|minuten|minute|ohne|with|cremig|creamy|knusprig|crispy|herzhaft)/.test(w); }); // „Vegan“ allein verbindet zwei Rezepte nicht
        if (bPr.completeness.enough && bW.length && !kandidaten.some(function (e) { var t = (titleOf(e) + " " + (e.recipe.titleOriginal || "")).toLowerCase(); return !t.trim() || bW.some(function (w) { return t.indexOf(w.slice(0, 6)) !== -1; }); })) kandidaten = [];
      }
      if (kandidaten.length) { UI.blogPending = { url: url, text: text, isHtml: isHtml }; setTimeout(function () { blogWahlSheet(kandidaten); }, 250); UI.tab = "rezepte"; UI.detail = null; return true; }
      var bInput = isHtml ? { caption: "", blogHtml: text, blogUrl: url, url: url } : { caption: "", commentText: text, blogUrl: url, url: url };
      startDraft(bInput);
      if (UI.draft && (UI.draft.res.recipe.elsewhere || {}).wo === "bezahlseite") { UI.draft = null; UI.tab = "rezepte"; UI.detail = null; setTimeout(function () { sheet('<h2>Nur mit Abo lesbar</h2><p class="small">Diese Seite zeigt das ganze Rezept nur zahlenden Mitgliedern. Hast du dort ein Abo, kopiere Zutaten und Zubereitung und füge sie unter „Hinzufügen“ ein.</p><button class="btn soft" data-a="close-sheet">Schließen</button>'); }, 300); return true; }
      if (UI.draft && UI.draft.res.recipe.ingredients.length >= 2) {
        var bOut = addRecipe(UI.draft.res, { input: bInput }); UI.draft = null; UI.tab = "rezepte"; UI.detail = bOut.id;
        setTimeout(function () { toast("Rezept vom Blog gespeichert"); }, 300); return true;
      }
      UI.tab = "neu"; UI.detail = null; return false;
    }
    // Video-/Bild-Text zu einem schon gespeicherten Rezept: dort ergänzen statt neu anlegen
    if (url && !text && (p.o || p.s)) {
      var known = entries().filter(function (e) { return e.input && e.input.url && e.input.url.split("?")[0] === url.split("?")[0]; })[0];
      if (known) {
        var nK = {}; if (p.o) nK.ocrText = p.o; if (p.s) nK.transcript = p.s;
        var mK = ergaenzen(known, nK, "Rezept mit Text aus dem Video ergänzt"); UI.tab = "rezepte"; UI.detail = known.id;
        setTimeout(function () { toast(mK); }, 300);
        return true;
      }
    }
    if (K.istFehlerseite && K.istFehlerseite(text)) {
      // V1 (Lern-Export 1): Instagram-Fehlerseite statt Beitrag – kein leeres Rezept anlegen
      setTimeout(function () { diagSheet("Instagram hat diesen Beitrag gerade nicht herausgegeben. Er ist vielleicht gelöscht oder privat, oder Instagram blockt kurz. Versuch es später noch einmal über „Teilen“.", text, "nicht-erreichbar", { link: url }); }, 250);
      return true;
    }
    var looksIg = /Gefällt|Liked by|class="Caption"|Profil ansehen|View profile|Mehr auf Instagram ansehen|View more on Instagram/.test(text);
    var emb = looksIg ? K.parseInstagramEmbed(text) : null;
    if (looksIg && !emb && url) { // ohne Link ist es eine eingefügte Nachricht, in der nur „Gefällt“ steht
      // Instagram hat keine Beschreibung geliefert (privates Konto, Einbetten abgeschaltet, Anmeldeseite)
      setTimeout(function () { diagSheet("Instagram hat für diesen Beitrag keine Beschreibung herausgegeben (z. B. privates Konto oder Einbetten abgeschaltet). Tipp: Beschreibung in Instagram kopieren und unter „Hinzufügen“ einfügen.", text, "keine-beschreibung", { link: url }); }, 300);
      return true;
    }
    var caption = emb ? emb.caption : text;
    var account = emb ? emb.account : (p.a || "");
    var de = p.d || "";
    if (de && /Gefällt|class="Caption"|Profil ansehen|Speichern|Save/.test(de)) { var embDe = K.parseInstagramEmbed(de); de = embDe ? embDe.caption : ""; }
    if (de && caption && de.replace(/\s+/g, " ").trim() === caption.replace(/\s+/g, " ").trim()) de = ""; // war schon deutsch
    if (url && /instagram\.com/.test(url)) { S.meta.shortcutOk = true; save("meta"); }
    var input = { caption: caption, url: url, account: account, ocrText: p.o || "", transcript: p.s || "", captionDe: de };
    UI.letzteBeschreibung = String(caption || "").slice(0, 6000);
    // Blog-Seite aus demselben Kurzbefehl-Lauf gleich mit auswerten
    if (p.b && p.b.length > 200) { if (/<(html|body|div|script)[\s>]/i.test(p.b)) input.blogHtml = p.b; else input.commentText = p.b; input.blogUrl = p.bu; }
    // Mehrere Rezepte mit eigenen Überschriften: fragen, welche behalten werden
    var mrI = K.mehrereRezepte(caption);
    if (mrI && mrI.teile.length >= 2 && !(url && entries().some(function (e) { return e.input && e.input.url && e.input.url.split("?")[0] === url.split("?")[0]; }))) {
      UI.tab = "rezepte"; UI.detail = null; setTimeout(function () { mehrereSheet(input, mrI); }, 300); return true;
    }
    // schon gespeichert? Dann öffnen statt doppelt anlegen
    var same = url ? entries().filter(function (e) { return e.input && e.input.url && e.input.url.split("?")[0].replace(/\/$/, "") === url.split("?")[0].replace(/\/$/, ""); })[0] : null;
    // nochmal geteilt, jetzt mit Ton oder Blog: das gespeicherte Rezept damit ergänzen
    if (same && same.input && ((input.transcript && !same.input.transcript) || (input.blogHtml && !same.input.blogHtml) || (input.commentText && !same.input.commentText))) {
      var nS = {};
      if (input.transcript && !same.input.transcript) nS.transcript = input.transcript;
      if (input.blogHtml && !same.input.blogHtml) { nS.blogHtml = input.blogHtml; nS.blogUrl = input.blogUrl; }
      if (input.commentText && !same.input.commentText) { nS.commentText = input.commentText; nS.blogUrl = nS.blogUrl || same.input.blogUrl || input.blogUrl; }
      var mS = ergaenzen(same, nS, "Rezept ergänzt"); if (input.blogUrl) same.recipe.source.blogUrl = input.blogUrl; save("recipes");
      UI.tab = "rezepte"; UI.detail = same.id;
      setTimeout(function () { toast(mS); }, 300);
      return true;
    }
    if (same) { UI.tab = "rezepte"; UI.detail = same.id; setTimeout(function () { toast("Schon in der Kombüse"); }, 300); var accS = (same.recipe.source && same.recipe.source.account) || account; if (accS) setTimeout(function () { folgenPruefen(accS); }, 1800); return true; }
    startDraft(input);
    // Weder Zutaten noch Schritte und kein Hinweis auf ein Rezept (Café-Tipp, Reisevideo): nachfragen statt ein leeres Rezept anlegen
    var nurAbo = !!UI.draft && (UI.draft.res.recipe.elsewhere || {}).wo === "bezahlseite" && !!UI.draft.res.recipe.title; // Name speichern und sagen, woran es liegt
    if (forceSave !== "sicher" && !nurAbo && UI.draft && !(UI.draft.like && UI.draft.like.recipe) && !UI.draft.res.recipe.ingredients.length && !UI.draft.res.recipe.steps.length && caption) {
      UI.keinRezept = p; UI.draft = null; UI.tab = "rezepte"; UI.detail = null; setTimeout(function () { sheet('<h2>Kein Rezept gefunden</h2><p class="small">In diesem Beitrag stehen keine Zutaten und keine Zubereitung. Gibt es das Rezept im Video, speichere das Video und teile den Beitrag noch einmal.</p><button class="btn accent" data-a="close-sheet">Nicht speichern</button><button class="btn soft" data-a="trotzdem-speichern">Trotzdem speichern</button>'); }, 300);
      return true;
    }
    // Rezept erkannt (oder bewusst geteilt und Text vorhanden): sofort speichern, ohne weiteren Tipp
    if (UI.draft && ((UI.draft.like && UI.draft.like.recipe) || nurAbo || (forceSave && caption && caption.length > 40))) {
      var out = addRecipe(UI.draft.res, { input: input, typ: UI.draft.like ? UI.draft.like.typ : null });
      UI.draft = null; UI.tab = "rezepte"; UI.detail = out.id;
      if (!out.dupe) { var accF = (S.recipes[out.id].recipe.source && S.recipes[out.id].recipe.source.account) || account; if (accF) setTimeout(function () { folgenPruefen(accF); }, 1800); }
      try {
        var rS = S.recipes[out.id].recipe;
        if (!out.dupe && !K.completeness(rS).enough) merkeFehler(fehlerGrundFuer(rS), null, { link: url, rezept: { zutaten: rS.ingredients.length, schritte: rS.steps.length, wo: (rS.elsewhere && rS.elsewhere.wo) || "" } });
        // Fremdsprachige Schritte gleich auf dem iPhone übersetzen (Bergamot)
        if (!out.dupe && UEB_SPRACHEN[foreignLang(rS, S.recipes[out.id])]) setTimeout(function () { startTranslate(out.id, true); }, 900);
        if (!out.dupe) setTimeout(function () { titelSpracheFragen(out.id); }, 700);
      } catch (x) { /* egal */ }
      setTimeout(function () { if (!out.dupe && tonHinweis(out.id)) return; if (!out.dupe && ernaehrungFragen(out.id)) return; toast(out.dupe ? "Schon in der Kombüse" : pruefung(S.recipes[out.id]) ? "Gespeichert – bitte kurz prüfen" : gespeichertText(out.id, "In der Kombüse gespeichert")); }, 300);
      return true;
    }
    UI.tab = "neu"; UI.detail = null;
    return !!(caption && caption.length > 40);
  }
  // Fehlt nach dem Einfügen Wesentliches, sagt Kombüse sofort, wie man es dazuholt (Jakob, 11.12.2026).
  // Geprüft mit den Kern-Regeln: nur fehlende Zutaten oder Zubereitung zählen, fehlende Mengen allein nicht.
  // Steht das Rezept laut Beschreibung im Blog oder im Profil-Link → Anleitung für den Blog; sonst bei Reels → Ton.
  function tonHinweis(id) {
    var e = S.recipes[id]; if (!e || !e.recipe) return false;
    var r = e.recipe, u = (e.input && e.input.url) || "", wo = r.elsewhere && r.elsewhere.wo;
    var c = K.completeness(r);
    var fehlt = c.missing.filter(function (m) { return m === "Zutaten" || m === "Zubereitung" || m === "Teile der Zubereitung"; });
    if (c.enough || !fehlt.length) return false;
    if (wo === "bio" || wo === "blog") {
      if (e.input && e.input.blogHtml) return false;
      sheet('<h2>Rezept steht auf dem Blog</h2><p class="small">Im Beitrag selbst fehlen: ' + esc(fehlt.join(", ")) + '.</p>' +
        '<div class="note"><b>Blog dazuholen</b><span>1. In Instagram ' + (wo === "bio" ? 'das Profil öffnen und den Link antippen' : 'den Blog-Link aus der Beschreibung öffnen') + '.</span><span>2. In Safari auf „Teilen“ → „' + esc(SC_NAME) + '“.</span><span>3. Kombüse öffnen – der Blog wird diesem Rezept zugeordnet.</span>' + (wo === "bio" ? '<span>Oder schneller: Link im Profil kopieren (Link antippen → oben „…“ → „Link kopieren“) und den Beitrag noch einmal über „' + esc(SC_NAME) + '“ teilen.</span>' : '') + '</div>' +
        '<button class="btn soft" data-a="close-sheet">Später</button>');
      return true;
    }
    if (wo || !/instagram\.com\/(reel|reels|tv)\//.test(u) || (e.input && e.input.transcript)) return false;
    sheet('<h2>Rezept unvollständig</h2><p class="small">Es fehlen: ' + esc(fehlt.join(", ")) + '. Vielleicht wird es im Video gesagt.</p>' +
      '<div class="note"><b>Ton dazuholen</b><span>1. Zurück zu Instagram, beim Reel auf Teilen → „Herunterladen“.</span><span>2. Den Beitrag noch einmal mit „' + esc(SC_NAME) + '“ teilen.</span><span>Kombüse ergänzt dann dieses Rezept.</span></div>' +
      '<button class="btn soft" data-a="close-sheet">Ohne Ton behalten</button>');
    return true;
  }
  function blogWahlSheet(kandidaten) {
    var bp = UI.blogPending;
    sheet('<h2>Rezept vom Blog</h2><p class="small">Zu welchem Rezept gehört diese Seite?</p><p class="small muted" style="overflow-wrap:anywhere">' + esc(String(bp.url).replace(/^https?:\/\/(www\.)?/, "").slice(0, 80)) + '</p>' +
      '<div class="group">' + kandidaten.map(function (e) { return '<button class="row" data-a="blog-zu" data-id="' + esc(e.id) + '"><span class="main"><span class="title">' + esc(titleOf(e)) + '</span><span class="sub">' + esc(e.recipe.source.account ? "@" + e.recipe.source.account : "") + ' · unvollständig</span></span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div>' +
      '<button class="btn soft" data-a="blog-neu">Als neues Rezept speichern</button><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
  }
  function blogAnhaengen(e, bp) {
    e.recipe.links = (e.recipe.links || []).concat([bp.url]);
    var m = ergaenzen(e, bp.isHtml ? { blogHtml: bp.text, blogUrl: bp.url } : { commentText: (e.input.commentText ? e.input.commentText + "\n\n" : "") + bp.text, blogUrl: bp.url }, "Rezept vom Blog ergänzt");
    e.recipe.source.blogUrl = bp.url; save("recipes"); return m;
  }
  function startDraft(input) {
    var res = A(input);
    var like = input.caption ? K.recipeLikelihood(res, input.caption, input.url) : null;
    UI.draft = { input: input, res: res, like: like };
  }

