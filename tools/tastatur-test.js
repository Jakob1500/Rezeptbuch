// Tastatur am iPhone nachgestellt: Das sichtbare Bild wird kleiner und rutscht nach oben, die Seite selbst bleibt gleich groß (26.12.2026). node tools/tastatur-test.js docs [bildordner]
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2] || "docs"), bilder = process.argv[3];
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(path.join(root, p), (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(p)); s.end(d); }); }).listen(8823);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 400) : "")); } };
(async () => {
  const b = await chromium.launch();
  for (const [w0, h0, tast] of [[390, 844, 336], [320, 568, 253]]) {
    const c = await b.newContext({ viewport: { width: w0, height: h0 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: "block", locale: "de-DE" }), p = await c.newPage(), fehler = []; p.setDefaultTimeout(6000); p.on("pageerror", e => fehler.push(String(e))); const w = ms => p.waitForTimeout(ms), G = w0 + " px: ";
    await p.addInitScript(() => { const v = new EventTarget(); let h = innerHeight, t = 0; Object.defineProperties(v, { height: { get: () => h }, offsetTop: { get: () => t }, scale: { get: () => 1 }, width: { get: () => innerWidth } }); Object.defineProperty(window, "visualViewport", { value: v }); window.tast = (hoehe, oben) => { h = innerHeight - hoehe; t = oben; v.dispatchEvent(new Event("resize")); v.dispatchEvent(new Event("scroll")); }; });
    await p.goto("http://127.0.0.1:8823/index.html"); await p.waitForSelector("#layer .einf"); await w(500);
    const bild = async n => { if (bilder) await p.screenshot({ path: path.join(bilder, `tast-${w0}-${n}.png`), clip: await p.evaluate(() => ({ x: 0, y: visualViewport.offsetTop, width: innerWidth, height: visualViewport.height })) }); };
    // Was sieht man im sichtbaren Teil? Überall muss die Ebene selbst liegen, das Feld frei stehen, der Fuß sichtbar sein
    const lage = (feld, ebene) => p.evaluate(([feld, ebene]) => { const v = visualViewport, o = v.offsetTop, u = o + v.height, f = document.querySelector(feld).getBoundingClientRect(), E = document.querySelector(ebene), m = [3, .25, .5, .75, .995].map(y => { const e = document.elementFromPoint(innerWidth / 2, y === 3 ? o + 3 : o + v.height * y); return !!e && E.contains(e); }), mx = document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2), er = E.getBoundingClientRect(); return { fremd: m.filter(x => !x).length, frei: f.top >= o && f.bottom <= u && !!mx && (mx === document.querySelector(feld) || document.querySelector(feld).contains(mx)), er: [Math.round(er.top - o), Math.round(er.bottom - u)], app: getComputedStyle(document.querySelector("#app")).visibility, leiste: getComputedStyle(document.querySelector(".tabbar")).visibility }; }, [feld, ebene]);
    const auf = async (feld, oben) => { await p.evaluate(f => { const x = document.querySelector(f); x.scrollIntoView({ block: "nearest" }); x.focus(); }, feld); await p.evaluate(([t, o]) => tast(t, o), [tast, oben]); await w(420); };
    const zu = async () => { await p.evaluate(() => { document.activeElement.blur(); tast(0, 0); }); await w(420); };
    const heil = e => p.evaluate(e => { const r = document.querySelector(e).getBoundingClientRect(); return !document.documentElement.classList.contains("tastatur") && r.top === 0 && Math.round(r.bottom) === innerHeight && scrollY === 0; }, e);
    // Einführung: Seite für Seite, jedes Eingabefeld
    let felder = 0; for (let i = 0; i < 25; i++) {
      const s = await p.evaluate(() => (document.querySelector("#layer .einfbody") || { dataset: {} }).dataset.k || (document.querySelector("#layer .kueche") ? "kueche" : "")); if (!s || s === "einwilligung") break;
      if (s === "kueche") { await p.evaluate(() => document.querySelector('[data-a="kueche-skip"]').click()); await w(450); continue; }
      for (const f of await p.$$eval('#layer .einf input:not([type=checkbox]):not([type=radio]), #layer .einf textarea', l => l.map(x => "#" + x.id))) for (const oben of [0, 160]) {
        felder++; const vor = s; await auf(f, oben); const l = await lage(f, "#layer .einf"); check(G + `Einführung „${s}“ ${f}, Bild ${oben} verschoben: nur diese Seite, Feld frei`, !l.fremd && l.frei && !l.er[0] && !l.er[1] && l.app === "hidden", l); if (oben) await bild(s);
        await p.keyboard.type("Mia"); await w(80); check(G + `„${s}“: Tippen bleibt auf der Seite, Text steht da`, await p.evaluate(([f, v]) => document.querySelector("#layer .einfbody").dataset.k === v && /Mia/.test(document.querySelector(f).value), [f, vor])); await p.evaluate(f => { const x = document.querySelector(f); x.value = ""; x.dispatchEvent(new Event("input", { bubbles: true })); }, f); await zu(); check(G + `„${s}“: danach wieder ganz`, await heil("#layer .einf"));
      }
      await p.evaluate(() => document.querySelector('[data-a="einf-weiter"]').click()); await w(450);
    }
    check(G + "Felder in der Einführung gefunden", felder >= 4, felder);
    await p.evaluate(() => { const e = document.querySelector('[data-a="einf-ende"]'); if (e) e.click(); }); await w(400); await p.evaluate(() => { const e = document.querySelector('#layer [data-a="einwilligung-ok"]'); if (e) e.click(); }); await w(700); const leer = () => p.evaluate(() => { document.getElementById("layer").innerHTML = ""; document.getElementById("coach").innerHTML = ""; }); await leer();
    const akt = async (a, d) => { await leer(); await p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d || {}); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]); await w(500); await p.evaluate(() => { document.getElementById("coach").innerHTML = ""; }); };
    // Fenster: Profil, Küche-Geräte, Mahlzeit
    for (const [n, a, d, f] of [["Ich & Haushalt", "profil", {}, "#pname"], ["Ich & Haushalt, Zutaten", "profil", {}, "#ohne-immer-q"], ["Einstellungen", "settings", {}, "#layer input"], ["Mahlzeit", "kp-mahl", {}, "#kp-was"]]) {
      await akt(a, d); if (!(await p.$(f))) { check(G + n + ": Feld da", false, f); continue; } for (const oben of [0, 160]) { await auf(f, oben); const l = await lage(f, "#layer .scrim"); check(G + `${n}, Bild ${oben} verschoben: Feld frei, Leiste weg`, l.frei && !l.fremd && l.leiste === "hidden", l); if (oben) await bild(a + f.slice(1).replace(/\W/g, "")); await zu(); check(G + n + ": danach wieder ganz", await heil("#layer .scrim")); }
    }
    // Küche: eigenes Gerät eintippen
    await akt("kueche-profil"); if (!(await p.$("#layer .kueche"))) await akt("kueche"); for (let i = 0; i < 12 && await p.$("#layer .kueche") && !(await p.$("#kueche-q")); i++) { await p.evaluate(() => { const x = document.querySelector('[data-a="kueche-weiter"]'); if (x) x.click(); }); await w(250); }
    if (await p.$("#kueche-q")) { await auf("#kueche-q", 160); const l = await lage("#kueche-q", "#layer .kueche"); check(G + "Küche, eigenes Gerät: Feld frei, nur die Küche", l.frei && !l.fremd && l.app === "hidden", l); await bild("kueche"); await zu(); check(G + "Küche: danach wieder ganz", await heil("#layer .kueche")); } else check(G + "Küche: Feld gefunden", false);
    // Ohne Fenster: Suche auf der Startseite bleibt, wo sie ist
    await leer(); await akt("fab-neu"); if (await p.$("#paste")) { await auf("#paste", 0); check(G + "Hinzufügen: Leiste weg beim Tippen", await p.evaluate(() => getComputedStyle(document.querySelector(".tabbar")).visibility === "hidden")); await zu(); check(G + "Hinzufügen: Leiste wieder da", await p.evaluate(() => getComputedStyle(document.querySelector(".tabbar")).visibility === "visible")); }
    check(G + "keine Fehler", !fehler.length, fehler); await c.close();
  }
  await b.close(); srv.close(); console.log(`${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ Abbruch " + e); process.exit(1); });
