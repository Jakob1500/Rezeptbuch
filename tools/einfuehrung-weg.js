// Für die Tests: Einführung überspringen, danach steht die Einwilligung da. Mit hinweise = true gelten vorher alle Hinweiskarten als gesehen (sonst legen sie sich beim ersten Öffnen über den Test).
const KARTEN = [...require("fs").readFileSync(require("path").join(__dirname, "../app/js/07-anleitungen.js"), "utf8").matchAll(/^    (\w+): \{ t: "/gm)].map(m => m[1]);
module.exports = async (p, hinweise) => {
  const ende = () => p.evaluate(() => { const x = document.querySelector('#layer [data-a="einf-ende"]'); if (x) x.click(); return !!x; });
  if (hinweise && await p.$('#layer [data-a="einf-ende"]')) {
    await p.evaluate(async k => { const n = (await indexedDB.databases()).map(d => d.name).filter(x => /^rezeptbuch/.test(x))[0]; await new Promise(r => { const o = indexedDB.open(n); o.onsuccess = () => { const t = o.result.transaction("kv", "readwrite"), st = t.objectStore("kv"), g = st.get("meta"); g.onsuccess = () => { const m = g.result || {}; m.guides = Object.assign({}, m.guides); k.forEach(x => { if (x !== "teilen" && x !== "installieren") m.guides[x] = true; }); st.put(m, "meta"); }; const q = st.get("kompass"), h = new Date(); q.onsuccess = () => st.put(Object.assign({ l: [], ziele: [] }, q.result, { tipp: [h.getFullYear(), String(h.getMonth() + 1).padStart(2, "0"), String(h.getDate()).padStart(2, "0")].join("-") }), "kompass"); t.oncomplete = () => { o.result.close(); r(); }; }; }); }, KARTEN);
    await p.reload(); await p.waitForSelector('#layer [data-a="einf-ende"]', { timeout: 8000 });
  }
  if (await ende()) await p.waitForTimeout(400);
};
