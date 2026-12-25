  // ------------------------------------------------------------------ Beispiele (selbst geschrieben, beim ersten Start)
  var EXAMPLES = [
    "Rote-Linsen-Dal mit Spinat\nFür 4 Portionen · 30 Minuten\nZutaten:\n250 g rote Linsen\n1 Zwiebel\n2 Knoblauchzehen\n1 Stück Ingwer (ca. 20 g)\n1 EL Currypulver\n1 TL Kurkuma\n400 ml Kokosmilch\n400 g gehackte Tomaten\n500 ml Gemüsebrühe\n150 g Babyspinat\n1 Limette\n2 EL Öl\nSalz\nZubereitung:\n1. Zwiebel, Knoblauch und Ingwer fein hacken und im Öl 5 Minuten anbraten.\n2. Currypulver und Kurkuma kurz mitrösten.\n3. Linsen, Kokosmilch, Tomaten und Brühe zugeben und 20 Minuten köcheln.\n4. Spinat unterrühren, mit Limettensaft und Salz abschmecken.",
    "Overnight Oats mit Himbeeren\nZutaten:\n50 g Haferflocken\n150 ml Haferdrink\n100 g Sojajoghurt\n1 EL Chiasamen\n80 g Himbeeren\n1 TL Ahornsirup\nZubereitung:\n1. Haferflocken, Haferdrink, Joghurt und Chiasamen verrühren.\n2. Über Nacht in den Kühlschrank stellen.\n3. Morgens mit Himbeeren und Ahornsirup servieren.",
    "Ofengemüse mit Feta\nFür 2 Portionen\nZutaten:\n400 g Kartoffeln\n1 rote Paprika\n1 Zucchini\n1 rote Zwiebel\n200 g Feta\n3 EL Olivenöl\n1 TL Paprikapulver\nSalz, Pfeffer\nZubereitung:\n1. Ofen auf 200 °C Umluft vorheizen.\n2. Gemüse würfeln, mit Öl und Gewürzen mischen und auf einem Blech 30 Minuten backen.\n3. Feta zerbröseln, darüber geben und weitere 5 Minuten backen.",
    "Lemon Garlic Pasta\nServes 2\nIngredients:\n200 g spaghetti\n1 lemon, zested and juiced\n3 tbsp olive oil\n3 cloves garlic, thinly sliced\n30 g parmesan\n1 handful fresh parsley\nInstructions:\n1. Cook the pasta in salted water, reserving 1 cup of pasta water.\n2. Gently fry the garlic in the olive oil for 2 minutes.\n3. Toss the pasta with garlic oil, lemon, parmesan and some pasta water until creamy.\n4. Finish with parsley and black pepper."
  ];
  function seedExamples() {
    if (S.meta.examples || Object.keys(S.recipes).length) return;
    EXAMPLES.forEach(function (c, n) {
      var res = A({ caption: c, url: "", account: "" });
      var r = res.recipe; r.source.url = ""; r.source.account = "";
      var out = addRecipe(res, { example: true, input: { caption: c } });
      if (S.recipes[out.id]) S.recipes[out.id].addedAt = Date.now() - n * 1000;
    });
    S.meta.examples = true; save("meta"); save("recipes");
  }

