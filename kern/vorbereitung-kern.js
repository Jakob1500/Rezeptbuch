/**
 * Vorbereitung-Kern (28.12.2026): Was muss vor dem Kochen geschnitten sein, und welche Zutat nennt nur der Text? Reine Rechenlogik.
 * ablauf(r, K) → wie K.kochAblauf(r), dazu:
 *   im Schritt „Alles bereitlegen“  vorher: { Zutat-Nummer: "in Scheiben schneiden" }  und  fehlt: ["Zwiebel"]
 *   in jedem Schritt                fehlt: Zutaten, die der Schritt nennt, die aber nicht in der Zutatenliste stehen
 * Steht das Schneiden erst mitten im Kochen („Pilze in Scheiben schneiden und anbraten“), wandert es nach vorn. Das Rezept selbst bleibt, wie es ist.
 */
(function (root) {
  "use strict";
  var HITZE = /(?:^|[^a-zäöüß])(?:an|mit|ge|ver|auf|ab|über|aus)?(?:brat|schwitz|dünst|röst|koch|köchel|back|grill|frittier|schmor|gar|erhitz|erwärm|lösch)(?:e|en|t|et|st|n)?(?![a-zäöüß])|(?:^|\s)(?:brate|koche|lösche|schwitze|dünste|röste|erhitze)\s/i;
  var TUN = "(?:putzen|waschen|abspülen|schälen|entkernen|schneiden|kleinschneiden|aufschneiden|würfeln|hacken|halbieren|vierteln|achteln|raspeln|reiben|hobeln|zerkleinern|zerteilen|abziehen|stifteln|zupfen)";
  var WIE = "(?:(?:gründlich|vorsichtig|dann|sehr|ganz|fein|grob|klein|quer|längs|dünn|mundgerecht|in\\s+(?:[a-zäöüß0-9,-]+\\s+){0,4}(?:cm\\s+)?(?:[a-zäöüß]+\\s+)?[A-ZÄÖÜ][a-zäöüß]+)\\s+)*";
  var EINS = WIE + TUN, TUNKETTE = EINS + "(?:\\s*(?:,\\s*(?:und\\s+)?|und\\s+)" + EINS + ")*";
  var VORN = "(?:(?:[Zz]uerst|[Dd]ann|[Dd]anach|[Nn]un|[Jj]etzt|[Aa]nschließend|[Ii]nzwischen|[Ww]ährenddessen|[Zz]wischendurch|[Ii]n der Zwischenzeit|[Pp]arallel(?: dazu)?|[Aa]ls [Nn]ächstes)\\s+)?";
  var WORT = "(?:[Dd](?:ie|en|as|er)|und|&|,|beide|restlichen?|übrigen?|frischen?|frischer|roten?|gelben?|grünen?|braunen?|weißen?|kleinen?|großen?|\\d+(?:[.,]\\d+)?|g|kg|EL|TL|Stück|[A-ZÄÖÜ][a-zäöüß-]{2,})";
  var SATZ = new RegExp("^" + "(" + VORN + ")(" + WORT + "(?:\\s*,\\s*|\\s+)(?:" + WORT + "(?:\\s*,\\s*|\\s+))*?|" + WORT + "\\s+)(" + TUNKETTE + ")(?:(\\s*,\\s*|\\s+und\\s+)(.+?))?\\s*[.!]?$");
  var BEFEHL = /^(?:(?:zuerst|dann|danach|nun|jetzt|anschließend)\s+)?(schneide|hacke?|würfele?|würfle|schäle|putze|halbiere|viertele?|viertle|reibe|rasple|raspele?|hobele?|hoble)(?:t|n sie)?\s+(.+?)\s*[.!]?$/i;
  var GRUND = { schneide: "schneiden", hack: "hacken", hacke: "hacken", "würfel": "würfeln", "würfele": "würfeln", "würfle": "würfeln", "schäle": "schälen", putze: "putzen", halbiere: "halbieren", viertel: "vierteln", viertele: "vierteln", viertle: "vierteln", reibe: "reiben", rasple: "raspeln", raspel: "raspeln", raspele: "raspeln", hobel: "hobeln", hobele: "hobeln", hoble: "hobeln" };
  // Danach geht es noch um Teile der Zutat oder um die nächste Zutat: Satz lieber lassen, wie er ist
  var REST_NEIN = /^(?:und\s+)?(?:(?:die|den|das|der)\s|[A-ZÄÖÜ])|abschneid|entfern|schäl|schneid|würfeln|hacken|tupfen|trocken|befrei|stielansatz|abzupf|kerne|jeweils|davon|beiseite/;
  // Wird braun oder welk, gehört frisch geschnitten oder ist schon fertig: bleibt, wo es steht
  var SPAETER = /^(?:schwarzer )?pfeffer$|^salz|reis|gehackt|gewürfelt|avocado|apfel|äpfel|birne|banane|basilikum|brot|baguette|brötchen|käse|parmesan|mozzarella|feta|\bei(?:er)?\b|kuchen|teig|butter|schokolade|pulver|dose|passiert|gemahlen|getrocknet|brühe|saft|mark\b|paste|öl\b/i;
  // Was üblich ist, wenn das Rezept kein Wort zum Schneiden sagt
  var SONST = [[/frühlingszwiebel|lauchzwiebel/i, "in Ringe schneiden"], [/zwiebel|schalotte/i, "schälen und würfeln"], [/knoblauch/i, "schälen und fein hacken"], [/pilz|champignon|egerling|seitling|shiitake|pfifferling/i, "putzen und schneiden"], [/^(?:rote |gelbe |grüne )?paprika(?:schoten?)?s?$/i, "entkernen und schneiden"], [/zucchini|aubergine/i, "schneiden"], [/möhre|karotte/i, "schälen und schneiden"], [/lauch|porree/i, "waschen und in Ringe schneiden"], [/staudensellerie|stangensellerie/i, "schneiden"], [/brokkoli|blumenkohl/i, "in Röschen teilen"]];
  var FERTIG = /gehackt|gewürfelt|röst|getrocknet|pulver|granulat|gemahlen|tk\b|tiefgekühlt|gefroren|glas\b|dose|eingelegt|fertig|geschnitten gekauft|paste|creme|suppe|brühe|sauce|soße|öl|chips|baby|mini/i;
  var FORM = /(würfel|scheiben|ringe|streifen|stücke|stifte|spalten|röschen)(?![a-zäöüß])/i, FORMTEXT = { "würfel": "in Würfel schneiden", scheiben: "in Scheiben schneiden", ringe: "in Ringe schneiden", streifen: "in Streifen schneiden", "stücke": "in Stücke schneiden", stifte: "in Stifte schneiden", spalten: "in Spalten schneiden", "röschen": "in Röschen teilen" };
  var NOTIZ = [[/(?:in )?((?:sehr |ganz )?(?:feinen?|dünnen?|groben?|grob|kleinen?|großen?|fein)\s+)?(würfeln?|scheiben|ringen?|streifen|stücken?|stifte|spalten)(?![a-zäöüß])/i, function (m) { var f = m[2].toLowerCase().replace(/^würfeln$/, "würfel").replace(/^ringen$/, "ringe").replace(/^stücken$/, "stücke"); return "in " + (m[1] ? m[1].toLowerCase().trim().replace(/en$/, "e").replace(/(fein|grob)$/, "$1e") + " " : "") + f.charAt(0).toUpperCase() + f.slice(1) + " schneiden"; }],
    [/(fein|grob|klein)?\s*(gewürfelt|gehackt|geschnitten|gerieben|geraspelt|gehobelt|halbiert|geviertelt|geschält)/i, function (m) { return (m[1] ? m[1].toLowerCase() + " " : "") + { "gewürfelt": "würfeln", gehackt: "hacken", geschnitten: "schneiden", gerieben: "reiben", geraspelt: "raspeln", gehobelt: "hobeln", halbiert: "halbieren", geviertelt: "vierteln", "geschält": "schälen" }[m[2].toLowerCase()]; }]];
  var SCHNITT = /schneid|schnitt|würfel(?:n|e|t)\b|gewürfelt|hack(?:en|e|t)\b|gehackt|halbier|viertel|raspel|reib|hobel|press|zerdrück|ganz|zerklein|mix/i;
  // Lebensmittel, bei denen ein Fehlen in der Liste auffällt. Salz, Pfeffer, Öl und Wasser hat jede Küche
  var NENNT = [["Zwiebel", "zwiebeln?"], ["Schalotte", "schalotten?"], ["Knoblauch", "knoblauch(?:zehen?)?"], ["Butter", "butter"], ["Möhre", "(?:möhren?|karotten?)"], ["Kartoffel", "kartoffeln?"], ["Paprika", "paprika(?:schoten?)?"], ["Tomate", "tomaten?"], ["Zucchini", "zucchini"], ["Aubergine", "auberginen?"], ["Lauch", "(?:lauch|porree)"], ["Sellerie", "sellerie"], ["Spinat", "spinat"], ["Brokkoli", "brokkoli"], ["Champignon", "champignons?"], ["Ingwer", "ingwer"], ["Sahne", "sahne"], ["Milch", "milch"], ["Eier", "(?:eier|eiern)"], ["Mehl", "mehl"], ["Zucker", "zucker"], ["Parmesan", "parmesan"], ["Tofu", "tofu"], ["Zitrone", "zitronen?(?:saft|schale|abrieb)?"], ["Limette", "limetten?(?:saft)?"], ["Petersilie", "petersilie"], ["Basilikum", "basilikum"], ["Schnittlauch", "schnittlauch"], ["Koriander", "koriander"], ["Honig", "honig"], ["Tomatenmark", "tomatenmark"], ["Weißwein", "weißwein"], ["Rotwein", "rotwein"], ["Brühe", "(?:gemüse|hühner|rinder)?brühe"], ["Kokosmilch", "kokosmilch"], ["Joghurt", "joghurt"], ["Reis", "reis"], ["Nudeln", "nudeln"]];
  var VERWANDT = { Zwiebel: /zwiebel|schalotte|suppengrün|röstgemüse/i, Schalotte: /zwiebel|schalotte/i, "Möhre": /möhre|karotte|suppengrün|gemüse/i, Lauch: /lauch|porree|suppengrün|gemüse/i, Sellerie: /sellerie|suppengrün|gemüse/i, Champignon: /pilz|champignon|egerling/i, Butter: /butter|margarine|alsan|ghee/i, Sahne: /sahne|cuisine|creme|crème|schmand|obers|rahm/i, Milch: /milch|drink|kokos/i, Eier: /\bei\b|eier|eigelb|eiweiß/i, Parmesan: /parmesan|käse|pecorino|grana/i, "Brühe": /brühe|bouillon|fond/i, Nudeln: /nudel|pasta|spaghetti|penne|linguine|ramen|udon|soba|tagliatelle|rigatoni|fusilli|lasagne|gnocchi|makkaroni/i, Reis: /reis/i, Tomate: /tomate|passata|pelati/i, Zucker: /zucker|süß|xylit|erythrit|sirup/i, Mehl: /mehl/i, Joghurt: /jog(?:h)?urt|skyr/i, Zitrone: /zitron|lemon/i, Limette: /limette|lime/i, Paprika: /paprika/i, Petersilie: /petersilie|kräuter/i, Schnittlauch: /schnittlauch|kräuter/i, Basilikum: /basilikum|kräuter/i, Koriander: /koriander|kräuter/i, "Weißwein": /wein|sekt/i, Rotwein: /wein/i, Tofu: /tofu/i };
  var VIELLEICHT = /\b(?:oder|statt|optional|wahlweise|alternativ|nach belieben|nach geschmack|passt|passen|schmeckt|dazu passt|beilage|zum beispiel|z\.\s?b\.|wer mag|gern|gerne|tipp|variante)\b/i;

  var ERZAEHLT = /(?:^|\s)(?:kann|können|sorgt|sorgen|sind|ist|wenn|entstanden|übrig|entsteht|liefert|enthält|enthalten)(?=[\s,.]|$)/i, HANDGRIFF = /(?:geben|gießen|rühren|streuen|schneiden|würfeln|hacken|mischen|mengen|heben|fügen|schälen|mixen|pürieren|schlagen|marinieren|drücken|raspeln|reiben|verteilen|legen)(?![a-zäöüß])/i;
  function saetze(t) { return String(t).split(/(?<=[a-zäöüß)]{2}[.!;])\s+(?=[A-ZÄÖÜ])/); }
  function gross(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function nummern(K, r, was) { return (K.stepIngredients({ ingredients: r.ingredients, steps: [was] })[0] || []).slice(); }

  function esc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); } // Namen aus fremden Texten enthalten auch „+“ oder „(“
  function fehlt(r) { // je Schritt: genannte Lebensmittel ohne Eintrag in der Zutatenliste
    var ings = r.ingredients || [], alle = ings.map(function (i) { return (i.name || "") + " " + (i.nameOriginal || "") + " " + (i.raw || ""); }).join(" | ").toLowerCase(), da = {};
    if (ings.length < 3 || r.stepsTranslated) return function () { return []; };
    return function (t) {
      return NENNT.filter(function (n) {
        if (!(n[0] in da)) da[n[0]] = VERWANDT[n[0]] ? VERWANDT[n[0]].test(alle) : new RegExp(n[1], "i").test(alle); if (da[n[0]]) return false;
        return saetze(t).some(function (s) { return !VIELLEICHT.test(s) && !ERZAEHLT.test(s) && (HITZE.test(s) || HANDGRIFF.test(s)) && new RegExp("(?:^|[^A-Za-zÄÖÜäöüß-])" + n[1] + "(?:würfel|scheiben|ringe|stücke|streifen)?(?![A-Za-zÄÖÜäöüß-])", "i").test(s); });
      }).map(function (n) { return n[0]; });
    };
  }

  function ablauf(r, K) {
    var out = K.kochAblauf(r); if (out.length < 2 || !out[0].bereitlegen) return out;
    var ings = r.ingredients || [], vor = out[0], nennt = fehlt(r), vorher = vor.vorher = {}, heiss = -1, benutzt = {}; vor.fehlt = [];
    out.forEach(function (s, k) {
      if (!k) return; s.fehlt = nennt(s.t); s.fehlt.forEach(function (n) { if (vor.fehlt.indexOf(n) === -1) vor.fehlt.push(n); });
      if (heiss < 0 && HITZE.test(s.t)) heiss = k;
    });
    if (r.stepsTranslated && !/[äöüß]/.test(out.map(function (s) { return s.t; }).join(" "))) return out;
    var darf = function (n) { var i = ings[n]; return i && !i.weg && !benutzt[n] && !SPAETER.test(i.name); };
    var merken = function (np, text) { var l = nummern(K, r, np); if (!l.length || !l.every(darf)) return false; l.forEach(function (n) { vorher[n] = text; }); return true; };
    if (heiss > 0) for (var k = heiss; k < out.length; k++) {
      var s = out[k], neu = saetze(s.t).map(function (x) {
        var m = SATZ.exec(x);
        if (m && !(m[5] && REST_NEIN.test(m[5]))) { var np = m[2].trim().replace(/\s*,$/, ""), text = m[3].replace(/\s+/g, " ").replace(/^dann /i, ""); if (/^(?:und|&|,)|(?:und|&|,)$/.test(np) || !merken(np, text)) return x; return m[5] ? gross(np) + " " + m[5].replace(/^(?:dann|anschließend|danach)\s+/i, "") + (/[.!]$/.test(m[5]) ? "" : ".") : ""; }
        if ((m = BEFEHL.exec(x)) && !/\b(?:und (?:brate|gib|füge|koche|lege|vermische|mische|röste)|sie|ihn|es)\b/i.test(m[2])) {
          var w = /^((?:die|den|das|der)?\s*.+?)(\s+(?:(?:sehr |ganz )?(?:fein|klein|grob)|in\s.+))?$/i.exec(m[2]); if (w && merken(w[1], ((w[2] || "").trim() + " " + GRUND[m[1].toLowerCase()]).trim())) return "";
        }
        return x;
      }).filter(Boolean).join(" ");
      if (neu !== s.t) { s.war = s.t; s.t = neu; }
      if (HITZE.test(s.war || s.t)) s.zutaten.forEach(function (n) { if ((s.ergaenzt || []).indexOf(n) === -1) benutzt[n] = 1; });
    }
    // Ein Schritt, der nur aus Schneiden bestand, fällt weg. Was er nannte und sonst keiner nennt, zeigt der nächste
    out = out.filter(function (s, k) {
      if (s.t || !k) return true; var ziel = out[k + 1] || out[k - 1]; if (ziel === vor) { s.t = s.war; return true; }
      (ziel.auch = ziel.auch || []).push(s.k); (s.auch || []).forEach(function (x) { ziel.auch.push(x); }); if (!ziel.h) ziel.h = s.h; s.fehlt.forEach(function (n) { if (ziel.fehlt.indexOf(n) === -1) ziel.fehlt.push(n); });
      s.zutaten.forEach(function (n) { if (!out.some(function (o, j) { return j > k && o.zutaten.indexOf(n) !== -1; })) ziel.zutaten.push(n); }); return false;
    });
    // Aus der Zutatenliste („gewürfelt“), aus dem Wort im Schritt („Kartoffelwürfel“) oder wie üblich
    ings.forEach(function (i, n) {
      if (vorher[n] || i.weg || i.teilrezept || i.optional) return; var name = String(i.name || ""), roh = name + " " + (i.note || "") + " " + (i.raw || ""), sonst = SONST.filter(function (x) { return x[0].test(name); })[0], kartoffel = /^(?:[a-zäöüß]+ )?kartoffeln?$/i.test(name);
      if (FERTIG.test(name) || !sonst && !kartoffel || /^(?:TL|EL|Prise|Msp|ml|l)$/.test(i.unit || "")) return;
      var drin = out.slice(1).filter(function (s) { return s.zutaten.indexOf(n) !== -1 && (s.ergaenzt || []).indexOf(n) === -1; }), stamm = name.toLowerCase().split(" ").pop().replace(/(?:en|n|e|s)$/, "");
      if (drin.some(function (s) { return saetze(s.t).some(function (x) { return SCHNITT.test(x.replace(new RegExp(esc(stamm) + "[a-zäöüß]*", "gi"), " ")) && nummern(K, r, x).indexOf(n) !== -1; }); })) return; // sagt das Rezept selbst
      var note = String((i.note || "") + " " + (i.raw || "")), t = null; NOTIZ.some(function (x) { var m = x[0].exec(note); if (m) t = x[1](m); return !!t; }); if (t) { vorher[n] = t; return; }
      if (drin.some(function (s) { var m = new RegExp(esc(stamm) + "[a-zäöüß]*", "i").exec(s.t), f = m && FORM.exec(m[0]); if (f) t = FORMTEXT[f[1].toLowerCase()]; return !!f; })) { vorher[n] = t; return; }
      if (sonst && drin.length) vorher[n] = sonst[1];
    });
    return out;
  }
  var api = { ablauf: ablauf, fehlt: fehlt };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VorbereitungKern = api;
})(typeof window !== "undefined" ? window : globalThis);
