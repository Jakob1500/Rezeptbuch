// „Gekocht“ zieht vom Vorrat ab: frisch gespeicherte Ramensuppe, jeder Weg (Knopf, Kochmodus, Erzählen, Wochenplan, Vermutung), Rückgängig, Neustart. node tools/gekocht-test.js <docs> [Bilderordner]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || path.join(__dirname, "../docs")), bilder = process.argv[3];
const typ = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".jpg": "image/jpeg", ".wasm": "application/wasm", ".woff2": "font/woff2" };
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 600) : "")); } };
const RAMEN = "Schnelle Ramensuppe\n\nZutaten für 2 Personen:\n250 g Ramennudeln\n1 l Gemüsebrühe\n2 EL Misopaste\n3 EL Sojasauce\n2 weichgekochte Eier\n200 g Tofu\n100 g Babyspinat\n2 Frühlingszwiebeln\n1 Karotte\n\nZubereitung:\n1. Brühe mit Miso aufkochen.\n2. Nudeln 4 Minuten garen.\n3. Mit Ei, Tofu und Gemüse anrichten.";
const SALAT = "Reissalat B\n\nZutaten für 2 Personen:\n200 g Reis\n1 Gurke\n\nZubereitung:\n1. Reis kochen.\n2. Gurke schneiden und mischen.";
(async () => {
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(root + p, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("content-type", typ[path.extname(p)] || "text/plain"); s.end(d); }); });
  await new Promise(r => srv.listen(9086, r)); const U = "http://127.0.0.1:9086/";
  const b = await chromium.launch(), fehler = [];
  const neu = async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: bilder ? 2 : 1, serviceWorkers: "block", timezoneId: "Europe/Berlin", locale: "de-DE" }); await c.route(u => !/127\.0\.0\.1/.test(u.host), r => r.abort());
    const p = await c.newPage(), w = ms => p.waitForTimeout(ms); p.setDefaultTimeout(6000); p.on("pageerror", e => fehler.push(String(e)));
    const o = { p, w, zu: () => p.evaluate(() => ["layer", "coach", "tipp"].forEach(i => { const e = document.getElementById(i); if (e) e.innerHTML = ""; })),
      akt: async (a, d, ms = 250) => { await p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]); await w(ms); },
      db: k => p.evaluate(k => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => { d.close(); r(q.result); }; }; }), k),
      put: async (k, v) => p.evaluate(([k, v]) => new Promise(r => { const o = indexedDB.open("rezeptbuch", 1); o.onsuccess = () => { const d = o.result, t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = () => { d.close(); r(); }; }; }), [k, v]),
      start: async () => { await p.goto("about:blank"); await p.goto(U + "index.html"); await w(1000); }, toast: () => p.evaluate(() => [...document.querySelectorAll(".toast span")].map(x => x.textContent).join("|")), rueck: async () => { await p.evaluate(() => { const x = document.querySelector(".toast.mitknopf button"); if (x) x.click(); }); await w(500); } };
    o.rezept = async (id, x) => { await o.zu(); await p.evaluate(([id, x]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + id + "/") + "&t=" + encodeURIComponent(x); }, [id, x]); await w(1100); await o.zu(); const r = await o.db("recipes"); return Object.keys(r).find(k => k.includes(id)) || Object.keys(r).pop(); };
    o.kauf = async l => { await o.zu(); await o.akt("tab", { t: "vorrat" }); await o.zu(); for (const x of l) { await p.fill("#vorrat-q", x); await o.akt("vorrat-add"); } await w(300); };
    o.neustart = async f => { await w(400); await p.goto(U + "bilder/"); if (f) await f(); await o.start(); await o.zu(); };
    await o.start(); if (await require("./einfuehrung-weg")(p, true), await p.$('#layer [data-a="einwilligung-ok"]')) await o.akt("einwilligung-ok", {}, 500); await o.zu(); return o;
  };
  const WAREN = ["500 g Ramen Nudeln", "10 Eier", "400 g Tofu", "500 g Spinat", "Frühlingszwiebeln", "1 kg Möhren", "Sojasauce", "Misopaste"], ZAHL = 6;
  const summe = v => Object.keys(v).filter(k => v[k].g != null).reduce((o, k) => (o[k] = v[k].g, o), {}), weniger = (a, n) => Object.keys(a).filter(k => n[k] < a[k] - 0.5);
  // Laden, einkaufen, auf Vorrat, frisch gespeichert: jeder Weg im eigenen, leeren Gerät
  const wege = {
    "Knopf „Gekocht“ am Rezept": async (o, id) => { await o.akt("open", { id }); await o.zu(); await o.p.click('#app [data-a="mark-cooked"]'); },
    "Kochmodus „Fertig gekocht“": async (o, id) => { await o.akt("cook", { id }, 700); for (let n = 0; n < 9 && !(await o.p.$('[data-a="cook-done"]')); n++) { await o.p.click('[data-a="cook-next"]'); await o.w(120); } await o.w(700); await o.p.click('[data-a="cook-done"]'); },
    "Vorrat erzählen": async (o) => { await o.p.click('[data-a="ve-auf-machen"]'); await o.w(400); await o.p.fill("#ve-was", "Ich habe die Ramensuppe gekocht"); await o.w(700); await o.p.click('[data-a="ve-ok"]'); },
    "Heute im Wochenplan": async (o, id) => { await o.akt("plan-tag", { id, d: await o.p.evaluate(() => new Date().toLocaleDateString("sv")) }); await o.zu(); await o.akt("mark-cooked", { id }); },
    "Direkt nach Neustart": async (o, id) => { await o.neustart(); await o.akt("mark-cooked", { id }); }
  };
  for (const n of Object.keys(wege)) {
    const o = await neu(); await o.kauf(WAREN); const id = await o.rezept("RAMEN", RAMEN); await o.akt("tab", { t: "vorrat" }); await o.zu(); const vor = summe(await o.db("pantry"));
    await wege[n](o, id); await o.w(900); const t = await o.toast(), nach = summe(await o.db("pantry")), weg = weniger(vor, nach); check(n + ": " + ZAHL + " Zutaten abgezogen", weg.length === ZAHL, [weg, vor, nach]); check(n + ": eingetragen", ((await o.db("recipes"))[id] || {}).cooked === 1);
    if (n !== "Vorrat erzählen") check(n + ": Meldung nennt es", /Vom Vorrat abgezogen: .+\+[4-9]/.test(t), t);
    if (n === "Knopf „Gekocht“ am Rezept") {
      if (bilder) await o.p.screenshot({ path: bilder + "/meldung.png" }); await o.zu(); await o.akt("mark-cooked", { id }); check("Zweites Tippen zieht nicht doppelt ab", JSON.stringify(summe(await o.db("pantry"))) === JSON.stringify(nach), await o.toast());
      await o.akt("tab", { t: "vorrat" }); await o.zu(); await o.w(300); if (bilder) await o.p.screenshot({ path: bilder + "/vorrat.png" }); await o.akt("ort-auf", { k: "schrank" }); await o.w(300); const txt = await o.p.innerText("#app"); if (bilder) await o.p.screenshot({ path: bilder + "/fach.png" }); check("Im Vorrat steht, was das Kochen genommen hat", /beim Kochen: 250 g weg/.test(txt), txt.slice(0, 400)); await o.akt("ort-zu");
      await o.akt("uncook", { id }, 600); check("„Zurücksetzen“ legt alles wieder hin", JSON.stringify(summe(await o.db("pantry"))) === JSON.stringify(vor), [vor, summe(await o.db("pantry"))]);
    } else { await o.rueck(); check(n + ": „Rückgängig“ holt alles zurück", JSON.stringify(summe(await o.db("pantry"))) === JSON.stringify(vor), [vor, summe(await o.db("pantry"))]); }
    await o.p.context().close();
  }
  { // Über die Einkaufsliste: abhaken, abschließen, kochen
    const o = await neu(), id = await o.rezept("RAMEN", RAMEN); await o.akt("to-list", { id }); await o.zu(); await o.akt("tab", { t: "einkauf" }); await o.zu();
    for (let n = 0; n < 15; n++) { const k = await o.p.evaluate(() => { const x = [...document.querySelectorAll('#app [data-a="done"]')].find(y => y.getAttribute("aria-checked") !== "true" && y.getAttribute("aria-pressed") !== "true"); return x ? x.dataset.k : null; }); if (!k) break; await o.akt("done", { k }, 120); }
    await o.w(400); const vor = summe(await o.db("pantry")); check("Einkaufsliste: Zutaten im Vorrat", Object.keys(vor).length >= 5, vor); await o.akt("mark-cooked", { id }, 900); const nach = summe(await o.db("pantry")); check("Eingekauft und gekocht, ohne „Abschließen“: alles abgezogen", weniger(vor, nach).length === Object.keys(vor).length, [vor, nach]); await o.p.context().close();
  }
  { // Alte Vermutung sperrt nicht mehr, frische schon
    const o = await neu(); await o.kauf(["500 g Reis", "Gurke"]); const id = await o.rezept("SALAT", SALAT), merk = async tage => { const m = await o.db("meta"); m.vermutet = [{ id, s: 2, d: "", at: Date.now() - tage * 864e5, ab: {}, c: 0.9 }]; await o.put("meta", m); };
    await o.neustart(() => merk(9)); let vor = summe(await o.db("pantry")); await o.akt("mark-cooked", { id }, 900); let nach = summe(await o.db("pantry")); check("Neun Tage alte Vermutung: heute wird abgezogen", weniger(vor, nach).length === 2, [vor, nach, await o.toast()]); await o.rueck(); await o.zu();
    await o.neustart(() => merk(1)); vor = summe(await o.db("pantry")); await o.akt("mark-cooked", { id }, 900); nach = summe(await o.db("pantry")); check("Gestern schon vermutet und abgezogen: nicht doppelt, und die Meldung sagt es", !weniger(vor, nach).length && /schon abgezogen/.test(await o.toast()), [vor, nach, await o.toast()]); await o.p.context().close();
  }
  { // Nichts da, nur Gewürze da; andere Schreibweise zählt im Rezept als vorhanden, „Brauche ich“ von Hand geht vor
    const o = await neu(), id = await o.rezept("RAMEN", RAMEN); await o.akt("mark-cooked", { id }, 900); check("Leerer Vorrat: Meldung sagt es", /Im Vorrat war nichts davon/.test(await o.toast()), await o.toast()); await o.rueck(); await o.zu();
    await o.kauf(["Sojasauce", "Misopaste"]); await o.akt("mark-cooked", { id }, 900); check("Nur Saucen da: anteilig abgezogen", /Vom Vorrat abgezogen: .*(?:Soja|Miso)/.test(await o.toast()) && (await o.db("pantry")).sojasauce.ant < 1, [await o.toast(), await o.db("pantry")]); await o.rueck(); await o.zu();
    const fehlt = async () => { await o.akt("to-list", { id }); await o.zu(); await o.akt("tab", { t: "einkauf" }); await o.zu(); const l = (await o.p.evaluate(() => [...document.querySelectorAll('#app [data-a="done"]')].map(x => x.dataset.k))).includes("ramennudel"); return l; };
    check("Ramen fehlen: stehen auf der Liste", await fehlt()); await o.kauf(["500 g Ramen Nudeln"]); check("„Ramen Nudeln“ im Vorrat: „Ramennudeln“ fehlen nicht mehr", !(await fehlt())); await o.akt("need", { k: "ramennudel" }); check("„Brauche ich“ von Hand gilt trotzdem", await fehlt()); await o.p.context().close();
  }
  check("keine Fehler", !fehler.length, fehler); await b.close(); srv.close(); console.log("Gekocht: " + ok + " bestanden, " + bad + " fehlgeschlagen"); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ " + String(e.stack || e).slice(0, 1500)); process.exit(1); });
