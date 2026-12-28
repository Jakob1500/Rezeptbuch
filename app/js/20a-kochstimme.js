  // ------------------------------------------------------------------ Kochmodus mit Stimme: vorlesen und Sprachbefehle (Jakob, 25.12.2026)
  // Vorlesen und Zuhören laufen auf dem Gerät (28.12.2026). Zuhören nur nach Antippen, siehe 18d-zuhoeren.js; die Spracherkennung des Browsers wird nie benutzt, sie schickt Ton an Apple oder Google.
  // Jeder verstandene Befehl bekommt eine gesprochene Antwort. „Was ist der nächste Schritt?“ blättert weiter und liest vor, „Was kommt danach?“ sagt nur an. Verstehen: kern/stimme-kern.js
  var STIMME = { liest: false, hoert: false, frage: false, rec: null, status: "", spricht: 0, fehler: 0, schritt: -1, teile: [], pos: 0, laut: 2 };
  var SPRECHEN = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null;
  var STIMME_TEMPO = [0.8, 0.95, 1.1, 1.25], STIMME_LAUT = [0.4, 0.7, 1], KEINE_STIMME = "Hier fehlt eine deutsche Stimme. Antworten stehen nur da.", KEIN_TON = "Ich kann gerade nicht laut sprechen. Tippe auf „Nochmal“.";
  function stimmeTempo() { var t = S.prefs.stimmeTempo; return STIMME_TEMPO[t >= 0 && t < 4 ? t : 1]; }
  function stimmenListe() { try { return SPRECHEN && SPRECHEN.getVoices() || []; } catch (e) { return []; } }
  function stimmeWahl() {
    var l = stimmenListe().filter(function (v) { return /^de\b/i.test(v.lang) && v.localService !== false; }) /* nur Stimmen vom Gerät, sonst ginge der Text ins Netz */, gut = function (v) { return (/premium|enhanced|erweitert|natural/i.test(v.name) ? 4 : 0) + (/^de[-_]DE/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0) + (/anna|petra|markus|viktor|helena|martin/i.test(v.name) ? 1 : 0); };
    return l.sort(function (a, b) { return gut(b) - gut(a); })[0] || null;
  }
  // Ohne Stimmenliste nur bei Apple sprechen: Dort liegt jede Stimme auf dem Gerät. Chrome könnte sonst eine aus dem Netz nehmen
  function stumm() { return !SPRECHEN || !stimmeWahl() && !(!stimmenListe().length && /AppleWebKit/.test(navigator.userAgent) && !/Chrome\/|Android/.test(navigator.userAgent)); }
  function stimmenDa(dann) { // die Liste kommt manchmal erst nach dem ersten Fragen
    if (!SPRECHEN || stimmenListe().length) { dann(); return; } var n = 0, uhr = setInterval(function () { if (stimmenListe().length || ++n > 9) { clearInterval(uhr); dann(); } }, 150);
  }
  function stimmeStill() { var an = STIMME.redet; STIMME.spricht++; STIMME.redet = false; clearInterval(STIMME.notaus); if (SPRECHEN && (an || SPRECHEN.speaking || SPRECHEN.pending)) try { SPRECHEN.cancel(); } catch (e) { /* egal */ } return an; }
  // iPhone: Nach dem Zuhören bleibt der Ton sonst manchmal leise am Hörer. Nur beim Zuhören umstellen, damit reines Vorlesen keine Musik abbricht
  function tonWeg(art) { try { if (navigator.audioSession) navigator.audioSession.type = art; } catch (e) { /* kennt nicht jeder Browser */ } }
  // Das iPhone spricht erst, wenn einmal direkt beim Antippen gesprochen wurde: ein lautloser Punkt
  function stimmeFrei() { if (STIMME.frei || stumm()) return; try { var u = STIMME.punkt = new SpeechSynthesisUtterance("."); u.lang = "de-DE"; u.volume = 0; u.onstart = u.onend = function () { STIMME.frei = true; }; var v = stimmeWahl(); if (v) u.voice = v; SPRECHEN.speak(u); } catch (e) { /* egal */ } }
  // Text oder Liste von Teilen; jeder Teil wird einzeln gesprochen, weil das iPhone lange Texte abbricht. Dabei ist das Mikrofon aus, sonst hört die App sich selbst zu
  function sagen(text, steht) { var l = []; [].concat(text || []).forEach(function (t) { l = l.concat(StimmeKern.haeppchen(StimmeKern.sprechen(t))); }); if (l.length) teileSagen(l, steht || STIMME.status); }
  function dazuSagen(t) { if (STIMME.redet) STIMME.teile.push(StimmeKern.sprechen(t)); else sagen(t); } // unterbricht das Vorlesen nicht
  function teileSagen(l, steht) {
    var redete = stimmeStill(), nr = STIMME.spricht; STIMME.teile = l; STIMME.pos = 0; STIMME.rest = null;
    if (!stimmenListe().length) stimmeFrei();
    stimmenDa(function () {
      if (nr !== STIMME.spricht) return; STIMME.ohneTon = stumm() ? KEINE_STIMME : ""; if (STIMME.ohneTon) { if (!steht) stimmeStatus(l.join(" ")); else stimmeZeigen(); if (STIMME.hoert) hoerenStart(); return; }
      var hoerte = !!STIMME.rec; hoerenPause(); if (STIMME.hoert || hoerte) tonWeg("playback"); STIMME.redet = true; stimmeZeigen();
      var los = function () { teilSagen(0, nr); }; if (STIMME.frei && (redete || hoerte)) setTimeout(los, 150); /* direkt nach cancel() verschluckt Safari sonst die Meldungen */ else los();
    });
  }
  function teilSagen(i, nr) {
    if (nr !== STIMME.spricht) return; if (i >= STIMME.teile.length) { gesagt(nr); return; }
    var t = STIMME.teile[i], v = stimmeWahl(), u = STIMME.satz = new SpeechSynthesisUtterance(t) /* festhalten, sonst geht das Ende verloren */, t0 = Date.now(), lief = false, leer = 0, aus = false; STIMME.pos = i;
    var weiter = function (e) { if (aus || nr !== STIMME.spricht) return; aus = true; clearInterval(STIMME.notaus); if (e && e.error === "not-allowed") { tonFehlt(nr); return; } STIMME.ohneTon = ""; STIMME.frei = true; teilSagen(i + 1, nr); };
    u.lang = "de-DE"; if (v) u.voice = v; u.rate = stimmeTempo(); u.volume = STIMME_LAUT[STIMME.laut]; u.onstart = function () { lief = STIMME.frei = true; }; u.onend = u.onerror = weiter; SPRECHEN.speak(u);
    clearInterval(STIMME.notaus); STIMME.notaus = setInterval(function () { // Ende und Anfang werden nicht immer gemeldet: selbst nachsehen
      if (SPRECHEN.speaking) lief = true; var weg = Date.now() - t0; if (!lief && weg > 5000) { tonFehlt(nr); return; }
      leer = lief && !SPRECHEN.speaking && !SPRECHEN.pending ? leer + 1 : 0; if (leer > 3 && weg > 1500) weiter(); else if (weg > 6000 + t.length * 160) { try { SPRECHEN.cancel(); } catch (e) { /* egal */ } setTimeout(weiter, 150); }
    }, 300);
  }
  function gesagt(nr) { if (nr !== STIMME.spricht) return; clearInterval(STIMME.notaus); STIMME.redet = false; if (STIMME.offen) STIMME.offen.bis = Date.now() + 25000; stimmeZeigen(); if (STIMME.hoert) setTimeout(hoerenStart, 250); }
  function tonFehlt(nr) { STIMME.frei = false; STIMME.ohneTon = KEIN_TON; stimmeStill(); gesagt(STIMME.spricht); } // der nächste Tipp darf wieder direkt sprechen

  // ---- Was gesagt wird
  function kochZutat(r, i, f) { return clean2((i.qty != null && i.qtyEstimated ? "etwa " : "") + mengeVon(i, f) + " " + nameVon(i, f)); }
  function kochJetzt() {
    var c = UI.cook, r = S.recipes[c.id].recipe, cl = cookList(r), x = cl[c.step], f = r.servings ? c.serv / r.servings : 1, da = {};
    var idx = (x.zutaten || K.stepIngredients(r)[x.k] || []).filter(function (n) { if (da[n] || !r.ingredients[n] || r.ingredients[n].weg) return false; return da[n] = 1; });
    return { r: r, cl: cl, x: x, f: f, vor: cl[0].bereitlegen ? 1 : 0, zutaten: idx.map(function (n) { return kochZutat(r, r.ingredients[n], f); }).concat(x.fehlt || []) };
  }
  function liste(l) { return l.length > 1 ? l.slice(0, -1).join(", ") + " und " + l[l.length - 1] : l[0] || ""; }
  function kochAlle(j) { // alle Zutaten, nach Abschnitten („Für die Soße: …“)
    var g = [], l = j.r.ingredients.filter(function (i) { return !i.weg && !i.teilrezept; }), out = []; l.forEach(function (i) { var n = clean2(i.group || ""), a = g[g.length - 1]; if (!a || a.n !== n) g.push(a = { n: n, l: [] }); a.l.push(kochZutat(j.r, i, j.f)); });
    g.forEach(function (a, n) { out = out.concat(StimmeKern.gruppen(a.l, (n ? "" : l.length > 1 ? "Alle " + l.length + " Zutaten: " : "") + (a.n ? a.n.replace(/:$/, "") + ": " : ""))); }); return out;
  }
  function vorherSagen(j) { var v = j.x.vorher || {}, m = {}, l = []; Object.keys(v).forEach(function (n) { if (j.r.ingredients[n].weg) return; if (!m[v[n]]) l.push(v[n]); (m[v[n]] = m[v[n]] || []).push(j.r.ingredients[n].name); }); return l.length ? ["Vor dem Kochen: " + l.map(function (t) { return liste(m[t]) + " " + t; }).join(". ") + "."] : []; }
  function schrittVorlesen(kurz) {
    var j = kochJetzt(), n = UI.cook.step; STIMME.schritt = n; if (!STIMME.redet && STIMME.status) stimmeStatus("");
    var vh = K.vorheizHinweis(j.r), ofen = vh && (vh.schritt === j.x.k || j.x.bereitlegen && j.cl[1] && vh.schritt === j.cl[1].k) ? [vh.text] : [];
    sagen(ofen.concat(j.x.bereitlegen ? (j.zutaten.length ? StimmeKern.gruppen(j.zutaten, "Leg dir alles bereit: ") : "Leg dir alles bereit.").concat(vorherSagen(j)) : (kurz ? "" : "Schritt " + (n + 1 - j.vor) + ". ") + (j.x.h ? j.x.h + ". " : "") + schrittText(j.x.t)), true);
  }
  function schrittGehen(n) { // blättern und vorlesen; „Rückgängig“ führt zurück
    var alt = UI.cook.step, l = cookList(S.recipes[UI.cook.id].recipe).length; UI.cook.step = Math.max(0, Math.min(l - 1, n)); STIMME.schritt = UI.cook.step; renderCook(); kochSpur(); schrittVorlesen();
    if (alt !== UI.cook.step) STIMME.vorher = { tu: function () { schrittGehen(alt); } };
  }
  function uhrSagen(t) { var d = new Date(t); return d.getHours() + " Uhr" + (d.getMinutes() ? " " + d.getMinutes() : ""); }
  function restSagen(ms) { var s = Math.max(0, Math.round(ms / 1000)), m = Math.round(s / 60), h = Math.floor(m / 60), mi = function (x) { return x + (x === 1 ? " Minute" : " Minuten"); }; return s < 90 ? s + " Sekunden" : m < 90 ? mi(m) : h + (h === 1 ? " Stunde" : " Stunden") + (m % 60 ? " und " + mi(m % 60) : ""); }
  function timerName(t) { return t.text.split(" · ")[0]; }
  function eigenerName(t) { return !/^[\d,]+ (?:Min|Sek|Std)\./.test(timerName(t)); }
  function timerFinden(l, name) { if (!name) return l; var z = l.filter(eigenerName).map(function (t) { return { name: timerName(t), t: t }; }); return StimmeKern.zutatFinden(z, name).map(function (x) { return x.t; }); }
  function timerNeu(l) { UI.timers = l; timerMerken(); timerZeigen(); timerLaufen(); }
  function vorSchritt(j, n) { return n + 1 - j.vor; }
  function erstSatz(t) { var s = String(t).split(/(?<=[.!?])\s+/)[0]; if (s.length > 110) { var n = s.lastIndexOf(",", 110); s = s.slice(0, n > 40 ? n : s.lastIndexOf(" ", 110)); } return s.replace(/[.,;:]?$/, "."); }
  // Ein Befehl, egal ob gesprochen oder getippt
  function stimmeBefehl(b) {
    if (!UI.cook || !b) return; var j = kochJetzt(), n = UI.cook.step, letzter = n === j.cl.length - 1, e = S.recipes[UI.cook.id], offen = STIMME.offen; STIMME.offen = null;
    var sag = function (t) { stimmeStatus([].concat(t).join(" ")); sagen(t); }, frag = function (t, was) { STIMME.offen = { b: was, bis: Date.now() + 60000 }; sag(t + " Sag „Ja“ oder „Nein“."); }, zutat = b.zutat ? StimmeKern.zutatFinden(j.r.ingredients.filter(function (i) { return !i.weg; }), b.zutat) : [], nenn = b.zutat ? b.zutat.charAt(0).toUpperCase() + b.zutat.slice(1) : "";
    var laufen = UI.timers.filter(function (x) { return !x.fertig; }), gemeint = timerFinden(UI.timers, b.name), kein = b.name && UI.timers.length ? "Einen Timer für „" + b.name + "“ gibt es nicht." : "Es läuft kein Timer.";
    switch (b.art) {
      case "ja": if (offen && offen.b) stimmeBefehl(Object.assign({ sicher: true }, offen.b)); break;
      case "nein": if (offen && offen.b) sag("Gut, ich lasse alles so."); break;
      case "zeit": if (offen && offen.zeit) stimmeBefehl({ art: "timer", min: b.min, name: offen.zeit === 1 ? "" : offen.zeit }); else frag("Timer auf " + restSagen(b.min * 6e4) + " stellen?", { art: "timer", min: b.min }); break;
      case "rufen": sag("Ja?"); break;
      case "weiter": if (letzter) sag("Das war der letzte Schritt. Tippe auf „Fertig gekocht“."); else schrittGehen(n + 1); break;
      case "zurueck": if (!n) sag("Das ist schon der Anfang."); else schrittGehen(n - 1); break;
      case "schritt": if (b.n > j.cl.length - j.vor) sag("Das Rezept hat nur " + (j.cl.length - j.vor) + " Schritte."); else schrittGehen(b.n - 1 + j.vor); break;
      case "anfang": schrittGehen(0); break;
      case "ende": schrittGehen(j.cl.length - 1); break;
      case "nochmal": schrittVorlesen(true); break;
      case "zutaten": sag(j.zutaten.length ? StimmeKern.gruppen(j.zutaten, "Du brauchst: ") : "Für diesen Schritt brauchst du keine Zutat."); break;
      case "alle-zutaten": sag(j.r.ingredients.length ? kochAlle(j) : "Im Rezept stehen keine Zutaten."); break;
      case "menge": sag(!zutat.length ? "„" + nenn + "“ steht nicht im Rezept." : zutat.some(function (i) { return i.qty != null; }) ? liste(zutat.map(function (i) { return kochZutat(j.r, i, j.f); })) + "." : zutat[0].name + ": Im Rezept steht keine Menge. Nimm es nach Geschmack."); break;
      case "drin": sag(zutat.length ? "Ja: " + liste(zutat.map(function (i) { return kochZutat(j.r, i, j.f); })) + "." : "Nein, „" + nenn + "“ steht so nicht im Rezept. Bei einer Allergie sieh bitte selbst nach."); break;
      case "wann": var idx = zutat.map(function (i) { return j.r.ingredients.indexOf(i); }), wo = j.cl.map(function (x, k) { return !x.bereitlegen && (x.zutaten || []).some(function (z) { return idx.indexOf(z) !== -1 && (x.ergaenzt || []).indexOf(z) === -1; }) ? vorSchritt(j, k) : 0; }).filter(Boolean); sag(!zutat.length ? "„" + nenn + "“ steht nicht im Rezept." : wo.length ? zutat[0].name + ": in Schritt " + liste(wo) + "." + (wo.indexOf(vorSchritt(j, n)) !== -1 ? " Also jetzt." : "") : "Das Rezept sagt nicht, wann: " + zutat[0].name + "."); break;
      case "danach": sag(letzter ? "Danach bist du fertig." : "Danach: " + schrittText(j.cl[n + 1].t)); break;
      case "ueberblick": sag([(j.cl.length - j.vor) + (j.cl.length - j.vor === 1 ? " Schritt." : " Schritte.")].concat(j.cl.filter(function (x) { return !x.bereitlegen; }).map(function (x, k) { return (k + 1) + ": " + erstSatz(schrittText(x.t)); }))); break;
      case "wo": var nach = j.cl.length - 1 - n; sag(j.x.bereitlegen ? "Du legst gerade alles bereit. Danach kommen " + nach + (nach === 1 ? " Schritt." : " Schritte.") : "Schritt " + vorSchritt(j, n) + " von " + (j.cl.length - j.vor) + "." + (nach ? " Danach noch " + (nach === 1 ? "einer." : nach + ".") : " Das ist der letzte.")); break;
      case "gericht": sag("Du kochst: " + titleOf(e) + "."); break;
      case "portionen": sag(j.r.servings ? "Die Mengen sind für " + portionText(UI.cook.serv) + (UI.cook.serv === 1 ? " Portion." : " Portionen.") : "Im Rezept steht nicht, für wie viele es ist."); break;
      case "umrechnen": var alt = UI.cook.serv, neu = b.n || alt * b.mal; if (!j.r.servings) { sag("Das geht nicht. Im Rezept steht nicht, für wie viele es ist."); break; } if (!(neu >= 0.5 && neu <= 50)) { sag("Das ist mir zu viel."); break; }
        UI.cook.serv = neu; STIMME.vorher = { knopf: 1, tu: function () { UI.cook.serv = alt; renderCook(); sag("Wieder für " + portionText(alt) + " Portionen."); } }; renderCook(); sag("Die Mengen sind jetzt für " + portionText(neu) + (neu === 1 ? " Portion." : " Portionen.") + " In den Schritten stehen noch die alten."); break;
      case "geraete": var ge = K.geraete(j.r); sag(ge.length ? "Du brauchst: " + liste(ge) + "." : "Das Rezept nennt kein besonderes Gerät."); break;
      case "temperatur": var g = StimmeKern.grad(j.x.t) || j.cl.map(function (x) { return StimmeKern.grad(x.t); }).filter(Boolean)[0]; sag(g ? g + "." : "Im Rezept steht keine Temperatur."); break;
      case "vorheizen": var vs = j.cl.map(function (x, k) { return /vorheiz|vorgeheizt/i.test(x.t) ? k : -1; }).filter(function (k) { return k >= 0; })[0], vh = K.vorheizHinweis(j.r), gr = vs != null && StimmeKern.grad(j.cl[vs].t) || j.cl.map(function (x) { return StimmeKern.grad(x.t); }).filter(Boolean)[0], auf = gr ? " auf " + gr : ""; if (vs == null && vh) j.cl.forEach(function (x, k) { if (x.k === vh.schritt) vs = k; });
        sag(vs != null ? "Ja, heize den Ofen" + auf + " vor, in Schritt " + vorSchritt(j, vs) + "." : K.geraete(j.r).indexOf("Backofen") !== -1 ? "Vom Vorheizen steht nichts im Rezept." + (gr ? " Der Ofen soll" + auf + "." : "") : "Im Rezept steht nichts von einem Ofen."); break;
      case "dauer": var ort = b.name ? [j.x].concat(j.cl).filter(function (x) { return StimmeKern.zutatFinden(x.t.split(/[^A-Za-zÄÖÜäöüß-]+/).map(function (w) { return { name: w }; }), b.name).length && K.schrittTimer(x.t).length; })[0] || j.x : j.x, d = K.schrittTimer(ort.t); sag(d.length ? liste(d.map(function (x) { return x.text; })) + "." : "In diesem Schritt steht keine Zeit."); break;
      case "dauer-gesamt": var za = zeitAnzeige(e); sag(za.min ? "Insgesamt " + restSagen(za.min * 6e4) + (za.art ? ", " + za.art : "") + "." : "Im Rezept steht keine Gesamtzeit."); break;
      case "uhrzeit": sag("Es ist " + uhrSagen(Date.now()) + "."); break;
      case "fertig-um": var zg = zeitAnzeige(e).min, spaet = laufen.reduce(function (m, x) { return Math.max(m, x.end); }, 0), bis = zg ? Date.now() + zg * 6e4 * (j.cl.length - n) / j.cl.length : 0; sag((spaet ? "Der " + (laufen.length > 1 ? "letzte " : "") + "Timer ist um " + uhrSagen(spaet) + " fertig. " : "") + (bis ? "Das Essen ungefähr um " + uhrSagen(Math.max(bis, spaet)) + ", geschätzt." : spaet ? "" : "Das kann ich nicht sagen. Im Rezept steht keine Zeit.")); break;
      case "timer": var m = b.min || (K.schrittTimer(j.x.t)[0] || {}).min; if (!m) { sag("Wie lange? Sag zum Beispiel „10 Minuten“."); STIMME.offen = { zeit: b.name || 1, bis: Date.now() + 60000 }; break; } var mt = m < 1 ? Math.round(m * 60) + " Sek." : m % 1 || m < 60 ? String(Math.round(m * 10) / 10).replace(".", ",") + " Min." : Math.floor(m / 60) + " Std." + (m % 60 ? " " + m % 60 + " Min." : ""), tn = b.name ? b.name.charAt(0).toUpperCase() + b.name.slice(1, 40) : ""; timerStart(m, (tn ? tn + " · " : "") + mt + " · Schritt " + Math.max(1, vorSchritt(j, n)));
        var neuer = UI.timers[UI.timers.length - 1].id; STIMME.vorher = { tu: function () { timerNeu(UI.timers.filter(function (x) { return x.id !== neuer; })); sag("Der Timer ist wieder weg."); } }; sag("Timer läuft, " + (tn ? tn + ", " : "") + mt); break;
      case "timer-weg": if (!gemeint.length) { sag(kein); break; } var aus = gemeint.filter(function (x) { return x.fertig; }), weg = b.alle || !aus.length ? gemeint : aus; if (weg.length > 1 && weg !== aus && !b.sicher) { frag("Es laufen " + weg.length + " Timer. Alle stoppen?", { art: "timer-weg", name: b.name, alle: true }); break; }
        var vorher = UI.timers.slice(), lief = weg.some(function (x) { return !x.fertig; }); timerNeu(UI.timers.filter(function (x) { return weg.indexOf(x) === -1; })); if (lief) STIMME.vorher = { knopf: 1, tu: function () { timerNeu(vorher.concat(UI.timers.filter(function (x) { return vorher.indexOf(x) === -1; }))); sag(vorher.length > 1 ? "Die Timer laufen wieder." : "Der Timer läuft wieder."); } }; sag((weg.length > 1 ? "Alle Timer gestoppt." : "Timer gestoppt.") + (lief ? " Falls das falsch war, sag „Rückgängig“." : "")); break;
      case "timer-plus": var tp = gemeint.slice().sort(function (x, y) { return y.fertig - x.fertig || x.end - y.end; })[0]; if (!tp) { sag(kein); break; } tp.end = Math.max(Date.now(), tp.end) + b.min * 6e4; tp.fertig = false; timerNeu(UI.timers); sag((eigenerName(tp) ? timerName(tp) + ": noch " : "Verlängert, noch ") + restSagen(tp.end - Date.now()) + "."); break;
      case "timer-rest": var lauf1 = timerFinden(laufen, b.name); if (!lauf1.length && laufen.length) lauf1 = laufen; if (!lauf1.length) { stimmeBefehl({ art: "dauer", name: b.name }); break; } sag(liste(lauf1.map(function (x) { return (lauf1.length > 1 || eigenerName(x) ? timerName(x) + ": " : "") + "noch " + restSagen(x.end - Date.now()); })) + "."); break;
      case "langsamer": case "schneller": var i = S.prefs.stimmeTempo >= 0 ? S.prefs.stimmeTempo : 1, ti = Math.max(0, Math.min(3, i + (b.art === "schneller" ? 1 : -1))); S.prefs.stimmeTempo = ti; save("prefs"); sag(ti === i ? (b.art === "schneller" ? "Schneller geht es nicht." : "Langsamer geht es nicht.") : b.art === "schneller" ? "Ich lese schneller." : "Ich lese langsamer."); break;
      case "lauter": if (STIMME.laut === 2) sag("Lauter geht es nur mit den Tasten am Gerät."); else { STIMME.laut++; sag("Ich spreche lauter."); } break;
      case "leiser": if (!STIMME.laut) sag("Leiser geht es nur mit den Tasten am Gerät."); else { STIMME.laut--; sag("Ich spreche leiser."); } break;
      case "still": if (STIMME.redet) { var r0 = STIMME.teile.slice(STIMME.pos); stimmeStill(); STIMME.rest = r0; stimmeStatus(""); if (STIMME.hoert) setTimeout(hoerenStart, 250); } else sag("Okay."); break;
      case "weiterlesen": if (STIMME.rest) teileSagen(STIMME.rest, true); else schrittVorlesen(true); break;
      case "rueckgaengig": var vz = STIMME.vorher; STIMME.vorher = null; if (vz) vz.tu(); else sag("Da gibt es nichts rückgängig zu machen."); break;
      case "mikro-aus": hoerenAus("Mikrofon ist aus"); sagen("Ich höre nicht mehr zu."); break;
      case "beenden": if (!b.sicher) frag("Kochmodus wirklich beenden?", { art: "beenden" }); else { endCook(); sagen("Kochmodus beendet."); } break;
      case "hilfe": STIMME.hilfe = true; stimmeStatus("Das verstehe ich:"); sagen("Sag zum Beispiel: weiter, zurück, nochmal, alle Zutaten, was brauche ich, wie viel Salz, oder Timer zehn Minuten."); break;
      default: sag("Das habe ich nicht verstanden. Sag es noch mal, oder sag „Hilfe“.");
    }
  }

  // ---- Zuhören
  function hoerenPause() { var r = STIMME.rec; STIMME.rec = null; if (r) r.abort(); }
  function hoerenAus(text) { STIMME.hoert = false; STIMME.offen = null; hoerenPause(); hoerKlangWeg(); tonWeg("auto"); stimmeStatus(text || ""); }
  function essbar(w) { return !/^(?:Sonstiges|Drogerie)/.test(K.guessAisle(w)); }
  function hoerenStart() {
    if (!STIMME.hoert || !UI.cook || STIMME.redet || STIMME.rec || document.hidden) return; if (STIMME.offen && Date.now() > STIMME.offen.bis) STIMME.offen = null; tonWeg("auto");
    var wissen = { zutaten: S.recipes[UI.cook.id].recipe.ingredients.filter(function (i) { return !i.weg; }).map(function (i) { return i.name; }), timer: UI.timers.filter(eigenerName).map(timerName), essbar: essbar, frage: !!(STIMME.offen && STIMME.offen.b) };
    var r = STIMME.rec = new Zuhoerer(StimmeKern.saetze(wissen.zutaten, wissen.frage)), a = "Einen Moment …";
    r.onbereit = function () { if (STIMME.rec !== r || STIMME.gruss) return; STIMME.gruss = true; sagen("Ich höre zu."); }; // zeigt zugleich, ob der Ton an ist
    r.ondenkt = function (ja) { if (STIMME.rec !== r) return; if (ja) { STIMME.davor = STIMME.status; stimmeStatus(a, true); } else if (STIMME.status === a) stimmeStatus(STIMME.davor, true); };
    r.onbefehl = function (x) { if (STIMME.rec !== r) return; var b = StimmeKern.deuten(x, wissen); if (b) { STIMME.fehler = 0; stimmeBefehl(b); } };
    r.onfehler = function (n) {
      if (STIMME.rec !== r) return; if (n === "verboten") { hoerenAus("Das Mikrofon ist nicht erlaubt. Nutze die Knöpfe."); return; }
      hoerenPause(); if (++STIMME.fehler >= 3) hoerenAus("Zuhören klappt gerade nicht. Nutze die Knöpfe."); else setTimeout(hoerenStart, 800);
    };
    r.start();
  }
  function hoerenAn() { S.meta.mikroOk = Date.now(); save("meta"); if (!UI.cook) return; STIMME.frage = false; STIMME.hoert = true; STIMME.fehler = 0; STIMME.gruss = false; if (!STIMME.redet) STIMME.schritt = UI.cook.step; hoerKlang(); stimmeStatus(""); hoerenStart(); }

  // ---- Leiste
  function stimmeStatus(t, hilfeBleibt) { STIMME.status = t || ""; if (t !== "Das verstehe ich:" && !hilfeBleibt) STIMME.hilfe = false; stimmeZeigen(); }
  var STIMME_KNOEPFE = [["nochmal", "Nochmal"], ["zutaten", "Was brauche ich?"], ["alle-zutaten", "Alle Zutaten"], ["danach", "Was kommt danach?"], ["timer", "Timer"], ["hilfe", "Was kann ich sagen?"]];
  var STIMME_HILFE = ["Nächster Schritt · Zurück · Schritt 3", "Nochmal · Was kommt danach?", "Alle Zutaten · Was brauche ich?", "Wie viel Salz? · Ist da Milch drin?", "Timer 8 Minuten · Wie lange noch?", "Wie viel Grad? · Wann ist das fertig?", "Langsamer · Leiser · Rückgängig", "Mikrofon aus · Kochmodus beenden"];
  function stimmeZeigen() {
    var B = $("#stimme"); if (!B) return; var an = STIMME.liest || STIMME.hoert, wo = B.querySelector(".stimmeleiste"), x0 = wo ? wo.scrollLeft : 0, kn = function (k, t) { return '<button class="chip" data-a="stimme-befehl" data-k="' + k + '">' + t + '</button>'; };
    B.innerHTML = (STIMME.frage ? '<div class="note info"><b>Darf Kombüse zuhören?</b><span>Deine Stimme bleibt auf diesem Gerät. Das Mikrofon ist nur im Kochmodus an.</span><div class="btnrow"><button class="btn accent" data-a="stimme-ja">Zuhören</button><button class="btn soft" data-a="stimme-nein">Nein</button></div></div>' : '') +
      (STIMME.status || STIMME.hoert ? '<p class="stimmestatus small" role="status">' + esc(STIMME.status || (STIMME.redet ? "Ich lese vor." : "Ich höre zu. Sag „Weiter“ oder „Hilfe“.")) + '</p>' : '') +
      (STIMME.hilfe ? '<div class="stimmehilfe">' + STIMME_HILFE.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join("") + '</div>' : '') +
      (an && STIMME.ohneTon ? '<p class="stimmestatus small">' + esc(STIMME.ohneTon) + '</p>' : '') +
      '<div class="stimmeleiste">' + (STIMME.redet ? kn("still", "Still") : '') + (STIMME.offen && STIMME.offen.b ? kn("ja", "Ja") + kn("nein", "Nein") : '') + (STIMME.vorher && STIMME.vorher.knopf ? kn("rueckgaengig", "Rückgängig") : '') + (SPRECHEN ? '<button class="chip' + (STIMME.liest ? ' on' : '') + '" data-a="stimme-lesen" aria-pressed="' + STIMME.liest + '">' + ic("laut") + 'Vorlesen</button>' : '') +
      (sprGeht() ? '<button class="chip' + (STIMME.hoert ? ' on' : '') + '" data-a="stimme-hoeren" aria-pressed="' + STIMME.hoert + '">' + ic("mikro") + (STIMME.hoert ? 'Hört zu' : 'Zuhören') + '</button>' : '') +
      (an ? STIMME_KNOEPFE.map(function (k) { return kn(k[0], k[1]); }).join("") : '') + '</div>'; if (x0 && !STIMME.offen) B.querySelector(".stimmeleiste").scrollLeft = x0;
  }
  function stimmeSchritt() { stimmeZeigen(); if ((STIMME.liest || STIMME.hoert) && UI.cook && STIMME.schritt !== UI.cook.step) schrittVorlesen(); }
  function stimmeAlles() { stimmeStill(); stimmenListe(); /* stößt das Laden der Stimmen an */ STIMME.hoert = STIMME.frage = STIMME.hilfe = false; hoerenPause(); hoerKlangWeg(); tonWeg("auto"); if (SPR.werk) sprEnde(); STIMME.status = STIMME.ohneTon = ""; STIMME.schritt = -1; STIMME.offen = STIMME.vorher = STIMME.rest = null; }
  function stimmeKlick(a, el) {
    if (a === "stimme-lesen") { STIMME.liest = S.prefs.vorlesen = !STIMME.liest; save("prefs"); stimmeStatus(""); if (STIMME.liest) schrittVorlesen(); else { stimmeStill(); stimmeZeigen(); if (STIMME.hoert) setTimeout(hoerenStart, 250); } }
    else if (a === "stimme-hoeren") { stimmeFrei(); tonAn(); /* damit ein gesprochener Timer später klingeln darf */ if (STIMME.hoert) { stimmeStill(); hoerenAus(""); } else if (!sprBereit()) { hoerKlang(); SPR.nach = hoerenAn; sprFrage(); } else if (!S.meta.mikroOk) { STIMME.frage = !STIMME.frage; stimmeZeigen(); } else hoerenAn(); }
    else if (a === "stimme-ja") { stimmeFrei(); hoerenAn(); }
    else if (a === "stimme-nein") { STIMME.frage = false; stimmeZeigen(); }
    else stimmeBefehl({ art: el.dataset.k });
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) { stimmeStill(); hoerenPause(); } else if (UI.cook || UI.laden) { wachAn(); if (STIMME.hoert) hoerenStart(); } });
  // Bildschirm anlassen (Kochmodus, Laden-Modus); das iPhone vergisst es, sobald die App in den Hintergrund geht
  function wachAn() { try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { if (UI.cook || UI.laden) wakeLock = w; else w.release(); }, function () {}); } catch (x) { /* optional */ } }
  function wachAus() { try { if (wakeLock) wakeLock.release(); } catch (x) { /* egal */ } wakeLock = null; }
