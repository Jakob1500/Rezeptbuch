// Selbst bearbeitete Rezepte: Eigenes bleibt immer, Neues kommt dazu, die Meldung sagt, was wirklich passiert ist (27.12.2026)
// node tools/bearbeiten-test.js <docs-ordner>
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[2] || "docs");
const typ = f => /\.html$/.test(f) ? "text/html" : /\.js$/.test(f) ? "text/javascript" : /\.json|webmanifest$/.test(f) ? "application/json" : "application/octet-stream";
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; fs.readFile(path.join(root, p), (e, d) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader("Content-Type", typ(p)); s.end(d); }); }).listen(8859);
let ok = 0, bad = 0; const check = (n, c, i) => { if (c) { ok++; console.log("✓ " + n); } else { bad++; console.log("✗ " + n + (i !== undefined ? "  → " + JSON.stringify(i).slice(0, 700) : "")); } };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block", locale: "de-DE", permissions: ["clipboard-read", "clipboard-write"] });
  const p = await c.newPage(), fehler = []; p.on("pageerror", e => fehler.push(String(e))); p.setDefaultTimeout(6000);
  await p.goto("http://127.0.0.1:8859/"); await p.waitForTimeout(1500);
  const w = ms => p.waitForTimeout(ms || 400);
  const ew = (await require("./einfuehrung-weg")(p, true), await p.$('#layer [data-a="einwilligung-ok"]')); if (ew) { await ew.click(); await w(800); }
  const zu = () => p.evaluate(() => { for (const i of ["layer", "coach"]) { const x = document.getElementById(i); if (x) x.innerHTML = ""; } });
  const klick = (a, d = {}) => p.evaluate(([a, d]) => { const x = document.createElement("button"); x.dataset.a = a; Object.assign(x.dataset, d); document.body.appendChild(x); x.click(); x.remove(); }, [a, d]);
  const db = () => p.evaluate(() => new Promise(r => { const o = indexedDB.open(/TEST/.test(document.title) ? "rezeptbuch-test" : "rezeptbuch"); o.onsuccess = () => { const q = o.result.transaction("kv").objectStore("kv").get("recipes"); q.onsuccess = () => { o.result.close(); r(q.result || {}); }; }; }));
  const teilen = async (id, text, extra = "") => { await zu(); await p.evaluate(t => navigator.clipboard.writeText(t), "REZEPTBUCH\nhttps://www.instagram.com/reel/" + id + "/\n###TEXT###\n" + text + extra); await klick("share-paste"); await w(900); return hol(id); };
  const hol = async id => { await w(500); return Object.values(await db()).filter(x => JSON.stringify(x.input || {}).includes("/" + id + "/"))[0]; };
  const toast = () => p.locator(".toast").allInnerTexts().then(x => x.join(" ")).catch(() => "");
  const zeilen = r => r.ingredients.map(i => [i.qty, i.unit, i.name, i.note, i.group].map(x => x == null ? "" : x).join("|"));
  const bearbeiten = async (e, f) => { await zu(); await klick("edit", { id: e.id }); await w(); if (f) await f(); await p.click('[data-a="edit-save"]'); await w(); return Object.values(await db()).filter(x => x.id === e.id)[0]; };
  const setze = async (feld, f) => p.fill(feld, f(await p.inputValue(feld)));
  const ergaenze = async (e, text) => { await zu(); await klick("add-text", { id: e.id }); await w(); await p.fill("#addtext", text); await p.click('[data-a="add-text-save"]'); await w(250); const t = await toast(); await w(500); return [(await db())[e.id], t]; };

  const KUCHEN = "Apfelkuchen\n\nZutaten:\nTeig:\n250 g Mehl\n125 g Butter\n80 g Zucker\n\nBelag:\n5 Äpfel\n2 EL Zucker\n1 TL Zimt\n\nZubereitung:\n1. Mehl, Butter und Zucker verkneten.\n2. Äpfel schälen und auf den Teig legen.\n3. 45 Minuten bei 180 Grad backen.";
  let e = await teilen("BTEINS", KUCHEN), v = zeilen(e.recipe);
  check("Rezept hat Gruppen", /\|Teig$/.test(v[0]) && /\|Belag$/.test(v[4]), v);
  e = await bearbeiten(e); check("Speichern ohne Änderung ändert nichts", JSON.stringify(v) === JSON.stringify(zeilen(e.recipe)) && !e.edit, e.edit);
  e = await bearbeiten(e, () => setze("#edIng", x => x.replace("250 g", "300 g") + "\n1 Prise Nelken")); let n = zeilen(e.recipe);
  check("Menge ändern: Gruppen bleiben", n.length === 7 && /^300\|g\|.*\|Teig$/.test(n[0]) && n[4] === v[4] && /Nelken.*\|Belag$/.test(n[6]), n);
  check("Nur Geändertes gemerkt (Schritte nicht)", e.edit && e.edit.ingredients && !e.edit.steps, e.edit);
  e = await bearbeiten(e, () => setze("#edIng", x => x.replace("## Belag", "## Obst"))); check("Gruppe umbenennen", /\|Obst$/.test(zeilen(e.recipe)[4]), zeilen(e.recipe));
  e = await bearbeiten(e, () => setze("#edIng", x => x.replace(/^## .*\n/gm, ""))); check("Gruppen selbst entfernen bleibt möglich", e.recipe.ingredients.length === 7 && e.recipe.ingredients.every(i => !i.group), zeilen(e.recipe));

  e = await teilen("BTERS", KUCHEN.replace("Apfelkuchen", "Omas Apfelkuchen")); await zu(); const bn = e.recipe.ingredients.findIndex(i => /Butter/.test(i.name)); await klick("ersatz-nehmen", { id: e.id, n: String(bn), k: "0" }); await w(); e = await hol("BTERS");
  check("„Ersatz nehmen“ behält die Gruppen", !/^Butter$/.test(e.recipe.ingredients[bn].name) && e.recipe.ingredients[bn].group === "Teig" && e.recipe.ingredients[4].group === "Belag", zeilen(e.recipe));
  const KURZ = "Zucchini-Pfanne\n\nZutaten:\n2 Zucchini\n200 g Feta\n1 Zwiebel";
  e = await teilen("BTZWEI", KURZ); e = await bearbeiten(e, () => setze("#edIng", x => x.replace("200 g", "150 g")));
  e = await teilen("BTZWEI", KURZ, "\n###TON###\nZuerst die Zucchini in Scheiben schneiden. Dann mit der Zwiebel anbraten. Zum Schluss den Feta darüber bröseln.");
  check("Nach dem Bearbeiten mit Ton geteilt: Schritte kommen dazu, eigene Menge bleibt", e.recipe.steps.length === 3 && e.recipe.ingredients.some(i => /Feta/.test(i.name) && i.qty === 150), e.recipe.steps);
  let t; [e, t] = await ergaenze(e, "Zutaten:\n2 Zucchini\n200 g Feta\n1 Zwiebel\n3 EL Olivenöl\n1 TL Oregano");
  check("Fehlenden Text einfügen: neue Zutaten kommen dazu, eigene Menge bleibt", e.recipe.ingredients.length === 5 && e.recipe.ingredients.some(i => i.qty === 150) && !e.recipe.ingredients.some(i => /Feta/.test(i.name) && i.qty === 200) && /ergänzt/.test(t), [t, zeilen(e.recipe)]);
  [e, t] = await ergaenze(e, "Danke fürs Zuschauen und bis bald!"); check("Nichts Neues im Text: ehrliche Meldung", /Nichts Neues/.test(t), t);

  e = await teilen("BTDREI", KURZ.replace("Zucchini-Pfanne", "Zucchini-Auflauf")); e = await bearbeiten(e, () => p.fill("#edSteps", "Alles in die Form geben.\nIch backe es immer 35 Minuten."));
  [e, t] = await ergaenze(e, "Zubereitung:\n1. Zucchini in Scheiben schneiden.\n2. Mit Zwiebel anbraten.\n3. Feta darüber bröseln.");
  check("Eigene Zubereitung wird nie überschrieben, Meldung sagt es", JSON.stringify(e.recipe.steps) === JSON.stringify(["Alles in die Form geben.", "Ich backe es immer 35 Minuten."]) && /bleibt/.test(t), [t, e.recipe.steps]);

  const hand = async x => { await zu(); await klick("back"); await w(); await klick("tab", { t: "neu" }); await w(); await zu(); await p.fill("#paste", x); await p.click('#app [data-a="analyse"]'); await w(); const da = await p.$('[data-a="save-draft"]'); if (da) await da.click(); await w(700); return Object.keys(await db()); };
  const S1 = "Tomatensuppe\n\nZutaten:\n800 g Tomaten\n1 Zwiebel\n200 ml Sahne\n\nZubereitung:\n1. Zwiebel anbraten.\n2. Tomaten zugeben und 20 Minuten köcheln.\n3. Mit Sahne pürieren.", S2 = "Tomatensuppe\n\nZutaten:\n1 kg Tomaten\n400 ml Kokosmilch\n2 EL rote Currypaste\n\nZubereitung:\n1. Currypaste anrösten.\n2. Tomaten und Kokosmilch zugeben und 25 Minuten kochen.";
  const a = await hand(S1), z = await hand(S2); check("Zwei verschiedene „Tomatensuppe“ sind zwei Rezepte, die erste ID bleibt", a.includes("t:tomatensuppe") && z.length === a.length + 1 && z.includes("t:tomatensuppe-2"), z);
  const d1 = await hand(S1), d2 = await hand(S2); check("Dasselbe noch einmal eingefügt ist keins", d1.length === z.length && d2.length === z.length, d2);
  const vor = Object.keys(await db()).length; await hand("Zwei Dips für die Party\n\n1. Rote-Bete-Hummus\nZutaten:\n400 g Kichererbsen\n1 Rote Bete\n2 EL Tahin\nZubereitung:\nAlles fein pürieren.\nMit Salz abschmecken.\n\n2. Avocado-Dip\nZutaten:\n2 Avocados\n1 Limette\n100 g Joghurt\nZubereitung:\nAvocados zerdrücken.\nMit Limettensaft und Joghurt verrühren.");
  const frage = await p.$('[data-a="mehrere-save"]'); if (frage) await frage.click(); await w(900); const R2 = Object.values(await db()); check("Zwei Rezepte in einem Text: gefragt und einzeln gespeichert", !!frage && R2.length === vor + 2 && R2.some(x => /Hummus/.test(x.recipe.title) && x.recipe.ingredients.some(i => /Tahin/.test(i.name)) && !x.recipe.ingredients.some(i => /Avocado|Limette/.test(i.name))) && R2.some(x => /Avocado/.test(x.recipe.title) && !x.recipe.ingredients.some(i => /Tahin|Kichererbse/.test(i.name))), R2.slice(-2).map(x => zeilen(x.recipe)));
  check("Keine JS-Fehler", !fehler.length, fehler);
  console.log(ok + " bestanden, " + bad + " fehlgeschlagen"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ Abbruch " + e.stack); process.exit(1); });
