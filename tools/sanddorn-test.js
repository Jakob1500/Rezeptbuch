// Der Sanddorn wächst mit der Zeit (Jakob 25.12.2026): am Anfang eine Beere, nie kleiner, am Ende voll. node tools/sanddorn-test.js
const fs = require("fs"), path = require("path"), t = fs.readFileSync(path.join(__dirname, "../app/index.template.html"), "utf8");
const code = t.slice(t.indexOf("  var DORN = ["), t.indexOf("  function memeHtml(m, st) {")); let ok = 0, bad = 0;
const check = (n, c, i) => { if (c) ok++; else { bad++; console.log("✗ " + n, i === undefined ? "" : i); } };
const bild = meta => { const S = { meta }; const h = new Function("S", "save", code + ";return sanddornBild()")(S, () => {}); return { h, beeren: (h.match(/<circle/g) || []).length, blaetter: (h.match(/class="b[12]"/g) || []).length, meta }; };
const nach = tage => bild({ dornSeit: Date.now() - tage * 864e5 });
const a = bild({}); check("Anfang: genau eine Beere, kein Blatt", a.beeren === 1 && a.blaetter === 0, a); check("Startdatum gemerkt", a.meta.dornSeit > 0 && a.meta.dornStufe === 1);
let v = 0, stufen = new Set(), schrumpft = false; for (let d = 0; d < 400; d++) { const b = nach(d), n = b.beeren + b.blaetter; if (n < v) schrumpft = true; v = n; stufen.add(n); if (/NaN|undefined/.test(b.h)) check("Bild gültig Tag " + d, false); }
check("Wächst nur, schrumpft nie", !schrumpft); check("Jede Stufe kommt vor", stufen.size === 24, stufen.size); check("Voll ausgewachsen", /Voll ausgewachsen/.test(nach(400).h));
check("Uhr zurückgestellt: bleibt so groß", bild({ dornSeit: Date.now() + 9 * 864e5, dornStufe: 7 }).meta.dornStufe === 7);
check("Kein Beerengesicht mehr", !/beereSvg|Impact.*MEMES/.test(t)); check("Wird mitgesichert", /"dornSeit", "dornStufe"/.test(t));
console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
