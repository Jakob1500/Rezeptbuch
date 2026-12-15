// Unveröffentlichtes im Code erkennen (Jakob 15.12.2026): jedes Merkmal aus tools/unveroeffentlicht.json steckt in der
// Test-App, aber nicht in der echten App, und steht in der Leiste „Was ist neu?“. node tools/unveroeffentlicht-test.js <main-docs>
const fs = require("fs"), path = require("path");
const docs = path.resolve(process.argv[2] || "/tmp/main/docs");
const liste = JSON.parse(fs.readFileSync(path.join(__dirname, "unveroeffentlicht.json"), "utf8")).punkte;
const echt = fs.readFileSync(path.join(docs, "index.html"), "utf8"), test = fs.readFileSync(path.join(docs, "test", "index.html"), "utf8");
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
let ok = 0, bad = 0; const check = (n, c) => { if (c) ok++; else { bad++; console.log("✗ " + n); } };
for (const p of liste) {
  check("In der Test-App: " + p.name, test.includes(p.merkmal));
  check("Nicht in der echten App (sonst veröffentlicht → Zeile löschen): " + p.name, !echt.includes(p.merkmal));
  check("In der Leiste „Was ist neu?“: " + p.name, test.includes(esc(p.name)) || test.includes(p.name));
}
console.log(`${ok} bestanden, ${bad} fehlgeschlagen (${liste.length} unveröffentlichte Punkte)`); process.exit(bad ? 1 : 0);
