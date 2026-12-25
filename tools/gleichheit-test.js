// Test-App = echte App + Unveröffentlichtes (Jakob 15.12.2026): gleiche Dateien erreichbar (keine 404), Übersetzung läuft in beiden.
// node tools/gleichheit-test.js <main-docs-ordner>
const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[2] || "/tmp/main/docs");
const typ = f => /\.html$/.test(f) ? "text/html" : /\.m?js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : /\.wasm$/.test(f) ? "application/wasm" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/Rezeptbuch/, ""); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(f)); s.end(d); }); }).listen(8775);
const EN = "Creamy Tomato Pasta\n\nIngredients\n250 g spaghetti\n400 g crushed tomatoes\n1 onion\n2 tbsp olive oil\n\nInstructions\nFry the onion in the oil until soft.\nAdd the tomatoes and simmer for 10 minutes.\nMix with the cooked pasta and serve.";
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 300) : "")); } };
(async () => {
  const b = await chromium.launch();
  for (const [ort, basis, db] of [["Echte App", "/Rezeptbuch/", "rezeptbuch"], ["Test-App", "/Rezeptbuch/test/", "rezeptbuch-test"]]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    const fehlt = []; p.on("response", r => { if (r.status() === 404) fehlt.push(r.url().replace("http://127.0.0.1:8775", "")); });
    const fehler = []; p.on("pageerror", e => fehler.push(String(e)));
    await p.goto("http://127.0.0.1:8775" + basis); await p.waitForTimeout(1500);
    const ew = (await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]')); if (ew) { await ew.click(); await p.waitForTimeout(500); }
    await p.evaluate(t => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/EN1/") + "&t=" + encodeURIComponent(t); }, EN);
    let schritte = "";
    for (let i = 0; i < 45; i++) {
      await p.waitForTimeout(2000);
      schritte = await p.evaluate(d => new Promise(r => { const q = indexedDB.open(d, 1); q.onsuccess = () => { const g = q.result.transaction("kv").objectStore("kv").get("recipes"); g.onsuccess = () => { const v = g.result || {}; r(Object.values(v).map(e => (e.recipe.steps || []).map(s => s.text || s).join(" | ")).join(" || ")); }; }; }), db);
      if (/Zwiebel|Tomaten|köcheln|Minuten/i.test(schritte) && !/Fry the onion/.test(schritte)) break;
    }
    check(ort + ": Schritte ins Deutsche übersetzt", /Zwiebel|köcheln|Tomaten/i.test(schritte) && !/Fry the onion/.test(schritte), schritte.slice(0, 200));
    const echteFehlt = fehlt;
    check(ort + ": keine fehlenden Dateien (404)", echteFehlt.length === 0, echteFehlt);
    check(ort + ": keine Skriptfehler", fehler.length === 0, fehler);
    await ctx.close();
  }
  await b.close(); srv.close(); console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
})();
