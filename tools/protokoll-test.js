// Testprotokoll der Test-App (15.12.2026): Import wird gespeichert, Blatt zeigt ihn, Export liefert vollständiges JSON.
// node tools/protokoll-test.js <main-docs-ordner>
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[2] || "/tmp/main/docs");
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/Rezeptbuch/, ""); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p);
  fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(f)); s.end(d); }); }).listen(8771);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 300) : "")); } };
const NUTZLAST = "REZEPTBUCH\nhttps://www.instagram.com/reel/TEST123/\n###TEXT###\nlisa.kocht\nCremige Tomatenpasta 🍅\nZutaten:\n250 g Spaghetti\n400 g passierte Tomaten\n1 Zwiebel\n2 EL Olivenöl\nZubereitung:\nZwiebel in Öl anbraten.\nTomaten dazugeben und 10 Minuten köcheln lassen.\nMit den Nudeln mischen.";
(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [ort, url] of [["Test-App", "http://127.0.0.1:8771/Rezeptbuch/test/"], ["Echte App", "http://127.0.0.1:8771/Rezeptbuch/"]]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["clipboard-read", "clipboard-write"], acceptDownloads: true });
    await ctx.addInitScript(() => { Object.defineProperty(navigator, "standalone", { get: () => true }); try { localStorage.clear(); } catch (e) {} });
    const p = await ctx.newPage(); const fehler = []; p.on("pageerror", e => fehler.push(String(e))); p.on("dialog", d => d.accept());
    await p.goto(url); await p.waitForTimeout(1500);
    // Einwilligung/Einrichter wegklicken, falls da
    for (let i = 0; i < 12; i++) { const b = await p.$('#layer [data-a="close-sheet"], #layer [data-a="einwilligung-ok"], #layer [data-a="ob-skip"], #layer [data-a="ob-later"]'); if (!b) break; await b.click().catch(() => {}); await p.waitForTimeout(300); }
    await p.evaluate(t => navigator.clipboard.writeText(t), NUTZLAST);
    // „Geteiltes einfügen“ (wie nach dem Kurzbefehl), danach ein zweiter Import über den Link-Weg (#u=)
    await p.evaluate(() => { const b = document.createElement("button"); b.setAttribute("data-a", "share-paste"); document.body.appendChild(b); b.click(); b.remove(); });
    await p.waitForTimeout(2500);
    await p.evaluate(() => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/TEST2/") + "&t=" + encodeURIComponent("Linsensuppe\n\nZutaten\n200 g rote Linsen\n1 Zwiebel\n\nZubereitung\nZwiebel anbraten.\nLinsen 15 Minuten köcheln lassen."); });
    await p.waitForTimeout(2500);
    const daten = await p.evaluate(() => new Promise(r => { const q = indexedDB.open(location.pathname.includes("/test/") ? "rezeptbuch-test" : "rezeptbuch", 1); q.onsuccess = () => { try { const g = q.result.transaction("kv").objectStore("kv").get("protokoll"); g.onsuccess = () => r(g.result || null); g.onerror = () => r(null); } catch (e) { r("kein-kv"); } }; q.onerror = () => r(null); }));
    const body = await p.innerText("body").catch(() => "") + await p.textContent("#app").catch(() => "");
    if (ort === "Test-App") {
      check("Test-App: Import gespeichert (Rezept sichtbar)", /Linsensuppe/i.test(body), body.slice(0, 200));
      check("Test-App: Protokoll-Eintrag mit Rohdaten und Ergebnis", Array.isArray(daten) && daten.length === 2 && daten[1].nr === 2 && /Linsen/.test(daten[1].angekommen.t) && /Spaghetti/.test(daten[0].angekommen.t) && daten[0].ergebnis[0] && daten[0].ergebnis[0].rezept.ingredients.length === 4 && !!daten[0].ergebnis[0].ampel && daten[0].kern, daten && daten[0] && { e: daten[0].ergebnis, ok: daten[0].ok });
      await p.evaluate(() => { const l = document.getElementById("layer"); if (l) l.innerHTML = ""; });
      await p.goto(url); await p.waitForTimeout(1500);
      await p.waitForTimeout(700); await require("./einfuehrung-weg")(p); const ew = await p.waitForSelector('#layer [data-a="einwilligung-ok"]', { timeout: 5000 }).catch(() => null); if (ew) await ew.click();
      await p.waitForTimeout(1500); await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
      await p.click('[data-a="settings"]').catch(() => {}); await p.waitForTimeout(600);
      // Blatt direkt öffnen (Knopf liegt im App-Blatt)
      const zeile = await p.$('[data-a="protokoll-show"]');
      check("Test-App: Zeile „Testprotokoll“ im App-Blatt", !!zeile);
      if (zeile) await zeile.click();
      await p.waitForTimeout(500);
      const blatt = await p.innerText("#layer").catch(() => "");
      check("Test-App: Blatt „Testprotokoll“ listet #1 mit Ampel", /Testprotokoll/.test(blatt) && /#1 /.test(blatt) && /#2 /.test(blatt) && /Ampel/.test(blatt), blatt.slice(0, 300));
      const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 4000 }).catch(() => null), p.click('[data-a="protokoll-export"]')]);
      let inhalt = null; if (dl) { const f = await dl.path(); inhalt = JSON.parse(fs.readFileSync(f, "utf8")); }
      check("Test-App: Export als JSON-Datei mit allen Einträgen", inhalt && inhalt.art === "kombuese-testprotokoll" && inhalt.eintraege.length === 2 && /^kombuese-protokoll-.*\.json$/.test(dl.suggestedFilename()), inhalt && Object.keys(inhalt));
    } else {
      check("Echte App: kein Protokoll gespeichert, keine Zeile", daten === null && !(await p.$('[data-a="protokoll-show"]')), daten);
    }
    check(ort + ": keine Skriptfehler", fehler.length === 0, fehler);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
})();
