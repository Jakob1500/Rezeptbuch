// Aus einem Satz werden Lebensmittel, auch wenn sich die Spracherkennung verhört. node tests/mahlzeit.test.js
const M = require("../kern/mahlzeit-kern.js"), KP = require("../kern/ausgewogen-kern.js"), W = Object.keys(require("../daten/naehrwerte.json").zutaten); let ok = 0, rot = 0;
const ist = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { rot++; console.log("✗ " + n + ": " + JSON.stringify(a) + " statt " + JSON.stringify(b)); } }, namen = s => M.verstehen(s, W).liste.map(x => x.n);
// Getippt
ist("Einfacher Satz", namen("Ich hatte heute Mittag Linsensuppe mit Karotten und eine Scheibe Vollkornbrot."), ["Linsensuppe", "Karotten", "Vollkornbrot"]);
ist("Frühstück", namen("Haferflocken mit Joghurt und Apfel"), ["Haferflocken", "Joghurt", "Apfel"]); ist("Gerichtname mit Gruppen", M.verstehen("Döner", W).liste[0].g, ["fleisch", "gemuese", "getreide"]);
ist("Mahlzeit: Mittag", M.verstehen("Zu Mittag Reis", W).m, "mittag"); ist("Mahlzeit: Heute Morgen", M.verstehen("Heute Morgen Müsli", W).m, "frueh"); ist("Mahlzeit: Abend", M.verstehen("Abends Suppe", W).m, "abend"); ist("Mahlzeit: nichts gesagt", M.verstehen("Reis mit Tofu", W).m, "");
for (const s of ["", "   ", "Das war lecker", "Und dann ist das der erste.", "Ich habe heute nichts gegessen", "🍕🍕", "<b>x</b>"]) ist("Erfindet nichts: " + s, namen(s), []);
ist("Doppeltes nur einmal", namen("Reis und Reis und Reis"), ["Reis"]);
// So hat Whisper die Testsätze gehört (tools/sprache-test.js, Stimmen „thorsten“ und „kerstin“)
const hoert = (s, soll) => { const n = namen(s); ist("Gehört: " + s, soll.filter(x => n.includes(x)), soll); };
hoert("Wir haben Lachs mit Prokoli und Kartoffeln gekocht.", ["Lachs", "Brokkoli", "Kartoffeln"]); hoert("Zum Frühstück gab es Haferflokken mit Jokord und Apfel.", ["Haferflocken", "Joghurt", "Apfel"]);
hoert("Ich hatte heute Mittag linzen Suppe mit Karotten und eine Scheibe voll Cornbrot.", ["Linsensuppe", "Karotten", "Vollkornbrot"]); hoert("Als Nack eine Handvollwalnüsse und eine Banane.", ["Walnüsse", "Banane"]); hoert("Quark mit Heidelbören und Leinsamen", ["Quark", "Heidelbeeren", "Leinsamen"]);
// Sicher ist nur, was wirklich passt: Verhörtes wird gefragt
ist("Genau geschrieben ist sicher", M.verstehen("Brokkoli", W).liste[0].sicher, true); ist("Weit weg ist nicht sicher", M.verstehen("Kurien", W).liste.every(x => !x.sicher), true);
ist("Gleicher Klang", M.klang("Prokoli"), M.klang("Brokkoli")); ist("Anderer Klang", M.klang("Reis") === M.klang("Milch"), false);
// Kompass-Bild und Wünsche
const g = (n, o) => Array.from({ length: n }, (_, i) => ({ t: Date.now() - i * 864e5, g: o })), rose = (l, d) => KP.rose(KP.auswertung(l, { diet: d }), d);
ist("Bild: fünf Blätter, Nadel auf Hülsenfrüchte", [rose(g(12, { gemuese: 120, fisch: 120 })).l.map(x => x.s), rose(g(12, { gemuese: 120, fisch: 120 })).zeigt], [[0, 2, 0, 0, 2], "huelse"]);
ist("Bild: zu wenige Gerichte, keine Nadel", rose(g(3, { gemuese: 120 })).zeigt, ""); ist("Bild: vegan ohne Fisch", rose(g(12, { gemuese: 120 }), "vegan").l.map(x => x.k), ["huelse", "gemuese", "vollkorn", "nuss", "omega"]);
const kaese = { g: { getreide: 125, milch: 80 }, werte: { iron: 4 } }, linsen = { g: { huelse: 60 }, werte: { iron: 5 } }, steak = { g: { fleisch: 200 }, werte: { protein: 40, iron: 4 } };
ist("Mehr Eisen: Linsen ja, Käsenudeln nein", KP.passend([kaese, linsen], "eisen"), [linsen]); ist("Mehr Eiweiß: Fleisch zählt", KP.passend([steak], "eiweiss"), [steak]);
console.log(ok + " bestanden, " + rot + " fehlgeschlagen"); process.exit(rot ? 1 : 0);
