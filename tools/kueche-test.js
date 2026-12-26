// Prüft Küchen-Rundgang, Quellen und „Zurücksetzen und füllen“ in der gebauten Test-App. Die Blogs werden nachgestellt (keine fremden Texte im Repo).
// Aufruf: node tools/kueche-test.js <ordner mit echter App, darin test/> [ordner für Bilder]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2]), aus = process.argv[3];
const typ = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2" };
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": typ[path.extname(f)] || "application/octet-stream" }); s.end(fs.readFileSync(f)); });
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; } else { bad++; console.log("✗ " + n + "  → " + JSON.stringify(i)); } };
(async () => {
  await new Promise(r => srv.listen(8797, r)); const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5, serviceWorkers: "block" }), p = await c.newPage(), fehler = [], weg = [];
  p.on("pageerror", e => fehler.push(String(e))); p.on("response", r => { if (r.status() === 404 && /kueche|blog/.test(r.url())) weg.push(r.url()); });
  let abrufe = 0, kaputt = false, laengste = 0;
  await c.route("**/wp-json/**", r => {
    if (kaputt) return r.abort(); abrufe++; const u = new URL(r.request().url()), ids = u.searchParams.get("include").split(","); laengste = Math.max(laengste, ids.length);
    const li = (a, e, n) => `<li class="wprm-recipe-ingredient"><span class="wprm-checkbox-container"><input type="checkbox"><label><span class="sr-only">▢ </span></label></span><span class="wprm-recipe-ingredient-amount">${a}</span> <span class="wprm-recipe-ingredient-unit">${e}</span> <span class="wprm-recipe-ingredient-name">${n}<sup>*</sup></span></li>`;
    r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(ids.map(i => ({ id: +i, link: u.origin + "/rezept-" + i + "/", title: { rendered: "Testgericht " + i }, content: { rendered: `<p>Text &lt;/script&gt;</p><div class="wprm-recipe-container"><h2 class="wprm-recipe-name">Testgericht ${i}</h2><span class="wprm-recipe-total_time-minutes">30<span class="sr-only"> Minuten</span></span><span class="wprm-recipe-servings">4</span><ul>${li("200", "g", "Mehl")}${li("1", "EL", "Olivenöl")}${li("2", "", "Zwiebeln")}</ul><div class="wprm-recipe-instruction-text">Teig in der Küchenmaschine kneten.</div><div class="wprm-recipe-instruction-text">Im Ofen 20 Minuten backen.</div></div>` } }))) });
  });
  const w = n => p.waitForTimeout(n), bild = async n => { if (aus) await p.screenshot({ path: path.join(aus, n + ".png") }); };
  const akt = (a, d) => p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  const zu = () => p.evaluate(() => { document.getElementById("layer").innerHTML = ""; document.getElementById("coach").innerHTML = ""; });
  const lies = k => p.evaluate(k => new Promise(r => { const o = indexedDB.open("rezeptbuch-test"); o.onsuccess = () => { const s = o.result.objectStoreNames[0], g = o.result.transaction(s).objectStore(s).get(k); g.onsuccess = () => { o.result.close(); r(g.result); }; }; }), k);
  const setze = (k, neu) => p.evaluate(([k, neu]) => new Promise(r => { const o = indexedDB.open("rezeptbuch-test"); o.onsuccess = () => { const s = o.result.objectStoreNames[0], t = o.result.transaction(s, "readwrite"), st = t.objectStore(s), g = st.get(k); g.onsuccess = () => st.put(Object.assign(g.result || {}, neu), k); t.oncomplete = () => { o.result.close(); r(); }; }; }), [k, neu]);
  const breit = () => p.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll("#layer *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest(".welt"); }).map(e => e.className).slice(0, 4); });
  await p.goto("http://127.0.0.1:8797/test/index.html"); await w(1200); if ((await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]'))) await p.click('#layer [data-a="einwilligung-ok"]'); await w(900); await zu();
  // 1. Alte Auswahl wird übernommen
  await setze("prefs", { geraete: ["Mixer oder Pürierstab", "Backblech", "Waffeleisen"], onboarded: true, erstbefragung: 3, designGefragt: true }); await p.reload(); await w(1500); await zu();
  check("Alte Auswahl übernommen", (await lies("prefs")).geraete.join() === "Pürierstab,Standmixer,Waffeleisen", (await lies("prefs")).geraete);
  // 2. Rundgang aus dem Profil
  await akt("profil"); await w(200); check("Profil zeigt „Deine Küche · 3 Geräte“", /Deine Küche · 3 Geräte/.test(await p.innerText("#layer"))); await p.click('[data-a="kueche-profil"]'); await w(500); await bild("k1-ueber");
  check("Küche geladen, Rundgang wählbar", /Was hast du in der Küche/.test(await p.innerText("#layer")) && await p.evaluate(() => { const i = document.querySelector(".welt img"); return i.complete && i.naturalWidth === 1800; }));
  check("Bereiche zeigen, wie viel gewählt ist", /Arbeitsplatte · 2/.test(await p.innerText("#layer")) && /Esstisch · 1/.test(await p.innerText("#layer")));
  const sicht = await p.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll(".punkt span")].map(e => { const r = e.getBoundingClientRect(); return [e.textContent, Math.round(r.left), Math.round(r.right), Math.round(r.height)]; }); }); check("Knöpfe mindestens 44 px hoch", sicht.every(x => x[3] >= 44), sicht);
  let zahl = 0; await p.click('[data-a="kueche-weiter"]');
  for (let i = 0; i < 6; i++) { await w(1150); await bild("k2-" + i); zahl += await p.$$eval("#layer .kg", l => l.length); check("Station " + (i + 1) + ": nichts ragt heraus", !(await breit()).length, await breit()); check("Station " + (i + 1) + ": alle Bilder da", await p.$$eval("#layer .kg img", l => l.every(x => x.complete && x.naturalWidth > 0))); if (i < 5) await p.click('[data-a="kueche-weiter"]'); }
  check("54 Geräte", zahl === 54, zahl);
  await p.fill("#kueche-q", "Tajine"); await p.press("#kueche-q", "Enter"); await p.fill("#kueche-q", "raclette"); await p.click('[data-a="kueche-eigen-add"]'); await w(300);
  let P = await lies("prefs"); check("Eigenes Gerät gespeichert, bekanntes erkannt", P.geraeteEigen.join() === "Tajine" && P.geraete.includes("Raclette"), P); await p.click('[data-a="kueche-fertig"]'); await w(300); await bild("k3-ende");
  check("Übersicht zählt 5 Geräte", /5 Geräte/.test(await p.innerText("#layer"))); await p.click('[data-a="kueche-schluss"]'); await w(300); check("Zurück im Profil", /Ich & Haushalt/.test(await p.innerText("#layer"))); await zu();
  // 3. Quellen
  await akt("info"); await w(300); const q = await p.evaluate(() => document.querySelector("#layer").textContent); ["Portionsplaner", "Konsummonitor", "Verbrauchsstichprobe 2013", "Verbrauchsstichprobe 2023", "YouGov", "3D-Bild", "Canva"].forEach(x => check("Quelle: " + x, q.includes(x))); await zu();
  // 4. Zurücksetzen: ohne Netz bleibt alles
  await setze("zuord", { testzutat: { art: "bls" } }); await setze("lernen", { testmarke: 7 }); await setze("prefs", { orte: { tofu: "frost" } }); await setze("meta", { produkte: { "4001": { name: "X" } } }); await setze("pantry", { mehl: { have: true, at: 1, g: 500, v: 0.1 }, reis: { have: true, at: 1, g: 500 } }); await p.reload(); await w(1500); await zu();
  const vorher = Object.keys(await lies("recipes")).length; kaputt = true; await akt("fuellen"); await w(150); await bild("f1-frage"); check("Rückfrage nennt, was bleibt", /Wird gelöscht[\s\S]*Bleibt/.test(await p.innerText("#layer"))); await p.click('[data-a="fuellen-los"]'); await p.waitForSelector("text=Keine Verbindung", { timeout: 60000 });
  check("Ohne Blogs wird nichts gelöscht", Object.keys(await lies("recipes")).length === vorher && (await lies("pantry")).reis.have);
  kaputt = false; await p.click('[data-a="fuellen-los"]'); await p.waitForNavigation({ timeout: 60000 }); await w(1800); await bild("f2-start");
  const R = Object.values(await lies("recipes")), je = {}; R.forEach(e => je[e.recipe.category] = (je[e.recipe.category] || 0) + 1);
  check("100 Rezepte, 10 je Kategorie", R.length === 100 && Object.keys(je).length === 10 && Object.values(je).every(n => n === 10), je);
  check("Rezept vollständig, mit Blog-Link, ohne Kästchen und Sternchen", R.every(e => e.recipe.ingredients.length === 3 && e.recipe.steps.length === 2 && e.recipe.source.blogUrl && e.recipe.servings === 4 && e.recipe.timeTotal === 30 && !/[▢*]/.test(JSON.stringify(e.recipe.ingredients))), R[0].recipe);
  check("Höchstens 12 Abrufe", abrufe <= 12 && laengste <= 12, [abrufe, laengste]);
  P = await lies("prefs"); const L = await lies("lernen"), M = await lies("meta"), V = await lies("pantry"), Z = await lies("zuord");
  check("Gelerntes bleibt", L.testmarke === 7 && Z.testzutat && M.produkte["4001"] && P.orte.tofu === "frost" && V.mehl.v === 0.1 && !V.mehl.have && !V.reis, [P.orte, M.produkte, V]); check("Gelerntes nicht mit Testrezepten vermischt", !(L.rezepte > 0), L.rezepte);
  check("Einrichtung beginnt neu", !P.onboarded && !P.geraete, P);
  check("Einführung startet neu", !!(await p.$("#layer .einfclip, #layer .einffilm"))); await p.click('[data-a="einf-ende"]'); await w(300); await p.click('[data-a="einwilligung-ok"]'); await w(500);
  // 5. Einrichten mit Rundgang
  await zu(); await akt("onboard"); await w(300); if (await p.$('[data-a="design-standard"]')) await p.click('[data-a="design-standard"]'); await w(400);
  for (let i = 0; i < 5; i++) { await p.click('#layer [data-a="ob-weiter"]'); await w(200); } await w(500); await bild("o1");
  check("Frage 6: Küche mit Vorauswahl", /Frage 6 von 7/.test(await p.innerText("#layer")) && /Arbeitsplatte · 2/.test(await p.innerText("#layer")) && /Herd · 1/.test(await p.innerText("#layer")), await p.innerText("#layer"));
  await p.click('[data-a="kueche-skip"]'); await w(300); check("Überspringen speichert keine Vorauswahl", /Was willst du nutzen/.test(await p.innerText("#layer")) && !((await lies("prefs")).geraete || []).length, (await lies("prefs")).geraete);
  await p.click('[data-a="ob-zurueck"]'); await w(300); await p.click('.punkt[data-i="1"] span'); await w(1200); await p.click('.kg[data-g="Backofen"]'); await w(400); P = await lies("prefs"); check("Vorauswahl abwählbar", P.geraete.join() === "Pürierstab,Handrührgerät", P.geraete);
  await p.click('[data-a="kueche-zurueck"]'); await w(300); await p.click('[data-a="kueche-weiter"]'); for (let i = 0; i < 5; i++) await p.click('[data-a="kueche-weiter"]'); await p.click('[data-a="kueche-fertig"]'); await p.click('[data-a="kueche-schluss"]'); await w(300); check("Danach geht es mit den Fragen weiter", /Was willst du nutzen/.test(await p.innerText("#layer")));
  await p.click('#layer [data-a="ob-weiter"]'); await w(200); await akt("onboard-save"); await w(500); await zu();
  // 6. Ersatz im Rezept
  await akt("open", { id: R[0].id }); await w(500); const t = await p.innerText("#app"); await bild("r1"); check("Rezept: „Statt Küchenmaschine: Handrührgerät“", /Statt Küchenmaschine: Handrührgerät/.test(t), t.slice(0, 600));
  // 7. schmal und dunkel
  await p.setViewportSize({ width: 340, height: 640 }); await p.emulateMedia({ colorScheme: "dark" }); await akt("kueche-profil"); await w(300); check("340 px: nichts ragt heraus", !(await breit()).length, await breit()); await bild("s1"); await p.click('.punkt[data-i="3"] span', { force: true }).catch(() => {}); await w(1200); check("340 px Bereich: nichts ragt heraus", !(await breit()).length, await breit()); await bild("s2");
  check("Keine Skriptfehler, keine fehlenden Dateien", !fehler.length && !weg.length, [fehler, weg]);
  await zu(); await akt("fuellen"); await w(200); await bild("f3-frage"); await Promise.all([p.waitForNavigation({ timeout: 20000 }), p.click('[data-a="fuellen-leer"]')]); await w(1800); await bild("f4-leer"); P = await lies("prefs");
  check("Leer starten: keine Rezepte, Einführung, Gelerntes bleibt", !Object.keys(await lies("recipes")).length && !!(await p.$("#layer .einfclip, #layer .einffilm")) && !P.testEinwilligung && (await lies("lernen")).testmarke === 7, P);
  console.log(ok + " bestanden, " + bad + " fehlgeschlagen"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("Abbruch: " + e.stack); process.exit(1); });
