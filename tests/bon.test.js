// Kassenbon: Mengen, Rabatte, Storno, Gewicht und Summe in den Schreibweisen der Ketten; erfundene Preise (27.12.2026). node tests/bon.test.js
const K = require("../kern/rezept-kern.js"), V = require("../kern/vorrat-kern.js"), B = require("../kern/bon-kern.js"), T = require("../daten/naehrwerte.json").zutaten; V.mit(K); V.mitBon(B);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) ok++; else { bad++; console.log("✗ " + n + "  → " + JSON.stringify(i)); } };
for (const [name, t, soll] of require("./bon-formen.js")) {
  const b = V.bonLesen(t, T), a = Object.fromEntries(b.artikel.map(x => [x.key, x])); check(name + ": Summe geht auf", b.stimmt === true, [b.summe, b.stimmt]); check(name + ": nichts unbekannt", !b.unbekannt.length, b.unbekannt); check(name + ": nichts zu viel", Object.keys(a).every(k => soll[k]), Object.keys(a));
  for (const k in soll) check(name + ": " + k, a[k] && a[k].anzahl === soll[k][0] && (!soll[k][1] || a[k].g === soll[k][1]), a[k]);
}
{ const b = V.bonLesen(require("./bon-formen.js").pop()[1], T); check("Voller Steuersatz: kein Lebensmittel", b.kein.join() === "GARTENLAMPE", b.kein); check("Zeilen gezählt", b.zeilen === 8, b.zeilen); }
// Falsche Summe wird gemeldet, nie stillschweigend „stimmt“
check("Falsche Summe", V.bonLesen("REWE\nEUR\nTOFU 1,99 B\nREIS 1KG 1,79 B\nSUMME EUR 9,99", T).stimmt === false); check("Ohne Summe offen", V.bonLesen("REWE\nTOFU 1,99 B\nREIS 1KG 1,79 B", T).stimmt === null);
{ const z = t => Object.fromEntries(V.bonLesen(t, T).artikel.map(a => [a.key, a.anzahl])), a = z("REWE\nEUR\nTOFU NATUR 1,49 B\n2 Stk x 0,75\nREIS 1KG 1,79 B\nSUMME EUR 9,99"), b = z("ALDI\n3 x 0,55 €\nKIWIS 1,65 € 1\nBUTTER 1,29 € 1\n2 x 0,99 €\nTOFU NATUR 1,93 € 1\nZU ZAHLEN 9,99 €"); check("Betrag verlesen: Anzahl bleibt beim richtigen Artikel", a.tofu === 2 && a.reis === 1 && b.tofu === 2 && b.butter === 1 && b.kiwi === 3, [a, b]); }
// Zwei Lesungen: die Summe entscheidet, welcher Betrag gilt; eine einzige fehlende Zahl wird ergänzt, bei weiterem Zweifel nicht
const L = z => z.map((t, i) => ({ t, y: (i + 1) * 0.05, h: 0.03, c: 80 })), les = (...l) => V.bonLesen(V.bonVereinen(l.map(L), T), T, true);
{ const b = les(["REWE", "TOFU NATUR 1,39 B", "REIS 1KG 1,79 B", "SUMME EUR 3,78"], ["REWE", "TOFU NATUR 1,99 B", "REIS 1KG 1,79 B", "SUMME EUR 3,78"]); check("Strittiger Betrag über die Summe", b.stimmt === true && b.artikel.length === 2, b); }
{ const b = les(["REWE", "2 x 0,99", "TOFU NATUR 1,98 B", "BUTTER l,NDe", "REIS 1KG 1,79 B", "SUMME EUR 5,06"]); check("Eine fehlende Zahl ergänzt", b.stimmt === true && b.artikel.length === 3 && b.artikel[0].anzahl === 2, b); }
{ const b = les(["REWE", "TOFU NATUR 1,39 B", "BUTTER l,NDe", "REIS 1KG 1,79 B", "SUMME EUR 5,06"], ["REWE", "TOFU NATUR 1,99 B", "BUTTER", "REIS 1KG 1,79 B", "SUMME EUR 5,06"]); check("Bei Zweifel nicht raten, Artikel bleiben", b.stimmt !== true && b.artikel.length === 3, b); }
{ const b = les(["REWE", "NILRAM AUFLAUFLTEBE 1,19 B", "SUMME EUR 1,19"], ["REWE", "MILRAM AUFLAUFLIEBE 1,19 B", "SUMME EUR 1,19"]); check("Bekannter Name gewinnt", b.artikel[0] && b.artikel[0].key === "reibekäse", b); }
{ const b = les(["REWE", "WASSER STILL 6X1,5L 2,34 B", "MILCH 3,5% 1L 0,99 B", "SUMME EUR 3,33"]); check("Packungsangabe im Namen bleibt", b.stimmt === true && b.artikel.some(a => a.g === 9000) && b.artikel.some(a => a.g === 1000), b); }
console.log("Bon: " + ok + " bestanden, " + bad + " fehlgeschlagen"); process.exit(bad ? 1 : 0);
