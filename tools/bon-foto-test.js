// Kassenbon-Fotos in der gebauten App lesen (24.12.2026). node tools/bon-foto-test.js docs <ordner mit f0.jpg … und fotos.json: [{soll:[Schlüssel], laden}]>
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), root = path.resolve(process.argv[2]), ord = process.argv[3];
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.wasm$/.test(f) ? "application/wasm" : /json|manifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(path.join(root, p), (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(p)); s.end(d); }); }).listen(8787);
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block", locale: "de-DE" })).newPage(), extern = [], fehler = [];
  p.on("request", r => { if (!/127\.0\.0\.1|^blob:|^data:/.test(r.url())) extern.push(r.url()); }); p.on("pageerror", e => fehler.push(String(e)));
  await p.goto("http://127.0.0.1:8787/index.html"); await p.waitForTimeout(2500); const ew = (await require("./einfuehrung-weg")(p), await p.$('#layer [data-a="einwilligung-ok"]')); if (ew) { await ew.click(); await p.waitForTimeout(500); }
  const zu = () => p.evaluate(() => { document.getElementById("layer").innerHTML = ""; const c = document.getElementById("coach"); if (c) c.innerHTML = ""; }); await zu();
  await p.click('[data-a="settings"]'); await p.waitForTimeout(300); await p.click('[data-a="einstell"][data-k="funktionen"]'); await p.waitForTimeout(300); if (await p.getAttribute('#layer [data-f="bon"]', "aria-checked") !== "true") await p.click('#layer [data-f="bon"]'); await zu(); await p.click('.tabbar [data-t="vorrat"]'); await p.waitForTimeout(300); await zu();
  let ok = 0, n = 0, falsch = 0, laden = 0, zeit = []; const soll = JSON.parse(fs.readFileSync(path.join(ord, "fotos.json"), "utf8")), m = [];
  for (let i = 0; i < soll.length; i++) {
    const [wahl] = await Promise.all([p.waitForEvent("filechooser"), p.click('#app [data-a="bon"]').then(() => require("./kamera-ja")(p))]), t = Date.now(); await wahl.setFiles(path.join(ord, "f" + i + ".jpg"));
    await p.waitForFunction(() => { const h = document.querySelector("#layer h2"); return h && !/wird gelesen/.test(h.textContent); }, null, { timeout: 100000 }); zeit.push(Date.now() - t);
    const e = await p.evaluate(() => ({ h: document.querySelector("#layer h2").textContent, laden: (document.querySelector("#layer p.small") || {}).textContent, z: [...document.querySelectorAll("#layer .bonliste .row")].map(x => x.querySelector("[data-k]").dataset.k + " ← " + x.querySelector(".sub").textContent), rest: document.querySelector("#layer").innerText.match(/Nicht zugeordnet.*/) }));
    const V = require("../kern/vorrat-kern.js"), keys = e.z.map(z => z.split(" ← ")[0]), GLEICH = { "rapsöl": "öl", erdnussmus: "erdnussbutter", kirschtomate: "tomate" }, s = [...new Set(soll[i].soll.map(k => GLEICH[k] || k))], namen = s; namen.forEach(x => { n++; if (keys.includes(x)) ok++; else m.push("f" + i + " fehlt " + x + (e.rest ? " (" + e.rest[0].slice(0, 110) + ")" : "")); }); keys.forEach((x, k) => { if (!namen.includes(x)) { falsch++; m.push("f" + i + " falsch " + e.z[k]); } });
    if ((e.laden || "").includes(soll[i].laden)) laden++; else m.push("f" + i + " Laden " + soll[i].laden + " ≠ " + String(e.laden).slice(0, 60)); if (process.argv[4] && i === 5) await p.screenshot({ path: process.argv[4] }); await zu();
  }
  console.log(m.join("\n")); zeit.sort((a, b) => a - b); console.log(`Lebensmittel ${ok}/${n}, falsch ${falsch}, Laden ${laden}/${soll.length}, Zeit Mitte ${zeit[zeit.length >> 1]} ms, längste ${zeit.at(-1)} ms, fremde Abrufe ${extern.length}, Fehler ${fehler.length} ${fehler[0] || ""}`);
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
