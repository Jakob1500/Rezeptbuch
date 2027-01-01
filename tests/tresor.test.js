// Verschlüsselte Sicherung: hin und zurück, falscher Code, veränderte und präparierte Dateien. node tests/tresor.test.js
const T = require("../kern/tresor-kern.js"); let bad = 0; const check = (n, c, i) => { if (!c) { bad++; console.log("✗ " + n, i === undefined ? "" : i); } else console.log("✓ " + n); };
(async () => {
  const c = T.codeNeu(), s = await T.anlegen(c), text = JSON.stringify({ app: "rezeptbuch", name: "Müllers Küche 🍲", gross: "äx".repeat(200000) }), d = await T.zu(text, s), l = T.lesen(d);
  check("Code: fünf Vierergruppen, jedes Mal anders", /^([0-9A-Z]{4}-){4}[0-9A-Z]{4}$/.test(c) && new Set(Array.from({ length: 200 }, T.codeNeu)).size === 200, c);
  check("Datei verrät nichts", !/Müller|Küche|rezeptbuch"/.test(d) && !d.includes(c) && !d.includes(T.codeRein(c)));
  check("Hin und zurück", await T.auf(l, s) === text); check("Zweimal sichern ergibt zwei verschiedene Dateien", await T.zu(text, s) !== d);
  const s2 = await T.anlegen(" " + c.toLowerCase().replace(/-/g, " ").replace(/0/g, "o").replace(/1/g, "l"), l.k.salz, l.k.runden); check("Zweites Gerät: klein getippt, o und l statt 0 und 1", await T.auf(l, s2) === text);
  const art = async f => { try { await f(); return "ging"; } catch (e) { return e.art || String(e); } };
  check("Falscher Code", await art(async () => T.auf(l, await T.anlegen(T.codeNeu(), l.k.salz, l.k.runden))) === "code");
  const m = Math.floor(l.daten.length / 2), zk = l.daten[m] === "A" ? "B" : "A"; check("Ein Zeichen verändert", await art(() => T.auf({ ...l, daten: l.daten.slice(0, m) + zk + l.daten.slice(m + 1) }, s)) === "code");
  check("Abgeschnitten", await art(() => T.auf({ ...l, daten: l.daten.slice(0, 4000) }, s)) === "code"); check("Kopf verändert", await art(() => T.auf({ ...l, kopf: l.kopf + " " }, s)) === "code");
  const mit = o => JSON.stringify({ app: "rezeptbuch-tresor", kopf: JSON.stringify({ ...l.k, ...o }), daten: l.daten });
  check("Präparierte Köpfe", [{ runden: 1 }, { runden: 1e12 }, { runden: "600000" }, { runden: 600000.5 }, { salz: "x" }, { iv: "" }, { v: 2 }].every(o => T.lesen(mit(o)) === null) && !!T.lesen(mit({})));
  check("Normale Sicherung und Unsinn sind kein Tresor", [text, "", "{}", '{"app":"rezeptbuch-tresor"}', null].every(x => T.lesen(x) === null));
  check("Schlüssel lässt sich nicht auslesen", s.haupt.extractable === false); check("Kurzes Passwort geht nicht", await art(() => T.anlegen("1234")) === "code");
  process.exit(bad ? 1 : 0);
})();
