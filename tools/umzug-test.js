// Umzug der echten App (25.12.2026): heutige Fassung füllen, neue Fassung darüber einspielen, alles muss noch da sein.
// node tools/umzug-test.js <docs-ordner mit der heutigen echten App> [neuer docs-ordner] [bildordner]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const alt = path.resolve(process.argv[2]), neu = path.resolve(process.argv[3] || path.join(__dirname, "../docs")), bilder = process.argv[4]; let stand = "alt";
if ((fs.readFileSync(path.join(alt, "index.html"), "utf8").match(/APP_VERSION\s*=\s*"([^"]+)/) || [])[1] === (fs.readFileSync(path.join(neu, "index.html"), "utf8").match(/APP_VERSION\s*=\s*"([^"]+)/) || [])[1]) { console.log("Echte App hat schon diese Fassung – kein Umzug nötig"); process.exit(0); }
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.(json|webmanifest)$/.test(f) ? "application/json" : /\.svg$/.test(f) ? "image/svg+xml" : /\.jpg$/.test(f) ? "image/jpeg" : /\.png$/.test(f) ? "image/png" : "application/octet-stream";
const fehlt = new Set();
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/Rezeptbuch/, ""); if (p.endsWith("/")) p += "index.html"; let f = path.join(stand === "neu" ? neu : alt, p);
  fs.readFile(f, (e, d) => { if (e) { fehlt.add(stand + " " + p); s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(f)); s.setHeader("Cache-Control", "max-age=600"); s.end(d); }); }).listen(8861);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 500) : "")); } };
const SEITE = "http://127.0.0.1:8861/Rezeptbuch/";
const TEXTE = [["AAA1", "Kichererbsen Curry\nFür 2 Portionen\nZutaten\n200 g Reis\n1 Dose Kichererbsen\n400 ml Kokosmilch\n1 Zwiebel\n2 EL Currypaste\nZubereitung\n1. Zwiebel anbraten.\n2. Alles 15 Minuten köcheln."],
  ["AAA2", "Creamy Tomato Pasta\nServes 2\nIngredients:\n200 g pasta\n1 onion\n2 cloves garlic\n400 g canned tomatoes\nInstructions:\n1. Cook the pasta.\n2. Fry the onion and garlic for 5 minutes.\n3. Add the tomatoes and simmer."],
  ["AAA3", "Protein-Pancakes\nFür 1 Portion\nZutaten:\n100 g Haferflocken\n1 Banane\n150 ml Haferdrink\n1 TL Backpulver\nZubereitung:\n1. Alles mixen.\n2. In der Pfanne ausbacken."]];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "de-DE", timezoneId: "Europe/Berlin", acceptDownloads: true });
  await ctx.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
  const p = await ctx.newPage(), fehler = [], w = ms => p.waitForTimeout(ms); p.on("pageerror", e => fehler.push(stand + ": " + e)); p.on("console", m => { if (m.type() === "error" && !/404/.test(m.text())) fehler.push(stand + ": " + m.text()); });
  const akt = async (a, d) => { await p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]); await w(350); };
  const zu = () => p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  const alles = () => p.evaluate(() => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, st = d.transaction("kv").objectStore("kv"), out = {}; const k = st.openCursor(); k.onsuccess = () => { const c = k.result; if (c) { out[c.key] = typeof c.value === "string" ? JSON.parse(c.value) : c.value; c.continue(); } else { d.close(); r(out); } }; }; }));
  await p.goto(SEITE); await w(2500); if ((await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]'))) await akt("einwilligung-ok"); await w(1000); await zu();
  for (const [id, t] of TEXTE) { await p.evaluate(([id, t]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + id + "/") + "&t=" + encodeURIComponent(t); }, [id, t]); await w(900); await zu(); }
  let A = await alles(); const ids = Object.keys(A.recipes).filter(k => !A.recipes[k].example); check("Vorbereitung: 3 eigene Rezepte in der heutigen App", ids.length === 3, Object.keys(A.recipes));
  await akt("fav", { id: ids[0] }); await akt("plan-tag", { id: ids[0], d: new Date(Date.now() + 864e5).toISOString().slice(0, 10) }); await zu();
  await akt("have", { k: "reis" }); await akt("have", { k: "zwiebel" }); await akt("pref-persons", { d: "1" }).catch(() => {}); await akt("pref-theme", { v: "hell" }).catch(() => {});
  await akt("open", { id: ids[1] }); const l = await p.$('[data-a="list"],[data-a="tolist"],[data-a="add-list"],[data-a="to-list"]'); if (l) await l.click(); await w(400); await zu();
  // Felder, die nur über Eingaben entstehen, im Format der heutigen App ergänzen
  await p.evaluate(() => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, tx = d.transaction("kv", "readwrite"), st = tx.objectStore("kv"); const g = st.get("prefs"); g.onsuccess = () => { const s = typeof g.result === "string", v = s ? JSON.parse(g.result) : g.result; Object.assign(v, { name: "Mia", ohne: ["Koriander"], diet: "vegetarisch", geraete: ["Mixer oder Pürierstab", "Backofen"], onboarded: true, erstbefragung: 99, einf: { personen: true, niveau: true, fremd: true }, persons: 3 }); st.put(s ? JSON.stringify(v) : v, "prefs"); };
    const h = st.get("shopping"); h.onsuccess = () => { const s = typeof h.result === "string", v = (s ? JSON.parse(h.result) : h.result) || { list: [], done: {} }; v.extra = [{ t: "Spülmittel" }]; st.put(s ? JSON.stringify(v) : v, "shopping"); }; tx.oncomplete = () => { d.close(); r(); }; }; }));
  await p.reload(); await w(2000); await zu(); await akt("rename", { id: ids[2] }); if (await p.$("#newtitle")) { await p.fill("#newtitle", "Mias Pfannkuchen"); await akt("rename-save", { id: ids[2] }); } await w(700);
  A = await alles(); console.log("  heutige App:", Object.keys(A.recipes).length, "Rezepte · Vorrat", Object.keys(A.pantry).join(","), "· Liste", JSON.stringify(A.shopping).slice(0, 160), "· Woche", JSON.stringify(A.plan));
  const v0 = await p.evaluate(() => (document.documentElement.innerHTML.match(/APP_VERSION = "([^"]+)/) || [])[1]);
  // ---- neue Fassung liegt auf dem Server, das iPhone öffnet die App einfach wieder
  stand = "neu"; await p.goto("about:blank"); await p.goto(SEITE); await w(4500);
  const v1 = await p.evaluate(() => (document.documentElement.innerHTML.match(/APP_VERSION = "([^"]+)/) || [])[1]); check("Neue Fassung ist beim nächsten Öffnen da (" + v0 + " → " + v1 + ")", v1 && v1 !== v0);
  if (bilder) await p.screenshot({ path: path.join(bilder, "umzug-1.png") }); console.log("  Erstes Fenster nach dem Umzug:", JSON.stringify((await p.innerText("#layer").catch(() => "")).slice(0, 160)));
  if ((await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]'))) { await akt("einwilligung-ok"); await w(2500); if (bilder) await p.screenshot({ path: path.join(bilder, "umzug-2.png") }); console.log("  Danach:", JSON.stringify((await p.innerText("#layer").catch(() => "")).slice(0, 160))); }
  const N = await alles();
  check("Alle Rezepte noch da", Object.keys(A.recipes).every(k => N.recipes[k]), Object.keys(A.recipes).filter(k => !N.recipes[k]));
  check("Favorit, eigener Titel und Datum bleiben", N.recipes[ids[0]].fav === true && N.recipes[ids[2]].userTitle === A.recipes[ids[2]].userTitle && ids.every(k => N.recipes[k].addedAt === A.recipes[k].addedAt), [N.recipes[ids[0]].fav, N.recipes[ids[2]].userTitle]);
  check("Zutaten jedes Rezepts vollständig", ids.every(k => { const n = x => (x.recipe.ingredients || []).length; return n(N.recipes[k]) >= n(A.recipes[k]); }), ids.map(k => [(A.recipes[k].recipe.ingredients || []).length, (N.recipes[k].recipe.ingredients || []).length]));
  const da = o => Object.keys(o).filter(k => o[k] && o[k].have !== false && o[k].have !== undefined ? o[k].have : o[k].st !== "leer"); check("Vorrat bleibt", da(A.pantry).length > 0 && da(A.pantry).every(k => N.pantry[k] && N.pantry[k].have !== false), [A.pantry, N.pantry]);
  check("Einkaufsliste bleibt (Rezepte und eigene Einträge)", JSON.stringify((A.shopping.list || []).map(x => x.id)) === JSON.stringify((N.shopping.list || []).map(x => x.id)) && (N.shopping.extra || []).some(x => x.t === "Spülmittel"), N.shopping);
  check("Wochenplan bleibt", JSON.stringify(A.plan) === JSON.stringify(N.plan) && Object.keys(N.plan).length > 0, [A.plan, N.plan]);
  check("Name, Personen, Ernährung, „ohne“ bleiben", ["name", "persons", "diet", "ohne"].every(k => JSON.stringify(A.prefs[k]) === JSON.stringify(N.prefs[k])), N.prefs);
  check("Kompass: Nährwert-Wahl bleibt, ohne Wahl wird nichts gemerkt", N.prefs.nutrition === A.prefs.nutrition && !N.prefs.kompass && !((N.kompass || {}).l || []).length, [A.prefs.nutrition, N.prefs.kompass, N.kompass]);
  check("Geräte umgestellt", (N.prefs.geraete || []).includes("Backofen") && !(N.prefs.geraete || []).includes("Mixer oder Pürierstab"), N.prefs.geraete);
  check("Profilnummer und Gelerntes bleiben", A.konto.id === N.konto.id && (N.lernen.titel || []).length >= (A.lernen.titel || []).length, [A.konto, N.konto]);
  const bon = await p.evaluate(() => document.body.innerText.includes("TESTVERSION")); check("Kein Test-Hinweis in der echten App", !bon);
  await zu(); await akt("settings"); const set = await p.innerText("#layer"); check("Keine Test-Werkzeuge in den Einstellungen", !/Testprotokoll|Von vorn beginnen|Vorrats-Check jetzt/.test(set), set.slice(0, 300)); await zu();
  for (const t of ["rezepte", "kategorien", "einkauf", "vorrat"]) { await p.evaluate(t => (t === "kategorien" ? document.querySelector('[data-a="home-suche"]') : document.querySelector('.tabbar [data-t="' + t + '"]')).click(), t); await w(300); if (bilder) { await zu(); await p.screenshot({ path: path.join(bilder, "umzug-" + t + ".png") }); } }
  // ohne Internet
  await w(1500); await ctx.setOffline(true); await p.reload().catch(() => {}); await w(2000); check("Startet danach ohne Internet", /Rezepte/.test(await p.innerText("body").catch(() => ""))); await ctx.setOffline(false);
  // ---- Rückweg: neue Daten, alte App wieder eingespielt
  stand = "alt"; await p.goto("about:blank"); await p.goto(SEITE); await w(4000); const vz = await p.evaluate(() => (document.documentElement.innerHTML.match(/APP_VERSION = "([^"]+)/) || [])[1]), Z = await alles();
  check("Rückweg: alte Fassung startet mit den neuen Daten (" + vz + ")", vz === v0 && Object.keys(A.recipes).every(k => Z.recipes[k]) && /Rezepte/.test(await p.innerText("#app")), vz);
  check("Keine Skriptfehler", !fehler.length, fehler); const f = [...fehlt].filter(x => /^neu/.test(x)); check("Keine fehlenden Dateien in der neuen Fassung", !f.length, f);
  // ---- Sicherung der heutigen App in einer frischen neuen App laden
  stand = "neu"; const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "de-DE" }), q = await c2.newPage(); await q.goto(SEITE); await q.waitForTimeout(2500);
  const sicher = JSON.stringify({ app: "rezeptbuch", version: 1, erstellt: new Date().toISOString(), konto: { id: A.konto.id, erstellt: A.konto.erstellt }, recipes: A.recipes, pantry: A.pantry, shopping: A.shopping, follow: A.follow || {}, zuord: A.zuord || {}, lernen: A.lernen, prefs: A.prefs, plan: A.plan, listen: A.listen || {}, fotos: A.fotos || {}, portionen: { [ids[0]]: { n: 5, at: 1 }, [ids[1]]: { n: "9<b>" }, fremd: { n: 3 } } });
  await q.evaluate(() => { const x = document.createElement("button"); x.dataset.a = "einstell"; x.dataset.k = "daten"; document.body.appendChild(x); x.click(); x.remove(); }); await q.waitForTimeout(500);
  const inp = await q.$('#restorefile'); if (inp) { await inp.setInputFiles({ name: "Kombuese-Sicherung.json", mimeType: "application/json", buffer: Buffer.from(sicher) }); await q.waitForTimeout(2500);
    const R = await q.evaluate(() => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const st = o.result.transaction("kv").objectStore("kv"), out = {}, k = st.openCursor(); k.onsuccess = () => { const c = k.result; if (c) { out[c.key] = typeof c.value === "string" ? JSON.parse(c.value) : c.value; c.continue(); } else r(out); }; }; }));
    check("Sicherung: Rezepte, Vorrat, Woche kommen an", ids.every(k => R.recipes[k]) && Object.keys(A.pantry).every(k => R.pantry[k]) && JSON.stringify(R.plan) === JSON.stringify(A.plan));
    check("Beantwortete Einführungsfragen kommen mit, Unbekanntes nicht", JSON.stringify(R.prefs.einf) === '{"personen":true,"niveau":true}', R.prefs.einf); check("Sicherung auf neuem iPhone: Name, Personen, Ernährung, Geräte kommen an", R.prefs.name === "Mia" && R.prefs.persons === 3 && R.prefs.diet === "vegetarisch" && (R.prefs.geraete || []).includes("Backofen"), R.prefs);
    check("Sicherung auf neuem iPhone: Rezepte auf der Einkaufsliste kommen an", (R.shopping.list || []).length === (A.shopping.list || []).length, R.shopping); check("Sicherung: gewählte Portionen kommen an, Unbrauchbares nicht", JSON.stringify(Object.keys((R.meta || {}).portionen || {})) === JSON.stringify([ids[0]]) && R.meta.portionen[ids[0]].n === 5, (R.meta || {}).portionen); check("Sicherung: gelernte Titel kommen an", (R.lernen.titel || []).length >= (A.lernen.titel || []).length, [R.lernen.titel, A.lernen.titel]);
  } else check("Sicherung: Feld zum Laden gefunden", false);
  console.log(ok + " bestanden, " + bad + " Fehler"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
