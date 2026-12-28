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
  // ---- Eine Regel für „fehlt“ und Liste, aufgerundet, Einzahl und Mehrzahl
  await put("pantry", v => { Object.keys(v).forEach(k => delete v[k]); }); await neustart(m => { m.portionen = {}; m.planOk = {}; }); await put("plan", v => { Object.keys(v).forEach(k => delete v[k]); });
  const anzahl = async id => { await akt("clear-list"); await zu(); await auf(id); const k = await p.innerText('#app [data-a="to-list"]'); await p.click('#app [data-a="to-list"]'); await w(300); const ts = await toast(), z = await zeilen(); return { k: parseInt(k, 10), t: +(ts.match(/(\d+) Zutat(en)? auf der/) || [])[1], n: z.length, z: z.map(x => x.t) }; };
  for (const [n, id] of [["Reis (Optionales)", A], ["Kartoffeln (Milch doppelt)", B]]) { const x = await anzahl(id); check("Knopf, Meldung und Liste zählen gleich: " + n, x.k > 1 && x.k === x.t && x.t === x.n, x); }
  const text = async () => (await zeilen()).map(x => x.t); let l = await text(); check("Knoblauch in Zehen, Spanne bleibt", l.includes("1 Knoblauchzehe") || l.includes("1 Zehe Knoblauch") && l.includes("2–3 Möhren"), l);
  await akt("clear-list"); await zu(); await auf(A); for (let i = 0; i < 3; i++) await akt("serv", { id: A, d: "1" }, 60); await akt("to-list", { id: A }); l = await text(); // 4 → 5 Portionen
  check("Liste rundet auf und nennt die Mehrzahl", l.includes("3 Zwiebeln") && l.includes("2 Dosen Kichererbsen") && !l.some(x => /[½¼¾] (Dose|Zwiebel)/.test(x)), l);
  await akt("clear-list"); await zu(); await auf(A); for (let i = 0; i < 4; i++) await akt("serv", { id: A, d: "-1" }, 60); await akt("to-list", { id: A }); l = await text(); check("Einzahl: 1 Zwiebel, 1 Dose, 1 Knoblauchzehe", ["1 Zwiebel", "1 Dose Kichererbsen", "1 Knoblauchzehe"].every(x => l.includes(x)), l);

  // ---- Eigener Eintrag und Rezeptzutat
  const eigen = async x => { await tab("einkauf"); await p.fill("#extra-q", x); await akt("extra-add"); }, kart = async () => (await zeilen()).filter(x => /Kartoffel/.test(x.t));
  await akt("clear-list"); await zu(); await akt("to-list", { id: B }); await eigen("2 kg Kartoffeln"); await eigen("Kartoffeln festkochend"); l = await kart();
  check("2 kg von Hand + 1 kg im Rezept = 3 kg", l.length === 2 && l.some(x => /^3 kg Kartoffeln$/.test(x.t) && /eigener Eintrag/.test(x.sub) && /Kartoffeltopf B/.test(x.sub)), l);
  const kk = l.find(x => /^3 kg/.test(x.t)).k; await akt("done", { k: kk }); check("Abhaken: mindestens 3 kg im Vorrat (ganze Packungen)", Object.values(await db("pantry")).some(v => v.g >= 3000), await db("pantry")); l = await kart(); check("… bleibt eine Zeile", l.filter(x => x.done).length === 1 && /^3 kg/.test(l.find(x => x.done).t), l);
  await akt("done", { k: kk }); check("Haken weg: Vorrat wie vorher", !Object.values(await db("pantry")).some(v => v.g > 0)); await akt("diesmal-weg", { k: kk }); l = await kart(); check("Diesmal nicht: ganze Zeile weg", l.length === 1, l); await rueck(); l = await kart(); check("… Rückgängig bringt sie zurück", l.some(x => /^3 kg/.test(x.t)), l);
  await akt("unlist", { id: B }); l = await kart(); check("Rezept weg: eigener Eintrag bleibt", l.some(x => /^2 kg Kartoffeln$/.test(x.t)), l);

  // ---- Kochmodus: Spanne, Löffel, kleine Mengen
  await auf(B); await akt("serv", { id: B, d: "1" }); await akt("cook", { id: B }, 500); let kt = (await p.innerText(".cook .body")).replace(/\s+/g, " "); check("Umgerechnet: 3–4½ Möhren, 750 ml Milch", /3–4½ Möhren/.test(kt) && /750 ml Milch/.test(kt) && /1½ Zehen Knoblauch/.test(kt), kt);
  await p.setViewportSize({ width: 844, height: 390 }); await w(300); const q = await p.evaluate(() => { const b = document.querySelector(".cook .body").getBoundingClientRect(), f = document.querySelector(".cook .foot2").getBoundingClientRect(), s = document.querySelector(".cook .stimme"); return { h: b.height, unten: f.bottom, neben: !s || s.getBoundingClientRect().right <= f.left, breit: document.querySelector(".cook").scrollWidth }; });
  check("Handy quer: Platz für den Schritt, Knöpfe im Bild", q.h >= 250 && q.unten <= 390 && q.neben && q.breit <= 844, q); if (process.env.BILD) await p.screenshot({ path: process.env.BILD + "/quer.png" }); await p.setViewportSize({ width: 390, height: 844 }); await p.click('[data-a="cook-close"]');

  // ---- Bon: Milch und Öl in Litern, Kartoffeln in Kilo
  await akt("bon-text"); await p.fill("#bontext", "Markt\nEUR\nH-MILCH 1,5% 1L 1,15 B\nOLIVENOEL 500ML 4,99 B\nKARTOFFELN 2KG 3,49 B\nSCHLAGSAHNE 200G 0,99 B\nSUMME 10,62"); await akt("bon-lesen", {}, 400); await akt("bon-auf", { k: "liste" }); const bt = await p.$$eval("#layer .bonliste .sub", x => x.map(y => y.textContent)); check("Bon: Flüssiges in l und ml, Festes in kg", bt.some(x => /^1 l .*MILCH/i.test(x)) && bt.some(x => /^500 ml .*OLIVEN/i.test(x)) && bt.some(x => /^2 kg .*KARTOFFEL/i.test(x)) && bt.some(x => /^200 ml .*SAHNE/i.test(x)), bt); await zu();

  // ---- Kategorienamen brechen nicht mitten im Wort um
  const bruch = () => p.evaluate(() => [...document.querySelectorAll(".cat b")].filter(b => b.offsetWidth).filter(b => { const t = b.firstChild; if (!t || t.nodeType !== 3) return false; return t.data.split(/(\s+|-)/).some((x, i, a) => { if (!x.trim()) return false; const v = a.slice(0, i).join("").length, r = document.createRange(); r.setStart(t, v); r.setEnd(t, v + x.length); return new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1; }); }).map(b => b.textContent));
  for (const gross of ["", "130%"]) for (const br of [320, 390, 820, 1180]) { await p.setViewportSize({ width: br, height: 844 }); await tab("rezepte"); await p.evaluate(g => { document.documentElement.style.fontSize = g; }, gross); const n = await p.$$eval(".cat b", x => x.length); check("Kategorien ganz bei " + br + " px" + (gross && ", große Schrift"), n > 0 && !(await bruch()).length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), [n, await bruch()]); }
  check("Keine Skriptfehler", !fehler.length, fehler); console.log(ok + " bestanden, " + bad + " Fehler"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ Abbruch " + e.stack); process.exit(1); });
