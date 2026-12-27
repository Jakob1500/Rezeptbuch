// Shopseiten-Leser. Alle Produkte und Preise sind erfunden, nur der Aufbau ist echten Seiten nachempfunden. node tests/shopseite.test.js
const K = require("../kern/shopseite-kern.js"); let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; } else { bad++; console.log("✗ " + n + "  → " + JSON.stringify(i)); } };
check("Laden aus der Adresse", K.laden("https://www.aldi-nord.de/sortiment/x.html") === "ALDI Nord" && K.laden("https://www.aldi-sued.de/") === "ALDI SÜD" && K.laden("https://www.rewe.de/shop/") === "REWE"); check("Fremde Adresse mit ähnlichem Namen zählt nicht", K.laden("https://aldi-nord.de.boese.example/") === "" && K.laden("https://boesealdi-nord.de/") === "" && K.laden("aldi-nord.de") === "");
check("Packungen", [["1-kg-Packung", "g", 1000], ["1.000-g-Packung", "g", 1000], ["15x8-g-Packung", "g", 120], ["6 x 1,5 l", "ml", 9000], ["360-ml-Spender", "ml", 360], ["10-Stück-Packung", "stk", 10], ["0,75 l", "ml", 750]].every(x => K.packung(x[0])[x[1]] === x[2])); check("Keine Packung", K.packung("Weizenmehl Type 405") === null && K.packung("") === null);
check("Grundpreise", [["kg = 1.18", 118, 1000], ["1 kg = 1,18 €", 118, 1000], ["(100 g = 0,42 €)", 42, 100], ["2,58 €/kg", 258, 1000], ["1,10 € je 100 ml", 110, 100]].every(x => { const g = K.grund(x[0]); return g && g.c === x[1] && g.je === x[2]; }));
const T = `Mehl & Zucker
Text mit 3 Tipps.

HAUSMARKE

Weizenmehl
0.77
1-kg-Packung
kg = 0.77
Weizenmehl

HAUSMARKE

Fusilli
-14 %
0.60
0.70
500-g-Beutel
kg = 1.20
Fusilli

BIO

Bio-Honig
4.20
500-g-Glas
kg = 9.99
Bio-Honig

Speisemöhren
1.10**
2-kg-Beutel
kg = 0.55
Speisemöhren
Im Angebot ab 04.01

Hokkaido
-41 %
1.20**
1.90
kg-Preis
kg = 1.20
Hokkaido
Im Angebot ab 07.01

Nashibirne
0.70**
1.00
Stück
Nashibirne
Mehr Produkte in dieser Kategorie:`;
const r = K.lesen(T), n = x => r.find(y => y.name === x) || {}; check("Alle sechs Produkte, richtige Namen", r.map(x => x.name).join() === "Weizenmehl,Fusilli,Bio-Honig,Speisemöhren,Hokkaido,Nashibirne", r.map(x => x.name));
check("Mehl sicher, mit Marke", n("Weizenmehl").sicher && n("Weizenmehl").marke === "HAUSMARKE" && n("Weizenmehl").c === 77, n("Weizenmehl")); check("Reduziert: heutiger Preis gilt", n("Fusilli").c === 60 && n("Fusilli").reduziert && n("Fusilli").sicher, n("Fusilli"));
check("Falscher Grundpreis: nicht sicher", !n("Bio-Honig").sicher && n("Bio-Honig").widerspruch, n("Bio-Honig")); check("Sternchen am Preis, Beginn des Angebots", n("Speisemöhren").c === 110 && n("Speisemöhren").sicher && n("Speisemöhren").ab.tag === 4 && n("Speisemöhren").ab.monat === 1, n("Speisemöhren"));
check("Lose Ware je Kilo", n("Hokkaido").lose && n("Hokkaido").sicher && n("Hokkaido").c === 120, n("Hokkaido")); check("Stückpreis ohne Grundpreis: gelesen, nicht sicher", n("Nashibirne").p && n("Nashibirne").p.stk === 1 && !n("Nashibirne").sicher, n("Nashibirne"));
const D = K.lesen("Dinkelmehl Type 630 1 kg\n1,11 €\n(1 kg = 1,11 €)\nIn den Warenkorb\nReis 500 g\n0,80 €\n1,60 €/kg\nstatt 0,99 €"); check("Größe im Namen, Komma und Euro", D.length === 2 && D.every(x => x.sicher) && D[0].p.g === 1000, D);
const G = K.lesen("Mustermarke\nRoggenmehl\nIm Sortiment\nRegal: 1 Meter: 2 Boden: 3\n0,5 kg (2,00 € / 1 kg)\n2,19 €\n1,00 €\nAuf die Einkaufsliste\nMustermarke\nBackmischung hell\nWenige verfügbar\n0,44 kg (4,54 € / 1 kg)\n1,99 €\nAuf die Einkaufsliste"); check("Packung und Grundpreis in einer Zeile, Regalplatz stört nicht", G.length === 2 && G[0].name === "Roggenmehl" && G[0].c === 100 && G[0].reduziert && G[0].p.g === 500 && G[1].name === "Backmischung hell" && G.every(x => x.sicher), G);
const Q = K.lesen("MARKE\nPizzamehl 1 kg\n0,80 €\nVegan\nMARKE\nBandnudeln 500 g\n500 g\n(2,00 €/1 kg)\n1,00 €\nVegan\nMARKE\nPenne 400 g\n400 g\n(1,50 €/1 kg)\nSpare 23 %\n0,60 €²0,90 €", "ALDI SÜD"); check("Packung und Grundpreis vor dem Preis: nie vom Nachbarn", Q.length === 3 && Q[0].name === "Pizzamehl 1 kg" && Q[0].p.g === 1000 && !Q[0].grund && Q[1].sicher && Q[2].name === "Penne 400 g" && Q[2].c === 60 && Q[2].reduziert && Q[2].sicher, Q);
const Li = K.lesen("Nussmix für 1.60 EUR\nMARKE\nNussmix\nvorher: 2.00\n-0.40€\n1.60*\nJe 200 g\n1 kg = 8.00\nnur in der Filiale\nKeks für 0.80 EUR\nMARKE\nKeks\n-.80*\nJe 200 g\n1 kg = 4.00", "Lidl"); check("Vorher-Preis und Preis ohne Null", Li.length === 2 && Li[0].name === "Nussmix" && Li[0].c === 160 && Li[1].name === "Keks" && Li[1].c === 80 && Li.every(x => x.sicher), Li);
const Dn = K.lesen("Gültig bis 05.01.27\n4,00\nFIRMA\nEntenbrust\n100 g\n(1 kg = 40,00)", "denns BioMarkt"); check("Name hinter dem Preis: nichts gilt als sicher", Dn.every(x => !x.sicher && !/Gültig/.test(x.name)), Dn);
const Co = K.lesen("ANZAHL ERHÖHEN\nBeispielnudeln\n500 g\n0,90 €\n1,80 €/1 kg\nANZAHL VERRINGERN\nANZAHL ERHÖHEN\nBeispielreis\n1 kg\n2,20 €\n2,20 €/1 kg", "Combi"); check("Packung vor, Grundpreis nach dem Preis; Knöpfe sind keine Marke", Co.length === 2 && Co.every(x => x.sicher && !x.marke) && Co[1].name === "Beispielreis", Co);
const Ak = K.lesen("Verfügbar ab 04.01.2027\nAktion\nKühlung\nMARKE\nKäse 200 g, mild\n200 g\n(12,50 €/1 kg)\n2,50 €¹\nVerfügbar seit 28.12.2026\nKühlung\nAktion\nMARKE\nKäse 100 g\n100 g\n(10,00 €/1 kg)\n1,00 €¹\nMARKE\nKäse 250 g\n250 g\n(8,00 €/1 kg)\n2,00 €", "ALDI SÜD"); check("Aktionsware ist kein normaler Preis, Beginn erkannt, Nachbar bleibt normal", Ak.length === 3 && Ak[0].aktion && Ak[0].ab.tag === 4 && Ak[1].aktion && !Ak[1].ab && !Ak[2].aktion && Ak.every(x => x.sicher), Ak);
const At = K.lesen("MARKE\nGurken\n1.50\n720-ml-Glas\nAbtropfgewicht = 300 g\nkg (ATG) = 5.00\nGurken\nMARKE\nBohnen\n0.80\n400-g-Dose\nAbtropfgewicht = 250 g\nkg = 3.20\nBohnen\nMARKE\nMais\n0.80\n400-g-Dose\nAbtropfgewicht = 250 g\nkg = 9.00\nMais", "ALDI Nord"); check("Abtropfgewicht: Grundpreis passt, falscher bleibt unsicher", At.length === 3 && At[0].name === "Gurken" && At[0].sicher && At[1].sicher && At[1].p.g === 400 && !At[2].sicher && At[2].widerspruch, At);
const Gm = K.lesen("Auf die Einkaufsliste\nMusterhof\nJoghurt\nIm Sortiment\nRegal: 1 Meter: 2 Boden: 3\n0,5 kg (2,00 € / 1 kg)\n1,00 €\nAuf die Einkaufsliste", "Globus"); check("Globus: Marke in normaler Schreibung", Gm.length === 1 && Gm[0].marke === "Musterhof" && Gm[0].name === "Joghurt", Gm);
check("Produktdaten der Seite", (x => x.length === 1 && x[0].c === 77 && x[0].p.g === 1000 && x[0].marke === "HAUSMARKE")(K.ausDaten(['{"@type":"Product","name":"Weizenmehl 1 kg","brand":{"name":"HAUSMARKE"},"offers":{"price":"0.77","priceCurrency":"EUR"}}', "{kaputt", '{"@type":"Product","name":"X","offers":{"price":"3","priceCurrency":"CHF"}}'])));
check("Müll stürzt nicht ab", ["", null, "€€€", "1,00 €", "0.99\n0.99\n0.99", "x".repeat(300000)].every(x => K.lesen(x).length === 0) && K.ausDaten(null).length === 0); const t0 = Date.now(); K.lesen("9,99 €\n".repeat(30000)); K.lesen("Name\n1,00 €\n".repeat(15000)); check("Riesige Seite bleibt schnell", Date.now() - t0 < 1500, Date.now() - t0);
console.log(`Shopseiten-Kern: ${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
