// Tests für den Rezept-Kern. Ausführen: node tests/kern.test.js
const K = require("../kern/rezept-kern.js");
let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; } else { fail++; console.log("✗ " + name + (info !== undefined ? "  → " + JSON.stringify(info) : "")); }
}

// ---------------------------------------------------------------- Zutatenzeilen
const L = K.parseIngredientLine;
let i;
i = L("200 g rote Linsen, gewaschen");
check("Menge+Einheit+Notiz", i.qty === 200 && i.unit === "g" && i.name === "Rote Linsen" && i.note === "gewaschen", i);
i = L("• 1½ EL Olivenöl");
check("Bruch mit Aufzählung", i.qty === 1.5 && i.unit === "EL" && i.name === "Olivenöl", i);
i = L("Haferflocken 50g");
check("Menge am Ende", i.qty === 50 && i.unit === "g" && i.name === "Haferflocken", i);
i = L("2 Zwiebeln");
check("Zahl ohne Einheit", i.qty === 2 && i.unit === "" && i.key === "zwiebel", i);
i = L("zwei Knoblauchzehen");
check("Zahlwort", i.qty === 2 && i.key === "knoblauch", i);
i = L("1 cup oat milk");
check("cup -> ml, deutsch", i.qty === 240 && i.unit === "ml" && /1 Tasse/.test(i.note) && i.name === "Haferdrink" && i.nameOriginal === "Oat milk", i);
i = L("2-3 EL Sojasauce");
check("Bereich", i.qty === 2 && i.qtyMax === 3 && i.unit === "EL", i);
i = L("1 Prise Salz");
check("Prise + Grundvorrat", i.unit === "Prise" && i.staple === true, i);
i = L("ca. 400 ml Kokosmilch (Dose)");
check("ca. + Klammer", i.qty === 400 && i.unit === "ml" && i.note === "Dose" && i.aisle === "Trockenware & Konserven", i);
i = L("1 Gurke");
check("Einheit g nicht in Gurke", i.unit === "" && i.name === "Gurke", i);
i = L("Salz und Pfeffer nach Geschmack");
check("ohne Menge", i.qty === null && i.staple === true, i);

// ---------------------------------------------------------------- Dauer
check("ISO", K.parseDuration("PT1H30M") === 90);
check("Freitext", K.parseDuration("1 Std. 20 Min") === 80);
check("Minuten", K.parseDuration("25 Minuten") === 25);

// ---------------------------------------------------------------- Caption DE
const capDE = `Cremiges Linsen-Curry in 30 Minuten 🍛🔥
Perfekt für die Woche – proteinreich & vegan!

Zutaten (für 4 Portionen):
• 250 g rote Linsen
• 1 Zwiebel
• 2 Knoblauchzehen
• 1 Stück Ingwer (2 cm)
• 1 EL Currypaste
• 400 ml Kokosmilch
• 1 Dose gehackte Tomaten
• 100 g Babyspinat
• Salz & Pfeffer

Zubereitung:
1. Zwiebel, Knoblauch und Ingwer fein hacken und in etwas Öl 3 Minuten andünsten.
2. Currypaste kurz mitrösten, dann Linsen, Kokosmilch und Tomaten dazugeben.
3. Alles 20 Minuten köcheln lassen, bis die Linsen weich sind.
4. Spinat unterheben und mit Salz und Pfeffer abschmecken.

#vegan #curry #mealprep #linsen #rezept`;
let a = K.analyse({ caption: capDE, url: "https://www.instagram.com/p/ABC123/", account: "@kochmitlisa" });
let r = a.recipe;
check("DE Titel", r.title === "Cremiges Linsen-Curry in 30 Minuten", r.title);
check("DE Zutaten", r.ingredients.filter(x => !x.ausSchritt).length === 10 && r.ingredients.some(x => x.ausSchritt && x.name === "Öl") && r.ingredients.some(x => x.name === "Salz") && r.ingredients.some(x => x.name === "Pfeffer"), r.ingredients.map(x => x.raw)); // "Salz & Pfeffer" -> zwei Zutaten
check("DE Schritte", r.steps.length === 4, r.steps);
check("DE Portionen", r.servings === 4, r.servings);
check("DE Zeit aus Titel", r.timeTotal === 30, r.timeTotal);
check("DE vegan", r.diet.includes("vegan"), r.diet);
check("DE Kategorie", r.category === "Hauptgericht" || r.category === "Suppe & Eintopf", r.category);
check("DE vollständig", a.completeness.enough && !a.next, a.completeness);
check("DE Creator-Angabe", r.focus.some(f => f.label === "proteinreich" && f.basis === "laut Creator"), r.focus);
check("DE Account", r.source.account === "kochmitlisa");
check("DE Ablauf", a.trace.find(t => t.step === "caption").status === "verwendet", a.trace);

// ---------------------------------------------------------------- Caption EN
const capEN = `High protein chicken pasta 💪 Serves 2
Ingredients:
- 200g pasta
- 2 chicken breasts
- 1 cup spinach
- 2 tbsp parmesan
- 1 tsp garlic powder
Instructions: 1. Cook the pasta according to the package. 2. Fry the chicken in a pan for 8 minutes per side. 3. Combine everything with spinach and parmesan and serve.`;
a = K.analyse({ caption: capEN });
r = a.recipe;
check("EN Zutaten", r.ingredients.length === 5, r.ingredients.map(x => x.raw));
check("EN Schritte inline", r.steps.length === 3, r.steps);
check("EN Fleisch", r.diet.includes("mit Fleisch"), r.diet);
check("EN Allergene", r.allergens.includes("Gluten") && r.allergens.includes("Milch"), r.allergens);
check("EN Pfanne", r.equipment.includes("Pfanne"), r.equipment);
check("EN Portionen", r.servings === 2);
check("EN Zeit geschätzt", r.timeTotal > 0 && r.timeEstimated === true, r.timeTotal);

// ---------------------------------------------------------------- Link in Bio
a = K.analyse({ caption: "Die besten Zimtschnecken meines Lebens 😍 Rezept findet ihr wie immer über den Link in Bio! #backen #zimtschnecken" });
check("Bio unvollständig", !a.completeness.enough);
check("Bio nächster Schritt", a.next && a.next.action === "blogsuche", a.next);
check("Bio Kategorie Backen", a.recipe.category === "Backen", a.recipe.category);

// ---------------------------------------------------------------- Link in Caption
a = K.analyse({ caption: "Shakshuka 🍳 Das ganze Rezept: www.meinfoodblog.de/shakshuka" });
check("Link erkannt", a.next && a.next.action === "blog" && a.next.url === "https://www.meinfoodblog.de/shakshuka", a.next);

// ---------------------------------------------------------------- Einzeilig + Menge hinten
const capOneLine = "Overnight Oats 🥣 Haferflocken 50g • Milch 150 ml • Chiasamen 1 EL • Banane 1 • Zimt 1 Prise. Alles am Abend in ein Glas geben, gut verrühren und über Nacht in den Kühlschrank stellen. Morgens mit Obst toppen.";
a = K.analyse({ caption: capOneLine });
r = a.recipe;
check("Einzeilig Zutaten", r.ingredients.length >= 4, r.ingredients.map(x => x.raw));
check("Einzeilig Frühstück", r.category === "Frühstück", r.category);
check("Einzeilig vegetarisch nicht vegan", r.diet.includes("vegetarisch") && !r.diet.includes("vegan"), r.diet);

// ---------------------------------------------------------------- Thermomix-Caption
const capTM = `Tomatensoße aus dem Thermomix
Zutaten:
1 Zwiebel
1 Knoblauchzehe
20 g Olivenöl
800 g Tomaten aus der Dose
Zubereitung:
1. Zwiebel und Knoblauch in den Mixtopf geben, 5 Sek./Stufe 5 zerkleinern.
2. Öl zugeben und 3 Min./120°C/Stufe 1 dünsten.
3. Tomaten zugeben, 15 Min./100°C/Stufe 1 kochen.`;
a = K.analyse({ caption: capTM });
check("TM erkannt", a.recipe.thermomixSettings === true && a.recipe.equipment.includes("Thermomix"), a.recipe.equipment);
const ck = K.toCookidoo(a.recipe);
check("Cookidoo Felder", ck.fields.length === 1 + 4 + 3 + (a.recipe.timeTotal ? 1 : 0), ck.fields.map(f => f.label));
check("Cookidoo TM-Einstellung erhalten", /5 Sek\.\/Stufe 5/.test(ck.fullText));

// ---------------------------------------------------------------- Blog (schema.org)
const blogHtml = `<html><head>
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[
 {"@type":"WebPage","name":"Shakshuka"},
 {"@type":"Recipe","name":"Shakshuka mit Feta","recipeYield":["2","2 Portionen"],
  "prepTime":"PT10M","cookTime":"PT20M","totalTime":"PT30M",
  "recipeCategory":"Frühstück","recipeCuisine":"Orientalisch",
  "recipeIngredient":["4 Eier","1 Dose stückige Tomaten (400 g)","1 rote Paprika","1 Zwiebel","100 g Feta","1 TL Kreuzkümmel","1 TL Paprikapulver edelsüß"],
  "recipeInstructions":[{"@type":"HowToSection","name":"Sauce","itemListElement":[
     {"@type":"HowToStep","text":"Zwiebel und Paprika würfeln und anbraten."},
     {"@type":"HowToStep","text":"Tomaten und Gewürze zugeben, 10 Minuten köcheln."}]},
   {"@type":"HowToStep","text":"Mulden formen, Eier hineinschlagen und abgedeckt 8 Minuten stocken lassen. Mit Feta bestreuen."}],
  "nutrition":{"@type":"NutritionInformation","calories":"380 kcal","proteinContent":"24 g","fiberContent":"6 g"},
  "author":{"@type":"Person","name":"Mein Foodblog"}}]}
</script></head><body>…</body></html>`;
a = K.analyse({ caption: "Shakshuka 🍳 Rezept: www.meinfoodblog.de/shakshuka", blogHtml, blogUrl: "https://www.meinfoodblog.de/shakshuka" });
r = a.recipe;
check("Blog Titel", r.title === "Shakshuka mit Feta", r.title);
check("Blog Zutaten", r.ingredients.length === 7, r.ingredients.length);
check("Blog Schritte aus Abschnitten", r.steps.length === 3, r.steps);
check("Blog Zeit", r.timeTotal === 30);
check("Blog Portionen", r.servings === 2);
check("Blog Herkunft", r.provenance.ingredients === "blog" && r.provenance.title === "blog", r.provenance);
check("Blog vegetarisch", r.diet.includes("vegetarisch") && !r.diet.includes("vegan"), r.diet);
check("Blog Fokus EU-Schwelle", r.focus.some(f => f.label === "proteinreich" && f.basis === "laut Blog"), r.focus);
check("Blog vollständig ohne weitere Schritte", a.completeness.enough && a.trace.find(t => t.step === "ocr").status !== "verwendet", a.trace);

// ---------------------------------------------------------------- Kette: Caption dünn -> Texterkennung
a = K.analyse({
  caption: "Protein-Pancakes 🥞 Zutaten im Video! #proteinpancakes",
  ocrText: "PROTEIN PANCAKES\n1 Banane\n2 Eier\n40 g Haferflocken\n30 g Proteinpulver\n1 TL Backpulver\nAlles pürieren und in der Pfanne von beiden Seiten 2 Minuten ausbacken.\nMit Beeren servieren."
});
check("Kette nutzt Texterkennung", a.trace.find(t => t.step === "ocr").status === "verwendet", a.trace);
check("Kette Zutaten aus Bild", a.recipe.ingredients.length === 5 && a.recipe.provenance.ingredients === "ocr", a.recipe.provenance);
check("Kette Titel aus Caption", a.recipe.title === "Protein-Pancakes", a.recipe.title);

// ---------------------------------------------------------------- Transkript
const tr = "Heute machen wir ein schnelles Pesto. Ihr braucht 50 Gramm Basilikum, 30 Gramm Pinienkerne, eine Knoblauchzehe und 100 Milliliter Olivenöl. Zuerst röstet ihr die Pinienkerne kurz in der Pfanne an. Dann gebt ihr alles in den Mixer und püriert es fein. Zum Schluss mit Salz abschmecken.";
a = K.analyse({ caption: "Schnelles Basilikum-Pesto 🌿", transcript: tr });
check("Transkript Zutaten", a.recipe.ingredients.length >= 4, a.recipe.ingredients.map(x => x.raw));
check("Transkript Schritte", a.recipe.steps.length >= 2, a.recipe.steps);
check("Transkript Kategorie", a.recipe.category === "Sauce & Dip", a.recipe.category);

// ---------------------------------------------------------------- Ernährungsstil-Fallen
a = K.analyse({ caption: "Bowl\nZutaten:\n150 g Reis\n200 ml Hafermilch\n1 EL Erdnussbutter\n100 g Tofu\nZubereitung:\nReis kochen und alles in einer Schüssel anrichten.\nMit Sesam toppen und servieren." });
check("Reis ist kein Ei, Hafermilch/Erdnussbutter vegan", a.recipe.diet.includes("vegan"), a.recipe.dietEvidence);
check("Allergene Soja+Erdnuss", a.recipe.allergens.includes("Soja") && a.recipe.allergens.includes("Erdnüsse"), a.recipe.allergens);

// ---------------------------------------------------------------- Einkaufsliste
const r1 = K.analyse({ caption: capDE }).recipe;
const r2 = K.analyse({ caption: capTM }).recipe;
const list = K.shoppingList([{ recipe: r1, servings: 2 }, { recipe: r2, servings: 4 }], { zwiebel: { have: true } });
const zw = list.find(x => x.key === "zwiebel");
check("Einkauf zusammengefasst", zw && zw.recipes.length === 2, zw);
check("Vorrat vorausgewählt", zw.have === true);
check("Halbe Portionen skaliert", list.find(x => x.key.indexOf("linse") !== -1).text.startsWith("125 g"), list.find(x => x.key.indexOf("linse") !== -1));
check("Einkaufstext ohne Vorhandenes", !/Zwiebel/.test(K.shoppingText(list)) && /Kokosmilch/.test(K.shoppingText(list)));

// ---------------------------------------------------------------- Instagram-Export
const exp = { saved_saved_collections: [
  { title: "Collection", string_map_data: { Name: { value: "Rezepte" }, "Creation Time": { timestamp: 1 } } },
  { title: "kochmitlisa", string_map_data: { Name: { href: "https://www.instagram.com/p/AAA111/", value: "kochmitlisa" }, "Added Time": { timestamp: 2 } } },
  { title: "veganmax", string_map_data: { Name: { href: "https://www.instagram.com/reel/BBB222/", value: "veganmax" } } },
  { title: "Collection", string_map_data: { Name: { value: "Reisen" } } },
  { title: "x", string_map_data: { Name: { href: "https://www.instagram.com/p/CCC333/", value: "travel" } } }
] };
const links = K.parseInstagramExport(exp);
check("Export Anzahl", links.length === 3, links);
check("Export Sammlung", links[0].collection === "Rezepte" && links[2].collection === "Reisen", links.map(l => l.collection));
check("Export Reel-Link", links[1].url === "https://www.instagram.com/reel/BBB222/");

// ---------------------------------------------------------------- Ausgabe
check("fmtQty", K.fmtQty(1.5) === "1½" && K.fmtQty(0.33) === "0,3" && K.fmtQty(125) === "125", [K.fmtQty(1.5), K.fmtQty(0.33)]);

// ---------------------------------------------------------------- Unordentliche Captions
a = K.analyse({ caption: `WERBUNG 🔥 Meine Lieblings-Protein-Bowl!!! 😍😍
👉 120g Hähnchenbrust
👉 80g Reis (roh)
👉 1/2 Avocado
So geht’s ⬇️
➡️ Reis kochen
➡️ Hähnchen würzen und 6 min pro Seite braten
➡️ Alles in eine Bowl, Dressing drüber, fertig!
Makros: 610 kcal | 48 g Protein
#highprotein #mealprep` });
check("Werbung nicht im Titel", a.recipe.title === "Protein-Bowl", a.recipe.title);
check("So geht’s mit typografischem Apostroph", a.recipe.steps.length === 3, a.recipe.steps);
check("Makros keine Zutat/kein Schritt", !a.recipe.steps.some(s => /kcal/.test(s)) && a.recipe.ingredients.length === 3);
check("Creator-Nährwerte", a.recipe.nutritionDeclared && a.recipe.nutritionDeclared.kcal === 610 && a.recipe.nutritionDeclared.protein === 48);
i = L("1 1/2 cups flour");
check("Cup Mehl -> Gramm", i.unit === "g" && i.qty === 190 && i.key === "mehl", i);
a = K.analyse({ caption: "Bananenkuchen (12 Stück)\nZutaten:\n3 Bananen\n2 Eier\n150 g Mehl\nZubereitung:\nAlles verrühren und 45 Minuten backen.\nAuskühlen lassen.\nWerbung | unbezahlt #backen" });
check("Portionen in Klammern", a.recipe.servings === 12, a.recipe.servings);
check("Werbezeile kein Schritt", a.recipe.steps.length === 2, a.recipe.steps);

// ---------------------------------------------------------------- Nährwerte (BLS 4.0)
const NW = require("../daten/naehrwerte.json");
check("BLS-Quelle und Lizenz", /Max Rubner-Institut/.test(NW.meta.quelle) && /CC BY 4\.0/.test(NW.meta.lizenz));
check("Zuordnung Kompositum", K.findNutrientEntry("babyspinat", NW.zutaten).key === "babyspinat" || K.findNutrientEntry("babyspinat", NW.zutaten).key === "spinat");
check("Zuordnung Präfix", K.findNutrientEntry("hähnchenbrustfilet", NW.zutaten).key === "hähnchenbrustfilet");
check("Butternut ist keine Butter", (K.findNutrientEntry("butternut", NW.zutaten) || {}).key !== "butter", K.findNutrientEntry("butternut", NW.zutaten));
const curry = K.analyse({ caption: capDE }).recipe;
const nw = K.berechneNaehrwerte(curry, NW);
check("Curry kcal plausibel", nw.values.kcal > 380 && nw.values.kcal < 560, nw.values);
check("Curry pro Portion", nw.perServing && nw.servings === 4);
check("Curry Abdeckung", nw.reliable && nw.coverage.unmatched.length <= 1, nw.coverage);
check("Curry eisenreich berechnet", curry.focus.some(f => f.label === "eisenreich" && f.basis === "berechnet"), curry.focus);
check("Curry proteinreich bleibt Creator-Angabe", curry.focus.some(f => f.label === "proteinreich" && f.basis === "laut Creator"), curry.focus);
const bowl = K.analyse({ caption: "Hähnchen-Bowl\nZutaten (2 Portionen):\n300 g Hähnchenbrust\n150 g Reis\n1 Avocado\n2 EL Olivenöl\nZubereitung:\nReis kochen.\nHähnchen braten und alles anrichten." }).recipe;
const nb = K.berechneNaehrwerte(bowl, NW);
check("Bowl Gramm-Umrechnung", nb.details.find(d => d.name === "Olivenöl").gramm === 20 && nb.details.find(d => d.name === "Avocado").gramm === 150, nb.details);
check("Bowl proteinreich berechnet", bowl.focus.some(f => f.label === "proteinreich" && f.basis === "berechnet"), [nb.values, bowl.focus]);
const thin = K.analyse({ caption: "Test\nZutaten:\n1 Prise Zauberpulver\n2 EL Geheimsauce\n100 g Spinat\nZubereitung:\nAlles mischen.\nServieren." }).recipe;
const nt = K.berechneNaehrwerte(thin, NW);
check("Unvollständige Abdeckung erkannt", !nt.reliable && nt.coverage.unmatched.length === 1 && nt.coverage.unmatched[0] === "Geheimsauce", nt.coverage);
check("Pinch of salt", K.parseIngredientLine("Pinch of salt").unit === "Prise" && K.parseIngredientLine("Pinch of salt").staple);
check("Doppelte Mengenangabe", K.parseIngredientLine("200 g / 2 cups rolled oats").key === "haferflocken");
check("Gehäufte EL", K.parseIngredientLine("2 gehäufte EL Tomatenmark").unit === "EL" && K.parseIngredientLine("2 gehäufte EL Tomatenmark").key === "tomatenmark");
check("Saft von Limette", K.parseIngredientLine("Saft von 1 Limette").key === "limettensaft");
check("Etwas … zum Anbraten", K.parseIngredientLine("etwas Öl zum Anbraten").key === "öl" && K.parseIngredientLine("etwas Öl zum Anbraten").qty === null);
check("Buchweizen bleibt Buchweizen", K.normName("Buchweizen") === "buchweizen");
check("Mojibake repariert", K.fixMojibake("fÃ¼r") === "für");

// ---------------------------------------------------------------- Einbettungsseite (Kurzbefehl, echter Test vom iPhone)
const embedText = "planthooduk Chilled Pig · this is what autumn feels like (piano instrumental) Profil ansehen Wiedergeben Auf Instagram ansehen planthooduk 863 Beiträge · 345K Follower Mehr auf Instagram ansehen Gefällt mir Kommentieren Teilen Speichern Gefällt 23.187 Mal planthooduk Aromatic thai green curry soup with beluga lentils, tender aubergine, sweet potato, basil & lime 📌 Our super green Thai curry soup is infused with punchy aromatic flavours. On the menu now 🍋 Alle 238 Kommentare ansehen Kommentieren … Instagram";
const emb = K.parseInstagramEmbed(embedText);
check("Embed-Text: Account", emb && emb.account === "planthooduk", emb);
check("Embed-Text: Caption ohne Beiwerk", emb && /^Aromatic thai green curry soup/.test(emb.caption) && /On the menu now/.test(emb.caption) && !/Kommentare|Gefällt|Follower/.test(emb.caption), emb && emb.caption);
const embHtml = '<div class="Caption"><a class="CaptionUsername" href="#">kochmitlisa</a><br/><br/>Linsen-Curry 🍛<br/>Zutaten:<br/>250 g rote Linsen<br/>1 Zwiebel<div class="CaptionComments">x</div></div>';
const eh = K.parseInstagramEmbed(embHtml);
check("Embed-HTML mit Zeilenumbrüchen", eh && eh.account === "kochmitlisa" && eh.caption.split("\n").length >= 4, eh);

// ---------------------------------------------------------------- Echte Captions ohne Zeilenumbrüche (Kurzbefehl-Test vom iPhone)
const wandelTxt = "veganer.wandel Profil ansehen Gefällt 25.411 Mal veganer.wandel Caramelized Onion Soup (🇩🇪/🇬🇧) *anzeige* Big shoutout to @hexclad_europe. Yours, Kevin 🇩🇪 Das brauchst du 4 große weiße Zwiebeln 3 Knoblauchzehen, fein gehackt 800 ml Gemüsebrühe 600 g Kartoffeln, 1-cm-Würfel 200 g Frischkäse (v) Etwas Öl Salz, Pfeffer 1 EL Thymian 1 EL Senf Petersilie, fein gehackt Chiliflocken Brot zum Dippen So machst du es 1. Zwiebeln in Halbringe schneiden und in etwas Öl mit einer Prise Salz 15–20 Minuten karamellisieren. 2. Knoblauch, Thymian, Pfeffer und Senf einrühren und kurz mitbraten. 3. Frischkäse einrühren, bis er vollständig schmilzt. 4. Mit Gemüsebrühe aufgießen und aufkochen lassen. 5. Kartoffelwürfel zugeben und 15 Minuten weich köcheln. 🇬🇧 What you need 4 large white onions 3 garlic cloves 800 ml vegetable broth How to make it 1. Slice the onions. 2. Add garlic. #soup Alle 167 Kommentare ansehen Kommentieren … Instagram";
const wE = K.parseInstagramEmbed(wandelTxt), wA = K.analyse({ caption: wE.caption, account: wE.account });
check("Fließtext: deutsche Fassung gewählt", !wA.recipe.ingredients.some(i => /onion|broth/i.test(i.name)), wA.recipe.ingredients.map(i => i.name));
check("Fließtext: Zutaten getrennt", wA.recipe.ingredients.length >= 12 && wA.recipe.ingredients.some(i => i.key === "gemüsebrühe" && i.qty === 800), wA.recipe.ingredients.map(i => i.raw));
check("Fließtext: Schritte getrennt", wA.recipe.steps.length === 5, wA.recipe.steps);
check("(v) = vegan", wA.recipe.diet.includes("vegan"), wA.recipe.dietEvidence);
const dvE = K.parseInstagramEmbed("dr.vegan Speichern Gefällt 56.348 Mal dr.vegan Spicy Peanut Noodles 🍜 Ingredients: Noodles • Peanut butter • Chili crisp • Garlic Instructions: Cook noodles. Mix everything. FULL RECIPE ON MY BLOG Drveganblog dot com (LINK IN MY BIO) #noodles Alle 212 Kommentare ansehen");
const dvA = K.analyse({ caption: dvE.caption });
check("\"dot com\" wird Blog-Link", dvA.next && dvA.next.action === "blog" && dvA.next.url === "https://drveganblog.com", dvA.next);
check("Bullet-Zutaten", dvA.recipe.ingredients.length === 4, dvA.recipe.ingredients.map(i => i.name));

// ================================================================ Phase 1 (18.10.2026)
// Übersetzung
i = L("2 cups chickpeas, drained");
check("EN: Kichererbsen + Zustand", i.name === "Kichererbsen" && i.state === "abgetropft" && /abgetropft/.test(i.note) && i.nameOriginal, i);
i = L("1 tbsp finely chopped fresh parsley");
check("EN: Notiz übersetzt", i.name === "Petersilie" && /fein gehackt/.test(i.note) && !/chopped/.test(i.note), i);
i = L("1 onion");
check("EN: Singular bei 1 Stück", i.name === "Zwiebel", i);
i = L("2 red onions");
check("EN: Plural", i.name === "Rote Zwiebeln" && i.key === "rote zwiebel", i);
i = L("2 Tsp agave or maple syrup");
check("EN: Alternative übersetzt", i.name === "Agavendicksaft" && i.note === "oder Ahornsirup", i);
i = L("1 540ml can white kidney beans");
check("Dosengröße", i.unit === "Dose" && /540 ml/.test(i.note) && i.name === "Weiße Bohnen", i);
i = L("juice and zest of 1 lemon");
check("Saft und Abrieb", i.name === "Zitrone" && /Saft und Abrieb/.test(i.note), i);
check("Titel: Englisch -> Deutsch", K.translateTitle("Spicy Peanut Noodles") === "Scharfe Erdnuss-Nudeln", K.translateTitle("Spicy Peanut Noodles"));
check("Titel: One-Pot", K.translateTitle(K.polishTitle("COZY SOUP SZN EP 4: VIRAL ONE-POT VEGAN LASAGNE SOUP")) === "Vegane Lasagne-Suppe aus einem Topf");
check("Titel: Werbung in Klammer weg", K.translateTitle(K.polishTitle("Lemon Pasta (Best Summer Pasta)")) === "Zitronen-Pasta");
check("Titel: unbekanntes Wort -> unverändert", K.translateTitle("Himbeer Chia Oats") === null);
check("Titel: mit …", K.translateTitle("Crispy Tofu with Rice and Broccoli") === null || /mit Reis/.test(K.translateTitle("Crispy Tofu with Rice")), K.translateTitle("Crispy Tofu with Rice"));
// Zeilen
let pt = K.parseText("Himbeer Oats\nDu brauchst 👇\n2-3 Hände voll Himbeeren (gefrorene auftauen oder frische nehmen)\n1 TL Chiasamen\n50 g Haferflocken\nTopping: Joghurt oder Skyr, Kokosraspeln\nAlles vermischen und genießen.");
check("Hände voll bleibt Zutat", pt.ingredients.some(x => x.key === "himbeere" && x.unit === "Handvoll"), pt.ingredients.map(x => x.raw));
check("Topping-Liste getrennt + optional", pt.ingredients.filter(x => x.optional).length >= 2, pt.ingredients.map(x => [x.name, x.optional]));
pt = K.parseText("Green Pea Pasta\nRecipe (Serves 4):\n1. Cook the pasta.\n2. In a blender, blend 1 540ml can white beans, 2 cups of thawed peas, 1/4 cup nutritional yeast and 1 cup soy milk until smooth.\n3. Add the juice of 1/2 lemon.");
check("Zutaten aus dem Fließtext", pt.ingredients.length >= 4 && pt.ingredientsFromSteps, pt.ingredients.map(x => x.name));
check("½ Bund frische Petersilie bleibt zusammen", K.parseText("Pesto\nZutaten\n½ Bund frische Petersilie 50 g Pinienkerne 30 g Parmesan 100 ml Olivenöl 1 Knoblauchzehe Salz Pfeffer Zubereitung Alles pürieren und abschmecken. Fertig ist das Pesto für Pasta oder Brot, schmeckt auch auf Bowls und hält sich im Kühlschrank etwa eine Woche lang gut verschlossen.").ingredients.some(x => x.key === "petersilie" && x.unit === "Bund"));
check("Schritt-Zeile keine Zutat", K.parseIngredientLine("Den Salat hineingeben und alles gut vermengen") === null);
check("Mathematische Buchstaben", K.normalizeFancy("𝐅𝐔𝐋𝐋 𝐑𝐄𝐂𝐈𝐏𝐄") === "FULL RECIPE");
// Wo steht das Rezept?
const loc = c => K.recipeLikelihood(K.analyse({ caption: c, url: "https://www.instagram.com/reel/X/" }), c, "https://www.instagram.com/reel/X/");
check("Blog (fette Schrift)", loc("Tofu Shawarma\n\n𝐅𝐔𝐋𝐋 𝐑𝐄𝐂𝐈𝐏𝐄 𝐎𝐍 𝐌𝐘 𝐁𝐋𝐎𝐆\n𝐃𝐫𝐯𝐞𝐠𝐚𝐧𝐛𝐥𝐨𝐠 𝐝𝐨𝐭 𝐜𝐨𝐦 (𝐋𝐈𝐍𝐊 𝐈𝐍 𝐌𝐘 𝐁𝐈𝐎)\n#healthyrecipe").wo === "blog");
check("Kommentar", loc("Salmon Sushi Bowl #sushibowl #easyrecipe\n\n➡️ FULL RECIPE IN THE PINNED COMMENT").wo === "kommentar");
check("Nachricht", loc("Malai Kofta\n\nComment “recipe” for the full recipe straight to your DMs! #curry #easyrecipe").wo === "nachricht");
check("Kochbuch", loc("This Lasagne is pg. 196 of my cookbook. #lasagne #highprotein").wo === "kochbuch");
check("Restaurant ist kein Rezept", !loc("Thai green curry soup with lentils 📌 On the menu now at our restaurant").recipe);
// Portionen
let ana = K.analyse({ caption: "Blechkuchen mit Zimt\nZutaten:\n300 g Mehl\n150 g Zucker\n1 Pck Backpulver\n200 ml Haferdrink\nZubereitung:\nAlles verrühren und auf dem Backblech verteilen.\nBei 180 °C 25 Minuten backen." }).recipe;
check("Backblech = 20 Stück", ana.servings === 20 && ana.servingsUnit === "Stück" && ana.servingsEstimated, [ana.servings, ana.servingsBasis]);
ana = K.analyse({ caption: "Freezer Cookies\nZutaten:\n200 g Haferflocken\n100 g Erdnussbutter\n50 ml Ahornsirup\nZubereitung:\nAlles mischen, 12 Cookies formen.\nEinfrieren." }).recipe;
check("12 Cookies = 12 Stück", ana.servings === 12 && ana.servingsUnit === "Stück", [ana.servings, ana.servingsUnit]);
ana = K.analyse({ caption: "Green Smoothie\nZutaten:\n1 Banane\n1 Handvoll Spinat\n200 ml Haferdrink\nZubereitung:\nAlles mixen.\nGenießen." }).recipe;
check("Smoothie = 1 Portion", ana.servings === 1, ana.servings);
ana = K.analyse({ caption: "Linsen-Curry\nZutaten:\n300 g rote Linsen\n400 ml Kokosmilch\n1 Zwiebel\n2 EL Olivenöl\n400 g gehackte Tomaten\nZubereitung:\nZwiebel anbraten.\nAlles 20 Minuten köcheln." }).recipe;
check("ohne Angabe: Nachfrage vorgemerkt", ana.servingsPending === "energie" && ana.askServings);
K.berechneNaehrwerte(ana, NW);
check("Portionen aus Energie geschätzt", ana.servings >= 3 && ana.servings <= 5 && ana.servingsEstimated, [ana.servings, ana.nutrition.values.kcal]);
// Labels
check("Labels gruppiert, Gang zuerst", ana.labels[0].gruppe === "Gang" && ana.labels.some(l => l.gruppe === "Hauptzutat" && l.label === "Hülsenfrüchte") && !ana.labels.some(l => l.gruppe === "Creator"), ana.labels);
check("Labels: Zeit", ana.labels.some(l => l.gruppe === "Zeit"));
// Nährwerte: Zustand
const reisRoh = K.analyse({ caption: "Reis\nZutaten:\n100 g Reis\n1 Prise Salz\nZubereitung:\nKochen.\nFertig." }).recipe;
const reisGek = K.analyse({ caption: "Reis\nZutaten:\n100 g gekochter Reis\n1 Prise Salz\nZubereitung:\nAufwärmen.\nFertig." }).recipe;
K.berechneNaehrwerte(reisRoh, NW, 1); K.berechneNaehrwerte(reisGek, NW, 1);
check("roh vs. gekocht", reisRoh.nutrition.values.kcal > reisGek.nutrition.values.kcal * 2, [reisRoh.nutrition.values.kcal, reisGek.nutrition.values.kcal]);
const dose = K.analyse({ caption: "Hummus\nZutaten:\n1 Dose Kichererbsen\n2 EL Tahin\nZubereitung:\nPürieren.\nFertig." }).recipe;
K.berechneNaehrwerte(dose, NW, 1);
check("Dose = abgetropft (Konserve)", dose.nutrition.details.some(d => /Konserve, abgetropft/.test(d.bls) && d.gramm === 240), dose.nutrition.details);
// Zuordnungs-Vorschläge
const SU = require("../daten/bls-suche.json");
check("Vorschlag veganer Reibekäse", K.zuordnungsVorschlaege("Veganer Reibekäse", SU, 3).some(v => /Käsealternative/.test(v.name)));
const eig = K.analyse({ caption: "Test\nZutaten:\n100 g Fantasiezutat\n100 g Reis\nZubereitung:\nKochen.\nFertig." }).recipe;
K.berechneNaehrwerte(eig, NW, 1, { zuordnungen: { fantasiezutat: { name: "Test", n: { kcal: 100 } } } });
check("eigene Zuordnung zählt", eig.nutrition.coverage.unmatched.length === 0 && eig.nutrition.details.some(d => d.eigene));
// Einkaufsliste
const mk = (t, lines) => ({ recipe: K.analyse({ caption: t + "\nZutaten:\n" + lines.join("\n") + "\nZubereitung:\nAlles mischen.\nServieren." }).recipe });
const shop = K.shoppingList([mk("A", ["2 EL Olivenöl", "1 Zwiebel"]), mk("B", ["50 ml Olivenöl", "150 g Zwiebeln"]), mk("C", ["1 TL Olivenöl"])], {}, NW);
const oil = shop.find(x => x.key === "olivenöl"), oni = shop.find(x => x.key === "zwiebel");
check("Einkauf: Öl zusammengerechnet", oil && /^ca\. \d+ ml Olivenöl$/.test(oil.text) && oil.partsText === "2 EL · 50 ml · 1 TL", oil);
check("Einkauf: Zwiebeln auf Stück", oni && /^ca\. 3 Zwiebeln$/.test(oni.text), oni && oni.text);
check("Grundvorrat: Olivenöl vorhanden, Zwiebel nicht", oil.have === true && oni.have === false);
check("Grundvorrat: Zucker nicht standard", K.standardVorrat()["zucker"].have === false && K.standardVorrat()["balsamico"].have === true);
const shop2 = K.shoppingList([mk("A", ["2 EL Olivenöl"])], { "olivenöl": { have: false } }, NW);
check("Vorrat-Einstellung gewinnt", shop2[0].have === false);
// Bibliothek
const imp = K.importNeue(["ig:AAA"], [{ id: "AAA" }, { id: "BBB" }, { id: "BBB" }]);
check("Re-Import: nur Neues", imp.neu.length === 1 && imp.neu[0].id === "BBB" && imp.vorhanden.length === 2);
let st = {}, asks = [];
for (let n = 1; n <= 16; n++) { const f = K.folgenVorschlag(st, "dr.vegan"); asks.push(f.fragen ? n : 0); if (n === 5) K.folgenAntwort(st, "dr.vegan", "gefolgt"); }
check("Folgen: beim 5. und 15. Rezept eines Kanals vorschlagen", asks.filter(Boolean).join() === "5,15", asks);
const st2 = {}; K.folgenVorschlag(st2, "x", 1); K.folgenAntwort(st2, "x", "nie");
check("Folgen: „nie“ wird respektiert", !K.folgenVorschlag(st2, "x", 5).fragen && !K.folgenVorschlag(st2, "x", 15).fragen);
check("Folgen: zählt vorhandene Rezepte (Anzahl aus der App)", K.folgenVorschlag({}, "y", 5).fragen);
// Blog-Suche
const pr = K.analyse({ caption: "Spicy Peanut Noodles 🍜\nIngredients:\nNoodles • Peanut butter • Garlic\nFULL RECIPE ON MY BLOG Drveganblog dot com" }).recipe;
const wprm = '<div class="wprm-recipe"><h2 class="wprm-recipe-name">Spicy Peanut Noodles</h2><span class="wprm-recipe-servings">2</span><ul><li class="wprm-recipe-ingredient">200 g noodles</li><li class="wprm-recipe-ingredient">2 tbsp peanut butter</li><li class="wprm-recipe-ingredient">2 cloves garlic</li></ul><div class="wprm-recipe-instruction-text">Cook the noodles.</div><div class="wprm-recipe-instruction-text">Mix the sauce.</div></div>';
const blog = K.parseRecipeHtml(wprm, "https://drveganblog.com/spicy-peanut-noodles/");
check("Rezeptkarte (WPRM) gelesen", blog && blog.ingredients.length === 3 && blog.steps.length === 2 && blog.servings === 2, blog);
check("Treffer per Zutaten geprüft", K.pruefeBlogTreffer(pr, blog).passt, K.pruefeBlogTreffer(pr, blog));

// Übersetzung aus dem Kurzbefehl (Apple-Übersetzer)
const enCap = "Lemon Pasta\nIngredients:\n200 g spaghetti\n1 lemon\n2 tbsp olive oil\nInstructions:\n1. Cook the pasta.\n2. Mix with lemon and oil.";
const deCap = "Zitronenpasta\nZutaten:\n200 g Spaghetti\n1 Zitrone\n2 EL Olivenöl\nAnleitung:\n1. Die Nudeln kochen.\n2. Mit Zitrone und Öl mischen.";
const trA = K.analyse({ caption: enCap, captionDe: deCap }).recipe;
check("Schritte deutsch aus Übersetzung", trA.steps[0] === "Die Nudeln kochen." && trA.stepsOriginal[0] === "Cook the pasta." && trA.lang === "de", trA.steps);
check("Zutaten weiter aus dem Original", trA.ingredients.some(i => i.key === "spaghetti" && i.qty === 200));

// Rezeptsprache statt "Sie"-Form (echte Ausgabe von Apples Übersetzer, iPhone 11, iOS 26.6.1)
check("Sie-Form -> Infinitiv", K.rezeptStil("Kochen Sie die Nudeln in Salzwasser, bis sie al dente sind.") === "Die Nudeln in Salzwasser kochen, bis sie al dente sind.", K.rezeptStil("Kochen Sie die Nudeln in Salzwasser, bis sie al dente sind."));
check("Trennbares Verb", K.rezeptStil("Geben Sie das Öl hinzu.") === "Das Öl hinzugeben.", K.rezeptStil("Geben Sie das Öl hinzu."));
check("Ohne Sie unverändert", K.rezeptStil("Mit Olivenöl, Zitronenschale und Parmesan vermischen.") === "Mit Olivenöl, Zitronenschale und Parmesan vermischen.");
check("Ihre -> die", K.rezeptStil("Heizen Sie Ihren Ofen auf 200 °C vor.") === "Den Ofen auf 200 °C vorheizen.", K.rezeptStil("Heizen Sie Ihren Ofen auf 200 °C vor."));

// Schritte, Überschriften und Titel aus echten Captions (Export 2, Oktober 2026) – nachgebaut
const lasCap = "LASAGNA SOUP (plant-based) 🥫\n\nI wasn’t 100% convinced… you HAVE to make this 🤤\n\nINGREDIENTS (serves 4)\n\n1 brown onion, finely diced\n2x 400g tins cooked brown lentils, drained + rinsed\nSmall glass white wine (or glug of cider)\n1.25 litres hot vegetable stock\nLarge handful fresh basil, leaves roughly chopped\nOlive oil, salt + black pepper\n\nMETHOD (pinned in comments 👇)";
const las = K.analyse({ caption: lasCap }).recipe;
check("2x 400g Dosen = 2 Dosen à 400 g", las.ingredients.some(i => i.qty === 2 && i.unit === "Dose" && /linsen/i.test(i.name)), las.ingredients.map(i => [i.qty, i.unit, i.name]));
check("Liter erkannt", las.ingredients.some(i => i.unit === "l" && i.qty === 1.25));
check("Basilikum mit Hinweis bleibt eine Zutat", las.ingredients.some(i => /basilikum/i.test(i.name) && /grob gehackt/.test(i.note)) && !las.ingredients.some(i => /^leaves/i.test(i.name)), las.ingredients.map(i => i.name));
check("Lasagne-Suppe ist Suppe", las.category === "Suppe & Eintopf" && las.title === "Lasagne-Suppe", [las.title, las.category]);
const lin = K.analyse({ caption: "10 Tage antientzündliche Rezepte für Faule ‼️ Heute ist Tag 4 und ich glaube mein Blick sagt alles 🙃\n\nRezept (2-3 Portionen)\n200g gekochte braune Linsen\n200g Süßkartoffel\n1/2 Gurke\n1/2 Avocado\n\nDressing\n2EL Tomatenmark\n1EL Leinöl\n\n1. Den Backofen auf 200 Grad vorheizen.\n2. Linsen und Süßkartoffel 20 Minuten backen.\n3. Alles mit dem Dressing vermischen." }).recipe;
check("Erzähl-Zeile nicht als Schritt", lin.steps.length === 3 && /Backofen/.test(lin.steps[0]), lin.steps);
check("'Dressing' ist keine Zutat", !lin.ingredients.some(i => /^dressing$/i.test(i.name)), lin.ingredients.map(i => i.name));
check("Titel aus Hauptzutaten statt Zutatenzeile", lin.title === "Linsen-Süßkartoffel-Salat", lin.title);
const kof = K.analyse({ caption: "If you’re celebrating: Shubh diwali! And if not you can celebrate this recipe for this vegan version of an Indian classic.\nMALAI KOFTA (3-4 servings, 1h prep time):\n-340g potatoes\nCook until fork tender and mash\n-2 blocks (400g) firm tofu\nKnead until it‘s a dough and shape into little balls.\n-\nWenn ihr feiert: Shubh diwali! Und wenn nicht, genießt dieses Rezept für eine vegane Version dieses indischen Klassikers.\nMALAI KOFTA (3-4 Portionen, 1 Stunde Zubereitungszeit):\n-340g Kartoffeln\nKochen, bis sie weich sind und zerdrücken\n-2 Blöcke (400g) Tofu\nKneten, bis ein Teig entsteht, und daraus kleine Kugeln formen." }).recipe;
check("Zweisprachig mit Trennstrich: nur Deutsch", kof.steps.every(s => K.langOfText(s) !== "en") && kof.steps.length === 2, kof.steps);
check("Titel ohne Portionsklammer", kof.title === "Malai Kofta", kof.title);
const tt = (c) => K.analyse({ caption: c }).recipe.title;
check("Titel: 'This super easy … is' -> Gericht", tt("This super easy Vegan Pot Pie is the cosiest dinner.\nComment PIE for the recipe") === "Vegan Pot Pie", tt("This super easy Vegan Pot Pie is the cosiest dinner.\nComment PIE for the recipe"));
check("Titel: 'Gewinnspiel' ist kein Gericht", !/gewinnspiel/i.test(tt("Schnell gemacht 💪\n\n* Gewinnspiel / Anzeige *\n\nZutaten:\n200 g Tofu\n1 EL Sojasauce\n2 EL Hummus\nZubereitung:\n1. Tofu anbraten.")));
check("Titel: Serie 'Nr. 5' + nächste Zeile", tt("FAVORITE SAUCE NR. 5 😋\nAmba 🥭\n\nAmba means mango in Marathi.\nRECIPE (10 servings):\n-1 onion\n-3 cloves garlic\nSauté for a few minutes.") === "Amba", tt("FAVORITE SAUCE NR. 5 😋\nAmba 🥭\n\nAmba means mango in Marathi.\nRECIPE (10 servings):\n-1 onion\n-3 cloves garlic\nSauté for a few minutes."));
check("Titel: Zeit-Vorsatz entfernt", /kichererbsen/i.test(tt("15min tomato-chickpeas 😋\n\nRECIPE (1 serving):\n-1 onion, sliced\n-150g cherry tomatoes, halved\nSauté in oil\n-400g chickpeas")), tt("15min tomato-chickpeas 😋\n\nRECIPE (1 serving):\n-1 onion, sliced\n-150g cherry tomatoes, halved\nSauté in oil\n-400g chickpeas"));
check("Kategorie: 'glatte Petersilie' ist kein Latte", K.analyse({ caption: "Veganer Schmortopf\n\n250 g Kräuterseitlinge\n1 Zwiebel\n150 ml Rotwein\n15 g glatte Petersilie" }).recipe.category !== "Getränk");
check("Nährwert-Zeile nicht als Schritt", !K.analyse({ caption: "Pasta\nZutaten:\n200 g Nudeln\n1 Zwiebel\nZubereitung:\n1. Nudeln kochen.\n2. Zwiebel anbraten.\nFett: 34g\nPortionen: 2 | Schwierigkeitsgrad: einfach" }).recipe.steps.some(s => /Fett|Schwierigkeit/.test(s)));
const hd = K.uebersetzeSchritte({ steps: ["## For the sauce", "Mix everything."] }, ["Für die Sauce", "Alles vermischen."]);
check("Überschrift bleibt nach Übersetzung Überschrift", hd.steps[0] === "## Für die Sauce" && hd.steps[1] === "Alles vermischen.", hd.steps);
const nlR = K.analyse({ caption: "Chipotle tofu bowl\nIngrediënten:\n400 g tofu\n1 blik zwarte bonen\nBereiding:\n1. Meng de tomatenpuree met de olie tot een marinade.\n2. Schep de tofu erdoor en bak 25 min." }).recipe;
check("Niederländisch erkannt", K.detectLang(nlR) === "nl", K.detectLang(nlR));
K.uebersetzeZutaten(nlR, ["400 g Tofu", "1 Dose schwarze Bohnen"]);
check("Zutaten-Übersetzung eingelesen", nlR.ingredients[1].unit === "Dose" && /bohnen/i.test(nlR.ingredients[1].name) && nlR.ingredients[1].nameOriginal, nlR.ingredients[1]);

// Video: gesprochener Text und Text aus Videobildern (Kurzbefehl, iPhone)
const trEn = K.analyse({ transcript: "Hey guys, welcome back. Today we are making a creamy lentil curry. First add one onion and two cloves of garlic to a pan with some olive oil. Then add 200 grams of red lentils and one can of coconut milk. Stir in 2 tablespoons of curry powder and let it simmer for 20 minutes. Finally add a handful of spinach and serve with rice. Make sure to follow for more recipes." }).recipe;
check("Transkript EN: Zutaten mit Mengen", trEn.ingredients.length >= 5 && trEn.ingredients.some(i => i.key === "rote linse" && i.qty === 200) && trEn.ingredients.some(i => i.unit === "Dose"), trEn.ingredients.map(i => [i.qty, i.unit, i.name]));
check("Transkript EN: Schritte ohne Begrüßung/Werbung", trEn.steps.length === 4 && !trEn.steps.some(s => /welcome|follow/i.test(s)), trEn.steps);
check("Transkript EN: Titel aus 'we are making'", /linsen-curry/i.test(trEn.title), trEn.title);
const trDe = K.analyse({ transcript: "Hallo ihr Lieben. Heute gibt es Ofengemüse. Zuerst schneidest du 500 Gramm Kartoffeln und eine rote Paprika klein. Dann kommen zwei Esslöffel Olivenöl und ein Teelöffel Paprikapulver dazu. Alles gut vermischen und 30 Minuten bei 200 Grad backen. Zum Schluss 200 Gramm Feta darüber bröseln." }).recipe;
check("Transkript DE: Nomen ohne Verbreste", trDe.ingredients.some(i => i.name === "Feta" && i.qty === 200) && trDe.ingredients.some(i => /paprika/i.test(i.name) && i.qty === 1), trDe.ingredients.map(i => i.name));
check("Transkript DE: 4 Schritte", trDe.steps.length === 4, trDe.steps);
const fr = K.mergeFrameText("Linsen-Curry\nGefällt 1.234 Mal\n200 g rote\n200 g rote Linsen\nLinsen-Curry\n1 Dose Kokosmilch\n12:30\n@veganchef\n1 Dose Kokosmilch\nAlles 20 Min köcheln");
check("Videobilder: doppelte Zeilen und Instagram-Bedienung weg", fr === "Linsen-Curry\n200 g rote Linsen\n1 Dose Kokosmilch\nAlles 20 Min köcheln", fr);
// Nährwerte: neue Zuordnungen, niederländische Namen, Arbeitsschritte sind keine Zutaten
const NW2 = require("../daten/naehrwerte.json");
const nwR = K.analyse({ caption: "Test\nZutaten:\n300 g Austernpilze\n200 ml Rotwein\n1 Feta\n2 el olijfolie\n3 tenen knoflook\nablöschen.\nEINRÜHREN\nZubereitung:\n1. Alles braten." }).recipe;
check("Arbeitsschritte nicht als Zutat", !nwR.ingredients.some(i => /ablöschen|einrühren/i.test(i.name)), nwR.ingredients.map(i => i.name));
check("Niederländische Zutaten übersetzt", nwR.ingredients.some(i => i.name === "Olivenöl" && i.unit === "EL") && nwR.ingredients.some(i => /knoblauch/i.test(i.name)), nwR.ingredients.map(i => i.name));
K.berechneNaehrwerte(nwR, NW2, null, {});
check("Nährwerte: Austernpilze, Rotwein, Feta bekannt", nwR.nutrition.coverage.unmatched.length === 0, nwR.nutrition.coverage.unmatched);
check("Portionen: 'for 1-2 hours' ist keine Portionsangabe", K.analyse({ caption: "Stew\nIngredients:\n* 2 cups lentils, soaked for 1-2 hours\n* 1 onion\nMethod:\n1. Cook everything." }).recipe.servings !== 1);
check("Englischer Titel erkannt", K.isEnglishTitle("Romesco-Style Butter Beans") && !K.isEnglishTitle("Linsen-Curry") && !K.isEnglishTitle("Pasta alla vodka"));

// Zutaten je Schritt, Gruppen und geschätzte Mengen
const grp = K.analyse({ caption: "Linsensalat\nZutaten:\n200 g Linsen\n1 Gurke\nDressing\n2 EL Tomatenmark\n1 EL Leinöl\nZubereitung:\n1. Die Linsen 20 Minuten kochen.\n2. Alle Zutaten für das Dressing verrühren.\n3. Linsen mit den restlichen Zutaten vermengen." }).recipe;
const gm = K.stepIngredients(grp), nm = (k) => gm[k].map(n => grp.ingredients[n].name);
check("Gruppe 'Dressing' erkannt", grp.ingredients.filter(i => i.group === "Dressing").length === 2, grp.ingredients.map(i => [i.group, i.name]));
check("Schritt-Zutaten: Linsen", nm(0).join() === "Linsen", nm(0));
check("Schritt-Zutaten: 'alle Zutaten für das Dressing'", nm(1).length === 2 && nm(1).includes("Tomatenmark"), nm(1));
check("Schritt-Zutaten: 'restliche Zutaten' = Gurke", nm(2).includes("Gurke") && !nm(2).includes("Tomatenmark"), nm(2));
const est = K.analyse({ caption: "Pasta\nFür 2 Portionen\nZutaten:\nSpaghetti\nOlivenöl\n2 Tomaten\nSalz\nZubereitung:\n1. Spaghetti kochen.\n2. Mit Öl und Tomaten mischen." }).recipe;
const sp = est.ingredients.find(i => i.key === "spaghetti");
check("Fehlende Menge geschätzt und markiert", sp.qty === 200 && sp.unit === "g" && sp.qtyEstimated, sp);
check("Salz bleibt ohne Menge", est.ingredients.find(i => i.key === "salz").qty == null);
check("Erzählsatz ist kein Schritt", !K.analyse({ caption: "Curry\nZutaten:\n200 g Reis\n1 Zwiebel\n2 EL Öl\nZubereitung:\n1. Reis kochen.\n2. Meine Mutter hat das früher oft gemacht und ich liebe es.\n3. Zwiebel anbraten." }).recipe.steps.some(s => /Mutter/.test(s)));

// T1 (iPhone 11, Live Text aus Bildschirmfoto eines Reels, Namen anonymisiert)
const t1 = "18:40\n‹ one sec\n40\nHERBST REZEPT ZUM ABNEHMEN\nHokkaido\nKürbis\nRinderhack\nCherry-tomaten\nstückige Tomaten\nFeta\n422 kcal\nE: 45 g, K: 31 g, F: 13 g\nbeispiel.wiki\nFolgen\nDiese Low Carb Kürbispfanne kannst Du praktisch jeden Tag während Deiner Diät essen. Denn sie ..\nperson.a und 1 weitere Person sind Follower\n9\n＝\nKommentar hinzufügen …";
const t1r = K.analyse({ ocrText: t1 }).recipe;
check("T1: Zutaten ohne Bedienelemente", t1r.ingredients.length === 5 && t1r.ingredients.some(i => i.name === "Hokkaido Kürbis") && !t1r.ingredients.some(i => /follower|kommentar|wiki|kcal/i.test(i.raw)), t1r.ingredients.map(i => i.raw));
check("T1: Titel ist das Gericht", /kürbispfanne/i.test(t1r.title), t1r.title);
check("T1: Creator-Nährwerte E/K/F gelesen", t1r.nutritionDeclared && t1r.nutritionDeclared.protein === 45 && t1r.nutritionDeclared.fat === 13, t1r.nutritionDeclared);
check("T1: Werbesatz kein Schritt", t1r.steps.length === 0, t1r.steps);

// Einbettungstext vom Kurzbefehl (Zeilen), verschiedene Varianten
const capX = "Linsen-Curry 🍛\nZutaten:\n200 g rote Linsen\n1 Dose Kokosmilch\nZubereitung:\n1. Alles 20 Minuten köcheln.";
const embDE = "\n\nkoch.lisa\nVerifiziert\nOriginal-Audio\nProfil ansehen\n\nkoch.lisa\n12 Beiträge · 3K Follower\n\n\nMehr auf Instagram ansehen\n\nGefällt mir\nKommentieren\nTeilen\nSpeichern\nGefällt 1.234 Mal\nkoch.lisa\n\n" + capX + "\nAlle 12 Kommentare ansehen\nKommentieren …\nInstagram\n";
const embNoLike = "\n\nkoch.lisa\nProfil ansehen\n\nMehr auf Instagram ansehen\n\nGefällt mir\nKommentieren\nTeilen\nSpeichern\nkoch.lisa\n\n" + capX + "\nKommentar hinzufügen …\nInstagram\n";
const embEN = "\n\nkoch.lisa\nView profile\n\nView more on Instagram\n\nLike\nComment\nShare\nSave\nLiked by anna and others\nkoch.lisa\n\n" + capX + "\nAdd a comment…\nInstagram\n";
[["DE", embDE], ["ohne Likes", embNoLike], ["EN", embEN]].forEach(([n, e]) => { const r = K.parseInstagramEmbed(e); check("Einbettung " + n + ": Beschreibung und Konto", r && r.caption === capX && r.account === "koch.lisa", r); });
check("Einbettung ohne Beschreibung -> null", K.parseInstagramEmbed("\n\nDieser Beitrag ist nicht verfügbar\nMehr auf Instagram ansehen\nInstagram\n") === null);

// Lernen ohne KI
const LL = K.neuerLernspeicher();
const capL = (n) => "Rezept " + n + "\nZutaten:\n200 g Nudeln\n1 Zwiebel\nZubereitung:\n1. Nudeln kochen.\n2. Zwiebel anbraten.\nFolge meinem Kanal für noch mehr schnelle Rezepte jeden Tag\nRezept für 2 Portionen";
let gelernt = [];
for (let n = 1; n <= 3; n++) { const inp = { caption: capL(n), account: "koch.lisa" }; gelernt = gelernt.concat(K.lerneAusRezept(LL, inp, K.analyse(inp, { lernen: [LL] }).recipe)); }
check("Lernen: Creator-Floskel nach 3 Rezepten", gelernt.some(x => /folge meinem kanal/.test(x)) && !gelernt.some(x => /portionen/.test(x)), gelernt);
const neuR = K.analyse({ caption: capL(4) + "\nFolge meinem Kanal für noch mehr schnelle Rezepte jeden Tag", account: "koch.lisa" }, { lernen: [LL] }).recipe;
check("Lernen: Floskel wird ausgeblendet, Portionen bleiben", neuR.servings === 2 && !/folge/i.test((neuR.description || "") + neuR.steps.join(" ")), [neuR.servings, neuR.description]);
const altR = K.analyse({ caption: "Curry\nZutaten:\n200 g Reis\nTofu-Tipp vom Bauern\nZubereitung:\n1. Reis kochen.\n2. Am Sonntag mit Zitrone darüber geben.\n3. Servieren." }).recipe;
const neuK = JSON.parse(JSON.stringify(altR)); neuK.steps = neuK.steps.filter(s => !/Sonntag/.test(s));
const kor = K.lerneKorrektur(LL, altR, neuK);
check("Lernen: entfernter Schritt wird Regel", kor.length === 1 && Object.keys(LL.keinSchritt).length === 1, kor);
check("Lernen: Regel wirkt bei neuer Auswertung", !K.analyse({ caption: "Curry\nZutaten:\n200 g Reis\nZubereitung:\n1. Reis kochen.\n2. Am Sonntag mit Zitrone darüber geben." }, { lernen: [LL] }).recipe.steps.some(s => /Sonntag/.test(s)));
const ex = K.lernExport(LL, { app: "test" });
check("Lernen: Export enthält Regeln, keine Rezepttexte", ex.regeln.keinSchritt.length === 1 && ex.regeln.floskeln["koch.lisa"] && !JSON.stringify(ex).includes("200 g Nudeln"), ex);

const fl0 = Object.keys(K.lernRegeln([LL]).floskeln["koch.lisa"] || {});
LL.keineFloskel = {}; fl0.forEach(x => { LL.keineFloskel[x] = 1; });
check("Lernen: gelöschte Floskel wird nicht mehr angewendet", fl0.length > 0 && !Object.keys(K.lernRegeln([LL]).floskeln["koch.lisa"] || {}).length, fl0);
const zentralTest = { floskeln: { "koch.lisa": fl0 } };
check("Lernen: zentrale Regeln gelten ohne lokalen Speicher", Object.keys(K.lernRegeln([zentralTest]).floskeln["koch.lisa"] || {}).length === fl0.length);

// Nährwerte selbst eintragen: Plausibilitätsprüfung
const BLS = require("../daten/bls-suche.json");
const pOk = K.pruefeNaehrwerte({ kcal: 540, fat: 31, satFat: 19, carbs: 58, sugar: 56, fiber: 2, protein: 5, salt: 0.2 }, { name: "Schokolade", suche: BLS });
check("Nährwerte: plausible Verpackungswerte ohne Fehler und Hinweise", pOk.ok && !pOk.hinweise.length, pOk);
const pKj = K.pruefeNaehrwerte({ kcal: 2260, fat: 31, carbs: 58, protein: 5 }, {});
check("Nährwerte: Kilojoule werden erkannt und umgerechnet", !pKj.ok && pKj.kcalAusKj === 540, pKj);
check("Nährwerte: Summe über 100 g (Portion statt 100 g) ist ein Fehler", !K.pruefeNaehrwerte({ kcal: 500, fat: 30, carbs: 70, protein: 25 }).ok);
check("Nährwerte: Zucker größer als Kohlenhydrate ist ein Fehler", !K.pruefeNaehrwerte({ kcal: 200, fat: 0, carbs: 40, sugar: 60, protein: 10 }).ok);
check("Nährwerte: Erythrit (0 kcal) gibt nur einen Hinweis", (r => r.ok && r.hinweise.length === 1)(K.pruefeNaehrwerte({ kcal: 0, fat: 0, carbs: 100, protein: 0 })));
check("Nährwerte: Abweichung vom BLS wird gemeldet", K.pruefeNaehrwerte({ kcal: 60, fat: 1, carbs: 10, protein: 2 }, { name: "Kokosöl", suche: BLS }).hinweise.some(h => /BLS/.test(h)));
const eigNw = K.eigenerNaehrwert("Proteinpudding", { kcal: 80, fat: 1.5, carbs: 6, protein: 10 }, { stk: 200, quelle: "Verpackung" });
const rP = K.analyse({ caption: "Zutaten:\n1 Proteinpudding\n100 g Haferflocken\n\nZubereitung:\n1. Haferflocken mit dem Pudding verrühren und genießen." }).recipe;
K.berechneNaehrwerte(rP, require("../daten/naehrwerte.json"), null, { zuordnungen: { [rP.ingredients[0].key]: eigNw } });
check("Nährwerte: eigene Angabe mit Stückgewicht fließt in die Rechnung", rP.nutrition.details.some(d => d.herkunft === "eigene Angabe" && d.gramm === 200), rP.nutrition.details);
const exN = K.lernExport(K.neuerLernspeicher(), { zuord: { proteinpudding: Object.assign({ zutat: "Proteinpudding" }, eigNw), x: { geprueft: true, name: "zentral" } } });
check("Nährwerte: Export enthält eigene Angaben mit Quelle, keine zentralen", exN.naehrwerte.proteinpudding.quelle === "Verpackung" && !exN.naehrwerte.x, exN.naehrwerte);

// Teilen-Probleme lernen
const dg = K.teilenDiagnose("REZEPTBUCH\nhttps://www.instagram.com/reel/AbC123\n###TEXT###\nkoch.lisa\nProfil ansehen\nGefällt mir\nKommentieren\nTeilen\nSpeichern\nkoch.lisa\nDas ist ein sehr langer Rezepttext, der nicht in der Diagnose landen darf, weil er Inhalt ist.\n200 g Nudeln\nInstagram\n###DEUTSCH###\n");
check("Teilen-Diagnose: Link, Kopf und Fuß ohne Rezepttext", dg.link === "https://www.instagram.com/reel/AbC123" && dg.kopf.includes("Speichern") && dg.fuss.includes("Instagram") && !JSON.stringify(dg).includes("Rezepttext"), dg);
const LF = K.neuerLernspeicher();
K.lerneTeilenFehler(LF, { grund: "nicht-gelesen", diagnose: dg }); K.lerneTeilenFehler(LF, { grund: "nicht-gelesen", diagnose: dg });
check("Teilen-Probleme: gleiche Fehler werden gezählt statt doppelt gespeichert", LF.fehler.length === 1 && LF.fehler[0].anzahl === 2);
LF.fehler[0].gesendet = true; K.lerneTeilenFehler(LF, { grund: "keine-daten", diagnose: K.teilenDiagnose("") });
check("Teilen-Probleme: Export enthält nur noch nicht gesendete", K.lernExport(LF, {}).teilenFehler.length === 1);

// 20.10. Tests aus Jakobs iPhone-Test
const rV = K.analyse({ caption: "Vegane Bowl\n\nZutaten:\n200 g Tofu\n2 EL vegane Mayo\n100 ml Hafermilch\n50 g veganer Feta\n1 EL Butter (vegan)\n\nZubereitung:\n1. Tofu anbraten.\n2. Alles mischen." }).recipe;
check("Vegan: vegane Mayo, veganer Feta, Butter (vegan) zählen nicht als tierisch", rV.diet.includes("vegan") && rV.labels.filter(l => l.gruppe === "Ernährung").map(l => l.label).join() === "vegan", rV.labels);
const rC = K.analyse({ caption: "Cremige Pasta #vegan\n\nZutaten:\n250 g Nudeln\n200 ml Sahne\n50 g Parmesan\n\nZubereitung:\n1. Nudeln kochen.\n2. Mit Sahne und Parmesan mischen." }).recipe;
check("Vegan: Creator sagt #vegan -> Sahne/Parmesan sind vegane Alternativen (laut Creator)", rC.diet.includes("vegan") && rC.dietBasis === "laut Creator", [rC.diet, rC.dietBasis]);
const rM = K.analyse({ caption: "Auch vegan möglich: Käsespätzle\n\nZutaten:\n400 g Spätzle\n200 g Bergkäse\n2 Zwiebeln\n\nZubereitung:\n1. Spätzle kochen.\n2. Mit Käse schichten." }).recipe;
check("Vegan: „auch vegan möglich“ macht Käsespätzle nicht vegan, Spätzle nicht glutenfrei", !rM.diet.includes("vegan") && !rM.labels.some(l => l.label === "glutenfrei"), [rM.diet, rM.labels.map(l => l.label)]);
const rG = K.analyse({ caption: "Creamy pasta\n\nIngredients:\n200 g pasta\n150 g Oyster mushrooms\n2 tbsp Nutritional yeast Juice of ½ lemon Chives\nveganer „Kashk“\n300 ml heißes Wasser\n\nInstructions:\n1. Cook the pasta.\n2. Fry the mushrooms." }).recipe;
const gn = rG.ingredients.map(i => i.name);
check("Zutaten: zusammengeklebte Zeile wird getrennt, Austernpilze übersetzt, Anführungszeichen weg, heißes Wasser ist Grundvorrat",
  gn.includes("Hefeflocken") && gn.includes("Zitronensaft") && gn.includes("Schnittlauch") && gn.includes("Austernpilze") && gn.includes("Veganer Kashk") && rG.ingredients.find(i => /wasser/i.test(i.name)).staple, gn);
const rA = K.analyse({ caption: "Cremiger Dip\n\nZutaten:\n150 g Cashews\n100 ml Wasser\n1 Zitrone\n1 TL Salz\n2 EL Granatapfelkerne\n\nZubereitung:\n1. Cashews 2 Stunden einweichen.\n2. Alles mixen bis cremig.\n3. Mit Granatapfelkernen toppen und servieren." }).recipe;
check("Schritte: „Alles mixen“ nennt die gemeinten Zutaten, Toppings bleiben draußen", /Alles \(.*Wasser.*Zitrone.*\) mixen/.test(rA.steps[1]) && !/Granatapfel/.test(rA.steps[1]), rA.steps);
const rT = K.analyse({ caption: "Linsen-Curry\n\nZutaten:\n1 Zwiebel\n200 g rote Linsen\n400 ml Kokosmilch\n1 EL Currypaste\n\nZubereitung:\n1. Zwiebel würfeln und anbraten.\n2. Linsen, Currypaste und Kokosmilch dazugeben und köcheln lassen.\n3. Servieren." }).recipe;
check("Zeit: ohne Angabe aus Arbeitsschritten geschätzt", rT.timeEstimated && rT.timeTotal >= 20 && rT.timeTotal <= 45, rT.timeTotal);
const LZ = K.neuerLernspeicher(); for (let k = 0; k < 3; k++) K.lerneAusRezept(LZ, { caption: "x", url: "u" + k }, K.analyse({ caption: "Suppe\n\nZutaten:\n1 Zwiebel\n500 ml Brühe\n\nZubereitung:\n1. Alles 40 Minuten köcheln lassen." }).recipe);
const rT2 = K.analyse({ caption: "Eintopf\n\nZutaten:\n1 Zwiebel\n500 ml Brühe\n\nZubereitung:\n1. Alles köcheln lassen." }, { lernen: [LZ] }).recipe;
check("Zeit: gelernte Dauer (köcheln ≈ 40 Min.) wird genutzt", LZ.zeiten["köcheln"].n === 3 && rT2.timeTotal >= 40, [LZ.zeiten, rT2.timeTotal]);
check("Lernen: Protokoll je Rezept mit Link, ohne Rezepttext", LZ.protokoll.length === 3 && LZ.protokoll[0].link === "u0" && !JSON.stringify(LZ.protokoll).includes("Brühe"), LZ.protokoll[0]);

// ---------------------------------------------------------------- Zeit (eine Angabe bis zum Essen, 21.10.)
const zt = (cap) => K.analyse({ caption: cap, url: "https://example.org/p/1" }).recipe;
let z = zt("Linsen-Curry\n\nZutaten\n1 Zwiebel\n2 Knoblauchzehen\n200 g rote Linsen\n400 ml Kokosmilch\n1 EL Currypaste\n200 g Reis\n\nZubereitung\nZwiebel und Knoblauch fein würfeln und in Öl glasig dünsten.\nCurrypaste dazugeben und kurz anrösten.\nLinsen und Kokosmilch dazugeben und 25 Minuten köcheln lassen.\nDen Reis in 10 Minuten garen.\nMit Koriander servieren.");
check("Zeit A: „in 10 Minuten“ im Schritt ist nicht die Gesamtzeit", z.timeTotal >= 45 && z.timeTotal <= 60, z.timeTotal);
z = zt("Pilz-Orzotto\n\nIngredients\n250g mushrooms\n2 leeks\n200g orzo\n750ml vegetable stock\n\nMethod\n1. Prep – Tear the mushrooms. Slice the leeks.\n2. Fry mushrooms until golden. Cook the leeks for 5–6 mins until soft. Add garlic and fry for 1 min. Add orzo and toast for 2 mins.\n3. Add stock and simmer for 10 mins, stirring regularly.\n4. Serve with chives.");
check("Zeit B: alle Zeiten eines Schritts zählen", z.timeTotal >= 25 && z.timeTotal <= 45, z.timeTotal); // 28.10.: Schritte ohne Zeit kürzer, wenn das Rezept Zeiten nennt
z = zt("Ofengemüse mit Feta\n\nZubereitungszeit: 15 Minuten\n\nZutaten\n2 Paprika\n1 Zucchini\n200 g Feta\n\nZubereitung\nGemüse in Stücke schneiden und mit Öl mischen.\nFeta in die Mitte legen und 40 Minuten bei 200 °C backen.\nMit Kräutern servieren.");
check("Zeit C: nur Arbeitszeit angegeben → Backzeit kommt dazu", z.timeTotal >= 55 && z.timeTotal <= 65 && z.timePrep === 15, z.timeTotal);
check("Zeit C: „Zubereitungszeit: 15 Minuten“ ist kein Schritt", !z.steps.some(s => /szeit|15 Minuten/.test(s)), z.steps);
z = zt("Over-Night-Brötchen\n\nZutaten\n500 g Mehl\n350 ml Wasser\n5 g Hefe\n10 g Salz\n\nZubereitung\nAlle Zutaten 5 Minuten verkneten.\nDen Teig über Nacht im Kühlschrank gehen lassen.\nAm nächsten Morgen 8 Brötchen formen und 30 Minuten ruhen lassen.\nBei 230 °C 20 Minuten backen.");
check("Zeit D: „über Nacht“ als Hinweis, Rest gezählt", z.timeOvernight === true && z.timeTotal >= 50 && z.timeTotal <= 70, [z.timeTotal, z.timeOvernight]);
z = zt("Bunter Salat\n\nZutaten\n1 Gurke\n3 Tomaten\n1 rote Zwiebel\n1 Paprika\n2 Möhren\n1 Avocado\n1 Bund Petersilie\n100 g Feta\n1 Dose Kichererbsen\n\nZubereitung\nGurke, Tomaten, Zwiebel, Paprika und Möhren klein schneiden. Avocado würfeln, Petersilie hacken.\nKichererbsen abspülen.\nAlles mit dem Dressing vermengen und Feta darüberbröseln.");
check("Zeit E: Schneiden zählt je Zutat", z.timeTotal >= 15 && z.timeTotal <= 30, z.timeTotal); // 28.10.: 2 Min. je Zutat (Messung an 411 Blog-Rezepten)
z = zt("Schnelle Blechpizza\n\nZutaten\n450 g Mehl\n240 g Wasser\n50 g Olivenöl\n1 TL Backpulver\n100 g passierte Tomaten\n1 Mozzarella\n\nZubereitung\nMehl, Wasser, Öl und Backpulver zu einem Teig verkneten und abgedeckt 20 Minuten ruhen lassen. Währenddessen den Ofen auf 220 °C vorheizen.\nTeig ausrollen und aufs Blech legen.\nMit Tomaten und Mozzarella belegen und 20–25 Minuten backen.");
check("Zeit: Pizza mit Ruhe- und Backzeit ≈ 1 Std. (wie Cookidoo)", z.timeTotal >= 55 && z.timeTotal <= 70, z.timeTotal);
z = zt("Ofenlachs\n\nGesamtzeit: 20 Minuten\n\nZutaten\n2 Lachsfilets\n1 Zitrone\n\nZubereitung\nLachs würzen und 45 Minuten bei 180 °C backen.");
check("Zeit: Creator-Angabe kürzer als die Zeiten in den Schritten → korrigiert", z.timeTotal >= 45 && z.provenance.timeTotal === "korrigiert", [z.timeTotal, z.provenance.timeTotal]);
z = zt("Ofenlachs\n\nGesamtzeit: 30 Minuten\n\nZutaten\n2 Lachsfilets\n\nZubereitung\nLachs würzen und 20 Minuten bei 180 °C backen.");
check("Zeit: passende Creator-Angabe bleibt", z.timeTotal === 30 && !z.timeEstimated, z.timeTotal);
z = zt("Quick Pasta\n⏱ Prep: 10 min | Cook: 20 min\n\nIngredients\n200 g pasta\n\nMethod\n1. Cook the pasta.\n2. Serve.");
check("Zeit: Kopfzeile mit Prep und Cook = 30", z.timeTotal === 30 && !z.timeEstimated, [z.timeTotal, z.timePrep, z.timeCook]);
check("Paprika: „1 Paprika“ ist Gemüse, „1 TL Paprika“ Gewürz", K.parseIngredientLine("1 Paprika").key === "paprika" && !K.parseIngredientLine("1 Paprika").staple && K.parseIngredientLine("1 TL Paprika").key === "paprikapulver", [K.parseIngredientLine("1 Paprika"), K.parseIngredientLine("1 TL Paprika").key]);

// ---------------------------------------------------------------- Portionen, Geräte, Vorheizen (21.10.)
check("Runden: 225 g → 230 g, 37,5 g → 40 g, 2,4 g → 2,5 g, 1125 ml → 1150 ml", K.rundeMenge(225, "g") === 230 && K.rundeMenge(37.5, "g") === 40 && K.rundeMenge(2.4, "g") === 2.5 && K.rundeMenge(1125, "ml") === 1150 && K.rundeMenge(3, "EL") === 3);
check("Runden: Zutatenzeile halbiert", K.fmtIngredient(K.parseIngredientLine("450 g Mehl"), 0.5) === "230 g Mehl", K.fmtIngredient(K.parseIngredientLine("450 g Mehl"), 0.5));
const rPz = zt("Schnelle Blechpizza\n\nZutaten\n450 g Mehl\n240 g Wasser\n50 g Olivenöl\n1 TL Backpulver\n100 g passierte Tomaten\n1 Mozzarella\n\nZubereitung\nMehl, Wasser, Öl und Backpulver zu einem Teig verkneten und abgedeckt 20 Minuten ruhen lassen.\nTeig ausrollen und aufs Blech legen.\nMit Tomaten und Mozzarella belegen und 20–25 Minuten bei 220 °C backen.");
check("Skalier-Hinweis: Blech → Form und Backzeit", /Form und Backzeit/.test(K.skalierHinweis(rPz, 0.5) || "") && K.skalierHinweis(rPz, 1) === null, K.skalierHinweis(rPz, 0.5));
check("Geräte: Pizza braucht Backofen, Backblech, Nudelholz", JSON.stringify(K.geraete(rPz)) === JSON.stringify(["Backofen", "Backblech", "Nudelholz"]), K.geraete(rPz));
const vh = K.vorheizHinweis(rPz);
check("Vorheizen: zwei Schritte vor dem Backen, mit Temperatur", vh && vh.schritt === 0 && vh.ofenSchritt === 2 && vh.temperatur === 220, vh);
const rVh = zt("Kuchen\n\nZutaten\n200 g Mehl\n\nZubereitung\nOfen auf 180 °C vorheizen.\nTeig rühren.\nIn die Form geben.\n40 Minuten backen.");
check("Vorheizen: kein Hinweis, wenn das Rezept es schon früh sagt", K.vorheizHinweis(rVh) === null, K.vorheizHinweis(rVh));
const rAf = zt("Pommes\n\nZutaten\n500 g Kartoffeln\n\nZubereitung\nKartoffeln in Stifte schneiden.\nIn der Heißluftfritteuse 20 Minuten backen.");
check("Geräte: Heißluftfritteuse statt Backofen", K.geraete(rAf).includes("Heißluftfritteuse") && !K.geraete(rAf).includes("Backofen"), K.geraete(rAf));

// ---------------------------------------------------------------- Timer, Zutat ausschließen (Paket 2)
check("Timer: Spanne → oberer Wert, Stunden", JSON.stringify(K.schrittTimer("20–25 Minuten backen, dann 1 Std. ruhen lassen.").map(x => x.text)) === JSON.stringify(["25 Min.", "1 Std."]), K.schrittTimer("20–25 Minuten backen, dann 1 Std. ruhen lassen."));
check("Timer: Sekunden und über Nacht nicht", K.schrittTimer("15 Sek./Stufe 6 mixen").length === 0 && K.schrittTimer("Über Nacht 8 Stunden ziehen lassen").length === 0);
const rKo = zt("Curry\n\nZutaten\n1 Bund Koriander\n200 g Reis\noptional: Chili\n\nZubereitung\nAlles kochen.");
check("Ohne Zutat: Koriander trifft, Optionales nicht, kurze Wörter nicht", K.enthaeltZutat(rKo, "Koriander") && !K.enthaeltZutat(rKo, "chili") && !K.enthaeltZutat(rKo, "re") && !K.enthaeltZutat(rKo, "Pilze"));

// Auftrag 1 (21.10.): Gelerntes vollständig – Nährwerte und geänderte Titel
const LT = K.neuerLernspeicher();
K.lerneTitel(LT, { id: "r1", konto: "@koch.lisa", link: "https://www.instagram.com/reel/ABC", automatisch: "Persian Classics in vegan", neu: "Ash Reshteh" });
K.lerneTitel(LT, { id: "r1", konto: "koch.lisa", link: "https://www.instagram.com/reel/ABC", automatisch: "Persian Classics in vegan", neu: "Ash Reshteh (vegan)" });
K.lerneTitel(LT, { id: "r2", konto: "x", automatisch: "Linsensuppe", neu: "linsensuppe" });
const exT = K.lernExport(LT, { zuord: {
  zwiebel: { bls: "G480100", name: "Speisezwiebel roh", n: { kcal: 34 }, art: "stueck", stk: 90, zutat: "Zwiebel" },
  "clear whey": K.eigenerNaehrwert("Clear Whey", { kcal: 380, fat: 2.5, carbs: 6, protein: 80 }, { quelle: "Verpackung", notiz: "Whey", stk: 30, hinweise: ["Hinweis"], zutat: "Clear Whey" }),
  "zentral": { bls: "X", name: "zentral", n: {}, geprueft: true } } });
check("Gelerntes: geänderter Titel geht mit (Konto, Link, automatisch, neu), Doppeltes wird zusammengefasst, gleicher Titel entfällt",
  exT.titel.length === 1 && exT.titel[0].konto === "koch.lisa" && exT.titel[0].neu === "Ash Reshteh (vegan)" && exT.titel[0].automatisch === "Persian Classics in vegan" && exT.titel[0].link, exT.titel);
check("Gelerntes: BLS-Zuordnung mit Stückgewicht und eigene Angabe mit Werten, Quelle, Produkt und Hinweisen gehen mit; zentrale nicht",
  exT.naehrwerte.zwiebel.bls === "G480100" && exT.naehrwerte.zwiebel.stk === 90 && exT.naehrwerte["clear whey"].n.protein === 80 && exT.naehrwerte["clear whey"].quelle === "Verpackung" && exT.naehrwerte["clear whey"].notiz === "Whey" && exT.naehrwerte["clear whey"].stk === 30 && exT.naehrwerte["clear whey"].hinweise.length === 1 && !exT.naehrwerte.zentral, exT.naehrwerte);
LT.titel.forEach(x => { x.gesendet = true; });
check("Gelerntes: gesendete Titel gehen nicht noch einmal mit", K.lernExport(LT, {}).titel.length === 0);
check("Gelerntes: Titel ohne Rezepttext", !JSON.stringify(exT.titel).includes("Zutaten"));

// Titel-Regeln mit Jakob (21.10.): R1 Signal im Text, R2 Hauptzutat, R4 Eigenschaftswörter
const tz = (cap) => K.analyse({ caption: cap }).recipe;
const zut = "\nZutaten:\n200 g Mehl\n2 Zwiebeln\n100 g Spinat\nZubereitung:\nAlles mischen und backen.";
check("R1: „Jetzt aber zu dem Lahmacun“ wird Titel", tz("Schnell gemacht 💪\nHeute gibt es was Feines.\nJetzt aber zu dem Lahmacun 😊" + zut).title === "Lahmacun");
check("R1: „aus palak paneer wird palak tofu“", tz("Einfach zu gut, aus palak paneer wird palak tofu\n#tofu" + zut).title === "Palak Tofu", tz("Einfach zu gut, aus palak paneer wird palak tofu\n#tofu" + zut).title);
check("R1: Serie mit Doppelpunkt, englischer Titel bleibt als Original", (function () { const r = tz("Veganuary 3/25\n25 recipes in 25 minutes: One pot peanut ramen 🍜" + zut); return r.titleOriginal === "One pot peanut ramen" && /Ramen/.test(r.title); })());
check("R1: „vom … Massaman Curry inspiriert“", tz("Anzeige | Thai-Kochkurs. Das Gericht ist vom allseits beliebten Massaman Curry inspiriert." + zut).title === "Massaman Curry");
check("R2: Beilage wird nicht Titel", !/^Basmatireis$/.test(tz("Durch ein Video bin ich auf Enoki Pilze gekommen.\nZutaten:\n300 g Enoki Pilze\n2 EL Öl\nBasmatireis als Beilage\nZubereitung:\nPilze anbraten.").title));
check("R2: Gebäck bekommt den Geschmack", tz("⬇️ zum Rezept ⬇️\nZutaten (12 Muffins):\n250 g Mehl\n150 g Zucker\nSaft von 2 Zitronen\nGuss: Puderzucker mit dem Saft 1/2 Zitrone\nZubereitung:\nAlles verrühren und 20 Minuten backen.").title === "Zitronen-Muffins", tz("⬇️ zum Rezept ⬇️\nZutaten (12 Muffins):\n250 g Mehl\n150 g Zucker\nSaft von 2 Zitronen\nGuss: Puderzucker mit dem Saft 1/2 Zitrone\nZubereitung:\nAlles verrühren und 20 Minuten backen.").title);
check("R4: „sticky“ wird übersetzt", K.translateTitle("sticky lime tofu") === "Klebriger Limetten-Tofu", K.translateTitle("sticky lime tofu"));

// R7/R8 (21.10.): mehrere Rezepte, kein Rezept im Beitrag
const mehr = "My favorite recipes 👇\n\nHummus RECIPE (2 servings, 5min):\n-200g chickpeas\n-2 Tbsp tahini\nBlend until smooth.\n\nLemon cake RECIPE (8 servings, 60min):\n-200g flour\n-1 lemon\nBake for 40 minutes.";
const mr = K.mehrereRezepte(mehr);
check("R7: zwei Rezepte mit Überschrift erkannt", mr && mr.anzahl === 2 && mr.teile[1].titel === "Lemon cake" && /flour/.test(mr.teile[1].text), mr);
const t2r = K.analyse({ caption: mr.teile[1].text, url: "https://www.instagram.com/reel/XYZ/", teil: 2, teilVon: 2, teilTitel: "Lemon cake" }).recipe;
check("R7: Teil hat eigenen Titel und eigene Kennung", K.recipeId(t2r) === "ig:XYZ#2" && t2r.titleOriginal === "Lemon cake" && t2r.title !== "", [K.recipeId(t2r), t2r.title]);
check("R7: „Top 5 Rezepte“ ohne Rezepte im Text", K.mehrereRezepte("Meine Top 5 Rezepte für den Herbst 👇\nKommentiert euren Favoriten!").anzahl === 5);
check("R7: Serien-Zähler ist kein Sammelbeitrag", K.mehrereRezepte("Veganuary 11/25\n25 recipes in under 25 minutes: One pot ramen") === null);
const kr = K.analyse({ caption: "Comment “RECIPE” and I’ll send you a DM to the recipe on my membership page 💚\nYou roast the tofu. You get the gnocchi properly crispy.\nThe full recipe is on my membership page. For less than a coffee per month you get 300+ recipes." }).recipe;
check("R8: kein Rezept – kein geratener Titel, Bezahlseite erkannt", kr.keinRezept && kr.title === "" && kr.elsewhere.wo === "bezahlseite", [kr.title, kr.elsewhere]);

// Ton aus dem Video (23.10.): ergänzt Lücken, ersetzt kein vollständiges Rezept
const tonVoll = K.analyse({
  caption: "Linsen-Dal\nZutaten:\n200 g rote Linsen\n1 Zwiebel\n400 ml Kokosmilch\n1 EL Currypulver\nZubereitung:\nZwiebel würfeln und in Öl anbraten.\nLinsen, Currypulver und Kokosmilch dazugeben und 20 Minuten köcheln lassen.",
  transcript: "Heute machen wir ein Linsen Dal. Das reicht für 4 Portionen und ist in 30 Minuten fertig. Zuerst die Zwiebel anbraten."
});
check("Ton: vollständiges Rezept bekommt Portionen aus dem Ton", tonVoll.recipe.servings === 4 && tonVoll.recipe.provenance.servings === "speech", [tonVoll.recipe.servings, tonVoll.recipe.provenance]);
check("Ton: Zutaten aus der Caption bleiben", tonVoll.recipe.provenance.ingredients !== "speech" && tonVoll.recipe.ingredients.filter(i => !i.ausSchritt).length === 4, tonVoll.recipe.provenance);
const tonLeer = K.analyse({
  caption: "Das beste Pasta-Rezept 🍝 Folgt mir für mehr!",
  transcript: "Today we're making a creamy tomato pasta. You need 250 grams of pasta, 2 cloves of garlic, 400 grams of tomatoes and 100 ml of cream. First cook the pasta in salted water. Then fry the garlic in olive oil. Add the tomatoes and simmer for 10 minutes. Stir in the cream and the pasta."
});
check("Ton: fehlende Zutaten kommen aus dem Ton", tonLeer.recipe.ingredients.length >= 3 && tonLeer.recipe.provenance.ingredients === "speech", tonLeer.recipe.ingredients.map(x => x.name));
check("Ton: fehlende Schritte kommen aus dem Ton", tonLeer.recipe.steps.length >= 2 && tonLeer.recipe.provenance.steps === "speech", tonLeer.recipe.steps);

// Paket 1 (App-Vergleich C2/C3): Zutatenzeilen und Beschreibungen
{
  const z = l => K.parseIngredientLine(l);
  check("C2: 1 TL + 1 EL zusammengezählt", z("1 TL + 1 EL Sojasauce").qty === 4 && z("1 TL + 1 EL Sojasauce").unit === "TL", z("1 TL + 1 EL Sojasauce"));
  check("C2: + mehr zum Braten ist Notiz", z("2 EL Öl + mehr zum Braten").name === "Öl", z("2 EL Öl + mehr zum Braten").name);
  check("C2: n. B. -> nach Belieben", z("Chiliflocken n. B.").name === "Chiliflocken", z("Chiliflocken n. B."));
  check("C2: 1 cup - 2 cups", z("1 cup - 2 cups water") && z("1 cup - 2 cups water").qtyMax != null, z("1 cup - 2 cups water"));
  check("C2: 1 (14-ounce) can", z("1 (14-ounce) can chickpeas").name === "Kichererbsen", z("1 (14-ounce) can chickpeas").name);
  check("C2: einen halben Teelöffel", z("einen halben Teelöffel Salz").qty === 0.5 && z("einen halben Teelöffel Salz").unit === "TL", z("einen halben Teelöffel Salz"));
  check("C2: drei bis vier", z("drei bis vier Tomaten").qty === 3 && z("drei bis vier Tomaten").qtyMax === 4, z("drei bis vier Tomaten"));
  check("C2: ein paar Blätter Basilikum", z("ein paar Blätter Basilikum").name === "Basilikum", z("ein paar Blätter Basilikum").name);
  check("C2: helle oder dunkle Sojasoße", z("2 EL helle oder dunkle Sojasoße").name === "Sojasoße", z("2 EL helle oder dunkle Sojasoße").name);
  check("C2: daumengroßes Stück Ingwer", z("ein daumengroßes Stück Ingwer").name === "Ingwer", z("ein daumengroßes Stück Ingwer"));
  const cap = "Zutaten:\n1 TL Kurkuma, 1 TL Paprikapulver, ½ TL Zimt\nSalz/Pfeffer\n500 g Weizenmehl, 14 mittelgroße Äpfel, 150 g Creme Fraiche, 1 EL Rapsöl, etwas Butter & etwas Puderzucker, Prise Salz\nEiscreme-Schicht: 2 große Bananen 250 ml Kokosmilch 1 TL Vanilleextrakt 2,5 EL Ahornsirup\n\nZubereitung:\n1. Alles verrühren.\n2. Guss: 100 g Puderzucker mit Zitronensaft verrühren.";
  const rc = K.parseText(cap), nm = rc.ingredients.map(i => i.name);
  check("C3: Kommalisten werden getrennt", ["Kurkuma", "Paprikapulver", "Zimt", "Salz", "Pfeffer", "Äpfel", "Rapsöl", "Butter", "Puderzucker"].every(n => nm.includes(n)), nm);
  check("C3: Zeile ohne Trennzeichen wird an Mengen getrennt", nm.includes("Ahornsirup") && rc.ingredients.find(i => i.name === "Ahornsirup").qty === 2.5, nm);
}

// Paket 1 (A5): gesprochene Rezepte
{
  const t = K.parseTranscript("Heute machen wir eine schnelle Pasta. Zuerst kommt eine halbe Zwiebel in die Pfanne mit zwei Esslöffeln Olivenöl. Dann drei bis vier Knoblauchzehen dazu. Dann den Saft von einer Zitrone und eine Prise Salz. Oben drauf kommen Parmesan und frisches Basilikum.");
  const g = n => t.ingredients.find(i => i.name === n);
  check("A5: eine halbe Zwiebel", g("Zwiebel") && g("Zwiebel").qty === 0.5, t.ingredients.map(i => i.raw));
  check("A5: zwei Esslöffeln", g("Olivenöl") && g("Olivenöl").unit === "EL", t.ingredients.map(i => i.raw));
  check("A5: drei bis vier", g("Knoblauchzehen") && g("Knoblauchzehen").qtyMax === 4, t.ingredients.map(i => i.raw));
  check("A5: Saft von einer Zitrone", !!g("Zitronensaft"), t.ingredients.map(i => i.name));
  check("A5: Toppings am Satzende", !!g("Parmesan"), t.ingredients.map(i => i.name));
  check("A5: Gericht im Einstieg ist keine Zutat", !t.ingredients.some(i => /pasta/i.test(i.name)), t.ingredients.map(i => i.name));
  const e = K.parseTranscript("Add half a cup of oats, then two to three tablespoons of maple syrup. Top it with blueberries and chopped almonds.");
  check("A5: half a cup / two to three", e.ingredients.some(i => i.name === "Haferflocken") && e.ingredients.some(i => i.qtyMax === 3), e.ingredients.map(i => i.raw));
}

// Paket 3/4: Gänge (C7), Reste (C8), Ersatz (C9), Woche (C10), Kochbegriffe (C11)
{
  const g = t => K.einkaufsGang(t);
  check("C7: Haushalt", ["Klopapier", "Zahnpasta", "Backpapier", "Müllbeutel", "Spüli", "Rasierer", "Swiffer", "Staubsaugerbeutel", "Sonnencreme"].every(t => g(t) === "Drogerie & Haushalt"), ["Klopapier", "Zahnpasta", "Backpapier"].map(g));
  check("C7: Wortende entscheidet", g("Tomatenketchup") === "Gewürze, Öle & Saucen" && g("Olivenöl") === "Gewürze, Öle & Saucen" && g("Kichererbsen") === "Trockenware & Konserven", [g("Tomatenketchup"), g("Olivenöl"), g("Kichererbsen")]);
  check("C7: Marken und Snacks", g("Haribo") === "Süßes & Snacks" && g("Chips") === "Süßes & Snacks" && g("Coca-Cola") === "Getränke", [g("Haribo"), g("Chips")]);
  check("C7: Gelerntes geht vor", K.einkaufsGang("Klopapier", { gelernt: { klopapier: "Sonstiges" } }) === "Sonstiges");
  check("C7: BLS-Rückfall", K.einkaufsGang("Grünkern", { bls: [["C999000", "Grünkern, roh"]] }) === "Trockenware & Konserven", K.einkaufsGang("Grünkern", { bls: [["C999000", "Grünkern, roh"]] }));
  const mk = (t, z) => ({ id: t, recipe: { title: t, ingredients: z.map(K.parseIngredientLine), steps: ["Kochen."] } });
  const R = [mk("Curry", ["200 g Reis", "1 Zucchini", "400 ml Kokosmilch"]), mk("Pfanne", ["1 Zucchini", "2 Paprika", "200 g Feta"]), mk("Kuchen", ["200 g Mehl", "3 Eier"])];
  const rs = K.resteSuche(R, "Zucchini, Feta");
  check("C8: Reste-Suche sortiert nach Treffern", rs.length === 2 && rs[0].e.id === "Pfanne" && rs[0].treffer.length === 2, rs.map(x => x.e.id + ":" + x.treffer.length));
  const ers = K.ersatzFuer(K.parseIngredientLine("200 ml Sahne"));
  check("C9: Ersatz für Sahne", ers.length >= 1 && ers[0].name === "Hafercuisine", ers);
  check("C9: kein Ersatz für Unbekanntes", K.ersatzFuer(K.parseIngredientLine("1 Prise Zauberstaub")).length === 0);
  const w = K.wochenVorschlag(R.concat([mk("Gemüse", ["1 Zucchini", "2 Paprika", "1 Zwiebel"])]), { anzahl: 2 });
  check("C10: Woche nutzt gemeinsame Zutaten", w.rezepte.length === 2 && w.geteilt.length >= 1, [w.rezepte.map(e => e.id), w.geteilt]);
  const kb = K.kochbegriffeIn("Mit Brühe ablöschen und 10 Minuten köcheln lassen, dann abschmecken.");
  check("C11: Kochbegriffe gefunden", kb.map(x => x.begriff).join(",") === "ablöschen,köcheln,abschmecken", kb.map(x => x.begriff));
  check("C11: gebeugte Form", K.kochbegriffeIn("Den Brokkoli blanchiert servieren.").length === 1);
}

// 28.10.: Übersetzung (Bergamot) in Rezeptsprache, Fehlübersetzungen, Zuordnung über das Original, Zeit nicht zu lang
check("Ü: Sie-Form mit Partikel", K.rezeptStil("Fügen Sie Knoblauch hinzu und rühren Sie gut um.") === "Knoblauch hinzufügen und gut umrühren.", K.rezeptStil("Fügen Sie Knoblauch hinzu und rühren Sie gut um."));
check("Ü: Nebensatz bleibt hinten", K.rezeptStil("Kochen Sie die Nudeln in Salzwasser, bis sie al dente sind.") === "Die Nudeln in Salzwasser kochen, bis sie al dente sind.", K.rezeptStil("Kochen Sie die Nudeln in Salzwasser, bis sie al dente sind."));
check("Ü: Natron statt Backpulver", /Natron/.test(K.nachUebersetzung("Add the flour, baking soda and salt", "Mehl, Backpulver und Salz hinzufügen")));
check("Ü: Natron und Backpulver an der richtigen Stelle", K.nachUebersetzung("whisk flour, baking powder, baking soda and salt", "Mehl, Backpulver, Backpulver und Salz verquirlen") === "Mehl, Backpulver, Natron und Salz verquirlen");
check("Ü: Brüche vor der Übersetzung", K.vorUebersetzung("Add 3½ cups water") === "Add 3 1/2 cups water");
{
  const ru = K.analyse({ caption: "Cake\n\nIngredients:\n200 g flour\n1 tsp baking soda\n2 eggs\n\nMethod:\n1. Whisk the flour and baking soda.\n2. Beat in the eggs.", url: "" }).recipe;
  K.uebersetzeSchritte(ru, ["Mehl und Backpulver verquirlen.", "Die Eier einschlagen."]);
  const m = K.stepIngredients(ru);
  check("Ü: Zutaten bleiben nach der Übersetzung ihrem Schritt zugeordnet", m[0].length === 2 && m[1].length === 1, m);
  check("Ü: englische Zusätze werden abgetrennt", K.parseIngredientLine("2 cups kosher salt").name === "Salz" && K.parseIngredientLine("1 cup unsalted butter").name === "Butter" && K.parseIngredientLine("1 cup granulated sugar").name === "Zucker");
}
// 28.10.: Kategorien aus dem Titel-Kopf, gelernte Zuordnungen
{
  const kat = (t, z, sch) => K.analyse({ caption: t + "\n\nZutaten\n" + z.join("\n") + "\n\nZubereitung\n" + (sch || ["Alles verrühren.", "Servieren."]).join("\n"), url: "" }).recipe;
  check("Kat: Erdnussoße ist Soße", kat("Erdnussoße", ["2 EL Öl", "4 EL Erdnüsse", "2 EL Sojasoße", "1 Limette"]).category === "Sauce & Dip");
  check("Kat: Pecan Pie ist Dessert", kat("Whiskey Pecan Pie", ["200 g Pekannüsse", "100 g Zucker", "2 Eier", "1 Mürbeteig"]).category === "Dessert");
  check("Kat: Chicken Pot Pie bleibt Hauptgericht", kat("Chicken Pot Pie", ["500 g Hähnchen", "1 Zwiebel", "2 Karotten", "1 Blätterteig"]).category === "Hauptgericht");
  check("Kat: Ofengnocchi mit Hummus ist kein Dip", kat("Ofengnocchi mit Hummus", ["500 g Gnocchi", "200 g Hummus", "1 Paprika", "1 Zucchini"]).category === "Hauptgericht");
  check("Kat: Margarita ist Getränk", kat("Frozen Margarita", ["4 cl Tequila", "2 cl Limettensaft", "Eis"]).category === "Getränk");
  check("Kat: Pommes sind Beilage", kat("Crispy Oven Fries", ["1 kg Kartoffeln", "2 EL Öl", "Salz"]).category === "Beilage");
  const L = K.neuerLernspeicher(), cap = "Veganes Lahmacun\n\nZutaten\n200 g Sojahack\n4 Dürüm\n1 Paprika\n\nZubereitung\nAlles pürieren und verteilen.\nBacken.";
  const r1 = K.analyse({ caption: cap, url: "a" }, { lernen: [L] }).recipe;
  check("Kat: ohne Stichwort -> Standard", r1.categoryBasis === "Standard", r1.categoryBasis);
  K.lerneKategorie(L, r1, ["Snack"]);
  const r2 = K.analyse({ caption: cap.replace("Veganes Lahmacun", "Lahmacun mit Minze"), url: "b" }, { lernen: [L] }).recipe;
  check("Kat: gelernte Zuordnung gilt für ähnliche Titel", r2.category === "Snack" && r2.categoryBasis === "gelernt", [r2.category, r2.categoryBasis]);
  check("Kat: Lernwerte im Export", JSON.stringify(K.lernExport(L, {}).kategorien).indexOf("lahmac") !== -1);
}
// 29.10.: Blog-Test mit echten Rezeptseiten (Chefkoch, Eat This, Dr. Vegan, Bianca Zapatka)
{
  const z = (l) => K.parseIngredientLine(l);
  check("Blog: Chefkoch „Zehe/n“", z("2 Zehe/n Knoblauch (fein gewürfelt)").name === "Knoblauch" && z("2 Zehe/n Knoblauch").unit === "Zehe");
  check("Blog: Chefkoch „Zwiebel(n)“", z("1 große Zwiebel(n) (fein gewürfelt)").name === "Zwiebel" && !/\bn\b/.test(z("1 große Zwiebel(n) (fein gewürfelt)").note));
  check("Blog: „n. B.“ vorn wird Notiz", z("n. B. Salz und Pfeffer").name === "Salz und Pfeffer" && /nach Belieben/.test(z("n. B. Salz und Pfeffer").note));
  check("Blog: verschachtelte Klammern", z("1 can chickpeas (drained and rinsed; one 15 oz (400 g) can gives about 1½ cups (240 g) drained)").name === "Kichererbsen");
  check("Blog: Spanne mit Brüchen", z("2-2 1/2 cups all purpose flour").name === "Mehl" && z("1/4-1/2 tsp chili flakes").unit === "TL");
  check("Blog: „firm or extra-firm tofu“", z("14 oz firm or extra-firm tofu (drained)").name === "Tofu");
  check("Blog: „peppers“ sind Paprika", z("2 small peppers").name === "Paprika" && z("1/4 tsp black pepper").name !== "Paprika");
  check("Blog: Tomaten aus der Dose im Konserven-Gang", z("800 g Tomaten, geschälte (aus der Dose)").aisle === "Trockenware & Konserven");
  const ld = (j) => K.analyse({ caption: "", blogHtml: '<script type="application/ld+json">' + JSON.stringify(Object.assign({ "@type": "Recipe" }, j)) + "</script>", blogUrl: j.url || "https://www.chefkoch.de/rezepte/1/x.html", url: j.url || "https://www.chefkoch.de/rezepte/1/x.html" }).recipe;
  const ck = ld({ name: "Pizza alla puttanesca von Henglein", recipeIngredient: ["90 g Mini-Tomaten (rote)", "90 g Mini-Tomaten (gelbe)", "1 Pck. Pizzateig (350 g)"], recipeInstructions: [{ text: "Den Pizzateig ausrollen und mit Tomaten belegen." }, { text: "12 Minuten backen." }, { text: "Guten Appetit!" }, { text: "Eure Lieblingsgerichte von Chefkoch jetzt einfach gekocht & würzig lecker!" }], recipeYield: "1" });
  check("Blog: Chefkoch-Titel ohne „von …“", ck.title === "Pizza alla Puttanesca", ck.title);
  check("Blog: zwei gleichnamige Zutaten bleiben", ck.ingredients.filter(i => /Mini-Tomaten/.test(i.name)).length === 2);
  check("Blog: Grußformel und Werbung keine Schritte", ck.steps.length === 2, ck.steps);
  const kg = ld({ name: "Seitan", url: "https://blog.example/seitan", recipeIngredient: ["250 g Kichererbsen", "425 g Seitan-Fix"], recipeInstructions: [{ text: "Alles verkneten." }, { text: "45 Minuten dämpfen." }], recipeYield: ["1.25", "1.25 kg"], nutrition: { calories: "165 kcal", servingSize: "100 g", sodiumContent: "720 mg" } });
  check("Blog: Ausbeute in kg ist keine Portionenzahl", kg.servings !== 1.25 && /1,25 kg/.test(kg.yieldText || ""), [kg.servings, kg.yieldText]);
  check("Blog: Nährwerte je 100 g und Natrium -> Salz", kg.nutritionDeclared.perServing === false && kg.nutritionDeclared.salt === 1.8, kg.nutritionDeclared);
  const alt = ld({ name: "Confit", url: "https://blog.example/confit", totalTime: "PT70M", recipeIngredient: ["20 garlic cloves", "1/2 cup olive oil", "300 g spaghetti"], recipeInstructions: [{ text: "Cover the garlic with oil and bake for 45 to 60 minutes, checking from 40 minutes. For the stovetop, use a small saucepan for about 40 to 50 minutes." }, { text: "Cook the spaghetti." }] });
  check("Blog: Alternative und Prüfzeit verlängern die Zeit nicht", alt.timeTotal === 70, alt.timeTotal);
  const art = K.analyse({ caption: "", blogHtml: '<html><head><title>Tortellini mit Tomatensoße - Blog</title></head><body><article><h1>Tortellini mit Tomatensoße</h1><div class="entry-content"><p>Heute gibt es Pasta.</p><p><b>Zutaten:</b></p><ul><li>250 g Tortellini</li><li>1 Zwiebel</li><li>200 ml passierte Tomaten</li></ul><p><b>Zubereitung:</b></p><ol><li>Tortellini nach Packungsanweisung kochen.</li><li>Zwiebel würfeln und in der Pfanne anbraten, Tomaten dazugeben.</li></ol></div></article></body></html>', blogUrl: "https://blog.example/t", url: "https://blog.example/t" }).recipe;
  check("Blog: Artikel ohne Rezeptkarte wird gelesen", art.title === "Tortellini mit Tomatensoße" && art.ingredients.length === 3 && art.steps.length === 2, [art.title, art.ingredients.length, art.steps.length]);
  check("Blog: „Tortellini“ ist keine Torte", art.category !== "Backen", art.category);
  const sp = K.analyse({ caption: "Pasta\n\nZutaten\n500 g Spaghetti\n800 ml Rinderbrühe\n\nZubereitung\nDie Pasta kochen.\nMit Bouillon ablöschen.", url: "x" }).recipe, m = K.stepIngredients(sp);
  check("Blog: Oberbegriffe im Schritt (Pasta, Bouillon)", m[0].includes(0) && m[1].includes(1), m);
}
// 29.10. abends: Go von Jakob für A, F, G, I
{
  const NWT = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../daten/naehrwerte.json"), "utf8"));
  const z = (l) => K.parseIngredientLine(l);
  check("A: Seitan Pulver und Weizengluten haben Nährwerte", !!K.findNutrientEntry(z("200 g Seitan Pulver").key, NWT.zutaten) && !!K.findNutrientEntry(z("200 g Weizengluten").key, NWT.zutaten));
  check("A: Rote Beete (mit ee) hat Nährwerte und Gang", !!K.findNutrientEntry(z("130 g Rote Beete").key, NWT.zutaten) && z("130 g Rote Beete").aisle === "Obst & Gemüse");
  check("A: Kritharaki, vegane Kochcreme, Kürbispüree", ["250 g Kritharaki", "200 ml vegane Kochcreme", "425 g pumpkin puree"].every(l => K.findNutrientEntry(z(l).key, NWT.zutaten)));
  const cap = "Big Mac Wrap\n\nZutaten:\n5 Salatblätter\n200 g Veganes Hack\n2 EL Big Mac Soße\n\nBig Mac Soße:\n100 g Vegane Mayonnaise\n1 TL Senf\n3 EL Gurkenwasser\n\nZubereitung:\n1. Alle Zutaten für die Soße verrühren.\n2. Hack anbraten.\n3. Alles auf den Salatblättern anrichten und mit der Soße toppen.";
  const bm = K.analyse({ caption: cap, url: "x" }).recipe; K.berechneNaehrwerte(bm, NWT, null, {});
  const tr = (bm.nutrition.teilrezepte || [])[0];
  check("I: Teilrezept anteilig (2 EL von gut 150 g Soße)", tr && tr.genutzt === 30 && tr.faktor < 0.3, bm.nutrition.teilrezepte);
  const ant = K.naehrwertAnteile(bm, NWT, "kcal", {}), mayo = ant.teile.find(t => /Mayo/.test(t.name));
  check("I: Erklärung rechnet mit demselben Anteil", mayo && mayo.gramm < 30, mayo);
  const ld = (j) => { const r = K.analyse({ caption: "", blogHtml: '<script type="application/ld+json">' + JSON.stringify(Object.assign({ "@type": "Recipe" }, j)) + "</script>", blogUrl: "https://blog.example/" + j.name, url: "https://blog.example/" + j.name }).recipe; K.berechneNaehrwerte(r, NWT, null, {}); return r; };
  const bo = ld({ name: "Bolognese", recipeYield: "4", nutrition: { calories: "814 kcal", proteinContent: "43.8 g" }, recipeIngredient: ["500 g Rinderhackfleisch", "500 g Spaghetti", "800 g Tomaten, geschälte (aus der Dose)", "2 EL Olivenöl"], recipeInstructions: [{ text: "Hackfleisch anbraten." }, { text: "Tomaten dazugeben und köcheln." }, { text: "Pasta kochen." }] });
  const v1 = K.naehrwertVergleich(bo);
  check("F: Vergleich mit dem Blog, kleine Abweichung", v1 && v1.blog.kcal === 814 && Math.abs(v1.abweichung.kcal) < 10 && !v1.gross, v1);
  const pz = ld({ name: "Pizza", recipeYield: "1", nutrition: { calories: "344 kcal", proteinContent: "3.5 g" }, recipeIngredient: ["1 Pck. Pizzateig (350 g)", "180 g Tomaten", "50 g Oliven", "2 EL Olivenöl"], recipeInstructions: [{ text: "Teig belegen." }, { text: "15 Minuten backen." }] });
  const L = K.neuerLernspeicher(), v2 = K.merkeNaehrwertAbweichung(L, pz);
  check("F: große Abweichung wird gemerkt und exportiert", v2 && v2.gross && L.naehrwertAbweichungen.length === 1 && K.lernExport(L, {}).naehrwertAbweichungen.length === 1);
  const sei = ld({ name: "Seitan", recipeYield: ["1.25", "1.25 kg"], nutrition: { calories: "165 kcal", proteinContent: "28 g", servingSize: "100 g" }, recipeIngredient: ["250 g Kichererbsen", "425 g Seitan-Fix", "1 EL Rapsöl"], recipeInstructions: [{ text: "Mit 500 ml Wasser verkneten." }, { text: "45 Minuten dämpfen." }] });
  const v3 = K.naehrwertVergleich(sei);
  check("F: Blogwert je 100 g mit dem Gewicht der Ausbeute verglichen", v3 && v3.je === "100 g" && Math.abs(v3.abweichung.kcal) < 15, v3);
}
{
  const NWT = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../daten/naehrwerte.json"), "utf8"));
  const r = K.analyse({ caption: "Soße\n\nZutaten\n400 g gehackte Tomaten\n2 Tomaten\n1 TL Paprikapulver\n1 Zwiebel\n\nZubereitung\nZwiebel würfeln und anbraten.\nTomaten und Paprikapulver dazugeben und köcheln.", url: "x" }).recipe;
  K.berechneNaehrwerte(r, NWT, null, {});
  const d = r.nutrition.details;
  check("Nährwert: gehackte Tomaten = Dosentomaten, frische Tomaten = roh", d.some(x => /Konserve/.test(x.bls)) && d.some(x => x.bls === "Tomate roh"), d.map(x => x.name + ":" + x.bls));
  check("Nährwert: Paprikapulver ist kein Gemüsepaprika", !d.some(x => /Paprikapulver/.test(x.name)) && r.nutrition.coverage.unmatched.indexOf("Paprikapulver") === -1, d);
}
{
  // M: Lern-Export – Mindest- und Höchstmengen, „Später“
  const T = Date.parse("2026-11-20T12:00"), tag = 86400000;
  const L = K.neuerLernspeicher();
  check("M: leerer Speicher ist nicht fällig", !K.lernStand(L, { jetzt: T }).faellig);
  L.rezepteSeitSenden = 14; L.rezepte = 14;
  check("M: 14 Rezepte noch nicht fällig", !K.lernStand(L, { jetzt: T }).faellig);
  L.rezepteSeitSenden = 15; L.rezepte = 15;
  const s1 = K.lernStand(L, { jetzt: T });
  check("M: ab 15 Rezepten fällig", s1.faellig && s1.grund === "rezepte" && !s1.dringend, s1);
  const sp = K.lernSpaeter(L, null, T);
  check("M: „Später“ verschiebt", !K.lernStand(L, { jetzt: T + tag, spaeter: sp }).faellig);
  L.rezepte = 20; check("M: nach 5 weiteren Rezepten wieder fällig", K.lernStand(L, { jetzt: T + tag, spaeter: sp }).faellig);
  L.rezepte = 15; check("M: nach 3 Tagen wieder fällig", K.lernStand(L, { jetzt: T + 3 * tag + 1, spaeter: sp }).faellig);
  const sp3 = { anzahl: 3, bisRezepte: 99, bisZeit: T + 9 * tag };
  check("M: nach dreimal Später kein weiteres Später", !K.lernStand(L, { jetzt: T, spaeter: sp3 }).darfSpaeter);
  const L2 = K.neuerLernspeicher(); L2.rezepteSeitSenden = 1;
  L2.fehler = [1, 2, 3, 4, 5].map(i => ({ grund: "x", datum: "2026-11-19T10:00" }));
  check("M: 5 Meldungen machen fällig", K.lernStand(L2, { jetzt: T }).grund === "meldungen");
  const L3 = K.neuerLernspeicher(); L3.rezepteSeitSenden = 2; L3.protokoll = [{ datum: "2026-11-01T09:00" }, { datum: "2026-11-15T09:00" }];
  check("M: nach 14 Tagen mit wartenden Einträgen fällig", K.lernStand(L3, { jetzt: T }).grund === "zeit" && K.lernStand(L3, { jetzt: T }).tage === 19);
  L3.protokoll[0].gesendet = true;
  check("M: Gesendetes zählt nicht für die 14 Tage", !K.lernStand(L3, { jetzt: T }).faellig);
  const L4 = K.neuerLernspeicher(); L4.protokoll = Array.from({ length: 120 }, () => ({ datum: "2026-11-19T09:00" }));
  const s4 = K.lernStand(L4, { jetzt: T, spaeter: sp3 });
  check("M: ab 80 % der Protokoll-Einträge dringend, Später greift nicht", s4.dringend && s4.faellig && !s4.darfSpaeter, s4);
  check("M: ab 80 % der Dateigröße dringend", K.lernStand(K.neuerLernspeicher(), { jetzt: T, groesse: 1700000 }).dringend);
}
{
  // N/O: Labels je Portion, ehrlich benannt; weitere Nährstoffe
  check("N: Label-Regel nennt Bezugswert und je Portion", /4,2 mg/.test(K.FOKUS_INFO["eisenreich"].regel) && /je Portion/.test(K.FOKUS_INFO["eisenreich"].regel) && K.FOKUS_INFO["eisenreich"].anteil({ iron: 6.2 }) === "44 % des Tagesbedarfs");
  check("O: Jod, B12, Vitamin D, Zink, Folat als Labels", ["jodreich", "vitamin-B12-reich", "vitamin-D-reich", "zinkreich", "folatreich"].every(l => K.FOKUS_INFO[l] && K.FOKUS_INFO[l].nrv));
  check("O: Schwelle Jod 45 µg", /ab 45 µg/.test(K.FOKUS_INFO["jodreich"].regel), K.FOKUS_INFO["jodreich"].regel);
}
{
  // L: Ausreißer bei der Kochzeit
  const m = 60000, t0 = Date.parse("2026-11-01T18:00");
  const leicht = K.zeitAusreisser({ min: 25, geschaetzt: 20, schritte: 4, besucht: 4, aktionen: [t0, t0 + 5 * m, t0 + 12 * m, t0 + 20 * m], ende: t0 + 25 * m, laengsterSchritt: 8 });
  check("L: normales Kochen ist plausibel", leicht.ok, leicht);
  check("L: Fertig vergessen (8-fache Zeit)", K.zeitAusreisser({ min: 160, geschaetzt: 20, schritte: 4, besucht: 4 }).grund === "verhaeltnis");
  check("L: zu früh gedrückt (ein Viertel)", K.zeitAusreisser({ min: 12, geschaetzt: 60 }).grund === "verhaeltnis");
  check("L: zum Ende gesprungen", K.zeitAusreisser({ min: 30, geschaetzt: 30, schritte: 8, besucht: 2 }).grund === "schritte");
  const pause = K.zeitAusreisser({ min: 70, geschaetzt: 45, schritte: 4, besucht: 4, aktionen: [t0, t0 + 5 * m, t0 + 10 * m], ende: t0 + 70 * m, laengsterSchritt: 10 });
  check("L: eine Stunde ohne Tippen = Pause", pause.grund === "pause", pause);
  const ofen = K.zeitAusreisser({ min: 80, geschaetzt: 75, schritte: 4, besucht: 4, aktionen: [t0, t0 + 10 * m, t0 + 15 * m], ende: t0 + 80 * m, laengsterSchritt: 60 });
  check("L: 60 Minuten im Ofen sind keine Pause", ofen.ok, ofen);
}
{
  // K: Quellen ergänzen sich – Vorrang hat die Caption (Jakob, 29.10.)
  const blog = '<script type="application/ld+json">' + JSON.stringify({ "@type": "Recipe", name: "Linsensuppe", recipeYield: "4", recipeIngredient: ["250 g rote Linsen", "1 Zwiebel", "2 Karotten", "800 ml Gemüsebrühe", "1 EL Olivenöl", "1 TL Kreuzkümmel"], recipeInstructions: [{ text: "Zwiebel und Karotten würfeln und im Öl anbraten." }, { text: "Linsen, Kreuzkümmel und Brühe dazugeben und 20 Minuten köcheln." }] }) + '</script>';
  const cap = "Linsensuppe\n\nZutaten\n400 g rote Linsen\n1 Zwiebel\n2 Karotten\n800 ml Gemüsebrühe\n1 EL Olivenöl\n1 Limette\n\nZubereitung\nAlles kochen.\nMit Limette abschmecken.";
  const r = K.analyse({ caption: cap, blogHtml: blog, blogUrl: "https://blog.example/linsen", url: "https://www.instagram.com/p/K1/" }).recipe;
  const lim = r.ingredients.find(i => /Limette/.test(i.name)), lin = r.ingredients.find(i => /Linsen/.test(i.name)), kk = r.ingredients.find(i => /Kreuzkümmel/.test(i.name));
  check("K: Caption ist die Hauptliste", lim && !lim.ergaenzt && lin && lin.qty === 400, r.ingredients.map(i => i.name + ":" + i.qty + ":" + (i.ergaenzt || "")));
  check("K: Zutat nur im Blog wird ergänzt und gekennzeichnet", kk && kk.ergaenzt === "Blog", r.ingredients.map(i => i.name + ":" + (i.ergaenzt || "")));
  check("K: andere Menge aus dem Blog als Hinweis", /250 g laut Blog/.test((lin && lin.andereMenge) || ""), lin);
  const capEn = "Lentil soup\n\nIngredients\n250 g red lentils\n1 onion\n2 carrots\n800 ml vegetable broth\n1 tbsp olive oil\n\nMethod\nCook everything.";
  const r2 = K.analyse({ caption: capEn, blogHtml: blog, blogUrl: "https://blog.example/linsen", url: "x" }).recipe;
  check("K: keine doppelten Zutaten bei anderer Sprache", r2.ingredients.length === 6, r2.ingredients.map(i => i.name));
}
{
  // Teil-Überschriften („Soße:“, „Für die Marinade:“) sind kein Gerichtsname (06.11.)
  const cap = "BESTER ROSENKOHL 😍\n\nREZEPT (2 Portionen):\n-500 g Rosenkohl, halbiert\n-1 EL Öl\n-Salz nach Geschmack\nAuf einem Blech verteilen und 25 Minuten backen.\nSoße:\n-3 EL Tahini\n-1 Knoblauchzehe\n-Saft von 1/2 Zitrone\n-3 EL Wasser\nMixen.\nÜber den Rosenkohl geben und genießen!";
  const r = K.analyse({ caption: cap, url: "https://www.instagram.com/p/T1/" }).recipe;
  check("Teil-Überschrift: „Soße:“ wird nicht zum Titel", !/^Soße/i.test(r.title), r.title);
  check("Teil-Überschrift: Hauptzutat mit Soßen-Teil", /^Rosenkohl mit Tahin\w*-Soße$/.test(r.title), r.title);
  const cap2 = "Mein Lieblingsessen 🤍\n\nFür die Marinade:\n2 EL Sojasauce\n1 TL Ahornsirup\n1 Knoblauchzehe\n\nAußerdem:\n400 g Tofu\n200 g Reis\n\nTofu würfeln und 20 Minuten marinieren. Reis kochen. Tofu knusprig braten und mit dem Reis servieren.";
  const r2 = K.analyse({ caption: cap2, url: "https://www.instagram.com/p/T2/" }).recipe;
  check("Teil-Überschrift: „Für die Marinade:“ wird nicht zum Titel", !/marinade/i.test(r2.title), r2.title);
  const cap3 = "Bunter Linsensalat\n\nZutaten:\n200 g Linsen\n1 Gurke\n1 Paprika\n\nDressing:\n3 EL Olivenöl\n1 EL Senf\n2 EL Essig\n\nLinsen kochen. Gemüse würfeln. Mit dem Dressing mischen.";
  check("Teil-Überschrift: vorhandener Titel bleibt", K.analyse({ caption: cap3, url: "x" }).recipe.title === "Bunter Linsensalat");
}
{
  // Lernspeicher: nur Neues senden, Abgleich mit zentral Übernommenem (06.11.)
  const L = K.neuerLernspeicher(); L.unbekannt = { "spitzkohl": 1, "kewpie mayo": 2 }; L.kategorien = { knoblauch: { Backen: 2 } };
  L.fehler = [{ link: "https://www.instagram.com/reel/AAA/", grund: "gemeldet" }];
  const voll = K.lernExport(L, { app: "t", alles: true });
  check("Lernen: erster Export enthält alles", Object.keys(K.lernExport(L, { app: "t" }).unbekannt).length === 2);
  K.lernGesendetMerken(L, voll);
  check("Lernen: danach nichts Neues", Object.keys(K.lernExport(L, { app: "t" }).unbekannt).length === 0 && Object.keys(K.lernExport(L, { app: "t" }).kategorien).length === 0);
  L.unbekannt["kewpie mayo"] = 3; L.unbekannt["daikon"] = 1;
  check("Lernen: Geändertes und Neues geht mit", JSON.stringify(Object.keys(K.lernExport(L, { app: "t" }).unbekannt).sort()) === '["daikon","kewpie mayo"]');
  const n = K.lernAbgleich(L, { stand: "2026-11-07", uebernommen: { kategorien: { knoblauch: { Backen: 2 } }, unbekannt: ["Spitzkohl"], erledigt: ["https://www.instagram.com/reel/AAA"] } });
  check("Lernen: Abgleich räumt Übernommenes ab", n === 3 && !L.kategorien.knoblauch && L.unbekannt.spitzkohl == null && L.fehler.length === 0, n);
  check("Lernen: Abgleich je Stand nur einmal", K.lernAbgleich(L, { stand: "2026-11-07", uebernommen: { unbekannt: ["daikon"] } }) === 0);
}
{
  // Runde 2 (06.11.): Titelregeln, Großschreibung, Schritte teilen, Hilfsmittel, Zutaten-Zuordnung
  const T = c => K.analyse({ caption: c, url: "x" }).recipe;
  check("Titel: Zahl + Minuten vorne", T("✨5 Minuten Reis Bowl✨\n\nZutaten:\n200 g Reis\n2 EL Sojasauce\n\nReis kochen. Mit Sojasauce servieren.").title === "Reis Bowl");
  check("Titel: Serien-Nummer vorne", T("56/100 - vegane Lasagnesuppe\n\nZutaten:\n220 g Lasagneplatten\n1 Zwiebel\n1 l Brühe\n\nZwiebel anbraten. Brühe und Platten dazu und 15 Minuten köcheln.").title === "Vegane Lasagnesuppe");
  check("Titel: „Recipe“ hinten", T("Mongolian Beef Recipe\n\nIngredients:\n500 g beef\n2 tbsp soy sauce\n\nFry the beef. Add soy sauce and serve.").title.indexOf("Recipe") === -1);
  check("Titel: Aufforderung ist kein Titel", !/abspeichern/i.test(T("Abspeichern & Nachmachen 🤍\nZutaten ⬇️\nOmas Linseneintopf😍\n\n📜 Zutaten (für 4 Portionen):\n200 g Linsen\n1 l Brühe\n\nAlles 30 Minuten köcheln.").title));
  const cb = T("es trafen sich zwei mäuse und machten crème brûlée\n\nzutaten:\n– 400 g seidentofu\n– 1 EL kokosöl\n– zucker zum karamellisieren\n\nzubereitung:\nseidentofu und kokosöl im mixer glatt mixen und über nacht in den kühlschrank stellen.\nam nächsten tag eine schicht zucker auf die oberfläche streuen und mit einem bunsenbrenner karamellisieren, bis sich eine goldene, knusprige schicht bildet. kurz abkühlen lassen und dann mit dem löffel die kruste knacken.");
  check("Titel: Gericht am Satzende", cb.title === "Crème Brûlée", cb.title);
  check("Großschreibung kleingeschriebener Schritte", /^Seidentofu und Kokosöl im Mixer/.test(cb.steps[0]) && /Kühlschrank/.test(cb.steps[0]), cb.steps[0]);
  check("Hilfsmittel Bunsenbrenner erkannt", cb.equipment.indexOf("Bunsenbrenner") !== -1);
  check("Langer Schritt mit zwei Tätigkeiten geteilt", cb.steps.length === 3 && /^Kurz abkühlen/.test(cb.steps[2]), cb.steps);
  const en = T("Pie\n\nIngredients:\n200 g flour\n100 g butter\n\nMethod:\n1. Bring to simmer, then reduce heat and cook until thickened, about 15 minutes. (You should have about 6 cups sauce.) Transfer sauce to a bowl and cool until just warm to touch, about 30 minutes.");
  check("Teilen nie in Klammern", en.steps.every(s => !/^\)/.test(s)), en.steps);
  check("Englische Schritte bleiben klein", !en.stepsGrossGeschrieben);
  check("Zutat: gemahlener Kreuzkümmel normalisiert", K.normName("gemahlener Kreuzkümmel") === "kreuzkümmel");
  check("Zutat: Crème fraîche mit Akzenten", K.normName("Crème fraîche") === "crème fraîche");
}
// 09.11.: Niederländisch – Wörterbuch, Einheiten, Titel, Fleisch in Zusammensetzungen
{
  const Z = l => K.parseIngredientLine(l);
  check("NL: 500 gr bloem → Mehl", Z("500 gr bloem").name === "Mehl");
  check("NL: 2 teentjes knoflook → Zehe Knoblauch", Z("2 teentjes knoflook").unit === "Zehe" && Z("2 teentjes knoflook").name === "Knoblauch");
  check("NL: 1 dl room → 100 ml Sahne", Z("1 dl room").qty === 100 && Z("1 dl room").unit === "ml" && Z("1 dl room").name === "Sahne");
  check("NL: 2 takjes tijm → Zweig Thymian", Z("2 takjes tijm").unit === "Zweig" && Z("2 takjes tijm").name === "Thymian");
  check("NL: paprika’s mit typografischem Apostroph", Z("2 paprika’s").name === "Paprika");
  check("NL: English bleibt („One pot“ ist keine Einheit)", Z("broccoli").name === "Brokkoli" && Z("1 cup confectioners’ sugar").name !== "Confectioners’ sugar");
  const nl = K.analyse({ caption: "Aardappelschotel met bloemkool, prei en tomaten\n\nIngrediënten:\n600 gram aardappelen\n1 bloemkool\n1 prei\n\nBereiding:\n1. Schil de aardappelen en kook ze in 20 minuten gaar.\n2. Bak de prei in een pan met olie.", url: "x" }).recipe;
  check("NL: Titelzeile mit Komma wird genommen", nl.title === "Aardappelschotel met bloemkool, prei en tomaten", nl.title);
  check("NL: Sprache erkannt", K.detectLang(nl) === "nl");
  const spek = K.analyse({ caption: "Boeuf\n\nZutaten:\n40 g Frühstücksspeck\n250 g Champignons\n\nZubereitung:\n1. Den Speck in der Pfanne anbraten und 10 Minuten schmoren.", url: "x" }).recipe;
  check("Frühstücksspeck ist Fleisch (nicht vegan)", spek.diet.indexOf("vegan") === -1 && spek.diet.indexOf("mit Fleisch") !== -1, spek.diet);
  check("Spekulatiusgewürz ist kein Fleisch", K.analyse({ caption: "Kekse\n\nZutaten:\n200 g Mehl\n1 EL Spekulatiusgewürz\n\nZubereitung:\n1. Alles verkneten und 12 Minuten backen.", url: "x" }).recipe.diet.indexOf("vegan") !== -1);
  const tr = K.analyse({ caption: "Pasta\n\nIngrediënten:\n200 g tortiglioni\n300 g onbekendgehakt\n\nBereiding:\n1. Kook de pasta en bak het vlees.\n2. Meng alles door elkaar.", url: "x" }).recipe;
  K.uebersetzeZutaten(tr, ["200 g Nudeln", "300 g Rinderhackfleisch"]);
  check("Übersetzte Zutaten: Ernährung neu bestimmt", tr.ingredientsTranslated && tr.diet.indexOf("mit Fleisch") !== -1, tr.diet);
  check("Vorübersetzung NL: „+“ wird „en“", K.vorUebersetzung("zout + peper", "nl") === "zout en peper");
}
// 09.11.: Runde 4 – Schlusssätze, Zutatenzeilen flicken, kurze Schritte
{
  const A = c => K.analyse({ caption: c, url: "x" }).recipe;
  const pul = A("Shallot Dressing\n\nIngredients\n1 shallot\n3 tbsp vinegar\n\nDirections\n1. Combine the shallot and vinegar in a small bowl.\n2. Add the remaining ingredients and whisk to emulsify.\n\nEnjoy! Let us know if you make it 🙌\nFind more recipes in the Pick Up Limes app ✨");
  check("Schlusssatz „Enjoy! Let us know …“ ist kein Schritt", pul.steps.length === 2, pul.steps);
  const Z = z => A("Test\n\nZutaten:\n" + z + "\n\nZubereitung:\n1. Alles kochen und 10 Minuten ziehen lassen.").ingredients;
  check("Zeile „Gemüse-“ + „brühe“ verbunden", Z("500 ml Gemüse-\nbrühe\n1 Zwiebel")[0].name === "Gemüsebrühe");
  check("„so viel ihr wollt“ wird Hinweis", Z("200 g Käse\nso viel ihr wollt\n100 g Nudeln").length === 2 && /so viel/.test(Z("200 g Käse\nso viel ihr wollt\n100 g Nudeln")[0].note));
  check("„toskanische“ + „Würzmischung“", Z("1 TL toskanische\nWürzmischung\n1 Zwiebel")[0].name === "Toskanische Würzmischung");
  check("Klammer ohne Ende weg („chickpeas (i used“)", !/\(/.test(Z("1 can chickpeas (i used\n200 g rice")[0].name));
  check("„Hauptteig“ ist ein Abschnitt", Z("Hauptteig\n500 g Mehl\n1 Pck Hefe").every(i => i.group === "Hauptteig"));
  const omas = A("Abspeichern & Nachmachen 🤍\nZutaten ⬇️\nOmas Linseneintopf😍\n\n📜 Zutaten (für 4 Portionen):\n200 g Linsen\n1 l Brühe\n\nAlles 30 Minuten köcheln.");
  check("Gerichtsname in der Liste ist keine Zutat, sondern Titel", omas.title === "Omas Linseneintopf" && omas.ingredients.length === 2, [omas.title, omas.ingredients.map(i => i.name)]);
  check("Kurzer Schritt „Backen.“ bleibt", A("Brot\n\nZutaten:\n500 g Mehl\n1 Pck Hefe\n\nZubereitung:\nAlles verkneten.\n1 Stunde gehen lassen.\nBacken.").steps.length === 3);
  check("Kurzer Schritt „Blend until smooth.“ bleibt", A("Smoothie\n\nIngredients:\n1 cup frozen berries\n1 banana\n\nBlend until smooth.").steps.length === 1);
}
// 09.11.: Runde 4 Nr. 3 und 8 – Dosen, Öl zum Confieren, Schritte zusammenführen
{
  const A = c => K.analyse({ caption: c, url: "x" }).recipe;
  const vorb = z => (K.zeitAnalyse(A("Test\n\nZutaten:\n" + z + "\n200 g Nudeln\n\nZubereitung:\n1. Die Nudeln kochen und 10 Minuten ziehen lassen.")).teile || []).some(x => /Zutaten laut Liste/.test(x.text));
  check("Dose gehackte/geschälte Tomaten: keine Vorbereitung", !vorb("1 Dose geschälte Tomaten") && !vorb("1 can diced tomatoes"));
  check("Glas, aber „(chopped)“ im Hinweis: Vorbereitung", vorb("4 jarred roasted red peppers (chopped)"));
  check("Frische Zwiebel, gewürfelt: Vorbereitung", vorb("1 Zwiebel, gewürfelt"));
  const NWx = require("../daten/naehrwerte.json");
  const conf = A("Confit\n\nZutaten:\n4 Knoblauchknollen\n300 ml Olivenöl zum Confieren\n200 g Nudeln\n\nZubereitung:\n1. Knoblauch im Öl 40 Minuten confieren.");
  const nc = K.berechneNaehrwerte(conf, NWx);
  check("Öl zum Confieren nicht eingerechnet", nc.ausgelassen.indexOf("Olivenöl") !== -1 && nc.values.kcal < 1200, [nc.ausgelassen, nc.values.kcal]);
  const cb = A("es trafen sich zwei mäuse und machten crème brûlée\n\nzutaten:\n– 400 g seidentofu\n– 1 EL kokosöl\n\nzubereitung:\nseidentofu und kokosöl im mixer glatt mixen und über nacht in den kühlschrank stellen.\nam nächsten tag eine schicht zucker auf die oberfläche streuen und mit einem bunsenbrenner karamellisieren, bis sich eine goldene, knusprige schicht bildet. kurz abkühlen lassen und dann mit dem löffel die kruste knacken.");
  check("Geteilte Schritte merken die Herkunft", cb.steps.length === 3 && JSON.stringify(cb.stepsTeilung) === "[[0],[1,2]]");
  K.schritteZusammenfuehren(cb);
  check("Schritte zusammenführen ergibt das Original", cb.steps.length === 2 && /knacken\.$/.test(cb.steps[1]) && !cb.stepsTeilung);
  check("NL→EN-Korrektur: Pflanzenmilch", K.nlEnKorrektur("Verwarm de plantaardige melk", "Heat the vegetable milk") === "Heat the plant milk");
}
// 09.11. spät: Fehler aus 0.20.26 – „chopped“ wurde über die Tippfehler-Korrektur zu „Hackfleisch“ (niederländisch „gehakt“)
check("„chopped onion“ bleibt gehackt, nicht Hackfleisch", K.parseIngredientLine("1/4 cup chopped onion").note.indexOf("Hackfleisch") === -1);
check("Englisches Rezept mit „chopped“ bleibt vegan", K.analyse({ caption: "Salad\n\nIngredients:\n1 cup chopped onion\n2 cups chopped parsley\n\nMix everything in a bowl.", url: "x" }).recipe.diet.indexOf("vegan") !== -1);
// 15./16.11.: Lern-Exporte 1 und 2
{
  const a = (c) => K.analyse({ caption: c, url: "" }).recipe;
  const sp = a("Ofenkohl\n\nZutaten:\n1 Kopf Spitzkohl\nOlivenöl\n\nToppings:\nLimettensaft\n\nDen Backofen auf 175 Grad Umluft vorheizen.\nSpitzkohl vierteln.\nFür 30 Minuten in den Backofen geben.");
  check("Export 2: „vorheizen“ ohne Zubereitungs-Überschrift ist Schritt 1", /vorheizen/.test(sp.steps[0] || ""), sp.steps);
  const ich = a("Eintopf\n\n1 Süßkartoffel\n1 Dose Kokosmilch\n\nZuerst die Süßkartoffel klein schneiden und garen.\nDie gekochte Süßkartoffel zusammen der Kokosmilch in einen Mixer geben. ( ich heb mir immer etwas auf) Danach die Soße in den Topf geben.");
  check("Export 2: Ich-Anmerkung in Klammern verwirft den Schritt nicht", ich.steps.some(s => /Mixer/.test(s)), ich.steps);
  const gw = a("Eintopf\n\n1 Süßkartoffel\nGewürzmischung: jeweils 1 TL: Kurkuma, Zimt, Salz\n\nZuerst die Süßkartoffel schneiden und garen.");
  check("Export 2: „jeweils 1 TL: A, B, C“ wird zerlegt", ["Kurkuma", "Zimt", "Salz"].every(n => gw.ingredients.some(i => i.name === n && i.unit === "TL")), gw.ingredients.map(i => i.raw));
  check("Export 1: unsichtbares Zeichen zerschneidet den Titel nicht", a("Vegan Butter Chicken 💛 Find the recipe on noracooks.com (link in bio) or comment BUTTER and I’ll DM you the link.⁠\n⁠\n" + "x ".repeat(120) + "\n\nhttps://www.noracooks.com/vegan-butter-chicken/⁠").title !== "Vegan");
  const bl = a("Vegan Butter Chicken\nFind the recipe on noracooks.com or comment BUTTER and I’ll DM you the link.\nhttps://www.noracooks.com/vegan-butter-chicken/⁠");
  check("V3: Blog-Link hat Vorrang vor DM, ohne unsichtbares Anhängsel", bl.elsewhere && bl.elsewhere.wo === "blog" && bl.elsewhere.url === "https://www.noracooks.com/vegan-butter-chicken/", bl.elsewhere);
  check("V1: Instagram-Fehlerseite erkannt", K.istFehlerseite("Instagram\nEntweder funktioniert der Link für dieses Foto oder Video nicht oder der Beitrag wurde entfernt.") && !K.istFehlerseite("Zutaten:\n200 g Linsen\nLink in Bio"));
  check("V5: „Chicken Bone Broth“ und „Handful’s“", K.parseIngredientLine("500ml Chicken Bone Broth").name === "Hühnerbrühe" && K.parseIngredientLine("Few Handful’s of Spinach").name === "Spinat");
  check("V8: „aus der Dose“ wird Notiz", K.parseIngredientLine("400 g rote Linsen aus der Dose").name === "Rote Linsen" && K.parseIngredientLine("400 g rote Linsen aus der Dose").state === "abgetropft");
  const NWt = require("../daten/naehrwerte.json"), lr = a("Dal\nFür 1 Portion\n\nZutaten:\n400g Red Lentils (Tinned)\n\nZubereitung:\n1. Alles mischen.");
  const ln = K.berechneNaehrwerte(lr, NWt);
  check("V8: Linsen aus der Dose zählen als Konserve, nicht trocken", ln.values.kcal < 700, ln.values.kcal);
  const dp = a("Soße\n\nZutaten:\n2 Wacholderbeeren\n1 Lorbeerblatt\n1 Wacholderbeere\n\nZubereitung:\n1. Wacholderbeeren und Lorbeer in den Topf geben.");
  const wb = dp.ingredients.filter(i => /Wacholder/.test(i.name));
  check("V6: doppelte Zutat im selben Abschnitt wird eine Zeile mit Rückfrage", wb.length === 1 && wb[0].qty === 2 && wb[0].doppelt && wb[0].doppelt.summe === 3, dp.ingredients.map(i => i.raw));
  const sh = a("Wrap\n\n400g veganes Hähnchen\nSchawarma Marinade:\n100g Sojajoghurt\n1TL Kreuzkümmel\n\nKnoblauch Soße:\n200g Sojajoghurt\n2 Knoblauchzehen\n\nZubereitung:\nAlles verrühren und anbraten.");
  check("V6: gleiche Zutat unter (nicht erkannter) Überschrift bleibt getrennt", sh.ingredients.filter(i => i.name === "Sojajoghurt").length === 2, sh.ingredients.map(i => i.raw));
  K.doppeltWahl(dp, { [wb[0].key]: 3 });
  check("V6: Wahl des Nutzers gilt", wb[0].qty === 3 && wb[0].doppelt.gewaehlt);
  const st = a("Schmorpfanne\n\nZutaten:\n400 g Seitan\n1 Zwiebel\n\nZubereitung:\n1. Seitan in etwas Öl anbraten.\n2. Bei Bedarf Speisestärke mit kaltem Wasser anrühren und die Soße binden.\n3. Mit Paprikapulver würzen.");
  const oel = st.ingredients.find(i => i.name === "Öl"), sta = st.ingredients.find(i => i.name === "Speisestärke");
  check("V7: Öl aus den Schritten mit geschätzt 1 EL", oel && oel.ausSchritt && oel.qty === 1 && oel.unit === "EL", st.ingredients.map(i => i.raw));
  check("V7: Speisestärke „bei Bedarf“ ist optional, ohne Menge", sta && sta.optional && sta.qty == null);
  check("V7: kein Pfeffer aus „Paprikapulver“", !st.ingredients.some(i => i.name === "Pfeffer"));
  // Pasta-Test 11.12.2026 (selbst geschriebener Fall, kein fremder Text)
  const pf = a("cremige champignon pasta\n\nZutaten:\n250 g Pasta\n300 g selbstgemachter Kräuterquark\n400 g Champignons\n\nselbstgemachter veganer Kräuter Quark:\n400 g Sojajoghurt\n2 EL Dill\n\nZubereitung:\nChampignons putzen (ich mach das nie) und ohne Öl in einer Pfanne anbraten.\nKräuterquark dazugeben und mit der gekochten Pasta verrühren.\n\nQuark Zubereitung:\nEin Tuch über einem Behälter befestigen, sodass eine Mulde entsteht. Sojajoghurt hineingeben und über Nacht abtropfen lassen. Mit Dill vermengen.");
  check("Pasta: „ohne Öl“ ergibt keine Zutat Öl", !pf.ingredients.some(i => i.name === "Öl"), pf.ingredients.map(i => i.raw));
  check("Pasta: „Kräuterquark“ ist das Teilrezept „Kräuter Quark“", pf.ingredients.some(i => /Kräuterquark/.test(i.name) && i.teilrezept), pf.ingredients.map(i => i.name + (i.teilrezept ? " [T]" : "")));
  check("Pasta: Teilrezept mit Vorlauf steht vorn, mit Überschrift", pf.steps[0] === "## Quark (am Vortag)" && /Tuch/.test(pf.steps[1]) && pf.steps.includes("## Hauptgericht"), pf.steps);
  check("Pasta: Ich-Klammer im Schritt entfernt", pf.steps.some(s => /^Champignons putzen und ohne Öl/.test(s)), pf.steps);
  check("Pasta: Hauptwörter im Titel groß", pf.title === "Cremige Champignon Pasta", pf.title);
  // Testkorpus 11.12.2026 – selbst geschriebene Fälle in der Art echter Beiträge (Tippfehler, Abschnitte ohne „Zutaten:“)
  const bg = a("vegan crispy burger | simpel udn schnell\n\nRezept (ergibt zwei Burger)\n\n2 Burger Buns\n\nselbstgemachte „chicken“ patties\n400g Like Chicken\n1TL Orgenao\n\nPanade:\nPanko eurer wahl (z.B. Paniermehl)\n1TL Paprikapulver\n\nSoße/ bzw Caeser Salad:\n200g Sojajoghurt\noptional 50g vegane Mayo\nsalz & pfeffer mach geschmack\n(Eisbergsalat)\n\nZubereitung:\nPatties formen und im Airfyer backen.\noptional: Tofu in Salzwasser 3min kochen (blanchieren).");
  const gr = [...new Set(bg.ingredients.map(i => i.group).filter(Boolean))];
  check("Korpus: Abschnitte ohne „Zutaten:“ werden Gruppen", gr.join("|") === "Selbstgemachte chicken patties|Panade|Soße bzw. Caesar Salad", gr);
  check("Korpus: „2 Burger Buns“ ist Zutat, nicht Portionszahl", bg.ingredients.some(i => /Burger Buns/.test(i.name)), bg.ingredients.map(i => i.name));
  check("Korpus: Tippfehler Orgenao → Oregano", bg.ingredients.some(i => i.name === "Oregano"), bg.ingredients.map(i => i.name));
  check("Korpus: „optional 50g vegane Mayo“ und „(Eisbergsalat)“ optional", bg.ingredients.filter(i => /Mayo|Eisbergsalat/.test(i.name) && i.optional).length === 2, bg.ingredients.map(i => i.name + (i.optional ? "?" : "")));
  check("Korpus: Like Chicken ist vegan", bg.diet.includes("vegan"), bg.diet);
  check("Korpus: „optional: … kochen“ bleibt Schritt", bg.steps.some(x => /^Optional: Tofu/.test(x)) && !bg.ingredients.some(i => /Salzwasser/.test(i.name)), bg.steps);
  check("Korpus: Airfyer im Schritt korrigiert", bg.steps.some(x => /Airfryer/.test(x)), bg.steps);
  check("Korpus: Titelzeile wird kein Schritt", !bg.steps.some(x => /simpel/i.test(x)), bg.steps);
  check("Korpus: „…, gehackt“ wird kein Hackfleisch", !a("Dip\n\n400g Sojajoghurt\nca. 5 Knoblauchzehen, gehackt\n\nZubereitung:\nAlles verrühren.").ingredients.some(i => /Hack/.test(i.name)));
  const lgs = a("Langos aus dem Airfryer?? 🫠\n\nFür die Langos:\n* 150 g Mehl\n* 90 ml Wasser\n\n👉🏻 Das ganze Rezept findet ihr auf beispielblog.de unter „Vegane Pilzpfanne mit Langos“.");
  check("Korpus: Blog-Domain mit Rezeptname wird erkannt", lgs.elsewhere && lgs.elsewhere.wo === "blog" && lgs.elsewhere.url === "https://beispielblog.de" && lgs.title === "Vegane Pilzpfanne mit Langos", [lgs.title, lgs.elsewhere]);
  const kb = a("This Vegan Lentil Stew is in my cookbook (pg. 101)! Comment ‘BOOK’ and I’ll send you the link.");
  check("Korpus: Kochbuch mit Seite schlägt Kommentar-Link", kb.elsewhere && kb.elsewhere.wo === "kochbuch" && kb.elsewhere.seite === 101, kb.elsewhere);
  check("Korpus: Dezimalkomma in Notiz bleibt", /^1,5 Tassen Wasser/.test(K.parseIngredientLine("1 Tasse Reis (1,5 Tassen Wasser)").note), K.parseIngredientLine("1 Tasse Reis (1,5 Tassen Wasser)").note);
  // Einheiten in deutsche Einheiten (12.12.2026)
  const eh = l => { const x = K.parseIngredientLine(l); return [x.qty, x.unit, x.name].join(" "); };
  check("Einheit: deutsche Tasse = 250 ml", eh("2 Tassen Milch") === "500 ml Milch", eh("2 Tassen Milch"));
  check("Einheit: Tasse Mehl in Gramm", /^1[23]\d g Mehl$/.test(eh("1 Tasse Mehl")), eh("1 Tasse Mehl"));
  check("Einheit: stick, pint, quart, fl oz", eh("1 stick butter") === "115 g Butter" && eh("1 pint cream") === "475 ml Sahne" && eh("1 quart stock") === "945 ml Brühe" && eh("2 fl oz lemon juice") === "59 ml Zitronensaft", [eh("1 stick butter"), eh("1 pint cream"), eh("1 quart stock"), eh("2 fl oz lemon juice")]);
  check("Einheit: „14 oz can chickpeas“ = 1 Dose", eh("14 oz can chickpeas") === "1 Dose Kichererbsen", eh("14 oz can chickpeas"));
  const gross = { ingredients: ["1 kleine Zwiebel", "2 große Kartoffeln"].map(l => K.parseIngredientLine(l)), servings: 1, steps: [] }; K.berechneNaehrwerte(gross, NW, null, {});
  check("Gewicht: klein/groß zählt", (gross.nutrition.details.find(d => d.name === "Zwiebel") || {}).gramm < 60 && (gross.nutrition.details.find(d => d.name === "Kartoffeln") || {}).gramm > 250, gross.nutrition.details);
  // Echte Blogs und Videos, 26.12.2026 (eigene Texte nachgestellt)
  { const nm = t => (K.parseIngredientLine(t) || {}).name, li = z => a("Testessen\n\nZutaten:\n200 g Nudeln\n" + z + "\n1 Zwiebel\n\nZubereitung:\n1. Nudeln kochen.\n2. Zwiebel würfeln und anbraten.").ingredients.map(i => [i.qty, i.unit, i.name].join(" ").trim());
    [["90 g diced vegan ham", "Veganer Schinken"], ["1 vegan egg", "Ei-Ersatz"], ["75 g vegan grated cheese", "Veganer geriebener Käse"], ["65 g peanut butter powder", "Erdnussbutterpulver"], ["1 tsp allspice berries", "Pimentkörner"], ["250 ml apple juice", "Apfelsaft"], ["1 tbsp onion powder", "Zwiebelpulver"], ["100 g carrot puree", "Möhrenpüree"], ["3 EL Sweet Chili Soße", "Sweet-Chili-Sauce"], ["240 g schwarze oder Kidney-Bohnen", "Schwarze Bohnen"], ["Pfeffer, grob gemahlen", "Pfeffer"], ["5 EL Dinkel- oder Weizenkleie", "Dinkelkleie"], ["125 g Joghurt 1,5 Prozent Fett", "Joghurt"]].forEach(x => check("Übersetzt und gelesen: " + x[0], nm(x[0]) === x[1], nm(x[0])));
    check("„1 Price Salt“ ist eine Prise", K.parseIngredientLine("1 Price Salt").unit === "Prise"); check("„Für 12 Muffins“ ist keine Zutat", nm("Für 12 Muffins") === undefined);
    [["125 g Joghurt 1,5 Prozent Fett", 3], ["3 EL Weizenmehl + etwas zum Verarbeiten", 3], ["0,50 Bund frische Kräuter, z.B. Basilikum, Petersilie oder Schnittlauch (Alternativ 3 EL getrocknete Kräuter, z.B. Kräuter der Provence)", 3]].forEach(x => check("Eine Zeile bleibt eine Zutat: " + x[0].slice(0, 40), li(x[0]).length === x[1], li(x[0])));
    const ton = K.parseTranscript("Schneidet die Zwiebeln klein. Geben Sie dann die Zwiebeln und den Knoblauch dazu und dünsten Sie alles glasig. Lassen Sie alles ca. 30 Minuten köcheln. Rühren Sie anschließend die andere Hälfte Zimt unter.").steps;
    check("Ton: Sätze bleiben ganz (dann, ca., anschließend)", ton.length === 4 && /^Geben Sie dann/.test(ton[1]) && /ca\. 30 Minuten/.test(ton[2]) && /andere Hälfte Zimt/.test(ton[3]), ton);
    const abo = K.analyse({ url: "https://www.instagram.com/p/x/", caption: "Rezept: https://blog.de/linsen-dal", blogUrl: "https://blog.de/linsen-dal", commentText: "Direkt zum Inhalt\nSuche/\nLinsen Dal\nZutaten\nZubereitung\nPortionen − 2 +\n100 g Linsen\nPremium-Rezept\nMit Premium weiterkochen\n7 Tage gratis testen\nÄhnliche Rezepte" }).recipe;
    check("Bezahlschranke: Name ja, falsches Rezept nein", abo.title === "Linsen Dal" && !abo.ingredients.length && !abo.steps.length && abo.elsewhere.wo === "bezahlseite", abo); }
  // Prüf-Ampel (11.12.2026)
  const pc = "Burger\n\n2 Burger Buns\n400 g Tofu\n\nZubereitung:\n1. Den Tofu in einer Pfanne goldbraun braten.\n2. Die Buns mit dem Tofu füllen und servieren.";
  check("Ampel: vollständiges Rezept ist grün", K.pruefeRezept(a(pc), pc).ampel === "gruen", K.pruefeRezept(a(pc), pc));
  const kaputt = a(pc); kaputt.ingredients = kaputt.ingredients.filter(i => !/Buns/.test(i.name)); kaputt.steps = kaputt.steps.slice(1);
  const pk = K.pruefeRezept(kaputt, pc);
  check("Ampel: fehlende Zutat und fehlender Schritt werden gemeldet", pk.ampel !== "gruen" && pk.hinweise.some(x => x.art === "verloren") && pk.hinweise.some(x => x.art === "schritt-verloren"), pk);
  check("Ampel: Englisches „Step 1:“ ohne Method-Kopf ergibt Schritte (K5)", a("Pancakes\nIngredients\n1 cup flour\n1 egg\nStep 1: Whisk everything.\nStep 2: Cook in a pan.").steps.length === 2);
  check("Rabattcode ist keine Zutat (K3)", !a("Granola\nZutaten:\n200 g Haferflocken\n50 g Nüsse\nMit meinem Code GRANOLA10 spart ihr 10 %\nZubereitung:\nAlles mischen und backen.").ingredients.some(i => /Code/i.test(i.name)));
  check("„Alles pürieren“ nimmt Kräuter in Menge mit", /Basilikum/.test(a("Pesto\nZutaten:\nBasilikum 50 g\nPinienkerne 30 g\nOlivenöl 100 ml\nZubereitung:\n1. Alles im Mixer fein pürieren.").steps[0]));
  // Runde 2 (11.12.2026, spät)
  const zwei = a("2 schnelle Dips 🥣\n1) Kräuterquark\n250 g Quark\n1 Bund Schnittlauch\nAlles verrühren.\n2) Guacamole\n2 Avocados\n1 Limette\nAvocados zerdrücken und mit Limettensaft würzen.");
  check("K4: zwei Rezepte in einem Beitrag = zwei Abschnitte", zwei.title === "Schnelle Dips" && zwei.steps.filter(x => /^## /.test(x)).join("|") === "## Kräuterquark|## Guacamole" && zwei.ingredients.filter(i => i.group === "Guacamole").length === 2, [zwei.title, zwei.steps]);
  check("Titel: fremde Gerichtsnamen groß, deutsche Eigenschaftswörter klein", a("veganer crunchy sushi burrito\nZutaten:\n200 g Reis\n2 Noriblätter\nZubereitung:\nReis kochen und auf den Noriblättern verteilen.").title === "Veganer Crunchy Sushi Burrito");
  check("Titel: GROSSBUCHSTABEN werden normal geschrieben", a("KICHERERBSEN EINTOPF\nZutaten:\n1 Dose Kichererbsen\n500 ml Gemüsebrühe\nZubereitung:\nAlles aufkochen und 10 Minuten köcheln lassen.").title === "Kichererbsen Eintopf");
  const bun = a("Burger\nZutaten:\n2 Burger Buns\n400 g Like Chicken\nZubereitung:\nChicken braten und in die Buns legen."); K.berechneNaehrwerte(bun, NW, null, {});
  check("Nährwerte: Burger Buns und Like Chicken werden zugeordnet", bun.nutrition.details.some(d => /Buns/.test(d.name)) && bun.nutrition.details.some(d => /Like Chicken|Chickenalternative/.test(d.name)), bun.nutrition.details.map(d => d.name));
  check("Englisch: „Then scramble the eggs“ bleibt ein Schritt", a("Rice\nIngredients:\n2 cups rice\n2 eggs\nHeat oil in a wok. Then scramble the eggs and set aside. Add rice and stir fry for 5 minutes.").steps.some(x => /scramble/i.test(x)));
  // Geräte und Haushalt teilen (12.12.2026)
  const gr2 = a("Pesto\nZutaten:\n50 g Basilikum\n30 g Pinienkerne\nZubereitung:\n1. Alles im Mixer pürieren.\n2. Im Airfryer bei 180 Grad 10 Minuten backen.");
  const gc = K.geraeteCheck(gr2, ["Backofen"]);
  check("Geräte: fehlender Mixer wird gemeldet, Airfryer durch Backofen ersetzt", gc.fehlt.join() === "Standmixer" && gc.ersetzt.length === 1 && gc.ersetzt[0].durch === "Backofen", gc);
  // 54 Geräte mit Ersatz (25.12.2026)
  const gg = (t, hat) => K.geraeteCheck({ steps: [t] }, hat || ["Backofen", "Pürierstab", "Handrührgerät"]), gn = t => K.geraete({ steps: [t] }).join();
  check("Geräte: 54 wählbar, feste Kennungen eindeutig", K.GERAETE_LISTE.length === 57 && new Set(Object.values(K.GERAET_KENNUNG)).size === 57);
  check("Geräte: Küchenmaschine kneten verlangt keinen Mixer, Ersatz Handrührgerät", gn("Teig in der Küchenmaschine kneten.") === "Küchenmaschine" && gg("Teig in der Küchenmaschine kneten.").ersetzt[0].durch === "Handrührgerät", gn("Teig in der Küchenmaschine kneten."));
  check("Geräte: Marken werden zum Gattungsnamen", gn("Knead in a KitchenAid for 8 minutes.") === "Küchenmaschine" && gn("Cook in the Instant Pot.") === "Multikocher", [gn("Knead in a KitchenAid for 8 minutes."), gn("Cook in the Instant Pot.")]);
  check("Geräte: Küchenmaschine zum Hacken ist der Zerkleinerer", gn("Nüsse in der Küchenmaschine fein hacken.") === "Zerkleinerer", gn("Nüsse in der Küchenmaschine fein hacken."));
  check("Geräte: „A oder B“ – eines reicht", !gg("Mit dem Handrührgerät oder in der Küchenmaschine verrühren.").ersetzt.length && !gg("Im Backofen oder in der Heißluftfritteuse backen.").ersetzt.length && !gg("Butter in der Mikrowelle oder in einem Topf schmelzen.").ersetzt.length);
  check("Geräte: von Hand kneten geht auch", !gg("Teig von Hand oder in der Küchenmaschine kneten.", ["Backofen"]).ersetzt.length);
  check("Geräte: zerkleinern und Herdstufe verlangen kein Gerät", gn("Knoblauch zerkleinern.") === "" && gn("In der Pfanne auf Stufe 6 braten.") === "Pfanne", gn("In der Pfanne auf Stufe 6 braten."));
  check("Geräte: dutch oven ist kein Backofen, gusseiserne Pfanne erkannt", gn("Cover the dutch oven.") === "Gusseisentopf" && gn("In einer gusseisernen Pfanne rösten.") === "Gusseisenpfanne", [gn("Cover the dutch oven."), gn("In einer gusseisernen Pfanne rösten.")]);
  check("Geräte: Backblech, Topf und Pfanne gelten immer als vorhanden", !gg("Auf einem Backblech im Ofen backen.").fehlt.length && !gg("Auf einem Backblech im Ofen backen.").ersetzt.length);
  check("Geräte: alte Auswahl wird übernommen", K.geraeteUmstellen(["Mixer oder Pürierstab", "Backblech", "Waffeleisen"]).join() === "Pürierstab,Standmixer,Waffeleisen" && !gg("Alles im Mixer pürieren.", ["Mixer oder Pürierstab"]).fehlt.length);
  check("Geräte: jeder Ersatz ist ein bekanntes Gerät", K.GERAETE_LISTE.every(g => { const c = K.geraeteCheck({ steps: ["Mit " + g + " arbeiten."] }, ["Reiskocher"]); return c.ersetzt.every(x => x.durch); }));
  check("Geräte: ohne Angaben keine Warnung", K.geraeteCheck(gr2, []).fehlt.length === 0);
  const lp = K.teilPaketLesen(K.paketKodieren({ v: 1, typ: "liste", von: "Lena", z: ["2 Zitronen", ""] }));
  check("Teilen: Einkaufslisten-Paket wird gelesen", lp && lp.z.length === 1 && lp.von === "Lena", lp);
  check("Teilen: kaputtes Paket wird abgelehnt", K.teilPaketLesen("xyz") === null && K.teilPaketLesen(K.paketKodieren({ v: 1, typ: "woche", tage: [{ d: "kaputt", r: [] }] })).tage.length === 0);
  // Blogweg (14.12.2026): Seite als Text → nur die Rezeptkarte; selbst geschriebene Musterseite (keine fremden Texte)
  const seite = ["Skip to content", "home", "desserts", "about", "My Lemon Bars", "Posted By", "Anna", "Jump to Recipe", "Pin", "Save",
    "These lemon bars are my favourite. Ingredients needed (with substitutions)", "Butter – use any vegan butter.", "MY LATEST VIDEOS", "Video Muted",
    "4.9 stars (12 ratings)", "My Lemon Bars", "Prep: 10", "minutes", "Servings: 9 bars", "Print", "Pin", "Comment", "Save",
    "Ingredients ", "US Customary", "Metric", " ", "1x", "2x", "3x", "▢", "1 cup flour", "▢", "1/2 cup vegan butter, softened to room temperature", "▢", "2 lemons", "Equipment", "1 baking pan",
    "Instructions ", "You can watch the video in the post for visual instructions.", "Preheat the oven to 350 degrees F and line a pan with parchment (or spray with oil).",
    "Mix flour and butter, press into the pan and bake for 15 minutes.", "NOTE: If baking two pans, rotate them halfway.", "Pour the lemon filling on top and bake for 20 minutes more.",
    "Notes", "Store in the fridge.", "Nutrition", "Calories: 200kcal", "Comments", "Maria", "December 1, 2026 at 9:00 am", "Loved them! I added 2 tbsp sugar.", "Reply",
    "Leave a Reply", "This site uses Akismet to reduce spam."].join("\n");
  const blogR = K.analyse({ caption: "Lemon bars 🍋 Recipe on my blog\nhttps://www.example-blog.com/lemon-bars/", url: "https://www.instagram.com/reel/T1/", commentText: seite, blogUrl: "https://www.example-blog.com/lemon-bars/" }).recipe;
  check("Blogtext: nur die Rezeptkarte (3 Zutaten, keine Knöpfe, kein Kommentar)", blogR.ingredients.filter(i => !i.ausSchritt).length === 3 && !blogR.ingredients.some(i => /customary|metric|stars|sugar|zucker|pan|form/i.test(i.name)), blogR.ingredients.map(i => i.name));
  check("Blogtext: Schritte vollständig, „NOTE:“ beendet nicht, Videohinweis und Kommentare fehlen", blogR.steps.some(x => /20 minutes|20 Minuten/i.test(x)) && !blogR.steps.some(x => /video|loved|akismet|fridge/i.test(x)), blogR.steps);
  check("Blogtext: Titel aus der Karte, nie ein Link", (blogR.titleOriginal || blogR.title) === "My Lemon Bars" && !/\/\//.test(a("Hey friends!\nhttps://www.example-blog.com/lemon-bars/").title || ""), blogR.title);
  check("„(or spray with oil)“ ist keine Zutat", !blogR.ingredients.some(i => /öl|oil/i.test(i.name)), blogR.ingredients.map(i => i.name));
  check("„softened to room temperature“ → zimmerwarm", blogR.ingredients.some(i => /zimmerwarm/.test(i.note || "") && !/\bto\b/.test(i.note || "")), blogR.ingredients.map(i => i.note));
  const blogFalsch = Object.assign({}, blogR, { title: "Chocolate Brownies", titleOriginal: "Chocolate Brownies" });
  check("Blogrezept passt nicht zum Beitrag → gelbe Ampel", K.pruefeRezept(blogFalsch, "Lemon bars 🍋").hinweise.some(x => x.art === "blog-passt-nicht"));
  check("Blogrezept passt zum Beitrag → kein Hinweis", !K.pruefeRezept(blogR, "Lemon bars 🍋").hinweise.some(x => x.art === "blog-passt-nicht"));
  const ohneKopf = ["Home", "Recipes", "Cozy Bean Stew", "TOTAL TIME", "1", "hour", "START COOKING MODE", "Portions:", "–", "+", "▢", "2 carrots", "▢", "1 onion", "▢", "400 g beans", "▢", "1 tsp salt",
    "Dice the carrots and onion.", "Add the beans and simmer for 20 minutes.", "Play video", "COMPARE PRICES", "Tips for the best stew", "Can you freeze it? Yes, it freezes well."].join("\n");
  const okR = K.analyse({ caption: "Bean stew", url: "https://www.instagram.com/reel/T2/", commentText: ohneKopf, blogUrl: "https://www.example-blog.com/bean-stew/" }).recipe;
  check("Blogtext ohne Überschriften: Karte an den ▢-Kästchen erkannt, Tipps und Knöpfe bleiben draußen", okR.ingredients.length === 4 && okR.steps.length === 2 && !okR.steps.some(x => /freeze|video|price/i.test(x)), [okR.ingredients.map(i => i.name), okR.steps]);
  const ohneEnde = ["HOME", "Herb Spread", "INGREDIENTS", "100g walnuts", "2 handfuls of basil", "1 large leek, chopped", "A handful of parsley", "3 tablespoons olive oil", "Salt to taste",
    "METHOD", "watch tutorial video", "Chop the leek and sauté it in a little oil.", "Blend everything until smooth.", "print", "ORDER MY NEW BOOK NOW!", "OTHER POPULAR RECIPES", "PUMPKIN SOUP", "SMALL PLATES", "view all recipes", "HOME", "SHOP"].join("\n");
  const oeR = K.analyse({ caption: "Herb spread", url: "https://www.instagram.com/reel/T3/", commentText: ohneEnde, blogUrl: "https://www.example-blog.com/herb-spread/" }).recipe;
  check("Blogtext ohne „Notes“ am Ende: Schritte enden vor Buchwerbung und Rezeptliste", oeR.ingredients.filter(i => !i.ausSchritt).length === 6 && oeR.steps.length === 2 && !oeR.steps.some(x => /book|buch|popular|soup|suppe|video|shop/i.test(x)), [oeR.ingredients.map(i => i.name), oeR.steps]);
  // Zweisprachige Beschreibung (Gnocchi-Test 14.12.2026)
  const gnoZwei = "Baked Gnocchi\n\nIngredients:\n500 g gnocchi\n1 tbsp paprika powder\n2 tbsp oil\n100 g soy granules\n80 g walnuts\n3 tbsp soy sauce\n\nZutaten:\n500 g Gnocchi\n1 EL Paprikapulver\n2 EL Öl\n100 g Sojagranulat\n80 g Walnüsse\n3 EL Sojasoße\n\nZubereitung:\nGnocchi mit Öl und Paprikapulver mischen und 30 Minuten backen.";
  const gnoR = K.analyse({ caption: gnoZwei, url: "x" }).recipe;
  check("Zweisprachige Zutatenliste: nur die deutsche Fassung, nichts doppelt", gnoR.ingredients.length === 6 && !gnoR.ingredients.some(i => /powder|granules|walnuts/i.test(i.name)), gnoR.ingredients.map(i => i.name));
  check("Zweisprachige Beschreibung: englische Zeilen gelten nicht als fehlend", !K.pruefeRezept(gnoR, gnoZwei).hinweise.some(h => h.art === "verloren"), K.pruefeRezept(gnoR, gnoZwei).hinweise);
  const misch = K.analyse({ caption: "Curry\n\nZutaten:\n1 Dose Kokosmilch\n2 tbsp Currypaste\n200 g Reis\n1 TL Salz\n2 Karotten\n1 cup Brühe\n\nZubereitung:\nAlles kochen.", url: "x" }).recipe;
  check("Deutsches Rezept mit einzelnen englischen Einheiten bleibt vollständig", misch.ingredients.length === 6, misch.ingredients.map(i => i.name));
  const amEnde = K.analyse({ caption: "Gnocchi\n\nZutaten:\n500 g Gnocchi\n1 EL Paprikapulver\n2 EL Öl\n100 g Sojagranulat\n\nZubereitung:\nAlles mischen und backen.\n\nEnglish:\n500 g gnocchi\n1 tbsp paprika powder\n2 tbsp oil\n100 g soy granules", url: "x" }).recipe;
  check("Kurze englische Liste am Ende wird nicht doppelt übernommen", amEnde.ingredients.length === 4 && !amEnde.ingredients.some(i => /powder|granules/i.test(i.name)), amEnde.ingredients.map(i => i.name));
  const bowl = K.analyse({ caption: "Bowl\n\nZutaten:\n1 EL Sesam\n2 EL Sojasoße\n100 g Reis\n1 tsp chili flakes\n2 tbsp maple syrup\n\nZubereitung:\nAlles mischen.", url: "x" }).recipe;
  check("Deutsches Rezept mit englischen Zeilen am Ende (keine Übersetzung) bleibt vollständig", bowl.ingredients.length === 5, bowl.ingredients.map(i => i.name));
  // Portionen schätzen aus der Hauptzutat (14.12.2026): 250 g Nudeln = 2 Portionen, auch wenn das Gericht reichhaltig ist
  const nudelR = K.analyse({ caption: "Cremige Pilzpasta\n\nZutaten:\n250 g Pasta\n400 g Champignons\n300 g veganer Frischkäse\n150 ml Gemüsebrühe\n30 g Hefeflocken\n1 Zwiebel\n2 EL Olivenöl\n\nZubereitung:\nPasta kochen.\nPilze und Zwiebel anbraten, Frischkäse und Brühe einrühren und mit der Pasta mischen.", url: "x" }).recipe;
  K.berechneNaehrwerte(nudelR, NW, null, {});
  check("Portionen ohne Angabe: aus der Hauptzutat geschätzt (250 g Pasta → 2)", nudelR.servings === 2 && nudelR.servingsEstimated && /Pasta|Nudel/i.test(nudelR.servingsBasis), [nudelR.servings, nudelR.servingsBasis]);
  check("Korpus: „Sojasoße ca. 1/8 Tasse“ → Menge vorn", (x => x.unit && x.name === "Sojasoße")(K.parseIngredientLine("Sojasoße ca. 1/8 Tasse")), K.parseIngredientLine("Sojasoße ca. 1/8 Tasse"));
}

// ---------------------------------------------------------------- Test Jakob 24.12.2026 (englischer Beitrag mit Abschnitten, nachgestellt)
const hr = K.analyse({ caption: "Dinner sorted!\n\nINGREDIENTS\nFOR 2\n\nCHICKEN\n350g boneless, skinless chicken thighs\n60g peanut butter\n30g soy sauce\n2 spring onions\n\nRICE\n150g jasmine rice\n300ml water\n\nTO SERVE\nCoriander\n\nMETHOD\n1. Heat the grill to high.\n2. Wash the rice under cold water. Tip into a saucepan and boil for 10 minutes.\n3. In a mixing bowl, whisk the peanut butter and soy sauce.\n4. Divide the rice between two bowls and add any extra sauce." }).recipe;
check("„FOR 2“ ist Portionen, keine Zutat", hr.servings === 2 && !hr.ingredients.some(x => /^for$/i.test(x.name)), hr.ingredients.map(x => x.name));
check("„boneless, skinless chicken thighs“ bleibt eine Zutat", hr.ingredients[0].name === "Hähnchenschenkel" && hr.ingredients[0].qty === 350, hr.ingredients[0]);
check("Titel nennt beide Teile statt nur „Hähnchen“", hr.title === "Hähnchen mit Reis", hr.title);
check("Rührschüssel macht kein „Salat & Bowl“", hr.category === "Hauptgericht", hr.category);
check("Reis, Backofengrill und Frühlingszwiebel sind keine Jahreszeit", !hr.labels.some(x => /Sommer|Frühling/.test(x.label)), hr.labels.map(x => x.label));
const hs = K.stepIngredients(hr), hn = k => (hs[k] || []).map(n => hr.ingredients[n].name).join(), hk = hr.steps.findIndex(s => /saucepan/.test(s)), hx = hr.steps.findIndex(s => /extra sauce/.test(s)), hw = hr.steps.findIndex(s => /cold water/.test(s));
check("„saucepan“ und „extra sauce“ sind keine Sojasauce, „unter kaltem Wasser“ keine Zutat", !/Soja/.test(hn(hk)) && !/Soja/.test(hn(hx)) && !/Wasser/.test(hn(hw)), [hn(hk), hn(hx), hn(hw)]);
check("Abschnitte auf Deutsch", K.gruppeDe("CHICKEN") === "Hähnchen" && K.gruppeDe("To serve") === "Zum Servieren" && K.gruppeDe("Crispy chickpeas") === "Crispy chickpeas");
check("Unzen stehen nicht neben Gramm", K.notizZeigen(L("8oz (225g) pasta")) === "" && K.notizZeigen(L("14 oz can chickpeas")) === "395 g" && K.notizZeigen(L("12 oz. firm tofu, pressed")) === "gepresst");
i = L("1 (12-ounce/340 g) package vegan mince"); check("Packung mit Gewicht zählt in Gramm", i.qty === 340 && i.unit === "g" && i.name === "Veganes Hack", i);
const hz = K.analyse({ caption: "baked stuffed peppers in a smoky tomato sauce 🌶️\n\nyou all asked for this one!\n\nFor the peppers:\n4 large bell peppers\n1 cup rice\n1 onion, diced\n2 tbsp olive oil\n\nFor the sauce:\n2 cups passata\n1 tsp smoked paprika\n\nInstructions:\n1. Mix the rice, onion and oil to make the filling.\n2. Place about 2 tbsp of filling into each pepper.\n3. Pour over the sauce and bake for 40 minutes." }).recipe;
check("Füllung aus den Schritten ist keine Zutat", !hz.ingredients.some(x => /belag|füllung|filling/i.test(x.name)), hz.ingredients.map(x => x.name));
check("Gericht steht vor „in a … sauce“", /peppers in/i.test(hz.titleOriginal || hz.title) || /Paprika/i.test(hz.title), [hz.title, hz.titleOriginal]);
{ // Abkürzungen beenden keinen Satz, Tipps, weggelassene Zutaten (Jakob, 25.12.2026)
  const T = "Schmorbraten aus dem Ofen\n\nZutaten für 4 Portionen:\n1,5 kg Rinderbraten (z. B. Schulter)\n2 m.-große Zwiebeln\n3 Karotten\n1 ½ EL Senf\nca. 200 ml Rotwein\n500 ml Brühe\n\nDen Braten mit Senf einreiben und rundherum anbraten.\nZwiebeln und Karotten dazugeben und mit Rotwein und Brühe ablöschen.\nIm Ofen 3 Stunden schmoren.\n\nDazu passen Kartoffelknödel.";
  const r = K.analyse({ caption: T }).recipe, nm = r.ingredients.map(i => i.name).join("|"); check("„z. B.“ beendet die Zutatenliste nicht", r.ingredients.length === 6 && /Senf/.test(nm) && /Brühe/.test(nm), nm);
  check("„1 ½“ als Menge", r.ingredients.some(i => /Senf/.test(i.name) && i.qty === 1.5), r.ingredients.map(i => [i.name, i.qty])); check("„m.-große“ ist kein Name", /Zwiebel/.test(nm) && !/m\.-/.test(nm), nm); check("Braten ist ein Hauptgericht", r.category === "Hauptgericht", r.category); check("Tipp erkannt", (r.tipps || []).some(t => /Kartoffelknödel/.test(t)), r.tipps);
  r.ingredients[2].weg = true; const l = JSON.stringify(K.shoppingList([{ recipe: r, servings: 4 }], {})); check("Weggelassene Zutat kommt nicht auf die Einkaufsliste", !/Karotte/.test(l) && /Zwiebel/.test(l), l.slice(0, 300));
  const L = K.neuerLernspeicher(); K.lerneNeueZutat(L, "Glimmerkraut", { gang: "Obst & Gemüse" }); K.lerneNeueZutat(L, "glimmerkraut"); check("Neue Zutat gelernt und gezählt", L.neueZutaten.glimmerkraut.n === 2 && L.neueZutaten.glimmerkraut.gang === "Obst & Gemüse", L.neueZutaten); check("… und im Export", !!K.lernExport(L, {}).neueZutaten.glimmerkraut);
}
{ // Produktnamen im Rezept allgemein, Lernen aus Korrekturen, Klartext für Claude (Jakob, 24.12.)
  const T = "Schnelle Pfanne\n\nZutaten:\n180 g Mühlenfrikadellen\n2 EL Nutella\n3 Zwirbelsterne\n200 g Reis\n\nZubereitung:\n1. Die Mühlenfrikadellen anbraten und mit Reis servieren.\n2. Nutella und Zwirbelsterne dazugeben.";
  let r1 = K.analyse({ caption: T }).recipe; const nm = r => r.ingredients.map(x => x.name).join();
  check("Rezept: allgemeine Begriffe statt Marken", /Vegane Frikadellen/.test(nm(r1)) && /Nuss-Nougat-Creme/.test(nm(r1)) && r1.ingredients[0].marke === "Mühlenfrikadellen", nm(r1));
  check("Rezept: auch in den Schritten", /Die veganen Frikadellen/.test(r1.steps[0]) && /^Nuss-Nougat-Creme/.test(r1.steps[1]), r1.steps);
  const P = K.neuerLernspeicher(); K.lerneProdukt(P, "Zwirbelsterne", "Butterkekse", { wo: "Barcode" }); r1 = K.analyse({ caption: T }, { lernen: [{}, P] }).recipe; check("Gelerntes Produkt gilt im nächsten Rezept", /Butterkekse/.test(nm(r1)), nm(r1));
  const neu = JSON.parse(JSON.stringify(r1)); neu.ingredients[0] = K.parseIngredientLine("180 g Falafel"); neu.ingredients[3].qty = 250; K.lerneKorrektur(P, r1, neu);
  check("Korrektur im Rezept ändert die Produktzuordnung", P.produkte["mühlenfrikadellen"].a === "Falafel" && P.korrekturen.some(x => x.art === "Menge" && /200/.test(x.von) && /250/.test(x.zu)), [P.produkte, P.korrekturen]);
  const ex = K.lernExport(P, { app: "x", verbrauch: { butter: { angenommen: 0.4, gelernt: 0.52 } } }), th = ex.fuerClaude.zeilen.map(x => x.thema); check("Lern-Datei: Klartext mit Menge, ohne Einkauf und Verbrauch", th.includes("Rezept: Menge") && !th.includes("Produkt") && !th.includes("Verbrauch") && !("produkte" in ex) && !("verbrauch" in ex) && !("personen" in ex) && Object.keys(ex)[1] === "fuerClaude", ex.fuerClaude);
  K.lernGesendetMerken(P, K.lernExport(P, { alles: true, verbrauch: { butter: { angenommen: 0.4, gelernt: 0.52 } } })); check("Nach dem Senden nur noch Neues", K.lernExport(P, { verbrauch: { butter: { angenommen: 0.4, gelernt: 0.52 } } }).fuerClaude.zeilen.length === 0, K.lernExport(P, {}).fuerClaude.zeilen); }
// ---------------------------------------------------------------- Übersetzung und verlorene Schritte (25.12.2026)
{
  const g = K.parseText("Salmon\n\nIngredients\n2 salmon fillets\n1 tbsp oil\n100 ml cream\n\nMethod\n1. Heat the oil in a pan.\n2. Bloom the spices for 30 seconds.\n3. Nestle the salmon back into the pan and spoon the sauce over.\n4. Shower with sesame seeds.\n5. Dissolve the yeast in water.\n6. Leftovers are perfect with rice.");
  const alle = g.steps.join(" ");
  ["Bloom", "Nestle", "Shower", "Dissolve"].forEach((w) => check("Schritt bleibt: " + w, alle.includes(w), g.steps));
  check("Resthinweis ist kein Schritt", !/Leftovers are/.test(alle), g.steps);
  check("Zutat Butter bleibt Zutat", !K.isStepLike("Butter for the pan") && !K.isStepLike("Butter with salt"));
  const v = (t) => K.vorUebersetzung(t, "en");
  check("loaf tin", /cake pan/.test(v("Line a loaf tin with paper.")), v("Line a loaf tin with paper."));
  check("low heat", /over low heat/.test(v("Cover and simmer on low for 45 minutes.")));
  check("dice zwei Dinge", /cut the onion and peppers into cubes/i.test(v("Dice the onion and peppers.")), v("Dice the onion and peppers."));
  check("dice und braten", /cut the onion into cubes and fry/i.test(v("Dice the onion and fry it.")), v("Dice the onion and fry it."));
  const st = K.rezeptStil;
  check("Komma vor dem Verb", st("Schütteln Sie das Blech, fügen Sie die Kichererbsen hinzu und legen Sie sie in den Ofen.") === "Das Blech schütteln, die Kichererbsen hinzufügen und sie in den Ofen legen.", st("Schütteln Sie das Blech, fügen Sie die Kichererbsen hinzu und legen Sie sie in den Ofen."));
  check("Zahlenspanne bleibt zusammen", st("Legen Sie sie 3 bis 4 Minuten unter den Grill.") === "Sie 3 bis 4 Minuten unter den Grill legen.", st("Legen Sie sie 3 bis 4 Minuten unter den Grill."));
  check("dann-Teil hinter dem Verb", st("Schälen Sie den Kürbis und entfernen Sie die Samen, dann in Spalten schneiden.") === "Den Kürbis schälen und die Samen entfernen, dann in Spalten schneiden.");
}

// Tassen in Schritten (25.12.2026)
[["1/4 Tasse Teig in die Pfanne gießen.", "60 ml Teig in die Pfanne gießen."], ["2 Tassen Wasser aufkochen", "500 ml Wasser aufkochen"], ["Alles in eine Tasse geben.", "Alles in eine Tasse geben."], ["Eine Tasse Kaffee kochen", "Eine Tasse Kaffee kochen"]].forEach(x => check("Tasse: " + x[0], K.tassenText(x[0]) === x[1], K.tassenText(x[0])));
// 26.12.2026: Erkennung gründlich geprüft (tools/erkennung-test.js, tools/erkennung-blind.js, 36 echte Rezeptseiten)
{
  const Z = s => { const i = K.parseIngredientLine(s); return [i.qty, i.unit, i.name].join("|"); };
  check("1.200 g sind 1200 Gramm", Z("1.200 g gehackte Tomaten") === "1200|g|Gehackte Tomaten" && Z("1.250 kg Mehl") === "1.25|kg|Mehl" && Z("1.5 l Milch") === "1.5|l|Milch", [Z("1.200 g gehackte Tomaten"), Z("1.250 kg Mehl")]);
  // Aufbau wie viele Rezeptseiten: Rezeptdaten ohne Zutaten, Menge und Zutat in eigenen Kästchen, darunter andere Artikel
  const seite = '<html><head><script type="application/ld+json">{"@type":"Recipe","name":"Linsen-Pfanne","recipeYield":"3 Portions","totalTime":"PT35M"}</script></head><body><header><nav>Menü</nav></header><h1>Linsen-Pfanne</h1><p>Drucken</p><h2>Zutaten</h2><div><button>-</button><span>3</span> <span>Portionen</span><button>+</button></div><ul>' + [["250 g", "rote Linsen"], ["2 Zehe(n)", "Knoblauch"], ["1.200 g", "Tomaten"], ["", "Salz, Pfeffer"], ["100 g", "geriebener Käse, z.B. Gouda, Emmentaler oder Bergkäse"]].map(x => "<li><div>" + x[0] + "</div><div>" + x[1] + "</div></li>").join("") + "</ul><h3>Zubereitung:</h3><ol><li>Knoblauch hacken und anbraten.</li><li>Linsen und Tomaten zugeben und 20 Minuten kochen.</li><li>Schmecken Sie alles mit Salz und Pfeffer ab.</li><li>Tipp: Dazu passt Brot.</li></ol><h3>Neue Gesetze 2027</h3><p>Die Reform wurde verabschiedet und soll am 1. Januar in Kraft treten.</p><a>Weiterlesen</a></body></html>";
  const b = K.analyse({ caption: "", blogHtml: seite, blogUrl: "https://beispiel.de/rezepte/linsenpfanne-1234" }).recipe, m = b.ingredients.map(i => [i.qty, i.unit, i.name].join(" "));
  check("Blog ohne Zutaten in den Rezeptdaten: sichtbare Liste lesen", b.title === "Linsen-Pfanne" && b.servings === 3 && b.timeTotal === 35 && m.includes("250 g Rote Linsen") && m.includes("2 Zehe Knoblauch") && m.includes("1200 g Tomaten") && m.includes("100 g Geriebener Käse"), [b.title, b.servings, b.timeTotal, m]);
  check("Blog: nur die drei Schritte, Tipp zu den Tipps, kein Rest der Webseite", b.steps.length === 3 && /^Schmecken Sie/.test(b.steps[2]) && JSON.stringify(b.tipps) === '["Dazu passt Brot."]', [b.steps, b.tipps]);
  const nurText = K.analyse({ caption: "", commentText: "Beschwerde einreichen\nLinsen-Pfanne\nZutaten\n- 3 Portionen +\n250 g\nrote Linsen\n1\nZwiebel\nZubereitung:\nLinsen 20 Minuten kochen.\nZwiebel braten und dazugeben.\nNeue Gesetze\nDie Reform soll am 1. Januar in Kraft treten.\nWeiterlesen", blogUrl: "https://beispiel.de/rezepte/linsenpfanne-1234" }).recipe;
  check("Blog nur als Text: Name aus der Adresse, Menge in eigener Zeile", nurText.title === "Linsen-Pfanne" && nurText.steps.length === 2 && nurText.ingredients[0].qty === 250 && nurText.servings === 3, [nurText.title, nurText.steps, nurText.servings]);
  check("„Teile den Teig“ ist kein „Teile das Video“", !K.fremderSatz("Teile den Teig in 8 Stücke.") && K.fremderSatz("Teile das Video mit deiner Freundin."));
  const rede = K.analyse({ caption: "", transcript: "Heute gibt's bei uns ein schnelles Ofengemüse mit Feta. Ihr nehmt 600 Gramm Kartoffeln und schneidet sie in Spalten. Dann drei Esslöffel Olivenöl drüber, Salz und Pfeffer. Das mischt ihr und dann ab in den Ofen für 35 Minuten. Mein Mann liebt es! Schreibt mir mal in die Kommentare." }).recipe;
  check("Freie Rede: Titel, Zutaten, Schritte ohne Drumherum", rede.title === "Ofengemüse mit Feta" && rede.ingredients.length >= 4 && rede.steps.some(x => /ab in den Ofen/.test(x)) && !rede.steps.some(x => /Mann|Kommentar/.test(x)), [rede.title, rede.steps]);
  const nl = K.analyse({ caption: "Linzensoep\n\nIngrediënten:\n250 g rode linzen\n1 ui\n\nBereiding:\n1. Snijd de ui in blokjes.\n2. Voeg de linzen toe en roer goed.\n3. Volg mij voor meer recepten." }).recipe;
  check("Niederländisch: Schritte bleiben, Werbung geht", nl.steps.length === 2 && nl.ingredients.length === 2, nl.steps);
  const redeT = "Heute gibt's bei uns einen schnellen Kichererbsen-Salat. Ihr braucht eine Dose Kichererbsen, eine Gurke, 200 Gramm Feta. Die Kichererbsen abgießen. Die Gurke würfeln.";
  const wt = ["So einfach und so gut\nFolge mir für mehr!\nAnzeige: Mit dem Code KOCH10 sparst du 10 Prozent.", "Das MUSST du probieren!!\nWerbung | Rabattcode LENA15\nLink in der Bio", "Mein Lieblingsessen im Winter\nUse code SAVE20 for 20% off"].map(c => K.analyse({ caption: c, transcript: redeT }).recipe.title);
  check("Rabattcode und „Link in der Bio“ werden nie der Titel", wt.every(t => t === "Kichererbsen-Salat"), wt);
  check("Niederländisch über Englisch: Nudeln und Titel", K.nachUebersetzung("Cook the tagliatelle until tender.", "Die Tagliatelle kochen bis zart.") === "Die Tagliatelle bissfest kochen." && K.translateTitle("Linzensoep") === "Linsensuppe" && K.nachUebersetzung("Cook the potatoes until tender.", "Die Kartoffeln kochen, bis sie weich sind.") === "Die Kartoffeln kochen, bis sie weich sind.", [K.nachUebersetzung("Cook the tagliatelle until tender.", "Die Tagliatelle kochen bis zart."), K.translateTitle("Linzensoep")]);
  check("Übersetzung klingt nach Küche", K.nachUebersetzung("Fill the tortillas and squeeze over the lime.", "Die Tortillas füllen und über die Limette drücken.") === "Die Tortillas füllen und mit Limettensaft beträufeln." && /zusammengefallen/.test(K.nachUebersetzung("until wilted", "bis er zusammengebrochen ist")));
}
{ // Aufnahme 26.12.2026: Lob ist kein Schritt, „Rezept in meinem Video“ keine Notiz, Udon steckt in „Udon-Nudeln“
  const r = z => K.analyse({ caption: "Miso-Udon\n\nZutaten für 2 Portionen:\n200 g Seidentofu\n1 TL Chilicrisp (Rezept in meinem Video dazu)\n400 g vorgekochte Udon-Nudeln\n1 Gurke (fein gehobelt)\n\nZubereitung:\n1. Seidentofu pürieren.\n2. Udon zubereiten und mit der Soße vermengen.\n3. Mit Gurke toppen.\n\n" + z }).recipe;
  const a = r("Cremig, würzig, mit Umami ohne Ende und dem knusprigen Tofu on top."), b = r("Cremig pürieren und mit Tofu toppen.");
  check("Lob ist kein Kochschritt", a.steps.length === 3 && b.steps.length === 4, [a.steps, b.steps]); check("Verweis aufs Video ist keine Notiz", !a.ingredients[1].note && /gehobelt/.test(a.ingredients[3].note), a.ingredients.map(i => i.note)); check("Udon im Schritt meint die Udon-Nudeln", !a.logik.ohneSchritt.some(x => /Udon/.test(x)), a.logik.ohneSchritt);
}
{ // 26.12.2026: „Naturtofu braten“ zeigt nicht auch den Seidentofu
  const h = (z, st) => { const r = K.analyse({ caption: "Test\n\nZutaten für 2 Portionen:\n" + z.join("\n") + "\n\nZubereitung:\n" + st.map((x, i) => i + 1 + ". " + x).join("\n") }).recipe; return K.stepIngredients(r).map(l => l.map(n => r.ingredients[n].name).sort().join("+")); };
  const a = h(["200 g Seidentofu", "90 g Naturtofu", "1 Gurke"], ["Den Naturtofu knusprig braten.", "Seidentofu im Mixer pürieren.", "Mit Gurke toppen."]), b = h(["200 g Seidentofu", "90 g Tofu", "1 Gurke"], ["Den Tofu knusprig braten.", "Seidentofu im Mixer pürieren.", "Beide Tofu mit Gurke toppen."]), c = h(["2 Zwiebeln", "3 Frühlingszwiebeln", "200 g Reis"], ["Zwiebeln würfeln und anbraten.", "Reis kochen.", "Frühlingszwiebeln und Zwiebeln darüberstreuen."]);
  check("Ähnliche Zutaten nur, wenn sie gemeint sind", a[0] === "Naturtofu" && a[1] === "Seidentofu" && b[0] === "Tofu" && b[1] === "Seidentofu" && /Seidentofu/.test(b[2]) && c[0] === "Zwiebeln" && /Frühlingszwiebeln/.test(c[2]) && /\+Zwiebeln|^Zwiebeln/.test(c[2]), [a, b, c]);
}
{ // Einkaufsliste 27.12.2026: aufrunden, Einzahl/Mehrzahl, Knoblauch in Zehen, eine Zählregel
  const l = (...rez) => K.shoppingList(rez.map(([z, p], n) => ({ recipe: Object.assign({ title: "R" + n, servings: 2 }, { ingredients: z.map(x => K.parseIngredientLine(x)) }), servings: p || 2 })), {}, NW).map(x => x.text), hat = (n, da, soll) => check("Liste: " + n, soll.every(x => da.includes(x)), da);
  hat("nie weniger als gebraucht", l([["640 g Mehl", "520 ml Milch"]], [["400 g Mehl", "510 ml Milch"]]), ["1,1 kg Mehl", "1,1 l Milch"]);
  hat("genau aufgehende Mengen bleiben", l([["600 g Mehl", "0,1 kg Reis"]], [["400 g Mehl", "0,2 kg Reis"]]), ["1 kg Mehl", "300 g Reis"]);
  hat("Knoblauch in Zehen", l([["20 g Knoblauch"]]), ["ca. 5 Knoblauchzehen"]); hat("Knoblauch gemischt", l([["2 Zehen Knoblauch"]], [["1 Knoblauchzehe"]]), ["ca. 3 Knoblauchzehen"]);
  hat("Ganzes nur ganz", l([["1 Zwiebel", "1 Dose Kichererbsen", "2-3 Möhren"], 3]), ["2 Zwiebeln", "2 Dosen Kichererbsen", "3–5 Möhren"]); hat("Einzahl", l([["2 Tomaten", "2 Eier", "2 Dosen Mais"], 1]), ["1 Tomate", "1 Ei", "1 Dose Mais"]);
  check("Einzahl und Mehrzahl", [["Rote Zwiebel", "Rote Zwiebeln"], ["Ei", "Eier"], ["Apfel", "Äpfel"], ["Blumenkohl", "Blumenkohl"], ["Schinken", "Schinken"], ["Walnuss", "Walnüsse"], ["Paprika", "Paprika"], ["Knoblauchzehe", "Knoblauchzehen"]].every(([a, b]) => K.nameZahl(a, 2) === b && K.nameZahl(b, 1) === a && K.nameZahl(b, 2) === b && K.nameZahl(a, 1) === a), ["Ei", "Apfel", "Schinken"].map(x => K.nameZahl(x, 2)));
  check("Optionales zählt nicht, Doppeltes einmal", l([["200 g Mehl", "1 Bund Petersilie (optional)", "2 EL Butter", "20 g Butter"]]).length === 2);
}
{ // Prüfrunde 2 (27.12.2026)
  const A = c => K.analyse({ caption: c }).recipe, Z = r => r.ingredients.map(i => [i.qty, i.unit, i.name].filter(x => x != null && x !== "").join(" "));
  let r = A("Spinatnudeln\n\nZutaten:\n300 g Nudeln\n200 g Spinat\n\nZubereitung:\n1. Nudeln kochen.\n2. Spinat in Butter dünsten und unterheben.");
  check("Butter nur im Schritt: nicht vegan", !r.diet.includes("vegan") && !r.labels.some(l => l.label === "vegan"), r.diet);
  r = A("Testpfanne\n\nZutaten:\n300 g Reis\n100 g Quorxi\n\nZubereitung:\n1. Reis kochen.\n2. Quorxi anbraten.");
  check("Unbekannte Zutat: kein vegan, kein glutenfrei, Name gemerkt", !r.diet.length && /Quorxi/i.test((r.dietUnsicher || []).join()) && !r.labels.some(l => /vegan|vegetarisch|glutenfrei|laktosefrei/.test(l.label)), [r.diet, r.dietUnsicher]);
  r = A("Asiapfanne\n\nZutaten:\n400 g Hähnchen in Sojasauce\n200 g Reis\n\nZubereitung:\n1. Hähnchen anbraten.\n2. Reis kochen."); check("Pflanzenwort macht Fleisch nicht vegan", r.diet.includes("mit Fleisch"), r.diet);
  r = A("Müsli\n\nZutaten:\n50 g Haferflocken\nje 1 EL Chiasamen und Leinsamen\n1 TL je Zimt, Kardamom und Ingwer\n\nZubereitung:\n1. Alles verrühren.");
  check("„je … und …“ wird geteilt", r.ingredients.length === 6 && Z(r).includes("1 EL Leinsamen") && Z(r).includes("1 TL Kardamom"), Z(r));
  r = A("Linsen-Bolognese\n200 g rote Linsen, 1 Zwiebel, 2 Karotten, 400 g passierte Tomaten, 1 EL Tomatenmark, 250 g Spaghetti\nZwiebel und Karotten fein würfeln und anbraten. Tomatenmark, Linsen und Tomaten zugeben, 15 Min köcheln lassen. Mit Spaghetti servieren.");
  check("Kommaliste ohne Überschrift", r.ingredients.length === 6 && r.steps.length === 3, [Z(r), r.steps]);
  r = A("Lemon Orzo\n\nIngredients:\n250 g orzo\n100 g peas\n\nInstructions:\nCook the orzo in salted water for 8 minutes Add the peas for the last two minutes Drain and return to the pan Stir in the lemon juice"); check("Englische Befehle ohne Punkte getrennt", r.steps.length === 4, r.steps);
  r = A("Lemon soup\n\n3 lemons\n1 onion\n750 ml vegetable broth\n\nStep 1: Roast the onion at 220C for 30 minutes.\nStep 2: Add the broth and simmer.\nStep 3: Blend until smooth."); check("„Step 1:“ ohne Überschriften", r.steps.length === 3, r.steps);
  r = A("Ofenmöhren\n\nZUTATEN\n500 g Möhren\n1 EL Honig\n\nZUBEREITUNG\n1 Ofen auf 200 Grad vorheizen\n2 Möhren putzen und auf ein Blech legen\n3 Alles 25 Minuten backen"); check("Nummern ohne Punkt sind keine Mengen", r.steps[0] === "Ofen auf 200 Grad vorheizen" && r.steps.length === 3, r.steps);
  r = A("Knusprige Bohnen 🤤 1 Dose weiße Bohnen abgießen und trocken tupfen. Mit 1 EL Olivenöl und 1 TL Salz mischen. Bei 200 Grad 30 Minuten rösten."); check("Rezept in drei Sätzen", r.ingredients.length === 3 && r.steps.length === 3, [Z(r), r.steps]);
  r = K.analyse({ transcript: "Moin zusammen, wir kochen heute eine Bohnensuppe. Ihr braucht sechshundert Gramm Rindfleisch, drei Zwiebeln und einen Liter Brühe. Das Fleisch anbraten. Mit Brühe ablöschen und eine Stunde köcheln lassen." }).recipe;
  check("Gesprochen: Rindfleisch bleibt drin, das Gericht ist keine Zutat", Z(r).join() === "600 g Rindfleisch,3 Zwiebeln,1 l Brühe" && r.diet.includes("mit Fleisch"), [Z(r), r.diet]);
  check("Rindfleisch steht bei Fleisch & Fisch", ["Rindfleisch", "Tafelspitz", "Kaninchen"].every(n => K.parseIngredientLine("500 g " + n).aisle === "Fleisch & Fisch"));
  r = A("Bruschetta\n\nIngredienti\n4 fette di pane toscano\n3 pomodori maturi\n1 spicchio d'aglio\n\nPreparazione\nTosta il pane.\nCondisci i pomodori."); check("Italienisch: Beiwort hinten stört nicht", Z(r)[0].includes("Brot") && r.allergens.includes("Gluten"), [Z(r), r.allergens]);
}
{ const T = t => K.analyse({ caption: t + "\nZutaten:\n400 g Möhren\n1 Zwiebel\n50 g Butter\nZubereitung\n1. Alles 15 Minuten kochen." }).recipe.title;
  ["Lasagne 2.0", "Pasta Nr. 5", "5-Minuten-Nudeln", "3 Käse Pizza", "Chili 2023"].forEach(t => check("Titel mit Zahl bleibt: " + t, T(t) === t, T(t)));
  ["Tag 5", "200 g Nudeln", "Für 4 Personen", "30 Minuten", "Rezept 12"].forEach(t => check("Keine Titelzeile: " + t, T(t) !== t, T(t))); }
{ // Packung, Netz, Flasche, Pfund (27.12.2026)
  const g = z => K.zutatGramm(K.parseIngredientLine(z), NW);
  [["1 Packung Reis", 1000], ["1 Packung Gnocchi", 500], ["1 Beutel Reis", 125], ["1 Packung Spaghetti", 500], ["1 Packung Kirschtomaten", 250], ["1 Packung Linsen (250 g)", 250], ["1 Packung Tofu", 200], ["1 Netz Zwiebeln", 1000], ["2 Flaschen Passata", 1050], ["1 Pfund Hackfleisch", 500], ["ein halbes Pfund Butter", 250],
    ["1 Päckchen Backpulver", 15], ["1 Pck. Vanillezucker", 8], ["1 Packung Vanillezucker", 8], ["1 Päckchen Hefe", 42], ["1 Päckchen Puderzucker", 15], ["1 Päckchen Sahnesteif", 15]].forEach(([z, soll]) => check("Gewicht: " + z, g(z) === soll, g(z)));
  const n = K.parseIngredientLine("1 Netz Zwiebeln"), f = K.parseIngredientLine("2 Flaschen Passata"), p = K.parseIngredientLine("1 Pfund Hackfleisch");
  check("Netz, Flasche und Pfund sind Mengen", n.unit === "Netz" && n.key === "zwiebel" && f.unit === "Flasche" && f.qty === 2 && p.unit === "g" && p.name === "Hackfleisch" && !K.notizZeigen(p) && K.parseIngredientLine("3 Flaschentomaten").name === "Flaschentomaten", [n, f, p]);
  check("Selbst eingetragenes Packungsgewicht geht vor", K.berechneNaehrwerte({ servings: 1, ingredients: [K.parseIngredientLine("1 Packung Reis")], steps: [] }, NW, null, { zuordnungen: { reis: { art: "eigen", stk: 250, n: { kcal: 100 } } } }).values.kcal === 250);
}
{ // Prüfrunde 3 (27.12.2026): mögliche Allergene, Tipps, Titel, Zeit
  const A = (z, s, t) => K.analyse({ caption: (t || "Test") + "\n\nZutaten:\n200 g Reis\n2 Möhren\n1 Zwiebel\n" + z + "\n\nZubereitung:\n" + (s || "1. Alles kochen.") }).recipe, frei = r => r.labels.map(l => l.label).filter(l => /^(glutenfrei|laktosefrei)$/.test(l));
  ["1 Packung Vanillepudding", "200 g Schokoladenpudding", "4 Frikadellen", "200 g Bratwurst", "200 g Leberkäse", "1 Cordon bleu", "2 EL Remoulade", "200 g Eis", "1 Packung Soßenpulver", "200 g Fleischsalat", "200 g Köttbullar", "200 g Kekse", "1 Backmischung"].forEach(z => { const r = A(z); check("Weder glutenfrei noch laktosefrei behauptet: " + z, !frei(r).length, [frei(r), r.allergens, r.allergensMoeglich]); });
  check("Vegane Nuggets: nicht glutenfrei", !frei(A("200 g vegane Nuggets")).length); check("Möglich ist nicht sicher: kein festes Allergen", !A("200 g Bratwurst").allergens.length);
  let r = A("200 g Rinderhackfleisch"); check("Eindeutiges bleibt glutenfrei und laktosefrei", frei(r).length === 2 && !r.allergensMoeglich, frei(r));
  ["100 g Tigernüsse", "50 g Erdmandeln", "2 EL Erdmandelmehl"].forEach(z => { r = A(z); check("Keine Schalenfrucht: " + z, !r.allergens.includes("Schalenfrüchte") && r.diet.includes("vegan"), r.allergens); }); check("Mandeln bleiben Schalenfrüchte", A("50 g Mandeln").allergens.includes("Schalenfrüchte") && A("50 g Paranüsse").allergens.includes("Schalenfrüchte"));
  r = A("1 Rehrücken-Schokolade"); check("Rehrücken-Schokolade ist kein Fleisch", !r.diet.includes("mit Fleisch") && !r.diet.includes("vegan") && A("400 g Rehrücken").diet.includes("mit Fleisch"), r.diet);
  check("Eis ist kein Ei", K.parseIngredientLine("200 g Eis").name === "Eis" && K.parseIngredientLine("2 eieren").name === "Eier", K.parseIngredientLine("200 g Eis"));
  r = A("300 g Lachs", "", "*Werbung* Ofenlachs mit Senf & Honig"); check("„*Werbung*“ vor dem Titel", r.title === "Ofenlachs mit Senf & Honig", r.title);
  r = A("200 g Linsen", "1. Linsen 15 Minuten kochen.", "Linsenpfanne\n4 Portionen, 25 Minuten"); check("„4 Portionen, 25 Minuten“", r.servings === 4 && r.timeTotal === 25 && !r.timeEstimated, [r.servings, r.timeTotal]);
  const S = "1. Zwiebel anbraten.\n2. Linsen 15 Minuten kochen.";
  [" Tipp: Mit Zitrone abschmecken.", "\nProfi-Tipp: Linsen über Nacht einweichen.", "\nTipp – Linsen über Nacht einweichen.", "\n(Tipp: Linsen über Nacht einweichen.)", "\n\nTipp:\nLinsen über Nacht einweichen.\nReste einfrieren.", "\n\nTipps\n- Du kannst auch rote Linsen nehmen\n- Reste halten 3 Tage"].forEach(t => { r = A("200 g Linsen", S + t); check("Tipp ist kein Schritt: " + t.trim().slice(0, 25), r.steps.length === 2 && r.steps[1] === "Linsen 15 Minuten kochen." && (r.tipps || []).length > 0, [r.steps, r.tipps]); });
}
{ // „glutenfrei“ im Text nimmt die Warnung bei Weizen nie weg (27.12.2026)
  const B = "\n\nZutaten\n250 g Weizenmehl\n100 g Butter\n2 Eier\n\nZubereitung\n1. Alles verkneten.\n2. 30 Minuten backen.", g = x => { const r = K.analyse({ caption: x }).recipe; return [r.allergens.includes("Gluten"), r.labels.some(l => l.label === "glutenfrei")].join(); };
  check("Gluten: Tipp, Hashtag, Verneinung und falscher Titel lassen die Warnung stehen", ["Mürbeteig" + B + "\n\nTipp: Mit Buchweizenmehl wird das Rezept glutenfrei.", "Mürbeteig" + B + "\n\nLeider nicht glutenfrei.", "Glutenfreier Kuchen" + B, "Mürbeteig" + B + "\n\n#glutenfrei"].every(x => g(x) === "true,false"));
  check("Gluten: „Glutenfreie Pasta“ mit Nudeln und glutenfreies Mehl warnen nicht", g("Glutenfreie Pasta\n\nZutaten\n250 g Nudeln\n200 g Tomaten\n1 Zwiebel\n\nZubereitung\n1. Nudeln kochen.\n2. Mit Tomaten braten.").startsWith("false") && g("Pfannkuchen\n\nZutaten\n250 g glutenfreies Mehl\n2 Eier\n300 ml Milch\n\nZubereitung\n1. Verrühren.\n2. Braten.").startsWith("false"));
}
console.log(`\n${pass} bestanden, ${fail} fehlgeschlagen`);
process.exit(fail ? 1 : 0);
