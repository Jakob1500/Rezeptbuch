// Schutzregel (Content-Security-Policy) in fertige Seiten schreiben: Der Browser führt nur Skripte aus, deren Prüfsumme hier steht,
// und verbindet sich nur mit den genannten Servern. Selbst wenn sich doch einmal fremder Code einschleicht, läuft er nicht.
// Aufruf: node tools/schutzregel.js [--test] datei.html …   (macht build-app.js bzw. test-app-bauen.py automatisch)
const fs = require("fs"), crypto = require("crypto"), path = require("path");
const NETZ = ["https://de.openfoodfacts.org", "https://world.openfoodfacts.org"]; // muss zu NETZ in app/js/03b-netz.js passen (tools/sicherheit-test.js prüft das)
const NETZ_TEST = Object.keys(Object.assign({}, ...Object.values(JSON.parse(fs.readFileSync(path.join(__dirname, "../app/testdaten/blog-rezepte.json"), "utf8")))));
module.exports = (datei, test) => {
  let h = fs.readFileSync(datei, "utf8").replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?(<meta name="referrer"[^>]*>\n?)?/, "");
  if (/<[a-z][^>]*\son[a-z]+="[^"]*"/i.test(h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, ""))) throw new Error(datei + ": onclick & Co. im HTML sind gesperrt – addEventListener nehmen");
  const sha = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => "'sha256-" + crypto.createHash("sha256").update(m[1], "utf8").digest("base64") + "'");
  const regel = ["default-src 'self'", "script-src 'self' 'wasm-unsafe-eval' " + sha.join(" "), "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
    "connect-src 'self' " + NETZ.concat(test ? NETZ_TEST : []).join(" "), "worker-src 'self'", "object-src 'none'", "frame-src 'none'", "base-uri 'none'", "form-action 'none'"].join("; ");
  if (!h.includes('<meta charset="utf-8">')) throw new Error(datei + ": <meta charset> fehlt");
  h = h.replace('<meta charset="utf-8">', () => '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + regel + '">\n<meta name="referrer" content="no-referrer">');
  fs.writeFileSync(datei, h.replace(/(<meta name="referrer" content="no-referrer">)\n\n/, "$1\n"));
};
module.exports.NETZ = NETZ;
if (require.main === module) { const a = process.argv.slice(2), t = a.includes("--test"); a.filter(x => x !== "--test").forEach(d => module.exports(d, t)); }
