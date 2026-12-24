// Tippflächen messen (24.12.2026): Wie groß ist die Fläche um die Mitte jedes Knopfs, die wirklich diesen Knopf auslöst? Ziel 44 × 44, Mindestmaß 40.
// node tools/tippflaechen-test.js <docs-ordner>
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2]);
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /json|manifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(path.join(root, p), (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(p)); s.end(d); }); }).listen(8795);
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block", locale: "de-DE" })).newPage();
  await p.goto("http://127.0.0.1:8795/index.html"); await p.waitForTimeout(2000); const ew = await p.$('#layer [data-a="einwilligung-ok"]'); if (ew) { await ew.click(); await p.waitForTimeout(500); }
  const zu = () => p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  const klick = async s => { await zu(); await p.evaluate(s => document.querySelector(s).click(), s); await p.waitForTimeout(400); await zu(); };
  let n = 0, klein = 0;
  const messen = async name => { await zu();
    const r = await p.evaluate(async () => { const out = []; for (const e of document.querySelectorAll("#app button, #app label, #app a, #app summary, #tabs button, #fab button")) { if (e.classList.contains("sr") || !e.offsetParent && getComputedStyle(e).position !== "fixed") continue; e.scrollIntoView({ block: "center", inline: "center" }); const q = e.getBoundingClientRect(); if (q.width < 2) continue; const cx = q.left + q.width / 2, cy = q.top + q.height / 2, trifft = (x, y) => { const t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t)); }; if (!trifft(cx, cy)) continue; const lauf = (dx, dy) => { let i = 0; while (i < 22 && trifft(cx + dx * (i + 1), cy + dy * (i + 1))) i++; return i; }; const w = lauf(1, 0) + lauf(-1, 0) + 1, h = lauf(0, 1) + lauf(0, -1) + 1; out.push([(e.getAttribute("aria-label") || e.textContent).trim().slice(0, 34), e.className.slice(0, 24), Math.round(q.width) + "×" + Math.round(q.height), w, h]); } return out; });
    const k = r.filter(x => x[3] < 40 || x[4] < 40); n += r.length; klein += k.length; const g = {}; k.forEach(x => { const s = x[1] + " " + x[2] + " Fläche " + x[3] + "×" + x[4]; (g[s] = g[s] || []).push(x[0]); }); console.log("== " + name + ": " + r.length + " Knöpfe, zu klein " + k.length); Object.entries(g).forEach(([s, l]) => console.log("   " + s + " | " + l.length + "x " + l.slice(0, 2).join(" / ")));
  };
  await messen("Rezepte"); await klick('[data-a="open"]'); await messen("Rezept"); await klick('[data-a="to-list"]'); await klick('.tabbar [data-t="einkauf"]'); await messen("Einkauf"); await klick('.tabbar [data-t="vorrat"]'); await messen("Vorrat"); await klick('.tabbar [data-t="kategorien"]'); await messen("Kategorien");
  console.log(`\n${n} Knöpfe, ${klein} zu klein`); await b.close(); srv.close(); process.exit(klein && process.argv[3] !== "nur" ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
