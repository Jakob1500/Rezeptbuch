  // ------------------------------------------------------------------ Einfügen: ein Weg für alles
  // Kombüse-Link, Text vom Kurzbefehl, Nachricht mit Link, Blog-Link oder Rezepttext. Den Link lädt der Kurzbefehl „In die Kombüse“.
  // Eine Nachricht ist privat: Weiter geht nur der bereinigte Link, gemerkt oder als Problem gespeichert wird sie nie.
  function einfuegen(txt) {
    txt = String(txt || ""); if (geteiltVerarbeiten(txt)) return true;
    var pf = payloadFields(txt); S.meta.awaitShortcut = null; save("meta");
    if (pf) { UI.linkLief = null; if (/^REZEPTBUCH/.test(txt)) { S.meta.shortcutOk = true; save("meta"); } var okP = handleImport(pf, true); render(); window.scrollTo(0, 0); if (!okP) diagSheet("Das Rezept konnte nicht gelesen werden.", txt); return okP; }
    txt = txt.trim(); if (!txt) { pasteSheet("Die Zwischenablage ist leer."); return false; }
    var l = NachrichtKern.links(txt), rezepte = l.filter(function (x) { return x.art === "instagram" || x.art === "blog"; }), rest = l.length ? NachrichtKern.ohneLinks(txt) : txt;
    // Steht das Rezept schon in der Nachricht, braucht es den Link nur noch als Quelle
    var emb = /Gefällt|Liked by|class="Caption"/.test(txt) ? K.parseInstagramEmbed(txt) : null, text = emb ? emb.caption : rest, inp = { caption: text, account: emb ? emb.account : "", url: rezepte.length === 1 ? rezepte[0].url : "" };
    var mr = K.mehrereRezepte(text); if (mr && mr.teile.length >= 2) { mehrereSheet(inp, mr); return true; }
    var res = text.length > 40 ? A(inp).recipe : null;
    if (emb || res && res.ingredients.length >= 3 && (res.steps.length || !rezepte.length)) { startDraft(inp); UI.tab = "neu"; UI.detail = null; render(); return true; }
    if (rezepte.length === 1) { linkHolen(rezepte[0].url); return true; }
    if (rezepte.length) {
      sheet('<h2>Welches Rezept?</h2><div class="group">' + rezepte.slice(0, 12).map(function (x) { var z = NachrichtKern.zeige(x); return '<button class="row" data-a="link-holen" data-t="' + esc(x.url) + '">' + ic("link") + '<span class="main"><span class="title">' + esc(z.titel || z.name) + '</span>' + (z.titel ? '<span class="sub">' + esc(z.name) + '</span>' : '') + '</span>' + ic("chev", "chev") + '</button>'; }).join("") + '</div><button class="btn soft" data-a="close-sheet">Abbrechen</button>');
      return true;
    }
    var n = l[0], satz = !n ? "" : n.art === "netz" ? "Von " + n.name + " kann die App noch nichts holen. Kopiere dort die Beschreibung und füge sie hier ein." : n.art === "profil" ? "Das ist ein Profil. Öffne dort den Beitrag mit dem Rezept und kopiere seinen Link." : n.art === "start" ? "Das ist nur die Startseite von " + n.name + ". Öffne dort das Rezept und kopiere seinen Link." : "Hinter diesem Link steckt kein Rezept, das die App lesen kann.";
    if (satz) { sheet('<h2>Kein Rezept-Link</h2><p class="small">' + esc(satz) + '</p><button class="btn soft" data-a="close-sheet">Schließen</button>'); return false; }
    return null; // weder Link noch erkennbares Rezept
  }
  function linkHolen(u) {
    var nochmal = UI.linkLief === u; UI.pasteText = ""; // schon einmal gestartet, aber noch nichts zurück
    if (S.meta.shortcutOk && !nochmal) { toast("Der Kurzbefehl holt das Rezept …"); UI.linkLief = u; runShortcut(u); render(); return; }
    sheet('<h2>' + (nochmal ? "Noch nicht angekommen" : "Link erkannt") + '</h2><p class="small">' + (nochmal ? 'In der Zwischenablage liegt noch der Link. Warte auf die Meldung „fertig“ oder starte den Kurzbefehl neu.' : 'Das Rezept dahinter holt der Kurzbefehl „' + SC_NAME + '“.') + '</p>' +
      '<button class="btn accent" data-a="sc-run-link" data-t="' + esc(u) + '">' + ic("play") + 'Kurzbefehl starten</button><button class="btn" data-a="setup">Einrichten</button><button class="btn soft" data-a="close-sheet">Schließen</button>');
  }
  function importFromClipboard() {
    var go = function (t) { if (einfuegen(t) === null) { pasteSheet("In der Zwischenablage ist kein Rezept und kein Link."); } };
    try { navigator.clipboard.readText().then(go, function () { pasteSheet(); }); } catch (x) { pasteSheet(); }
  }
  function pasteSheet(warum) {
    sheet('<h2>Einfügen</h2><p class="small">' + (warum ? esc(warum) + ' ' : '') + 'Halte das Feld gedrückt und wähle „Einsetzen“.</p>' +
      '<div class="field"><textarea class="input" id="sharetext" aria-label="Link, Nachricht oder Rezepttext" placeholder="Link, Nachricht oder Rezepttext"></textarea></div>' +
      '<div class="btnrow"><button class="btn" data-a="share-apply">Übernehmen</button><button class="btn soft" data-a="close-sheet">Abbrechen</button></div>');
  }
