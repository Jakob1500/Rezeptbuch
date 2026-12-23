#!/usr/bin/env node
// Ergänzt daten/naehrwerte.json um Zutaten, die im Zutaten-Test (24.12.2026) fehlten oder falsch zugeordnet wurden.
// Werte 1:1 aus daten/bls-suche.json (BLS 4.0, Max Rubner-Institut, CC BY 4.0). „~“ vor dem Code = nächstliegender Eintrag (Näherung).
// Zeile: Namen (Komma) | BLS-Code | Stück g | EL g | TL g | Dichte.  Aufruf: node tools/naehrwerte-ergaenzen.js
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const K = require("../kern/rezept-kern.js");
const datei = path.join(root, "daten/naehrwerte.json");
const nw = JSON.parse(fs.readFileSync(datei, "utf8")), B = JSON.parse(fs.readFileSync(path.join(root, "daten/bls-suche.json"), "utf8"));
const F = B.felder, C = {}; B.eintraege.forEach(e => { C[e[0]] = e; });
const Z = `
Schwarzwurzel|G650100|60
Gemischtes Gemüse|G090100
Suppengemüse,Wurzelgemüse,Suppengrün|G093100
Veganer Speck|~H861000||10
Sirup|~S152000||20|7|1.35
Hafermehl|~C133000||8|3
Kartoffelmehl|~C446000||10|3
Steckrübe|G611100|600
Petersilienwurzel|G670100|80
Topinambur|K430100|50
Pastinake|G640100|150
Birne|F130100|150
Pflaume|F220100|35
Trockenpflaume|F220400|8
Zwetschge|F223100|25
Kirsche,Süßkirsche|F211100|7
Sauerkirsche|F212100|6
Aprikose|F201100|45
Getrocknete Aprikosen|F201400|8
Kiwi|F514100|70
Weintraube,Traube|F310100|5
Honigmelone,Melone|F533100|800
Wassermelone|F535100|3000
Papaya|F517100|400
Rhabarber|F081100|100
Johannisbeere,Rote Johannisbeere|F321100
Schwarze Johannisbeere|F323100
Stachelbeere|F305100
Preiselbeere|F401100
Cranberry|~F401100
Brombeere|F303100
Holunderbeere|F406100
Quitte|F140100|250
Mandarine,Clementine|F606100|60
Grapefruit|F604100|250
Litschi|F515100|15
Maracuja,Passionsfrucht|F508100|20
Guave|F513100|90
Kaki|F507100|150
Kumquat|F613100|15
Sternfrucht|F553100|100
Physalis|F552100|5
Kochbanane|F545100|200
Getrocknete Feige|F505400|20
Maniok|K410100|400
Yamswurzel|K440100|400
Feldsalat|G104100
Endivie|G102100|300
Chicorée|G101100|150
Radicchio|G106100|200
Romanasalat|G107100|250
Sauerampfer|G263100
Fenchel|G430100|250
Okra|G530100|12
Artischocke|G410100|120
Bambussprosse|H610100
Mungbohnensprosse,Sojasprosse,Sprosse|H650100
Zuckerschote|G761100|4
Pfifferling|K713100|8
Shiitake,Shiitakepilz|K724100|15
Getrockneter Shiitake|K724400|3
Morchel|K703100|8
Schnittlauch|G081100|3|3|1
Bärlauch|~G081100|2|3|1
Meerrettich|G630100||15|5
Hirse|C332000||12|4
Amaranth|C335000||12|4
Haferkleie|C138000||8|3
Weizenkleie|~C138000||4|2
Roggen|C121000||12
Roggenmehl,Roggenvollkornmehl|~C121000||10|3
Dinkel|C236000||12
Grünkern|C311000||12|4
Freekeh|~C311000||12|4
Sojamehl|H764400||8|3
Wildreis|C353100||12
Hirseflocke|C333100||8
Pekannuss|H160100|4
Macadamianuss|H190100|3
Paranuss|H180100|4
Esskastanie|H230100|10
Mohn|H450100||9|3
Melasse|S152000||20|7|1.4
Granatapfelsirup,Zuckerrübensirup,Dattelsirup|~S152000||20|7|1.35
Marzipan|S420000
Marzipanrohmasse|S421000
Konfitüre,Marmelade|S132000||20|7
Apfelmus,Apfelmark|F921900||15|5
Buttermilch|M150000||15|5|1.03
Kefir|~M150000||15|5|1.03
Kondensmilch|M182500||15|5|1.05
Butterschmalz,Ghee|Q683000||12|4
Camembert|M602600|125
Brie|M601700
Ziegenkäse,Schafskäse|~M602600
Blauschimmelkäse,Gorgonzola|M5B1600
Emmentaler|M304600
Gruyère,Greyerzer|M305700
Appenzeller|M301700
Edamer|M401600
Tilsiter|M403600
Raclettekäse|M307700
Hüttenkäse|M711300||20|7
Lammfleisch,Lammkeule|~U817100
Hirschfleisch,Wildfleisch|V212100
Entenbrust,Ente|V464100|300
Gans|V474100
Bratwurst|W222600|100
Salami|W140000|5
Wiener Würstchen|W211200|50
Mettwurst|W151000
Chorizo|~W140000|5
Kabeljau|T204100|150
Forelle|T422100|200
Hering|T102100|120
Makrele|T107100|150
Scholle|T305100|150
Seelachs|T207100|150
Zander|T603100|150
Miesmuschel|T792100|5
Jakobsmuschel|T793100|20
Tintenfisch|T020100|100
Kürbiskernöl|Q250000||10|3.5|0.92
Walnussöl|Q310000||10|3.5|0.92
Erdnussöl|Q210000||10|3.5|0.92
Traubenkernöl|Q330000||10|3.5|0.92
Pflanzenöl,Neutrales Öl|~Q210000||10|3.5|0.92
Mungbohne|H770100||12
Sojabohne|G750400||12
Borlottibohne,Wachtelbohne|~H742902||15
Schälerbse,Spalterbse|G760400||12
Granatapfelsaft|~F311600||15|5|1.04
Apfelsaft|F110600||15|5|1.04
Traubensaft|F310600||15|5|1.05
Portwein|P431000||15|5|1.02
Sherry|P461000||15|5
Kokoswasser|H151000||15|5
Bier|P153000||15|5
Gelatine|R468000|2|9|3
Pumpernickel|B780500|45
Knäckebrot|B6A2100|10
Zwieback|D038000|10
Baguette|B781200|250
Croissant|D771600|60
Laugengebäck,Brezel|B723000|85
Seidentofu|H861100|400
Glasnudel|H030400
Eingelegte Gurke,Gewürzgurke,Essiggurke,Cornichon|G520802|40
Kapern|G012902|1|9|3
Wachtelei|E106100|10
Silberzwiebel|G488100|5
Teigtaschen|E470000|25
Kimchi|~G345902||15|5
Peperoni|G554100|15
Ramen-Nudeln,Udon-Nudeln,Soba-Nudeln,Eiernudeln|~E632000|80
Paneer|~M711300
Maismehl,Polenta,Maisgrieß|C346000||10|3
Reisdrink,Reismilch|C650000||15|5|1.03
Palmherz|G440100|30
Rosinenbrötchen|~B511000|60
Brötchen|B511000|50
`.trim().split("\n");
let neu = 0, ersetzt = [], fehlt = [];
for (const zeile of Z) {
  const [namen, codeRoh, stk, el, tl, d] = zeile.split("|"), naeh = /^~/.test(codeRoh), code = codeRoh.replace("~", ""), e = C[code];
  if (!e) { fehlt.push(zeile); continue; }
  for (const name of namen.split(",")) {
    const key = K.normName(name), n = {};
    for (let k = 3; k < F.length; k++) if (e[k] != null) n[F[k]] = e[k];
    const x = { bls: e[0], name: e[1], n };
    if (stk) x.stk = +stk; if (el) x.el = +el; if (tl) x.tl = +tl; if (d) x.dichte = +d; if (naeh) x.naeherung = name + " fehlt im BLS; Näherung über " + e[1];
    if (nw.zutaten[key]) { if (nw.zutaten[key].bls === x.bls) continue; if (key !== "seidentofu" && !nw.zutaten[key].plus) { ersetzt.push("bleibt: " + key + " = " + nw.zutaten[key].name); continue; } }
    x.plus = 1; nw.zutaten[key] = x; neu++;
  }
}
const sort = {}; Object.keys(nw.zutaten).forEach(k => { sort[k] = nw.zutaten[k]; }); nw.zutaten = sort;
fs.writeFileSync(datei, JSON.stringify(nw));
console.log(neu + " neu,", Object.keys(nw.zutaten).length + " gesamt", ersetzt, "fehlt:", fehlt);
