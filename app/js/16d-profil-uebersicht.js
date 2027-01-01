  // ------------------------------------------------------------------ Einführung, letzte Seite vor dem Schluss: dein Profil zum Anfassen (Jakob, 1.1.2027: „moderner, besser strukturiert, interaktiv“)
  // Kacheln nach Bereichen. Antippen klappt die Auswahl darunter auf, geändert wird gleich hier. Nur Küche, Kinder, Läden und das ganze Aussehen öffnen ihre eigene Seite. Klein halten: alles soll auf einen Bildschirm passen (Jakob, 1.1.2027).
  function puWort(l, v) { return (l.filter(function (x) { return x[0] === v; })[0] || ["", ""])[1]; }
  function puKachel(k, icon, name, wert, offen) { var auf = EINF.auf === k; return '<button class="pukachel' + (offen ? ' offen' : '') + '" data-a="einf-auf" data-k="' + k + '" aria-expanded="' + auf + '">' + ic(icon) + '<span><span class="sub">' + name + '</span><b>' + esc(wert) + '</b></span></button>'; }
  function puSprung(k, icon, name, wert, offen) { return '<button class="pukachel pusprung' + (offen ? ' offen' : '') + '" data-a="einf-zu" data-k="' + k + '">' + ic(icon) + '<span><span class="sub">' + name + '</span><b>' + esc(wert) + '</b></span>' + ic("chev", "chev") + '</button>'; }
  function puChips(name, l, wert, a, extra) { return '<div class="wrapchips" role="group" aria-label="' + name + '">' + l.map(function (w) { var an = wert === w[0]; return '<button class="chip' + (an ? ' on' : '') + '" data-a="' + a + '" data-v="' + w[0] + '"' + (extra || '') + ' aria-pressed="' + an + '">' + (w[2] || '') + esc(w[1]) + '</button>'; }).join("") + '</div>'; }
  function puFeld(k) { // die aufgeklappte Auswahl
    var P = S.prefs, z = zyDaten();
    if (k === "ernaehrung") return puChips("Ernährung", OB_FRAGEN.diet.werte.map(function (x) { return [x[0], x[0] === "alles" ? "Alles" : x[1]]; }), gewaehlt("diet") ? P.diet : "", "einf-diet");
    if (k === "ohne") return '<div class="wrapchips" role="group" aria-label="Mag ich nicht">' + OHNE_VORSCHLAG.concat(P.ohne.filter(function (w) { return OHNE_VORSCHLAG.indexOf(w) === -1; })).map(function (w) { var an = P.ohne.indexOf(w) !== -1; return '<button class="chip' + (an ? ' on' : '') + '" data-a="einf-ohne" data-w="' + esc(w) + '" aria-pressed="' + an + '">' + esc(w) + '</button>'; }).join("") + '</div>';
    if (k === "niveau") return puChips("Kochniveau", NIVEAUS, P.niveau, "einf-niveau");
    if (k === "zeit") return puChips("Zeit unter der Woche", [[20, "20 Min."], [30, "30 Min."], [45, "45 Min."], [0, "Egal"]], gewaehlt("zeit") ? P.zeitWoche || 0 : "", "einf-zeit");
    if (k === "kompass") return puChips("Kompass", [["aus", "Aus"], ["ausgewogen", "Ausgewogen"], ["zahlen", "Mit Zahlen"]], kpAn() ? (kpZahlen() ? "zahlen" : "ausgewogen") : "aus", "einf-stufe");
    if (k === "farbe") return '<div class="pufarben" role="group" aria-label="Farbe">' + TEILE.filter(function (t) { return t[0] === "farbe"; })[0][3].map(function (w) { var an = dz("farbe") === w[0]; return '<button data-a="einf-teil" data-k="farbe" data-v="' + w[0] + '" aria-pressed="' + an + '" aria-label="' + esc(w[1]) + '"><i style="background:' + FARBWELT[w[0]][istDunkel() ? 6 : 3] + '"></i></button>'; }).join("") + '</div><button class="chip" data-a="einf-zu" data-k="design">Mehr zum Aussehen</button>';
    if (k === "geschlecht") return puChips("Geschlecht", ZY_G, z.g, "zy-g");
    if (k === "zyklus") return puChips("Zyklus", [["1", "An"], ["0", "Aus"]], z.an ? "1" : "0", "zy-wahl") + (z.an && ZL && !z.ohne ? puChips("Wie stark", ZY_STARK, z.stark, "zy-stark") : '') + (z.an ? zySchalter(z) : '');
    return "";
  }
  function puReihe(l) { // zwei Kacheln nebeneinander, darunter die offene Auswahl
    var offen = l.filter(function (x) { return x[0] && x[0] === EINF.auf; })[0]; return l.map(function (x) { return x[1]; }).join("") + (offen ? '<div class="pufeld' + (EINF.aufNeu ? ' neu' : '') + '">' + puFeld(offen[0]) + '</div>' : '');
  }
  function profilUebersicht() {
    var P = S.prefs, z = zyDaten(), da = einfSeiten(), kn = kinderListe().length, n = gewaehlt("persons") ? P.persons : 0, g = geraeteZahl(), la = laeden().map(function (l) { return l.name; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var teil = function (t, h) { return '<section class="puteil"><h2>' + t + '</h2>' + h + '</section>'; }, raster = function (h) { return '<div class="puraster">' + h + '</div>'; };
    var farben = TEILE.filter(function (t) { return t[0] === "farbe"; })[0][3], sp = function (k, h) { return [k, h]; };
    var schalter = FUNKTIONEN.filter(function (f) { return f[0] !== "kompass"; }).map(function (f) { var an = fnAn(f[0]); return '<button class="pufn" aria-pressed="' + an + '" data-a="einf-funktion" data-f="' + f[0] + '">' + ic(an ? "check" : "plus") + '<span>' + f[1] + '</span></button>'; }).join("");
    var html = '<div class="puhaupt"><b>' + (!n ? "Für wen?" : kn ? "Erwachsene" : n === 1 ? "Person" : "Personen") + '</b><button class="pukind" data-a="einf-zu" data-k="kinder">' + (kn ? kn + (kn === 1 ? " Kind" : " Kinder") : ic("plus") + "Kind") + '</button><span class="stepper" role="group" aria-label="Personen"><button data-a="einf-personen" data-v="' + Math.max(1, (n || 2) - 1) + '" aria-label="Weniger">−</button><output>' + (n || "?") + '</output><button data-a="einf-personen" data-v="' + Math.min(12, (n || 0) + 1) + '" aria-label="Mehr">+</button></span></div>' +
      teil("Essen und Kochen", raster([
        [sp("ernaehrung", puKachel("ernaehrung", "heart", "Ernährung", !gewaehlt("diet") ? "Noch offen" : P.diet === "alles" ? "Ich esse alles" : puWort(OB_FRAGEN.diet.werte, P.diet), !gewaehlt("diet"))), sp("ohne", puKachel("ohne", "x", "Mag ich nicht", P.ohne.length > 1 ? P.ohne[0] + " +" + (P.ohne.length - 1) : P.ohne[0] || "Nichts"))],
        [sp("niveau", puKachel("niveau", "flame", "Erfahrung", puWort(NIVEAUS, P.niveau) || "Noch offen", !P.niveau)), sp("zeit", puKachel("zeit", "clock", "Wochentags", P.zeitWoche ? "Bis " + P.zeitWoche + " Min." : gewaehlt("zeit") ? "Zeit egal" : "Noch offen", !gewaehlt("zeit")))],
        [sp("", puSprung("kueche", "grid", "Küche", g + (g === 1 ? " Gerät" : " Geräte"), !g))].concat(da.indexOf("laeden") !== -1 ? [sp("", puSprung("laeden", "bag", "Läden", la.length > 1 ? la[0] + " +" + (la.length - 1) : la[0] || "Noch keine", !la.length))] : [])
      ].map(puReihe).join(""))) +
      teil("Das ist dabei", '<div class="pufns">' + schalter + '</div>') +
      teil("Nur für dich", raster([
        [sp("kompass", puKachel("kompass", "compass", "Kompass", kpAn() ? (kpZahlen() ? "Mit Zahlen" : "Ausgewogen") : "Aus")), sp("farbe", puKachel("farbe", "sliders", "Aussehen", puWort(farben, dz("farbe"))))],
        [sp("geschlecht", puKachel("geschlecht", "person", "Geschlecht", z.g && z.g !== "x" ? puWort(ZY_G, z.g) : "Keine Angabe"))].concat(z.g !== "m" ? [sp("zyklus", puKachel("zyklus", "history", "Zyklus", !z.an ? "Aus" : z.ohne ? "An, ohne Phasen" : ZL ? puWort(ZY_STARK, z.stark) : "An"))] : [])
      ].map(puReihe).join("")));
    EINF.aufNeu = false; return [(P.name ? esc(P.name) + ', das' : 'Das') + ' ist deine Kombüse', 'Tippe an, was du ändern willst.', '<div class="pu">' + html + '</div>'];
  }
