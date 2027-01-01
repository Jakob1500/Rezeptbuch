  // ------------------------------------------------------------------ Einführung beim ersten Start (Jakob, 25.12.2026): erst zeigen, dann fragen. Seit 26.12. entsteht hier das ganze Profil: ausprobieren, Design, Profil, Funktionen mit kleiner Vorführung und Frage, Einwilligung, zum Schluss der Kurzbefehl als Übergang in die App
  // Jede Seite lässt sich überspringen. Gezählt wird erst nach der Einwilligung. Noch einmal ansehen: Einstellungen → Hilfe und Infos
  var EINF = { i: 0, clip: 0, uhr: null, weg: {}, schritt: 0 };
  var EINF_SEITEN = ["willkommen", "clip", "streichen", "kochen", "design", "daten", "wichtig", "schutz", "icloud", "sensoren", "aussen", "geschlecht", "zyklus", "staerke", "personen", "kinder", "ohne", "niveau", "zeit", "kueche", "einkauf", "laeden", "vorrat", "fuellen", "woche", "kompass", "nutzen", "naehrwerte", "profil", "einwilligung", "kurzbefehl"];
  var EINF_TEIL = { willkommen: "Willkommen", clip: "Ausprobieren", streichen: "Ausprobieren", kochen: "Ausprobieren", design: "Dein Aussehen", daten: "Deine Daten", wichtig: "Deine Daten", schutz: "Deine Daten", icloud: "Deine Daten", sensoren: "Deine Daten", aussen: "Deine Daten", geschlecht: "Dein Profil", zyklus: "Dein Profil", staerke: "Dein Profil", personen: "Dein Profil", kinder: "Dein Profil", zeit: "Dein Profil", ohne: "Dein Profil", niveau: "Dein Profil", kueche: "Dein Profil", profil: "Zum Schluss", einwilligung: "Zum Schluss", kurzbefehl: "Zum Schluss" }; // alles andere: „Deine Funktionen“
  // Eine Sache je Seite, ohne zu rollen; mehr steht hinter „Genau nachlesen“ (Jakob, 28.12.2026: „lieber auf mehrere kleine Seiten“)
  var EINF_FRAGEN = ["personen", "ohne", "niveau", "kueche", "einkauf", "vorrat", "woche", "naehrwerte"]; // hier beantwortet = später nicht noch einmal gefragt
  var EINF_LISTE = ["Kokosmilch", "Koriander", "Reis"], EINF_TAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  var EINF_CLIP = [["Du siehst ein Rezept auf Instagram.", 2200], ["Tippe auf das Teilen-Symbol.", 2000], ["Wähle „In die Kombüse“.", 2400], ["Fertig: Zutaten, Schritte und Nährwerte sind sortiert.", 0]];
  var EINF_ZUTATEN = ["400 g Kichererbsen", "1 Zwiebel", "1 Bund Koriander", "200 ml Kokosmilch"];
  var EINF_KOCHEN = [["Die Zwiebel würfeln und 5 Minuten glasig dünsten.", "5 Min."], ["Kichererbsen und Kokosmilch dazugeben, 10 Minuten köcheln.", "10 Min."], ["Mit Salz und Limette abschmecken.", ""]];
  function einfSeiten() { return EINF_SEITEN.filter(function (k) { return !(k === "einwilligung" && UI.einfNochmal || (k === "schutz" || k === "icloud") && !(S.meta.datenWichtig === true && (k === "schutz" || istApple())) || k === "laeden" && !fnAn("einkauf") || k === "fuellen" && !fnAn("vorrat") || ZY_EINF.indexOf(k) !== -1 && !zyEinfZeigen(k)); }); }
  function einfWahl(k, ja) { // „Willst du das nutzen?“ – schaltet dieselbe Funktion wie Einstellungen → Funktionen
    var an = fnAn(k); return '<div class="group" role="radiogroup" aria-label="Nutzen?">' + [[1, "Ja, gern", ja], [0, "Nein, brauche ich nicht", "Später an unter Einstellungen"]].map(function (w) { var ist = an === !!w[0]; return '<button class="row" role="radio" aria-checked="' + ist + '" data-a="einf-nutzen" data-k="' + k + '" data-v="' + w[0] + '"><span class="main"><span class="title">' + w[1] + '</span><span class="sub">' + w[2] + '</span></span>' + (ist ? ic("check") : '') + '</button>'; }).join("") + '</div>'; }
  function einfuehrungStart(nochmal) { UI.einfNochmal = !!nochmal; EINF.i = 0; EINF.bei = 0; EINF.weg = {}; EINF.hat = {}; EINF.tage = {}; EINF.kuecheDa = false; EINF.schritt = 0; EINF.ohneFilm = false; EINF.timer = EINF.selbst = EINF.alles = EINF.kuerzer = EINF.profil = false; EINF.zahl = {}; EINF.fach = EINF.auf = ""; if (!nochmal && S.prefs.einfSeite) EINF.bei = Math.max(0, einfSeiten().indexOf(S.prefs.einfSeite)); einfZeigen(true); /* Wer die App schließt, will oft neu anfangen: erst die Willkommensseite, von dort „Von vorn“ oder „Weitermachen“ (Jakob, 29.12.2026) */ }
  function einfOffen() { return !!S.prefs.einfSeite && !S.prefs.onboarded; } // angefangen, App zwischendurch beendet
  function ersterStart() { if (einfOffen()) { einfuehrungStart(); return; } if (!S.prefs.testEinwilligung && !S.prefs.onboarded && !S.prefs.designGefragt) einfuehrungStart(); else einwilligungSheet(); }
  function einfInhalt(k) { return geraetWort(einfRoh(k)); }
  function einfRoh(k) {
    if (k === "profil" || ZY_EINF.indexOf(k) !== -1) return zyEinf(k);
    if (k === "design") return ['Wie soll die App aussehen?', 'Tippe auf ein Bild. Farben und Formen ändern sich sofort.', vorlagenWahl() + einfSelbst()];
    if (k === "personen") return ['Für wen kochst du?', 'Wie viele Erwachsene essen mit? Kinder kommen auf der nächsten Seite.', '<div class="field"><label for="einf-name">Dein Vorname (freiwillig)</label><input class="input" id="einf-name" maxlength="30" autocomplete="given-name" enterkeyhint="done" value="' + esc(S.prefs.name || "") + '"></div><div class="group" role="radiogroup" aria-label="Personen">' + OB_FRAGEN.persons.werte.map(function (w) { var an = gewaehlt("persons") && (S.prefs.persons === w[0] || w[0] === 5 && S.prefs.persons >= 5); return '<button class="row" role="radio" aria-checked="' + an + '" data-a="einf-personen" data-v="' + w[0] + '"><span class="main"><span class="title">' + w[1] + '</span></span>' + (an ? ic("check") : '') + '</button>'; }).join("") + '</div>'];
    if (k === "kinder") return ['Isst ein Kind mit?', 'Kinder bekommen kleinere Portionen. Wenn nicht, geh einfach weiter.', kinderFelder(true) + einfTest("kinder")];
    if (k === "ohne") return ['Was isst du nicht?', 'Rezepte, die nicht passen, zeigt dir die App nicht mehr. Tippe an, was für dich passt.', '<div class="seg" role="group" aria-label="Ernährung">' + OB_FRAGEN.diet.werte.map(function (x) { return '<button data-a="einf-diet" data-v="' + x[0] + '" aria-pressed="' + (gewaehlt("diet") && S.prefs.diet === x[0]) + '">' + (x[0] === "alles" ? "Alles" : x[0] === "pescetarisch" ? "Pesce\u00adtarisch" : x[0] === "vegetarisch" ? "Vege\u00adtarisch" : x[1]) + '</button>'; }).join("") + '</div><h2 class="einffrage">Diese Zutaten mag ich nicht</h2><div class="wrapchips">' + OHNE_VORSCHLAG.map(function (w) { var on = S.prefs.ohne.indexOf(w) !== -1; return '<button class="chip' + (on ? " on" : "") + '" data-a="einf-ohne" data-w="' + esc(w) + '" aria-pressed="' + on + '">' + esc(w) + '</button>'; }).join("") + '</div>'];
    if (k === "niveau") return ['Wie gut kannst du kochen?', 'Als Einsteiger bekommst du im Rezept zusätzliche Hinweise.', '<div class="group" role="radiogroup" aria-label="Kochniveau">' + NIVEAUS.map(function (w) { var an = S.prefs.niveau === w[0]; return '<button class="row" role="radio" aria-checked="' + an + '" data-a="einf-niveau" data-v="' + w[0] + '"><span class="main"><span class="title">' + w[1] + '</span><span class="sub">' + w[2] + '</span></span>' + (an ? ic("check") : '') + '</button>'; }).join("") + '</div>'];
    if (k === "zeit") return ['Wie viel Zeit hast du unter der Woche?', 'Rezepte bis zu dieser Zeit findest du unter „Schnell“.', '<div class="field"><div class="seg" role="group" aria-label="Zeit unter der Woche">' + [[20, "20 Min."], [30, "30 Min."], [45, "45 Min."], [0, "Egal"]].map(function (x) { return '<button data-a="einf-zeit" data-v="' + x[0] + '" aria-pressed="' + (gewaehlt("zeit") && (S.prefs.zeitWoche || 0) === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div></div>'];
    if (k === "einkauf") { var ab = EINF_LISTE.filter(function (z, n) { return EINF.hat[n]; }).length; return ['Die Einkaufsliste', 'Ein Tipp im Rezept, und hier steht, was dir fehlt. Im Laden hakst du es ab.', '<div class="group">' + EINF_LISTE.map(function (z, n) { return '<button class="row' + (EINF.hat[n] ? ' weg' : '') + '" role="checkbox" aria-checked="' + !!EINF.hat[n] + '" data-a="einf-hat" data-n="' + n + '"><span class="check">' + ic("check") + '</span><span class="main"><span class="title">' + z + '</span></span></button>'; }).join("") + '</div><p class="small muted" role="status">' + (ab ? (ab === EINF_LISTE.length ? 'Alles im Wagen.' : ab + ' von ' + EINF_LISTE.length + ' im Wagen.') + ' Gekauftes merkt sich dein Vorrat.' : 'Probier es aus.') + '</p><h2 class="einffrage">Willst du die Einkaufsliste nutzen?</h2>' + einfWahl("einkauf", "Eigener Reiter „Einkauf“ unten")]; }
    if (k === "laeden") return ['Wo kaufst du ein?', 'Wähle deine Läden. Dort zeigt dir die App gleich deine Einkaufsliste.', nahBlock()];
    if (k === "vorrat") return ['Dein Vorrat', 'Die App weiß, was du zu Hause hast. Auf die Einkaufsliste kommt nur, was fehlt.', '<div class="einfvorrat" aria-hidden="true">' + [["kuehl", "Kühl\u00adschrank"], ["obst", "Obst und Gemüse"], ["schrank", "Vorrats\u00adschrank"]].map(function (f) { return '<figure><img src="bilder/fach-' + f[0] + '.jpg" alt=""><figcaption><b>' + f[1] + '</b></figcaption></figure>'; }).join("") + '</div>' + einfTest("vorrat") + '<h2 class="einffrage">Willst du den Vorrat nutzen?</h2>' + einfWahl("vorrat", "Eigener Reiter „Vorrat“ unten")];
    if (k === "fuellen") return ['Vorrat schneller füllen', 'Wähle, was du nutzen willst. Tippen geht immer.', funktionsFelder("einf-funktion", FUNKTIONEN_EXTRA) + (fnAn("erzaehlen") ? einfTest("erzaehlen") : '')];
    if (k === "woche") { var tg = EINF_TAGE.filter(function (t) { return EINF.tage[t]; }); return ['Der Wochenplan', 'Du legst fest, an welchem Tag du was kochst. Probier es: An welchen Tagen soll es Curry geben?', '<div class="einfwoche" role="group" aria-label="Tage">' + EINF_TAGE.map(function (t) { return '<button data-a="einf-tag" data-w="' + t + '" aria-pressed="' + !!EINF.tage[t] + '"><b>' + t + '</b><i></i></button>'; }).join("") + '</div><p class="small muted" role="status">' + (tg.length ? 'Curry am ' + tg.join(" und ") + '. Alle Zutaten der Woche kommen mit einem Tipp auf die Liste.' : 'Probier es aus.') + '</p><h2 class="einffrage">Willst du den Wochenplan nutzen?</h2>' + einfWahl("woche", "Erscheint auf der Startseite")]; }
    if (k === "kompass") return ['Der Kompass: gut essen, ohne zu zählen', 'Er schaut auf deine Gerichte der letzten vier Wochen und zeigt dir, was selten dabei war.', '<div class="einfnw" aria-hidden="true"><b>Deine vier Wochen</b><span class="small muted">Beispiel: Gemüse und Fisch kamen gut vor. Linsen und Bohnen dürfen öfter auf den Teller.</span></div>' + einfTest("kompass")];
    if (k === "nutzen") return ['Wozu das gut ist', '', '<ul class="einfgut">' + [["Abwechslung", "Du siehst, welche Gerichte sich gut ergänzen."], ["Dein Wunsch zählt", "Zum Beispiel mehr Eisen oder Hinweise für die Schwangerschaft."], ["Kein Tagebuch, kein Tagesziel", "Kein Essen ist verboten. Die Mischung über Wochen zählt."]].map(function (w) { return '<li><b>' + w[0] + '</b><span>' + w[1] + '</span></li>'; }).join("") + '</ul>' + einfMehrKnopf("Woher die Werte kommen", "quellen")];
    if (k === "naehrwerte") return ['Wie willst du den Kompass haben?', 'Du kannst jederzeit wechseln. Was er sich merkt, bleibt auf diesem Gerät.', '<div class="einfnw' + (showNutri() ? '' : ' aus') + '" aria-hidden="true"><b>' + (kpZahlen() ? 'Kichererbsen-Curry' : showNutri() ? 'Deine vier Wochen' : 'Kichererbsen-Curry') + '</b>' + (kpZahlen() ? '<span class="small muted">Beispiel, pro Portion</span><div>' + [["17 g", "Eiweiß"], ["58 g", "Kohlenhydrate"], ["22 g", "Fett"], ["500", "kcal"]].map(function (w) { return '<span><b>' + w[0] + '</b>' + w[1] + '</span>'; }).join("") + '</div>' : showNutri() ? '<span class="small muted">Beispiel: Gemüse und Fisch kamen gut vor. Linsen und Bohnen dürfen öfter auf den Teller.</span>' : '<span class="small muted">30 Minuten · 4 Portionen</span>') + '</div>' + kpStufen("einf-stufe")];
    if (k === "daten" || k === "wichtig" || k === "schutz" || k === "icloud" || k === "sensoren" || k === "aussen") return datenSeite(k);
    if (k === "willkommen") return ['Willkommen in der Kombüse', 'Deine Rezepte, dein Einkauf und dein Vorrat an einem Ort.', dornWaechst()];
    if (k === "clip") return ['Rezepte aus Instagram', 'So holst du sie in die Kombüse.', einfClip()];
    if (k === "streichen") return ['Zutat weglassen', 'Du willst eine Zutat im Rezept nicht verwenden? Tippe sie an. Sie kommt dann nicht auf die Einkaufsliste.', '<div class="group">' + EINF_ZUTATEN.map(function (z, n) { return '<button class="row' + (EINF.weg[n] ? ' weg' : '') + '" data-a="einf-weg" data-n="' + n + '" aria-pressed="' + !!EINF.weg[n] + '"><span class="main"><span class="title">' + z + '</span></span></button>'; }).join("") + '</div><p class="small muted" role="status">' + (Object.keys(EINF.weg).some(function (n) { return EINF.weg[n]; }) ? 'Noch einmal tippen holt sie zurück.' : 'Probier es aus.') + '</p>'];
    if (k === "kochen") { var s = EINF_KOCHEN[EINF.schritt]; return ['So führt dich die App beim Kochen', 'Du siehst immer nur einen Schritt, groß geschrieben. Der Bildschirm bleibt an. Auf Wunsch liest die App vor, und du sagst „Weiter“.', '<div class="einfkoch"><span class="small muted">Schritt ' + (EINF.schritt + 1) + ' von 3</span><p>' + s[0] + '</p>' + (s[1] ? '<button class="chip' + (EINF.timer ? ' on' : '') + '" data-a="einf-timer">' + ic("clock") + (EINF.timer ? 'Timer läuft: ' : 'Timer: ') + s[1] + '</button>' : '') + '<div class="btnrow"><button class="btn soft" data-a="einf-schritt" data-d="-1"' + (EINF.schritt ? '' : ' disabled') + '>Voriger</button><button class="btn soft" data-a="einf-schritt" data-d="1"' + (EINF.schritt < 2 ? '' : ' disabled') + '>Nächster</button></div></div>']; }
    if (k === "kurzbefehl") return ['Rezepte aus Instagram und von Blogs holen', 'Dafür braucht dein iPhone einmal einen kleinen Helfer, einen Kurzbefehl. Die App führt dich durch, es dauert etwa zwei Minuten.', '<div class="group"><div class="row">' + ic("bolt") + '<span class="main"><span class="title">In die Kombüse</span><span class="sub">So heißt der Knopf dann beim Teilen</span></span></div></div><p class="small muted">Blog gefunden? Link kopieren, dann Plus und „Geteiltes einfügen“. Kochbuchseiten fotografierst du über das Plus.</p>'];
    return ['Teilnahme am Test', 'Du hilfst, Fehler zu finden. Du schickst es selbst mit einem Tipp an Jakob.', einwilligungKurz() + einfMehrKnopf("Genau nachlesen", "test")];
  }
  function einfMehrKnopf(t, k) { return '<button class="btn soft" data-a="einf-mehr" data-k="' + k + '">' + ic("info") + t + '</button>'; }
  function einfMehr(k) {
    if (k === "test") tippAuf("Teilnahme am Test", einwilligungText()); else if (k === "daten") tippAuf("Deine Daten, ganz genau", datenGenau());
    else tippAuf("Woher die Werte kommen", '<p>Die Empfehlungen kommen von der <a href="' + KP.QUELLEN.kreis[1] + '" target="_blank" rel="noopener">Deutschen Gesellschaft für Ernährung</a>, die Nährwerte aus dem Bundeslebensmittelschlüssel, der amtlichen deutschen Datenbank.</p><p>Beides sind Richtwerte und ersetzt keine Beratung.</p>');
    var b = $("#tipp .sheet > .btn.soft"); if (b) b.textContent = "Fertig";
  }
  // Alles einzeln wählbar (Jakob, 25.12.2026): was man hier sofort sieht zuerst, der Rest des Baukastens auf Wunsch
  function einfSelbst() {
    if (!EINF.selbst) return '<button class="btn soft" data-a="einf-selbst">' + ic("sliders") + 'Selbst zusammenstellen</button>';
    var sofort = ["farbe", "grund", "schrift", "ecke", "menu"], dk = istDunkel(), teil = function (t) {
      var akt = dz(t[0]); return '<section class="einfteil"><h2>' + esc(t[1]) + '</h2><div class="wrapchips" role="group" aria-label="' + esc(t[1]) + '">' + t[3].map(function (w) { return '<button class="chip' + (akt === w[0] ? ' on' : '') + '" data-a="einf-teil" data-k="' + t[0] + '" data-v="' + w[0] + '" aria-pressed="' + (akt === w[0]) + '">' + (t[0] === "farbe" ? '<i class="farbpunkt" aria-hidden="true" style="background:' + FARBWELT[w[0]][dk ? 6 : 3] + '"></i>' : '') + esc(w[1]) + '</button>'; }).join("") + '</div></section>'; };
    var rest = TEILE.filter(function (t) { return sofort.indexOf(t[0]) === -1; });
    return sofort.map(function (k) { return teil(TEILE.filter(function (t) { return t[0] === k; })[0]); }).join("") +
      (EINF.alles ? '<p class="small muted">Diese Teile siehst du später in der App.</p>' + rest.map(teil).join("") : '<button class="btn soft" data-a="einf-alles">' + rest.length + ' weitere Teile zeigen</button>') + '<p class="small muted">Alles lässt sich jederzeit ändern: „Ich & Haushalt“ → „Aussehen“.</p>';
  }
  // Echtes Video (Jakob, 26.12.2026; Reel mit Zustimmung, Name steht im Video). Ohne Netz oder wenn das Gerät es nicht abspielt: die gezeichnete Fassung darunter
  var EINF_VIDEO = "video/rezept-aus-instagram-3.mp4";
  function einfFilm() { return '<div class="einffilm"><video src="' + EINF_VIDEO + '" poster="video/rezept-aus-instagram-3.jpg" width="1080" height="1760" muted playsinline preload="auto" aria-label="Video ohne Ton: In Instagram auf den Papierflieger tippen, „Teilen“, „Mehr anzeigen“, „In die Kombüse“. Danach in der Kombüse auf das Plus, „Geteiltes einfügen“ und „Einsetzen“."></video></div>'; }
  function einfFilmAn(k) { return k === "clip" && !EINF.ohneFilm && navigator.onLine !== false; } // Das Video füllt die ganze Seite, Anhalten steht unten neben „Weiter“
  function einfFilmVor() { if (EINF.film || EINF.ohneFilm || navigator.onLine === false) return; var d = document.createElement("div"); d.innerHTML = einfFilm(); EINF.film = d.querySelector("video"); try { EINF.film.load(); } catch (e) { EINF.film = null; } } // schon auf der Willkommensseite laden, damit es ohne Warten losgeht
  function einfFilmStart() {
    var v = $("#layer .einffilm video"); if (v && EINF.film && !EINF.film.error) { v.replaceWith(EINF.film); v.removeAttribute("src"); v = EINF.film; } EINF.film = null; var  knopf = function () { var b = $('#layer [data-a="einf-film"]'); if (b) b.textContent = v.ended ? "Noch einmal" : v.paused ? "Abspielen" : "Anhalten"; }; if (!v) return;
    var ersatz = function () { if (!v.isConnected || EINF.ohneFilm) return; EINF.ohneFilm = true; EINF.clip = 0; einfZeigen(false); };
    v.muted = true; v.addEventListener("error", ersatz); ["play", "pause", "ended"].forEach(function (e) { v.addEventListener(e, knopf); });
    EINF.uhr = setTimeout(function () { if (v.readyState < 2 && !v.paused) ersatz(); }, 8000); // Netz zu langsam
    if (v.error) { ersatz(); return; }
    var los = function () { var p = v.play(); if (p && p.catch) p.catch(knopf); }; los(); // startet immer von selbst, auch bei „Bewegung reduzieren“ (Jakob, 26.12.2026); anhalten geht unten
    var S0 = $("#layer .einf"), erst = function (ev) { S0.removeEventListener("pointerup", erst); if (v.isConnected && v.paused && !v.ended && !v.currentTime && !(ev.target.closest && ev.target.closest("button"))) los(); }; S0.addEventListener("pointerup", erst); // hält das iPhone es zurück, genügt eine Berührung irgendwo
  }
  function einfClip() {
    if (einfFilmAn("clip")) return einfFilm();
    return '<div class="einfclip" data-s="' + EINF.clip + '" aria-hidden="true"><div class="ehandy"><div class="epost"><span class="ekopf"><i></i><u></u></span><span class="ebild"></span><span class="eleiste">' + ic("heart") + '<b>' + ic("share") + '</b></span><u></u><u></u></div><div class="emenu"><u></u><span>' + ic("copy") + 'Kopieren</span><span class="eziel">' + ic("bolt") + 'In die Kombüse</span></div>' +
      '<div class="erezept"><span class="ebild"></span><b>Kichererbsen-Curry</b><span>400 g Kichererbsen</span><span>200 ml Kokosmilch</span><span>1 Zwiebel</span></div><em></em></div></div><p class="einftext" role="status">' + EINF_CLIP[EINF.clip][0] + '</p>' + (EINF.clip === 3 ? '<button class="btn soft" data-a="einf-nochmal">Noch einmal ansehen</button>' : '<button class="btn soft" data-a="einf-clip-weiter">Weiter im Clip</button>');
  }
  function einfUhr() { clearTimeout(EINF.uhr); if ($("#layer .einffilm")) { einfFilmStart(); return; } var d = EINF_CLIP[EINF.clip][1]; if (d && einfSeiten()[EINF.i] === "clip") EINF.uhr = setTimeout(function () { if (!$("#layer .einf") || einfSeiten()[EINF.i] !== "clip") return; EINF.clip++; einfClipSetzen(); }, d); }
  function einfClipSetzen() { var c = $("#layer .einfclip"); if (!c) return; c.dataset.s = EINF.clip; $("#layer .einftext").textContent = EINF_CLIP[EINF.clip][0]; if (EINF.clip === 3) { var b = $('#layer [data-a="einf-clip-weiter"]'); if (b) b.outerHTML = '<button class="btn soft" data-a="einf-nochmal">Noch einmal ansehen</button>'; } einfUhr(); }
  // Die Küchenfrage ist gleich der Rundgang, ohne Zwischenseite (Jakob, 26.12.)
  // Über jeder Überschrift steht, was die Seite will: etwas zeigen, etwas fragen oder eine Funktion vorstellen (Jakob, 26.12.2026)
  var EINF_ART = { streichen: ["tap", "Beispiel zum Ausprobieren"], kochen: ["tap", "Beispiel zum Ausprobieren"], design: ["edit", "Deine Wahl"], daten: ["info", "Gut zu wissen"], wichtig: ["edit", "Frage an dich"], schutz: ["tap", "Zum Antippen"], icloud: ["info", "Tipp"], sensoren: ["info", "Gut zu wissen"], aussen: ["info", "Gut zu wissen"], kinder: ["edit", "Frage an dich"], zeit: ["edit", "Frage an dich"], fuellen: ["edit", "Deine Wahl"], kompass: ["sparkle", "Funktion zum Ausprobieren"], nutzen: ["info", "Gut zu wissen"], personen: ["edit", "Frage an dich"], ohne: ["edit", "Frage an dich"], niveau: ["edit", "Frage an dich"], laeden: ["edit", "Frage an dich"], einkauf: ["sparkle", "Funktion zum Ausprobieren"], vorrat: ["sparkle", "Funktion zum Ausprobieren"], woche: ["sparkle", "Funktion zum Ausprobieren"], geschlecht: ["edit", "Frage an dich"], zyklus: ["edit", "Frage an dich"], staerke: ["edit", "Deine Wahl"], profil: ["check", "Dein Profil"], naehrwerte: ["edit", "Deine Wahl"], einwilligung: ["edit", "Bitte bestätigen"], kurzbefehl: ["bolt", "Letzter Schritt"] };
  // Fortschritt nach Abschnitten: sieben Striche, der aktuelle füllt sich. So wirken kleine Seiten nicht wie eine lange Strecke
  function einfPunkte() {
    var l = einfSeiten(), t = [], z = {}, jetzt = l[EINF.i]; l.forEach(function (k, n) { var a = EINF_TEIL[k] || "Deine Funktionen"; if (!z[a]) { z[a] = [0, 0]; t.push(a); } z[a][0]++; if (n <= EINF.i) z[a][1]++; }); var a = EINF_TEIL[jetzt] || "Deine Funktionen";
    return '<span class="dots" aria-label="Abschnitt ' + (t.indexOf(a) + 1) + ' von ' + t.length + ', Seite ' + z[a][1] + ' von ' + z[a][0] + '" role="img">' + t.map(function (x) { return '<i><b style="width:' + Math.round(z[x][1] / z[x][0] * 100) + '%"></b></i>'; }).join("") + '</span>';
  }
  function einfZeigen(neu) {
    var l = einfSeiten(), k = l[EINF.i], x, letzte = k === "einwilligung", schluss = k === "kurzbefehl"; clearTimeout(EINF.uhr); if (neu && !UI.einfNochmal && !EINF.kuerzer && !EINF.bei && ZY_EINF.indexOf(k) === -1 && S.prefs.einfSeite !== k) { S.prefs.einfSeite = k; save("prefs"); } if (k === "kueche") { if (neu) kuecheStart("einf"); return; } if (k === "clip" && neu) EINF.clip = 0; x = einfInhalt(k);
    var alt = $("#layer .einf"), y = alt && !neu ? alt.querySelector(".einfbody").scrollTop : 0; if (!alt) ebeneMerken();
    var html = '<div class="einfkopf"><span class="einfwo"><span class="small">' + (EINF_TEIL[k] || "Deine Funktionen") + '</span>' + einfPunkte() + '</span>' + (letzte || schluss && !UI.einfNochmal ? '' : '<button class="link" data-a="einf-ende">' + (UI.einfNochmal ? 'Schließen' : 'Alles überspringen') + '</button>') + '</div>' +
      '<div class="einfbody" data-k="' + k + '"><div class="einftitel">' + (EINF_ART[k] ? '<span class="einfart">' + ic(EINF_ART[k][0]) + EINF_ART[k][1] + '</span>' : '') + '<h1>' + x[0] + '</h1>' + (x[1] ? '<p class="muted">' + x[1] + '</p>' : '') + '</div><div class="einfrest">' + x[2] + '</div></div>' +
      '<div class="einffuss">' + (einfFilmAn(k) ? '<button class="btn soft" data-a="einf-film">Abspielen</button>' : '') + (schluss ? '<button class="btn soft" data-a="einf-spaeter">Später</button><button class="btn accent" data-a="einf-kurz">Jetzt einrichten</button>' : (EINF.i && !einfFilmAn(k) ? '<button class="btn soft" data-a="einf-zurueck">Zurück</button>' : EINF.bei ? '<button class="btn soft" data-a="einf-bei">Weitermachen</button>' : '') + (letzte ? '<button class="btn accent" data-a="einwilligung-ok">Einverstanden</button>' : '<button class="btn accent" data-a="einf-weiter">' + (k === "willkommen" ? (EINF.bei ? 'Von vorn' : 'Los geht’s') : EINF.profil ? 'Fertig' : k === "profil" ? 'Passt so' : 'Weiter') + '</button>')) + '</div>';
    if (alt) alt.innerHTML = html; else { $("#layer").innerHTML = '<div class="dstart einf" role="dialog" aria-modal="true" aria-label="Einführung" tabindex="-1">' + html + '</div>'; ebeneRein("dstart"); }
    $("#layer .einf").classList.toggle("film", einfFilmAn(k)); $("#layer .einf").classList.toggle("hallo", k === "willkommen");
    var b = $("#layer .einfbody"); b.scrollTop = y; if (neu) { try { $("#layer .einf").focus({ preventScroll: true }); } catch (e) { /* egal */ } if (alt) rein(b, "translateX(" + (EINF.rueck ? -24 : 24) + "px)", 200); EINF.rueck = false; } if (k === "clip") einfUhr(); if (k === "willkommen") { dornLos(); EINF.uhr = setTimeout(einfFilmVor, 2500); }
  }
  // Nach der Einwilligung: wie oft welche Seite angesehen wurde (nur Anzahl)
  function einfZaehlen() { var N = nutzungSpeicher(); if (!N || !EINF.zahl) return; Object.keys(EINF.zahl).forEach(function (k) { N.an["Einführung: " + k] = (N.an["Einführung: " + k] || 0) + EINF.zahl[k]; }); EINF.zahl = null; save("lernen"); }
  function einfZu(kurz) { clearTimeout(EINF.uhr); ebeneWeg(); render(); if (kurz) setTimeout(function () { coachStarten("teilen"); }, 500); }
  // Nach „Einverstanden“: wer alles übersprungen hat, landet in der App, sonst folgt der Kurzbefehl
  function einfEinverstanden() { if (EINF.kuerzer) { delete S.prefs.einfSeite; save("prefs"); einfZaehlen(); einfZu(); setTimeout(coachZeigen, 300); return; } EINF.zahl["einwilligung angesehen"] = 1; EINF.i++; einfZeigen(true); }
  // Wer bis zum Schluss geht, hat sein Profil fertig: Die alten Fragen und die Begrüßungskarten kommen nicht noch einmal
  function einfProfilFertig() {
    delete S.prefs.einfSeite; S.prefs.onboarded = true; S.prefs.erstbefragung = ERSTBEFRAGUNG_VERSION; if (!S.prefs.kurzbefehl) S.prefs.kurzbefehl = komplettBereit() ? "komplett" : "einfach"; save("prefs");
    S.meta.wasNeu = WASNEU_VERSION; S.meta.guides.start = S.meta.guides.rezepte = true; save("meta");
  }
  document.addEventListener("input", function (ev) { if (ev.target.id === "einf-name") { S.prefs.name = ev.target.value.trim().slice(0, 30); save("prefs"); } });
  function einfNachKueche(weiter) { // Rundgang fertig oder übersprungen → nächste Seite, sonst eine zurück
    if (weiter) { (EINF.zahl = EINF.zahl || {})["kueche angesehen"] = 1; S.prefs.einf = Object.assign({}, S.prefs.einf, { kueche: true }); save("prefs"); EINF.kuecheDa = true; }
    if (EINF.profil) { EINF.profil = false; EINF.i = einfSeiten().indexOf("profil"); einfZeigen(true); return; }
    EINF.i = Math.max(0, EINF.i + (weiter ? 1 : -1)); einfZeigen(true);
  }
  function einfKlick(a, el) {
    var k = einfSeiten()[EINF.i], z = EINF.zahl = EINF.zahl || {};
    if (a === "einf-bei") { EINF.i = EINF.bei; EINF.bei = 0; einfZeigen(true); return; } EINF.bei = 0;
    if (a === "einf-weiter") {
      if (ZY_EINF.indexOf(k) === -1) z[k + " angesehen"] = 1; if (k === "design") { S.prefs.designGefragt = true; save("prefs"); } if (EINF_FRAGEN.indexOf(k) !== -1) { S.prefs.einf = Object.assign({}, S.prefs.einf); S.prefs.einf[k] = true; save("prefs"); }
      if (EINF.profil) { EINF.profil = false; EINF.i = einfSeiten().indexOf("profil"); einfZeigen(true); return; } EINF.i++; einfZeigen(true);
    } else if (a === "einf-zu") { var zuK = einfSeiten().indexOf(el.dataset.k); if (zuK !== -1) { EINF.i = zuK; EINF.profil = true; einfZeigen(true); } }
    else if (a === "einf-zurueck") { EINF.rueck = true; if (EINF.profil) { EINF.profil = false; EINF.i = einfSeiten().indexOf("profil"); einfZeigen(true); return; } EINF.i = EINF.kuerzer ? EINF.von : Math.max(0, EINF.i - 1); EINF.kuerzer = false; einfZeigen(true); }
    else if (a === "einf-ende") { z["übersprungen ab " + (ZY_EINF.indexOf(k) === -1 ? k : "personen")] = 1; EINF.profil = false; if (UI.einfNochmal) { einfZu(); return; } EINF.kuerzer = true; EINF.von = EINF.i; EINF.i = einfSeiten().indexOf("einwilligung"); einfZeigen(true); }
    else if (a === "einf-personen") { S.prefs.persons = +el.dataset.v; gewaehltMerken("persons"); V.personen(haushaltPortionen()); portionenLeer(); save("prefs"); einfZeigen(); }
    else if (a === "einf-diet") { S.prefs.diet = el.dataset.v; gewaehltMerken("diet"); save("prefs"); einfZeigen(); }
    else if (a === "einf-ohne") { var w = el.dataset.w, i = S.prefs.ohne.indexOf(w); if (i === -1) S.prefs.ohne.push(w); else S.prefs.ohne.splice(i, 1); save("prefs"); einfZeigen(); }
    else if (a === "einf-auf") { EINF.auf = EINF.auf === el.dataset.k ? "" : el.dataset.k; EINF.aufNeu = true; einfZeigen(); }
    else if (a === "einf-wichtig") { S.meta.datenWichtig = el.dataset.v === "1"; save("meta"); einfZeigen(); }
    else if (a === "einf-fach") { EINF.fach = EINF.fach === el.dataset.k ? "" : el.dataset.k; einfZeigen(); }
    else if (a === "einf-weg") { EINF.weg[el.dataset.n] = !EINF.weg[el.dataset.n]; einfZeigen(); }
    else if (a === "einf-timer") { EINF.timer = !EINF.timer; einfZeigen(); }
    else if (a === "einf-schritt") { EINF.timer = false; EINF.schritt = Math.max(0, Math.min(2, EINF.schritt + (+el.dataset.d))); einfZeigen(); }
    else if (a === "einf-kurz" || a === "einf-spaeter") { z[a === "einf-kurz" ? "Kurzbefehl gleich" : "Kurzbefehl später"] = 1; if (!UI.einfNochmal) { einfZaehlen(); einfProfilFertig(); } einfZu(a === "einf-kurz"); if (a !== "einf-kurz") setTimeout(coachZeigen, 300); }
    else if (a === "einf-niveau") { S.prefs.niveau = el.dataset.v; save("prefs"); einfZeigen(); }
    else if (a === "einf-zeit") { S.prefs.zeitWoche = +el.dataset.v; gewaehltMerken("zeit"); save("prefs"); einfZeigen(); }
    else if (a === "einf-hat") { EINF.hat[el.dataset.n] = !EINF.hat[el.dataset.n]; einfZeigen(); }
    else if (a === "einf-tag") { EINF.tage[el.dataset.w] = !EINF.tage[el.dataset.w]; einfZeigen(); }
    else if (a === "einf-nutzen" || a === "einf-funktion") {
      var fk = el.dataset.k || el.dataset.f, fv = el.dataset.k ? el.dataset.v === "1" : !fnAn(fk);
      { S.prefs.funktionen = Object.assign({}, S.prefs.funktionen); S.prefs.funktionen[fk] = fv; } save("prefs"); render(); einfZeigen();
    }
    else if (a === "einf-stufe") { kpStufeSetzen(el.dataset.v, el.dataset.v !== "aus" || undefined); render(); einfZeigen(); }
    else if (a === "einf-mehr") einfMehr(el.dataset.k); else if (a === "einf-test") einfTestAuf(el.dataset.k); else if (a === "einf-t") einfTestTipp(el.dataset.n);
    else if (a === "einf-selbst") { EINF.selbst = true; einfZeigen(); }
    else if (a === "einf-alles") { EINF.alles = true; einfZeigen(); }
    else if (a === "einf-teil") { UI.vorlageNeu = true; dzSetzen(el.dataset.k, el.dataset.v); render(); einfZeigen(); }
    else if (a === "einf-film") { var film = $("#layer .einffilm video"); if (film) { if (film.paused) { var fp = film.play(); if (fp && fp.catch) fp.catch(function () {}); } else film.pause(); } }
    else if (a === "einf-clip-weiter") { if (EINF.clip < 3) EINF.clip++; einfClipSetzen(); }
    else if (a === "einf-nochmal") { EINF.clip = 0; einfZeigen(true); }
    else if (a === "einf-ansehen") einfuehrungStart(true);
  }
  // Wischen: nach links weiter, nach rechts zurück. Die Seite folgt dem Finger. „Einverstanden“ und der Kurzbefehl gehen nur mit einem Tipp
  (function () {
    var w = null, stumm = 0;
    var quer = function (el, bis) { for (; el && el !== bis; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };
    document.addEventListener("pointerdown", function (ev) {
      w = null; var b = ev.isPrimary && ev.pointerType !== "mouse" && ev.target.closest && ev.target.closest("#layer .einfbody"); if (!b || ev.clientX < 20 || ev.target.closest("input, textarea, select") || quer(ev.target, b) || $("#tipp").innerHTML) return;
      w = { b: b, x: ev.clientX, y: ev.clientY, t: performance.now(), an: false, dx: 0 };
    }, { passive: true });
    document.addEventListener("pointermove", function (ev) {
      if (!w || !ev.isPrimary) return; var dx = ev.clientX - w.x, dy = ev.clientY - w.y;
      if (!w.an) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { w = null; return; } if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.4) return; w.an = true; w.x0 = dx; }
      w.dx = dx; w.ziel = $('#layer [data-a="' + (dx < 0 ? "einf-weiter" : "einf-zurueck") + '"]'); w.b.style.transform = "translateX(" + (dx - w.x0) * (w.ziel ? 1 : .2) + "px)";
    }, { passive: true });
    var los = function (ev) {
      var v = w; w = null; if (!v || !v.an) return; stumm = performance.now(); var weit = Math.abs(v.dx), schnell = weit / (performance.now() - v.t) > .45 && weit > 36, x = v.b.style.transform; v.b.style.transform = "";
      if (ev.type === "pointerup" && v.ziel && v.ziel.isConnected && (weit > 90 || schnell)) { v.ziel.click(); return; }
      if (!ruhig.matches && v.b.animate) v.b.animate([{ transform: x }, { transform: "none" }], { duration: 260, easing: KURVE.raus });
    };
    document.addEventListener("pointerup", los, { passive: true }); document.addEventListener("pointercancel", los, { passive: true });
    document.addEventListener("click", function (ev) { if (ev.isTrusted && stumm && performance.now() - stumm < 60) { ev.preventDefault(); ev.stopPropagation(); } }, true); // Loslassen nach dem Wischen ist kein Tipp
  })();
