// Alle Wege vom Teilen in Instagram bis zum fertigen Rezept (26.12.2026): echter Ablauf des Kurzbefehls (tools/kurzbefehl/nachspielen.js), dann die echte App.
// Aufruf: node tools/kurzbefehl-wege-test.js docs [--nur <Teil des Namens>] [--zeige]. Alle Beiträge, Blogs und Stimmen sind selbst geschrieben.
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), KB = require("./kurzbefehl/nachspielen"), FAELLE = require("./kurzbefehl-wege-faelle");
const root = path.resolve(process.argv[2] || "docs"), arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1] || true; }, nur = arg("--nur"), zeige = process.argv.includes("--zeige");
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(path.join(root, p), (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(p)); s.end(d); }); }).listen(+process.env.PORT || 8800);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; if (zeige) console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 900) : "")); } };
const FREMD = /folg(?:e|t) mir|speicher|rabatt|code\b|kommentar|newsletter|cookie|datenschutz|abonnier|follow|save this|link in|werbung|anzeige|hallo ihr|bis zum nächsten|gefällt|instagram|impressum|warenkorb|happy birthday|geburtstag/i;
(async () => {
  const b = await chromium.launch(), naechste = process.argv.includes("--naechste"), A = KB.lade(naechste ? KB.DATEI.replace("-unsigniert", "-naechste-unsigniert") : KB.DATEI), leser = await (await b.newContext({ javaScriptEnabled: false })).newPage(); await leser.route("**/*", r => r.abort());
  const alsText = async h => { await leser.setContent(h, { waitUntil: "commit" }).catch(() => {}); return leser.evaluate(() => document.body.innerText); };
  const F = FAELLE.filter(f => (naechste || !f.naechste) && (!nur || f.n.toLowerCase().includes(String(nur).toLowerCase()))), spuren = Array.from({ length: 5 }, (_, i) => F.filter((f, j) => (f.spur != null ? f.spur : j) % 5 === i));
  const warte = {}; for (const f of F) warte[f.n] = await KB.lauf({ ...f.ein, alsText }, A).catch(e => ({ fehler: String(e.stack || e) })); // erst alle Kurzbefehle, der Leser ist nur einmal da
  await Promise.all(spuren.map(async liste => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", locale: "de-DE" })).newPage(), fehler = []; p.setDefaultTimeout(6000); p.on("pageerror", e => fehler.push(String(e)));
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8800}/index.html`); await p.waitForTimeout(1200); await require("./einfuehrung-weg")(p); const ew = await p.$('#layer [data-a="einwilligung-ok"]'); if (ew) await ew.click(); await p.waitForTimeout(400);
    const db = () => p.evaluate(() => new Promise(r => { const o = indexedDB.open(/TEST/.test(document.title) ? "rezeptbuch-test" : "rezeptbuch", 1); o.onsuccess = () => { const d = o.result, q = d.transaction("kv").objectStore("kv").get("recipes"); q.onsuccess = () => { d.close(); r(q.result || {}); }; }; }));
    for (const f of liste) {
      const n = f.n, s = f.soll, lauf = warte[n]; if (lauf.fehler) { check(n + ": Kurzbefehl läuft", false, lauf.fehler); continue; }
      if (naechste && s.abbruchNaechste !== undefined) check(n + ": Abbruch wie erwartet", !!lauf.abbruch === s.abbruchNaechste, lauf.abbruch); else if (s.abbruch !== undefined) check(n + ": Abbruch wie erwartet", !!lauf.abbruch === s.abbruch, lauf.abbruch); else check(n + ": Kurzbefehl läuft durch", !lauf.abbruch, lauf.abbruch);
      if (s.blog !== undefined) check(n + ": richtiger Blog-Link", (lauf.ablage.match(/###BLOG###\n(.*)/) || ["", ""])[1].trim() === s.blog, lauf.ablage.match(/###BLOG###\n(.*)/));
      const kopf = (lauf.ablage.match(/^REZEPTBUCH\n(.*)\n###TEXT###/) || [])[1], alt = f.ein.ablage || ""; // Nachrichten: welcher Link, welche Seiten, welche Mitteilung
      if (s.link !== undefined) check(n + ": richtiger Link", (kopf == null ? "fehlt" : kopf.trim()) === s.link, lauf.ablage.slice(0, 200));
      if (s.geladen) check(n + ": nur die richtigen Seiten geladen", JSON.stringify(lauf.geladen) === JSON.stringify(s.geladen), lauf.geladen);
      if (s.bleibt) check(n + ": Zwischenablage unverändert", lauf.ablage === alt, lauf.ablage.slice(0, 200)); if (s.kopiertEingang) check(n + ": Eingabe unverändert kopiert", lauf.ablage === f.ein.eingang, lauf.ablage.slice(0, 200));
      if (s.sagt) check(n + ": Mitteilung", s.sagt.test(lauf.meldungen[lauf.meldungen.length - 1] || ""), lauf.meldungen); if (s.ohne) check(n + ": nichts vom Absender", !s.ohne.test(lauf.ablage), lauf.ablage.slice(0, 200));
      if (s.geloescht !== undefined) check(n + ": Video in Fotos " + (s.geloescht ? "gelöscht" : "bleibt"), lauf.geloescht === s.geloescht);
      ["gefragt", "gehoert"].forEach(k => { if (naechste && s[k] !== undefined) check(n + ": " + (k === "gehoert" ? "Ton benutzt" : "Frage vor dem Löschen") + " = " + s[k], lauf[k] === s[k]); });
      if (naechste) check(n + ": nie ungefragt gelöscht, Rezept vorher kopiert", !lauf.geloescht || lauf.gefragt && lauf.ablageBeiFrage === lauf.ablage && /###TON###/.test(lauf.ablage), lauf.meldungen);
      const vor = Object.keys(await db()); await p.evaluate(t => { document.getElementById("layer").innerHTML = '<textarea id="sharetext"></textarea>'; document.getElementById("sharetext").value = t; const x = document.createElement("button"); x.dataset.a = "share-apply"; document.body.appendChild(x); x.click(); x.remove(); }, lauf.ablage); await p.waitForTimeout(800);
      const D = await db(), neu = Object.keys(D).filter(k => !vor.includes(k)), blatt = await p.innerText("#layer").catch(() => "") + "\n" + await p.innerText("#toast").catch(() => "");
      if (s.meldung) check(n + ": Hinweis statt Rezept", s.meldung.test(blatt), blatt.slice(0, 300)); if (s.neu !== undefined) check(n + ": " + s.neu + " neue Rezepte", neu.length === s.neu, [neu.map(k => D[k].recipe.title), blatt.slice(0, 200)]);
      if (!s.zut) { await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; }); continue; }
      const e = s.vorhanden ? Object.values(D).find(x => x.recipe.source && JSON.stringify(x.recipe.source).includes(s.vorhanden)) : D[neu[0]]; if (!e) { check(n + ": Rezept gespeichert", false, [blatt.slice(0, 400), lauf.ablage.slice(0, 300)]); continue; }
      const r = e.recipe, ist = r.ingredients.map(x => [x.name, x.qty, x.unit || ""]), st = r.steps.filter(x => !/^## /.test(x)), offen = ist.slice(), fehlt = [];
      s.zut.forEach(z => { const i = offen.findIndex(x => x[0].toLowerCase().includes(z[0].toLowerCase()) && (z[1] == null || Math.abs((x[1] || 0) - z[1]) < 0.01) && (!z[2] || x[2].toLowerCase() === z[2].toLowerCase())); if (i < 0) fehlt.push(z); else offen.splice(i, 1); });
      check(n + ": alle Zutaten mit Menge", !fehlt.length, { fehlt, ist }); check(n + ": keine falschen Zutaten", !offen.filter(x => !(s.auch && s.auch.test(x[0]))).length, offen);
      if (s.schritte != null) check(n + ": Schritte vollständig (" + s.schritte + ")", st.length >= s.schritte && st.length <= s.schritte + (s.mehr || 0), st); check(n + ": nichts Fremdes in den Schritten", !st.some(x => FREMD.test(x)), st.filter(x => FREMD.test(x))); (s.worte || []).forEach(w => check(n + ": Schritt „" + w + "“ da", st.join(" ").toLowerCase().includes(w.toLowerCase()), st));
      if (s.titel) check(n + ": Titel", s.titel.test(r.title), r.title); if (s.portionen) check(n + ": Portionen", r.servings === s.portionen, r.servings); check(n + ": kein leerer Tipp", !(r.tipps || []).some(x => !x || FREMD.test(x)), r.tipps);
      if (zeige) console.log("   ", r.title, "|", JSON.stringify(ist), "|", JSON.stringify(st)); await p.evaluate(() => { document.getElementById("layer").innerHTML = ""; });
    }
    check("keine Skriptfehler", !fehler.length, fehler);
  }));
  await b.close(); srv.close(); const offen = FAELLE.filter(f => f.naechste).length; console.log(`Kurzbefehl-Wege${naechste ? " (nächste Fassung)" : ` (${offen} bekannte Lücken der ausgelieferten Fassung, in der nächsten behoben)`}: ${F.length} Fälle · ${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ Abbruch " + (e.stack || e)); process.exit(1); });
