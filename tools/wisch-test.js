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
  const ew = (await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]')); if (ew) { await ew.click(); await p.waitForTimeout(500); }
  await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  // Rezept mit Zutaten auf die Liste
  await p.evaluate(() => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/WISCH1/") + "&t=" + encodeURIComponent("Linsensuppe\n\nZutaten\n200 g rote Linsen\n1 Zwiebel\n2 Karotten\n\nZubereitung\nZwiebel anbraten.\nLinsen 15 Minuten köcheln lassen."); });
  await p.waitForTimeout(1500); await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  await p.click('[data-a="to-list"]'); await p.waitForTimeout(400);
  await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  await p.click('.tabbar [data-t="einkauf"]'); await p.waitForTimeout(400);
  await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  for (const w of ["Klopapier", "Spülmittel"]) { await p.fill("#extra-q", w); await p.keyboard.press("Enter"); await p.waitForTimeout(250); }
  await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  const zeile = async (name) => p.evaluate(n => { const r = [...document.querySelectorAll("#app .row")].find(x => x.querySelector(".title") && x.querySelector(".title").textContent.includes(n) && x.querySelector('[data-a="done"]')); if (!r) return null; const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, done: r.classList.contains("done") }; }, name);
  const hinter = () => p.evaluate(() => { const e = document.querySelector(".wisch-hinter"); return e ? { cls: e.className, text: e.textContent } : null; });
  // 1. Rezeptzutat nach rechts, kurz: „Habe ich zu Hause“ sichtbar, nicht bereit, loslassen = nichts
  let z = await zeile("Linsen");
  check("Rezeptzutat steht auf der Liste", !!z);
  await touch("touchStart", z.x - 60, z.y); await touch("touchMove", z.x - 30, z.y); await touch("touchMove", z.x - 20, z.y); await p.waitForTimeout(50);
  let h = await hinter();
  check("Rechts wischen zeigt „Habe ich zu Hause“ (nicht „Erledigt“)", h && /rechts/.test(h.cls) && /Habe ich zu Hause/.test(h.text) && !/Erledigt/.test(h.text) && !/bereit/.test(h.cls), h);
  await touch("touchEnd"); await p.waitForTimeout(400);
  z = await zeile("Linsen");
  check("Kurz gewischt: nichts passiert, Aktion verschwindet", z && !(await p.$(".wisch-hinter")), z);
  // 2. weit: bereit → Zutat kommt in den Vorrat und verschwindet von der Liste
  await touch("touchStart", z.x - 80, z.y); await touch("touchMove", z.x - 40, z.y); await touch("touchMove", z.x + 30, z.y); await p.waitForTimeout(50);
  h = await hinter();
  check("Ab der Schwelle wird die Aktion hervorgehoben", h && /bereit/.test(h.cls), h);
  await touch("touchEnd"); await p.waitForTimeout(800);
  console.log("  Meldung:", await p.evaluate(() => (document.querySelector(".toast") || {}).textContent));
  check("Weit nach rechts: Zutat als „zu Hause“ gemerkt, nicht mehr auf der Liste", !(await zeile("Linsen")), (await p.innerText("#app")).slice(0, 600));
  // 3. eigener Eintrag nach rechts: keine Aktion (dafür gibt es das Abhaken per Tipp)
  z = await zeile("Klopapier");
  await touch("touchStart", z.x - 80, z.y); await touch("touchMove", z.x - 40, z.y); await touch("touchMove", z.x + 40, z.y); await p.waitForTimeout(50);
  h = await hinter();
  check("Eigener Eintrag nach rechts: keine Aktion angezeigt", !h || !/Habe ich|Erledigt/.test(h.text), h);
  await touch("touchEnd"); await p.waitForTimeout(500);
  z = await zeile("Klopapier");
  check("… und nichts ausgelöst", z && !z.done, z);
  // 4. links weit: rot „Löschen“, Eintrag weg
  await touch("touchStart", z.x + 80, z.y); await touch("touchMove", z.x + 40, z.y); await touch("touchMove", z.x - 30, z.y); await p.waitForTimeout(50);
  h = await hinter();
  check("Links wischen zeigt rot „Löschen“", h && /links/.test(h.cls) && /Löschen/.test(h.text) && /bereit/.test(h.cls), h);
  await touch("touchEnd"); await p.waitForTimeout(700);
  check("Weit nach links: Eintrag gelöscht", !(await zeile("Klopapier")));
  // 5. Rezeptzutat nach links: orange „Diesmal nicht“
  z = await zeile("Zwiebel");
  if (!z) console.log("  Liste:", (await p.innerText("#app")).slice(0, 300).replace(/\n/g, " | "));
  await touch("touchStart", z.x + 80, z.y); await touch("touchMove", z.x + 40, z.y); await touch("touchMove", z.x - 30, z.y); await p.waitForTimeout(50);
  h = await hinter();
  check("Rezeptzutat nach links zeigt „Diesmal nicht“", h && /diesmal/.test(h.cls) && /Diesmal nicht/.test(h.text), h);
  await touch("touchEnd"); await p.waitForTimeout(700);
  check("… und nimmt sie diesmal von der Liste", !(await zeile("Zwiebel")));
  // 6. senkrecht: nichts
  z = await zeile("Spülmittel");
  await touch("touchStart", z.x, z.y); await touch("touchMove", z.x + 10, z.y + 40); await touch("touchMove", z.x + 15, z.y + 90); await touch("touchEnd"); await p.waitForTimeout(400);
  check("Senkrecht (Scrollen): keine Aktion, nichts bleibt hängen", !(await p.$(".wisch-hinter")) && (await zeile("Spülmittel")) && (await p.evaluate(() => [...document.querySelectorAll("#app .row")].every(r => !r.style.transform))));
  check("Keine Skriptfehler", fehler.length === 0, fehler);
  await b.close(); srv.close(); console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
})();
