  // ------------------------------------------------------------------ Symbole (eigene, schlichte Linien)
  var I = {
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    bag: '<path d="M5 8h14l-1.2 12.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    jar: '<path d="M7 4h10v3H7z"/><path d="M6.5 7h11a1.5 1.5 0 0 1 1.5 1.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8.5A1.5 1.5 0 0 1 6.5 7z"/><path d="M8.5 12.5h7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    bild: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8 8.5"/>',
    share: '<path d="M12 3v12"/><path d="M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
    tap: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L4 15a1.5 1.5 0 0 1 2.5-1.6L9 16"/>',
    person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 9.5z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3z"/>',
    scale: '<path d="M12 4v16M5 8h14M7 8l-3 6a3 3 0 0 0 6 0zM17 8l-3 6a3 3 0 0 0 6 0z"/>',
    flame: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-1.5-2-1.5-3C7 10 6 12.5 6 15a6 6 0 0 0 6 6z"/>',
    schloss: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    history: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v4h4"/><path d="M12 8v4l3 2"/>',
    neu: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    // Gerichte (ergänzen das Kategorie-Symbol, überschneiden sich nicht damit)
    d_pasta: '<path d="M4 12h16"/><path d="M5 12a7 7 0 0 0 14 0"/><path d="M8 12c0-3 1-5 2-7M12 12c0-3 0-5 1-8M16 12c0-3-1-5-2-7"/>',
    d_pizza: '<path d="M12 3L3 19h18z"/><circle cx="10" cy="14" r="1"/><circle cx="14" cy="15" r="1"/><circle cx="12" cy="10" r="1"/>',
    d_burger: '<path d="M4 11a8 6 0 0 1 16 0z"/><path d="M4 14h16"/><path d="M5 17h14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/>',
    d_wrap: '<path d="M3 15a9 9 0 0 1 18 0z"/><path d="M7 15c1-3 3-5 5-5M12 15c1-2 2-3 4-3"/>',
    d_pfanne: '<circle cx="10" cy="13" r="6"/><path d="M16 13h6"/>',
    d_brot: '<path d="M5 10a4 4 0 0 1 2-7h10a4 4 0 0 1 2 7v10H5z"/><path d="M9 13l2 2M13 11l2 2"/>',
    d_kuchen: '<path d="M3 20h18L12 6z"/><path d="M6 15h12"/>',
    d_muffin: '<path d="M6 12h12l-1.5 8h-9z"/><path d="M5 12a7 5 0 0 1 14 0"/><path d="M12 4v3"/>',
    d_keks: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="10" r="1"/><circle cx="14" cy="9" r="1"/><circle cx="13" cy="14" r="1"/><circle cx="9" cy="15" r="1"/>',
    d_tofu: '<path d="M4 9l8-4 8 4v8l-8 4-8-4z"/><path d="M4 9l8 4 8-4M12 13v8"/>',
    d_ei: '<path d="M12 3c3.5 0 6 5.5 6 10a6 6 0 0 1-12 0c0-4.5 2.5-10 6-10z"/>',
    d_pancake: '<ellipse cx="12" cy="8" rx="8" ry="2.5"/><path d="M4 8v3c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5V8M4 13v3c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-3"/>',
    d_fisch: '<path d="M3 12c3-4 8-5 12-2l5-3v10l-5-3c-4 3-9 2-12-2z"/><circle cx="8" cy="11" r="0.8"/>',
    d_kartoffel: '<path d="M6 8c2-4 10-4 12 0 2 4 0 10-6 10S4 12 6 8z"/><path d="M9 10h.01M14 9h.01M12 14h.01"/>',
    d_bohnen: '<path d="M7 6c3 0 4 3 2 5s-5 1-5-1 1-4 3-4zM17 6c-3 0-4 3-2 5s5 1 5-1-1-4-3-4zM12 13c3 0 4 3 2 5s-5 1-5-1 1-4 3-4z"/>',
    d_gemuese: '<path d="M14 10L5 21l11-9z"/><path d="M14 10c1-3 3-5 6-6M16 12c2-1 4-1 5 1M14 10c0-2 0-4-2-5"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
    play: '<path d="M8 5l11 7-11 7z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    laut: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    mikro: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
    griff: '<path d="M5 9h14M5 15h14"/>',
    hoch: '<path d="M6 14.5l6-6 6 6"/>',
    runter: '<path d="M6 9.5l6 6 6-6"/>',
    lang: '<path d="M4 6h9M8.5 4v2c0 4-2 7-4.5 8.5M6 10c1.5 2 3.5 3.5 6 4"/><path d="M13 20l4-9 4 9M14.5 17h5"/>',
    g_haupt: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 10h20M9 7c0-1.2 1.2-1.2 1.2-2.4M14 7c0-1.2 1.2-1.2 1.2-2.4"/>',
    g_frueh: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M8.5 4v2.5M12.5 4v2.5"/>',
    g_salat: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 11c0-3 2-5 5-6M13.5 11c0-2 1-4 4-5"/>',
    g_suppe: '<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M9 4.5c-1 1 1 2 0 3.2M13 4.5c-1 1 1 2 0 3.2"/>',
    g_backen: '<path d="M4 20h16v-8H4z"/><path d="M4 12c0-3 4-5 8-5s8 2 8 5M12 7V4"/>',
    g_dessert: '<path d="M7.5 11a4.5 4.5 0 1 1 9 0z"/><path d="M7.5 11L12 21l4.5-10"/>',
    g_snack: '<circle cx="9" cy="10" r="4"/><circle cx="15" cy="15" r="4"/>',
    g_getraenk: '<path d="M6 3h12l-1.5 17a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z"/><path d="M6.6 9h10.8"/>',
    g_sauce: '<path d="M9 3h6v3l2.5 3.5V19a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V9.5L9 6z"/><path d="M6.5 13h11"/>',
    g_beilage: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>'
  };
  var GANG_ICON = { "Hauptgericht": "g_haupt", "Frühstück": "g_frueh", "Salat & Bowl": "g_salat", "Suppe & Eintopf": "g_suppe", "Backen": "g_backen",
    "Dessert": "g_dessert", "Snack": "g_snack", "Getränk": "g_getraenk", "Sauce & Dip": "g_sauce", "Beilage": "g_beilage" };
  // Gericht am Titel erkennen (Symbol zusätzlich zur Kategorie; die Kategorie bleibt das Hauptsymbol)
  var GERICHT_ICON = [
    ["d_pizza", /pizza|flammkuchen/], ["d_burger", /burger|sandwich|toast\b/], ["d_wrap", /wrap|taco|burrito|quesadilla|tortilla|döner|kebab|shawarma|enchilada/],
    ["d_pasta", /pasta|nudel|spaghetti|penne|lasagne|orzo|gnocchi|ramen|udon|noodle|tagliatelle|linguine|risotto|mac and/], ["d_pfanne", /curry|wok|pfanne|stir.?fry|dal\b|dhal|chili|gulasch|massaman|korma|masala/],
    ["d_pancake", /pancake|pfannkuchen|waffel|crêpe|crepe/], ["d_muffin", /muffin|cupcake/], ["d_keks", /cookie|keks|plätzchen|riegel/], ["d_kuchen", /kuchen|torte|cheesecake|tarte|brownie|strudel|cake|pie\b/],
    ["d_brot", /brot|brötchen|focaccia|bagel|zopf|bread|baguette/], ["d_ei", /\bei\b|eier|omelett|rührei|frittata|shakshuka|quiche/], ["d_fisch", /fisch|lachs|thunfisch|garnele|shrimp|sushi|forelle/],
    ["d_tofu", /tofu|tempeh|seitan/], ["d_kartoffel", /kartoffel|pommes|wedges|gratin|rösti/], ["d_bohnen", /linsen|kichererbse|bohnen|hummus|falafel|erbsen/],
    ["d_gemuese", /gemüse|brokkoli|blumenkohl|zucchini|aubergine|kürbis|möhre|karotte|paprika/]];
  function gerichtIcon(e) {
    var t = (titleOf(e) + " " + (e.recipe.titleOriginal || "")).toLowerCase();
    for (var k = 0; k < GERICHT_ICON.length; k++) if (GERICHT_ICON[k][1].test(t)) return GERICHT_ICON[k][0];
    return "";
  }
  // Beispielbilder für Rezepte ohne eigenes Foto (Jakob 24.12.2026, KI-Bilder aus Canva): nur wenn die Art des Gerichts passt, sonst bleibt das Symbol
  function beispielBild(e) {
    if (!e || !e.recipe || (S.prefs.ohneFoto || "bild") !== "bild" || (S.fotos && S.fotos[e.id])) return "";
    var t = (titleOf(e) + " " + (e.recipe.titleOriginal || "")).toLowerCase(), g = e.recipe.category, d = gerichtIcon(e);
    if (g === "Suppe & Eintopf") return "suppe";
    if (g === "Getränk") return "getraenk";
    if (/hummus/.test(t)) return "dip";
    if (d === "d_pancake") return "pancakes";
    if (d === "d_keks") return "snack";
    if (d === "d_kuchen" || d === "d_muffin") return "kuchen";
    if (d === "d_brot") return "brot";
    if (g === "Frühstück") return /porridge|oat|hafer|müsli|granola|joghurt|bircher|bowl/.test(t) ? "fruehstueck" : "";
    if (g === "Dessert") return "dessert";
    if (d === "d_pizza") return "pizza";
    if (/burger/.test(t)) return "burger";
    if (g === "Salat & Bowl") return /salat|salad/.test(t) ? "salat" : "";
    if (g === "Sauce & Dip") return "dip";
    if (/lachs|fisch|thunfisch|garnele|shrimp|steak|schnitzel|gulasch|schwein|rind(?!e)|lamm|hähnchen|huhn|chicken|beef|pork/.test(t)) return ""; // kein pflanzliches Bild für Fleisch und Fisch
    if (d === "d_pasta") return /bolognese|spaghetti|ragu/.test(t) ? "bolognese" : /risotto|ramen|udon|lasagne|gnocchi/.test(t) ? "" : "pasta";
    if (d === "d_pfanne") return /curry|dal\b|dhal|massaman|korma|masala/.test(t) ? "curry" : /reis|rice|wok|stir/.test(t) ? "pfanne" : "";
    if (d === "d_kartoffel") return /gratin|püree|salat/.test(t) ? "" : "kartoffeln";
    if (d === "d_gemuese") return /ofen|blech|geröstet|roast|gebacken/.test(t) ? "ofengemuese" : "";
    if (d === "d_tofu") return /reis|rice|pfanne/.test(t) ? "pfanne" : "";
    return "";
  }
  function glyph(r, e) {
    var bb = beispielBild(e);
    if (bb) return '<span class="glyph foto beispiel" aria-hidden="true" style="background-image:url(bilder/' + bb + '.jpg)"></span>';
    if (e && S.fotos && S.fotos[e.id]) return '<span class="glyph foto" aria-hidden="true" style="background-image:url(' + S.fotos[e.id] + ')"></span>';
    if (e && S.prefs.ohneFoto === "farbe") return '<span class="glyph foto farbe" aria-hidden="true"></span>';
    var d = e ? gerichtIcon(e) : "";
    return '<span class="glyph" aria-hidden="true">' + ic(GANG_ICON[r.category] || "g_haupt") + (d ? '<span class="dish">' + ic(d) + '</span>' : '') + '</span>';
  }
  // Großes Bild eines Gerichts: eigenes Foto, sonst Beispielbild, sonst Farbfläche (mit oder ohne Symbol)
  function bildUrl(e) { var b = beispielBild(e); return S.fotos && S.fotos[e.id] ? S.fotos[e.id] : b ? "bilder/" + b + ".jpg" : ""; }
  function bildFlaeche(e) {
    var u = bildUrl(e);
    return '<span class="bildf" aria-hidden="true"' + (u ? ' style="background-image:url(' + u + ')"></span>' : '>' + (S.prefs.ohneFoto === "farbe" ? "" : ic(GANG_ICON[e.recipe.category] || "g_haupt")) + '</span>');
  }
  function ic(name, cls) { return '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[name] + '</svg>'; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var $ = function (sel, el) { return (el || document).querySelector(sel); };

