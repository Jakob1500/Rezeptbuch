// „Gekocht“ zieht vom Vorrat ab, auch wenn die Ware anders heißt oder die Menge fehlt (28.12.2026). Zeilen selbst formuliert. node tests/kochabzug.test.js
const K = require("../kern/rezept-kern.js"), V = require("../kern/vorrat-kern.js"), KA = require("../kern/kochabzug-kern.js"), NW = require("../daten/naehrwerte.json"), T = NW.zutaten;
let ok = 0, bad = 0; const check = (n, b, x) => { if (b) ok++; else { bad++; console.log("✗ " + n, x === undefined ? "" : JSON.stringify(x)); } };
const J = Date.UTC(2026, 11, 28), P = z => K.parseIngredientLine(z), da = (...l) => { const p = {}; l.forEach(h => { const a = V.artikel(h, T), b = a && a.key ? a : V.eigenes(h); V.kaufen(p, b.key, { g: b.g, name: b.name, gang: b.gang, jetzt: J }); }); return p; };
const koch = (p, z, f) => KA.kochen(p, [].concat(z).map(P), f || 1, NW, J);
// 1. Rezeptzeile | so steht es im Vorrat: muss abgezogen werden
for (const x of ["250 g Ramennudeln|Ramen Nudeln", "2 Packungen Ramen|Ramen", "2 Portionen Ramennudeln|Ramen-Nudeln", "2 Pck. Instant-Ramen|Ramen Nudeln", "Ramen Nudeln|Ramen Nudeln", "200 g Mie-Nudeln|Mie Nudeln", "200 g Udon-Nudeln|Udonnudeln", "Nudeln nach Wahl|Nudeln", "2 Eier|Eier", "2 weichgekochte Eier|Eier", "2 Ramen-Eier|Eier", "2 Eigelb|Eier", "100 g Babyspinat|Spinat", "2 Noriblätter|Nori Blätter", "1 Bund Lauchzwiebeln|Frühlingszwiebeln", "200 g Hähnchenbrust|Hähnchenbrustfilet", "1 rote Paprika|Paprika", "Saft einer Limette|Limetten", "250 g Kirschtomaten|Tomaten", "200 ml Kochsahne|Sahne", "500 g Rinderhack|Hackfleisch", "2 Scheiben Toast|Toastbrot", "2 Lachsfilets|Lachs", "200 g mushrooms|Pilze", "1 bunch bok choy|Pak Choi", "1 Bund Koriander|Koriander", "150 g Shiitake|Shiitake Pilze", "100 g Mungobohnensprossen|Sprossen", "1 Karotte|Möhren", "200 g Tofu|Tofu"]) {
  const [z, h] = x.split("|"), p = da(h), k = Object.keys(p)[0], vor = p[k].g, r = koch(p, z); check(z + " ← " + h, r.namen.length === 1 && p[k].g < vor && r.ab[k] > 0, [k, p[k]]);
}
// 2. Klingt ähnlich, ist etwas anderes: bleibt liegen
for (const x of ["200 g Reisnudeln|Nudeln", "200 g Glasnudeln|Nudeln", "250 g Ramennudeln|Spaghetti", "200 g Reisnudeln|Reis", "250 g Ramennudeln|Nudeln", "400 ml Kokosmilch|Milch", "200 ml Hafersahne|Sahne", "200 g saure Sahne|Sahne", "200 g Frischkäse|Käse", "500 g Süßkartoffeln|Kartoffeln", "4 Frühlingszwiebeln|Zwiebeln", "1 Zwiebel|Frühlingszwiebeln", "3 Tomaten|Gehackte Tomaten", "1 Dose gehackte Tomaten|Tomaten", "100 g Erdnussbutter|Butter", "250 g Kidneybohnen|Grüne Bohnen", "200 g Räuchertofu|Tofu", "250 g veganes Hack|Hackfleisch", "1 Stange Lauch|Knoblauch", "2 EL Tomatenmark|Tomaten"]) {
  const [z, h] = x.split("|"), p = da(h), k = Object.keys(p)[0], vor = JSON.stringify(p); koch(p, z); check(z + " lässt " + h + " liegen", JSON.stringify(p) === vor, p[k]);
}
// 3. Mengen
let p = da("500 g Ramen Nudeln"), r = koch(p, "250 g Ramennudeln"), k = Object.keys(p)[0]; check("genau 250 g weg", p[k].g === 250 && r.ab[k] === 250 && p[k].koch.g === 250, p);
p = da("500 g Ramen Nudeln"); koch(p, "250 g Ramennudeln", 2); check("doppelte Portionen, alles weg", Object.values(p)[0].g === 0, p);
p = da("10 Eier"); koch(p, "2 weichgekochte Eier"); check("Zwei Eier wiegen zwei Eier", Math.abs(p.ei.g - (da("10 Eier").ei.g - 110)) <= 20, p);
p = da("500 g Nudeln"); koch(p, "Nudeln nach Wahl"); check("Ohne Zahl: halbe Packung", p.nudel.g === 250, p);
for (const z of ["Etwas Kokosmilch", "Petersilie zum Garnieren", "1 Prise Zucker"]) { p = da(z.replace(/^(Etwas|1 Prise) | zum Garnieren/g, "")); const v = JSON.stringify(p); koch(p, z); check(z + ": nichts gerechnet", JSON.stringify(p) === v, p); }
p = da("Sojasauce", "Misopaste", "Gemüsebrühe"); let v = JSON.stringify(p); r = koch(p, ["3 EL Sojasauce", "2 EL Misopaste", "1 l Gemüsebrühe"]); check("Saucen und Brühe bleiben", !r.namen.length && JSON.stringify(p) === v);
p = da("Tofu"); koch(p, "200 g Tofu (optional)"); check("Optionales zählt nicht", !Object.values(p)[0].koch);
p = da("Tofu"); { const i = P("200 g Tofu"); i.weg = true; r = KA.kochen(p, [i], 1, NW, J); check("Durchgestrichenes zählt nicht", !r.namen.length); }
// 4. Genau die Ware geht vor, dann dieselbe unter anderem Namen, dann die nächste Sorte; Leeres wird übersprungen
p = da("Tomaten", "Kirschtomaten"); check("Kirschtomaten vor Tomaten", KA.finden(p, P("250 g Kirschtomaten"), false, J) === V.schluessel(P("250 g Kirschtomaten")) || Object.keys(p).length === 1, Object.keys(p));
p = da("500 g Ramen Nudeln"); p.ramennudel = { have: false, g: 0, at: J, name: "Ramennudeln" }; koch(p, "250 g Ramennudeln"); check("Leerer Eintrag verdeckt den vollen nicht", p["ramen-nudel"].g === 250, p);
p = da("Tomaten"); check("Streng: Sorte zählt nicht als da", KA.finden(p, P("250 g Kirschtomaten"), true, J) === null && KA.finden(p, P("250 g Kirschtomaten"), false, J) === "tomate", p);
// 5. Alte Einträge ohne Menge, Rückgängig, kaputte Eingaben
p = { tofu: { have: true, at: J } }; r = koch(p, "100 g Tofu"); check("Nur „da“ ohne Menge: Packung angenommen", p.tofu.g > 0 && p.tofu.g < V.packung("tofu") && r.namen.length === 1, p); V.zurueck(p, r.vorher); check("… und Rückgängig stellt genau das wieder her", JSON.stringify(p) === JSON.stringify({ tofu: { have: true, at: J } }), p);
p = da("Ramen Nudeln", "Eier", "Tofu"); v = JSON.stringify(p); r = koch(p, ["250 g Ramennudeln", "2 Eier", "100 g Tofu", "1 Ei"]); check("Drei Posten, keiner doppelt genannt", r.namen.length === 3, r.namen); V.zurueck(p, r.vorher); check("Rückgängig nach mehreren", JSON.stringify(p) === v);
p = {}; check("Leerer Vorrat", !koch(p, ["200 g Tofu"]).namen.length && !Object.keys(p).length); for (const x of ["__proto__", "constructor", "", null, "ü".repeat(500)]) { let e = null; try { KA.form(x); KA.finden({}, { key: x, name: x }, false, J); } catch (y) { e = String(y); } check("Hält " + String(x).slice(0, 12) + " aus", !e, e); }
{ const g = {}; for (let n = 0; n < 200; n++) g["ware " + n] = { have: true, g: 100, at: J, kauf: J }; const t = Date.now(); for (let n = 0; n < 2000; n++) KA.finden(g, { key: "suche" + n % 50 }, false, J); check("Schnell genug bei 200 Waren", Date.now() - t < 2500, Date.now() - t); }
console.log("Kochabzug: " + ok + " bestanden, " + bad + " fehlgeschlagen"); process.exit(bad ? 1 : 0);
