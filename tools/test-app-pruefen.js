// Prüft die Test-App neben der echten App wie auf GitHub Pages (/Rezeptbuch/ und /Rezeptbuch/test/), 14.12.2026.
// node tools/test-app-pruefen.js <ordner mit echter App, darin test/>
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const dir = path.resolve(process.argv[2] || "/tmp/stage");
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : /\.png$/.test(f) ? "image/png" : "application/octet-stream";
const srv = http.createServer((q, s) => {
  let u = decodeURIComponent(q.url.split("?")[0].split("#")[0]);
  if (!u.startsWith("/Rezeptbuch/")) { s.statusCode = 404; return s.end(); }
  u = u.slice("/Rezeptbuch".length); if (u.endsWith("/")) u += "index.html";
  const f = path.join(dir, u);
  fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(f)); s.end(d); });
}).listen(8768);
const B = "http://127.0.0.1:8768/Rezeptbuch/";
const erg = []; const ok = (n, b, x) => { erg.push(b); console.log((b ? "✓ " : "✗ ") + n + (x ? " – " + x : "")); };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const ctx = await b.newContext(); const p = await ctx.newPage();
  const fehler = []; p.on("pageerror", e => fehler.push(e.message));
  // 1. echte App zuerst (wie auf Jakobs iPhone): Service Worker + eigener Speicher
  await p.goto(B); await p.waitForTimeout(2500);
  await Promise.race([p.evaluate(() => navigator.serviceWorker.ready), new Promise(r => setTimeout(r, 6000))]);
  const liveDbs = await p.evaluate(async () => (await indexedDB.databases()).map(d => d.name));
  // 2. Test-App
  await p.goto(B + "test/"); await p.waitForTimeout(3000);
  const titel = await p.title();
  const leiste = await p.evaluate(() => { const e = document.getElementById("testleiste"); return !!e && getComputedStyle(e).display !== "none" && /TESTVERSION/.test(e.textContent); });
  ok("Test-App startet mit Namen „Kombüse TEST“ und oranger Leiste", titel === "Kombüse TEST" && leiste, titel);
  const sw = await Promise.race([p.evaluate(() => navigator.serviceWorker.ready.then(r => r.scope)), new Promise(r => setTimeout(() => r(""), 8000))]);
  ok("Eigener Offline-Speicher nur für /test/", /\/Rezeptbuch\/test\/$/.test(sw), sw);
  const dbs = await p.evaluate(async () => (await indexedDB.databases()).map(d => d.name));
  ok("Eigener Rezeptspeicher (rezeptbuch-test), echter Speicher bleibt getrennt", dbs.includes("rezeptbuch-test") && liveDbs.includes("rezeptbuch"), dbs.join(", "));
  const bls = await p.evaluate(() => fetch("../bls-suche.json").then(r => r.ok, () => false));
  ok("Nährwertdaten werden von der echten App mitbenutzt (../bls-suche.json)", bls);
  const kern = await p.evaluate(() => { try { const K = window.RezeptKern || window.K; return K ? K.VERSION : "?"; } catch (e) { return "?"; } });
  // 3. offline: Test-App startet weiter
  await p.waitForTimeout(1000); await ctx.setOffline(true);
  await p.reload().catch(() => {}); await p.waitForTimeout(2000);
  const offTest = await p.evaluate(() => !!document.getElementById("testleiste") && /Rezepte/.test(document.body.innerText)).catch(() => false);
  ok("Test-App funktioniert offline", offTest);
  // 4. echte App offline: muss die echte bleiben (nicht die Test-Seite)
  await p.goto(B).catch(() => {}); await p.waitForTimeout(2000);
  const offLive = await p.evaluate(() => !document.getElementById("testleiste") && /Rezepte/.test(document.body.innerText) && document.title === "Kombüse").catch(() => false);
  ok("Echte App bleibt offline die echte (keine Verwechslung)", offLive);
  const caches_ = await p.evaluate(async () => await caches.keys()).catch(() => []);
  ok("Offline-Speicher beider Apps nebeneinander", caches_.some(k => k.startsWith("rezeptbuch-")) && caches_.some(k => k.startsWith("kombuese-test-")), caches_.join(", "));
  ok("Keine Skriptfehler", fehler.length === 0, fehler.slice(0, 2).join(" | "));
  console.log("Kern-Version in der Test-App:", kern);
  await b.close(); srv.close(); process.exit(erg.every(Boolean) ? 0 : 1);
})();
