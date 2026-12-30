  // ------------------------------------------------------------------ Sicherheit: alles von außen läuft durch diese Prüfungen (Regeln: SICHERHEIT.md)
  // „Von außen“ = Sicherungsdatei, geteilte Links, Kurzbefehl, Instagram-Export, Open Food Facts, Blogs, später Server und Angebote.
  function sichereUrl(u) { u = String(u == null ? "" : u).trim().replace(/^www\./i, "https://www."); return /^https?:\/\/[^\s\/]/i.test(u) ? u.slice(0, 2000).replace(/[\s"<>\\]/g, encodeURIComponent) : ""; } // nur Web-Adressen, nie javascript: oder data:
  function sicheresBild(b) { return typeof b === "string" && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(b) ? b : ""; }
  function istObjekt(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
  function jsonLesen(text, maxMB) { // fremdes JSON: Größe begrenzt, keine Schlüssel, die Grundbausteine von JavaScript verändern
    if (String(text).length > (maxMB || 5) * 1048576) throw new Error("zu groß");
    return JSON.parse(text, function (k, v) { return k === "__proto__" || k === "constructor" || k === "prototype" ? undefined : v; });
  }
  // Felder, die Zahlen sein müssen. Sie stehen im Bild ohne esc(), deshalb darf dort nie Text ankommen.
  var ZAHLFELD = /^(addedAt|updatedAt|at|cooked|lastCooked|servings|time[A-Z][a-z]+|amount|amountMax|anzahl|grams|gramm|kcal|fat|satFat|carbs|sugar|fiber|protein|salt|minuten|g|verworfen|erstellt|index|score|perServing|matched|total)$/;
  function zahlenPruefen(x, tiefe) { // Text in einem Zahlenfeld, der wie HTML aussieht, wird entfernt; alles andere bleibt unverändert
    if (!x || typeof x !== "object" || tiefe > 12) return x;
    Object.keys(x).forEach(function (k) { var v = x[k]; if (typeof v === "string" || Array.isArray(v) && ZAHLFELD.test(k)) { if (ZAHLFELD.test(k) && /[<>"]/.test(String(v))) x[k] = null; } else zahlenPruefen(v, (tiefe || 0) + 1); });
    return x;
  }
  // Sehr alte Rezepte, denen Zutaten oder Schritte ganz fehlen: ergänzen statt löschen (27.12.2026). true = aus der gemerkten Beschreibung neu lesen
  function rezeptErgaenzen(e) {
    if (!istObjekt(e) || !(istObjekt(e.input) && typeof e.input.caption === "string" || istObjekt(e.recipe) && typeof e.recipe.title === "string")) return false;
    var r = e.recipe == null ? e.recipe = {} : e.recipe, n = 0; if (istObjekt(r)) ["ingredients", "steps"].forEach(function (k) { if (r[k] == null) { r[k] = []; n++; } });
    return n > 0 && !!e.input;
  }
  function rezeptSichern(e, id) { // Eintrag aus S.recipes: Form prüfen, Adressen säubern; null = unbrauchbar
    if (!istObjekt(e) || !istObjekt(e.recipe) || !Array.isArray(e.recipe.ingredients) || !Array.isArray(e.recipe.steps)) return null;
    var r = zahlenPruefen(e).recipe, s = r.source = istObjekt(r.source) ? r.source : {};
    r.ingredients = r.ingredients.filter(istObjekt); r.steps = r.steps.filter(function (x) { return typeof x === "string" || istObjekt(x); });
    s.url = sichereUrl(s.url); s.blogUrl = sichereUrl(s.blogUrl); r.links = (Array.isArray(r.links) ? r.links : []).map(sichereUrl).filter(Boolean);
    if (istObjekt(r.elsewhere) && r.elsewhere.url) r.elsewhere.url = sichereUrl(r.elsewhere.url);
    if (istObjekt(e.input)) { ["url", "blogUrl"].forEach(function (k) { if (e.input[k]) e.input[k] = sichereUrl(e.input[k]); }); if (e.input.paket) e.input.paket = paketSichern(e.input.paket); }
    e.id = id; return e;
  }
  function paketSichern(p) { // Rezept aus einem geteilten Link
    if (!istObjekt(p) || p.v !== 1 || !Array.isArray(p.z) || !Array.isArray(p.s)) return null;
    var zeilen = function (l, n, len) { return l.slice(0, n).map(function (x) { return String(x == null ? "" : x).slice(0, len); }); }, zahl = function (x, max) { return +x > 0 && +x <= max ? +x : undefined; };
    return Object.assign({}, p, { t: String(p.t || "").slice(0, 200), z: zeilen(p.z, 200, 300), s: zeilen(p.s, 100, 2000), u: sichereUrl(p.u), b: sichereUrl(p.b), a: String(p.a || "").slice(0, 60), von: String(p.von || "").slice(0, 60), p: zahl(p.p, 500), m: zahl(p.m, 20160) });
  }
  function sicherungPruefen(j) { // ganze Sicherungsdatei: jeder Bereich hat die erwartete Form, Unbrauchbares fällt weg
    if (!istObjekt(j) || j.app !== "rezeptbuch") return null;
    ["recipes", "pantry", "zuord", "fotos", "follow", "plan", "listen", "lernen", "prefs", "shopping", "konto", "kompass"].forEach(function (k) { if (!istObjekt(j[k])) j[k] = {}; }); j.kompass = kompassSichern(j.kompass); j.preise = PreiseKern.pruefen(j.preise);
    var nur = function (o, gut) { Object.keys(o).forEach(function (k) { if (!gut(o[k], k)) delete o[k]; }); };
    nur(j.recipes, function (e, id) { var neu = rezeptErgaenzen(e); e = rezeptSichern(e, id); if (e && neu) try { reanalyse(e, true); } catch (x) { /* bleibt ergänzt */ } return e; }); nur(j.fotos, sicheresBild); nur(j.pantry, istObjekt); zahlenPruefen(j.pantry); nur(j.zuord, istObjekt); zahlenPruefen(j.zuord);
    nur(j.plan, function (l, d) { return /^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(l); }); Object.keys(j.plan).forEach(function (d) { j.plan[d] = j.plan[d].filter(function (id) { return typeof id === "string"; }); });
    nur(j.listen, function (l) { return istObjekt(l) && Array.isArray(l.ids); });
    nur(j.lernen, function (x) { return x != null; });
    if (j.konto.id && !/^[\w-]{4,64}$/.test(j.konto.id)) j.konto = {};
    Object.keys(j.listen).forEach(function (k) { var l = j.listen[k]; l.ids = l.ids.filter(function (x) { return typeof x === "string"; }); if (l.name != null && typeof l.name !== "string") l.name = "Liste"; });
    j.shopping = listeSichern(j.shopping);
    return j;
  }
  // Einkaufsliste aus einer Datei: nur bekannte Felder, Texte gekürzt, Zahlen im Rahmen (27.12.2026)
  function listeSichern(s) {
    var text = function (x, n) { return typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, n) : ""; }, gang = function (g) { return K.AISLES.indexOf(g) !== -1; }, o = { list: [], done: {}, extra: [], weg: {}, gaenge: {}, oft: {} };
    (Array.isArray(s.list) ? s.list : []).slice(0, 500).forEach(function (x) { if (istObjekt(x) && typeof x.id === "string" && x.servings > 0 && x.servings <= 100) o.list.push({ id: x.id, servings: +x.servings }); });
    (Array.isArray(s.extra) ? s.extra : []).slice(0, 500).forEach(function (x) { var t = istObjekt(x) && text(x.t, 60); if (t) o.extra.push(x.gebucht ? { t: t, at: +x.at || 0, gebucht: 1 } : { t: t, at: +x.at || 0 }); });
    ["done", "weg"].forEach(function (f) { if (istObjekt(s[f])) Object.keys(s[f]).slice(0, 2000).forEach(function (k) { if (s[f][k] === true && k.length < 120) o[f][k] = true; }); });
    if (istObjekt(s.gaenge)) Object.keys(s.gaenge).slice(0, 2000).forEach(function (k) { if (gang(s.gaenge[k])) o.gaenge[k.slice(0, 120)] = s.gaenge[k]; });
    if (istObjekt(s.oft)) Object.keys(s.oft).slice(0, 2000).forEach(function (k) { var x = s.oft[k], t = istObjekt(x) && text(x.t, 60); if (t && x.n > 0 && x.n < 1e5) o.oft[k.slice(0, 120)] = { t: t, n: Math.round(x.n), at: +x.at || 0, vk: text(x.vk, 80) }; });
    Object.assign(o, AbgleichKern.sauber(s)); // zuletzt geleerte Listen, Buchungen, Bon-Fingerabdrücke
    if (Array.isArray(s.reihe)) o.reihe = s.reihe.filter(function (g, i, a) { return gang(g) && a.indexOf(g) === i; });
    return o;
  }
  function kompassSichern(k) { var z = function (x) { return x > 1e12 && x < 1e13 ? +x : 0; }; return { l: AusgewogenKern.sauber(k.l), ziele: (Array.isArray(k.ziele) ? k.ziele : []).filter(function (x, i, a) { return typeof x === "string" && AusgewogenKern.ZIELE.some(function (y) { return y[0] === x; }) && a.indexOf(x) === i; }), seit: z(k.seit), gezeigt: z(k.gezeigt), b12: z(k.b12), geleert: z(k.geleert), tipp: /^\d{4}-\d{2}-\d{2}$/.test(k.tipp) ? k.tipp : "" }; }
  function speicherHeilen() { // ein kaputter Eintrag (z. B. aus einer alten Sicherung) darf den Start nie verhindern
    ["recipes", "fotos", "pantry", "plan", "listen", "follow", "zuord", "kompass"].forEach(function (k) { if (!istObjekt(S[k])) S[k] = {}; }); if (!Array.isArray(S.kompass.l)) S.kompass.l = []; S.kompass.l = S.kompass.l.filter(istObjekt); S.preise = PreiseKern.pruefen(S.preise); S.zyklus = ZyklusKern.pruefen(S.zyklus);
    Object.keys(S.recipes).forEach(function (id) { if (rezeptErgaenzen(S.recipes[id])) S.meta.kern = ""; if (!rezeptSichern(S.recipes[id], id)) delete S.recipes[id]; }); // ergänzt → der Start liest neu
    Object.keys(S.fotos).forEach(function (id) { if (!sicheresBild(S.fotos[id])) delete S.fotos[id]; });
    Object.keys(S.pantry).forEach(function (k) { if (!istObjekt(S.pantry[k])) delete S.pantry[k]; });
  }
