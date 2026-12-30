// Zyklus: Phase und Zeitraum aus eigenen Einträgen, Lebensmittelliste.  node tests/zyklus.test.js
const a = require("assert"), fs = require("fs"), path = require("path"), Z = require("../kern/zyklus-kern.js"); let n = 0; const gleich = (x, y, t) => { a.deepStrictEqual(x, y, t); n++; };
const L = [{ a: "2026-11-01", e: "2026-11-05" }, { a: "2026-11-29", e: "2026-12-03" }, { a: "2026-12-27", e: "" }], ph = (h, l = L) => { const s = Z.stand(l, h); return s && s.phase; };
gleich(Z.stand([], "2026-12-30"), null); gleich(Z.stand([{ a: "2027-01-02" }], "2026-12-30"), null, "Beginn in der Zukunft zählt nicht");
gleich(["2026-12-27", "2026-12-31", "2027-01-05", "2027-01-09", "2027-01-15", "2027-01-26", "2027-01-27"].map(h => ph(h)), ["menstruation", "menstruation", "follikel", "mitte", "luteal", "luteal", ""]);
gleich([Z.stand(L, "2026-12-30").von, Z.stand(L, "2026-12-30").bis], ["2027-01-22", "2027-01-26"]); const eins = Z.stand([{ a: "2026-12-01", e: "2026-12-04" }], "2026-12-05"); gleich([eins.laenge, eins.eigene, eins.phase, eins.von, eins.bis], [29, 0, "follikel", "2026-12-26", "2027-01-03"], "ein Eintrag: breiter Zeitraum");
for (const h of ["2026-12-30", "2027-01-08"]) { const s = Z.stand(L, h); a(s.von < s.bis); a(!/eisprung|fruchtbar/i.test(JSON.stringify(s))); n++; } // nie ein einzelner Tag
gleich(Z.laengen(Z.sauber([{ a: "2026-01-01" }, { a: "2026-01-30" }, { a: "2026-04-20" }, { a: "2026-05-18" }])), [29, 28], "vergessener Eintrag verfälscht nichts");
gleich(Z.abstand("2026-03-28", "2026-03-30"), 2, "Sommerzeit"); gleich(Z.plus("2028-02-28", 1), "2028-02-29");
gleich(Z.pruefen({ g: "<b>", an: 1, stark: "x", l: [{ a: "2026-02-30" }, { a: "2026-02-01", e: "2025-01-01" }, 7, null, { a: "2026-02-01" }], boese: 1 }), { g: "", an: false, ohne: false, stark: "rezepte", l: [{ a: "2026-02-01", e: "" }] }); gleich(Z.pruefen(null).l, []);
const alle = Array.from({ length: 60 }, (_, i) => ({ a: Z.plus("2021-01-01", i * 28), e: "" })); gleich(Z.sauber(alle).length, 36);
for (let k = 18; k <= 45; k++) { const l = [0, 1, 2].map(i => ({ a: Z.plus("2026-01-01", i * k), e: Z.plus("2026-01-01", i * k + 4) })); let folge = ""; for (let t = 0; t < k; t++) { const p = ph(Z.plus(l[2].a, t), l); a(p, "Lücke bei Länge " + k + " Tag " + (t + 1)); const i = Z.PHASEN.indexOf(p); a(i >= (folge || 0), "Reihenfolge bei " + k); folge = i; } n++; }
const p = path.join(__dirname, "../kern/zyklus-liste.js"); if (fs.existsSync(p)) { // darf bei einer Beschwerde gelöscht werden
  const F = require(p), m = (k, f) => F.passt(k, f).namen; a(/ZYKLUS-LISTE-SCHALTER: (an|aus)\b/.test(fs.readFileSync(p, "utf8"))); gleich(Z.PHASEN.map(x => F[x].length > 15), [true, true, true, true]);
  gleich(m(["zitronensaft", "zitronenschale"], "follikel"), ["Zitronen"]); gleich(m(["linse", "kichererbse"], "luteal"), ["linse", "kichererbse"]); gleich(F.passt(["zwiebel", "knoblauch", "möhre"], "follikel").markant, 1);
  for (const k of ["grüne bohne", "tomatenmark", "sojasauce", "veganer mozzarella", "kichererbsenmehl", "rote bete saft"]) for (const f of Z.PHASEN) gleich(m([k], f), [], k); }
console.log(n + " bestanden, 0 fehlgeschlagen");
