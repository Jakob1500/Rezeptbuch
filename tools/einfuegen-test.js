// Jakobs Ablauf am iPhone (15.12.2026): Link aus der Nachricht kopiert, in der Kombüse eingefügt –
// a) „+“ → „Geteiltes einfügen“, wenn iOS das Lesen der Zwischenablage verweigert (Feld zum Einsetzen)
// b) ganze Nachricht ins Feld „Caption, Rezepttext oder Instagram-Link“ auf „Neu“
// c) Zwischenseiten-Link (teilen.html#z=…) statt App-Link
// node tools/einfuegen-test.js <docs-ordner>
const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const root = path.resolve(process.argv[2] || "docs");
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/Rezeptbuch/, ""); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(f)); s.end(d); }); }).listen(8773);
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const gepackt = o => zlib.deflateRawSync(Buffer.from(JSON.stringify(o))).toString("base64url");
const B = "https://jakob1500.github.io/Rezeptbuch/";
const code = gepackt({ v: 1, typ: "liste", von: "Lena", z: ["3 Zitronen", "Sojajoghurt", "Haferflocken"] });
const nachricht = l => "3 Zitronen\nSojajoghurt\nHaferflocken\n\nIn deiner Kombüse übernehmen:\n" + l;
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 220) : "")); } };
(async () => {
  const browser = await chromium.launch();
  const faelle = [
    ["a) Feld nach „Geteiltes einfügen“ – App-Link", "feld", B + "#z=l." + code],
    ["a) Feld nach „Geteiltes einfügen“ – ganze Nachricht mit Zwischenseiten-Link", "feld", nachricht(B + "teilen.html#z=l." + code)],
    ["b) Feld auf „Neu“ – ganze Nachricht", "neu", nachricht(B + "teilen.html#z=l." + code)],
    ["c) Zwischenablage lesbar – Zwischenseiten-Link", "clip", B + "teilen.html#z=l." + code],
    ["d) Feld – kurzer Link …/t/#l.", "feld", nachricht(B + "t/#l." + code)],
    ["e) Zwischenablage lesbar – kurzer Link …/t/#l.", "clip", B + "t/#l." + code],
  ];
  for (const [name, weg, inhalt] of faelle) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: IPHONE, permissions: ["clipboard-read", "clipboard-write"] });
    await ctx.addInitScript((w) => { Object.defineProperty(navigator, "standalone", { get: () => true }); if (w !== "clip") { const c = navigator.clipboard; c.readText = () => Promise.reject(new Error("NotAllowedError")); } }, weg);
    const p = await ctx.newPage(); const fehler = []; p.on("pageerror", e => fehler.push(String(e)));
    await p.goto("http://127.0.0.1:8773/Rezeptbuch/"); await p.waitForTimeout(1500);
    const ew = (await require("./einfuehrung-weg")(p, true), await p.$('#layer [data-a="einwilligung-ok"]')); if (ew) { await ew.click(); await p.waitForTimeout(800); }
    await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
    if (weg === "neu") {
      await p.evaluate(() => { const b = document.createElement("button"); b.setAttribute("data-a", "tab"); b.setAttribute("data-t", "neu"); document.body.appendChild(b); b.click(); b.remove(); });
      await p.waitForTimeout(600); await p.fill("#paste", inhalt); await p.click('[data-a="analyse"]');
    } else {
      if (weg === "clip") await p.evaluate(t => navigator.clipboard.writeText(t), inhalt);
      await p.evaluate(() => { const b = document.createElement("button"); b.setAttribute("data-a", "share-paste"); document.body.appendChild(b); b.click(); b.remove(); });
      await p.waitForTimeout(700);
      if (weg === "feld") { await p.fill("#sharetext", inhalt); await p.click('[data-a="share-apply"]'); }
    }
    await p.waitForTimeout(1200);
    const vorschau = !!(await p.$('[data-a="teil-uebernehmen"]'));
    if (vorschau) { await p.click('[data-a="teil-uebernehmen"]'); await p.waitForTimeout(800); }
    const liste = await p.evaluate(() => new Promise(r => { const q = indexedDB.open("rezeptbuch", 1); q.onsuccess = () => { const g = q.result.transaction("kv").objectStore("kv").get("shopping"); g.onsuccess = () => r(JSON.stringify(g.result || {})); g.onerror = () => r(""); }; q.onerror = () => r(""); }));
    check(name + ": Vorschau erscheint", vorschau, (await p.innerText("body")).slice(0, 200));
    check(name + ": Einträge sind in der Einkaufsliste", /Sojajoghurt/.test(liste), liste.slice(0, 160));
    check(name + ": keine Skriptfehler", fehler.length === 0, fehler);
    await ctx.close();
  }
  await browser.close(); srv.close(); console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
})();
