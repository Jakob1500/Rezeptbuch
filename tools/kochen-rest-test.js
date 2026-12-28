// Prüfrunde 3 (27.12.2026): Kochstand bei zwei Rezepten, „Rückgängig“ nach „Fertig gekocht“, feste Portionen über Mitternacht, eigener Eintrag im Wagen.  Aufruf: node tools/kochen-rest-test.js docs
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || path.join(__dirname, "../docs"));
const typ = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2" };
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 500) : "")); } };
const REIS = "Reispfanne A\n\nFür 4 Portionen\n\nZutaten\n400 g Reis\n2 Zwiebeln\n3 EL Olivenöl\n1 Dose Kichererbsen\n500 ml Gemüsebrühe\n2 Knoblauchzehen\n300 g Möhren\n1 Bund Petersilie (optional)\n\nZubereitung\n1. Zwiebeln und Knoblauch im Olivenöl 5 Minuten anbraten.\n2. Reis, Brühe und Möhren zugeben und 20 Minuten köcheln.\n3. Kichererbsen unterheben und servieren.";
const KART = "Kartoffeltopf B\n\nFür 2 Portionen\n\nZutaten\n1 kg Kartoffeln\n200 g Tofu\n2-3 Möhren\n1 Zehe Knoblauch\n0,5 l Milch\n250 ml Milch\n\nZubereitung\n1. Kartoffeln und Möhren 25 Minuten kochen.\n2. Tofu, Knoblauch und Milch dazu.";
(async () => {
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(root + p, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("content-type", typ[path.extname(p)] || "application/octet-stream"); s.end(d); }); });
  await new Promise(r => srv.listen(8990, r));
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", timezoneId: "Europe/Berlin", locale: "de-DE" }), fehler = [];
  await c.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await c.newPage(), w = ms => p.waitForTimeout(ms); p.setDefaultTimeout(6000); p.on("pageerror", e => fehler.push(String(e)));
  const zu = () => p.evaluate(() => ["layer", "coach", "tipp"].forEach(i => { const e = document.getElementById(i); if (e) e.innerHTML = ""; }));
  const akt = async (a, d, ms = 250) => { await p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]); await w(ms); };
  const db = k => p.evaluate(k => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => { d.close(); r(q.result); }; }; }), k);
  const put = async (k, f) => { const v = await db(k) || {}; f(v); await p.evaluate(([k, v]) => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = () => { d.close(); r(); }; }; }), [k, v]); };
  const start = async () => { await p.goto("about:blank"); await p.goto("http://127.0.0.1:8990/index.html"); await w(1000); };
  // Neustart, wie wenn iOS die App im Hintergrund beendet; aendern(meta) stellt die Uhr des Gespeicherten
  const neustart = async aendern => { await w(500); await p.goto("http://127.0.0.1:8990/bilder/"); if (aendern) await put("meta", aendern); await start(); await zu(); };
  const rezept = async (id, x) => { await zu(); await p.evaluate(([id, x]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + id + "/") + "&t=" + encodeURIComponent(x); }, [id, x]); await w(1100); await zu(); const r = await db("recipes"); return Object.keys(r).find(k => (r[k].recipe.source.url || "").includes("/" + id + "/")); };
  const auf = async id => { await akt("open", { id }); await zu(); }, port = () => p.innerText(".stepper output"), tab = async t => { await zu(); await akt("tab", { t }); await zu(); };
  const zeilen = async () => { await tab("einkauf"); return p.evaluate(() => [...document.querySelectorAll('#app .row [data-a="done"]')].map(x => { const r = x.closest(".row"); return { t: r.querySelector(".title").textContent, sub: r.querySelector(".sub").textContent, done: r.classList.contains("done"), k: x.dataset.k }; })); };
  const banner = async () => { await tab("rezepte"); return p.evaluate(() => (document.querySelector(".banner.koch") || {}).innerText || ""); }, toast = () => p.evaluate(() => [...document.querySelectorAll(".toast")].map(x => x.textContent).join("|"));
  const rueck = async () => { await p.evaluate(() => { const x = document.querySelector(".toast.mitknopf button"); if (x) x.click(); }); await w(500); };

  await start(); if (await require("./einfuehrung-weg")(p, true), await p.$('#layer [data-a="einwilligung-ok"]')) await akt("einwilligung-ok", {}, 500);
  let A = await rezept("KA", REIS), B = await rezept("KB", KART);

  const schritt = () => p.innerText(".stepno"), body = async () => (await p.innerText(".cook .body")).replace(/\s+/g, " ");
  // ---- Nur geöffnet verdrängt nichts, was schon weiter ist
  await akt("cook", { id: B }, 500); await p.click('[data-a="cook-next"]'); await neustart(); check("Kartoffeltopf B wartet", /Kartoffeltopf B/.test(await banner()));
  await akt("cook", { id: A }, 500); check("A steht bei der Vorbereitung", /Vorbereitung/.test(await schritt()), await schritt()); await p.click('[data-a="cook-close"]'); await w(500); let t = await banner(); check("A nur geöffnet und geschlossen: B wartet weiter", /Kartoffeltopf B Schritt 1/.test(t.replace(/\s+/g, " ")), t);
  await akt("cook", { id: A }, 500); await neustart(); t = await banner(); check("A nur geöffnet, App beendet: B wartet weiter", /Kartoffeltopf B/.test(t), t);
  await akt("cook", { id: A }, 500); await p.click('[data-a="cook-next"]'); await neustart(); t = await banner(); check("A wirklich begonnen: A wartet", /Reispfanne A/.test(t), t);
  await akt("cook", { id: B }, 500); await akt("timer-start", { min: "20", t: "20 Min. · Schritt 1" }); await neustart(); t = await banner(); check("Timer gestartet zählt als begonnen", /Kartoffeltopf B/.test(t), t); await akt("koch-weg"); await akt("stimme-befehl", { k: "timer-weg" });

  // ---- Rückgängig nach „Fertig gekocht“
  const bisEnde = async () => { for (let i = 0; i < 8 && await p.$('[data-a="cook-next"]'); i++) { await p.click('[data-a="cook-next"]'); await w(120); } await w(600); };
  await akt("cook", { id: A }, 500); await bisEnde(); await p.click('[data-a="cook-done"]'); await w(900); check("Fertig: kein Stand mehr", !(await db("meta")).kochen); await rueck(); t = await banner(); check("„Rückgängig“ holt Weiterkochen zurück", /Reispfanne A Schritt 3 von 3/.test(t.replace(/\s+/g, " ")) && !(await db("recipes"))[A].cooked && !!(await db("meta")).kochen, t);
  await p.click('[data-a="koch-weiter"]'); await w(500); check("… und es geht weiter", /Schritt 3 von 3/.test(await schritt())); await p.click('[data-a="cook-close"]'); await w(400);

  // ---- Wer isst mit: über Mitternacht springt nichts
  const nacht = new Date(); nacht.setHours(23, 50, 0, 0); await p.clock.setSystemTime(nacht); await put("prefs", v => { v.persons = 2; v.kinder = [{ s: "schul", seit: "2026-01" }, { s: "schul", seit: "2026-01" }]; v.kindAus = true; }); await put("meta", v => { v.timer = []; }); /* Rest von oben: Timer verfallen nach 12 Stunden, mittags fiele das genau in diesen Sprung */ await start(); await zu();
  await akt("kind-esser", { id: A, d: "", w: "gross", wo: "" }); await zu(); await akt("cook", { id: A }, 500); if (await p.$(".kpwarn")) await p.click("#layer .btn.accent"); await w(300); const vor = await body(), st = (await db("meta")).kochen.serv; check("Ohne Kinder: 2 Portionen", st === 2 && /für 2 Portionen/.test(vor), [st, vor.slice(0, 300)]);
  const morgen = new Date(+nacht + 30 * 6e4); await p.clock.setSystemTime(morgen); await p.click('[data-a="cook-next"]'); await p.click('[data-a="cook-prev"]'); await w(200); check("Nach Mitternacht gleiche Mengen", (await body()) === vor, (await body()).slice(0, 300));
  await p.click('[data-a="cook-next"]'); await w(500); await p.goto("http://127.0.0.1:8990/bilder/"); await start(); await zu(); await tab("rezepte"); await p.click('[data-a="koch-weiter"]'); await w(500); await p.click('[data-a="cook-prev"]'); await w(200); check("… auch nach einem Neustart", (await body()) === vor, (await body()).slice(0, 300));
  await p.click('[data-a="cook-next"]'); await w(400); await neustart(); await auf(A); const p1 = parseFloat((await port()).replace(",", ".")); await p.click('#app [data-a="serv"][data-d="1"]'); await tab("rezepte"); await p.click('[data-a="koch-weiter"]'); await w(500); await p.click('[data-a="cook-prev"]'); await w(200); check("Portionen am Rezept geändert: gilt beim Weiterkochen", new RegExp("für " + String(Math.floor(p1 + 1)).replace(".", ",") + " Portionen").test(await body()), [p1, (await body()).slice(0, 200)]); await p.click('[data-a="cook-close"]');

  // ---- Eigener Eintrag, der schon im Wagen liegt
  await put("prefs", v => { delete v.kinder; }); await start(); await zu(); await akt("clear-list"); await zu();
  const eigen = async x => { await tab("einkauf"); await p.evaluate(() => document.querySelectorAll(".toast").forEach(x => x.remove())); await p.fill("#extra-q", x); await akt("extra-add"); }, g = async () => ((await db("pantry")).quinoa || {}).g || 0;
  await eigen("500 g Quinoa"); await eigen("500 g quinoa"); check("Doppelt eingetippt: Meldung, eine Zeile", /steht schon auf der Liste/.test(await toast()) && (await zeilen()).length === 1, await toast());
  const vorher = await g(); await akt("done", { k: "x:500 g Quinoa" }); const mit = await g(); check("Abgehakt: im Vorrat", mit > vorher && (await zeilen())[0].done, [vorher, mit]);
  await eigen("500 g Quinoa"); let z = await zeilen(); check("Nochmal eingetippt: wieder offen, mit Meldung", z.length === 1 && !z[0].done && /wieder offen/.test(await toast()), [z, await toast()]); await w(300); check("… Vorrat wie vor dem Haken", (await g()) === vorher, await g());
  await akt("done", { k: "x:500 g Quinoa" }); await w(300); check("… und nur einmal gebucht", (await g()) === mit, await g());
  const bild = async () => JSON.stringify([await db("shopping"), await db("pantry")]), b1 = await bild(); await akt("extra-weg", { t: "500 g Quinoa" }); await w(300); check("Per X gelöscht: Vorrat bleibt", !(await zeilen()).length && (await g()) === mit); await rueck(); check("„Rückgängig“ stellt alles wieder her", (await bild()) === b1 && (await zeilen())[0].done, [b1, await bild()]);
  await akt("done", { k: "x:500 g Quinoa" }); await w(300); check("Danach Haken weg: Vorrat wie am Anfang", (await g()) === vorher, await g());

  // ---- Vorrat: eine Packung Reis im Rezept zählt wie eine Packung im Vorrat
  const C = await rezept("KC", "Packungsreis C\n\nFür 2 Portionen\n\nZutaten\n1 Packung Reis\n1 Netz Zwiebeln\n1 Päckchen Backpulver\n\nZubereitung\n1. Reis und Zwiebeln 20 Minuten kochen."); await tab("vorrat"); await p.fill("#vorrat-q", "2 kg Reis"); await akt("vorrat-add"); await zu(); const r0 = (await db("pantry")).reis.g; await akt("mark-cooked", { id: C }, 1000); const r1 = (await db("pantry")).reis.g; check("„1 Packung Reis“ gekocht: 1 kg weg", Math.abs(r0 - r1 - 1000) < 30, [r0, r1]);
  check("Keine Skriptfehler", !fehler.length, fehler); console.log(ok + " bestanden, " + bad + " Fehler"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ Abbruch " + e.stack); process.exit(1); });
