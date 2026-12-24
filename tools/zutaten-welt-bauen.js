// Zutaten-Verzeichnis „Welt“ bauen (24.12.2026): Namen in mehreren Sprachen aus Open Food Facts, Nährwerte aus Ciqual (Frankreich).
// Aufruf: node tools/zutaten-welt-bauen.js <openfoodfacts-server-Ordner>   → daten/zutaten-welt.json
// Lizenzen: Open Food Facts = ODbL 1.0 (Datei bleibt getrennt von den eigenen Daten und steht selbst unter ODbL); Ciqual 2025 = Anses, Licence Ouverte 2.0.
const fs = require("fs"), path = require("path"), root = path.resolve(__dirname, ".."), off = path.resolve(process.argv[2] || "");
const K = require("../kern/rezept-kern.js"), NW = JSON.parse(fs.readFileSync(path.join(root, "daten/naehrwerte.json"), "utf8")).zutaten;
const txt = fs.readFileSync(path.join(off, "taxonomies/food/ingredients.txt"), "utf8"), SPRACHEN = ["en", "nl", "fr", "it", "es"];
// --- Ciqual lesen (Tabulator, Felder in Anführungszeichen mit Umbruch)
function tsv(t) { const out = [[""]]; let q = false; for (let i = 0; i < t.length; i++) { const c = t[i], z = out[out.length - 1]; if (c === '"') { if (q && t[i + 1] === '"') { z[z.length - 1] += '"'; i++; } else q = !q; } else if (!q && c === "\t") z.push(""); else if (!q && c === "\n") out.push([""]); else if (c !== "\r") z[z.length - 1] += c; } return out; }
const cq = tsv(fs.readFileSync(path.join(off, "external-data/ciqual/ciqual/CIQUAL.csv"), "utf8")), kopf = cq[0].map(x => x.replace(/\s+/g, " "));
const sp = re => { const i = kopf.findIndex(h => re.test(h)); if (i < 0) throw new Error("Spalte fehlt: " + re); return i; };
const SP = { kcal: sp(/^Energy, Regulation.*kcal/), protein: sp(/^Protein \(/), fat: sp(/^Fat /), carbs: sp(/^Carbohydrate/), fiber: sp(/^Fibres/), sugar: sp(/^Sugars/), salt: sp(/^Salt/), iron: sp(/^Iron/), calcium: sp(/^Calcium/), magnesium: sp(/^Magnesium/), zinc: sp(/^Zinc/), potassium: sp(/^Potassium/), vitC: sp(/^Vitamin C/), vitB12: sp(/^Vitamin B12/), vitD: sp(/^Vitamin D \(/), folate: sp(/total folates \(µg/), satFat: sp(/^FA saturated/), omega3: sp(/18:3 c9/), iodine: sp(/^Iodine/), vitB2: sp(/^Vitamin B2/) };
const zahl = s => { s = String(s || "").trim(); if (/^traces$/i.test(s)) return 0; const k = /^</.test(s), v = parseFloat(s.replace(/^<\s*/, "").replace(",", ".")); return isNaN(v) ? null : k ? 0 : v; };
const GANG = z => { const g = z[3], s = z[4], n = z[7].toLowerCase(); if (/^(fruits|vegetables|potatoes)/.test(s)) return /canned|dried|jar/.test(n) ? "Trockenware & Konserven" : "Obst & Gemüse"; if (/^(legumes|nuts)|seaweed|flours|pasta/.test(s)) return "Trockenware & Konserven"; if (/bread/.test(s)) return "Brot & Backwaren"; if (/spices|herbs|salts/.test(s)) return "Gewürze & Öle"; if (/oils|fats/.test(s) && !/butter|margarine/.test(s)) return "Gewürze & Öle"; if (/milk and milk|butter|margarine/.test(g + s)) return "Kühlregal"; return ""; };
const CIQ = {}; cq.slice(1).forEach(z => { if (z.length < 60) return; const n = {}; Object.keys(SP).forEach(k => { const v = zahl(z[SP[k]]); if (v != null) n[k] = v; }); if (n.kcal == null || n.protein == null || n.fat == null || n.carbs == null) return; CIQ[z[6]] = { name: z[7], n, gang: GANG(z) }; });
// --- Verzeichnis lesen
const alle = [], nachName = {};
txt.split(/\n\s*\n/).forEach(b => { const e = { p: [], n: {}, c: "" }; b.split("\n").forEach(z => { let m; if (/^\s*(#|stopwords|synonyms)/.test(z)) return; if ((m = z.match(/^<\s*(\w\w)\s*:\s*(.+)/))) e.p.push(m[2].trim().toLowerCase()); else if ((m = z.match(/^(\w\w|xx)\s*:\s*(.+)/))) e.n[m[1]] = m[2].split(/(?<!\\)\s*,\s*/).map(s => s.replace(/\\,/g, ",").trim()).filter(Boolean); else if ((m = z.match(/^ciqual_(proxy_)?food_code:en:\s*(\d+)/))) e.c = e.c && m[1] ? e.c : m[2]; }); if (Object.keys(e.n).length) { alle.push(e); (e.n.en || Object.values(e.n)[0] || []).forEach(x => { const k = x.toLowerCase(); if (!nachName[k]) nachName[k] = e; }); } });
const hatNW = n => { const i = K.parseIngredientLine("100 g " + n); return i && K.findNutrientEntry(i.key, NW) ? i : null; };
const zusatz = /\b(e\d{3}|extract|extrakt|aroma|flavou?r|colou?r|enzyme|culture|emulsifier|stabili[sz]er|acid|säure|phosphat|chlorid|sulfat|vitamin|mineral|protein (isolate|concentrate|hydrolysate)|hydrolysed|modified|glucose-fructose|carrier|preservative)/i;
const ciqIdx = {}, C = [], E = [], N = {}; const spaeter = []; let ohne = 0, geerbt = 0;
const ci = code => { if (ciqIdx[code] == null) { ciqIdx[code] = C.length; const c = CIQ[code]; C.push([c.name, Object.keys(SP).map(k => c.n[k] == null ? null : +c.n[k].toFixed(3)), c.gang]); } return ciqIdx[code]; };
const ALLGEMEIN = /^(plant|vegetable|fruit|spice|herb|sauce|cheese|meat|fish|oil|fat|cereal|flour|nut|seed|salad|sugar|salt|seafood|milk|dairy|mushroom|bean|legume|condiment|bread|starch|syrup|juice|water|algae|crustacean|mollusc|poultry|pork|beef|animal|additive|alcohol|berries|berry|citrus|root vegetable|leaf vegetable|vegetable oil|oil and fat|tuber|pasta|rice|egg|wine|beer|beverage|preparation|offal)s?$/;
// Saft, Pulver, Konzentrat, Getrocknetes … haben andere Nährwerte als die Zutat selbst: dann lieber „unbekannt“ als falsch
const FORM = [/juice|saft|jus de|succo|zumo/i, /concentr|konzentrat/i, /powder|pulver|poeder|poudre|polvere|polvo/i, /paste|\bpâte|pasta di/i, /dried|dehydrat|getrocknet|gedroogd|séch|secc|seco/i, /syrup|sirup|siroop|sirop|molasses|melasse/i, /cooked|gekocht|cuit|cotto|cocido/i, /flour|mehl|\bmeel|farine|farina|harina/i, /puree|purée|püree|pulp/i, /smoked|geräuchert|gerookt|fumé/i, /candied|kandiert|confit/i, /liqueur|likör|likeur/i, /\boil|öl\b|\bolie|huile/i, /flakes|flocken|vlokken/i, /stem|stiel|leaf|leaves|blätter|blatt|feuille/i, /starch|stärke|zetmeel|amidon/i, /vinegar|essig|azijn/i, /roasted|geröstet|grill/i];
const andereForm = (kind, eltern) => FORM.some(f => f.test(kind) !== f.test(eltern));
alle.forEach(e => {
  const en = (e.n.en || e.n.xx || [])[0] || "", de = (e.n.de || [])[0]; if (zusatz.test(en) || zusatz.test(de || "")) return;
  let code = e.c && CIQ[e.c] ? e.c : "", art = 0;
  const namenAlle = Object.values(e.n).map(x => x.join(' ')).join(' ');
  const bekannt = de && hatNW(de); // eigener Eintrag (BLS) geht immer vor
  if (!code && !bekannt) for (const p of e.p) { const v = nachName[p]; if (v && v.c && CIQ[v.c] && !ALLGEMEIN.test(p) && !andereForm(namenAlle, p + ' ' + CIQ[v.c].name)) { code = v.c; art = 1; break; } } // nächster Verwandter = Näherung
  const namen = []; SPRACHEN.concat("xx").forEach(l => (e.n[l] || []).forEach(x => namen.push(x))); const deN = (e.n.de || []);
  if (!de && !code) { ohne++; return; } if (art) geerbt++;
  const id = E.length; E.push([de || "", bekannt || !code ? -1 : ci(code), art]);
  const rein = (x, d) => { const k = x.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim(); if (k.length < 3 || k.length > 40 || /\d/.test(k) || k in N) return; N[k] = d ? -id - 1 : id; };
  spaeter.push(() => namen.forEach(x => rein(x, false))); deN.forEach(x => rein(x, true)); // deutsche Namen zuerst: „Paprika“ bleibt Gemüse
});
spaeter.forEach(f => f());
const aus = { meta: { namen: "Open Food Facts, Zutaten-Verzeichnis (ingredients taxonomy), Open Database License 1.0, https://openfoodfacts.org", naehrwerte: "Anses, Ciqual 2025, Licence Ouverte 2.0, https://ciqual.anses.fr", lizenz: "Diese Datei steht unter der Open Database License (ODbL) 1.0", stand: "2026-12-24", felder: Object.keys(SP) }, c: C, e: E, n: N };
const s = JSON.stringify(aus); fs.writeFileSync(path.join(root, "daten/zutaten-welt.json"), s);
console.log(`Ciqual ${Object.keys(CIQ).length} | Einträge ${E.length}, Namen ${Object.keys(N).length}, Nährwerte ${C.length}, Näherung ${geerbt}, ausgelassen ${ohne} | ${Math.round(s.length / 1024)} KB, gepackt ${Math.round(require("zlib").gzipSync(s).length / 1024)} KB`);
