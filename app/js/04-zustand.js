  // ------------------------------------------------------------------ Zustand
  var S = { konto: null, fotos: {}, recipes: {}, pantry: {}, shopping: { list: [], done: {}, extra: [] }, follow: {}, zuord: {}, lernen: null, plan: {}, listen: {}, meta: { guides: {}, lastBackup: 0, lastChange: 0, setupAsked: false, examples: false },
    prefs: { name: "", persons: 2, diet: "alles", theme: "system", onboarded: false, nutrition: true, showOriginal: false, ohne: [] } };
  var UI = { tab: "rezepte", detail: null, q: "", filter: {}, servings: {}, showOrig: {}, draft: null, importRes: null, showHave: false, sort: "neu", cook: null, cat: null, ohne: [], timers: [], chip: null, homeSuche: false };

  function entries() { return Object.keys(S.recipes).map(function (id) { return S.recipes[id]; }).filter(function (e) { return !e.verworfen; }).sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); }); }
  function rec(e) { return e.recipe; }
  function titleOf(e) {
    var r = e.recipe || {}, sp = e.titelSprache || S.prefs.titelSprache;
    if (e.userTitle) return e.userTitle;
    if (sp === "en" && r.titleOriginal && r.titleTranslated) return r.titleOriginal;
    if (r.title) return r.title;
    var acc = r.source && r.source.account ? " von @" + r.source.account : "";
    if (r.mehrere && r.mehrere.anzahl) return r.mehrere.anzahl + " Rezepte" + acc;
    return r.keinRezept && acc ? "Beitrag" + acc : "Ohne Titel";
  }
  // Englischer Titel: einmal fragen, ob er deutsch oder englisch heißen soll (Jakob, 21.10.)
  function titelSpracheFragen(id) {
    var e = S.recipes[id], r = e && e.recipe;
    if (!r || e.userTitle || e.titelSprache || S.prefs.titelSprache || !r.titleOriginal || !r.titleTranslated || lower2(r.titleOriginal) === lower2(r.title)) return;
    var versuche = 0;
    (function zeigen() {
      if (($("#layer").innerHTML || $("#coach").innerHTML) && versuche++ < 40) { setTimeout(zeigen, 1200); return; }
      sheet('<h2>Titel auf Deutsch oder Englisch?</h2><p class="small muted">Das Rezept ist auf Englisch. Welcher Titel soll in deiner Kombüse stehen?</p>' +
        '<div class="group"><button class="row" data-a="titel-sprache" data-s="de" data-id="' + esc(id) + '"><span class="main"><span class="sub">Deutsch</span><span class="title">' + esc(r.title) + '</span></span>' + ic("chev", "chev") + '</button>' +
        '<button class="row" data-a="titel-sprache" data-s="en" data-id="' + esc(id) + '"><span class="main"><span class="sub">Englisch (Original)</span><span class="title">' + esc(r.titleOriginal) + '</span></span>' + ic("chev", "chev") + '</button></div>' +
        '<label class="row checkrow"><input type="checkbox" id="ts-immer"><span class="main small">Für alle Rezepte merken. Ändern kannst du das in den Einstellungen.</span></label>');
    })();
  }
  function lower2(x) { return String(x || "").toLowerCase().trim(); }
  // Mehrere Rezepte in einem Beitrag: fragen, welche behalten werden (Jakob, 21.10.)
  function mehrereSheet(input, mr) {
    UI.mehrere = { input: input, mr: mr };
    sheet('<h2>' + mr.anzahl + ' Rezepte in einem Beitrag</h2><p class="small muted">Welche willst du behalten? Jedes wird ein eigenes Rezept.</p>' +
      '<div class="group">' + mr.teile.map(function (t, k) {
        var de = K.translateTitle(K.polishTitle(t.titel)) || t.titel;
        return '<label class="row checkrow"><input type="checkbox" class="mw" data-k="' + k + '" checked><span class="main"><span class="title">' + esc(de) + '</span>' + (lower2(de) !== lower2(t.titel) ? '<span class="sub">' + esc(t.titel) + '</span>' : '') + '</span></label>';
      }).join("") + '</div>' +
      '<button class="btn accent" data-a="mehrere-save">Auswahl speichern</button><button class="btn soft" data-a="mehrere-alle">Alle behalten</button>');
  }

