  // ------------------------------------------------------------------ Teilen aus Instagram (Kurzbefehl) über die Adresse
  // Format: …/#u=<Instagram-Link>&t=<Text der Einbettungsseite oder Caption>
  // Apples „URL codieren“ lässt & = + ( ) unkodiert. Darum nicht stumpf an jedem „&“ trennen,
  // sondern an den bekannten Feldern (u, t, d, o, s, a) – der Text dazwischen gehört zum Feld davor.
  function safeDecode(v) {
    try { return decodeURIComponent(v); } catch (e) {
      return v.replace(/(%[0-9A-Fa-f]{2})+/g, function (m) { try { return decodeURIComponent(m); } catch (x) { return m; } });
    }
  }
  function parseImportHash(h) {
    var keys = [], re = /(?:^|&)(u|t|d|o|s|a|g)=/g, m, p = {};
    while ((m = re.exec(h)) !== null) keys.push({ k: m[1], start: m.index + m[0].length, at: m.index });
    // Ein Feld endet erst dort, wo das nächste erwartete Feld beginnt (Reihenfolge u, t, d, o, s, a)
    var order = ["u", "t", "d", "o", "s", "a", "g"], firsts = [];
    order.forEach(function (k) { var c = keys.filter(function (x) { return x.k === k; }); if (c.length) firsts.push(k === "u" ? c[0] : c[c.length - 1]); });
    firsts.sort(function (a, b) { return a.at - b.at; });
    firsts.forEach(function (x, i) { var end = i + 1 < firsts.length ? firsts[i + 1].at : h.length; p[x.k] = safeDecode(h.slice(x.start, end)); });
    return p;
  }
  // Geteilter Inhalt (gepackt „z=l.…“ oder alt „l=“/„w=“/„k=“): in der App direkt, in Safari auf dem iPhone erst die Übergabe
  function teilOeffnen(art, code, gepackt, link, direkt) {
    var weiter = function (obj) {
      if (art === "k") { paketImport(code, obj); render(); return; }
      teilEmpfangen(code, obj);
    };
    var lesen = gepackt ? entpacken(code).then(function (o) { return ausKompakt(art, o); }) : Promise.resolve(null);
    lesen.then(function (obj) {
      if (iosSafari() && !direkt) { uebergabeSheet(art, obj || (art === "k" ? K.paketLesen(code) : K.teilPaketLesen(code)), link, function () { weiter(obj); }); return; }
      weiter(obj);
    }, function () { toast("Der geteilte Link ist unvollständig – bitte noch einmal schicken lassen"); });
    return true;
  }
  function uebergabeSheet(art, p, link, hier) {
    if (!p) { toast("Der geteilte Link ist unvollständig – bitte noch einmal schicken lassen"); return; }
    var was = art === "l" ? "Einkaufsliste" : art === "w" ? "Wochenplan" : "Rezept";
    var inhalt = art === "l" ? (p.z || []).length + " Einträge" : art === "w" ? (p.tage || []).reduce(function (n, t) { return n + t.r.length; }, 0) + " Gerichte" : esc(p.t || "");
    UI.uebergabe = { link: link, hier: hier };
    sheet('<h2>Für deine Kombüse</h2><p>' + was + (p.von ? ' von ' + esc(p.von) : '') + ': ' + inhalt + '</p>' +
      '<button class="btn accent" data-a="uebergabe-kopieren">' + ic("copy") + 'Für meine Kombüse kopieren</button>' +
      '<p class="small">Danach die Kombüse auf dem Home-Bildschirm öffnen → <b>„+“ unten rechts</b> → <b>„Geteiltes einfügen“</b> (falls iOS fragt: „Einsetzen“).</p>' +
      '<button class="btn soft" data-a="uebergabe-hier">Hier in Safari übernehmen</button>');
  }
  function readHashImport() {
    var h = location.hash.replace(/^#/, "");
    var zm = h.match(/^z=([lwk])\.([A-Za-z0-9_-]+)/);
    if (zm) { var zl = location.href; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* egal */ } return teilOeffnen(zm[1], zm[2], true, zl.replace(/&hier=1/, ""), /(?:^|&)hier=1(?:&|$)/.test(h)); } // „hier=1“: von der Zwischenseite „im Browser ansehen“
    var am = h.match(/^(l|w|k)=([A-Za-z0-9_-]+)/);
    if (am && iosSafari()) { var al = location.href; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* egal */ } return teilOeffnen(am[1], am[2], false, al); }
    var tm = h.match(/^(l|w)=([A-Za-z0-9_-]+)/);
    if (tm) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* egal */ } return teilEmpfangen(tm[2]); }
    var km = h.match(/(?:^|&)k=([A-Za-z0-9_-]+)/);
    if (km) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* egal */ } return paketImport(km[1]); }
    if (h === "uebersetzt") { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* egal */ } return false; } // alter Kurzbefehl „Rezeptbuch übersetzen“
    if (!/(^|&)(t|u|o|s)=/.test(h)) return false;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* egal */ }
    return handleImport(parseImportHash(h));
  }
  // Geteiltes Rezept aus der Zwischenablage (Kurzbefehl kopiert „…/Rezeptbuch/#u=…&t=…&d=…“).
  // So bleibt alles in der Home-Bildschirm-App, auch wenn iOS Links sonst in Safari öffnet.
  // Einfaches Format aus dem Kurzbefehl (ohne URL-Kodierung):
  // REZEPTBUCH / <Link> / ###TEXT### / <Inhalt> / ###DEUTSCH### / <Übersetzung>
  function payloadFields(text) {
    var t = String(text || "").replace(/\r/g, "");
    var m = t.match(/^\s*REZEPTBUCH\s*\n([\s\S]*)$/i);
    if (!m) { var h = payloadHash(t); return h ? parseImportHash(h) : null; }
    var body = m[1], p = {};
    // Ton aus dem Video („Audio transkribieren“ im Kurzbefehl): "###TON###\n<gesprochener Text>", endet am nächsten ###-Block
    var iS = body.search(/^[ \t]*###[ \t]*TON[ \t]*###[ \t]*$/m);
    if (iS >= 0) {
      var nachTon = body.slice(body.indexOf("\n", iS) + 1), endeTon = nachTon.search(/^[ \t]*###[ \t]*[A-ZÄÖÜ]+[ \t]*###[ \t]*$/m);
      if (body.indexOf("\n", iS) < 0) nachTon = "";
      p.s = nachTon.slice(0, endeTon >= 0 ? endeTon : nachTon.length).replace(/^\[\s*|\s*\]$/g, "").trim();
      body = body.slice(0, iS) + (endeTon >= 0 ? nachTon.slice(endeTon) : "");
      if (p.s.length < 15) delete p.s; // kein Video oder kein gesprochener Text
    }
    // Blog-Seite, die der Kurzbefehl zum Link aus der Beschreibung geholt hat: "###BLOG###\n<link>\n<inhalt>"
    var iB = body.search(/^[ \t]*###[ \t]*BLOG[ \t]*###[ \t]*$/m);
    if (iB >= 0) {
      var blogTeil = body.slice(body.indexOf("\n", iB) + 1); body = body.slice(0, iB);
      var bl = blogTeil.match(/^\s*\[?\s*((?:https?:\/\/|www\.)\S+?)\s*\]?\s*(?:\n|$)/);
      if (bl) { p.bu = /^www\./.test(bl[1]) ? "https://" + bl[1] : bl[1]; p.b = blogTeil.slice(blogTeil.indexOf(bl[0]) + bl[0].length).replace(/^\[\s*|\s*\]$/g, "").trim(); }
    }
    var iT = body.search(/^[ \t]*###[ \t]*TEXT[ \t]*###[ \t]*$/m), iD = body.search(/^[ \t]*###[ \t]*DEUTSCH[ \t]*###[ \t]*$/m);
    var head = iT >= 0 ? body.slice(0, iT) : body;
    p.u = (head.match(/https?:\/\/\S+/) || [""])[0];
    if (!p.u) { var sc = head.match(/\b(p|reel|reels|tv)\/[A-Za-z0-9_-]+/); if (sc) p.u = "https://www.instagram.com/" + sc[0]; }
    // eckige Klammern um die Variablen (aus der Anleitung „[Inhalt]“ abgeschrieben) stören nicht
    var ohneKl = function (x) { return x.replace(/^\[\s*/, "").replace(/\s*\]$/, "").trim(); };
    if (iT >= 0) p.t = ohneKl(body.slice(body.indexOf("\n", iT) + 1, iD > iT ? iD : body.length).trim());
    if (iD >= 0) p.d = ohneKl(body.slice(body.indexOf("\n", iD) + 1).trim());
    p.u = p.u.replace(/[\[\]]/g, "");
    return p;
  }
  function payloadHash(text) {
    var t = String(text || "").trim();
    var i = t.indexOf("#u=");
    if (i >= 0) return t.slice(i + 1);
    // iOS kann das „#“ beim Kopieren als %23 schreiben
    var j = t.search(/%23u(=|%3D)/i);
    if (j >= 0) { var rest = t.slice(j + 3); return "u=" + rest.replace(/^(=|%3D)/i, "").replace(/%26(t|d|o|s|a)%3D/gi, "&$1="); }
    if (/^u=https?/.test(t)) return t;
    return "";
  }
  // Geteilte Kombüse-Links erkennen – egal ob aus der Zwischenablage, ins Feld eingesetzt oder als ganze Nachricht
  // (App-Link „…/#z=…“, Zwischenseite „…/teilen.html#z=…“, alte „#l=/#w=/#k=“). Jakob 15.12.2026: eingesetzt kam nichts an.
  function geteiltVerarbeiten(txt) {
    txt = String(txt || "");
    var zp = txt.match(/#z=([lwk])\.([A-Za-z0-9_-]+)/) || txt.match(/\/t\/(?:index\.html)?#([lwk])\.([A-Za-z0-9_-]+)/), tp = txt.match(/#(l|w)=([A-Za-z0-9_-]+)/), kp = txt.match(/#k=([A-Za-z0-9_-]+)/);
    if (!zp && !tp && !kp) return false;
    S.meta.awaitShortcut = null; save("meta");
    if (zp) teilOeffnen(zp[1], zp[2], true, "", true);
    else if (tp) teilOeffnen(tp[1], tp[2], false, "", true);
    else { paketImport(kp[1]); render(); }
    return true;
  }
  // Teilen-Probleme merken (die App lernt, wo es hakt; geht mit „An Jakob schicken“ mit)
  var HARTE_FEHLER = { "zwischenablage-leer": 1, "keine-daten": 1, "keine-beschreibung": 1, "nicht-gelesen": 1, "share-link": 1, "gemeldet": 1, "nicht-uebersetzt": 1, "blog-unvollstaendig": 1, "uebersetzer": 1, "nicht-erreichbar": 1 };
  var FEHLER_TEXT = { "zwischenablage-leer": "Zwischenablage war leer", "keine-daten": "Kein Kombüse-Text in der Zwischenablage", "keine-beschreibung": "Instagram gab keine Beschreibung heraus",
    "nicht-gelesen": "Text kam an, Rezept nicht lesbar", "kein-beitrag": "Profil statt Beitrag geteilt", "nicht-uebersetzt": "Schritte nicht übersetzt", "uebersetzer": "Übersetzer konnte nicht starten", "blog-unvollstaendig": "Blog angehängt, Rezept trotzdem unvollständig", "share-link": "Teilen-Link (instagram.com/share/…) nicht unterstützt", "unvollstaendig": "Gespeichert, aber unvollständig", "gemeldet": "Von dir gemeldet",
    "nicht-erreichbar": "Beitrag nicht erreichbar (gelöscht, privat oder kurz gesperrt)", "nur-zutaten": "Zutaten da, Schritte fehlen", "nur-schritte": "Schritte da, Zutaten fehlen",
    "rezept-blog": "Rezept steht auf einem Blog", "rezept-bio": "Rezept über den Link in der Bio", "rezept-nachricht": "Rezept nur per Nachricht/DM", "rezept-kommentar": "Rezept in den Kommentaren",
    "rezept-kochbuch": "Rezept im Kochbuch", "rezept-newsletter": "Rezept im Newsletter", "rezept-bezahlseite": "Rezept nur gegen Bezahlung", "rezept-video": "Rezept nur im Video" };
  // V2 (Lern-Export 1): genauer Grund statt pauschal „unvollstaendig“, damit sich zählen lässt, welcher Weg scheitert
  function fehlerGrundFuer(r) {
    var wo = r && r.elsewhere && r.elsewhere.wo;
    if (wo && FEHLER_TEXT["rezept-" + wo]) return "rezept-" + wo;
    var z = (r && r.ingredients || []).length, st = (r && r.steps || []).length;
    if (z && !st) return "nur-zutaten";
    if (st && !z) return "nur-schritte";
    return "unvollstaendig";
  }
  // In der Zwischenablage lag etwas anderes als ein Rezept, vielleicht eine private Nachricht: nur Grund und Länge behalten (28.12.2026)
  function fehlerFremd(f) { return f.grund === "keine-daten" || !/instagram\.com|^https?:/i.test(f.link || "") && !f.rezept && /^(?:nicht-gelesen|zwischenablage-leer|share-link)$/.test(f.grund); }
  function fehlerSauber(f) { if (!fehlerFremd(f)) return false; var war = !!(f.beschreibung || f.diagnose && (f.diagnose.kopf || f.diagnose.fuss)); f.beschreibung = ""; f.link = ""; f.diagnose = { laenge: (f.diagnose || {}).laenge || 0 }; return war; }
  function merkeFehler(grund, txt, extra) {
    if (!S.lernen) return null;
    try {
      var info = Object.assign({ grund: grund, app: APP_VERSION }, extra || {});
      if (txt != null) info.diagnose = K.teilenDiagnose(txt);
      var f = K.lerneTeilenFehler(S.lernen, info);
      if (f && !f.beschreibung) f.beschreibung = txt != null ? String(txt).slice(0, 6000) : UI.letzteBeschreibung || ""; if (f) fehlerSauber(f);
      save("lernen"); return f;
    } catch (x) { return null; }
  }
  function offeneFehler() { return ((S.lernen && S.lernen.fehler) || []).filter(function (f) { return !f.gesendet && HARTE_FEHLER[f.grund]; }); }
  function fehlerText(f) {
    var d = f.diagnose || {};
    return "Kombüse – Problem beim Teilen\n" + (FEHLER_TEXT[f.grund] || f.grund) + (f.notiz ? " – " + f.notiz : "") + "\nLink: " + (f.link || "(keiner)") +
      "\nApp " + f.app + " · Kern " + f.kern + " · " + f.datum.replace("T", " ") +
      (d.laenge != null ? "\nAngekommen: " + d.laenge + " Zeichen · Text " + d.text + " · Deutsch " + d.deutsch + " · Zeilen " + d.zeilen + (d.html ? " · HTML" : "") : "") +
      (d.kopf && d.kopf.length ? "\nKopf: " + d.kopf.join(" | ") : "") + (d.fuss && d.fuss.length ? "\nFuß: " + d.fuss.join(" | ") : "") +
      (f.rezept ? "\nErkannt: " + f.rezept.zutaten + " Zutaten, " + f.rezept.schritte + " Schritte" + (f.rezept.wo ? ", Rezept steht im " + f.rezept.wo : "") : "") +
      (f.beschreibung ? "\n\n--- Beschreibung des Beitrags ---\n" + f.beschreibung : "");
  }
  // Zeigt, was angekommen ist, merkt sich das Problem und bietet an, es direkt an Jakob zu schicken
  function diagSheet(msg, txt, grund, extra) {
    var li = S.meta.lastImport || {};
    var f = merkeFehler(grund || "nicht-gelesen", txt, extra); UI.fehler = f; UI.fehlerText = String(txt || "").slice(0, 6000);
    if (f && !f.beschreibung && !fehlerFremd(f)) { f.beschreibung = UI.fehlerText; save("lernen"); }
    sheet('<h2>Nicht erkannt</h2><p class="small">' + esc(msg) + '</p>' +
      '<div class="note"><b>Was angekommen ist</b><span>Länge: ' + String(txt || "").length + ' Zeichen · Link ' + (li.u || 0) + ' · Text ' + (li.t || 0) + ' · Übersetzung ' + (li.d || 0) + '</span>' +
      '<span class="small" style="overflow-wrap:anywhere">Anfang: ' + esc(String(txt || "").slice(0, 160) || "(leer)") + '</span></div>' +
      (f ? '<div class="note info"><b>Problem gespeichert.</b><span>Es geht gesammelt mit „An Jakob schicken“ raus (Einstellungen → Was die App gelernt hat)' + (fehlerFremd(f) ? '. Der Text selbst wird nicht gespeichert.' : ', zusammen mit dem angekommenen Text.') + '</span></div>' : '') +
      '<p class="small muted">App ' + APP_VERSION + ' · Kern ' + esc(K.VERSION) + '</p><button class="btn soft" data-a="close-sheet">Schließen</button>');
  }
  // Wer „Einfach“ nutzt, bekommt einen Hinweis auf „Komplett“, sobald diese Version freigegeben ist und Rezepte aus Reels unvollständig sind
  var WASNEU_VERSION = 3; // 1: neuer Kurzbefehl „In die Kombüse“ (App 0.20.0) · 2: Kurzbefehl mit einem Tipp laden (0.20.2) · 3: ein Kurzbefehl für Beschreibung, Blog und Ton (0.20.39)
  var ERSTBEFRAGUNG_VERSION = 3; // 3: Kochniveau, Küchengeräte, Funktionen (12.12.2026)
  function obNachtragFertig() { S.prefs.erstbefragung = ERSTBEFRAGUNG_VERSION; save("prefs"); UI.ob = null; closeSheet(); render(); toast("Danke – gespeichert"); }
  function erstbefragungNachtrag() {
    if (!S.prefs.onboarded || (S.prefs.erstbefragung || 1) >= ERSTBEFRAGUNG_VERSION || einwilligungFehlt()) return;
    (function zeigen() { if (!ebeneFrei()) { setTimeout(zeigen, 1500); return; } if ((S.prefs.erstbefragung || 1) < ERSTBEFRAGUNG_VERSION) { S.prefs.erstbefragung = ERSTBEFRAGUNG_VERSION; save("prefs"); onboardSheet(true); } })(); // nur einmal fragen, auch wenn das Fenster weggewischt wird
  }
  // „Was ist neu“ für Nutzer – nur bei spürbaren Änderungen (Jakob, 16.11.): neuen Eintrag oben anfügen, kleine Korrekturen bekommen keinen.
  // „wichtig“ = ein kurzer Satz, den jeder wissen muss, steht im Fenster nach dem Update. Ohne „wichtig“ kommt kein Fenster. Alle Punkte stehen immer unter Einstellungen → „Neu in der App“ (Jakob, 1.1.2027)
  var NEUIGKEITEN = [
    { id: 33, version: "0.20.129", punkte: ["Der Code für deine Sicherung lässt sich auf Apple-Geräten als Passwort sichern. Beim Laden schlägt dein Gerät ihn vor."] },
    { id: 32, version: "0.20.128", wichtig: "Deine Sicherung kannst du jetzt mit einem Code schützen.", punkte: ["Sicherung mit Code: Die Datei wird verschlüsselt, auch im Ordner am Rechner. Einschalten: Einstellungen, „Sicherung und Daten“.", "Ist dir Datensicherheit wichtig, zeigt dir die Einführung auf Wunsch mehr dazu.", "Dein Profil am Ende der Einführung: alles auf einen Blick und gleich dort zu ändern."] },
    { id: 31, version: "0.20.127", wichtig: "Etwas gelöscht? Die App hebt jeden Tag einen früheren Stand auf, den du zurückholen kannst.", punkte: ["Einführung: Antippen wählt nur aus, weiter geht es immer mit „Weiter“. Nichts ist mehr vorausgewählt, und der Sanddorn gibt die Farbe an. Neu ist eine Seite, die zeigt, wo deine Daten liegen.", "Jeden Tag ein früherer Stand zum Zurückholen, die fünf neuesten bleiben: Einstellungen → „Sicherung und Daten“.", "In Chrome und Edge sichert die App auf Wunsch von selbst in einen Ordner."] },
    { id: 30, version: "0.20.126", punkte: ["„Kurzbefehl hinzufügen“ klappt jetzt auch in der App vom Home-Bildschirm: Es geht gleich in Safari weiter.", "Während der Kurzbefehl dein Rezept holt, wächst jetzt der Sanddorn."] },
    { id: 28, version: "0.20.122", punkte: ["Drei neue Farbwelten: Pflaume, Blaubeere und Buttermilch. Auch die anderen haben jetzt eine passende zweite Farbe. Auswählen: „Ich & Haushalt“, „Aussehen“, „Baukasten öffnen“."] },
    { id: 27, version: "0.20.120", punkte: ["Neu unter „Ich & Haushalt“: Zyklus. Trag deine Periode ein, dann siehst du passende Rezepte. Alles bleibt auf deinem Gerät.", "Die Einführung zeigt am Ende dein ganzes Profil. Lädt etwas, wächst jetzt überall der Sanddorn."] },
    { id: 26, version: "0.20.119", wichtig: "Rezepte kannst du jetzt auch aus einer PDF holen.", punkte: ["Rezepte aus PDF: auf + und „Foto oder PDF“ tippen. Auch mehrere Rezepte in einer Datei. Die PDF bleibt auf deinem Gerät."] },
    { id: 25, version: "0.20.118", wichtig: "Nachricht mit Rezept-Link? Kopieren, auf + tippen und einfügen.", punkte: ["Nachricht mit Rezept-Link bekommen? Kopieren, auf + und „Geteiltes einfügen“ tippen. Die App findet den Link selbst, auch von Blogs.", "„Geteiltes einfügen“ kann jetzt alles: Instagram, Blog-Link, Nachricht oder ganzes Rezept."] },
    { id: 24, version: "0.20.117", punkte: ["Rezepte holen klappt genauer: alte Kochbuch-Maße, „1 EL + 1 TL“, niederländische und jetzt auch polnische und türkische Zutaten.", "Rezept fotografieren: Kommt der App eine Menge komisch vor, fragt sie nach. Helle Schrift auf farbigem Kasten liest sie jetzt auch."] },
    { id: 23, version: "0.20.116", punkte: ["Kompass, „Worauf ich achte“: Such dir einen Fokus aus. Ausgewogen, eiweißreich, ballaststoffreich oder abnehmen bei Adipositas."] },
    { id: 21, version: "0.20.115", punkte: ["Rezept anpassen: Mengen ändern, weglassen oder ergänzen, direkt bei den Zutaten.", "„Gekocht“ gilt für Vorrat und Kompass zugleich. Was du im Fenster änderst, zählt für beide, auch wie viel du gegessen hast.", "Kompass, „Statistik“: nach Tag, Woche und vier Wochen, bis zur einzelnen Zutat. Einschalten unten im Kompass.", "Zweimal „Gekocht“? Die App erkennt selbst, ob es dasselbe Mal war, und zieht nichts doppelt ab. Ein Tipp in der Meldung ändert es.", "Kompass: „Was gab es?“ jetzt mit Bildern und klaren Gruppen. Mit Zahlen siehst du deine Woche gleich auf der ersten Seite, antippen öffnet die Statistik.", "Vorrat einsprechen: versteht viel mehr Sätze, Gerichte, Snacks und Mengen.", "Kompass: Jeden Tag ein Tipp, passend zu deiner Ernährung und dem, was gerade selten vorkommt. Als kleines Fenster, abschaltbar im Profil.", "Link in Ecosia oder einem anderen Browser geöffnet? Auf dem iPhone geht es gleich in Safari weiter.", "iPad: Die Einführung zeigt wieder alle Texte, und quer passt auch das niedrige Safari-Fenster.", "Einführung unterbrochen? Beim nächsten Öffnen wählst du „Von vorn“ oder „Weitermachen“."] },
    { id: 19, version: "0.20.109", punkte: ["Rezepte aus Blogs werden genauer gelesen: Titel, Mengen, Portionen und getrennte Teile wie Soße oder Belag.", "Hat ein Beitrag keinen Namen, schlägt die App einen passenden vor, zum Beispiel „Kichererbsen-Curry“."] },
    { id: 18, version: "0.20.108", punkte: ["Nach „Gekocht“ siehst du, was vom Vorrat abging: 2 Stück, 250 g. Ändern geht mit einem Tipp oder Satz: „noch 100 g Erbsen, ohne Zwiebel“.", "Gewürze, Soßen und Brühe gehen anteilig ab. Die App merkt sich, womit du würzt.", "Nach dem Einkauf fragt die App beim nächsten Öffnen nach dem Bon. Haken weg heißt: nicht in den Vorrat.", "Einkaufsliste: Tippe an, wie viel du brauchst, zum Beispiel 3 Avocados.", "Kochmodus: Alles Schneiden kommt vor dem Kochen.", "„An Jakob schicken“ enthält keinen Vorrat und keinen Einkauf mehr."] },
    { id: 17, version: "0.20.102", punkte: ["Kochmodus: Frag einfach. „Lies mir nochmal alle Zutaten vor“ oder „Was ist jetzt der nächste Schritt?“ Die App antwortet laut.", "Auch das bleibt auf dem Gerät. Zum Unterbrechen tippst du auf „Still“.", "Was neu ist, kannst du jederzeit nachlesen: Einstellungen, „Neu in der App“."] },
    { id: 16, version: "0.20.100", punkte: ["Vorrat einsprechen: Sag, was du gekauft, gekocht oder aufgebraucht hast. Du siehst erst, was verstanden wurde.", "Deine Stimme bleibt dabei auf dem Gerät."] },
    { id: 15, version: "0.20.99", punkte: ["Kochmodus: Zuhören läuft jetzt nur auf deinem Gerät. Nichts geht an Apple oder Google.", "Bon und Barcode: Vor der ersten Aufnahme sagt dir die App, was mit dem Bild passiert."] },
    { id: 14, version: "0.20.98", punkte: ["Barcode: Die Kamera ist jetzt quer und zeigt einen Rahmen. Etwa 20 cm Abstand genügen, dann wird das Bild schärfer.", "Bon und Barcode: Nach dem Foto oder Scan schließt sich die Kamera. Solange die App arbeitet, wächst ein kleiner Sanddorn."] },
    { id: 13, version: "0.20.97", punkte: ["Preise vergleichen: Prospekte kannst du als PDF einlesen. Die App rechnet nach und zeigt dir, was sie erkannt hat.", "Pizza, Suppe und Co. gelten nicht mehr als Zutat."] },
    // Geldsparen gibt es nur in der Test-App; wer es dort kennt (id 12), sieht hier nichts doppelt
    { id: 12, version: "0.20.96", punkte: [
      "Barcode: Die Kamera läuft in der App mit. Sobald der Code erkannt ist, geht es von selbst weiter.",
      "Allergene: „glutenfrei“ in einem Tipp oder Hashtag nimmt die Gluten-Warnung bei Weizen nicht mehr weg.",
      "Vorrat: Nachgekauftes macht ältere Ware nicht mehr frisch."
    ].concat(TESTPROTOKOLL ? ["Neu im Einkauf: Preise vergleichen. Lies Kassenbons ein, dann siehst du, wo deine Liste weniger kostet. Alles bleibt auf deinem Gerät."] : []) },
    { id: 10, version: "0.20.93", punkte: [
      "Alles in einem Reiter: „Kombüse“ zeigt Ideen, Woche und Kategorien. Die Lupe öffnet Suche und Kacheln.",
      "Neu: Der Kompass zeigt, was in deinen Gerichten selten vorkommt. Er zeigt auch, ob dabei war, worauf du achtest. Einschalten unter Einstellungen → „Funktionen“.",
      "Neu: Mahlzeiten kannst du sprechen. Die Erkennung läuft nur auf deinem Gerät.",
      "Der Kassenbon wird viel genauer gelesen: Stückzahlen, Gewichte und Rabatte landen beim richtigen Artikel. Die Summe dient als Gegenprobe.",
      "Neu: Der Barcode übernimmt die Packungsgröße. Fehlt sie, trägst du sie einmal ein. Im Vorrat steht dann, wie viel noch da ist.",
      "Neu: Kinder im Haushalt. Portionen und Hinweise passen sich dem Alter an.",
      "Neu: Rezepte aus Büchern fotografieren, über das + unten rechts.",
      "Neu: Schließt du die App beim Kochen, geht es danach beim selben Schritt weiter. Auch Timer bleiben.",
      "Auf dem iPad nutzt die Kombüse jetzt die ganze Breite." ] },
    { id: 9, version: "0.20.55", punkte: [
      "Geh einmal durch die Küche: Unter „Ich & Haushalt“ → „Deine Küche“ tippst du an, was du hast. 54 Geräte stehen zur Wahl, vom Pürierstab bis zum Gusseisentopf.",
      "Der Vorrat ist neu geordnet: oben steht, was bald weg muss, darunter die Orte wie Kühlschrank und Schrank. Putzmittel und Drogerie haben ein eigenes Fach.",
      "Kombüse sieht neu aus: große Bilder, ruhige Karten. Unter „Ich & Haushalt“ → „Aussehen“ stellst du das Aussehen selbst zusammen.",
      "Der Vorrat denkt mit: Was du beim Einkaufen abhakst, liegt danach im Vorrat. Tippst du auf „Gekocht“, zieht die App die Mengen selbst ab.",
      "Die Einkaufsliste prüft, ob dein Vorrat fürs Rezept reicht. „Wohl leer“ heißt: vermutlich zu wenig – ist noch etwas da, wische nach links.",
      "Neu zum Einschalten unter Einstellungen → „Funktionen“: Kassenbon fotografieren und Barcode scannen.",
      "Der Wochenplan reserviert Zutaten: Reicht der Vorrat nicht für alle geplanten Gerichte, steht der Rest auf der Einkaufsliste.",
      "Nach dem Einkauf sind die Zutaten für deine Gerichte von selbst reserviert. Vergisst du „Gekocht“, merkt die App das meist und zieht sie trotzdem ab – du kannst widersprechen.",
      "Übersetzungen kennen jetzt die Küche: „stock“ ist Brühe, nicht Vorrat, und jede Zutat des Rezepts steht richtig im Schritt.",
      "Neue Rezepte kommen jetzt über das + unten rechts. Nach dem Löschen gibt es immer „Rückgängig“, und kleine Knöpfe lassen sich leichter treffen.",
      "Die App erkennt deutlich mehr Zutaten, auch in englischen und niederländischen Rezepten." ] },
    { id: 8, version: "0.20.39", punkte: [
      "Neuer Kurzbefehl „In die Kombüse“: holt Beschreibung, Blog und – wenn nötig – den Ton des Reels. Laden kannst du ihn direkt in der App.",
      "Blogrezepte kommen sauber an: nur das Rezept selbst, ohne Kommentare, Menüs, Werbung oder Bedienknöpfe – bei jedem Blog.",
      "Steht nur „Rezept auf meinem Blog“ in der Beschreibung, sucht der Kurzbefehl das Rezept auf dem Blog. Passt es nicht zum Beitrag, zeigt die Ampel Gelb." ] },
    { id: 7, version: "0.20.38", punkte: [
      "Oben rechts gibt es jetzt zwei Knöpfe: „Ich & Haushalt“ (Person) für alles über dich und deine Küche, das Zahnrad für die App.",
      "Neu unter „Ich & Haushalt“: Kochniveau, Küchengeräte und welche Funktionen du nutzen willst. Fehlt einem Rezept ein Gerät, sagt die App Bescheid und schlägt Ersatz vor.",
      "Einkaufsliste und Wochenplan teilen: „Teilen“ schickt einen Link – die andere Person übernimmt alles mit einem Tipp in ihre Kombüse.",
      "Neue Kachel „Zuletzt hinzugefügt“.",
      "Die App funktioniert auch ohne Internet – nach dem ersten Öffnen." ] },
    { id: 6, version: "0.20.37", punkte: [
      "Alle Mengen in deutschen Einheiten: Tassen, Sticks, Pints, Quarts und fl oz werden in g und ml umgerechnet – das Original steht klein daneben.",
      "Nährwerte genauer: „kleine Zwiebel“ und „große Kartoffeln“ zählen mit ihrer Größe, „1 Schale Erdbeeren“ und „1 Kugel Mozzarella“ haben jetzt ein Gewicht.",
      "„2 Zehen“, „3 Scheiben“, „2 Dosen“ – Einheiten stehen jetzt in der Mehrzahl." ] },
    { id: 5, version: "0.20.36", punkte: [
      "Dein Kombüse-Profil: eine Profil-Nummer in den Einstellungen – ohne Konto, E-Mail oder Passwort. Mit „Sicherung laden“ wird ein zweites Gerät zum selben Profil.",
      "Nährwerte jetzt auch für Burger-Brötchen, Fleischersatz (z. B. Like Chicken, Veggie-Hack), Sushi-Reis, Panko, Kloßteig und mehr.",
      "Titel einheitlich: Gerichtsnamen wie „Sushi Burrito“ oder „Shawarma“ bleiben und werden großgeschrieben.",
      "Zwei Rezepte in einem Beitrag („1) … 2) …“) bekommen je einen eigenen Abschnitt." ] },
    { id: 4, version: "0.20.35", punkte: [
      "Neu: Prüf-Ampel. Die App vergleicht jedes Rezept mit der Beschreibung. Fehlt etwas oder passt etwas nicht, steht oben im Rezept ein Hinweis – mit „Beschreibung ansehen“, „Korrigieren“ oder „Passt so“.",
      "Abschalten kannst du die Ampel in den Einstellungen.",
      "„Alles pürieren“ zählt jetzt auch Kräuter wie Basilikum mit, „Step 1:“ ohne Überschrift wird erkannt, Rabattcodes landen nicht mehr bei den Zutaten." ] },
    { id: 3, version: "0.20.34", punkte: [
      "„Neu“ ist jetzt das + oben bei „Rezepte“ – unten ist Platz für Neues.",
      "Alle auf Instagram gespeicherten Rezepte holst du unter Einstellungen → „Rezepte holen“ auf einen Schlag.",
      "Rezepte mit Tippfehlern und Abschnitten ohne „Zutaten:“ (z. B. „Soße:“, „Panade:“) werden jetzt richtig sortiert.",
      "Blog- und Kochbuch-Hinweise („Rezept auf … unter „…““, „Seite 222“) werden erkannt, samt Rezeptname." ] },
    { id: 2, version: "0.20.33", punkte: [
      "Teilrezepte mit eigener Anleitung (z. B. „Frischkäse Zubereitung“) bekommen eine Überschrift – was am Vortag passieren muss, steht jetzt vorn.",
      "Selbst gemachte Zutaten werden bei den Nährwerten nicht mehr doppelt gezählt.",
      "„Ohne Öl anbraten“ fügt kein Öl mehr zu den Zutaten hinzu.",
      "Kein Schritt geht mehr verloren, wenn er mit „…, sodass …“ weitergeht.",
      "Persönliche Anmerkungen in Klammern verschwinden aus den Schritten, Titel werden richtig großgeschrieben." ] },
    { id: 1, version: "0.20.31", punkte: [
      "Du kannst jetzt auch ein Foto aus deinen Fotos als Titelbild wählen – nicht nur mit der Kamera.",
      "Schritte werden besser erkannt, z. B. „Backofen vorheizen“ steht jetzt am Anfang statt am Ende.",
      "Öl, Salz oder Speisestärke, die nur in den Schritten vorkommen, stehen jetzt auch bei den Zutaten.",
      "Steht eine Zutat im Original doppelt, wählst du mit einem Tipp die richtige Menge.",
      "Ist ein Beitrag gelöscht oder privat, sagt dir die App das, statt ein leeres Rezept anzulegen." ] }
  ];
  function neuigkeitenListe() { return NEUIGKEITEN.filter(function (x) { return TESTPROTOKOLL || x.id !== 13; }); }
  function neuigkeitenTeil(x) { return '<section class="sec"><div class="sec-head"><h3>Version ' + esc(x.version) + '</h3></div><ul class="small">' + x.punkte.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join("") + '</ul></section>'; }
  function neuigkeitenSheet() { // alles zum Nachlesen, die neuesten drei offen
    var l = neuigkeitenListe(); sheet('<button class="btn ghost zurueckzu" data-a="settings">' + ic("back") + 'Einstellungen</button><h2>Neu in der App</h2>' + l.slice(0, 3).map(neuigkeitenTeil).join("") + '<details class="neualt"><summary>Ältere Versionen</summary>' + l.slice(3).map(neuigkeitenTeil).join("") + '</details><button class="btn soft" data-a="close-sheet">Fertig</button>');
  }
  function neuigkeitenPruefen() { // nur Wichtiges, auch aus übersprungenen Versionen, höchstens drei Sätze
    var l = neuigkeitenListe(), id = l.length ? l[0].id : 0, alt = S.meta.neuigkeiten || 0; if (!id || alt >= id) return;
    var merken = function () { S.meta.neuigkeiten = id; save("meta"); }, neu = l.filter(function (x) { return x.id > alt && x.wichtig; }).slice(0, 3);
    if (!S.prefs.onboarded || !neu.length) return merken(); // Neue Nutzer kennen schon alles
    if (einwilligungFehlt()) return;
    (function zeigen() {
      if (!ebeneFrei()) { setTimeout(zeigen, 1500); return; }
      if ((S.meta.neuigkeiten || 0) >= id) return; merken();
      sheet('<h2>Neu in der Kombüse</h2><ul class="neuliste">' + neu.map(function (x) { return '<li>' + ic("sparkle") + '<span>' + esc(x.wichtig) + '</span></li>'; }).join("") + '</ul>' +
        '<button class="btn accent" data-a="close-sheet">Alles klar</button><button class="btn ghost" data-a="neuigkeiten">Alles nachlesen</button>');
    })();
  }
  function wasNeuPruefen() {
    if (!S.prefs.onboarded || (S.meta.wasNeu || 0) >= WASNEU_VERSION || einwilligungFehlt()) return;
    var v = scVersion() || "einfach", link = (window.KURZBEFEHL_LINKS || {})[v];
    if (!link) return; // ohne fertigen Kurzbefehl nichts verlangen
    (function zeigen() {
      if (!ebeneFrei()) { setTimeout(zeigen, 1500); return; }
      var andere = v === "komplett" ? "einfach" : "komplett", linkAndere = (window.KURZBEFEHL_LINKS || {})[andere];
      sheet('<p class="small" style="margin:0;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:var(--brand-text)">Neue Version</p><h2>Neuer Kurzbefehl: holt Beschreibung, Blog und Ton</h2><p class="small muted">Der alte Kurzbefehl funktioniert nicht mehr zuverlässig. Bitte einmal austauschen – dauert eine Minute.</p>' +
        '<div class="group" style="padding:16px;display:grid;gap:10px"><b>1 · Alten Kurzbefehl löschen</b><span class="small muted">In der Kurzbefehle-App lange auf den alten Kurzbefehl drücken („Ins Rezeptbuch“ oder deinen selbst gebauten „' + SC_NAME + '“) → Löschen. Das geht nur von Hand – Apple lässt Apps keine Kurzbefehle löschen.</span>' +
        '<a class="btn soft" href="shortcuts://">Kurzbefehle-App öffnen</a></div>' +
        '<div class="group" style="padding:16px;display:grid;gap:10px"><b>2 · Neuen Kurzbefehl laden</b><span class="small muted">Er heißt „' + SC_NAME + '“ und holt Beschreibung, Blog und Ton. Tippe auf „Kurzbefehl laden“. Safari zeigt dir den Rest.</span>' +
        '<button class="btn accent" data-a="kb-laden">Kurzbefehl laden</button>' +
        (linkAndere && linkAndere !== link ? '<button class="btn ghost" data-a="wasneu-version" data-v="' + andere + '">Lieber „' + (andere === "komplett" ? "Komplett" : "Einfach") + '“</button>' : '') + '</div>' +
        '<button class="btn soft" data-a="coach-start" data-k="teilen" data-wn="1">' + ic("play") + 'So geht das Teilen – mit Bildern</button>' +
        '<p class="small muted">Die Anleitung mit Bildern findest du jederzeit unter Einstellungen → „Hilfe und Infos“.</p>' +
        '<button class="btn" data-a="wasneu-ok">Erledigt</button><button class="btn ghost" data-a="close-sheet">Später erinnern</button>');
    })();
  }
  function kurzbefehlBanner() {
    if (S.prefs.kurzbefehl !== "einfach" || !komplettBereit() || S.meta.kbTippWeg) return "";
    var n = entries().filter(function (e) { return !e.example && /\/(reel|reels|tv)\//.test((e.recipe.source && e.recipe.source.url) || "") && !K.completeness(e.recipe).enough; }).length;
    if (!n) return "";
    return '<div class="banner">' + ic("sparkle") + '<div class="main"><b>' + n + (n === 1 ? ' Rezept aus einem Reel ist' : ' Rezepte aus Reels sind') + ' unvollständig.</b> Mit dem Kurzbefehl „Komplett“ kommt der Ton aus dem Video mit.</div><button class="btn accent" data-a="sc-wahl">Ansehen</button><button class="iconbtn" data-a="kb-tipp-weg" aria-label="Hinweis ausblenden">' + ic("x") + '</button></div>';
  }
  function exportAnleitungSheet(weiter) {
    var schritt = function (n, t) { return '<li style="display:flex;gap:12px;align-items:flex-start"><span style="flex:none;width:28px;height:28px;border-radius:14px;background:var(--brand);color:var(--brand-ink);font-weight:700;display:grid;place-items:center;font-size:0.85rem">' + n + '</span><span>' + t + '</span></li>'; };
    sheet('<h2>Alle Rezepte aus Instagram holen</h2><p class="small muted">Hol alles, was du auf Instagram gespeichert hast, auf einen Schlag in die Kombüse. Einmal anfordern, dann einlesen. Die Datei bleibt auf deinem iPhone; es kommen nur neue Rezepte dazu.</p>' +
      '<ol style="list-style:none;margin:0;padding:0;display:grid;gap:14px">' +
      schritt(1, 'In Instagram: <b>Profil → ☰ → Kontenübersicht → Deine Informationen und Berechtigungen → Deine Informationen herunterladen</b>') +
      schritt(2, '<b>Informationen herunterladen</b> → nur <b>„Gespeichert“</b> auswählen → <b>Auf Gerät herunterladen</b>, Format <b>JSON</b>, Zeitraum <b>Gesamter Zeitraum</b> → Dateien erstellen') +
      schritt(3, 'Wenn Instagram Bescheid gibt (kann etwas dauern): Datei <b>herunterladen</b>') +
      schritt(4, 'Hier auf <b>„Datei auswählen“</b> tippen – fertig') + '</ol>' +
      '<label class="btn accent" for="expfile" style="cursor:pointer">' + ic("file") + 'Datei auswählen</label>' +
      '<button class="btn soft" data-a="export-spaeter" data-weiter="' + esc(weiter || "") + '">Später' + (weiter ? ' – erst den Kurzbefehl einrichten' : '') + '</button>' +
      '<p class="small muted">Später findest du das unter Einstellungen → „Rezepte holen“.</p>');
  }
  function handleImport(p, forceSave) {
    if (!TESTPROTOKOLL) return handleImportEcht(p, forceSave);
    var vorher = {}; Object.keys(S.recipes || {}).forEach(function (k) { vorher[k] = S.recipes[k] && S.recipes[k].updatedAt || 1; });
    var ok, fehler = null;
    try { ok = handleImportEcht(p, forceSave); } catch (x) { fehler = String(x && x.stack || x); }
    try { protokollieren(p, ok, fehler, vorher); } catch (x) { /* Protokoll darf nie stören */ }
    if (fehler) throw new Error(fehler);
    return ok;
  }
  function protokollieren(p, ok, fehler, vorher) {
    S.protokoll = S.protokoll || [];
    var ids = Object.keys(S.recipes || {}).filter(function (k) { return !vorher[k] || (S.recipes[k].updatedAt || 1) !== vorher[k]; });
    if (!ids.length && UI.detail && S.recipes[UI.detail]) ids = [UI.detail];
    var ergebnis = ids.map(function (id) {
      var e = S.recipes[id], r = e.recipe || {}, pr = null;
      try { pr = K.pruefeRezept(r, e.input && (e.input.caption || "")); } catch (x) { pr = { fehler: String(x) }; }
      return { id: id, neu: !vorher[id], rezept: r, input: e.input, ampel: pr && pr.ampel, pruefung: pr };
    });
    var eintrag = { nr: (S.protokoll.length ? S.protokoll[S.protokoll.length - 1].nr : 0) + 1, zeit: new Date().toISOString(), app: APP_VERSION, kern: K.VERSION,
      ok: ok, fehler: fehler, angekommen: p, laengen: S.meta.lastImport, ergebnis: ergebnis, offenesBlatt: UI.blogPending ? "blog-wahl" : null };
    S.protokoll.push(eintrag);
    if (S.protokoll.length > 60) S.protokoll = S.protokoll.slice(-60);
    save("protokoll"); sofortSpeichern();
    var a = ergebnis[0] && ergebnis[0].ampel;
    setTimeout(function () { toast("Testprotokoll #" + eintrag.nr + (a ? " · Ampel " + a : ok ? "" : " · nicht gespeichert")); }, 900);
  }
  function protokollSheet() {
    var L = S.protokoll || [];
    sheet('<h2>Testprotokoll</h2><p class="small">Jeder Import in der Test-App wird hier mit allem gespeichert, was ankam und was der Kern daraus gemacht hat. Am Ende einer Testrunde einmal exportieren und per AirDrop an den Mac schicken (Ordner Downloads).</p>' +
      '<div class="group">' + (L.length ? L.slice().reverse().slice(0, 15).map(function (e) {
        var r = e.ergebnis[0]; return '<div class="row"><span class="main"><span class="title">#' + e.nr + ' ' + esc(r ? (r.rezept.title || "(ohne Titel)") : e.ok ? "(offen)" : "nicht gespeichert") + '</span><span class="sub">' +
          esc(e.zeit.slice(11, 16)) + ' · ' + (r ? (r.rezept.ingredients || []).length + ' Zutaten · ' + (r.rezept.steps || []).length + ' Schritte · Ampel ' + (r.ampel || "–") : "") + (e.angekommen && e.angekommen.bu ? ' · Blog' : '') + (e.angekommen && e.angekommen.s ? ' · Ton' : '') + '</span></span></div>';
      }).join("") : '<div class="row"><span class="main"><span class="sub">Noch nichts importiert.</span></span></div>') + '</div>' +
      '<div class="btnrow"><button class="btn" data-a="protokoll-export"' + (L.length ? '' : ' disabled') + '>Exportieren (' + L.length + ')</button><button class="btn soft" data-a="protokoll-leeren"' + (L.length ? '' : ' disabled') + '>Leeren</button></div>' +
      '<button class="btn soft" data-a="close-sheet">Schließen</button>');
  }
  function protokollExport() {
    var L = S.protokoll || [], name = "kombuese-protokoll-" + new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-") + ".json";
    var inhalt = JSON.stringify({ art: "kombuese-testprotokoll", version: 1, erstellt: new Date().toISOString(), app: APP_VERSION, kern: K.VERSION, eintraege: L }, null, 1);
    var datei = null; try { datei = new File([inhalt], name, { type: "application/json" }); } catch (x) { /* alt */ }
    if (datei && navigator.canShare && navigator.canShare({ files: [datei] })) { navigator.share({ files: [datei], title: name }).catch(function () {}); return; }
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([inhalt], { type: "application/json" })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 1000);
  }
