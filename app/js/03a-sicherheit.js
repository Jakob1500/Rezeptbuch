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
    Object.keys(x).forEach(function (k) { var v = x[k]; if (typeof v === "string") { if (ZAHLFELD.test(k) && /[<>"]/.test(v)) x[k] = null; } else zahlenPruefen(v, (tiefe || 0) + 1); });
    return x;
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
    ["recipes", "pantry", "zuord", "fotos", "follow", "plan", "listen", "lernen", "prefs", "shopping", "konto", "kompass"].forEach(function (k) { if (!istObjekt(j[k])) j[k] = {}; }); j.kompass = kompassSichern(j.kompass);
    var nur = function (o, gut) { Object.keys(o).forEach(function (k) { if (!gut(o[k], k)) delete o[k]; }); };
    nur(j.recipes, function (e, id) { return rezeptSichern(e, id); }); nur(j.fotos, sicheresBild); nur(j.pantry, istObjekt); zahlenPruefen(j.pantry); nur(j.zuord, istObjekt); zahlenPruefen(j.zuord);
    nur(j.plan, function (l, d) { return /^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(l); }); Object.keys(j.plan).forEach(function (d) { j.plan[d] = j.plan[d].filter(function (id) { return typeof id === "string"; }); });
    nur(j.listen, function (l) { return istObjekt(l) && Array.isArray(l.ids); });
    nur(j.lernen, function (x) { return x != null; });
    if (j.konto.id && !/^[\w-]{4,64}$/.test(j.konto.id)) j.konto = {};
    return j;
  }
  function kompassSichern(k) { var z = function (x) { return x > 1e12 && x < 1e13 ? +x : 0; }; return { l: AusgewogenKern.sauber(k.l), ziele: (Array.isArray(k.ziele) ? k.ziele : []).filter(function (x, i, a) { return typeof x === "string" && AusgewogenKern.ZIELE.some(function (y) { return y[0] === x; }) && a.indexOf(x) === i; }), seit: z(k.seit), gezeigt: z(k.gezeigt), b12: z(k.b12), geleert: z(k.geleert), tipp: /^\d{4}-\d{2}-\d{2}$/.test(k.tipp) ? k.tipp : "" }; }
  function speicherHeilen() { // ein kaputter Eintrag (z. B. aus einer alten Sicherung) darf den Start nie verhindern
    ["recipes", "fotos", "pantry", "plan", "listen", "follow", "zuord", "kompass"].forEach(function (k) { if (!istObjekt(S[k])) S[k] = {}; }); if (!Array.isArray(S.kompass.l)) S.kompass.l = []; S.kompass.l = S.kompass.l.filter(istObjekt);
    Object.keys(S.recipes).forEach(function (id) { if (!rezeptSichern(S.recipes[id], id)) delete S.recipes[id]; });
    Object.keys(S.fotos).forEach(function (id) { if (!sicheresBild(S.fotos[id])) delete S.fotos[id]; });
    Object.keys(S.pantry).forEach(function (k) { if (!istObjekt(S.pantry[k])) delete S.pantry[k]; });
  }
