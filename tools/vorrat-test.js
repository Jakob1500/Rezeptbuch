// Vorrat, Einkauf, Kochen, Monatsfrage, Kassenbon und Barcode in der gebauten App (24.12.2026). node tools/vorrat-test.js docs [bildordner]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const root = path.resolve(process.argv[2] || "docs"), bilder = process.argv[3];
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(path.join(root, p), (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(p)); s.end(d); }); }).listen(8779);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 400) : "")); } };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: "block", timezoneId: "Europe/Berlin", locale: "de-DE" });
  const p = await ctx.newPage(), fehler = [], extern = []; p.on("pageerror", e => fehler.push(String(e))); p.on("request", r => { if (!/127\.0\.0\.1|^blob:|^data:/.test(r.url())) extern.push(r.url()); });
  await ctx.route("https://world.openfoodfacts.org/**", r => r.fulfill({ status: /4388860237115/.test(r.request().url()) ? 200 : 404, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ product: { product_name: "Passierte Tomaten", quantity: "500 g" } }) }));
  let uhr = new Date("2026-12-24T10:00:00+01:00").getTime(); await p.clock.install({ time: uhr });
  const w = async ms => { await p.clock.runFor(ms); await p.evaluate(() => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); })); };
  const zu = () => p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; });
  const laden = async () => { await p.goto("http://127.0.0.1:8779/index.html"); for (let i = 0; i < 12; i++) await w(500); const ew = await p.$('#layer [data-a="einwilligung-ok"]'); if (ew) { await ew.click(); await w(600); } await zu(); };
  const db = k => p.evaluate(k => new Promise(r => { const o = indexedDB.open(/TEST/.test(document.title) ? "rezeptbuch-test" : "rezeptbuch", 1); o.onsuccess = () => { const d = o.result, st = d.objectStoreNames[0], q = d.transaction(st).objectStore(st).get(k); q.onsuccess = () => { d.close(); r(q.result); }; }; }), k);
  const text = () => p.innerText("#app"), tab = async t => { await zu(); await p.click('.tabbar [data-t="' + t + '"]'); await w(300); await zu(); }, bild = async n => { if (bilder) await p.screenshot({ path: path.join(bilder, n + ".png") }); };
  const rezept = async (id, t) => { await zu(); await p.evaluate(([id, t]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + id + "/") + "&t=" + encodeURIComponent(t); }, [id, t]); for (let i = 0; i < 5; i++) await w(400); await zu(); };
  const zeilen = () => p.evaluate(() => [...document.querySelectorAll('#app .row [data-a="done"]')].map(x => { const r = x.closest(".row"); return { t: r.querySelector(".title").textContent, sub: r.querySelector(".sub").textContent, done: r.classList.contains("done"), k: x.dataset.k }; }));
  const haken = async k => { await p.click('#app [data-a="done"][data-k="' + k + '"]'); await w(300); };
  const stufe = k => p.evaluate(k => { const e = document.querySelector('[data-a="vorrat-stufe"][data-k="' + k + '"]'); return e && e.dataset.v; }, k);
  await laden();
  const CURRY = "Kichererbsen Curry\n\nFür 2 Portionen\n\nZutaten\n200 g Reis\n1 Dose Kichererbsen\n1 Dose Tomaten\n1 rote Zwiebel\n1 TL Salz\n\nZubereitung\n1. Zwiebel anbraten.\n2. Alles 20 Minuten köcheln lassen.";
  await rezept("CURRY1", CURRY); await p.click('[data-a="to-list"]'); await w(400); await tab("einkauf");
  let z = await zeilen(); check("Einkaufsliste: vier Zutaten, Salz nicht", z.length === 4 && !z.some(x => /Salz/.test(x.t)), z);
  for (const x of z) await haken(x.k); z = await zeilen(); check("Abgehakt bleibt „Im Wagen“", z.length === 4 && z.every(x => x.done), z); await bild("1-einkauf");
  let pan = await db("pantry"); check("Abhaken legt in den Vorrat", pan.reis.g === 1000 && pan.kichererbse.g === 240 && pan.dosentomaten && pan.zwiebel, pan);
  await haken(z[0].k); let p2 = await db("pantry"); check("Haken weg nimmt es wieder heraus", Object.keys(p2).length === Object.keys(pan).length - 1, Object.keys(p2)); await haken(z[0].k);
  await p.click('[data-a="clear-list"]'); await w(300); check("Einkauf abschließen: Meldung mit „Rückgängig“", /4 Zutaten im Vorrat/.test(await p.innerText(".toast.mitknopf"))); check("Liste leer, Vorrat bleibt", /leer/.test(await text()) && (await db("pantry")).reis.g === 1000);
  await p.click(".toast.mitknopf button"); await w(300); check("Rückgängig holt die Liste zurück", (await zeilen()).length === 4); await p.click('[data-a="clear-list"]'); await w(8000);
  await tab("vorrat"); let t = await text(); await bild("2-vorrat"); check("Vorrat nach Warengruppen", /Obst & Gemüse[\s\S]*Zwiebeln[\s\S]*Trockenware & Konserven[\s\S]*Kichererbsen[\s\S]*Reis[\s\S]*Tomaten \(Dose\)/i.test(t), t); check("Leere Zutaten eingeklappt", /Nicht zu Hause/.test(t) && !/Haferflocken/.test(t));
  for (const [v, n] of [["da", "wenig"], ["wenig", "leer"], ["leer", "da"]]) { await p.click('[data-a="vorrat-stufe"][data-k="zwiebel"]'); await w(200); check("Tippen: " + v + " → " + n, (await stufe("zwiebel")) === n, await stufe("zwiebel")); }
  // Kochen
  await tab("rezepte"); await p.evaluate(() => { const r = [...document.querySelectorAll('[data-a="open"]')].find(x => /Kichererbsen Curry/.test(x.textContent)); r.click(); }); await w(300); await zu(); check("Rezept: alles da", !(await p.$('[data-a="to-list"]')) || !/fehlen/.test(await text()));
  const vor = (await db("pantry")).reis.g; await p.click('[data-a="mark-cooked"]'); await w(500); const nach = await db("pantry"); check("„Gekocht“ zieht ab", nach.reis.g === vor - 200 && nach.kichererbse.g === 0, [vor, nach.reis.g, nach.kichererbse.g]); check("Hinweis mit „Rückgängig“", /Vorrat angepasst/.test(await p.innerText(".toast.mitknopf"))); await bild("3-gekocht");
  await p.evaluate(() => document.querySelector(".toast.mitknopf button").click()); await w(300); check("Rückgängig nach dem Kochen", (await db("pantry")).reis.g === vor); await zu();
  // Zwei Wochen später: wohl leer
  uhr += 14 * 86400000; await p.clock.setFixedTime(uhr); await p.clock.resume().catch(() => {}); await p.clock.install({ time: uhr }).catch(() => {});
  await laden(); await rezept("GROSS1", "Reispfanne\n\nFür 2 Portionen\n\nZutaten\n900 g Reis\n2 rote Zwiebeln\n1 Paprika\n\nZubereitung\n1. Alles braten.\n2. Servieren."); await p.click('[data-a="to-list"]'); await w(400); await tab("einkauf"); z = await zeilen(); await bild("4-wohl-leer");
  check("Reis reicht nicht: „wohl leer“ auf der Liste", z.some(x => /Reis/.test(x.t) && /wohl leer/.test(x.sub)), z); check("Paprika fehlt ganz normal", z.some(x => /Paprika/.test(x.t) && !/wohl/.test(x.sub)), z);
  await p.evaluate(() => document.querySelector('[data-a="noch-da"]').click()); await w(400); z = await zeilen(); check("„Ist noch da“ nimmt Reis von der Liste", !z.some(x => /Reis/.test(x.t)), z);
  // Alter Haken + neues Rezept
  await haken("paprika"); await rezept("NEU1", "Paprikapfanne\n\nFür 2 Portionen\n\nZutaten\n9 Paprika\n200 g Tofu\n\nZubereitung\n1. Alles braten.\n2. Servieren."); await p.click('[data-a="to-list"]'); await w(400); await tab("einkauf"); z = await zeilen(); check("Neues Rezept mit mehr Paprika: Haken gilt nicht mehr", z.some(x => /Paprika/.test(x.t) && !x.done), z);
  // Gänge bleiben
  await p.evaluate(() => document.querySelector('[data-a="gang"][data-k="tofu"]').click()); await w(200); await p.click('[data-a="gang-setzen"][data-g="Tiefkühl"]'); await w(300); await p.click('[data-a="clear-list"]'); await w(300); check("Geänderter Gang überlebt „Liste leeren“", (await db("shopping")).gaenge.tofu === "Tiefkühl");
  // Funktionen einschalten
  await w(8000); await tab("vorrat"); check("Kassenbon und Barcode sind zuerst aus", !(await p.$('[data-a="bon"]')) && !(await p.$('[data-a="barcode"]')));
  await tab("rezepte"); await p.click('[data-a="profil"]'); await w(300); await p.click('#layer [data-f="bon"]'); await w(200); await p.click('#layer [data-f="barcode"]'); await w(200); await tab("vorrat"); check("Eingeschaltet: beide Knöpfe da", !!(await p.$('[data-a="bon"]')) && !!(await p.$('[data-a="barcode"]'))); await bild("5-vorrat-knoepfe");
  await p.click('[data-a="bon"]'); await w(300); await bild("6-bon"); await p.fill("#bontext", "Markt\nEUR\nHAFERDRINK 1,99 A\nBASMATIREIS 1KG 2,49 B\nMOEHREN 1KG 0,99 B\nTOFU NATUR 1,49 B\n2 Stk x 0,75\nZAHNPASTA 1,29 A\nKNOPPERS 1,99 B\nSUMME 8,96"); await p.click('[data-a="bon-lesen"]'); await w(300); t = await p.innerText("#layer"); await bild("7-bon-ergebnis"); check("Bon: vier Lebensmittel", /4 Lebensmittel/.test(t) && !/ZAHNPASTA/.test(t) && /Nicht zugeordnet: KNOPPERS/.test(t), t);
  await p.click('#layer [data-a="bon-ok"]'); await w(300); pan = await db("pantry"); check("Bon im Vorrat (Tofu zweimal)", pan["hafermilch"].g === 1000 && pan["möhre"].g === 1000 && pan.tofu.g >= 400, [pan.tofu, pan["möhre"]]); check("Foto/Text vom Bon wird nicht gespeichert", !/BASMATIREIS/.test(JSON.stringify([await db("pantry"), await db("meta"), await db("shopping")])));
  // Barcode: Nummer und Foto
  await w(8000); await p.click('[data-a="barcode"]'); await w(300); await bild("8-barcode"); await p.fill("#ean", "4388860237116"); await p.click('[data-a="barcode-nr"]'); await w(200); check("Falsche Nummer wird abgelehnt", !extern.length);
  const png = barcodePng("4388860237115"); await p.setInputFiles("#barfoto", { name: "x.png", mimeType: "image/png", buffer: png }); for (let i = 0; i < 20 && !/Passierte/.test(await p.innerText("#layer")); i++) { await new Promise(r => setTimeout(r, 100)); await w(100); } t = await p.innerText("#layer"); await bild("9-barcode-ergebnis"); check("Barcode-Foto → Passierte Tomaten 500 g", /Passierte Tomaten/.test(t) && /500 g/.test(t), t);
  await p.click('[data-a="barcode-ok"]'); await w(300); check("Barcode im Vorrat", (await db("pantry"))["passierte tomate"].g === 500); check("Nur die Nummer ging an Open Food Facts", extern.length === 1 && /openfoodfacts\.org\/api\/v2\/product\/4388860237115\.json/.test(extern[0]), extern);
  // Monatsfrage
  uhr += 20 * 86400000; await p.clock.setFixedTime(uhr); await laden(); await tab("vorrat"); t = await text(); await bild("10-monat"); check("Monatsfrage erscheint nach 34 Tagen", /Kurzer Vorrats-Check/.test(t), t.slice(0, 300)); const fr = await p.$$eval(".monat .frage", x => x.length); check("höchstens fünf Zutaten", fr > 0 && fr <= 5, fr);
  for (let i = 0; i < fr; i++) { await p.evaluate(i => { const f = document.querySelectorAll(".monat .frage")[i]; f.querySelector('[data-v="' + ["da", "wenig", "leer"][i % 3] + '"]').click(); }, i); await w(150); } check("Beantwortet: Karte verschwindet", !(await p.$(".monat"))); await w(1500); check("Datum der Monatsfrage gemerkt", (await db("meta")).vorratFrage === uhr, [(await db("meta")).vorratFrage, uhr]); await laden(); await tab("vorrat"); check("… und kommt nicht gleich wieder", !(await p.$(".monat")));
  // Vorrat aus
  await tab("rezepte"); await p.click('[data-a="profil"]'); await w(300); await p.click('#layer [data-f="vorrat"]'); await w(300); await zu(); check("Vorrat aus: Reiter weg", !(await p.$('.tabbar [data-t="vorrat"]')));
  const quer = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); check("Nichts ragt seitlich heraus", quer); check("Keine Programmfehler", !fehler.length, fehler);
  console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
function barcodePng(c) {
  const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"], P = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"], inv = s => s.replace(/./g, c => c === "0" ? "1" : "0"), G = d => inv(L[d]).split("").reverse().join(""), par = P[+c[0]];
  const bits = "0".repeat(20) + "101" + [...c.slice(1, 7)].map((x, i) => par[i] === "L" ? L[x] : G(x)).join("") + "01010" + [...c.slice(7)].map(x => inv(L[x])).join("") + "101" + "0".repeat(20), W = bits.length * 6, H = 500, roh = Buffer.alloc((W + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) roh[y * (W + 1) + 1 + x] = y > 60 && y < 440 && bits[Math.floor(x / 6)] === "1" ? 25 : 230;
  const crcT = [...Array(256)].map((_, n) => { let k = n; for (let i = 0; i < 8; i++) k = k & 1 ? 0xedb88320 ^ (k >>> 1) : k >>> 1; return k >>> 0; }), crc = b => { let r = 0xffffffff; for (const x of b) r = crcT[(r ^ x) & 255] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
  const ch = (t, d) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), q = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(q)); return Buffer.concat([l, q, e]); }, ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", ih), ch("IDAT", zlib.deflateSync(roh)), ch("IEND", Buffer.alloc(0))]);
}
