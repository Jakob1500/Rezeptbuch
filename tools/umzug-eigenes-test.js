// Umzug: Eigenes an den Rezepten (Bearbeitung, Foto, Portionen, Favorit, Haken, Einkaufsliste) muss das neue Lesen aller Rezepte überstehen (27.12.2026)
// node tools/umzug-eigenes-test.js <docs-ordner mit der heutigen echten App> [neuer docs-ordner]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const alt = path.resolve(process.argv[2]), neu = path.resolve(process.argv[3] || path.join(__dirname, "../docs")); let stand = "alt";
if ((fs.readFileSync(path.join(alt, "index.html"), "utf8").match(/APP_VERSION\s*=\s*"([^"]+)/) || [])[1] === (fs.readFileSync(path.join(neu, "index.html"), "utf8").match(/APP_VERSION\s*=\s*"([^"]+)/) || [])[1]) { console.log("Echte App hat schon diese Fassung – kein Umzug nötig"); process.exit(0); }
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.(json|webmanifest)$/.test(f) ? "application/json" : /\.svg$/.test(f) ? "image/svg+xml" : /\.jpg$/.test(f) ? "image/jpeg" : /\.png$/.test(f) ? "image/png" : "application/octet-stream";
const fehlt = new Set();
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]).replace(/^\/Rezeptbuch/, ""); if (p.endsWith("/")) p += "index.html"; let f = path.join(stand === "neu" ? neu : alt, p);
  fs.readFile(f, (e, d) => { if (e) { fehlt.add(stand + " " + p); s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(f)); s.setHeader("Cache-Control", "max-age=600"); s.end(d); }); }).listen(8863);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 500) : "")); } };
const SEITE = "http://127.0.0.1:8863/Rezeptbuch/";
const TEXTE = [["BBB1", "Apfelkuchen\nZutaten\nTeig:\n250 g Mehl\n125 g Butter\n80 g Zucker\n\nBelag:\n5 Äpfel\n2 EL Zucker\n1 TL Zimt\nZubereitung\n1. Mehl, Butter und Zucker verkneten.\n2. Äpfel schälen und auf den Teig legen.\n3. 45 Minuten bei 180 Grad backen."],
  ["BBB2", "Linsen-Curry\nFür 2 Portionen\nZutaten\n200 g rote Linsen\n1 Dose Kokosmilch\n1 Zwiebel\n2 EL Currypaste\nZubereitung\n1. Zwiebel anbraten.\n2. Alles 15 Minuten köcheln."],
  ["BBB3", "Reispfanne\nFür 2 Portionen\nZutaten:\n200 g Reis\n2 Eier\n1 Paprika\n2 EL Austernsauce\n1 TL Kräuter der Provence\nZubereitung:\n1. Reis kochen.\n2. Paprika anbraten.\n3. Reis und Eier dazugeben und 5 Minuten braten."]];
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "de-DE", timezoneId: "Europe/Berlin", acceptDownloads: true });
  await ctx.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
  const p = await ctx.newPage(), fehler = [], w = ms => p.waitForTimeout(ms); p.on("pageerror", e => fehler.push(stand + ": " + e)); p.on("console", m => { if (m.type() === "error" && !/404/.test(m.text())) fehler.push(stand + ": " + m.text()); });
  const akt = async (a, d) => { await p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]); await w(350); };
  const zu = () => p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  const alles = () => p.evaluate(() => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, st = d.transaction("kv").objectStore("kv"), out = {}; const k = st.openCursor(); k.onsuccess = () => { const c = k.result; if (c) { out[c.key] = typeof c.value === "string" ? JSON.parse(c.value) : c.value; c.continue(); } else { d.close(); r(out); } }; }; }));
  const FOTO = "data:image/jpeg;base64," + fs.readFileSync(path.join(neu, "bilder", fs.readdirSync(path.join(neu, "bilder")).find(f => /\.jpg$/.test(f)))).toString("base64").slice(0, 4000);
  // Ändern in Node, nicht in der Seite: ihr Schutz (CSP) verbietet dort zu Recht „new Function“
  const schreib = async (k, f) => { const alt = await p.evaluate(k => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, g = d.transaction("kv").objectStore("kv").get(k); g.onsuccess = () => { d.close(); r(g.result); }; }; }), k), t = typeof alt === "string", v = (t ? JSON.parse(alt) : alt) || {}; new Function("v", f)(v);
    await p.evaluate(([k, v]) => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, tx = d.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = () => { d.close(); r(); }; }; }), [k, t ? JSON.stringify(v) : v]); };
  const zutaten = e => e.recipe.ingredients.map(i => [i.qty, i.unit, i.name, i.group, !!i.weg].join("|"));
  await p.goto(SEITE); await w(2500); if ((await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]'))) await akt("einwilligung-ok"); await w(1000); await zu();
  for (const [id, t] of TEXTE) { await p.evaluate(([id, t]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + id + "/") + "&t=" + encodeURIComponent(t); }, [id, t]); await w(900); await zu(); }
  let A = await alles(); const ids = TEXTE.map(t => Object.keys(A.recipes).find(k => k.includes(t[0]))); check("Vorbereitung: 3 Rezepte in der alten App", ids.every(Boolean), Object.keys(A.recipes));
  // eigene Bearbeitung: Menge, neue Zutat, eigener Schritt
  await akt("edit", { id: ids[0] }); await p.fill("#edIng", (await p.inputValue("#edIng")).replace("250 g", "300 g") + "\n1 Prise Nelken"); await p.fill("#edSteps", (await p.inputValue("#edSteps")) + "\nOma nimmt immer Boskop."); await akt("edit-save", { id: ids[0] }); await w(600); await zu();
  await akt("fav", { id: ids[1] }); for (const id of [ids[1], ids[2]]) { await akt("open", { id }); const l = await p.$('[data-a="list"],[data-a="tolist"],[data-a="add-list"],[data-a="to-list"]'); if (l) await l.click(); await w(400); await zu(); }
  A = await alles(); const key = (n, r) => A.recipes[ids[n]].recipe.ingredients.find(i => r.test(i.name)).key;
  await akt("check", { k: key(1, /Linsen/) }); await zu(); const haken = [key(1, /Kokos/), key(2, /Paprika/), key(2, /Austern/)];
  await schreib("shopping", "v.done = v.done || {}; " + haken.map(k => "v.done[" + JSON.stringify(k) + "] = true;").join("") + " v.extra = [{ t: 'Spülmittel' }]; (v.list || []).forEach(function (x) { x.servings = 5; });");
  await schreib("fotos", "v[" + JSON.stringify(ids[1]) + "] = " + JSON.stringify(FOTO) + ";");
  await schreib("recipes", "v[" + JSON.stringify(ids[2]) + "].recipe.ingredients.forEach(function (i) { if (/Paprika/.test(i.name)) i.weg = true; });");
  await schreib("meta", "v.portionen = { " + JSON.stringify(ids[1]) + ": { n: 5, at: Date.now() } };");
  A = await alles(); const kernAlt = A.meta.kern;
  stand = "neu"; await p.goto("about:blank"); await p.goto(SEITE); await w(5000); const N = await alles();
  check("Alle Rezepte wurden neu gelesen (Kern " + kernAlt + " → " + N.meta.kern + ")", N.meta.kern && N.meta.kern === (await p.evaluate(() => window.RezeptKern && RezeptKern.VERSION).catch(() => null) || N.meta.kern));
  const z = zutaten(N.recipes[ids[0]]); check("Eigene Menge, eigene Zutat und eigener Schritt bleiben", z.length === 7 && /^300\|g/.test(z[0]) && z.some(x => /Nelken/.test(x)) && N.recipes[ids[0]].recipe.steps.includes("Oma nimmt immer Boskop."), [z, N.recipes[ids[0]].recipe.steps]);
  check("Zutaten und Mengen unverändert", ids.every(k => JSON.stringify(zutaten(A.recipes[k]).map(x => x.split("|").slice(0, 3))) === JSON.stringify(zutaten(N.recipes[k]).map(x => x.split("|").slice(0, 3)))), ids.map(k => [zutaten(A.recipes[k]), zutaten(N.recipes[k])]));
  check("Weggelassene Zutat bleibt weg", N.recipes[ids[2]].recipe.ingredients.some(i => /Paprika/.test(i.name) && i.weg), zutaten(N.recipes[ids[2]]));
  check("Favorit bleibt, Änderungsdatum unverändert", N.recipes[ids[1]].fav === true && ids.every(k => N.recipes[k].updatedAt === A.recipes[k].updatedAt), ids.map(k => [A.recipes[k].updatedAt, N.recipes[k].updatedAt]));
  check("Foto bleibt", (N.fotos || {})[ids[1]] === FOTO, Object.keys(N.fotos || {}));
  check("Gewählte Portionen bleiben", ((N.meta.portionen || {})[ids[1]] || {}).n === 5, N.meta.portionen);
  check("Einkaufsliste: Rezepte, Portionen und Eigenes bleiben", JSON.stringify(A.shopping.list) === JSON.stringify(N.shopping.list) && N.shopping.list.length === 2 && N.shopping.extra.length === 1, [A.shopping, N.shopping]);
  const alleKeys = {}; ids.forEach(k => N.recipes[k].recipe.ingredients.forEach(i => { alleKeys[i.key] = 1; }));
  check("Haken bleiben und passen noch zu ihrer Zutat", haken.every(k => N.shopping.done[k] && alleKeys[k]), [haken, N.shopping.done, Object.keys(alleKeys)]);
  check("Austernsauce ist nach dem Umzug nicht vegetarisch", !(N.recipes[ids[2]].recipe.diet || []).some(d => /^veg/.test(d)), [A.recipes[ids[2]].recipe.diet, N.recipes[ids[2]].recipe.diet]);
  check("Keine Skriptfehler", !fehler.length, fehler);
  console.log(ok + " bestanden, " + bad + " Fehler"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ Abbruch " + e.stack); process.exit(1); });
