  // ------------------------------------------------------------------ Einführung beim ersten Start (Jakob, 25.12.2026): erst zeigen, dann fragen – Clip, Kurzbefehl, ausprobieren, Design, zwei Fragen, Einwilligung zum Schluss
  // Jede Seite lässt sich überspringen. Gezählt wird erst nach der Einwilligung. Noch einmal ansehen: Einstellungen → Hilfe und Infos
  var EINF = { i: 0, clip: 0, uhr: null, weg: {}, schritt: 0 };
  var EINF_SEITEN = ["clip", "kurzbefehl", "streichen", "kochen", "design", "personen", "ohne", "einwilligung"];
  var EINF_CLIP = [["Du siehst ein Rezept auf Instagram.", 2200], ["Tippe auf das Teilen-Symbol.", 2000], ["Wähle „In die Kombüse“.", 2400], ["Fertig: Zutaten, Schritte und Nährwerte sind sortiert.", 0]];
  var EINF_ZUTATEN = ["400 g Kichererbsen", "1 Zwiebel", "1 Bund Koriander", "200 ml Kokosmilch"];
  var EINF_KOCHEN = [["Die Zwiebel würfeln und 5 Minuten glasig dünsten.", "5 Min."], ["Kichererbsen und Kokosmilch dazugeben, 10 Minuten köcheln.", "10 Min."], ["Mit Salz und Limette abschmecken.", ""]];
  function einfSeiten() { return UI.einfNochmal ? EINF_SEITEN.slice(0, 7) : EINF_SEITEN; }
  function einfuehrungStart(nochmal) { UI.einfNochmal = !!nochmal; EINF.i = 0; EINF.weg = {}; EINF.schritt = 0; EINF.timer = false; EINF.zahl = {}; einfZeigen(true); }
  function ersterStart() { if (!S.prefs.testEinwilligung && !S.prefs.onboarded && !S.prefs.designGefragt) einfuehrungStart(); else einwilligungSheet(); }
  function einfInhalt(k) {
    if (k === "design") return ['Welches Aussehen gefällt dir?', 'Tippe eins an, du siehst es sofort.', vorlagenWahl() + '<p class="small muted">Farben, Schrift und mehr stellst du später unter „Ich & Haushalt“ selbst zusammen.</p>'];
    if (k === "personen") return ['Für wen kochst du?', 'Darauf rechnet die App alle Mengen um.', '<div class="group" role="radiogroup" aria-label="Personen">' + OB_FRAGEN.persons.werte.map(function (w) { var an = S.prefs.persons === w[0] || w[0] === 5 && S.prefs.persons >= 5; return '<button class="row" role="radio" aria-checked="' + an + '" data-a="einf-personen" data-v="' + w[0] + '"><span class="main"><span class="title">' + w[1] + '</span></span>' + (an ? ic("check") : '') + '</button>'; }).join("") + '</div>'];
    if (k === "ohne") return ['Was isst du nicht?', 'Rezepte damit blendet die App aus.', '<div class="seg" role="group" aria-label="Ernährung">' + OB_FRAGEN.diet.werte.map(function (x) { return '<button data-a="einf-diet" data-v="' + x[0] + '" aria-pressed="' + (S.prefs.diet === x[0]) + '">' + (x[0] === "alles" ? "Alles" : x[0] === "pescetarisch" ? "Pesce\u00adtarisch" : x[0] === "vegetarisch" ? "Vege\u00adtarisch" : x[1]) + '</button>'; }).join("") + '</div><div class="wrapchips">' + OHNE_VORSCHLAG.map(function (w) { var on = S.prefs.ohne.indexOf(w) !== -1; return '<button class="chip' + (on ? " on" : "") + '" data-a="einf-ohne" data-w="' + esc(w) + '" aria-pressed="' + on + '">' + esc(w) + '</button>'; }).join("") + '</div>'];
    if (k === "clip") return ['Willkommen in der Kombüse', 'So holst du Rezepte aus Instagram.', einfClip()];
    if (k === "streichen") return ['Magst du etwas nicht?', 'Tippe auf eine Zutat. Sie wird gestrichen und landet nicht auf der Einkaufsliste.', '<div class="group">' + EINF_ZUTATEN.map(function (z, n) { return '<button class="row' + (EINF.weg[n] ? ' weg' : '') + '" data-a="einf-weg" data-n="' + n + '" aria-pressed="' + !!EINF.weg[n] + '"><span class="main"><span class="title">' + z + '</span></span></button>'; }).join("") + '</div><p class="small muted" role="status">' + (Object.keys(EINF.weg).some(function (n) { return EINF.weg[n]; }) ? 'Noch einmal tippen holt sie zurück.' : 'Probier es aus.') + '</p>'];
    if (k === "kochen") { var s = EINF_KOCHEN[EINF.schritt]; return ['Schritt für Schritt kochen', 'Große Schrift, der Bildschirm bleibt an. Auf Wunsch liest die App vor und hört auf „Weiter“.', '<div class="einfkoch"><span class="small muted">Schritt ' + (EINF.schritt + 1) + ' von 3</span><p>' + s[0] + '</p>' + (s[1] ? '<button class="chip' + (EINF.timer ? ' on' : '') + '" data-a="einf-timer">' + ic("clock") + (EINF.timer ? 'Timer läuft: ' : 'Timer: ') + s[1] + '</button>' : '') + '<div class="btnrow"><button class="btn soft" data-a="einf-schritt" data-d="-1"' + (EINF.schritt ? '' : ' disabled') + '>Zurück</button><button class="btn soft" data-a="einf-schritt" data-d="1"' + (EINF.schritt < 2 ? '' : ' disabled') + '>Weiter</button></div></div>']; }
    if (k === "kurzbefehl") return ['Einmal einrichten', 'Damit „In die Kombüse“ beim Teilen erscheint, lädst du einmal einen Kurzbefehl. Die App führt dich durch, es dauert etwa zwei Minuten.', '<div class="group"><div class="row">' + ic("bolt") + '<span class="main"><span class="title">In die Kombüse</span><span class="sub">Holt Beschreibung, Blog und Ton</span></span></div></div><button class="btn soft" data-a="einf-kurz" aria-pressed="' + !!UI.einfKurz + '">' + (UI.einfKurz ? ic("check") + 'Vorgemerkt, startet am Ende' : 'Gleich am Ende einrichten') + '</button><p class="small muted">Später geht auch: über das Plus unten rechts.</p>'];
    return ['Zum Schluss: Teilnahme am Test', '', einwilligungText()];
  }
  function einfClip() {
    return '<div class="einfclip" data-s="' + EINF.clip + '" aria-hidden="true"><div class="ehandy"><div class="epost"><span class="ekopf"><i></i><u></u></span><span class="ebild"></span><span class="eleiste">' + ic("heart") + '<b>' + ic("share") + '</b></span><u></u><u></u></div><div class="emenu"><u></u><span>' + ic("copy") + 'Kopieren</span><span class="eziel">' + ic("bolt") + 'In die Kombüse</span></div>' +
      '<div class="erezept"><span class="ebild"></span><b>Kichererbsen-Curry</b><span>400 g Kichererbsen</span><span>200 ml Kokosmilch</span><span>1 Zwiebel</span></div><em></em></div></div><p class="einftext" role="status">' + EINF_CLIP[EINF.clip][0] + '</p>' + (EINF.clip === 3 ? '<button class="btn soft" data-a="einf-nochmal">Noch einmal ansehen</button>' : '<button class="btn soft" data-a="einf-clip-weiter">Weiter im Clip</button>');
  }
  function einfUhr() { clearTimeout(EINF.uhr); var d = EINF_CLIP[EINF.clip][1]; if (d && einfSeiten()[EINF.i] === "clip") EINF.uhr = setTimeout(function () { if (!$("#layer .einf") || einfSeiten()[EINF.i] !== "clip") return; EINF.clip++; einfClipSetzen(); }, d); }
  function einfClipSetzen() { var c = $("#layer .einfclip"); if (!c) return; c.dataset.s = EINF.clip; $("#layer .einftext").textContent = EINF_CLIP[EINF.clip][0]; if (EINF.clip === 3) { var b = $('#layer [data-a="einf-clip-weiter"]'); if (b) b.outerHTML = '<button class="btn soft" data-a="einf-nochmal">Noch einmal ansehen</button>'; } einfUhr(); }
  function einfZeigen(neu) {
    var l = einfSeiten(), k = l[EINF.i], x, letzte = k === "einwilligung"; clearTimeout(EINF.uhr); if (k === "clip" && neu) EINF.clip = 0; x = einfInhalt(k);
    var alt = $("#layer .einf"), y = alt && !neu ? alt.querySelector(".einfbody").scrollTop : 0; if (!alt) ebeneMerken();
    var html = '<div class="einfkopf"><span class="dots" aria-label="Seite ' + (EINF.i + 1) + ' von ' + l.length + '" role="img">' + l.map(function (q, n) { return '<i' + (n <= EINF.i ? ' class="on"' : '') + '></i>'; }).join("") + '</span>' + (letzte ? '' : '<button class="link" data-a="einf-ende">' + (UI.einfNochmal ? 'Schließen' : 'Alles überspringen') + '</button>') + '</div>' +
      '<div class="einfbody" data-k="' + k + '"><h1>' + x[0] + '</h1>' + (x[1] ? '<p class="muted">' + x[1] + '</p>' : '') + x[2] + '</div>' +
      '<div class="einffuss">' + (EINF.i ? '<button class="btn soft" data-a="einf-zurueck">Zurück</button>' : '') + (letzte ? '<button class="btn accent" data-a="einwilligung-ok">Einverstanden</button>' : '<button class="btn accent" data-a="einf-weiter">' + (UI.einfNochmal && EINF.i === l.length - 1 ? 'Fertig' : 'Weiter') + '</button>') + '</div>';
    if (alt) alt.innerHTML = html; else { $("#layer").innerHTML = '<div class="dstart einf" role="dialog" aria-modal="true" aria-label="Einführung" tabindex="-1">' + html + '</div>'; ebeneRein("dstart"); }
    var b = $("#layer .einfbody"); b.scrollTop = y; if (neu) { try { $("#layer .einf").focus({ preventScroll: true }); } catch (e) { /* egal */ } if (alt) rein(b, "translateY(8px)", 200); } if (k === "clip") einfUhr();
  }
  // Nach der Einwilligung: wie oft welche Seite angesehen wurde (nur Anzahl)
  function einfZaehlen() { var N = nutzungSpeicher(); if (!N || !EINF.zahl) return; Object.keys(EINF.zahl).forEach(function (k) { N.an["Einführung: " + k] = (N.an["Einführung: " + k] || 0) + EINF.zahl[k]; }); EINF.zahl = null; save("lernen"); }
  function einfZu() { clearTimeout(EINF.uhr); var kurz = UI.einfKurz; UI.einfKurz = false; ebeneWeg(); render(); if (kurz) setTimeout(function () { coachStarten("teilen"); }, 500); }
  function einfKlick(a, el) {
    var k = einfSeiten()[EINF.i], z = EINF.zahl = EINF.zahl || {};
    if (a === "einf-weiter") {
      z[k + " angesehen"] = 1; if (k === "design") { S.prefs.designGefragt = true; save("prefs"); } if (k === "personen" || k === "ohne") { S.prefs.einf = Object.assign({}, S.prefs.einf); S.prefs.einf[k] = true; save("prefs"); }
      if (EINF.i === einfSeiten().length - 1) { einfZu(); return; } EINF.i++; einfZeigen(true);
    } else if (a === "einf-zurueck") { EINF.i = Math.max(0, EINF.i - 1); einfZeigen(true); }
    else if (a === "einf-ende") { z["übersprungen ab " + k] = 1; if (UI.einfNochmal) { einfZu(); return; } EINF.i = EINF_SEITEN.length - 1; einfZeigen(true); }
    else if (a === "einf-personen") { S.prefs.persons = +el.dataset.v; V.personen(S.prefs.persons); UI.servings = {}; save("prefs"); einfZeigen(); }
    else if (a === "einf-diet") { S.prefs.diet = el.dataset.v; save("prefs"); einfZeigen(); }
    else if (a === "einf-ohne") { var w = el.dataset.w, i = S.prefs.ohne.indexOf(w); if (i === -1) S.prefs.ohne.push(w); else S.prefs.ohne.splice(i, 1); save("prefs"); einfZeigen(); }
    else if (a === "einf-weg") { EINF.weg[el.dataset.n] = !EINF.weg[el.dataset.n]; einfZeigen(); }
    else if (a === "einf-timer") { EINF.timer = !EINF.timer; einfZeigen(); }
    else if (a === "einf-schritt") { EINF.timer = false; EINF.schritt = Math.max(0, Math.min(2, EINF.schritt + (+el.dataset.d))); einfZeigen(); }
    else if (a === "einf-kurz") { UI.einfKurz = !UI.einfKurz; einfZeigen(); }
    else if (a === "einf-clip-weiter") { if (EINF.clip < 3) EINF.clip++; einfClipSetzen(); }
    else if (a === "einf-nochmal") { EINF.clip = 0; einfZeigen(true); }
    else if (a === "einf-ansehen") einfuehrungStart(true);
  }
