// Wischen mit sichtbarer Aktion (15.12.2026): Einkaufsliste rechts = Erledigt (grün), links = Löschen (rot), unter der Schwelle nichts
// node tools/wisch-test.js docs
const { chromium } = require("playwright"); const http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[2] || "docs");
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(f)); s.end(d); }); }).listen(8776);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 220) : "")); } };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const fehler = []; p.on("pageerror", e => fehler.push(String(e)));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await p.goto("http://127.0.0.1:8776/index.html"); await p.waitForTimeout(1500);
  const ew = await p.$('#layer [data-a="einwilligung-ok"]'); if (ew) { await ew.click(); await p.waitForTimeout(500); }
  await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  await p.click('.tabbar [data-t="einkauf"]'); await p.waitForTimeout(400);
  await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  for (const w of ["Hafermilch", "Klopapier"]) { await p.fill("#extra-q", w); await p.keyboard.press("Enter"); await p.waitForTimeout(250); }
  await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  const zeile = async (name) => p.evaluate(n => { const r = [...document.querySelectorAll("#app .row")].find(x => x.textContent.includes(n) && x.querySelector('[data-a="done"]')); if (!r) return null; const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, done: r.classList.contains("done") }; }, name);
  // 1. rechts, kurz: Aktion sichtbar, aber nicht bereit; loslassen = nichts
  let z = await zeile("Hafermilch");
  await touch("touchStart", z.x - 60, z.y); await touch("touchMove", z.x - 30, z.y); await touch("touchMove", z.x - 20, z.y); await p.waitForTimeout(50);
  let h = await p.evaluate(() => { const e = document.querySelector(".wisch-hinter"); return e ? { cls: e.className, text: e.textContent } : null; });
  check("Rechts wischen zeigt grün „Erledigt“ hinter der Zeile", h && /rechts/.test(h.cls) && /Erledigt/.test(h.text) && !/bereit/.test(h.cls), h);
  await touch("touchEnd"); await p.waitForTimeout(400);
  z = await zeile("Hafermilch");
  check("Kurz gewischt und losgelassen: nichts passiert, Aktion verschwindet", z && !z.done && !(await p.$(".wisch-hinter")), z);
  // 2. rechts, weit: bereit, loslassen = erledigt
  await touch("touchStart", z.x - 80, z.y); await touch("touchMove", z.x - 40, z.y); await touch("touchMove", z.x + 30, z.y); await p.waitForTimeout(50);
  h = await p.evaluate(() => { const e = document.querySelector(".wisch-hinter"); return e ? e.className : ""; });
  check("Ab der Schwelle wird die Aktion hervorgehoben", /bereit/.test(h), h);
  await touch("touchEnd"); await p.waitForTimeout(700);
  z = await zeile("Hafermilch");
  check("Weit gewischt: Eintrag ist erledigt", z && z.done, z);
  // 3. links, weit: rot „Löschen“, Eintrag weg
  z = await zeile("Klopapier");
  await touch("touchStart", z.x + 80, z.y); await touch("touchMove", z.x + 40, z.y); await touch("touchMove", z.x - 30, z.y); await p.waitForTimeout(50);
  h = await p.evaluate(() => { const e = document.querySelector(".wisch-hinter"); return e ? { cls: e.className, text: e.textContent } : null; });
  check("Links wischen zeigt rot „Löschen“", h && /links/.test(h.cls) && /Löschen/.test(h.text) && /bereit/.test(h.cls), h);
  await touch("touchEnd"); await p.waitForTimeout(700);
  check("Weit nach links: Eintrag gelöscht", !(await zeile("Klopapier")));
  // 4. senkrecht: nichts
  z = await zeile("Hafermilch");
  await touch("touchStart", z.x, z.y); await touch("touchMove", z.x + 10, z.y + 40); await touch("touchMove", z.x + 15, z.y + 90); await touch("touchEnd"); await p.waitForTimeout(400);
  check("Senkrecht (Scrollen): keine Aktion, nichts bleibt hängen", !(await p.$(".wisch-hinter")) && (await zeile("Hafermilch")) && (await p.evaluate(() => [...document.querySelectorAll("#app .row")].every(r => !r.style.transform))));
  check("Keine Skriptfehler", fehler.length === 0, fehler);
  await b.close(); srv.close(); console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
})();
