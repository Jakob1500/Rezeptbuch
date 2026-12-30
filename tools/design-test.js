// Prüft Standard und Baukasten: Startfrage, 5 Teile beim Einrichten, 13 im Profil, jede Auswahl ohne Überlauf, Speichern, Standard zurück, Zählung.
// Aufruf: node tools/design-test.js docs [ordner für Bilder]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || "docs"), aus = process.argv[3];
const typ = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2" };
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": typ[path.extname(f)] || "application/octet-stream" }); s.end(fs.readFileSync(f)); });
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) ok++; else { bad++; console.log("✗ " + n + "  → " + JSON.stringify(i)); } };
(async () => {
  await new Promise(r => srv.listen(8793, r)); const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5, serviceWorkers: "block" }), p = await c.newPage(), fehler = [], weg = [];
  p.on("pageerror", e => fehler.push(String(e))); p.on("response", r => { if (r.status() === 404 && /bilder|schriften/.test(r.url())) weg.push(r.url()); }); p.on("request", r => { if (/googleapis|gstatic/.test(r.url())) weg.push(r.url()); });
  const w = n => p.waitForTimeout(n), bild = async n => { if (aus) await p.screenshot({ path: path.join(aus, n + ".png") }); };
  const akt = (a, d) => p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  const zu = () => p.evaluate(() => { document.getElementById("layer").innerHTML = ""; document.getElementById("coach").innerHTML = ""; });
  const prefs = () => p.evaluate(() => new Promise(r => { const q = indexedDB.databases().then(l => { const o = indexedDB.open(l.find(x => /rezeptbuch/.test(x.name)).name); o.onsuccess = () => { const s = o.result.objectStoreNames[0], g = o.result.transaction(s).objectStore(s).get("prefs"); g.onsuccess = () => r(g.result); }; }); }));
  const breit = () => p.evaluate(() => { const W = document.documentElement.clientWidth; const l = [...document.querySelectorAll("#app *, #tabs *, #bau *")].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || r.right <= W + 1 || e.closest(".wisch,.katreihe,.chips,.bwahl,.sr")) return false; return true; }).map(e => e.className + ":" + e.textContent.slice(0, 20)); return l.slice(0, 3).concat(document.documentElement.scrollWidth > W + 1 ? ["seite " + document.documentElement.scrollWidth] : []); });
  await p.goto("http://127.0.0.1:8793/index.html"); await w(1000); if ((await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]'))) await p.click('#layer [data-a="einwilligung-ok"]'); await w(700); await zu();
  // Einrichten: Startfrage → Baukasten mit 5 Teilen → Fragen
  await akt("onboard"); await w(200); check("Startfrage erscheint beim Einrichten", /Wie soll deine Kombüse aussehen/.test(await p.innerText("#layer"))); await w(500); await bild("1-startfrage");
  await p.click('[data-a="design-selbst"]'); await w(500); check("Beim Einrichten 5 Teile", /Teil 1 von 5/.test(await p.innerText("#bau")), await p.innerText("#bau")); await bild("2-baukasten");
  await p.click('#bau [data-v="nordsee"]'); await w(150); check("Farbwelt wirkt sofort", (await p.evaluate(() => document.documentElement.style.getPropertyValue("--accent"))) === "#1D5C86");
  await p.click('[data-a="bau-fertig"]'); await w(300); check("Danach geht es mit den Fragen weiter", /Frage 1 von/.test(await p.innerText("#layer"))); await zu();
  let P = await prefs(); check("Wahl gespeichert", P.design && P.design.farbe === "nordsee" && P.designGefragt, P.design);
  await akt("onboard"); await w(150); check("Startfrage kommt nicht noch einmal", /Frage 1 von/.test(await p.innerText("#layer"))); await zu();
  await akt("design-standard"); await w(300); P = await prefs(); check("Standard wiederhergestellt", !Object.keys(P.design).length && P.theme === "system" && P.ohneFoto === "bild", P);
  // Wer schon dabei ist, bekommt einmal einen Hinweis mit derselben Startfrage
  await p.evaluate(() => new Promise(r => indexedDB.databases().then(l => { const o = indexedDB.open(l.find(x => /rezeptbuch/.test(x.name)).name); o.onsuccess = () => { const s = o.result.objectStoreNames[0], st = o.result.transaction(s, "readwrite").objectStore(s), g = st.get("prefs"); g.onsuccess = () => { const v = g.result; v.onboarded = true; v.erstbefragung = 9; delete v.designGefragt; st.put(v, "prefs").onsuccess = () => { o.result.close(); r(); }; }; }; })));
  await p.reload(); await w(1200); await zu(); check("Hinweis für alle, die schon dabei sind", /Kombüse sieht neu aus/.test(await p.innerText("#app"))); await p.click('#app [data-a="design-start"]'); await w(200); await p.click('[data-a="design-standard"]'); await w(900); await zu(); check("Danach ist der Hinweis weg", !/Kombüse sieht neu aus/.test(await p.innerText("#app")) && !/Frage 1/.test(await p.innerText("#layer")));
  // Rezepte und Wochenplan
  const rz = async (id, t) => { await p.evaluate(([id, t]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + id + "/") + "&t=" + encodeURIComponent(t); }, [id, t]); await w(1100); const e = await p.$('#layer [data-a="import-commit"], #app [data-a="import-commit"]'); if (e) await e.click(); await w(400); await zu(); };
  const r = (titel, z) => titel + "\n\nZutaten\n200 g " + z + "\n1 Zwiebel\n1 EL Öl\n\nZubereitung\n1. Zwiebel anbraten.\n2. Alles 20 Minuten kochen.";
  for (const [i, t, z] of [["C1", "Kichererbsen Curry", "Kichererbsen"], ["S1", "Cremige Kürbissuppe mit Kokosmilch und gerösteten Kernen", "Kürbis"], ["L1", "Lachs aus der Pfanne", "Lachs"], ["P1", "Pasta mit Spinat", "Penne"]]) await rz(i, r(t, z));
  await akt("tab", { t: "rezepte" }); await w(400); await zu(); let t = await p.innerText("#app"); check("Schildchen: „2 fehlen“", /2 fehlen/.test(t) && !/fehlten/.test(t)); check("Ohne Plan: Idee für heute, „Diese Woche“ bietet nur den Vorschlag an", /Idee für heute/.test(t) && /Woche vorschlagen/.test(t) && !/geplant/.test(t), t.slice(0, 200)); await bild("3-start-idee");
  if (aus) await p.screenshot({ path: path.join(aus, "3-start-ganz.png"), fullPage: true });
  check("Standard-Schrift geladen, nichts von Google", !weg.length && await p.evaluate(() => document.fonts.check('16px "Plus Jakarta Sans"')), weg);
  // alle 13 Teile, jede Auswahl
  await akt("design-bau"); await w(400); const zahl = +(await p.innerText("#bau")).match(/von (\d+)/)[1]; check("Im Profil 13 Teile", zahl === 13, zahl);
  for (let i = 0; i < zahl; i++) {
    const name = await p.innerText("#bau h2"), vs = await p.$$eval("#bau .bwahl button", l => l.map(x => x.dataset.v));
    for (const v of vs) {
      await p.click('#bau .bwahl [data-v="' + v + '"]'); await w(180); const u = await breit(); check(name + " / " + v + ": nichts ragt heraus", !u.length, u);
      check(name + " / " + v + ": als gewählt markiert", (await p.getAttribute('#bau .bwahl [data-v="' + v + '"]', "aria-pressed")) === "true"); await bild("t" + String(i + 1).padStart(2, "0") + "-" + v);
    }
    await p.click('#bau .bwahl [data-v="' + vs[0] + '"]'); await w(80); await p.click('[data-a="bau-weiter"]'); await w(300);
  }
  check("Am Ende geschlossen, wieder auf der Startseite", !(await p.isVisible("#bau")) && /Was kochen wir/.test(await p.innerText("#app")));
  check("Vorschau im Baukasten landet nicht im Wochenplan", /Woche vorschlagen/.test(await p.innerText("#app")));
  // Hintergrund Dunkel und zurück; Farben im Dunkeln
  await akt("design-bau"); await w(200); await p.click('[data-a="bau-weiter"]'); await w(200); await p.click('#bau [data-v="dunkel"]'); await w(900); P = await prefs(); check("Dunkel stellt die Darstellung um", P.theme === "dunkel"); await p.click('[data-a="bau-fertig"]'); await w(300); await bild("4-dunkel");
  await p.reload(); await w(1200); await zu(); check("Nach dem Neustart noch dunkel", (await p.evaluate(() => getComputedStyle(document.body).backgroundColor)) === "rgb(19, 18, 17)"); await akt("design-standard"); await w(200);
  // alle Bereiche im Standard
  for (const [n, a] of [["kategorien", "tab"], ["einkauf", "tab"], ["vorrat", "tab"]]) { await akt(a, { t: n }); await w(300); await zu(); const u = await breit(); check(n + ": nichts ragt heraus", !u.length, u); await bild("5-" + n); }
  await akt("tab", { t: "rezepte" }); await w(200); await p.click("#app .hk .auf"); await w(300); await zu(); check("Fotokarte öffnet das Rezept", !!(await p.$('#app [data-a="back"]'))); await bild("6-rezept"); const punkt = () => p.evaluate(() => getComputedStyle(document.querySelector("#app .dot.have")).backgroundColor); check("Punkt „hast du“ ist grün", (await punkt()) === "rgb(46, 125, 79)", await punkt()); await akt("pref-theme", { v: "dunkel" }); check("Punkt auch im Dunkeln grün", (await punkt()) === "rgb(111, 191, 142)", await punkt()); await akt("pref-theme", { v: "system" }); await akt("back"); await akt("einstell", { k: "aussehen" }); await w(300); check("Einstellungen → Aussehen: Dein Design", /Dein Design[\s\S]*Baukasten öffnen[\s\S]*Standard wiederherstellen/.test(await p.innerText("#layer"))); await bild("7-profil"); await zu();
  // Kontrast der Farbwelten (Text ≥ 4,5)
  const kon = await p.evaluate(async () => { const out = [], cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), rgb = f => { cv.fillStyle = "#000"; cv.fillStyle = f; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3); }, L = f => { const [r, g, b] = rgb(f).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }, K = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const klick = (a, d) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, G = n => { const e = document.createElement("i"); e.style.color = "var(--" + n + ")"; document.body.appendChild(e); const v = getComputedStyle(e).color; e.remove(); return v; };
    for (const g of ["getoent", "weiss", "dunkel"]) for (const f of ["sanddorn", "nordsee", "salbei", "bete", "lavendel", "safran", "pflaume", "blaubeere", "buttermilch"]) { klick("design-bau"); klick("bau-wahl", { v: f }); klick("bau-weiter"); klick("bau-wahl", { v: g }); [["ink", "bg"], ["muted", "bg"], ["muted", "surface"], ["muted", "surface-2"], ["accent", "bg"], ["accent", "surface"], ["accent-ink", "accent"], ["auf-soft", "brand-soft"]].forEach(([a, b]) => { const k = K(G(a), G(b)); if (k < 4.5) out.push([g, f, a, b, k.toFixed(2)]); }); klick("bau-fertig"); }
    klick("design-standard"); return out; });
  check("Kontrast in allen 27 Farb-Kombinationen mindestens 4,5", !kon.length, kon);
  // schmales Gerät
  await p.setViewportSize({ width: 320, height: 568 }); for (const n of ["rezepte", "kategorien", "einkauf", "vorrat"]) { await akt("tab", { t: n }); await w(200); const u = await breit(); check("320 px " + n, !u.length, u); } await akt("tab", { t: "rezepte" }); await w(200); await bild("8-klein");
  // Zählung
  await akt("design-bau"); await akt("bau-wahl", { v: "salbei" }); await akt("bau-fertig"); await w(300); await akt("lern-show"); await w(300); const l = await p.innerText("#layer"); check("Gewähltes Aussehen ist im Gezählten sichtbar", /Dein gewähltes Aussehen\s+Farbwelt Salbei/.test(l), l.slice(0, 400));
  check("Keine Skriptfehler", !fehler.length, fehler); console.log(ok + " bestanden, " + bad + " fehlgeschlagen"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("ABBRUCH", e); process.exit(2); });
