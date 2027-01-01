  // ------------------------------------------------------------------ Sicherung (eine Datei, wird ersetzt)
  // ------------------------------------------------------------------ Lokales Profil („Konto“, Jakob 11.12.)
  // Das Profil lebt nur auf den Geräten des Nutzers. Eine zufällige Profil-Nummer verbindet Geräte über die Sicherungsdatei.
  // Später kann ein Server-Abgleich dazukommen: gleiche Schnittstelle (senden/laden), Inhalt Ende-zu-Ende verschlüsselt, Server in der EU.
  function neueId() { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* weiter */ } return "k" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function kontoSicherstellen() {
    if (S.konto && S.konto.id) return;
    S.konto = { id: neueId(), erstellt: Date.now(), abgleich: "datei", server: null, geraete: 1 };
    save("konto");
  }
  function kontoNummer() { var id = String((S.konto && S.konto.id) || "").replace(/[^a-z0-9]/gi, "").toUpperCase(); return id ? "K-" + id.slice(0, 4) + "-" + id.slice(4, 8) : "–"; }
  function backupData(fuerStand, mitCode) { // Zyklus nur in der verschlüsselten Datei (Jakob, „Nächste Schritte“)
    return JSON.stringify({ app: "rezeptbuch", version: 1, erstellt: new Date().toISOString(), konto: S.konto ? { id: S.konto.id, erstellt: S.konto.erstellt } : null, recipes: S.recipes, pantry: S.pantry, shopping: S.shopping, follow: S.follow, zuord: S.zuord, lernen: S.lernen, prefs: S.prefs, plan: S.plan, listen: S.listen, fotos: fuerStand ? {} : S.fotos, kompass: fuerStand ? undefined : S.kompass, zyklus: mitCode && S.zyklus ? zyDaten() : undefined, preise: S.preise, portionen: S.meta.portionen || {}, planOk: S.meta.planOk || {}, esser: S.meta.esser || {}, produkte: S.meta.produkte || {} }, null, 0);
  }
  function doBackup() {
    if (/claude|claudeusercontent/.test(location.hostname)) { toast("Sichern funktioniert in der installierten App, nicht in dieser Vorschau"); return; }
    if (!tresorFragen("backup")) sicherungText().then(sicherungAblegen, function () { toast("Sichern ist hier nicht möglich"); });
  }
  function sicherungAblegen(text) {
    var name = "Kombuese-Sicherung.json";
    var done = function () { S.meta.lastBackup = Date.now(); save("meta"); render(); toast("Gesichert"); };
    try {
      var file = new File([text], name, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: name }).then(done, function () { /* abgebrochen */ });
        return;
      }
    } catch (e) { /* weiter mit Download */ }
    try {
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); done();
    } catch (e) { toast("Sichern ist hier nicht möglich"); }
  }
  // Name, Haushalt, Ernährung, Küche … auf ein neues Gerät; nur bekannte Felder in der erwarteten Form (25.12.2026)
  function persoenlichesUebernehmen(p, portionen) {
    if (!istObjekt(p)) return; S.meta.portionen = portionenSichern(portionen); save("meta"); var P = S.prefs, texte = function (l, n) { return Array.isArray(l) ? l.filter(function (x) { return typeof x === "string"; }).map(function (x) { return x.slice(0, 40); }).slice(0, n) : null; };
    if (typeof p.name === "string") P.name = p.name.slice(0, 60);
    if (p.persons >= 1 && p.persons <= 12) P.persons = Math.round(p.persons);
    if (Array.isArray(p.kinder)) P.kinder = KI.sauber(p.kinder); if (istObjekt(p.kindAus)) { P.kindAus = {}; KI.WARNEN.forEach(function (w) { if (p.kindAus[w[0]] === true) P.kindAus[w[0]] = true; }); } if (typeof p.kindKompass === "boolean") P.kindKompass = p.kindKompass; var km = texte(p.kindMag, 30); if (km) P.kindMag = km;
    if (/^(alles|pescetarisch|vegetarisch|vegan)$/.test(p.diet)) P.diet = p.diet;
    if ([0, 20, 30, 45].indexOf(p.zeitWoche) !== -1) P.zeitWoche = p.zeitWoche;
    if (/^(einsteiger|geuebt|profi)$/.test(p.niveau)) P.niveau = p.niveau;
    if (/^(de|en)$/.test(p.titelSprache)) P.titelSprache = p.titelSprache;
    if (/^(system|hell|dunkel)$/.test(p.theme)) P.theme = p.theme;
    if (/^(aus|ausgewogen|zahlen)$/.test(p.kompass)) P.kompass = p.kompass;
    ["nutrition", "pruefen", "showOriginal", "onboarded", "kompassTipp"].forEach(function (k) { if (typeof p[k] === "boolean") P[k] = p[k]; });
    ["tassenOriginal", "vorlesen"].forEach(function (k) { if (typeof p[k] === "boolean") P[k] = p[k]; }); if ([0, 1, 2, 3].indexOf(p.stimmeTempo) !== -1) P.stimmeTempo = p.stimmeTempo;
    if (typeof p.erstbefragung === "number") P.erstbefragung = p.erstbefragung; if (istObjekt(p.einf)) { P.einf = {}; EINF_FRAGEN.forEach(function (k) { if (p.einf[k] === true) P.einf[k] = true; }); }
    var g = texte(p.geraete, 80), e = texte(p.geraeteEigen, 30); if (g) P.geraete = K.geraeteUmstellen(g); if (e) P.geraeteEigen = e;
    if (istObjekt(p.funktionen)) { P.funktionen = {}; FUNKTIONEN.concat(FUNKTIONEN_EXTRA, FUNKTIONEN_SPAREN).forEach(function (f) { if (typeof p.funktionen[f[0]] === "boolean") P.funktionen[f[0]] = p.funktionen[f[0]]; }); }
    if (istObjekt(p.orte)) { P.orte = {}; Object.keys(p.orte).slice(0, 2000).forEach(function (k) { if (typeof p.orte[k] === "string") P.orte[k] = p.orte[k].slice(0, 40); }); }
    if ([1, 2, "egal"].indexOf(p.sparLaeden) !== -1) P.sparLaeden = p.sparLaeden; if (p.sparBudget > 0 && p.sparBudget <= 1e7) P.sparBudget = Math.round(p.sparBudget);
    if (Array.isArray(p.kacheln)) P.kacheln = texte(p.kacheln, 20);
    save("prefs"); applyTheme();
  }
  // Neues Gerät: Gekochtes und „Wer isst mit?“ der Woche, zugeordnete Strichcodes, gelernte Abteilungen; nur in der erwarteten Form (27.12.2026)
  function merkerUebernehmen(j) {
    var tage = function (o, gut) { var r = {}; if (istObjekt(o)) Object.keys(o).slice(0, 500).forEach(function (k) { if (/^\d{4}-\d{2}-\d{2}\|/.test(k) && Object.prototype.hasOwnProperty.call(S.recipes, k.slice(11)) && gut(o[k])) r[k] = o[k]; }); return r; };
    S.meta.planOk = tage(j.planOk, function (x) { return x === 1; }); S.meta.esser = tage(j.esser, function (x) { return x === "gross" || x === "kind"; });
    if (istObjekt(j.produkte)) { S.meta.produkte = S.meta.produkte || {}; Object.keys(j.produkte).slice(0, 2000).forEach(function (c) { var x = j.produkte[c], p = {}; if (!/^\d{6,14}$/.test(c) || !istObjekt(x) || typeof x.key !== "string" || typeof x.name !== "string") return;
      ["key", "name", "allgemein", "produkt"].forEach(function (f) { if (typeof x[f] === "string") p[f] = x[f].slice(0, 160); }); if (K.AISLES.indexOf(x.gang) !== -1) p.gang = x.gang; p.g = x.g > 0 && x.g < 1e5 ? +x.g : null; if (x.selbst === true) p.selbst = true; S.meta.produkte[c] = p; }); }
    var g = istObjekt(j.lernen) && j.lernen.gaenge; if (istObjekt(g)) { S.lernen.gaenge = {}; Object.keys(g).slice(0, 2000).forEach(function (k) { if (K.AISLES.indexOf(g[k]) !== -1) S.lernen.gaenge[k.slice(0, 120)] = g[k]; }); save("lernen"); }
    save("meta");
  }
  function restore(text, mitCode) {
    var j; try { j = sicherungPruefen(jsonLesen(text, 300)); } catch (e) { toast("Die Datei ist keine Kombüse-Sicherung"); return; }
    if (!j) { toast("Die Datei ist keine Kombüse-Sicherung"); return; }
    var frisch = !Object.keys(S.recipes).some(function (k) { return !S.recipes[k].example; }); // neues Gerät ohne eigene Rezepte
    // Profil übernehmen: neues Gerät ohne eigene Rezepte wird Teil desselben Profils
    if (j.konto && j.konto.id && S.konto && j.konto.id !== S.konto.id) {
      if (frisch) { S.konto.id = j.konto.id; S.konto.erstellt = j.konto.erstellt || S.konto.erstellt; S.konto.geraete = (S.konto.geraete || 1) + 1; }
      else { S.konto.verknuepft = (S.konto.verknuepft || []).filter(function (x) { return x !== j.konto.id; }).concat([j.konto.id]); }
      save("konto");
    }
    var added = 0, newer = 0;
    Object.keys(j.recipes || {}).forEach(function (id) {
      var a = S.recipes[id], b = j.recipes[id];
      if (!a) { S.recipes[id] = b; added++; } else if ((b.updatedAt || 0) > (a.updatedAt || 0)) { S.recipes[id] = b; newer++; }
    });
    Object.keys(j.pantry || {}).forEach(function (k) { var a = S.pantry[k], b = j.pantry[k]; if (!a || (b.at || 0) > (a.at || 0)) S.pantry[k] = b; });
    V.umstellen(S.pantry, function (k) { return gangFuer(V.anzeige(k)); });
    Object.keys(j.zuord || {}).forEach(function (k) { if (!S.zuord[k]) S.zuord[k] = j.zuord[k]; });
    Object.keys(j.fotos || {}).forEach(function (k) { if (!S.fotos[k]) S.fotos[k] = j.fotos[k]; }); // Fotos vom Essen (eigene)
    Object.keys(j.follow || {}).forEach(function (k) { if (!S.follow[k]) S.follow[k] = j.follow[k]; });
    if (frisch) persoenlichesUebernehmen(j.prefs, j.portionen);
    if (j.preise.p.length || j.preise.o) { S.preise = PK.angeboteMerken(PK.merken(j.preise, PK.pruefen(S.preise).p), PK.pruefen(S.preise).o); save("preise"); }
    if (j.kompass.l.length || j.kompass.ziele.length) { var kpD = kpDaten(), kpDa = {}; kpD.l.forEach(function (x) { kpDa[x.t] = 1; }); kpD.l = kpD.l.concat(j.kompass.l.filter(function (x) { return !kpDa[x.t]; })); if (frisch) { kpD.ziele = j.kompass.ziele; kpD.seit = j.kompass.seit; kpD.b12 = j.kompass.b12; } save("kompass"); }
    if (Array.isArray(j.shopping && j.shopping.list)) j.shopping.list.forEach(function (x) { if (istObjekt(x) && S.recipes[x.id] && x.servings > 0 && x.servings <= 100 && !S.shopping.list.some(function (y) { return y.id === x.id; })) { S.shopping.list.push({ id: x.id, servings: +x.servings }); save("shopping"); } });
    if (frisch && istObjekt(j.lernen) && j.lernen.app === "rezeptbuch-lernen") { // neues iPhone: alles Gelernte, nur in der erwarteten Form
      var LN = K.neuerLernspeicher(); Object.keys(LN).forEach(function (k) { var w = j.lernen[k]; if (k !== "nutzung" && w != null && typeof w === typeof LN[k] && Array.isArray(w) === Array.isArray(LN[k]) && typeof w !== "string") S.lernen[k] = w; }); if (istObjekt(j.lernen.kategorien)) S.lernen.kategorien = j.lernen.kategorien; if (Array.isArray(j.lernen.zeitFaktor)) S.lernen.zeitFaktor = j.lernen.zeitFaktor.filter(function (x) { return x > 0 && x < 20; }).slice(-30); save("lernen");
    } else if (j.lernen && j.lernen.app === "rezeptbuch-lernen") {
      ["ignorieren", "keinSchritt", "istSchritt", "keineZutat", "keineFloskel"].forEach(function (k) { Object.keys(j.lernen[k] || {}).forEach(function (x) { (S.lernen[k] = S.lernen[k] || {})[x] = 1; }); });
      Object.keys(j.lernen.zutatAlias || {}).forEach(function (x) { if (!S.lernen.zutatAlias[x]) S.lernen.zutatAlias[x] = j.lernen.zutatAlias[x]; });
      Object.keys(j.lernen.produkte || {}).forEach(function (x) { S.lernen.produkte = S.lernen.produkte || {}; if (!S.lernen.produkte[x]) S.lernen.produkte[x] = j.lernen.produkte[x]; });
      Object.keys(j.lernen.neueZutaten || {}).forEach(function (x) { S.lernen.neueZutaten = S.lernen.neueZutaten || {}; if (istObjekt(j.lernen.neueZutaten[x]) && !S.lernen.neueZutaten[x]) S.lernen.neueZutaten[x] = j.lernen.neueZutaten[x]; });
      Object.keys(j.lernen.creator || {}).forEach(function (a) { if (!S.lernen.creator[a] || S.lernen.creator[a].n < j.lernen.creator[a].n) S.lernen.creator[a] = j.lernen.creator[a]; });
      save("lernen");
    }
    if (frisch) merkerUebernehmen(j);
    if (mitCode && istObjekt(j.zyklus) && !zyDaten().l.length) { S.zyklus = ZY.pruefen(j.zyklus); zyMerken(); }
    if (designUebernehmen(j.prefs)) { save("prefs"); applyTheme(); }
    if (j.prefs && Array.isArray(j.prefs.ohne)) { j.prefs.ohne.forEach(function (w) { if (!S.prefs.ohne.some(function (x) { return x.toLowerCase() === String(w).toLowerCase(); })) S.prefs.ohne.push(String(w)); }); save("prefs"); }
    if (j.shopping && Array.isArray(j.shopping.extra)) { S.shopping.extra = S.shopping.extra || []; j.shopping.extra.forEach(function (x) { if (x && x.t && !S.shopping.extra.some(function (y) { return y.t === x.t; })) S.shopping.extra.push(x); }); save("shopping"); }
    Object.keys(j.plan || {}).forEach(function (d) { var a = S.plan[d] = S.plan[d] || []; (j.plan[d] || []).forEach(function (id) { if (a.indexOf(id) === -1) a.push(id); }); });
    Object.keys(j.listen || {}).forEach(function (k) { var a = S.listen[k], b = j.listen[k]; if (!a) S.listen[k] = b; else (b.ids || []).forEach(function (id) { if (a.ids.indexOf(id) === -1) a.ids.push(id); }); });
    if (frisch) { ["done", "weg", "gaenge", "oft"].forEach(function (f) { S.shopping[f] = Object.assign({}, j.shopping[f], S.shopping[f]); }); if (j.shopping.reihe && !S.shopping.reihe) S.shopping.reihe = j.shopping.reihe; S.shopping.buch = Object.assign({}, j.shopping.buch, S.shopping.buch); ["letzte", "bons"].forEach(function (f) { if (!(S.shopping[f] || []).length) S.shopping[f] = j.shopping[f]; }); listeAufraeumen(); save("shopping"); } // Abgehaktes, Gänge und Reihenfolge der Liste
    ["recipes", "pantry", "zuord", "follow", "plan", "listen", "fotos"].forEach(save);
    closeSheet(); render(); toast(added + " neu, " + newer + " aktualisiert");
  }

