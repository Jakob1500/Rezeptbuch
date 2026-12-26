// Offline-Test (12.12.2026): App einmal laden, dann ohne Internet neu starten – App und Daten müssen da sein.
// node tools/offline-test.js docs
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const dir = path.resolve(process.argv[2] || "docs");
const srv = http.createServer((q, s) => {
  const f = path.join(dir, decodeURIComponent(q.url.split("?")[0].split("#")[0]) === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0]));
  fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : /\.svg$/.test(f) ? "image/svg+xml" : "application/octet-stream"); s.end(d); });
}).listen(8767);
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.goto("http://127.0.0.1:8767/"); await p.waitForTimeout(1500);
  const sw = await Promise.race([p.evaluate(() => navigator.serviceWorker.ready.then(() => true)), new Promise(r => setTimeout(() => r(false), 8000))]);
  await p.waitForTimeout(1000);
  await ctx.setOffline(true);
  await p.reload().catch(() => {}); await p.waitForTimeout(1500);
  const text = await p.textContent("#app").catch(() => "") // hinter der Einführung ist die App absichtlich unsichtbar;
  const ok = sw && /Rezepte/.test(text) && /Rote-Linsen-Dal/.test(text);
  console.log((ok ? "✓" : "✗") + " Offline: Service Worker " + (sw ? "aktiv" : "fehlt") + ", App " + (/Rezepte/.test(text) ? "startet" : "startet nicht") + " ohne Internet");
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
