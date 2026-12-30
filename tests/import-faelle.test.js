/**
 * Import-Fälle: selbst geschriebene Beiträge (Instagram, Blog, gesprochen) mit Soll-Zutaten, -Schritten, -Portionen, -Zeit und -Ernährung.
 *   node tests/import-faelle.test.js            → alle Gruppen, Fehler einzeln
 *   node tests/import-faelle.test.js --zeige X  → was der Kern aus den Fällen macht, deren Name X enthält
 * Daten: tests/import-faelle.json. Soll-Zutat: [Name|Name, Menge oder [Mengen], Einheit, Höchstmenge]
 */
const fs = require("fs"), path = require("path"), K = require(process.env.KERN || "../kern/rezept-kern.js");
const DATEN = JSON.parse(fs.readFileSync(process.env.FAELLE || path.join(__dirname, "import-faelle.json"), "utf8"));
const zeige = process.argv[2] === "--zeige" ? process.argv[3] || "" : null;
const einheit = x => String(x || "").toLowerCase().replace(/n$/, "");
const blogSeite = b => `<html><head><title>${b.titel}</title>${b.ld ? `<script type="application/ld+json">${JSON.stringify({ "@type": "Recipe", name: b.titel, recipeYield: "4 Portionen", totalTime: b.zeit, recipeIngredient: b.zut, recipeInstructions: b.schr.map(t => ({ "@type": "HowToStep", text: t })) })}</script>` : ""}</head><body><article><h1>${b.titel}</h1><p>Im Herbst koche ich das jede Woche.</p><h2>${b.titel}</h2><p>Portionen: 4</p><h3>Zutaten</h3><ul>${b.zut.map(z => `<li>${z}</li>`).join("")}</ul><h3>Zubereitung</h3><ol>${b.schr.map(z => `<li>${z}</li>`).join("")}</ol></article></body></html>`;

function pruefen(f, S) {
  const m = [], s = f.soll, url = "https://www.instagram.com/reel/TEST/";
  if (s.mehrere) { const x = K.mehrereRezepte(f.text); if ((x ? x.teile.length : 1) !== s.mehrere) m.push("Rezepte " + (x ? x.teile.length : 1) + " statt " + s.mehrere); return m; }
  const ein = { caption: f.text, transcript: f.ton || "", ocrText: f.ocr || "", commentText: f.kommentar || "", url, account: "testkueche" }; if (f.blog) { ein.blogHtml = blogSeite(f.blog); ein.blogUrl = f.blog.url; }
  const res = K.analyse(ein), r = res.recipe;
  if (zeige !== null) console.log(r.title, "| Portionen", r.servings, "| Zeit", r.timeTotal, "|", r.labels.filter(l => l.gruppe === "Ernährung").map(l => l.label).join(", "), "\n  " + r.ingredients.map(i => [i.qty, i.qtyMax, i.unit, i.name, i.note && "(" + i.note + ")", i.group && "[" + i.group + "]"].filter(x => x != null && x !== "").join(" ")).join(" ; ") + "\n  - " + r.steps.join("\n  - "));
  if (s.keins) { if (r.ingredients.length || r.steps.length) if (K.recipeLikelihood(res, f.text, url).recipe) m.push("Rezept erkannt: " + r.title); return m; }
  const offen = r.ingredients.slice(); S.zg += s.zut.length;
  s.zut.forEach(z => {
    const namen = z[0].split("|"), mengen = [].concat(z[1]);
    const j = offen.findIndex(x => namen.some(k => (x.name + " " + (x.note || "")).toLowerCase().includes(k)) && (z[1] == null || mengen.some(q => Math.abs((x.qty || 0) - q) < .02) || x.unit === "ml" || /Tasse/.test(x.note || "")) && (!z[2] || einheit(x.unit) === einheit(z[2])) && (!z[3] || x.qtyMax === z[3]));
    if (j < 0) m.push("Zutat fehlt/falsch: " + z.join(" ")); else { S.zr++; offen.splice(j, 1); }
  });
  const viel = offen.filter(x => !/geschätzt|aus den Schritten/.test(x.note || "") && !(s.auch && x.name.toLowerCase().includes(s.auch))); S.zv += viel.length; if (viel.length) m.push("Zutat zu viel: " + viel.map(x => x.name).join(", "));
  const st = r.steps.filter(x => !/^## /.test(x)), min = s.schritteMin || s.schritte, max = s.schritte + (s.mehr || 0);
  S.sg += s.schritte; S.sr += Math.max(0, Math.min(st.length, s.schritte) - Math.max(0, st.length - max));
  if (st.length < min || st.length > max) m.push("Schritte " + st.length + " statt " + s.schritte + ": " + JSON.stringify(st).slice(0, 500));
  if (s.portionen && ![].concat(s.portionen).includes(r.servings)) m.push("Portionen " + r.servings + " statt " + s.portionen);
  if (s.portionenNicht && r.servings === s.portionenNicht) m.push("Portionen " + r.servings + " erfunden");
  if (s.zeit && r.timeTotal !== s.zeit) m.push("Zeit " + r.timeTotal + " statt " + s.zeit);
  if (s.titel && !r.title.includes(s.titel)) m.push("Titel " + r.title);
  const er = r.labels.filter(x => x.gruppe === "Ernährung").map(x => x.label), d = er.includes("vegan") ? "vegan" : er.includes("vegetarisch") ? "vegetarisch" : er.includes("pescetarisch") ? "fisch" : er.includes("mit Fleisch") ? "fleisch" : "";
  if (s.diet && d !== s.diet) m.push("Ernährung " + d + " statt " + s.diet);
  (s.allergene || []).forEach(a => { if (!r.allergens.includes(a)) m.push("Allergen fehlt: " + a); });
  if (s.dietNicht && [].concat(s.dietNicht).includes(d)) m.push("Ernährung " + d);
  if (s.titelNicht && r.title.includes(s.titelNicht)) m.push("Titel " + r.title);
  if (s.fehlt && !K.completeness(r).missing.includes(s.fehlt)) m.push("nicht als unvollständig gemeldet");
  return m;
}
let rot = 0;
Object.keys(DATEN).forEach(g => {
  const S = { zr: 0, zg: 0, sr: 0, sg: 0, zv: 0 }; let gut = 0;
  DATEN[g].forEach(f => { if (zeige !== null) { if (!f.n.includes(zeige)) return; console.log("\n### " + f.n); } const m = pruefen(f, S); if (m.length) { rot++; console.log("✗ " + g + " · " + f.n + "\n    " + m.join("\n    ")); } else gut++; });
  console.log(`${g}: ${gut} von ${DATEN[g].length} Fällen fehlerfrei · Zutaten ${S.zr}/${S.zg}, zu viel ${S.zv} · Schritte ${S.sr}/${S.sg}`);
});
// Ernährung und Allergene je Zutat: [Zutat, Ernährung, Allergene]
const TIER = JSON.parse(fs.readFileSync(path.join(__dirname, "import-allergene.json"), "utf8")); let tierGut = 0;
if (zeige === null) {
  TIER.forEach(([n, soll, alle]) => {
    const r = K.analyse({ caption: "Testgericht\n\nZutaten:\n1 Karotte\n2 TL Kurkuma\n" + (/^\d/.test(n) ? "" : "100 g ") + n + "\n\nZubereitung:\n1. Alles verrühren.\n2. 20 Minuten backen." }).recipe;
    const e = r.diet.includes("vegan") ? "vegan" : r.diet.includes("vegetarisch") ? "vegetarisch" : r.diet.includes("pescetarisch") ? "fisch" : (r.dietUnsicher || []).length && !r.diet.length ? "unsicher" : "fleisch", a = r.allergens.slice().sort().join();
    if (r.ingredients.length === 3 && e === soll && a === alle.join()) tierGut++; else { rot++; console.log(`✗ ${n}: ${e} [${a}] statt ${soll} [${alle}]`); }
  });
  console.log(`Ernährung und Allergene: ${tierGut} von ${TIER.length} Zutaten`);
}
console.log(rot ? rot + " fehlgeschlagen" : "alle bestanden, 0 fehlgeschlagen");
process.exit(rot ? 1 : 0);
