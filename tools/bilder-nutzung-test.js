// Prüft Beispielbilder (Rezepte ohne Foto), die Auswahl dazu und die gezählte Nutzung samt Export.
// Aufruf: node tools/bilder-nutzung-test.js docs [ordner für Bilder]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || "docs"), aus = process.argv[3];
const typ = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".wasm": "application/wasm" };
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": typ[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s); });
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) ok++; else { bad++; console.log("✗ " + n + "  → " + JSON.stringify(i)); } };
(async () => {
  await new Promise(r => srv.listen(8791, r)); const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: "block", acceptDownloads: true }), p = await c.newPage(), fehler = [], weg = [];
  p.on("pageerror", e => fehler.push(String(e))); p.on("response", r => { if (r.status() === 404 && /bilder/.test(r.url())) weg.push(r.url()); });
  await p.addInitScript(() => { navigator.canShare = () => true; navigator.share = async d => { window.__datei = await d.files[0].text(); }; });
  await p.goto("http://127.0.0.1:8791/index.html"); await p.waitForTimeout(1000);
  const zu = () => p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const k = document.getElementById("coach"); if (k) k.innerHTML = ""; });
  check("Einwilligung nennt die Nutzung", /antippst \(nur die Anzahl/.test(fs.readFileSync(path.join(root, "index.html"), "utf8")));
  const ew = (await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]')); if (ew) await ew.click(); else { await zu(); }
  await p.waitForTimeout(700); await zu();
  const rz = async (id, t) => { await p.evaluate(([id, t]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + id + "/") + "&t=" + encodeURIComponent(t); }, [id, t]); await p.waitForTimeout(1300); const e = (await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]')); if (e) { await e.click(); await p.waitForTimeout(500); } await zu(); };
  const r = (titel, zutat) => titel + "\n\nZutaten\n200 g " + zutat + "\n1 Zwiebel\n1 EL Öl\n\nZubereitung\n1. Zwiebel anbraten.\n2. Alles 20 Minuten kochen.";
  await rz("CUR1", r("Kichererbsen Curry", "Kichererbsen")); check("Rezeptseite zeigt Beispielbild mit Hinweis", !!(await p.$(".titelbild.beispiel")) && /Beispielbild \(KI\)/.test(await p.innerText("#app")), await p.innerText("#app").then(t => t.slice(0, 200)));
  if (aus) await p.screenshot({ path: path.join(aus, "app-detail.png") });
  await rz("SUP1", r("Kürbissuppe", "Kürbis")); await rz("LAC1", r("Lachs aus der Pfanne", "Lachs")); await rz("PAS1", r("Pasta mit Spinat", "Penne"));
  await p.click('.tabbar [data-t="rezepte"]').catch(() => {}); await zu(); await p.waitForTimeout(400); await p.evaluate(() => { const k = document.querySelector('[data-a="home-suche"]'); if (k) k.click(); document.querySelector('[data-a="schnell-chip"][data-k="alle"]').click(); }); await p.waitForTimeout(500); await zu();
  const z = await p.evaluate(() => [...document.querySelectorAll('#app [data-a="open"]')].map(e => [e.querySelector(".title").textContent.trim(), (e.querySelector(".glyph.beispiel") || { style: {} }).style.backgroundImage || ""]));
  const von = n => (z.find(x => x[0].includes(n)) || [])[1]; if (aus) await p.screenshot({ path: path.join(aus, "app-liste.png") });
  check("Curry, Suppe, Pasta passend", /curry/.test(von("Curry")) && /suppe/.test(von("suppe")) && /pasta/.test(von("Pasta")), z); check("Lachs bekommt kein falsches Bild", von("Lachs") === "", z); check("Alle Bilder vorhanden", !weg.length, weg);
  await p.click('.tabbar [data-t="rezepte"]'); await zu(); await p.evaluate(() => { document.querySelector('[data-a="profil"]').click(); }); await p.waitForTimeout(400); await p.click('[data-a="einstell"][data-k="aussehen"]'); await p.waitForTimeout(300); const s = await p.$('[data-a="pref-ohnefoto"][data-v="symbol"]'); check("Auswahl in den Einstellungen", !!s);
  if (s) { await s.scrollIntoViewIfNeeded(); if (aus) await p.screenshot({ path: path.join(aus, "app-einstellung.png") }); await s.click(); await p.waitForTimeout(300); check("Symbol statt Beispielbild", !(await p.$("#app .beispiel"))); await p.click('[data-a="pref-ohnefoto"][data-v="bild"]'); await p.waitForTimeout(300); check("Beispielbild wieder an", !!(await p.$("#app .beispiel"))); }
  await zu(); for (const t of ["einkauf", "vorrat", "rezepte"]) { await p.click('.tabbar [data-t="' + t + '"]'); await p.waitForTimeout(200); await zu(); }
  await p.evaluate(() => { const x = document.createElement("button"); x.dataset.a = "lern-show"; document.body.appendChild(x); x.click(); x.remove(); }); await p.waitForTimeout(400); const l = await p.innerText("#layer"); check("Gezähltes ist sichtbar", /Was du benutzt/.test(l), l.slice(0, 500)); if (aus) await p.screenshot({ path: path.join(aus, "app-gelernt.png") });
  await p.evaluate(() => { const x = document.createElement("button"); x.dataset.a = "lern-send"; document.body.appendChild(x); x.click(); x.remove(); }); await p.waitForTimeout(600);
  const d = JSON.parse((await p.evaluate(() => window.__datei)) || "{}"); check("Export enthält Nutzung ohne Inhalte", d.nutzung && d.nutzung.an["Bereich Vorrat"] === 1 && d.fuerClaude.zeilen.some(x => x.thema === "Nutzung") && !/Curry|Kürbis/.test(JSON.stringify(d.nutzung)), d.nutzung); if (aus) fs.writeFileSync(path.join(aus, "export.json"), JSON.stringify(d));
  await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const x = document.createElement("button"); x.dataset.a = "lern-show"; document.body.appendChild(x); x.click(); x.remove(); }); await p.waitForTimeout(300); check("Nach dem Senden geleert", !/Was du benutzt/.test(await p.innerText("#layer")));
  check("Keine Skriptfehler", !fehler.length, fehler); console.log(ok + " bestanden, " + bad + " fehlgeschlagen"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
