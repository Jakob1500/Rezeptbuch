#!/usr/bin/env node
// Bewegung und Berührung (25.12.2026, Regeln in BEWEGUNG.md): Fenster folgt dem Finger, alles ist unterbrechbar, App ist nie blockiert.
// Aufruf: node tools/bewegung-test.js <docs> [bilder-ordner]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || "docs"), bilder = process.argv[3];
const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
let ok = 0, nein = 0; const check = (n, g, m) => { g ? ok++ : nein++; console.log((g ? "✓ " : "✗ ") + n + (g ? "" : "  → " + JSON.stringify(m))); };
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(path.join(root, p), (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("content-type", T[path.extname(p)] || "application/octet-stream"); s.end(d); }); });
(async () => {
  await new Promise(r => srv.listen(8802, r)); const b = await chromium.launch(), fehler = [];
  const seite = async (o) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", ...o }), p = await c.newPage(); p.on("pageerror", e => fehler.push(String(e)));
    await p.goto("http://127.0.0.1:8802/index.html"); await p.waitForTimeout(1300); const e = (await require("./einfuehrung-weg")(p, true), await p.$('#layer [data-a="einwilligung-ok"]')); if (e) await e.click(); await p.waitForTimeout(900);
    await p.evaluate(() => { layer.innerHTML = ""; coach.innerHTML = ""; }); const cdp = await c.newCDPSession(p);
    return { c, p, w: n => p.waitForTimeout(n), t: (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }),
      akt: (a, d) => p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]),
      y: s => p.evaluate(s => { const e = document.querySelector(s || "#layer .sheet"); return e ? new DOMMatrix(getComputedStyle(e).transform).m42 : null; }, s), oben: () => p.evaluate(() => Math.round(document.querySelector("#layer .sheet").getBoundingClientRect().top)) };
  };
  const s = await seite(), { p, w, t, akt, y, oben } = s;
  const zug = async (y0, weg, ms, ende = true) => { const n = 8; await t("touchStart", 195, y0); for (let i = 1; i <= n; i++) { await t("touchMove", 195, y0 + weg * i / n); await w(ms / n); } if (ende) await t("touchEnd"); };
  const auf = async () => { await akt("settings"); await w(550); };
  // Fenster
  await akt("settings"); await w(60); const mitte = await y(); check("Fenster gleitet herein", mitte > 5, mitte); await w(500); check("… und kommt an", (await y()) === 0, await y());
  let o = await oben(); await zug(o + 12, 200, 300, false); check("Fenster folgt dem Finger 1:1", Math.abs((await y()) - 200) < 3, await y()); check("Hintergrund wird dabei heller", +(await p.evaluate(() => getComputedStyle(document.querySelector("#layer .schleier")).opacity)) < .85);
  await w(120); await t("touchMove", 195, o + 30); await w(120); await t("touchEnd"); const sprung = await y(); check("Zurückgezogen: bleibt offen, springt nicht", sprung !== null && sprung < 30, sprung); await w(400); check("… und liegt wieder richtig", (await y()) === 0);
  await zug(o + 12, 30, 200); await w(400); check("Kurz und langsam: bleibt offen", (await y()) === 0, await y());
  await t("touchStart", 195, o + 12); for (let i = 1; i < 4; i++) await t("touchMove", 195, o + 12 + i * 25); await t("touchEnd"); await w(20); // 75 px in rund 100 ms
  check("Kurzer Schwung schließt", !(await p.$("#layer .sheet"))); check("App ist sofort frei, während das Fenster hinausgleitet", await p.evaluate(() => !!document.elementFromPoint(195, 780).closest("#tabs, .tabbar, #app"))); await w(350); check("Nichts bleibt zurück", await p.evaluate(() => !document.getElementById("layer-aus").innerHTML));
  await auf(); o = await oben(); await zug(o + 12, 220, 500); await w(20); check("Weit und langsam schließt", !(await p.$("#layer .sheet")));
  await w(350); await akt("settings"); await w(90); const h1 = await y(); await t("touchStart", 195, 780); await w(60); const h2 = await y(); await w(200); const h3 = await y(); check("Mitten im Gleiten greifbar: hält unter dem Finger", h1 > 3 && h2 > 3 && h2 <= h1 && h2 === h3, [h1, h2, h3]); await t("touchEnd"); await w(400); check("Losgelassen: gleitet fertig", (await y()) === 0, await y());
  await akt("close-sheet"); await akt("settings"); await w(500); check("Schließen und gleich wieder öffnen geht", (await y()) === 0 && !(await p.evaluate(() => document.getElementById("layer-aus").innerHTML)), await y());
  await akt("info"); await w(450); await p.evaluate(() => { document.querySelector("#layer .sheet").scrollTop = 300; }); await akt("close-sheet"); check("Beim Hinausgleiten springt der Inhalt nicht nach oben", await p.evaluate(() => Math.round(document.querySelector("#layer-aus .sheet").scrollTop)) === 300); check("Abbild ist weder anklickbar noch vorlesbar", await p.evaluate(() => { const a = document.getElementById("layer-aus"); return !a.querySelector("[id],[data-a]") && a.firstElementChild.inert && a.firstElementChild.getAttribute("aria-hidden") === "true"; })); await w(350);
  await akt("settings"); await w(450); await akt("profil"); check("Fenster → Fenster: nur der Inhalt wechselt", (await y()) === 0, await y()); await p.keyboard.press("Escape"); check("Taste: schließt ohne Bewegung", await p.evaluate(() => !document.getElementById("layer").innerHTML && !document.getElementById("layer-aus").innerHTML));
  // Meldung
  const melden = () => akt("einwilligung-ok"); await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.resolve(); });
  await akt("tab", { t: "einkauf" }); await w(100); await p.fill("#extra-q", "Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen"); await akt("extra-add"); await w(200); check("Langes Wort ragt nicht heraus (Einkauf)", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("#app .row .title, #app .row .main")].every(e => e.scrollWidth <= e.clientWidth + 1)));
  await p.evaluate(() => { document.querySelectorAll(".toast").forEach(x => x.remove()); }); await akt("extra-weg", { i: "0", k: "0", id: "0" }); await w(60); let m = await p.$(".toast"); if (!m) { await akt("copy-list"); await w(60); m = await p.$(".toast"); }
  check("Meldung erscheint", !!m); if (m) { await w(450); const r = await m.boundingBox(); await t("touchStart", r.x + 20, r.y + 15); for (let i = 1; i < 6; i++) { await t("touchMove", r.x + 20, r.y + 15 + i * 10); await w(12); } await t("touchEnd"); await w(300); check("Meldung lässt sich wegwischen", !(await p.$(".toast")), await p.evaluate(() => (document.querySelector(".toast") || {}).outerHTML)); }
  // Plus-Menü
  await akt("tab", { t: "rezepte" }); await w(150); await p.evaluate(() => { layer.innerHTML = ""; coach.innerHTML = ""; }); await p.tap(".fab"); await w(250); check("Plus-Menü offen", !!(await p.$(".fabmenu"))); await p.tap(".fab"); check("Plus-Menü: sofort frei beim Schließen", !(await p.$('.fabmenu [data-a]'))); await w(200); check("… danach weg", !(await p.$(".fabmenu"))); await p.tap(".fab"); await p.tap(".fab"); await p.tap(".fab"); await w(250); check("Dreimal schnell getippt: offen", !!(await p.$('.fabmenu [data-a="fab-neu"]')) && (await p.$$(".fabmenu")).length === 1); await p.tap(".fab"); await w(200);
  // Langes Drücken trotz schrumpfender Kachel, auch genau an der Kante des Symbols
  for (const d of [0.4, 3, 12]) { await akt("tab", { t: "rezepte" }); await w(150); await p.evaluate(() => { layer.innerHTML = ""; coach.innerHTML = ""; const f = document.querySelector('[data-a="kachel-fertig"]'); if (f) f.click(); document.querySelector(".kacheln .kachel").scrollIntoView({ block: "center" }); }); await w(250);
    const q = await (await p.$(".kacheln .kachel .ki")).boundingBox(); await p.mouse.move(q.x + d, q.y + q.height / 2); await p.mouse.down(); await w(250); await p.mouse.move(q.x + d + 0.01, q.y + q.height / 2); await w(500); await p.mouse.up(); await w(100);
    check("Kachel lange drücken, " + d + " px neben der Symbolkante", await p.evaluate(() => /Kacheln anpassen/.test(document.body.innerText))); await w(450); }
  await p.evaluate(() => { const f = document.querySelector('[data-a="kachel-fertig"]'); if (f) f.click(); });
  // Druck-Rückmeldung in allen Bereichen und Aussehen
  // Jeder Knopf muss beim Drücken sichtbar nachgeben – und nach einem ganz kurzen Tipp (20 ms) noch zu sehen sein
  const druck = () => p.evaluate(() => [...document.querySelectorAll("button, .row[data-a]")].filter(b => b.offsetWidth && !b.disabled && !b.matches(".punkt")).filter(b => { b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true })); const gut = b.getAnimations().some(a => a.effect.getKeyframes().some(k => k.scale && +k.scale < 1)); b.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, isPrimary: true })); return !gut; }).map(b => b.className + "|" + b.dataset.a));
  for (const r of ["rezepte", "kategorien", "einkauf", "vorrat", "neu"]) { await akt("tab", { t: r }); await w(150); await p.evaluate(() => { layer.innerHTML = ""; coach.innerHTML = ""; }); const d = await druck(); check("Knöpfe reagieren beim Drücken: " + r, !d.length, d.slice(0, 5)); }
  const css = fs.readFileSync(path.join(root, "index.html"), "utf8"); check("Keine verbotenen Bewegungen (transition: all, scale(0), ease-in)", !/transition:\s*all\b/.test(css) && !/scale\(0\)/.test(css) && !/(transition|animation)[^;}]*\bease-in(?!-out)/.test(css.slice(0, css.indexOf("</style>"))));
  // Küche und Kochmodus: hinein und sofort wieder hinaus
  await akt("tab", { t: "rezepte" }); const id = await p.evaluate(() => (document.querySelector('[data-a="open"][data-id]') || { dataset: {} }).dataset.id); check("Rezept gefunden", !!id);
  if (id) { await akt("open", { id }); await w(700); await p.evaluate(() => { layer.innerHTML = ""; coach.innerHTML = ""; }); await akt("cook", { id }); await w(60); check("Kochmodus gleitet herein", (await y("#layer .cook")) > 5, await y("#layer .cook")); await w(500); await akt("cook-next"); check("Schrittwechsel ohne Bewegung", (await y("#layer .cook")) === 0); if (bilder) await p.screenshot({ path: path.join(bilder, "koch.png") }); await akt("cook-close"); check("Kochmodus zu: App sofort frei", !(await p.evaluate(() => document.getElementById("layer").innerHTML))); await w(350); }
  await s.c.close();
  // Bewegung reduzieren
  const r = await seite({ reducedMotion: "reduce" }); await r.akt("settings"); await r.w(40); check("Bewegung reduzieren: Fenster blendet nur ein", (await r.y()) === 0, await r.y()); await r.w(200); await r.akt("close-sheet"); check("… und blendet nur aus", (await r.y("#layer-aus .sheet")) === 0, await r.y("#layer-aus .sheet")); await r.c.close();
  check("Keine Skriptfehler", !fehler.length, fehler); console.log(`\n${ok} bestanden, ${nein} fehlgeschlagen`); await b.close(); srv.close(); process.exit(nein ? 1 : 0);
})();
