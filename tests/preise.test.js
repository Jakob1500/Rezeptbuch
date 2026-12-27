// Preisspeicher ohne Datum. Alle Preise sind erfunden. node tests/preise.test.js
const P = require("../kern/preise-kern.js"), S = require("../kern/sparen-kern.js"), K = require("../kern/rezept-kern.js"), V = require("../kern/vorrat-kern.js").mit(K).mitBon(require("../kern/bon-kern.js")), NW = require("../daten/naehrwerte.json");
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) ok++; else { bad++; console.log("✗ " + n + "  → " + JSON.stringify(i)); } };
const H = new Date(2026, 11, 27), x = (l, k, c, m, o) => Object.assign({ l, k, n: k, a: 0, c, q: "bon" }, m, o);
let s = P.merken(null, [x("REWE", "tofu", 199, { g: 200 }), x("ALDI Nord", "tofu", 149, { g: 200 })], H);
check("Merken: Kette statt Filiale, Monat statt Tag", s.v === 2 && s.m === "2026-12" && s.p.length === 2 && s.p.some(y => y.l === "aldi") && !/\d{4}-\d{2}-\d{2}/.test(JSON.stringify(s)), s);
check("Zweimal derselbe Preis zählt einmal, neuer ersetzt alten", (t => t.p.length === 2 && t.p.find(y => y.l === "rewe").c === 219)(P.merken(s, [x("REWE", "tofu", 219, { g: 200 })], H)));
let t = P.pruefen(s, new Date(2027, 2, 3)); check("Monate zählen weiter, ohne dass ein Tag gespeichert ist", t.m === "2027-03" && t.p.every(y => y.a === 3), t); check("Nach zwei Jahren weg", !P.pruefen(s, new Date(2029, 1, 1)).p.length);
check("Uhr zurückgestellt: nichts wird jünger", P.pruefen(s, new Date(2026, 1, 1)).p.every(y => y.a === 0));
check("Eigener Preis schlägt die Preisliste, eine Liste ersetzt keinen Bon", P.merken(s, [x("rewe", "tofu", 99, { g: 200 }, { q: "liste" })], H).p.find(y => y.l === "rewe").c === 199);
const schlecht = [null, 1, "x", {}, x("rewe", "a", -5), x("rewe", "a", 1.5), x("rewe", "a", 1e9), x("", "a", 100), x("*", "a", 100), x("rewe", "", 100), x("rewe", "a", 100, {}, { a: -1 }), x("rewe", "a", 100, {}, { a: "3" }), x("rewe", "a", NaN)];
check("Unsinn fliegt raus", !P.pruefen({ m: "2026-12", p: schlecht }, H).p.length && !P.pruefen({ p: "x" }, H).p.length && !P.pruefen("x", H).p.length);
check("Kein HTML, keine fremden Felder", (y => !/[<>]/.test(y.n) && !("boese" in y) && y.q === "hand" && !("g" in y))(P.pruefen({ p: [x("rewe", "tofu", 100, { g: -4 }, { n: "<img src=x>", boese: 1, q: "constructor" })] }, H).p[0]));
check("Ladenname", P.ladenName("aldi") === "ALDI" && P.ladenName("constructor") === "Constructor" && P.ladenName("hofladen") === "Hofladen");
// Vergleich
const v = (sp, h) => S.vergleichen({ heute: "2026-12-27", liste: [{ key: "tofu", name: "Tofu", gramm: 400, text: "400 g Tofu" }], preise: P.quellen(sp, h || H), laeden: [{ id: "rewe", name: "REWE" }, { id: "aldi", name: "ALDI" }] });
let r = v(s); check("Vergleich: ganze Packungen, Rat", r.empfehlung.status === "empfehlung" && r.empfehlung.laeden[0] === "aldi" && r.jeLaden[0].cent === 398 && r.jeLaden[1].cent === 298, r.empfehlung);
const alt = JSON.parse(JSON.stringify(s)); alt.p.forEach(y => y.a = 10); check("Alte Preise: Spanne, kein sicherer Rat bei kleinem Unterschied", (q => q.jeLaden[0].vonCent < 398 && q.jeLaden[0].bisCent > 398 && q.empfehlung.status === "zu-knapp")(v(P.merken(null, alt.p.map(y => y.l === "aldi" ? { ...y, c: 189 } : y), H))));
// Bon
const bon = V.bonLesen("REWE Markt GmbH\nMusterweg 1\nEUR\nTOFU NATUR 200G 3,98 B\n2 Stk x 1,99\nBANANEN 1,06 B\n0,532 kg x 1,99 EUR/kg\nBUTTER 250G 1,79 B\nRabatt 25% -0,45 B\nSUMME EUR 6,38\n24.12.2026 12:31", NW), bp = P.ausBon(bon, { packung: V.packung }), f = k => bp.find(y => y.k === k);
check("Bon: Stückpreis statt Zeilensumme", f("tofu") && f("tofu").c === 199 && f("tofu").g === 200, bp); check("Bon: Gewogenes je kg", f("banane") && f("banane").c === 199 && f("banane").lose === 1, bp);
check("Bon: Rabatt ändert den normalen Preis nicht", f("butter") && f("butter").c === 179, bp); check("Bon: Datum, Uhrzeit und Straße werden nicht gemerkt", !/2026|12:31|muster/i.test(JSON.stringify(bp)), bp); check("Bon: Summe stimmt, nichts unsicher", bon.stimmt === true && bp.every(y => !y.u), [bon.stimmt, bp]);
check("Bon ohne Laden: nichts gemerkt", !P.ausBon({ ...bon, laden: "" }).length && P.ausBon({ ...bon, laden: "" }, { laden: "Lidl" }).length === 3); check("Bon mit falscher Summe: als unsicher markiert", P.ausBon({ ...bon, stimmt: false }).every(y => y.u));
// Tipp, Rezept, Liste
s = P.merken(null, [x("rewe", "penne", 229, { g: 500 }, { n: "Marke A Penne" }), x("rewe", "penne", 99, { g: 500 }, { n: "Hausmarke Penne", q: "liste" }), x("rewe", "penne", 80, { g: 500 }, { n: "Bio Penne", q: "liste" }), x("lidl", "penne", 50, { g: 500 }, { q: "liste" })], new Date());
check("Günstigere Ware im selben Laden, Bio nur gegen Bio", (g => g && g.d === 130 && g.nimm.c === 99)(P.guenstiger(s, "penne")), P.guenstiger(s, "penne")); check("Kein Tipp ohne eigenen Kauf", !P.guenstiger({ ...s, p: s.p.filter(y => y.q === "liste") }, "penne"));
const je = P.nachZutat(P.merken(null, ["a", "b", "c", "d"].map(k => x("rewe", k, 200, { g: 1000 })), new Date())), z = "abcde".split("").map(k => ({ key: k, gramm: 500 }));
check("Rezept: anteilig je Portion", (q => q && q.cent === 200 && q.mit === 4 && q.von === 5)(P.rezept(z, 2, je)), P.rezept(z, 2, je)); check("Rezept mit zu wenig Preisen: keine Zahl", P.rezept([...z, { key: "f", gramm: 9 }], 2, je) === null);
const L = P.listeLesen({ format: "kombuese-preise", v: 2, m: "2026-11", name: "Offen<b>", von: "Open Prices", p: [x("rewe", "tofu", 100, { g: 200 })] }, H); check("Preisliste: Alter läuft mit, Herkunft bleibt „liste“", L && L.p[0].a === 1 && L.p[0].q === "liste" && !/[<>]/.test(L.name), L); check("Fremde Datei abgelehnt", !P.listeLesen({ app: "rezeptbuch", p: [] }) && !P.listeLesen(null) && !P.listeLesen([]));
let gross = []; for (let i = 0; i < 9000; i++) gross.push(x("rewe", "k" + i, 100, { g: 100 })); const t0 = Date.now(); gross = P.merken(null, gross, H); check("Höchstens 6000 Preise, flott", gross.p.length === 6000 && Date.now() - t0 < 1500, [gross.p.length, Date.now() - t0]);
console.log("Preis-Speicher: " + ok + " bestanden, " + bad + " fehlgeschlagen"); process.exit(bad ? 1 : 0);
