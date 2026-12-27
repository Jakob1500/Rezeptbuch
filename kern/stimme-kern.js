/**
 * Stimme-Kern (25.12.2026) – Kochmodus vorlesen und Sprachbefehle verstehen. Nur Rechnen: kein Mikrofon, kein Ton, kein Netz.
 * vorlesen(text)  → Text, wie man ihn spricht („200 g“ → „200 Gramm“)
 * befehl(gehört)  → { art, … } oder null. Neuer Befehl: hier eine Zeile, in app/js/20a-kochstimme.js die Antwort, in tests/stimme.test.js ein Beispiel.
 */
(function (root) {
  "use strict";
  var EINHEIT = [["kg", "Kilogramm"], ["g", "Gramm"], ["ml", "Milliliter"], ["cl", "Zentiliter"], ["l", "Liter"], ["EL", "Esslöffel"], ["TL", "Teelöffel"], ["cm", "Zentimeter"], ["mm", "Millimeter"], ["Msp\\.?", "Messerspitze"], ["Pck\\.?", "Päckchen"], ["Stk\\.?", "Stück"], ["Min\\.?", "Minuten"], ["Std\\.?", "Stunden"], ["Sek\\.?", "Sekunden"]];
  var BRUCH = { "½": "einhalb", "¼": "einviertel", "¾": "dreiviertel", "⅓": "eindrittel", "⅔": "zweidrittel" }, ALLEIN = { "½": "halbe", "¼": "viertel", "¾": "dreiviertel", "⅓": "drittel", "⅔": "zweidrittel" };
  function vorlesen(text) {
    var t = String(text || "").replace(/^##\s*/, "").replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, " ");
    t = t.replace(/(\d)\s*([–-])\s*(?=\d)/g, "$1 bis ").replace(/\b(\d+)\s+1\/2\b/g, "$1½").replace(/(^|[^\d\/])1\/2\b/g, "$1½").replace(/(^|[^\d\/])1\/4\b/g, "$1¼").replace(/(^|[^\d\/])3\/4\b/g, "$1¾").replace(/(^|[^\d\/])1\/3\b/g, "$1⅓").replace(/(^|[^\d\/])2\/3\b/g, "$1⅔");
    t = t.replace(/\b1½/g, "eineinhalb").replace(/(\d)\s*([½¼¾⅓⅔])/g, function (_, d, b) { return b === "½" ? d + BRUCH[b] : d + " " + BRUCH[b]; }).replace(/[½¼¾⅓⅔]/g, function (b) { return ALLEIN[b]; });
    t = t.replace(/(\d)\s*°\s*C\b/g, "$1 Grad").replace(/(\d)\s*°(?!\s*F)/g, "$1 Grad").replace(/\bca\.\s*/g, "etwa ").replace(/\bz\.\s?B\./g, "zum Beispiel").replace(/\bevtl\./g, "eventuell").replace(/\bggf\./g, "gegebenenfalls").replace(/\bbzw\./g, "beziehungsweise").replace(/≈\s*/g, "etwa ");
    EINHEIT.forEach(function (e) { t = t.replace(new RegExp("(\\d|halbe|viertel|dreiviertel|einhalb|drittel)\\s*" + e[0] + "(?![A-Za-zÄÖÜäöüß])", "g"), "$1 " + e[1]); });
    return t.replace(/\b1 (Minute|Stunde|Sekunde)n\b/g, "1 $1").replace(/\s*[·•]\s*/g, ", ").replace(/\s*\/\s*/g, " oder ").replace(/\s+/g, " ").trim();
  }
  // iOS bricht lange Texte ab: in Sätze teilen, höchstens etwa 180 Zeichen
  function haeppchen(text) {
    var out = []; String(text || "").split(/(?<=[.!?:;])\s+/).forEach(function (s) { while (s.length > 190) { var n = s.lastIndexOf(", ", 180); if (n < 60) n = s.lastIndexOf(" ", 180); if (n < 1) n = 180; out.push(s.slice(0, n + 1).trim()); s = s.slice(n + 1).trim(); } if (s) out.push(s); });
    return out;
  }
  var ZAHL = { ein: 1, eine: 1, einen: 1, einer: 1, eins: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, "fünf": 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, "zwölf": 12, dreizehn: 13, vierzehn: 14, "fünfzehn": 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 }, ZEHNER = { zwanzig: 20, "dreißig": 30, dreissig: 30, vierzig: 40, "fünfzig": 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 }, REIHE = { ersten: 1, erster: 1, zweiten: 2, zweiter: 2, dritten: 3, dritter: 3, vierten: 4, vierter: 4, "fünften": 5, "fünfter": 5, sechsten: 6, siebten: 7, achten: 8, neunten: 9, zehnten: 10 };
  function zahl(w) {
    if (/^\d+([.,]\d+)?$/.test(w)) return parseFloat(w.replace(",", ".")); if (w in ZAHL) return ZAHL[w]; if (w in ZEHNER) return ZEHNER[w]; if (w in REIHE) return REIHE[w];
    var m = /^(.+)und(.+)$/.exec(w); return m && ZEHNER[m[2]] && ZAHL[m[1]] < 10 ? ZEHNER[m[2]] + ZAHL[m[1]] : null;
  }
  function minuten(t) { // „eineinhalb Stunden“, „eine Stunde und zehn Minuten“, „30 Sekunden“
    var s = 0, da = false; t = t.replace(/\b(eineinhalb|anderthalb)\b/g, "1.5").replace(/\bzweieinhalb\b/g, "2.5").replace(/\beine halbe stunde\b|\bhalbe stunde\b/g, "30 minuten").replace(/\b(?:eine )?viertelstunde\b/g, "15 minuten").replace(/\b(?:eine )?dreiviertelstunde\b/g, "45 minuten");
    t.replace(/([\wäöüß.,]+)\s+(stunden?|minuten?|min|sekunden?)\b/g, function (_, z, e) { var n = zahl(z.replace(/[.,]$/, "")); if (n == null) return; da = true; s += n * (/^st/.test(e) ? 60 : /^m/.test(e) ? 1 : 1 / 60); });
    return da && s > 0 && s <= 1440 ? Math.round(s * 100) / 100 : null;
  }
  // Reihenfolge zählt: das Genauere zuerst
  var MUSTER = [
    ["hilfe", /\b(was kann ich (?:alles )?sagen|welche befehle|befehle|hilfe)\b/],
    ["mikro-aus", /\b(mikro(?:fon)? aus|(?:hör|höre) auf zu(?:zu)?hören|nicht mehr zuhören|zuhören beenden)\b/],
    ["timer-weg", /\b(timer|wecker)\b.*\b(stopp?|aus|aufhören|löschen|lösche|beenden|abbrechen)\b|\b(stopp?|lösche|beende)\b.*\b(timer|wecker)\b/],
    ["timer-rest", /\bwie (?:lange|viel(?:e)? (?:zeit|minuten)) (?:noch|läuft|bleib)|\b(?:rest|zeit) (?:vom|des) timer/],
    ["temperatur", /\b(welche temperatur|wie heiß|wie viel grad|wieviel grad|wie warm|(?:auf )?wie viel grad)\b/],
    ["alle-zutaten", /\b(alle zutaten|ganze zutatenliste|zutatenliste)\b/],
    ["zutaten", /\b(was brauche? ich|was brauchen wir|welche zutaten|zutaten|was kommt (?:da )?rein|was muss (?:da )?rein)\b/],
    ["dauer", /\b(wie lange|wie viele minuten|wieviele minuten)\b/],
    ["danach", /\b(was kommt (?:danach|dann|als nächstes|nachher)|was mache? ich (?:danach|dann|als nächstes)|nächster schritt was)\b/],
    ["wo", /\b(welcher schritt|wo (?:bin ich|sind wir)|wie viele schritte|wieviele schritte)\b/],
    ["anfang", /\b(von vorne?|(?:zum|ganz zum) anfang|neu anfangen|erster schritt|ersten schritt)\b/],
    ["ende", /\b(letzter schritt|zum letzten schritt|zum ende)\b/],
    ["beenden", /\b(kochmodus (?:beenden|schließen|aus|zu)|beende den kochmodus)\b/],
    ["langsamer", /\blangsamer\b/], ["schneller", /\bschneller\b/],
    ["still", /\b(sei (?:leise|still|ruhig)|ruhe|stopp?|pause|halt|nicht (?:mehr )?vorlesen)\b/],
    ["zurueck", /\b(zurück|vorheriger?|vorherigen|davor|einen schritt zurück)\b/],
    ["nochmal", /\b(noch ?(?:ein)?mal|wiederhol\w*|wie bitte|lies (?:es |das )?vor|vorlesen|was hast du gesagt)\b/],
    ["weiter", /\b(weiter|nächste[rns]?|fertig|erledigt|und dann|hab ich|habe ich|okay|ok)\b/]
  ];
  // \b kennt keine Umlaute („heiß“ hätte dort kein Wortende): eigene Wortgrenze
  var RAND = "(?:(?<![\\wäöüß])(?=[\\wäöüß])|(?<=[\\wäöüß])(?![\\wäöüß]))"; MUSTER.forEach(function (m) { m[1] = new RegExp(m[1].source.replace(/\\b/g, RAND)); });
  // Alles, was jemand sagen könnte, als Liste für die Spracherkennung auf dem Gerät. Jeder Satz muss von befehl() verstanden werden (tests/stimme.test.js)
  function saetze(zutaten) {
    var l = ["weiter", "okay weiter", "nächster schritt", "fertig", "erledigt", "zurück", "einen schritt zurück", "nochmal", "noch einmal", "wie bitte", "lies vor", "wiederholen", "was brauche ich", "welche zutaten", "alle zutaten", "was kommt danach", "was kommt als nächstes", "wie lange", "wie lange noch", "timer starten", "timer stopp", "timer aus", "wie viel grad", "wie heiß", "von vorne", "letzter schritt", "welcher schritt", "langsamer", "schneller", "stopp", "pause", "sei leise", "mikrofon aus", "kochmodus beenden", "hilfe", "was kann ich sagen"];
    var w = Object.keys(ZAHL).filter(function (x) { return !/^(ein|einen|einer|eins|zwo)$/.test(x); }).concat(Object.keys(ZEHNER).filter(function (x) { return x !== "dreissig"; }), ["fünfundzwanzig", "fünfunddreißig", "fünfundvierzig"]);
    w.forEach(function (x) { l.push("timer " + x + (x === "eine" ? " minute" : " minuten")); if (zahl(x) > 1 && zahl(x) < 16) l.push("schritt " + x); }); l.push("schritt eins", "timer eine stunde", "timer eine halbe stunde", "timer dreißig sekunden");
    [3, 5, 8, 10, 12, 15, 20, 25, 30, 40, 45].forEach(function (n) { l.push("timer " + n + " minuten"); }); for (var n = 1; n < 13; n++) l.push("schritt " + n);
    (zutaten || []).slice(0, 40).forEach(function (z) { var t = String(z || "").toLowerCase().replace(/\(.*?\)|,.*$/g, " ").replace(/[^a-zäöüß\s-]/g, " ").replace(/\s+/g, " ").trim(), k = t.split(" "); if (!t || t.length > 40) return; l.push("wie viel " + t); if (k.length > 1) l.push("wie viel " + k[k.length - 1]); });
    l = l.concat(["weiter", "zurück", "nochmal", "stopp", "hilfe"].map(function (x) { return "kombüse " + x; })); return l.filter(function (x, i) { return l.indexOf(x) === i; });
  }
  function befehl(gehoert) {
    var t = String(gehoert || "").toLowerCase().replace(/[!?;:„“"]/g, " ").replace(/[.,](?!\d)/g, " ").replace(/\s+/g, " ").trim(), gerufen = /\bkomb[üu]se\b/.test(t); if (!t) return null;
    if (/^(kombüse )?wie bitte$/.test(t)) return { art: "nochmal" };
    t = t.replace(/\b(hey |hallo |ok |okay )?komb[üu]se\b/g, " ").replace(/\b(bitte|mal|jetzt|doch)\b/g, " ").replace(/\s+/g, " ").trim(); if (!t) return gerufen ? { art: "hilfe" } : null;
    if (!gerufen && t.split(" ").length > 9) return null; // normales Gespräch in der Küche
    var m, min = minuten(t);
    if (/\b(timer|wecker|stoppuhr|erinner\w*)\b/.test(t) && !/\b(stopp?|aus|lösche|löschen|beende|beenden|abbrechen|noch)\b/.test(t) || min && /^(?:stell\w* )?(?:auf )?(?:[\wäöüß]+ ){1,5}$/.test(t + " ") && !/\bwie\b/.test(t) && /\b(stell\w*|start\w*)\b/.test(t)) return { art: "timer", min: min };
    if ((m = /\bschritt (?:nummer )?([\wäöüß]+)\b/.exec(t)) && zahl(m[1])) return { art: "schritt", n: zahl(m[1]) };
    if ((m = /\b([\wäöüß]+) schritt\b/.exec(t)) && REIHE[m[1]]) return { art: "schritt", n: REIHE[m[1]] };
    if (/\bwie ?viele? (?:grad|minuten|zeit|schritte|stunden)\b/.test(t)) { /* unten */ }
    else if ((m = /\b(?:wie ?viele?|welche menge|menge(?: an| von)?) (.+)$/.exec(t))) { var w = m[1].replace(/\b(brauche? ich|brauchen wir|kommt|kommen|muss|müssen|soll|sollen|noch|da|rein|hinein|dazu|denn|nochmal|war|waren|das|der|die|den|von|an|nehme ich|ist|sind)\b/g, " ").replace(/\s+/g, " ").trim(); return w ? { art: "menge", zutat: w } : { art: "zutaten" }; }
    for (var i = 0; i < MUSTER.length; i++) if (MUSTER[i][1].test(t)) return { art: MUSTER[i][0] };
    return gerufen ? { art: "unklar", text: t } : null;
  }
  // „Salz“ → passende Zutat; auch „Tomaten“ bei „Gehackte Tomaten“ und „Mehl“ bei „Weizenmehl“
  function stamm(x) { return String(x || "").toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss").replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean).map(function (w) { return w.length > 4 ? w.replace(/(en|er|es|n|e|s)$/, "") : w; }); }
  function zutatFinden(zutaten, wort) {
    var s = stamm(wort); if (!s.length) return []; return (zutaten || []).filter(function (i) { var n = stamm(i.name); return s.every(function (w) { return n.some(function (x) { return x === w || w.length > 3 && x.slice(-w.length) === w || x.length > 3 && w.slice(-x.length) === x; }); }); });
  }
  function grad(text) { var m = /(\d{2,3})\s*°\s*C?(?:\s*\(?([OU][a-zäöü\/-]+(?:hitze|luft))?)?/.exec(String(text || "")); return m ? m[1] + " Grad" + (m[2] ? " " + m[2] : "") : ""; }
  var api = { VERSION: "0.1.0", vorlesen: vorlesen, haeppchen: haeppchen, befehl: befehl, minuten: minuten, zutatFinden: zutatFinden, grad: grad, saetze: saetze };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.StimmeKern = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
