  // ------------------------------------------------------------------ Gelerntes ansehen, löschen, schicken
  function verbrauchGelernt() { var o = {}; Object.keys(S.pantry).forEach(function (k) { var v = S.pantry[k].v; if (v) o[k] = { angenommen: Math.round(V.schwund(k) * 100) / 100, gelernt: Math.round(V.schwund(k, v) * 100) / 100 }; }); return o; }
  // Gezählte Nutzung (Jakob 24.12.2026: „damit ich weiß, was gefällt“): nur Anzahl je Funktion, erst nach Einwilligung, bleibt auf dem Gerät bis „An Jakob schicken“
  var NUTZUNG_NAMEN = { "tab": { rezepte: "Bereich Rezepte", kategorien: "Bereich Kategorien", einkauf: "Bereich Einkauf", vorrat: "Bereich Vorrat" }, "open": "Rezept geöffnet", "cook": "Kochmodus gestartet", "mark-cooked": "Als gekocht markiert", "fav": "Favorit gesetzt",
    "to-list": "Auf die Einkaufsliste", "import-commit": "Rezept gespeichert", "fab-einfuegen": "Geteiltes einfügen", "fab-neu": "Rezept selbst eingeben", "home-suche": "Suche", "filters": "Filter", "plan": "Wochenplan", "woche-vorschlag": "Wochenvorschlag", "plan-einkauf": "Woche einkaufen",
    "bon": "Kassenbon", "barcode": "Barcode", "vorrat-add": "Vorrat eingetippt", "vorrat-stufe": "Vorrat-Stufe geändert", "ort-auf": "Vorrat-Fach geöffnet", "ort-setzen": "Vorrat-Ort geändert", "bald-rezept": "Bald aufbrauchen: Rezept finden", "extra-add": "Einkauf eingetippt", "clear-list": "Einkauf abgeschlossen", "reste": "Reste-Suche", "share-recipe": "Rezept geteilt", "share-list": "Liste geteilt", "share-plan": "Plan geteilt",
    "foto-machen": "Foto gemacht", "foto-album": "Foto gewählt", "translate": "Übersetzt", "orig-toggle": "Original angesehen", "ersatz": "Ersatz gesucht", "timer-start": "Timer", "serv": "Portionen geändert", "pref-theme": { system: "Darstellung: Wie iPhone", hell: "Darstellung: Hell", dunkel: "Darstellung: Dunkel" }, "pref-ohnefoto": { bild: "Ohne Foto: Beispielbild", farbe: "Ohne Foto: Farbfläche", symbol: "Ohne Foto: Symbol" }, "design-selbst": "Baukasten geöffnet", "design-bau": "Baukasten geöffnet", "design-vorlage": "Fertiges Design gewählt", "stimme-lesen": "Vorlesen", "stimme-hoeren": "Zuhören", "stimme-befehl": "Kochmodus-Frage getippt", "laden-start": "Laden-Modus", "gang-reihe": "Abteilungen sortiert", "oft-dazu": "Häufig gekauft angetippt" };
  function nutzungSpeicher() {
    if (!S.lernen || einwilligungFehlt()) return null;
    var tag = tagKey(new Date()), N = S.lernen.nutzung = S.lernen.nutzung || { seit: tag, tage: 0, letzter: "", an: {} };
    if (N.letzter !== tag) { N.letzter = tag; N.tage++; }
    return N;
  }
  function nutzungZaehlen(a, el) {
    var n = NUTZUNG_NAMEN[a]; if (!n || !S.lernen || einwilligungFehlt()) return;
    if (typeof n === "object") n = n[(a === "tab" ? el.dataset.t : el.dataset.v) || ""]; if (!n) return;
    var N = nutzungSpeicher(); N.an[n] = (N.an[n] || 0) + 1;
    pending.lernen = 1; // geht mit dem nächsten Speichern oder beim Verlassen der App mit, ohne andere Speicherungen aufzuschieben
  }
  function lernMeta(alles) { return { app: APP_VERSION, zuord: S.zuord, verbrauch: verbrauchGelernt(), personen: S.prefs.persons, alles: alles }; }
  function lernListe() {
    var L = S.lernen || {}, R = K.lernRegeln([L]), out = [];
    Object.keys(R.floskeln).forEach(function (a) { Object.keys(R.floskeln[a]).forEach(function (x) { out.push({ k: "floskel", a: a, v: x, t: "Floskel von @" + a, d: x }); }); });
    Object.keys(L.keinSchritt || {}).forEach(function (x) { out.push({ k: "keinSchritt", v: x, t: "Kein Schritt", d: x }); });
    Object.keys(L.istSchritt || {}).forEach(function (x) { out.push({ k: "istSchritt", v: x, t: "Ist ein Schritt", d: x }); });
    Object.keys(L.zutatAlias || {}).forEach(function (x) { out.push({ k: "zutatAlias", v: x, t: "Zutat", d: x + " → " + L.zutatAlias[x] }); });
    Object.keys(L.produkte || {}).forEach(function (x) { var p = L.produkte[x]; out.push({ k: "produkte", v: x, t: "Produkt", d: p.name + " → " + p.a }); });
    Object.keys(L.neueZutaten || {}).forEach(function (x) { var p = L.neueZutaten[x]; out.push({ k: "neueZutaten", v: x, t: "Neue Zutat", d: p.name + (p.gang && p.gang !== "Sonstiges" ? " · " + p.gang : "") + " – wird ab jetzt vorgeschlagen" }); });
    var vb = verbrauchGelernt(); Object.keys(vb).forEach(function (k) { out.push({ k: "verbrauch", v: k, t: "Verbrauch", d: V.anzeige(k, S.pantry[k].name) + ": " + (vb[k].gelernt > vb[k].angenommen ? "schneller" : "langsamer") + " leer als gedacht" }); });
    Object.keys(L.keineZutat || {}).forEach(function (x) { out.push({ k: "keineZutat", v: x, t: "Keine Zutat", d: x }); });
    Object.keys(L.kategorien || {}).forEach(function (x) { var k = L.kategorien[x], c = Object.keys(k).sort(function (a, b) { return k[b] - k[a]; })[0]; if (c) out.push({ k: "kategorien", v: x, t: "Kategorie", d: "Titel mit „" + x + "…“ → " + c + (k[c] > 1 ? " (" + k[c] + "×)" : "") }); });
    if (L.nutzung) { var na = L.nutzung.an; out.push({ k: "nutzung", v: "", t: "Was du benutzt (" + L.nutzung.tage + (L.nutzung.tage === 1 ? " Tag" : " Tage") + ")", d: Object.keys(na).filter(function (k) { return k.indexOf("Aussehen") !== 0; }).sort(function (a, b) { return na[b] - na[a]; }).slice(0, 5).map(function (k) { return k + " " + na[k] + "×"; }).join(", ") }); var aus = Object.keys(na).filter(function (k) { return k.indexOf("Aussehen") === 0; }); if (aus.length) out.push({ k: "nutzung", v: "", t: "Dein gewähltes Aussehen", d: aus.map(function (k) { return k.slice(10); }).join(", ") }); }
    Object.keys(S.zuord || {}).forEach(function (x) { var e = S.zuord[x]; out.push({ k: "zuord", v: x, t: "Nährwerte: " + (e.zutat || x), d: e.art === "eigen" ? "eigene Angabe, " + Math.round(e.n.kcal) + " kcal je 100 g" + (e.quelle ? " · Quelle: " + e.quelle : "") + (e.stk ? " · 1 Stück = " + e.stk + " g" : "") : (e.name || "") + (e.stk ? " · 1 Stück = " + e.stk + " g" : "") }); });
    return out;
  }
  function lernZahl() { try { return lernListe().length; } catch (x) { return 0; } }
  // Geänderten Titel fürs Gelernte merken (Titel-Training: automatisch erkannt -> vom Nutzer gewählt)
  function titelLernen(id) {
    var e = S.recipes[id]; if (!e || !S.lernen || e.example) return;
    var r = e.recipe || {}, src = r.source || {};
    K.lerneTitel(S.lernen, { id: id, konto: src.account || (e.input && e.input.account) || "", link: src.url || (e.input && e.input.url) || "", automatisch: r.title || "", original: r.titleOriginal && r.titleOriginal !== r.title ? r.titleOriginal : "", neu: e.userTitle || "" });
    save("lernen");
  }
  function lernSheet() {
    var L = S.lernen || {}, list = lernListe(), unb = Object.keys(L.unbekannt || {}).sort(function (a, b) { return L.unbekannt[b] - L.unbekannt[a]; });
    sheet('<h2>Was die App gelernt hat</h2><p class="small">Alles bleibt auf diesem iPhone. Die App lernt aus deinen Rezepten (Floskeln, die ein Creator immer wieder schreibt) und aus deinen Korrekturen an Rezepten, Produkten und Vorrat. Du kannst jede Regel löschen.</p>' +
      '<div class="group">' + (list.length ? list.map(function (x, n) {
        return '<div class="row"><span class="main"><span class="title">' + esc(x.t) + '</span><span class="sub">' + esc(x.d.slice(0, 120)) + '</span></span><button class="iconbtn" data-a="lern-del" data-n="' + n + '" aria-label="Regel löschen">' + ic("trash") + '</button></div>';
      }).join("") : '<div class="row"><span class="main"><span class="sub">Noch keine Regeln. Ab dem dritten Rezept eines Creators und nach deinen ersten Korrekturen erscheinen sie hier.</span></span></div>') + '</div>' +
      (unb.length ? '<p class="small muted" style="padding-inline:4px">Noch unbekannte Zutaten (' + unb.length + ') – tippe, um Nährwerte zu ergänzen:</p><div class="tags" style="padding-inline:4px">' + unb.slice(0, 30).map(function (u) { return '<button class="tag" data-a="nw-add" data-key="' + esc(K.normName(u)) + '" data-name="' + esc(u) + '" data-unit="?" data-grund="unbekannt">' + esc(u) + ' ＋</button>'; }).join("") + '</div>' : '') +
      ((L.fehler || []).length ? '<p class="small muted" style="padding-inline:4px">Probleme beim Teilen (' + L.fehler.length + '):</p><div class="group">' + L.fehler.slice().reverse().slice(0, 15).map(function (f) {
        var n = L.fehler.indexOf(f);
        return '<div class="row"><span class="main"><span class="title">' + esc(FEHLER_TEXT[f.grund] || f.grund) + (f.anzahl > 1 ? " (" + f.anzahl + "×)" : "") + '</span><span class="sub" style="overflow-wrap:anywhere">' + esc(f.datum.replace("T", " ") + " · " + (f.link || "ohne Link").replace(/^https:\/\/(www\.)?/, "") + (f.gesendet ? " · gesendet" : "")) + '</span></span>' +
          '<button class="iconbtn" data-a="fehler-del" data-n="' + n + '" aria-label="Problem löschen">' + ic("trash") + '</button></div>';
      }).join("") + '</div>' : '') +
      ((L.titel || []).length ? '<p class="small muted" style="padding-inline:4px">Geänderte Titel (' + L.titel.length + '):</p><div class="group">' + L.titel.slice().reverse().slice(0, 30).map(function (t) {
        var n = L.titel.indexOf(t);
        return '<div class="row"><span class="main"><span class="title">' + esc(t.neu) + '</span><span class="sub" style="overflow-wrap:anywhere">vorher: ' + esc(t.automatisch || "–") + (t.konto ? ' · @' + esc(t.konto) : '') + (t.gesendet ? ' · gesendet' : '') + '</span></span>' +
          '<button class="iconbtn" data-a="titel-del" data-n="' + n + '" aria-label="Geänderten Titel aus dem Gelernten löschen">' + ic("trash") + '</button></div>';
      }).join("") + '</div>' : '') +
      (Object.keys(L.zeiten || {}).length ? '<p class="small muted" style="padding-inline:4px">Gelernte Dauer je Arbeitsschritt: ' + esc(Object.keys(L.zeiten).filter(function (a) { return L.zeiten[a].n; }).map(function (a) { return a + " ≈ " + Math.round(L.zeiten[a].summe / L.zeiten[a].n) + " Min. (" + L.zeiten[a].n + "×)"; }).join(" · ")) + '</p>' : '') +
      '<div class="group" style="padding:14px 16px">' + lernFuellstand(lernStand()) + '</div>' +
      '<p class="small muted" style="padding-inline:4px">' + (L.rezepte || 0) + ' Rezepte ausgewertet · seit dem letzten Senden ' + (L.rezepteSeitSenden || 0) + (L.gesendetAm ? ' · zuletzt gesendet ' + esc(dateDe(L.gesendetAm)) : '') + '</p>' +
      '<button class="btn accent" data-a="lern-send">' + ic("share") + 'An Jakob schicken</button>' +
      '<p class="small muted" style="padding-inline:4px">Geschickt wird eine kleine Datei mit den Regeln, der gezählten Nutzung (nur Anzahl), deinen Produkt-Zuordnungen und Korrekturen, dem gelernten Verbrauch mit der Personenzahl, deinen Nährwert-Angaben, deinen geänderten Titeln (mit Link zum Beitrag), unbekannten Zutatennamen, einem Protokoll je Rezept (Link, Beschreibung des Beitrags, was erkannt wurde) und Problemen beim Teilen. Während der Testphase gehen die öffentlichen Instagram-Texte immer mit, damit Fehler schnell behoben werden. Keine Fotos, nichts über dich. Du wählst selbst, wie (z. B. WhatsApp oder Mail an Jakob).</p>' +
      '<div class="btnrow"><button class="btn soft" data-a="lern-reset">Alles zurücksetzen</button><button class="btn soft" data-a="close-sheet">Schließen</button></div>');
  }
  // Lernspeicher: wie voll, wann erinnern (Regeln im Kern: K.lernStand, Vorschlag M)
  var lernGr = { k: "", v: 0 };
  function lernGroesse() {
    var L = S.lernen || {}, k = [L.rezepte, (L.protokoll || []).length, (L.fehler || []).length, (L.titel || []).length, (L.naehrwertAbweichungen || []).length, L.gesendetAm, Object.keys(L.unbekannt || {}).length].join("|");
    if (k !== lernGr.k) { try { lernGr.v = new Blob([JSON.stringify(K.lernExport(L, lernMeta()), null, 1)]).size; } catch (x) { lernGr.v = 0; } lernGr.k = k; }
    return lernGr.v;
  }
  function lernStand() { return K.lernStand(S.lernen, { groesse: lernGroesse(), spaeter: S.meta.lernSpaeter }); }
  function kbText(b) { return b >= 1000000 ? (b / 1000000).toFixed(1).replace(/\.0$/, "").replace(".", ",") + " MB" : Math.max(1, Math.round(b / 1000)) + " KB"; }
  function lernFuellstand(st) {
    var p = Math.round(st.fuellstand * 100);
    return '<div class="progress' + (st.fuellstand >= 0.8 ? ' voll' : '') + '" role="img" aria-label="Lernspeicher zu ' + p + ' Prozent voll"><i style="width:' + Math.max(2, p) + '%"></i></div>' +
      '<p class="small muted" style="margin:6px 0 0">Lernspeicher ' + p + ' % voll · ' + st.protokoll + ' von ' + st.protokollMax + ' Einträgen · ca. ' + kbText(st.groesse) + ' von ' + kbText(st.groesseMax) + '</p>';
  }
  function lernBanner() {
    var L = S.lernen, of = offeneFehler();
    if (L && of.length >= 2 && of.length > (S.meta.fehlerSnooze || 0)) return '<div class="banner">' + ic("info") + '<div class="main"><b>' + of.length + ' Probleme beim Teilen gespeichert.</b> Schick sie Jakob, dann wird das Teilen schnell besser.</div><button class="btn accent" data-a="lern-send">Senden</button><button class="btn soft" data-a="fehler-later">Später</button></div>';
    if (!L) return "";
    var st = lernStand(); if (!st.faellig) return "";
    return '<div class="banner">' + ic("sparkle") + '<div class="main"><b>' + esc(lernTitel(st)) + '</b> ' + (st.dringend ? 'Schick es Jakob, bevor die App alte Einträge überschreibt.' : 'Schick Jakob, was die App gelernt hat.') + '</div><button class="btn accent" data-a="lern-popup">Ansehen</button></div>';
  }
  function lernTitel(st) {
    return st.grund === "voll" ? "Lernspeicher fast voll" : st.grund === "rezepte" ? st.rezepte + " neue Rezepte – danke!" : st.grund === "meldungen" ? st.meldungen + " Meldungen gesammelt" : "Schon " + st.tage + " Tage gesammelt";
  }
  // Eigene Meme-Bilder von Jakob: docs/memes/memes.json + Bilder im selben Ordner (Anleitung: docs/memes/LIESMICH.md).
  // Liegen dort Bilder, zeigt das Pop-up diese; sonst den Sanddornzweig.
  var MEME_ORDNER = { geladen: false, liste: [] };
  function memeOrdnerLaden() {
    if (MEME_ORDNER.geladen) return Promise.resolve(MEME_ORDNER.liste);
    return fetch("memes/memes.json", { cache: "no-cache" }).then(function (res) { return res.ok ? res.json() : { memes: [] }; }).then(function (d) {
      MEME_ORDNER.liste = ((d && d.memes) || []).filter(function (m) { return m && typeof m.bild === "string" && /^[\w\-. ]+\.(jpe?g|png|gif|webp)$/i.test(m.bild); })
        .map(function (m) { return { id: m.bild, bild: m.bild, o: String(m.oben || ""), u: String(m.unten || ""), fuer: Array.isArray(m.wann) ? m.wann : [] }; });
      MEME_ORDNER.geladen = true; return MEME_ORDNER.liste;
    }).catch(function () { return MEME_ORDNER.liste; });
  }
  function memeWahl(grund, ohne) {
    var alle = MEME_ORDNER.liste; if (!alle.length) return null;
    var pool = alle.filter(function (m) { return m.id !== ohne && (!m.fuer.length || m.fuer.indexOf(grund) >= 0); });
    var eigen = pool.filter(function (m) { return m.fuer.indexOf(grund) >= 0; });
    // beim ersten Mal das passende Meme, danach bunt gemischt
    if (!pool.length) pool = alle.filter(function (m) { return m.id !== ohne; });
    return (!ohne && eigen.length ? eigen : pool)[Math.floor(Math.random() * (!ohne && eigen.length ? eigen : pool).length)] || alle[0];
  }
  // Sanddornzweig im Stil des Logos (Jakob 25.12.2026, ersetzt das Beerengesicht): flach, Grund und Zweig aus der gewählten Farbwelt, hell und dunkel.
  // Er wächst mit der Zeit: am ersten Tag nur eine Beere, danach Zweig, Blätter und weitere Beeren (anfangs schnell, dann ruhiger; nach gut 5 Monaten voll). Schrumpft nie.
  // Teile in Wachstums-Reihenfolge: ["b" Beere, x, y, r] oder ["1"/"2" Blatt dunkel/hell, x, y, Winkel, Länge]
  var DORN = [["b", 92, 116, 12], ["2", 52, 107, 150, 26], ["1", 74, 105, -122, 34], ["b", 110, 90, 11], ["2", 112, 100, -62, 38], ["b", 140, 92, 15], ["b", 150, 116, 13], ["1", 166, 86, -108, 44], ["2", 182, 114, 6, 40], ["b", 194, 84, 15],
    ["b", 214, 92, 11], ["2", 222, 67, -72, 40], ["b", 205, 62, 11], ["b", 242, 70, 12], ["1", 258, 52, -24, 46], ["b", 126, 116, 9], ["b", 172, 100, 11], ["1", 132, 107, 74, 32], ["b", 70, 118, 9], ["b", 232, 86, 9], ["1", 196, 76, -128, 36], ["b", 184, 66, 9], ["b", 168, 122, 10], ["b", 256, 72, 8]];
  function dornStufe(tage) { return Math.min(DORN.length, 1 + Math.floor(1.8 * Math.sqrt(Math.max(0, tage)))); }
  function dornTage() { if (!S.meta.dornSeit) { S.meta.dornSeit = Date.now(); save("meta"); } return Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(S.meta.dornSeit).setHours(0, 0, 0, 0)) / 86400000 + 0.05); }
  function dornBlatt(l) { var d = l * 0.29; return 'M0 0C' + l * 0.22 + ' ' + -d + ' ' + l * 0.66 + ' ' + -d + ' ' + l + ' 0C' + l * 0.66 + ' ' + d + ' ' + l * 0.22 + ' ' + d + ' 0 0Z'; }
  // Derselbe Zweig ausgewachsen und aufgerichtet für die Willkommensseite: Er wächst in gut 2 Sekunden vom unteren Rand hoch, Blätter und Beeren erscheinen dort, wo die Spitze gerade vorbeikommt.
  function dornWaechst() {
    var an = function (x) { return Math.round(300 + 1500 * (1 - Math.sqrt(1 - Math.min(1, (110 + (x - 40) * 1.035) / 340)))); }, warte = function (ms) { return ' style="animation-delay:' + ms + 'ms"'; };
    return '<svg class="sanddorn waechst" viewBox="0 0 168 264" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g transform="translate(23 254) rotate(-48) translate(-40 -108)"><path class="zw" pathLength="100"' + warte(300) + ' d="M-60 150C-20 125 10 110 40 108C96 104 160 92 262 50"/><path class="zw kurz" pathLength="100"' + warte(an(118)) + ' d="M118 100C140 112 160 116 184 114"/>' +
      DORN.filter(function (t) { return t[0] !== "b"; }).map(function (t) { return '<g transform="translate(' + t[1] + ' ' + t[2] + ') rotate(' + t[3] + ')"><path class="teil b' + t[0] + '"' + warte(an(t[1]) + 80) + ' d="' + dornBlatt(t[4]) + '"/></g>'; }).join("") +
      '<g class="be">' + DORN.filter(function (t) { return t[0] === "b"; }).map(function (t) { return '<g transform="translate(' + t[1] + ' ' + t[2] + ')"><circle class="teil" r="' + t[3] + '"' + warte(an(t[1]) + 420) + '/></g>'; }).join("") + '</g></g></svg>';
  }
  function sanddornBild() {
    var n = Math.max(dornStufe(dornTage()), S.meta.dornStufe || 1), teile = DORN.slice(0, n), beeren = teile.filter(function (t) { return t[0] === "b"; }).length;
    if (n !== S.meta.dornStufe) { S.meta.dornStufe = n; save("meta"); }
    var bis = Math.max.apply(null, teile.map(function (t) { return t[1]; })), anteil = n >= 15 ? 100 : Math.min(100, Math.round((bis + 10 - 40) / 2.22)), zu = Math.min(1, (n - 1) / 9);
    var b = 150 + 170 * zu, h = b * 150 / 320, x = -3 * (1 - zu), y = (112 - h * 0.5) * (1 - zu); // anfangs nah dran, später der ganze Zweig
    var bl = function (t) { return '<path transform="translate(' + t[1] + ' ' + t[2] + ') rotate(' + t[3] + ')" d="' + dornBlatt(t[4]) + '" class="b' + t[0] + '"/>'; };
    return '<figure class="sanddorn"><svg viewBox="' + [x, y, b, h].map(function (v) { return Math.round(v * 10) / 10; }).join(" ") + '" aria-hidden="true"><path class="zw" pathLength="100" stroke-dasharray="' + anteil + ' 200" d="M40 108C96 104 160 92 262 50"/>' + (n >= 7 ? '<path class="zw" d="M118 100C' + (n >= 9 ? '140 112 160 116 184 114' : '126 105 134 109 142 111') + '"/>' : '') +
      teile.filter(function (t) { return t[0] !== "b"; }).map(bl).join("") + '<g class="be">' + teile.filter(function (t) { return t[0] === "b"; }).map(function (t) { return '<circle cx="' + t[1] + '" cy="' + t[2] + '" r="' + t[3] + '"/>'; }).join("") + '</g></svg>' +
      '<figcaption>Dein Sanddorn: ' + (beeren === 1 ? 'eine Beere' : beeren + ' Beeren') + (n < DORN.length ? '. Er wächst mit der Zeit weiter.' : '. Voll ausgewachsen.') + '</figcaption></figure>';
  }
  function memeHtml(m, st) {
    if (!m) return sanddornBild();
    var w = { gesamt: (S.lernen && S.lernen.rezepte) || 0, prozent: Math.round(st.fuellstand * 100), tage: st.tage, meldungen: st.meldungen };
    var f = function (t) { return esc(t.replace(/\{(\w+)\}/g, function (_, k) { return w[k]; })); };
    return '<button class="meme" data-a="meme-next" data-id="' + m.id + '" aria-label="Meme: ' + f(m.o) + ' – ' + f(m.u) + '. Antippen für ein anderes.">' + '<img src="memes/' + encodeURIComponent(m.bild) + '" alt="" loading="eager">' + (m.o ? '<span class="meme-o" aria-hidden="true">' + f(m.o) + '</span>' : '') + (m.u ? '<span class="meme-u" aria-hidden="true">' + f(m.u) + '</span>' : '') + '</button>';
  }
  function lernPopup(memeId) {
    var st = lernStand(), alle = MEME_ORDNER.liste, m = memeId ? (alle.filter(function (x) { return x.id === memeId; })[0] || memeWahl(st.grund)) : memeWahl(st.grund, S.meta.lernMeme);
    if (m) { S.meta.lernMeme = m.id; save("meta"); }
    var teile = [[st.rezepte, "neue Rezepte", "neues Rezept"], [st.fehler, "Probleme beim Teilen", "Problem beim Teilen"], [st.abweichungen, "Nährwert-Abweichungen", "Nährwert-Abweichung"], [st.titel, "geänderte Titel", "geänderter Titel"]].filter(function (t) { return t[0]; }).map(function (t) { return t[0] + " " + (t[0] === 1 ? t[2] : t[1]); });
    sheet(memeHtml(m, st) +
      '<h2>' + esc(lernTitel(st)) + '</h2>' +
      '<p class="small">' + (st.dringend ? 'Bei ' + st.protokollMax + ' Einträgen oder rund ' + kbText(st.groesseMax) + ' überschreibt die App die ältesten Einträge – dann geht Gelerntes verloren.' : 'Schick Jakob, was die App gelernt hat. Er prüft es, und mit dem nächsten Update wird die Kombüse für alle schlauer.') + '</p>' +
      '<div class="group" style="padding:14px 16px">' + lernFuellstand(st) + (teile.length ? '<p class="small" style="margin:8px 0 0">Dabei: ' + esc(teile.join(" · ")) + '</p>' : '') + '</div>' +
      '<button class="btn accent" data-a="lern-send">' + ic("share") + 'An Jakob schicken</button>' +
      (st.darfSpaeter ? '<button class="btn soft" data-a="lern-later">Später' + (st.spaeterUebrig < 3 ? ' (noch ' + st.spaeterUebrig + '×)' : '') + '</button>'
        : '<button class="btn soft" data-a="close-sheet">Schließen</button><p class="small muted" style="padding-inline:4px">' + (st.dringend ? 'Der Hinweis bleibt auf der Startseite, bis du schickst.' : 'Dreimal verschoben – der Hinweis bleibt jetzt auf der Startseite, bis du schickst.') + '</p>') +
      '<p class="small muted" style="padding-inline:4px">Nichts über dich, keine Fotos. Du wählst selbst, wie (z. B. WhatsApp oder Mail an Jakob).</p>');
  }
  // höchstens einmal am Tag von selbst zeigen, nie mitten in einem Import oder über einem anderen Fenster
  function lernPopupPruefen() {
    dornTage(); // ab hier wächst der Sanddorn
    if (!S.lernen || einwilligungFehlt() || !S.prefs.onboarded) return;
    var heute = new Date().toISOString().slice(0, 10), versuche = 0;
    if (S.meta.lernPopupTag === heute || !lernStand().faellig) return;
    (function zeigen() {
      var frei = ebeneFrei() && !UI.detail && !UI.cook && !UEB.laeuft && UI.tab === "rezepte";
      if (!frei) { if (versuche++ < 20) setTimeout(zeigen, 3000); return; }
      if (!lernStand().faellig) return;
      S.meta.lernPopupTag = heute; save("meta"); memeOrdnerLaden().then(function () { lernPopup(); });
    })();
  }
  function lernSenden() {
    var data = K.lernExport(S.lernen, lernMeta());
    var text = JSON.stringify(data, null, 1), name = "Kombuese-Gelerntes-" + data.datum + ".json";
    var done = function () { K.lernGesendetMerken(S.lernen, K.lernExport(S.lernen, lernMeta(true))); S.lernen.rezepteSeitSenden = 0; delete S.lernen.nutzung; S.lernen.gesendetAm = Date.now(); S.meta.lernSpaeter = null; save("meta"); (S.lernen.fehler || []).forEach(function (f) { f.gesendet = true; }); (S.lernen.protokoll || []).forEach(function (x) { x.gesendet = true; delete x.beschreibung; }); (S.lernen.titel || []).forEach(function (x) { x.gesendet = true; }); (S.lernen.naehrwertAbweichungen || []).forEach(function (x) { x.gesendet = true; }); (S.lernen.fehler || []).forEach(function (x) { delete x.beschreibung; }); save("lernen"); closeSheet(); render(); toast("Danke! Gelerntes geteilt"); };
    try {
      var file = new File([text], name, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: "Kombüse: Gelerntes für Jakob", text: "Gelerntes aus meiner Kombüse (nur Regeln, keine Rezepte)" }).then(done, function () { /* abgebrochen */ }); return; }
    } catch (x) { /* weiter */ }
    copy(text, "Gelerntes kopiert – bitte in WhatsApp oder Mail an Jakob einfügen"); done();
  }
  // Neuer Analyse-Kern: alle Rezepte einmal neu auswerten (Favorit, Titel von dir, „gekocht“ bleiben)
  // Nach einem Update liest die App alle Rezepte neu – in kleinen Portionen, damit sie sofort bedienbar ist (300 Rezepte: vorher mehrere Sekunden leerer Bildschirm).
  // Wird sie dabei geschlossen, beginnt sie beim nächsten Start von vorn; S.meta.kern gilt erst, wenn alle fertig sind.
  function reanalyseAll(fertig) {
    if (S.meta.kern === K.VERSION) { fertig(0); return; }
    var ids = Object.keys(S.recipes).filter(function (id) { return S.recipes[id].input; }), first = !S.meta.kern, i = 0, n = 0;
    (function weiter() {
      var t = Date.now();
      while (i < ids.length && Date.now() - t < 30) { var e = S.recipes[ids[i++]]; if (e && e.input) try { reanalyse(e); n++; } catch (x) { /* Rezept bleibt wie es war */ } }
      if (i < ids.length) { setTimeout(weiter, 12); return; }
      S.meta.kern = K.VERSION; save("meta"); if (n) save("recipes"); planTermine.l = null; fertig(first ? 0 : n);
    })();
  }

