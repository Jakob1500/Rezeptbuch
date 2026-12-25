// Setzt die Vorlage der App aus ihren Teilen zusammen: app/seite.html + app/stil.css + app/js/*.js (in der Reihenfolge der Nummern).
// Alle Teile laufen in EINEM gemeinsamen Bereich (eine Funktion, von 01 geöffnet, vom letzten geschlossen) – gleiche Namen, kein Umbau nötig.
const fs = require("fs"), path = require("path"), app = path.join(__dirname, "../app");
const lies = f => fs.readFileSync(path.join(app, f), "utf8");
module.exports = () => { const js = fs.readdirSync(path.join(app, "js")).filter(f => /^\d\d[a-z]?-.*\.js$/.test(f)).sort().map(f => lies("js/" + f)).join("");
  return lies("seite.html").replace("/*STIL*/\n", () => lies("stil.css")).replace("/*APP*/\n", () => js); };
if (require.main === module) process.stdout.write(module.exports());
