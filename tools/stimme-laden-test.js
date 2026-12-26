// Kochmodus mit Stimme, Laden-Modus, fertige Designs, Einstellungssuche im Browser. Sprache, Mikrofon und Standort sind nachgestellt.
// Aufruf: node tools/stimme-laden-test.js docs [Ordner für Bilder]
let pw; try { pw = require("playwright"); } catch (e) { pw = require(require("child_process").execSync("npm root -g").toString().trim() + "/playwright"); }
const http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || "docs"), bilder = process.argv[3];
const typ = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".wasm": "application/wasm" };
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": typ[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s); });
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) ok++; else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i) : "")); } };
const text = "Pfannkuchen\n\nZutaten\n200 g Mehl\n400 ml Milch\n1 Prise Salz\n2 EL Öl\n\nZubereitung\nMehl, Milch und Salz verrühren.\nDen Teig 10 Minuten ruhen lassen.\nÖl erhitzen und 1/4 Tasse Teig bei 180 °C goldbraun backen.";
(async () => {
  await new Promise(r => srv.listen(8871, r)); const b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, permissions: ["geolocation"], geolocation: { latitude: 50, longitude: 8 }, serviceWorkers: "block" });
  await c.addInitScript(() => {
    window.__gesagt = []; window.__recs = []; const syn = { getVoices: () => [{ name: "Anna", lang: "de-DE", localService: true }], cancel() {}, speak(u) { window.__gesagt.push(u.text); if (u.onend) setTimeout(() => u.onend(), 30); } };
    Object.defineProperty(window, "speechSynthesis", { value: syn, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    window.SpeechRecognition = window.webkitSpeechRecognition = function () { this.start = () => { window.__recs.push(this); window.__rec = this; }; this.abort = () => { if (window.__rec === this) window.__rec = null; }; };
    window.__hoer = t => { const r = window.__rec; if (!r) return false; const e = [{ transcript: t }]; r.onresult({ results: [e] }); return true; };
  });
  const p = await c.newPage(), fehler = []; p.on("pageerror", e => fehler.push(String(e)));
  await p.goto("http://127.0.0.1:8871/index.html"); await p.waitForTimeout(700);
  const weg = async () => { for (let i = 0; i < 12; i++) { const x = await p.$('#coach [data-a="coach-skip"], #coach [data-a="coach-next"]'); if (!x) break; await x.click().catch(() => 0); await p.waitForTimeout(150); } };
  const tipp = async s => { await weg(); await p.$eval(s, e => e.click()); await p.waitForTimeout(350); }; const shot = async n => { if (bilder) { await p.waitForTimeout(450); await p.screenshot({ path: path.join(bilder, n + ".png") }); } };
  // Einrichter überspringen, dann ein geteiltes Rezept hereinholen
  await weg(); if ((await require("./einfuehrung-weg")(p), await p.$('[data-a="einwilligung-ok"]'))) await tipp('[data-a="einwilligung-ok"]'); if (!(await p.$(".dstart")) && await p.$('[data-a="onboard"]')) await tipp('[data-a="onboard"]');
  if (await p.$(".dstart .vorlage, .dstart")) await shot("start-design");
  if (await p.$('[data-a="design-standard"]')) await tipp('[data-a="design-standard"]');
  for (let i = 0; i < 14; i++) { const x = (await p.$('[data-a="kueche-skip"]')) ? '[data-a="kueche-skip"]' : (await p.$('[data-a="ob-weiter"]')) ? '[data-a="ob-weiter"]' : null; if (!x) break; await tipp(x); }
  if (await p.$('[data-a="onboard-save"]:not([data-sc])')) await tipp('[data-a="onboard-save"]:not([data-sc])'); const zu = async () => { for (let i = 0; i < 4 && await p.$('.sheet'); i++) { const x = await p.$('.sheet [data-a="export-spaeter"], .sheet [data-a="close-sheet"]'); if (x) await x.evaluate(e => e.click()); else await p.keyboard.press("Escape"); await p.waitForTimeout(450); } await weg(); }; await zu();
  await p.evaluate(t => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/TEST1/") + "&t=" + encodeURIComponent(t); }, text); await p.waitForTimeout(1500); await zu();
  if (!(await p.$('[data-a="cook"]'))) { const t = await p.$("text=Pfannkuchen"); if (t) { await t.click(); await p.waitForTimeout(500); } } await zu();
  check("Schritt: Tasse umgerechnet", /60 ml Teig/.test(await p.innerText("body")), (await p.innerText("body")).match(/.*Tasse.*/g));
  // ---- Kochmodus
  await tipp('[data-a="cook"]'); await weg(); if (await p.$('.sheet')) await zu(); const wo = () => p.innerText(".cook .stepno"), sagte = () => p.evaluate(() => window.__gesagt.splice(0).join(" | "));
  check("Kochmodus mit Leiste", !!(await p.$('#stimme [data-a="stimme-lesen"]')) && !!(await p.$('#stimme [data-a="stimme-hoeren"]')), await p.innerText("#layer").catch(() => "")); await sagte();
  await tipp('[data-a="stimme-lesen"]'); check("Vorlesen startet", /Schritt 1|bereit/.test(await sagte()) && await p.$eval('[data-a="stimme-lesen"]', e => e.getAttribute("aria-pressed") === "true")); await shot("koch-vorlesen");
  await tipp('[data-a="stimme-hoeren"]'); check("Vor dem ersten Zuhören wird gefragt", !!(await p.$('[data-a="stimme-ja"]')) && !(await p.evaluate(() => window.__rec))); await shot("koch-frage");
  await tipp('[data-a="stimme-ja"]'); await p.waitForTimeout(400); const sag = async t => { await p.waitForFunction(() => window.__rec, null, { timeout: 4000 }).catch(() => 0); await sagte(); const da = await p.evaluate(x => window.__hoer(x), t); await p.waitForTimeout(250); return [da, await sagte(), await wo()]; };
  let a0 = await wo(), r = await sag("weiter"); check("„Weiter“ blättert und liest vor", r[0] && r[2] !== a0 && r[1].length > 5, [a0, r]);
  r = await sag("wie viel Salz"); check("„Wie viel Salz“", /Prise Salz/.test(r[1]), r); r = await sag("was brauche ich"); check("„Was brauche ich“", /Du brauchst|keine Zutat/.test(r[1]), r);
  r = await sag("Timer 5 Minuten"); check("„Timer 5 Minuten“", /Timer läuft, 5 Minuten/.test(r[1]) && !!(await p.$(".timers *")), r); r = await sag("wie lange noch"); check("„Wie lange noch“", /noch 5 Minuten/.test(r[1]), r); r = await sag("timer stopp"); check("„Timer stopp“", /gestoppt/.test(r[1]), r);
  r = await sag("wie viel Grad"); check("„Wie viel Grad“", /180 Grad/.test(r[1]), r); a0 = await wo(); r = await sag("schmeckt gut heute"); check("Gespräch wird überhört", r[2] === a0 && !r[1], r);
  r = await sag("zurück"); check("„Zurück“", r[2] !== a0, r); r = await sag("schritt drei"); check("„Schritt drei“", /3|Schritt/.test(r[2]) && /60 Milliliter/.test(r[1]), r); r = await sag("hilfe"); await shot("koch-hilfe"); check("Hilfe zeigt Befehle", !!(await p.$(".stimmehilfe")));
  const m = await p.evaluate(() => { const l = document.querySelector("#stimme").getBoundingClientRect(), f = document.querySelector(".cook .foot2").getBoundingClientRect(), k = [...document.querySelectorAll("#stimme .chip")].map(x => x.offsetHeight); return { u: l.bottom <= f.top + 1, f: f.bottom <= innerHeight, b: document.documentElement.scrollWidth <= innerWidth, k: Math.min(...k) }; }); check("Leiste passt, Tippflächen 44", m.u && m.f && m.b && m.k >= 44, m);
  await p.waitForFunction(() => window.__rec, null, { timeout: 6000 }).catch(() => 0); await p.evaluate(() => window.__rec && window.__rec.onerror({ error: "not-allowed" })); await p.waitForTimeout(200); check("Ohne Erlaubnis: Hinweis auf Knöpfe", /Nutze die Knöpfe/.test(await p.innerText("#stimme")));
  await tipp('[data-a="cook-close"], .cook .bar [aria-label*="eenden"], .cook .bar button'); await p.waitForTimeout(500); check("Kochmodus zu, Mikrofon aus", !(await p.$("#layer .cook")) && !(await p.evaluate(() => window.__rec)));
  // ---- Einkauf
  await zu(); if (await p.$('#app [data-a="to-list"]')) await tipp('#app [data-a="to-list"]'); await zu(); await tipp('.tabbar [data-t="einkauf"]'); await zu();
  for (const t of ["Tomaten", "Haferflocken", "Tofu"]) { await p.fill("#extra-q, .addrow input", t).catch(() => 0); if (await p.$('[data-a="extra-add"]')) await tipp('[data-a="extra-add"]'); }
  check("Knopf „Im Laden“", !!(await p.$('[data-a="laden-start"]')), (await p.innerText("#app")).slice(0, 300)); await shot("einkauf");
  await tipp('[data-a="laden-start"]'); check("Laden-Modus offen", !!(await p.$("#layer .laden .ladenzeile"))); await shot("laden");
  const n0 = (await p.$$(".ladenzeile:not(.done)")).length; await tipp(".ladenzeile:not(.done)"); check("Abhaken im Laden", (await p.$$(".ladenzeile:not(.done)")).length === n0 - 1 && !!(await p.$("#layer .laden")));
  await tipp('.laden [data-a="laden-merken"]'); await p.waitForSelector('[data-a="laden-waehlen"]', { timeout: 8000 }); check("Im Laden: Läden in der Nähe stehen gleich da", (await p.$$('[data-a="laden-waehlen"]')).length > 3); await p.fill("#laden-plz", "metro"); await tipp('[data-a="laden-plz"]'); check("Suche nach Name", (await p.$$eval("#nah .row .title", x => x.map(e => e.textContent))).every(t => /metro/i.test(t)) && !!(await p.$('[data-a="laden-alle"]'))); await tipp('[data-a="laden-selbst"]'); await p.fill("#laden-name", "Testmarkt <b>"); await tipp('[data-a="laden-merken-ok"]'); await p.waitForTimeout(500); check("Laden gemerkt, Name sicher", /Testmarkt <b>/.test(await p.innerText(".laden .stepno").catch(() => "")), await p.innerText("#layer").catch(() => ""));
  await tipp('.laden [data-a="gang-reihe"]'); await shot("sortieren"); const g = () => p.$$eval("#sortliste .row", x => x.map(e => e.dataset.g)); const g0 = await g(); await tipp('#sortliste .row:nth-child(2) [data-a="gang-hoch"]'); const g1 = await g(); check("Abteilung mit Pfeil verschoben", g1[0] === g0[1] && g1[1] === g0[0], [g0, g1]);
  const h = await (await p.$("#sortliste .row:first-child .griff")).boundingBox(); await p.mouse.move(h.x + 20, h.y + 20); await p.mouse.down(); await p.mouse.move(h.x + 20, h.y + 80, { steps: 5 }); await p.mouse.move(h.x + 20, h.y + 150, { steps: 8 }); await p.mouse.up(); const g2 = await g(); check("Abteilung gezogen", g2.indexOf(g1[0]) >= 1 && g2.length === g1.length, g2);
  await p.keyboard.press("Escape"); await p.waitForTimeout(400); check("Fenster zu → wieder im Laden-Modus", !!(await p.$("#layer .laden"))); 
  for (let i = 0; i < 20 && await p.$(".ladenzeile:not(.done)"); i++) await tipp(".ladenzeile:not(.done)"); check("Alles im Wagen", !!(await p.$(".ladenfertig"))); await shot("laden-fertig"); await tipp('[data-a="laden-fertig"]'); await p.waitForTimeout(400); await zu();
  // zweiter Einkauf → häufig gekauft
  if (await p.$('[data-a="extra-add"]')) { await p.fill("#extra-q, .addrow input", "Tofu"); await tipp('[data-a="extra-add"]'); await tipp('#app [data-a="done"]'); if (await p.$('[data-a="clear-list"]')) await tipp('[data-a="clear-list"]'); await zu(); }
  const oft = await p.evaluate(() => [...document.querySelectorAll(".oft .chip")].map(x => x.textContent)); check("Häufig gekauft: was im Vorrat ist, fehlt", !oft.length, oft); await shot("oft"); console.log("häufig:", oft);
  for (let i = 0; i < 2; i++) { await p.fill("#extra-q, .addrow input", "Küchenrolle"); await tipp('[data-a="extra-add"]'); await tipp('#app [data-a="done"]'); await tipp('[data-a="clear-list"]'); await zu(); }
  await p.evaluate(() => { const d = Date.now; Date.now = () => d() + 5 * 864e5; }); await tipp('.tabbar [data-t="vorrat"]'); await tipp('.tabbar [data-t="einkauf"]'); await zu(); // fünf Tage später
  const o2 = await p.$$eval(".oft .chip", x => x.map(e => e.textContent)); check("Häufig gekauft: Küchenrolle nach zwei Einkäufen", o2.includes("Küchenrolle"), o2); await shot("oft"); if (o2.length) { await tipp('.oft [data-t="Küchenrolle"]'); check("Ein Tipp legt es auf die Liste", !(await p.$('.oft [data-t="Küchenrolle"]')) && !!(await p.$('#app [data-a="done"]'))); }
  // ---- Einstellungen
  const auf = async (a, k) => { await p.evaluate(([a, k]) => { const e = document.createElement("button"); e.dataset.a = a; if (k) e.dataset.k = k; document.querySelector("#app").appendChild(e); e.click(); e.remove(); }, [a, k]); await p.waitForTimeout(500); };
  await auf("settings"); if (await p.$("#einst-q")) {
    await shot("einstellungen"); await p.fill("#einst-q", "tasse"); check("Suche findet Tassen", /Tassen in Gramm/.test(await p.innerText("#einst-treffer")) && await p.$eval("#einst-alle", e => e.hidden)); await shot("suche"); await tipp("#einst-treffer .row"); check("Treffer öffnet Seite", !!(await p.$('[data-a="pref-tassen"]')));
    for (const [k, t] of [["daten", "Speicherplatz"], ["einkauf", "Meine Läden"], ["aussehen", "Kräutergarten"]]) { await auf("einstell", k); check("Seite " + k, new RegExp(t).test(await p.innerText("#layer")), (await p.innerText("#layer")).slice(0, 200)); await shot("seite-" + k); }
    for (const v of ["klar", "garten", "zeitung", "sanddorn"]) { await tipp('.vorlage[data-k="' + v + '"]'); check("Design " + v, await p.$eval('.vorlage[data-k="' + v + '"]', e => e.getAttribute("aria-pressed") === "true")); await shot("design-" + v); }
  } else check("Einstellungen offen", false);
  check("keine Fehler", !fehler.length, fehler); console.log("Stimme und Laden: " + ok + " bestanden, " + bad + " fehlgeschlagen");
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
