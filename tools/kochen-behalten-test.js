// Portionen, Kochschritt und Timer überstehen einen Neustart; Liste und Rezept zählen gleich; „Rückgängig“ holt alles zurück.  Aufruf: node tools/kochen-behalten-test.js docs
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || path.join(__dirname, "../docs"));
const typ = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2" };
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 500) : "")); } };
const REIS = "Reispfanne A\n\nFür 4 Portionen\n\nZutaten\n400 g Reis\n2 Zwiebeln\n3 EL Olivenöl\n1 Dose Kichererbsen\n500 ml Gemüsebrühe\n2 Knoblauchzehen\n300 g Möhren\n1 Bund Petersilie (optional)\n\nZubereitung\n1. Zwiebeln und Knoblauch im Olivenöl 5 Minuten anbraten.\n2. Reis, Brühe und Möhren zugeben und 20 Minuten köcheln.\n3. Kichererbsen unterheben und servieren.";
const KART = "Kartoffeltopf B\n\nFür 2 Portionen\n\nZutaten\n1 kg Kartoffeln\n200 g Tofu\n2-3 Möhren\n1 Zehe Knoblauch\n0,5 l Milch\n250 ml Milch\n\nZubereitung\n1. Kartoffeln und Möhren 25 Minuten kochen.\n2. Tofu, Knoblauch und Milch dazu.";
(async () => {
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(root + p, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("content-type", typ[path.extname(p)] || "application/octet-stream"); s.end(d); }); });
  await new Promise(r => srv.listen(8946, r));
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", timezoneId: "Europe/Berlin", locale: "de-DE" }), fehler = [];
  await c.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await c.newPage(), w = ms => p.waitForTimeout(ms); p.setDefaultTimeout(6000); p.on("pageerror", e => fehler.push(String(e)));
  const zu = () => p.evaluate(() => ["layer", "coach", "tipp"].forEach(i => { const e = document.getElementById(i); if (e) e.innerHTML = ""; }));
  const akt = async (a, d, ms = 250) => { await p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]); await w(ms); };
  const db = k => p.evaluate(k => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => { d.close(); r(q.result); }; }; }), k);
  const put = async (k, f) => { const v = await db(k) || {}; f(v); await p.evaluate(([k, v]) => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = () => { d.close(); r(); }; }; }), [k, v]); };
  const start = async () => { await p.goto("about:blank"); await p.goto("http://127.0.0.1:8946/index.html"); await w(1000); };
  // Neustart, wie wenn iOS die App im Hintergrund beendet; aendern(meta) stellt die Uhr des Gespeicherten
  const neustart = async aendern => { await w(500); await p.goto("http://127.0.0.1:8946/bilder/"); if (aendern) await put("meta", aendern); await start(); await zu(); };
  const rezept = async (id, x) => { await zu(); await p.evaluate(([id, x]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + id + "/") + "&t=" + encodeURIComponent(x); }, [id, x]); await w(1100); await zu(); const r = await db("recipes"); return Object.keys(r).find(k => (r[k].recipe.source.url || "").includes("/" + id + "/")); };
  const auf = async id => { await akt("open", { id }); await zu(); }, port = () => p.innerText(".stepper output"), tab = async t => { await zu(); await akt("tab", { t }); await zu(); };
  const zeilen = async () => { await tab("einkauf"); return p.evaluate(() => [...document.querySelectorAll('#app .row [data-a="done"]')].map(x => { const r = x.closest(".row"); return { t: r.querySelector(".title").textContent, sub: r.querySelector(".sub").textContent, done: r.classList.contains("done"), k: x.dataset.k }; })); };
  const banner = async () => { await tab("rezepte"); return p.evaluate(() => (document.querySelector(".banner.koch") || {}).innerText || ""); }, toast = () => p.evaluate(() => [...document.querySelectorAll(".toast")].map(x => x.textContent).join("|"));
  const rueck = async () => { await p.evaluate(() => { const x = document.querySelector(".toast.mitknopf button"); if (x) x.click(); }); await w(500); };

  await start(); if (await require("./einfuehrung-weg")(p, true), await p.$('#layer [data-a="einwilligung-ok"]')) await akt("einwilligung-ok", {}, 500);
  const A = await rezept("KA", REIS), B = await rezept("KB", KART);

  // ---- Portionen
  await auf(A); for (let i = 0; i < 4; i++) await p.click('#app [data-a="serv"][data-d="1"]'); check("Sechs Portionen gewählt", /^6 /.test(await port()), await port());
  await akt("to-list", { id: A }); await neustart(); await auf(A); check("Nach Neustart noch sechs Portionen", /^6 /.test(await port()), await port());
  await akt("plan-einkauf"); check("Einkaufsliste rechnet mit sechs", (await db("shopping")).list[0].servings === 6);
  await neustart(m => { m.portionen[A].at -= 9 * 864e5; }); await auf(A); check("Auf der Liste: bleibt auch nach Tagen", /^6 /.test(await port()));
  await akt("unlist", { id: A }); await auf(A); check("Von der Liste genommen: wieder Haushalt", /^2 /.test(await port()), await port()); await rueck(); await auf(A); check("… und „Rückgängig“ holt die Wahl zurück", /^6 /.test(await port()), await port());
  await akt("unlist", { id: A }); await auf(A); await p.click('#app [data-a="serv"][data-d="1"]'); await neustart(m => { m.portionen[A].at -= 2 * 864e5; }); await auf(A); check("Nur angesehen: nach einem Tag vergessen", /^2 /.test(await port()), await port());
  await neustart(m => { m.portionen = { [A]: { n: "9<b>", at: 1 }, [B]: { n: 4, at: Date.now() }, weg: { n: 3, at: Date.now() }, x: 5 }; }); await auf(B); const pB = await port(); await auf(A); await p.click('#app [data-a="serv"][data-d="1"]'); await w(500); const pm = (await db("meta")).portionen; check("Kaputte und fremde Einträge fallen weg", /^4 /.test(pB) && pm[A].n === 3 && Object.keys(pm).length === 2, [pB, pm]);
  await akt("delete", { id: B, ok: "1" }); await w(400); check("Rezept gelöscht: Portionen auch", !((await db("meta")).portionen || {})[B]); await rueck(); await akt("clear-list");

  // ---- Kochmodus
  const schritt = () => p.innerText(".stepno");
  await akt("cook", { id: A }, 600); await p.click('[data-a="cook-next"]'); await w(200); const s1 = await schritt(); await p.click('[data-a="timer-start"]'); await w(200);
  check("Timer nennt den Schritt, der dasteht", /Schritt 1 von 3/.test(s1) && /Schritt 1$/m.test(await p.innerText("#timers .small")), [s1, await p.innerText("#timers")]);
  await p.click('[data-a="cook-next"]'); await w(200); await p.click('[data-a="timer-start"]'); await neustart(); let t = await banner();
  check("Nach Neustart: leises Angebot, kein Fenster", /Reispfanne A Schritt 2 von 3/.test(t.replace(/\s+/g, " ")) && /läuft bis \d\d:\d\d/.test(t) && !(await p.$("#layer > *")), t);
  await p.click('[data-a="koch-weiter"]'); await w(600); check("Weiterkochen: gleicher Schritt, beide Timer laufen", /Schritt 2 von 3/.test(await schritt()) && (await p.$$("#timers .timer")).length === 2, [await schritt(), await p.innerText("#timers")]);
  await neustart(m => { m.timer[0].end = Date.now() - 23 * 6e4; }); t = await banner(); check("Abgelaufener Timer wird mit Uhrzeit gemeldet", /5 Min\. · Schritt 1 war um \d\d:\d\d fertig/.test(t), t);
  await p.click('[data-a="koch-weiter"]'); await w(500); check("… im Kochmodus auch", /Fertig um \d\d:\d\d/.test(await p.innerText("#timers")), await p.innerText("#timers"));
  await neustart(m => { m.kochen.at -= 13 * 36e5; m.timer.forEach(x => { x.end -= 13 * 36e5; }); }); t = await banner(); check("Nach zwölf Stunden kein Angebot mehr", !t && !(await db("meta")).kochen, t);
  await akt("cook", { id: A }, 500); await p.click('[data-a="cook-next"]'); await neustart(); check("Angebot lässt sich wegtippen", !!(await banner()) && (await p.click('[data-a="koch-weg"]'), await w(500), !(await banner())) && !(await db("meta")).kochen);
  await akt("cook", { id: A }, 500); await p.click('[data-a="cook-next"]'); await p.click('[data-a="cook-close"]'); await w(500); await neustart(); check("Selbst beendet: kein Angebot", !(await banner()));
  await neustart(m => { m.kochen = { id: "__proto__", step: 1, start: 1, at: Date.now() }; m.timer = [{ end: "x" }, 7, { end: Date.now() + 6e4, text: "<img src=x onerror=window.__x=1>" }]; }); await akt("cook", { id: A }, 500); check("Kaputter Stand stört den Start nicht", !!(await p.$(".cook")) && !(await p.evaluate(() => window.__x)));
  await akt("stimme-befehl", { k: "timer-weg" }); await p.click('[data-a="cook-next"]'); await p.click('[data-a="cook-next"]'); await w(200);
  await p.dblclick('[data-a="cook-next"]', { delay: 20 }); await w(300); check("Doppeltipp auf „Weiter“ kocht nicht fertig", /Schritt 3 von 3/.test(await schritt()) && !(await db("recipes"))[A].cooked, await schritt());
  await w(400); await p.click('[data-a="cook-done"]'); await w(900); check("Danach geht „Fertig gekocht“", (await db("recipes"))[A].cooked === 1 && !(await p.$(".cook"))); await rueck(); await zu();

  // ---- Rückgängig nach „Gekocht“
  await tab("vorrat"); for (const x of ["500 g Reis", "3 Zwiebeln", "1 kg Möhren"]) { await p.fill("#vorrat-q", x); await akt("vorrat-add"); }
  const heute = await p.evaluate(() => new Date().toLocaleDateString("sv")); await akt("plan-tag", { id: A, d: heute }); await zu(); await akt("kp-stufe", { v: "ausgewogen" }); await zu(); await w(400);
  const bild = async () => { const r = (await db("recipes"))[A], m = await db("meta"), v = await db("pantry"); return JSON.stringify([r.cooked || 0, r.lastCooked || 0, (r.zeiten || []).length, m.planOk || {}, m.tipp || null, (m.verschoben || []).length, (await db("kompass")).l.length, Object.keys(v).sort().map(k => k + v[k].g)]); };
  const vor = await bild(); await akt("mark-cooked", { id: A }, 1000); const nach = await bild(); await rueck(); check("„Rückgängig“ nach „Gekocht“ holt alles zurück", nach !== vor && (await bild()) === vor, [vor, nach, await bild()]);
  await zu(); await akt("mark-cooked", { id: A }, 1000); check("… und danach geht „Gekocht“ wieder", (await bild()).slice(0, 2) === nach.slice(0, 2) && !/schon eingetragen/.test(await toast()), await toast()); await rueck(); await zu();
  /*LISTE*/
  check("Keine Skriptfehler", !fehler.length, fehler); console.log(ok + " bestanden, " + bad + " Fehler"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ Abbruch " + e.stack); process.exit(1); });
