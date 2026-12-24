// Teilen Stufe 1.5 (14.12.2026): gepackte Links, Übergabe aus Safari, Einfügen in der App, kürzere Links beim Senden.
// node tools/teilen-test.js docs
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const root = path.resolve(process.argv[2] || "docs");
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p);
  fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(f)); s.end(d); }); }).listen(8769);
const B = "http://127.0.0.1:8769/index.html";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const gepackt = o => zlib.deflateRawSync(Buffer.from(JSON.stringify(o))).toString("base64url");
const morgen = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const liste = { v: 1, typ: "liste", von: "Lena", z: ["2 Zitronen", "Hafermilch"] };
const woche = { v: 1, typ: "woche", von: "Lena", tage: [{ d: morgen(), r: [{ v: 1, t: "Linsensuppe von Lena", z: ["200 g rote Linsen", "1 Zwiebel"], s: ["Zwiebel anbraten.", "Linsen dazugeben und 15 Minuten köcheln lassen."], p: 2 }] }] };
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 300) : "")); } };
async function seite(browser, opts) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: opts.ua, permissions: opts.clip ? ["clipboard-read", "clipboard-write"] : [] });
  if (opts.app) await ctx.addInitScript(() => { Object.defineProperty(navigator, "standalone", { get: () => true }); });
  const p = await ctx.newPage(); const fehler = []; p.on("pageerror", e => fehler.push(String(e)));
  await p.goto(B + (opts.hash || "")); await p.waitForTimeout(1500);
  return { p, ctx, fehler };
}
const text = async p => (await p.innerText("body").catch(() => ""));
(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  // 1. iPhone, Link landet in Safari: erst Übergabe, dann auf Wunsch hier übernehmen
  let s = await seite(browser, { ua: IPHONE, hash: "#z=l." + gepackt(liste) });
  let t = await text(s.p);
  check("Safari auf dem iPhone: Übergabe „Für deine Kombüse“ statt Import", /Für deine Kombüse/.test(t) && /Einkaufsliste von Lena: 2 Einträge/.test(t), t.slice(0, 200));
  check("Übergabe: Knopf „Für meine Kombüse kopieren“ und Anleitung „+“ → „Geteiltes einfügen“", !!(await s.p.$('[data-a="uebergabe-kopieren"]')) && /Für meine Kombüse kopieren/.test(t) && /Geteiltes einfügen/.test(t));
  await s.p.click('[data-a="uebergabe-hier"]'); await s.p.waitForTimeout(900);
  check("„Hier in Safari übernehmen“ zeigt die Vorschau", /Einkaufsliste von Lena/.test(await text(s.p)));
  await s.p.click('[data-a="teil-uebernehmen"]'); await s.p.waitForTimeout(600);
  check("Liste in Safari übernommen", /Hafermilch/.test(await text(s.p)));
  check("Keine Skriptfehler (Safari)", s.fehler.length === 0, s.fehler);
  await s.ctx.close();
  // 2. iPhone, Kombüse vom Home-Bildschirm: gepackter Wochenplan direkt
  s = await seite(browser, { ua: IPHONE, app: true, hash: "#z=w." + gepackt(woche) });
  t = await text(s.p);
  check("In der App: gepackter Wochenplan direkt als Vorschau", /Wochenplan von Lena/.test(t) && !/Für deine Kombüse/.test(t), t.slice(0, 200));
  await s.p.click('[data-a="teil-uebernehmen"]'); await s.p.waitForTimeout(700);
  check("Wochenplan übernommen, Rezept eingeplant", /Linsensuppe von Lena/.test(await text(s.p)));
  await s.ctx.close();
  // 3. In der App: kopierten Link einfügen („+“ → „Geteiltes einfügen“) – Liste und alter Wochenplan-Link
  s = await seite(browser, { ua: IPHONE, app: true, clip: true });
  for (const [name, link, erwartet] of [["gepackte Liste", "#z=l." + gepackt(liste), /Einkaufsliste von Lena/], ["alter Wochenplan-Link", "#w=" + Buffer.from(JSON.stringify(woche)).toString("base64url"), /Wochenplan von Lena/]]) {
    await s.p.evaluate((x) => navigator.clipboard.writeText("Unsere Liste:\nhttp://127.0.0.1:8769/" + x), link);
    await s.p.evaluate(() => { const b = document.querySelector('[data-a="share-paste"]'); if (b) b.click(); else { location.hash = ""; } });
    if (!(await s.p.$('[data-a="share-paste"]'))) { await s.p.evaluate(() => { const b = document.querySelector('[data-t="neu"], #add-neu'); if (b) b.click(); const c = document.querySelector('[data-a="fab-neu"]'); if (c) c.click(); }); await s.p.waitForTimeout(500); await s.p.evaluate(() => document.querySelector('[data-a="share-paste"]').click()); }
    await s.p.waitForTimeout(1000);
    check("Einfügen in der App: " + name, erwartet.test(await text(s.p)), (await text(s.p)).slice(0, 160));
    await s.p.keyboard.press("Escape"); await s.p.waitForTimeout(400);
  }
  check("Keine Skriptfehler (App)", s.fehler.length === 0, s.fehler);
  await s.ctx.close();
  // 4. Senden: Einkaufsliste wird als gepackter, kürzerer Link verschickt
  s = await seite(browser, { ua: IPHONE, app: true });
  await s.p.evaluate((h) => { location.hash = h; }, "z=l." + gepackt({ v: 1, typ: "liste", von: "", z: ["2 Zwiebeln", "1 Knoblauch", "500 g Nudeln", "2 Dosen Tomaten", "Basilikum", "200 g veganer Feta", "1 l Hafermilch", "Brot", "6 Äpfel", "Reis 1 kg", "Kokosmilch", "Tofu natur"] }));
  await s.p.waitForTimeout(900); await s.p.click('[data-a="teil-uebernehmen"]'); await s.p.waitForTimeout(900);
  const gesendet = await s.p.evaluate(async () => { let t = ""; navigator.share = d => { t = (d.text || "") + (d.url ? "\n" + d.url : ""); return Promise.resolve(); }; await new Promise(r => setTimeout(r, 500)); const b = document.querySelector('[data-a="share-list"]'); if (b) b.click(); return t; });
  const neu = (gesendet.match(/https?:\S+/) || [""])[0];
  const alt = "http://127.0.0.1:8769/#l=" + Buffer.from(JSON.stringify({ v: 1, typ: "liste", von: "", z: (gesendet.split("\n\nIn deiner")[0].match(/[^\n]+/g) || []) })).toString("base64url");
  check("Senden: Einkaufsliste als gepackter Link „#z=l.“", /#(?:z=)?l\./.test(neu), gesendet.slice(-200));
  console.log("  Linklänge Einkaufsliste: " + neu.length + " Zeichen");
  await s.ctx.close();
  // 5. Kompletter Ablauf (Jakob 15.12.): Senden mit einem Tipp → Empfängerin tippt den Link (landet in Safari) →
  //    „In meiner Kombüse öffnen“ (kopiert + öffnet die App über webapp://) → App zeigt Vorschau → Übernehmen.
  //    Rückfallweg: App selbst öffnen → „Geteiltes einfügen“.
  const kpaket = { v: 1, typ: "woche", von: "Lena", tage: [{ d: morgen(), r: [{ v: 1, t: "Ofengemüse mit Hummus", z: ["2 Paprika", "1 Zucchini", "200 g Hummus"], s: ["Gemüse schneiden.", "Im Ofen 25 Minuten rösten."], p: 2 }] }] };
  for (const [art, knopf, vorbereiten, erwartet] of [
    ["Einkaufsliste", "share-list", "z=l." + gepackt({ v: 1, typ: "liste", von: "Lena", z: ["3 Zitronen", "Sojajoghurt", "Haferflocken"] }), /Sojajoghurt/],
    ["Wochenplan", "share-plan", "z=w." + gepackt(kpaket), /Ofengemüse mit Hummus/]]) {
    // Sender: Daten haben, dann EIN Tipp auf Teilen
    const snd = await seite(browser, { ua: IPHONE, app: true });
    await snd.p.evaluate((h) => { location.hash = h; }, vorbereiten); await snd.p.waitForTimeout(900);
    await snd.p.click('[data-a="teil-uebernehmen"]'); await snd.p.waitForTimeout(900);
    if (art === "Wochenplan") { await snd.p.evaluate(() => { const b = document.querySelector('[data-t="plan"], [data-a="tab"][data-t="plan"]'); if (b) b.click(); }); await snd.p.waitForTimeout(600); }
    const txt = await snd.p.evaluate(async (k) => { let t = ""; navigator.share = d => { t = (d.text || "") + (d.url ? "\n" + d.url : ""); return Promise.resolve(); }; await new Promise(r => setTimeout(r, 600)); const b = document.querySelector('[data-a="' + k + '"]'); if (b) b.click(); return t; }, knopf);
    const link = (txt.match(/https?:\S+/) || [""])[0];
    check(art + ": ein Tipp auf Teilen liefert kurzen gepackten Link …/t/#", /\/t\/#[lw]\./.test(link), txt.slice(-160));
    await snd.ctx.close();
    // Empfängerin tippt den Link in Nachrichten → Safari lädt nur die kleine Zwischenseite (nicht die App)
    check(art + ": Link zeigt auf die Zwischenseite …/t/", /\/t\/#[lw]\./.test(link), link.slice(0, 80));
    const ctxS = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: IPHONE, permissions: ["clipboard-read", "clipboard-write"] });
    const sp = await ctxS.newPage(); const sf = []; sp.on("pageerror", e => sf.push(String(e)));
    const geladen = []; sp.on("request", r => geladen.push(r.url()));
    await sp.goto(link.replace(/^https?:\/\/[^/]+/, "http://127.0.0.1:8769")); await sp.waitForTimeout(900);
    let st = await text(sp);
    check(art + ": Zwischenseite zeigt Inhalt + „Für meine Kombüse kopieren“, lädt die App nicht", /Für meine Kombüse kopieren/.test(st) && (art === "Einkaufsliste" ? /3 Einträge/.test(st) && /Sojajoghurt/.test(st) : /Ofengemüse mit Hummus/.test(st)) && !geladen.some(u => /index\.html|bls-suche|bergamot/.test(u)), { st: st.slice(0, 160), geladen });
    await sp.click("#oeffnen"); await sp.waitForTimeout(1600);
    const versuch = await sp.evaluate(() => window.__webappVersuch || "");
    const ablage = await sp.evaluate(() => navigator.clipboard.readText().catch(() => ""));
    const appLink = link.replace("t/#", "#z=");
    check(art + ": ein Tipp kopiert den App-Link", ablage === appLink, { ablage: ablage.slice(0, 70), versuch });
    check(art + ": danach steht der Weg „+“ → „Geteiltes einfügen“ da", /Kopiert\.[\s\S]*Geteiltes einfügen/.test(await text(sp)));
    check(art + ": keine Skriptfehler (Zwischenseite)", sf.length === 0, sf);
    // „Keine Kombüse? Hier im Browser ansehen“ → App in Safari, Vorschau direkt (ohne Übergabe-Blatt)
    const ans = await sp.getAttribute("#ansehen", "href");
    const saf = await seite(browser, { ua: IPHONE, hash: ans.replace(/^[^#]*/, "") });
    st = await text(saf.p);
    check(art + ": „Im Browser ansehen“ zeigt direkt die Vorschau", !!(await saf.p.$('[data-a="teil-uebernehmen"]')) && !/Für deine Kombüse/.test(st), st.slice(0, 160));
    await saf.ctx.close(); await ctxS.close();
    // In der installierten App geöffnet (falls iOS die Zwischenseite dort öffnet): sofort weiter zur Vorschau
    const appZ = await seite(browser, { ua: IPHONE, app: true });
    await appZ.p.goto(link.replace(/^https?:\/\/[^/]+/, "http://127.0.0.1:8769")); await appZ.p.waitForTimeout(1800);
    check(art + ": Zwischenseite in der App leitet direkt zur Vorschau", !!(await appZ.p.$('[data-a="teil-uebernehmen"]')), (await text(appZ.p)).slice(0, 120));
    await appZ.ctx.close();
    // a) iOS öffnet die Kombüse mit der Adresse → Vorschau direkt in der App
    const app = await seite(browser, { ua: IPHONE, app: true, hash: appLink.replace(/^[^#]*/, "") });
    st = await text(app.p);
    check(art + ": Kombüse öffnet direkt mit Vorschau (ohne Einfügen)", !!(await app.p.$('[data-a="teil-uebernehmen"]')) && !/Für deine Kombüse/.test(st), st.slice(0, 160));
    await app.p.click('[data-a="teil-uebernehmen"]'); await app.p.waitForTimeout(800);
    if (art === "Wochenplan") { await app.p.evaluate(() => { const b = document.querySelector('[data-t="plan"]'); if (b) b.click(); }); await app.p.waitForTimeout(500); }
    check(art + ": übernommen", erwartet.test(await text(app.p)));
    if (art === "Wochenplan") {
      const rz = await app.p.evaluate(() => new Promise(r => { const q = indexedDB.open("rezeptbuch", 1); q.onsuccess = () => { const g = q.result.transaction("kv").objectStore("kv").get("recipes"); g.onsuccess = () => r(JSON.stringify(g.result || {})); }; }));
      check("Wochenplan: Rezepte sind in der eigenen Kombüse gespeichert (mit Zutaten und Schritten)", /Ofengemüse mit Hummus/.test(rz) && /Hummus/.test(rz) && /rösten/.test(rz), rz.slice(0, 120));
    }
    await app.ctx.close();
    // b) Rückfallweg: Kombüse selbst öffnen → „Geteiltes einfügen“ (Link liegt schon in der Zwischenablage)
    const app2 = await seite(browser, { ua: IPHONE, app: true, clip: true });
    await app2.p.evaluate((x) => navigator.clipboard.writeText(x), appLink);
    await app2.p.evaluate(() => { const b = document.createElement("button"); b.setAttribute("data-a", "share-paste"); document.body.appendChild(b); b.click(); b.remove(); });
    await app2.p.waitForTimeout(1000);
    check(art + ": Rückfallweg „Geteiltes einfügen“ zeigt Vorschau", !!(await app2.p.$('[data-a="teil-uebernehmen"]')), (await text(app2.p)).slice(0, 160));
    check(art + ": keine Skriptfehler (App)", app.fehler.length === 0 && app2.fehler.length === 0, app.fehler.concat(app2.fehler));
    await app2.ctx.close();
  }
  // 6. Rezept über den Link (Jakob 15.12.): kurzer Link …/t/#k.… → Zwischenseite → kopieren → in der App einfügen → gespeichert
  {
    const rp = { v: 1, t: "Bananenbrot von Lena", z: ["3 Bananen", "250 g Mehl", "1 TL Backpulver"], s: ["Bananen zerdrücken und mit Mehl und Backpulver verrühren.", "50 Minuten bei 180 °C backen."], p: 1 };
    const rl = "http://127.0.0.1:8769/t/#k." + gepackt(rp);
    const ctxR = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, userAgent: IPHONE, permissions: ["clipboard-read", "clipboard-write"] });
    const rpg = await ctxR.newPage(); await rpg.goto(rl); await rpg.waitForTimeout(900);
    const rt = await rpg.innerText("body");
    check("Rezept: Zwischenseite zeigt Titel und Zutaten", /Bananenbrot von Lena/.test(rt) && /250 g Mehl/.test(rt), rt.slice(0, 160));
    await rpg.click("#oeffnen"); await rpg.waitForTimeout(500);
    const rk = await rpg.evaluate(() => navigator.clipboard.readText()); await ctxR.close();
    const ra = await seite(browser, { ua: IPHONE, app: true, clip: true });
    await ra.p.evaluate((x) => navigator.clipboard.writeText(x), rk);
    await ra.p.evaluate(() => { const b = document.createElement("button"); b.setAttribute("data-a", "share-paste"); document.body.appendChild(b); b.click(); b.remove(); });
    await ra.p.waitForTimeout(1500);
    const rr = await ra.p.evaluate(() => new Promise(r => { const q = indexedDB.open("rezeptbuch", 1); q.onsuccess = () => { const g = q.result.transaction("kv").objectStore("kv").get("recipes"); g.onsuccess = () => r(JSON.stringify(g.result || {})); }; }));
    check("Rezept: nach dem Einfügen in der eigenen Kombüse gespeichert", /Bananenbrot von Lena/.test(rr) && /backen/.test(rr), (await text(ra.p)).slice(0, 160));
    check("Rezept: keine Skriptfehler", ra.fehler.length === 0, ra.fehler);
    await ra.ctx.close();
  }
  // 7. Großer Wochenplan (7 Gerichte mit Rezepten), Jakob 15.12.: Zwischenseite blieb bei „Einen Moment …“, Kopieren ging nicht.
  //    Geprüft auch ohne DecompressionStream (wie bei Safaris Hänger) – entpackt wird mit eigenem Entpacker.
  {
    const rez = i => ({ v: 1, t: "Gericht " + i + " mit Süßkartoffel & Kichererbsen", z: ["## Teig", "250 g Mehl", "1 Pck. Trockenhefe", "200 ml lauwarmes Wasser", "2 EL Olivenöl", "## Belag", "1 Süßkartoffel", "1 Dose Kichererbsen", "100 g veganer Feta"], s: ["Mehl, Hefe, Wasser und Öl zu einem glatten Teig kneten und 45 Minuten gehen lassen.", "Süßkartoffel würfeln und 25 Minuten bei 200 °C rösten.", "Teig ausrollen, belegen und 15 Minuten backen."], p: 4, u: "https://www.instagram.com/p/ABC" + i + "/" });
    const tag = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const wl = "http://127.0.0.1:8769/t/#w." + gepackt(["Jakob", [0, 1, 2, 3, 4, 5, 6].map(i => [tag(i), [rez(i)]])]);
    const cW = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, userAgent: IPHONE, permissions: ["clipboard-read", "clipboard-write"] });
    await cW.addInitScript(() => { window.DecompressionStream = undefined; });
    const wp = await cW.newPage(); const wf = []; wp.on("pageerror", e => wf.push(String(e)));
    await wp.goto(wl); await wp.waitForTimeout(900);
    const wt = await wp.innerText("body");
    check("Großer Wochenplan: Zwischenseite zeigt 7 Gerichte (ohne DecompressionStream)", /7 Gerichte/.test(wt) && /Gericht 5/.test(wt) && /und 1 weitere/.test(wt) && !/Einen Moment/.test(wt), wt.slice(0, 200));
    await wp.click("#oeffnen"); await wp.waitForTimeout(400);
    const wk = await wp.evaluate(() => navigator.clipboard.readText());
    check("Großer Wochenplan: Kopieren liefert den App-Link", /#z=w\./.test(wk) && wk.length > 300, wk.slice(0, 80));
    check("Großer Wochenplan: keine Skriptfehler (Zwischenseite)", wf.length === 0, wf);
    await cW.close();
    const wa = await seite(browser, { ua: IPHONE, app: true, clip: true });
    await wa.p.evaluate(() => { window.DecompressionStream = undefined; });
    await wa.p.evaluate((x) => navigator.clipboard.writeText(x), wk);
    await wa.p.evaluate(() => { const b = document.createElement("button"); b.setAttribute("data-a", "share-paste"); document.body.appendChild(b); b.click(); b.remove(); });
    await wa.p.waitForTimeout(1200);
    const hatV = !!(await wa.p.$('[data-a="teil-uebernehmen"]'));
    check("Großer Wochenplan: Einfügen zeigt Vorschau", hatV, (await text(wa.p)).slice(0, 160));
    if (hatV) { await wa.p.click('[data-a="teil-uebernehmen"]'); await wa.p.waitForTimeout(1000); }
    const wr = await wa.p.evaluate(() => new Promise(r => { const q = indexedDB.open("rezeptbuch", 1); q.onsuccess = () => { const g = q.result.transaction("kv").objectStore("kv").get("recipes"); g.onsuccess = () => r(Object.values(g.result || {}).map(e => e.recipe.title).join(" | ")); }; }));
    check("Großer Wochenplan: alle 7 Rezepte gespeichert", (wr.match(/Gericht \d/g) || []).length === 7, wr.slice(0, 200));
    check("Großer Wochenplan: keine Skriptfehler (App)", wa.fehler.length === 0, wa.fehler);
    await wa.ctx.close();
  }
  // 8. Wochenplan zweimal auf demselben Gerät (Jakob 15.12.: „0 Rezepte“) und Tag schon vorbei
  {
    const tag = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const rz = (t) => ({ v: 1, t: t, z: ["200 g Linsen", "1 Zwiebel"], s: ["Kochen."], p: 2 });
    const w1 = "#z=w." + gepackt(["", [[tag(0), [rz("Linsencurry")]], [tag(1), [rz("Ofenkürbis")]]]]);
    const ap = await seite(browser, { ua: IPHONE, app: true, hash: w1 });
    const toast = async () => ap.p.evaluate(() => { const t = document.querySelector(".toast"); return t ? t.textContent : ""; });
    await ap.p.click('[data-a="teil-uebernehmen"]'); await ap.p.waitForTimeout(300);
    const t1 = await toast();
    check("Wochenplan erstmals: „2 Gerichte eingeplant, 2 neue Rezepte“", /2 Gerichte eingeplant/.test(t1) && /2 neue Rezepte/.test(t1), t1);
    await ap.p.evaluate((h) => { location.hash = h.slice(1); }, w1); await ap.p.waitForTimeout(1200);
    await ap.p.click('[data-a="teil-uebernehmen"]'); await ap.p.waitForTimeout(300);
    const t2 = await toast();
    check("Wochenplan zweites Mal: sagt „2 waren schon eingeplant“ statt „0“", /2 waren schon eingeplant/.test(t2) && !/^0/.test(t2), t2);
    await ap.p.evaluate((h) => { location.hash = h; }, "z=w." + gepackt(["", [[tag(-2), [rz("Bohnensalat")]]]])); await ap.p.waitForTimeout(1200);
    await ap.p.click('[data-a="teil-uebernehmen"]'); await ap.p.waitForTimeout(300);
    const t3 = await toast();
    const plan = await ap.p.evaluate(() => new Promise(r => { const q = indexedDB.open("rezeptbuch", 1); q.onsuccess = () => { const g = q.result.transaction("kv").objectStore("kv").get("plan"); g.onsuccess = () => r(g.result || {}); }; }));
    check("Tag schon vorbei: fällt weg, Meldung sagt es, Rezept bleibt gespeichert", /1 Tag war schon vorbei/.test(t3) && !Object.keys(plan).some(d => d < tag(0)) && /1 neues Rezept/.test(t3), { t3, tage: Object.keys(plan) });
    check("Wochenplan zweimal: keine Skriptfehler", ap.fehler.length === 0, ap.fehler);
    await ap.ctx.close();
  }
  console.log(ok + " bestanden, " + bad + " fehlgeschlagen");
  await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
