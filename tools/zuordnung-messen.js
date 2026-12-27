// Misst, wie gut kern/angebote-kern.js Zutaten und Angebotsnamen zusammenbringt.  Aufruf: node tools/zuordnung-messen.js [-v] [anderer Kern]
const path = require("path"), P = require("./testdaten/zuordnung-paare.js");
function messen(A, paare) {
  const f = []; let falschJa = 0;
  paare.forEach(([key, name, soll]) => { const e = A.passt(key, A.angebot({ haendler: "X", name, preis: 1 })), ist = e.passt; if (ist !== soll) { f.push(key + " ↔ " + name + ": soll " + soll + ", ist " + ist + " (" + e.grund + ")"); if (ist === "ja" && soll === "nein") falschJa++; } });
  return { richtig: paare.length - f.length, von: paare.length, falschJa, fehler: f };
}
module.exports = { messen, paare: P };
if (require.main === module) {
  const v = process.argv.includes("-v"), kern = process.argv.slice(2).find(x => x !== "-v"), A = require(kern ? path.resolve(kern) : "../kern/angebote-kern.js");
  for (const s in P) { const m = messen(A, P[s]); console.log(s + ": " + m.richtig + " von " + m.von + " richtig (" + Math.round(m.richtig / m.von * 100) + " %), fälschlich „ja“: " + m.falschJa); if (v) m.fehler.forEach(x => console.log("   " + x)); }
}
