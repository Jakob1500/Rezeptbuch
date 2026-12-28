/**
 * Würz-Kern (28.12.2026): Womit wurde wohl noch gewürzt, und was hat jemand nach dem Kochen dazugesagt? Reine Rechenlogik.
 * arten(rezept) → ["curry", "asia"] ; vorschlag(rezept, id, vorratsschlüssel, gedächtnis) → [{ key, name, an }] ; lernen(gedächtnis, id, arten, gewählt)
 * Gedächtnis (S.meta.wuerze, bleibt auf dem Gerät): { r: { rezept: { n, g: { gewürz: Male } } }, a: { art: { n, g } } }
 * satz(text, { K, V, NW }) → [{ tat: "dazu" | "weg" | "nur", name, key, g?, i }] : „noch 100 g Erbsen“, „ohne Zwiebel“, „nur ein Ei“, „statt Tofu 200 g Hähnchen“
 */
(function (root) {
  "use strict";
  var ART = [["curry", /curry|masala|dal\b|dhal|tikka|korma/i], ["asia", /asia|ramen|udon|soba|wok|pad thai|sushi|bibimbap|miso|teriyaki|gochujang|pho\b|gyoza|sojasauce|reisnudel|glasnudel|kimchi|thai|korean|chinesisch|japanisch/i], ["mexiko", /chili (?:con|sin)|taco|burrito|fajita|enchilada|quesadilla|mexikan|nacho/i],
    ["italien", /pasta|spaghetti|penne|lasagne|risotto|pizza|gnocchi|bolognese|carbonara|pesto|tagliatelle|rigatoni|nudelauflauf|italien/i], ["orient", /hummus|falafel|shakshuka|couscous|tajine|tahini|orient|kebab|köfte|bulgur/i], ["suppe", /suppe|eintopf|brühe\b/i], ["pilz", /pilz|champignon|pfifferling/i], ["kartoffel", /kartoffel|gratin|pommes|püree|rösti/i],
    ["salat", /salat|bowl/i], ["fleisch", /hähnchen|huhn|rind|schwein|hack|gulasch|braten|schnitzel|pute|lamm/i], ["fisch", /fisch|lachs|garnele|forelle|kabeljau|thunfisch/i], ["ei", /omelett?e?|rührei|frittata|spiegelei/i], ["suess", /kuchen|muffin|keks|\boats\b|haferbrei|müsli|granola|chia-?pudding|smoothie|cookies?\b|dessert|pancake|pfannkuchen|waffel|porridge|crumble|brownie|torte|süß|milchreis|grießbrei/i], ["gemuese", /gemüse|kürbis|zucchini|aubergine|blumenkohl|brokkoli|ofen/i]];
  // Übliches je Art, das Wahrscheinlichste zuerst
  var UEBLICH = { curry: ["Currypulver", "Kurkuma", "Kreuzkümmel", "Garam Masala", "Ingwerpulver"], asia: ["Sojasauce", "Sesamöl", "Chiliflocken", "Ingwerpulver"], mexiko: ["Kreuzkümmel", "Paprikapulver", "Chiliflocken", "Oregano"], italien: ["Oregano", "Italienische Kräuter", "Chiliflocken", "Muskat"], orient: ["Kreuzkümmel", "Paprikapulver", "Zimt", "Kurkuma"], suppe: ["Muskat", "Paprikapulver", "Lorbeerblätter", "Majoran"], pilz: ["Thymian", "Muskat", "Knoblauchpulver"], kartoffel: ["Paprikapulver", "Rosmarin", "Muskat"], salat: ["Senf", "Honig", "Balsamico"], fleisch: ["Paprikapulver", "Rosmarin", "Thymian", "Knoblauchpulver"], fisch: ["Dill", "Zitronenpfeffer", "Paprikapulver"], ei: ["Paprikapulver", "Schnittlauch"], suess: ["Zimt", "Vanillezucker"], gemuese: ["Paprikapulver", "Kreuzkümmel", "Thymian"] };
  function arten(r) {
    var t = (r.title || "") + " " + (r.titleOriginal || "") + " " + (r.category || "") + " " + (r.cuisine || ""), z = (r.ingredients || []).map(function (i) { return i.name; }).join(", "), l = ART.filter(function (a) { return a[1].test(t); }).map(function (a) { return a[0]; });
    if (!l.length) l = ART.filter(function (a) { return !/^(?:suppe|salat|ei|suess)$/.test(a[0]) && a[1].test(z); }).map(function (a) { return a[0]; });
    if (l.indexOf("suess") !== -1 && l.length > 1 && !/kartoffel|zucchini/i.test(t)) l = ["suess"]; return l.slice(0, 3);
  }
  function vorschlag(r, id, da, merk, o) { // da: Gewürze im Vorrat [{ key, name }], o.drin: Schlüssel, die das Rezept schon nennt, o.schluessel(name)
    merk = merk || {}; var a = arten(r), l = {}, drin = {}; (o.drin || []).forEach(function (k) { drin[k] = 1; }); var suess = a[0] === "suess";
    var dazu = function (key, name, p, an) { if (!key || drin[key]) return; var x = l[key] = l[key] || { key: key, name: name, p: 0, an: false }; x.p += p; if (an) x.an = true; };
    var name = {}; da.forEach(function (x) { name[x.key] = x.name; }); if (!suess) ["Salz", "Pfeffer"].forEach(function (n, i) { dazu(o.schluessel(n), n, 6 - i * 0.1); });
    a.forEach(function (x, i) { (UEBLICH[x] || []).forEach(function (n, j) { var k = o.schluessel(n); dazu(k, name[k] || n, (name[k] ? 3 : 1) - j * 0.2 - i * 0.3); }); });
    var R = (merk.r || {})[id]; if (R) Object.keys(R.g).forEach(function (k) { dazu(k, name[k] || R.g[k].n, 20 * R.g[k].m / R.n, R.g[k].m / R.n >= 0.5); }); // bei diesem Gericht schon dazugetan
    a.forEach(function (x) { var A = (merk.a || {})[x]; if (A) Object.keys(A.g).forEach(function (k) { var q = A.g[k].m / A.n; dazu(k, name[k] || A.g[k].n, 10 * q, !R && A.g[k].m >= 2 && q >= 0.6); }); }); // bei solchen Gerichten meistens
    return Object.keys(l).map(function (k) { return l[k]; }).sort(function (x, y) { return y.an - x.an || y.p - x.p; }).slice(0, 6);
  }
  function lernen(merk, id, art, gewaehlt) { // erst nach „Passt“
    merk.r = merk.r || {}; merk.a = merk.a || {}; var z = function (o, k) { var x = o[k] = o[k] || { n: 0, g: {} }; x.n++; gewaehlt.forEach(function (w) { (x.g[w.key] = x.g[w.key] || { n: String(w.name).slice(0, 40), m: 0 }).m++; }); if (x.n > 12) { x.n /= 2; Object.keys(x.g).forEach(function (y) { x.g[y].m /= 2; if (x.g[y].m < 0.4) delete x.g[y]; }); } }; // Älteres verblasst
    z(merk.r, id); art.forEach(function (a) { z(merk.a, a); }); var ids = Object.keys(merk.r); if (ids.length > 300) delete merk.r[ids[0]]; return merk;
  }

  var ZAHL = { ein: "1", eine: "1", einen: "1", einem: "1", einer: "1", zwei: "2", drei: "3", vier: "4", "fünf": "5", sechs: "6", sieben: "7", acht: "8", neun: "9", zehn: "10", elf: "11", "zwölf": "12", halbe: "½", halber: "½", halben: "½", halbes: "½", anderthalb: "1,5", eineinhalb: "1,5", hundert: "100", zweihundert: "200", dreihundert: "300", vierhundert: "400", "fünfhundert": "500", "fünfzig": "50", zwanzig: "20", "dreißig": "30", hundertfünfzig: "150", "zweihundertfünfzig": "250" };
  var EINHEIT = [[/\bgramm\b/gi, "g"], [/\bkilo(?:gramm)?\b/gi, "kg"], [/\bmilliliter\b/gi, "ml"], [/\bliter\b/gi, "l"], [/\besslöffel\b/gi, "EL"], [/\bteelöffel\b/gi, "TL"], [/\bprisen?\b/gi, "Prise"]];
  var FUELL = /(?:^|\s)(?:ich|wir|hab|habe|haben|hatte|noch|auch|dann|und|dazu|dazugegeben|dazugetan|hinzugefügt|hinzugegeben|hinzu|zugegeben|reingetan|reingegeben|rein|drin|hineingegeben|genommen|verwendet|benutzt|gebraucht|verbraucht|gemacht|getan|zusätzlich|extra|außerdem|aber|war|waren|etwa|ungefähr|circa|ca|mit|gewürzt|gegeben|den|die|das|dem|der|es|gab|bisschen|wenig|etwas|bitte|sind|ist|mehr|insgesamt|davon|weggelassen|gar|auf|zum|zur|schluss|am|ende)(?=\s|$)/gi;
  function lies(t, o) {
    var w = (" " + t.replace(/[„“"!?()]/g, " ") + " ").replace(/\s+/g, " "); EINHEIT.forEach(function (e) { w = w.replace(e[0], e[1]); });
    w = w.replace(/\b(?:eine?n?)\s+(halbe[nrs]?)\b/gi, "$1").split(" ").map(function (x) { var z = ZAHL[x.toLowerCase()]; return z || x; }).join(" "); for (var n = 0; n < 4; n++) w = w.replace(FUELL, " "); w = w.replace(/\s+/g, " ").replace(/^[\s,.]+|[\s,.]+$/g, "").trim(); if (w.replace(/[^a-zäöüß]/gi, "").length < 2) return null;
    w = w.replace(/(^|\d\s*|(?:kg|g|ml|l|EL|TL|Prise|Dosen?|Packung(?:en)?|Bund)\s)([a-zäöü])(?=[a-zäöüß]{2,})/, function (m, a, b) { return a + b.toUpperCase(); });
    var i = o.K.parseIngredientLine(w); if (!i || !i.name) return null; var key = o.V.schluessel(i), gang = o.gang ? o.gang(i.name) : i.aisle, dauer = o.V.istDauer(key, gang);
    var kennt = i.aisle !== "Sonstiges" || i.staple || i.nameOriginal || (o.NW || {})[key] || (o.da || {})[key] || dauer; return { name: i.name, key: key, i: i, dauer: dauer && gang !== "Drogerie & Haushalt", kennt: !!kennt, menge: i.qty != null };
  }
  function satz(text, o) {
    var out = [], t = String(text || "").slice(0, 400).replace(/\s+/g, " ").replace(/(\d),(\d)/g, "$1·$2");
    var dazu = function (tat, s) { // „100 g Erbsen und eine Zwiebel“ sind zwei Dinge, „Salz und Pfeffer“ auch
      s.split(/\s*,\s*|\s+und\s+|\s+sowie\s+|\s+plus\s+/i).forEach(function (x) { var l = lies(x.replace(/·/g, ","), o); if (l) out.push(Object.assign({ tat: tat }, l)); });
    };
    t.split(/\s*[.;!?]\s+|[.;!?]$|\s*,?\s+aber\s+|\s*,\s*(?=(?:ohne|kein|statt|dafür|nur|noch))|\s+und\s+(?=(?:ohne|kein|statt|dafür|nur|noch)\b)/i).forEach(function (s) {
      s = (s || "").trim(); if (!s) return; var m;
      if ((m = /^(?:.*?\s)?(?:statt|anstatt|anstelle von)\s+(?:der |dem |den |die |das |von )?(\S+(?:\s(?=[A-ZÄÖÜ])\S+)?)\s+(?:habe? (?:ich|wir)\s+)?(.+)$/i.exec(s))) { var vorn = s.slice(0, s.toLowerCase().search(/\b(?:statt|anstatt|anstelle)\b/)).trim(); dazu("weg", m[1]); dazu("dazu", m[2]); if (vorn.replace(/ich|wir|habe?n?/gi, "").trim()) dazu("dazu", vorn); return; }
      if ((m = /^(.+?)\s+(?:statt|anstatt|anstelle von)\s+(.+)$/i.exec(s))) { dazu("weg", m[2]); dazu("dazu", m[1]); return; }
      if ((m = /(?:^|\s)(?:ohne|keine?[nmr]?)\s+(.+)$/i.exec(s))) { var v = s.slice(0, m.index).trim(); if (v) dazu("dazu", v); dazu("weg", m[1]); return; }
      if ((m = /^(.+?)\s+(?:habe?n? (?:ich|wir) )?(?:weggelassen|ausgelassen|nicht (?:genommen|verwendet|benutzt|drin|dabei))$/i.exec(s))) { dazu("weg", m[1]); return; }
      if ((m = /(?:^|\s)(?:nur|doch|lediglich|bloß)\s+(.+)$/i.exec(s))) { dazu("nur", m[1]); return; }
      dazu("dazu", s);
    });
    return out;
  }
  var api = { arten: arten, vorschlag: vorschlag, lernen: lernen, satz: satz };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.WuerzKern = api;
})(typeof window !== "undefined" ? window : globalThis);
