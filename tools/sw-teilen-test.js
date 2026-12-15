const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path");
const root = process.argv[2]; const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/Rezeptbuch/, ""); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(f)); s.end(d); }); }).listen(8772);
(async () => { const b = await chromium.launch(); let bad = 0;
  for (const [basis, zw] of [["/Rezeptbuch/", "teilen.html#z=l."], ["/Rezeptbuch/", "t/#l."], ["/Rezeptbuch/test/", "t/#l."]]) {
    const ctx = await b.newContext(); const p = await ctx.newPage();
    await p.goto("http://localhost:8772" + basis); await p.waitForTimeout(2500); await p.reload(); await p.waitForTimeout(1500);
    await p.goto("http://localhost:8772" + basis + zw + "BcGxDkAwFEDRX5E7v0Vs_QK"); await p.waitForTimeout(1200);
    const zwT = await p.innerText("body"); await ctx.setOffline(true);
    await p.goto("http://localhost:8772" + basis).catch(() => {}); await p.waitForTimeout(1500);
    const t = await p.innerText("body").catch(() => "");
    const ok = /Für meine Kombüse kopieren/.test(zwT) && /Rezepte/.test(t) && !/Für meine Kombüse kopieren/.test(t);
    console.log((ok ? "✓ " : "✗ ") + basis + zw + ": nach Zwischenseite startet die App offline weiter als App"); if (!ok) { bad++; console.log(t.slice(0, 120)); }
    await ctx.close(); }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0); })();
