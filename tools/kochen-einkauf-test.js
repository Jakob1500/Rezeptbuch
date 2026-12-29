// Hektischer Alltag: Mengen von Hand nachgerechnet, Haken und Vorrat, Kochen über Nacht, „Gekocht“ zurücksetzen.  Aufruf: node tools/kochen-einkauf-test.js docs
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || path.join(__dirname, "../docs"));
const typ = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2" };
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 500) : "")); } };
const REIS = "Reispfanne A\n\nFür 4 Portionen\n\nZutaten\n400 g Reis\n2 Zwiebeln\n3 EL Olivenöl\n500 ml Gemüsebrühe\n1 Knolle Knoblauch\n2-3 Stangen Zitronengras\n1 Packung Gnocchi\n\nZubereitung\n1. Zwiebeln und Knoblauch im Olivenöl 5 Minuten anbraten.\n2. Reis, Brühe, Gnocchi und Zitronengras zugeben und 20 Minuten köcheln.\n3. Servieren.";
const KART = "Kartoffeltopf B\n\nFür 2 Portionen\n\nZutaten\n1 kg Kartoffeln\n200 g Reis\n1 Zwiebel\n2 Knoblauchzehen\n500 g Gnocchi\n0,5 l Milch\n250 ml Milch\n50 ml Olivenöl\n\nZubereitung\n1. Kartoffeln und Reis 25 Minuten kochen.\n2. Zwiebel, Knoblauch, Gnocchi, Olivenöl und Milch dazu.";
(async () => {
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(root + p, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("content-type", typ[path.extname(p)] || "application/octet-stream"); s.end(d); }); });
  await new Promise(r => srv.listen(8950, r));
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", timezoneId: "Europe/Berlin", locale: "de-DE" }), fehler = [];
  await c.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
  const p = await c.newPage(), w = ms => p.waitForTimeout(ms); p.setDefaultTimeout(6000); p.on("pageerror", e => fehler.push(String(e)));
  const zu = () => p.evaluate(() => ["layer", "coach", "tipp"].forEach(i => { const e = document.getElementById(i); if (e) e.innerHTML = ""; }));
  const akt = async (a, d, ms = 250) => { await p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]); await w(ms); };
  const db = k => p.evaluate(k => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => { d.close(); r(q.result); }; }; }), k);
  const put = async (k, f) => { const v = await db(k) || {}; f(v); await p.evaluate(([k, v]) => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = () => { d.close(); r(); }; }; }), [k, v]); };
  const start = async () => { await p.goto("about:blank"); await p.goto("http://127.0.0.1:8950/index.html"); await w(1000); };
  // Neustart, wie wenn iOS die App im Hintergrund beendet; aendern(meta) stellt die Uhr des Gespeicherten
  const neustart = async aendern => { await w(500); await p.goto("http://127.0.0.1:8950/bilder/"); if (aendern) await put("meta", aendern); await start(); await zu(); };
  const rezept = async (id, x) => { await zu(); await p.evaluate(([id, x]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + id + "/") + "&t=" + encodeURIComponent(x); }, [id, x]); await w(1100); await zu(); const r = await db("recipes"); return Object.keys(r).find(k => (r[k].recipe.source.url || "").includes("/" + id + "/")); };
  const auf = async id => { await akt("open", { id }); await zu(); }, port = () => p.innerText(".stepper output"), tab = async t => { await zu(); await akt("tab", { t }); await zu(); };
  const zeilen = async () => { await tab("einkauf"); return p.evaluate(() => [...document.querySelectorAll('#app .row [data-a="done"]')].map(x => { const r = x.closest(".row"); return { t: r.querySelector(".title").textContent, sub: r.querySelector(".sub").textContent, done: r.classList.contains("done"), k: x.dataset.k }; })); };
  const banner = async () => { await tab("rezepte"); return p.evaluate(() => (document.querySelector(".banner.koch") || {}).innerText || ""); }, toast = () => p.evaluate(() => [...document.querySelectorAll(".toast")].map(x => x.textContent).join("|"));
  const rueck = async () => { await p.evaluate(() => { const x = document.querySelector(".toast.mitknopf button"); if (x) x.click(); }); await w(500); };

  await start(); if (await require("./einfuehrung-weg")(p, true), await p.$('#layer [data-a="einwilligung-ok"]')) await akt("einwilligung-ok", {}, 500);
  const A = await rezept("KA", REIS), B = await rezept("KB", KART), eigen = async x => { await tab("einkauf"); await p.fill("#extra-q", x); await akt("extra-add"); }, text = async () => (await zeilen()).map(x => x.t), zeile = async re => (await zeilen()).find(x => re.test(x.t)) || {}, g = async k => { await w(400); return ((await db("pantry"))[k] || {}).g || 0; };
  const leer = async () => { await akt("clear-list"); await w(400); await put("pantry", v => { Object.keys(v).forEach(k => delete v[k]); }); await neustart(m => { m.portionen = {}; delete m.mahl; }); };

  // ---- Zwei Rezepte mit gemeinsamen Zutaten: A für 6 (Faktor 1,5), B für 2
  await auf(A); for (let i = 0; i < 4; i++) await akt("serv", { id: A, d: "1" }, 60); await akt("to-list", { id: A }); await akt("to-list", { id: B }); let l = await text();
  check("Von Hand gerechnet: 600+200 g Reis, 3+1 Zwiebeln, 500+250 ml Milch", ["800 g Reis", "4 Zwiebeln", "750 ml Milch"].every(x => l.includes(x)), l);
  check("Spanne ohne Gewicht bleibt eine Spanne", l.includes("3–5 Stangen Zitronengras"), l);
  check("Packung ist kein Päckchen mit 15 g", l.includes("500 g Gnocchi + 2 Pck"), l);
  check("Knolle und Zehen werden nicht addiert", l.includes("2 Knoblauchzehen + 2 Knollen"), l);
  await eigen("3,5% Milch"); await eigen("2x Milch"); await eigen("1 Packung Reis"); await eigen("1 l Milch"); l = await text();
  check("Eigenes nur zusammenlegen, wenn es sich addieren lässt", ["3,5% Milch", "2x Milch", "1 Packung Reis", "800 g Reis", "1,8 l Milch"].every(x => l.includes(x)), l);

  // ---- Haken, „Diesmal nicht“ und Vorrat
  await leer(); await akt("to-list", { id: B }); await eigen("1 kg Kartoffeln"); let k = (await zeile(/^2 kg Kart/)).k; await akt("done", { k }); check("Abgehakt: 2 kg im Vorrat", await g("kartoffel") === 2000);
  await akt("diesmal-weg", { k }); check("Aus dem Wagen auf „Diesmal nicht“: Vorrat wie vorher", await g("kartoffel") === 0, await db("pantry")); await rueck(); check("… Rückgängig: wieder im Wagen und im Vorrat", await g("kartoffel") === 2000 && (await zeile(/^2 kg Kart/)).done === true);
  await akt("diesmal-weg", { k }); await eigen("1 kg Kartoffeln"); check("Neu eingetragen ist nicht schon abgehakt", (await zeile(/^1 kg Kart/)).done === false, await zeilen());
  await leer(); await eigen("500 g Kartoffeln"); await akt("done", { k: "x:500 g Kartoffeln" }); await akt("serv", { id: B, d: "1" }); await akt("serv", { id: B, d: "1" }); await akt("to-list", { id: B }); k = (await zeile(/^2 kg Kart/)).k; await akt("done", { k });
  check("Rezept kommt später dazu: Eigenes zählt nicht doppelt", await g("kartoffel") === 2500, await g("kartoffel")); await akt("done", { k }); check("… Haken weg: nur das Eigene bleibt", await g("kartoffel") === 500, await g("kartoffel"));

  // ---- Kochen über Nacht
  await leer(); await auf(A); for (let i = 0; i < 4; i++) await akt("serv", { id: A, d: "1" }, 60); await akt("cook", { id: A }, 500); await p.click('[data-a="cook-next"]'); await neustart(m => { m.portionen[A].at -= 25 * 36e5; }); await p.click('[data-a="koch-weiter"]'); await w(500);
  let kt = (await p.innerText(".cook .body")).replace(/\s+/g, " "); check("Portionen von gestern gelten beim Weiterkochen noch", /3 Zwiebeln/.test(kt), kt);
  await p.click('[data-a="timer-start"]'); await neustart(); check("Banner steht", !!(await banner())); await p.evaluate(() => { const n = Date.now; Date.now = () => n() + 13 * 36e5; }); check("App blieb über Nacht offen: kein altes Angebot mehr", !(await banner()), await banner()); await neustart();

  // ---- „Gekocht“ am Rezept zurücksetzen
  await akt("clear-list"); await zu(); await put("pantry", v => { Object.keys(v).forEach(k => delete v[k]); }); await neustart(m => { m.portionen = {}; }); await tab("vorrat"); for (const x of ["500 g Reis", "2 kg Kartoffeln", "500 g Gnocchi"]) { await p.fill("#vorrat-q", x); await akt("vorrat-add"); }
  const heute = await p.evaluate(() => new Date().toLocaleDateString("sv")); await akt("plan-tag", { id: B, d: heute }); await zu(); const mengen = async () => [await g("reis"), await g("kartoffel"), await g("gnocchi")].join();
  const vor = await mengen(); await akt("mark-cooked", { id: B }, 1000); const nach = await mengen(); await zu(); await neustart(); await akt("uncook", { id: B }, 500);
  check("Zurücksetzen am selben Tag, auch nach Neustart: Vorrat und Woche wie vorher", nach === "300,1000,0" && await mengen() === vor && !Object.keys((await db("meta")).planOk || {}).length && !(await db("recipes"))[B].cooked, [vor, nach, await mengen()]);
  await rueck(); check("… und auch das geht rückgängig", await mengen() === nach && (await db("recipes"))[B].cooked === 1 && Object.keys((await db("meta")).planOk).length === 1, await mengen());
  await tab("vorrat"); await p.fill("#vorrat-q", "1 kg Kartoffeln"); await akt("vorrat-add"); await akt("uncook", { id: B }, 500); check("Seitdem Gekauftes bleibt, nur der eigene Abzug kommt zurück", await mengen() === "500,3000,500", await mengen());
  await akt("mark-cooked", { id: B }, 1000); await zu(); await neustart(m => { m.abgezogen.at -= 26 * 36e5; }); await put("recipes", r => { r[B].lastCooked -= 26 * 36e5; }); await neustart(); const alt = await mengen(); await akt("uncook", { id: B }, 500); check("Gestern gekocht ist gegessen: Vorrat bleibt", await mengen() === alt && !(await db("recipes"))[B].cooked, [alt, await mengen()]);

  // ---- Abzeichen, Portionen auf der Liste, Rezept löschen
  await leer(); await akt("to-list", { id: B }); await eigen("Klopapier"); const zahl = async () => [parseInt(await p.evaluate(() => (document.querySelector(".tab .pill") || {}).textContent), 10), parseInt(await p.innerText(".hello"), 10), (await zeilen()).length].join();
  check("Abzeichen, Kopfzeile und Liste zählen gleich", await zahl() === "7,7,7", await zahl()); await akt("unlist", { id: B }); check("… auch nur mit Eigenem", await zahl() === "1,1,1", await zahl());
  await leer(); await tab("vorrat"); for (const x of ["300 g Reis", "5 kg Kartoffeln", "2 kg Zwiebeln", "200 g Knoblauch", "2 kg Gnocchi", "3 l Milch"]) { await p.fill("#vorrat-q", x); await akt("vorrat-add"); }
  await auf(B); for (let i = 0; i < 2; i++) await akt("serv", { id: B, d: "1" }, 60); await akt("to-list", { id: B }); check("Für vier fehlt Reis", (await text()).join() === "400 g Reis", await text()); await auf(B); for (let i = 0; i < 2; i++) await akt("serv", { id: B, d: "-1" }, 60);
  const knopf = await p.$('#app [data-a="to-list"]'); if (knopf) await knopf.click(); await w(300); check("Wieder zwei Portionen, alles da: Liste lässt sich nachziehen", !!knopf && !(await text()).length && (await db("shopping")).list[0].servings === 2, await db("shopping"));
  await akt("clear-list"); await neustart(m => { m.mahl = [{ id: B, s: 2, at: Date.now(), bis: Date.now() + 864e5 }]; }); await akt("delete", { id: B, ok: "1" }, 400); await rueck(); check("Löschen rückgängig: reservierte Zutaten auch", ((await db("meta")).mahl || []).length === 1, (await db("meta")).mahl);

  // ---- Zwei Meldungen kurz hintereinander
  await akt("to-list", { id: A }); await tab("einkauf"); const kz = (await zeilen()).map(x => x.k); await akt("diesmal-weg", { k: kz[0] }, 500); await akt("have", { k: kz[1] }, 600);
  const lage = await p.evaluate(() => { const a = document.querySelector(".toast.mitknopf").getBoundingClientRect(), b = document.querySelector(".toast:not(.mitknopf)").getBoundingClientRect(); return [b.bottom <= a.top, b.top > 0]; }); check("Zweite Meldung verdeckt „Rückgängig“ nicht", lage.every(Boolean), lage); await akt("clear-list");

  // ---- Große Schrift im Kochmodus
  await akt("cook", { id: B }, 500); await akt("timer-start", { min: "5", t: "5 Min. · Schritt 1" }); await p.setViewportSize({ width: 320, height: 568 }); await p.evaluate(() => { document.documentElement.style.fontSize = "150%"; }); await w(200);
  const um = await p.evaluate(() => [...document.querySelectorAll(".timer .btn, .foot2 .btn")].filter(x => { const r = document.createRange(); r.selectNodeContents(x); return !/\s/.test(x.textContent.trim()) && new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1; }).map(x => x.textContent)); check("Große Schrift bei 320 px: „Stopp“, „Zurück“, „Weiter“ ganz", !um.length && await p.evaluate(() => document.querySelector(".cook").scrollWidth <= innerWidth), um);
  await p.setViewportSize({ width: 390, height: 844 }); await p.click('[data-a="cook-close"]');

  // ---- Geplant für heute, fertig nach Mitternacht
  await leer(); await p.clock.setFixedTime(new Date("2027-01-12T23:40:00+01:00")); await neustart(m => { m.planOk = {}; m.vermutet = []; }); await tab("vorrat"); await p.fill("#vorrat-q", "2 kg Kartoffeln"); await akt("vorrat-add"); await akt("plan-tag", { id: B, d: "2027-01-12" }); await zu(); await auf(B); await akt("cook", { id: B }, 500);
  for (let i = 0; i < 9 && await p.$('[data-a="cook-next"]'); i++) await p.click('[data-a="cook-next"]'); await p.clock.setFixedTime(new Date("2027-01-13T00:20:00+01:00")); await p.click('[data-a="cook-done"]'); await w(1000); await tab("rezepte"); check("Nach Mitternacht fertig: einmal abgezogen, nichts vermutet", Math.abs(await g("kartoffel") - 1000) < 20 && !(await p.$(".vermutet")), [await g("kartoffel"), (await db("meta")).vermutet]);
  check("Keine Skriptfehler", !fehler.length, fehler); console.log(ok + " bestanden, " + bad + " Fehler"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ Abbruch " + e.stack); process.exit(1); });
