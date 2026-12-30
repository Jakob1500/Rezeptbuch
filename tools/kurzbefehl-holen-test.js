// Kurzbefehl holen (30.12.2026): vom Home-Bildschirm in Safari weiter, zweiter Weg über „Teilen“, Seite kurzbefehl/ lädt die signierte Datei mit dem richtigen Namen.
// Aufruf: node tools/kurzbefehl-holen-test.js docs
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || "docs"), PORT = 8883;
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.png$/.test(f) ? "image/png" : /\.svg$/.test(f) ? "image/svg+xml" : /json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(path.join(root, p), (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("content-type", typ(p)); s.end(d); }); }).listen(PORT);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) ok++; else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 300) : "")); } };
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
(async () => {
  const b = await chromium.launch(), start = async (standalone, ua) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: ua, serviceWorkers: "block", locale: "de-DE" }), p = await c.newPage(); p.setDefaultTimeout(8000); p.fehler = []; p.on("pageerror", e => p.fehler.push(String(e)));
    await p.addInitScript(sa => {
      Object.defineProperty(navigator, "standalone", { get: () => sa }); window.__auf = []; window.__geteilt = []; window.open = u => { window.__auf.push(String(u)); return null; };
      HTMLAnchorElement.prototype.click = function () { window.__auf.push(this.getAttribute("href")); };
      navigator.canShare = d => !!(d.files && d.files.length); navigator.share = async d => { const f = d.files[0]; window.__geteilt.push([f.name, f.size, await f.slice(0, 4).text()]); };
    }, standalone);
    await p.goto(`http://127.0.0.1:${PORT}/index.html`); await p.waitForTimeout(1200); await require("./einfuehrung-weg")(p); const ew = await p.$('#layer [data-a="einwilligung-ok"]'); if (ew) await ew.click(); await p.waitForTimeout(300);
    return p;
  }, druck = (p, a, k) => p.evaluate(([a, k]) => { const x = document.createElement("button"); x.dataset.a = a; if (k) x.dataset.k = k; document.getElementById("app").appendChild(x); x.click(); x.remove(); }, [a, k]);
  const datei = fs.readFileSync(path.join(root, "kurzbefehl/In-die-Kombuese.shortcut"));
  check("Datei ist signiert", datei.slice(0, 4).toString() === "AEA1");
  await Promise.all([
    (async () => { const p = await start(true, IPHONE); await druck(p, "kb-laden"); await p.waitForTimeout(300); const auf = await p.evaluate(() => window.__auf);
      check("Home-Bildschirm: öffnet Safari statt der eingebauten Ansicht", auf.length === 1 && auf[0] === `x-safari-http://127.0.0.1:${PORT}/kurzbefehl/`, auf);
      check("Gleich nach dem Tippen steht ein Ladebild", /Safari öffnet sich/.test(await p.innerText("#layer .lade")) && !!(await p.$("#layer .lade svg")));
      await p.waitForSelector('[data-a="kb-teilen"]'); const t = await p.innerText("#layer"); check("Tut sich nichts, kommt ein zweiter Weg", /In Safari öffnen/.test(t) && /Als Datei sichern/.test(t), t); if (process.argv[3]) await p.screenshot({ path: process.argv[3] + "-app.png" });
      await p.click('[data-a="kb-teilen"]'); await p.waitForTimeout(500); const g = await p.evaluate(() => window.__geteilt); check("Teilen gibt die ganze signierte Datei mit richtigem Namen", g.length === 1 && g[0][0] === "In die Kombüse.shortcut" && g[0][1] === datei.length && g[0][2] === "AEA1", g);
      check("keine Skriptfehler", !p.fehler.length, p.fehler); })(),
    (async () => { const p = await start(true, IPHONE); await druck(p, "coach-start", "teilen"); await p.waitForSelector('#coach [data-a="coach-sc"]'); await p.click('#coach [data-a="coach-sc"]'); await p.evaluate(() => { Object.defineProperty(document, "hidden", { get: () => true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); Object.defineProperty(document, "hidden", { get: () => false, configurable: true }); });
      const auf = await p.evaluate(() => window.__auf); check("Anleitung: öffnet ebenfalls Safari", /^x-safari-http:.*\/kurzbefehl\/$/.test(auf[0]), auf); await p.waitForTimeout(2800); check("Safari ging auf: kein zweites Fenster", !(await p.$('[data-a="kb-teilen"]')) && !!(await p.$("#coach .coach"))); check("keine Skriptfehler (Anleitung)", !p.fehler.length, p.fehler); })(),
    (async () => { const p = await start(true, IPHONE), hin = v => p.evaluate(v => { Object.defineProperty(document, "hidden", { get: () => v, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, v);
      await druck(p, "kb-laden"); await p.waitForTimeout(200); await hin(true); await p.waitForTimeout(2800); await hin(false); await p.waitForTimeout(300); check("Zurück aus Safari: nächster Schritt", /Hat es geklappt/.test(await p.innerText("#layer")), await p.innerText("#layer"));
      await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const x = document.createElement("button"); x.dataset.a = "sc-run-link"; x.dataset.t = "https://www.instagram.com/p/Abc123/"; document.getElementById("app").appendChild(x); x.click(); }); await p.waitForTimeout(300);
      const auf = await p.evaluate(() => window.__auf); check("Kurzbefehl läuft: Ladebild und Knopf zum Einfügen", /^shortcuts:/.test(auf[auf.length - 1]) && /wird geholt/.test(await p.innerText("#layer .lade")) && !!(await p.$('#layer [data-a="share-paste"]')), auf); const hoch = () => p.evaluate(() => { const h = document.querySelector(".ladebild .holz"), b = h && h.getBBox(); return b ? Math.round(b.height * 100) / 100 : 0; }), w = []; for (let i = 0; i < 40; i++) { w.push(await hoch()); await p.waitForTimeout(250); }
      const gross = Math.max(...w.slice(0, 28)), i = w.indexOf(gross), klein = Math.min(...w.slice(i)); check("Dauert es länger, wächst der Sanddorn von vorn", klein < gross * 0.7, w); if (process.argv[3]) { await p.waitForTimeout(3000); await p.screenshot({ path: process.argv[3] + "-warten.png" }); }
      const text = "REZEPTBUCH\nhttps://www.instagram.com/p/Abc123/\n###TEXT###\nLinsensuppe\n\nZutaten:\n200 g rote Linsen\n1 Zwiebel\n2 Möhren\n1 l Gemüsebrühe\n\nZubereitung:\nZwiebel und Möhren würfeln.\nLinsen mit Brühe 15 Minuten kochen.\n###BLOG###\nhttps://beispiel.de/suppe\n" + "<div><p>Hallo ihr Lieben.</p></div>\n".repeat(8000);
      await p.evaluate(t => { navigator.clipboard.readText = async () => t; }, text); await p.click('#layer [data-a="share-paste"]'); await p.waitForFunction(() => /wird gelesen/.test(document.getElementById("layer").innerText), null, { timeout: 3000, polling: 20 }).then(() => check("Große Seite: Ladebild vor dem Lesen", true), () => check("Große Seite: Ladebild vor dem Lesen", false));
      await p.waitForFunction(() => !document.querySelector("#layer .lade") && /Linsen/.test(document.body.innerText)).then(() => check("Rezept ist da, Ladebild weg", true), () => check("Rezept ist da, Ladebild weg", false)); check("keine Skriptfehler (Warten)", !p.fehler.length, p.fehler); })(),
    (async () => { const p = await start(false, IPHONE); await druck(p, "kb-laden"); const auf = await p.evaluate(() => window.__auf); check("In Safari: gleich die Seite", auf[0] === `http://127.0.0.1:${PORT}/kurzbefehl/`, auf); })(),
    (async () => { const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, acceptDownloads: true })).newPage(), rot = []; p.on("console", m => m.type() === "error" && rot.push(m.text())); await p.goto(`http://127.0.0.1:${PORT}/kurzbefehl/`);
      if (process.argv[3]) await p.screenshot({ path: process.argv[3] + "-seite.png" }); const [d] = await Promise.all([p.waitForEvent("download"), p.click("a.knopf")]);
      check("Seite lädt die Datei mit richtigem Namen", await p.getAttribute("a.knopf", "download") === "In die Kombüse.shortcut"); check("Datei unverändert", fs.readFileSync(await d.path()).equals(datei));
      check("Logo da, nichts gesperrt, kein Überlauf", !rot.length && await p.evaluate(() => document.querySelector("img").naturalWidth > 0 && document.documentElement.scrollWidth <= innerWidth), rot); })()
  ]);
  await b.close(); srv.close(); console.log(`Kurzbefehl holen: ${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ Abbruch " + (e.stack || e)); process.exit(1); });
