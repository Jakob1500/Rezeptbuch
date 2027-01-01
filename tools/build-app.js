// Baut die App: eine HTML-Datei mit eingebettetem Kern und Nährwerttabelle.
//   docs/            -> GitHub Pages (vollständiges HTML, Manifest, Service Worker, Symbole, Suchliste)
//   <ausgabe>.html   -> Vorschau als Artefakt (ohne <html>-Gerüst)
// Aufruf: node tools/build-app.js [vorschau.html]
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const tpl = require("./vorlage.js")();
const kernQuelle = fs.readFileSync(path.join(root, "kern/rezept-kern.js"), "utf8");
const kern = kernSchlank(kernQuelle);
// Schlanker Kern für die App: Kommentare und Einrückung weg (Quelle bleibt lesbar). Danach Gegenprobe:
// Der schlanke Kern muss für alle echten Rezepte genau dasselbe Ergebnis liefern, sonst wird die Quelle genommen.
function kernSchlank(src) {
  let ts; try { ts = require("typescript"); } catch (e) { try { ts = require(require("child_process").execSync("npm root -g").toString().trim() + "/typescript"); } catch (e2) { console.log("Hinweis: typescript fehlt – Kern ungekürzt"); return src; } }
  const out = ts.transpileModule(src, { compilerOptions: { allowJs: true, removeComments: true, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.None } }).outputText
    .replace(/^"use strict";\n/, "").split("\n").map(l => l.replace(/^\s+/, "")).filter(Boolean).join("\n") + "\n";
  const tmp = path.join(require("os").tmpdir(), "kern-schlank-" + process.pid + ".js"); fs.writeFileSync(tmp, out);
  const A = require(path.join(root, "kern/rezept-kern.js")), B = require(tmp);
  const faelle = [];
  ["daten/ig-analyse.json", "daten/ig-analyse2.json"].forEach(f => { const p = path.join(root, f); if (fs.existsSync(p)) require(p).filter(x => x.recipe).forEach(x => faelle.push(x)); });
  faelle.push({ caption: "Linsensuppe\nZutaten\n200 g Linsen\n1 Zwiebel\nZubereitung\nZwiebel würfeln und anbraten.\nLinsen dazugeben und 20 Minuten kochen." });
  const sig = (K, x) => { const r = K.analyse({ caption: x.caption, url: x.url || "", account: x.account || "" }).recipe; delete r.analysedAt; delete r.parsedAt; delete r.createdAt; return JSON.stringify(r); };
  const abw = faelle.filter(x => sig(A, x) !== sig(B, x)).length;
  fs.unlinkSync(tmp);
  if (abw || A.VERSION !== B.VERSION) { console.log("Achtung: schlanker Kern weicht bei " + abw + " Rezepten ab – Quelle wird genommen"); return src; }
  console.log(`Kern: ${Math.round(src.length / 1024)} KB → ${Math.round(out.length / 1024)} KB (Gegenprobe ${faelle.length} Rezepte gleich)`);
  return out;
}
if (/<\/script/i.test(kern)) throw new Error("Kern enthält </script>");
const kleinerKern = (datei) => { const t = fs.readFileSync(path.join(root, "kern", datei), "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/^\/\*\*[\s\S]*?\*\//, "").replace(/\n\s*\n/g, "\n"); if (/<\/script/i.test(t)) throw new Error(datei + " enthält </script>"); return t; };
// Fremde Lebensmittelliste je Zyklusphase: Schalter steht in kern/zyklus-liste.js. Aus oder gelöscht = nichts davon kommt in die App
function zyklusListe() { const p = path.join(root, "kern/zyklus-liste.js"), an = process.env.ZYKLUS_LISTE !== "aus" && fs.existsSync(p) && /ZYKLUS-LISTE-SCHALTER: an\b/.test(fs.readFileSync(p, "utf8")); console.log("Zyklus-Liste: " + (an ? "an" : "aus")); return an ? kleinerKern("zyklus-liste.js") : "window.ZyklusListe = null;"; }
const bon = kleinerKern("bon-kern.js"), vorrat = ["vorrat-kern.js", "kochabzug-kern.js", "vorbereitung-kern.js", "wuerz-kern.js", "abgleich-kern.js"].map(kleinerKern).join("\n;"), stimme = kleinerKern("stimme-kern.js"), romanisch = kleinerKern("romanisch-kern.js"), laeden = kleinerKern("laeden-kern.js"), sparen = ["angebote-kern.js", "sparen-kern.js", "preise-kern.js", "shopseite-kern.js", "prospekt-kern.js", "prospekt-pdf-kern.js"].map(kleinerKern).join("\n;"), ausgewogen = ["teller-kern.js", "ausgewogen-kern.js", "zyklus-kern.js"].map(kleinerKern).concat(zyklusListe()).join("\n;"), kinder = kleinerKern("kinder-kern.js"), foto = ["foto-kern.js", "rezept-pdf-kern.js"].map(kleinerKern).join("\n;"), mahlzeit = ["nachricht-kern.js", "mahlzeit-kern.js", "vorratswoerter-kern.js", "vorratssatz-kern.js", "staende-kern.js", "tresor-kern.js"].map(kleinerKern).join("\n;");
const nw = fs.readFileSync(path.join(root, "daten/naehrwerte.json"), "utf8");
const zentral = fs.readFileSync(path.join(root, "daten/gelernt-zentral.json"), "utf8");
const body = tpl.replace("/*KERN*/", () => kern).replace("/*BON*/", () => bon).replace("/*VORRAT*/", () => vorrat).replace("/*STIMME*/", () => stimme).replace("/*ROMANISCH*/", () => romanisch).replace("/*LAEDEN*/", () => laeden).replace("/*SPAREN*/", () => sparen).replace("/*AUSGEWOGEN*/", () => ausgewogen).replace("/*KINDER*/", () => kinder).replace("/*FOTO*/", () => foto).replace("/*MAHLZEIT*/", () => mahlzeit).replace("/*NAEHRWERTE*/", () => nw).replace("/*ZENTRAL*/", () => zentral);

// Alle Dateien in app/js teilen sich einen Namensraum: Ein doppelter Funktionsname überschreibt still die ältere (28.12.2026, ladenMerken)
{ const n = {}, doppelt = []; fs.readdirSync(path.join(root, "app/js")).filter(f => f.endsWith(".js")).forEach(f => (fs.readFileSync(path.join(root, "app/js", f), "utf8").match(/^  (?:async )?function \w+/gm) || []).forEach(x => { const k = x.split(" ").pop(); if (n[k]) doppelt.push(k + " (" + n[k] + ", " + f + ")"); n[k] = f; })); if (doppelt.length) throw new Error("Doppelte Funktionen: " + doppelt.join("; ")); }
const docs = process.env.ZIEL_DOCS ? path.resolve(process.env.ZIEL_DOCS) : path.join(root, "docs"); // ZIEL_DOCS: nur für Tests
fs.mkdirSync(docs, { recursive: true });
const page = `<!doctype html>
<html lang="de" translate="no" spellcheck="false">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
${body.slice(0, body.indexOf("<style>"))}${body.slice(body.indexOf("<style>"), body.indexOf("</style>") + 8)}
</head>
<body>
${body.slice(body.indexOf("</style>") + 8)}
</body>
</html>
`;
fs.writeFileSync(path.join(docs, "index.html"), page);
fs.copyFileSync(path.join(root, "daten/bls-suche.json"), path.join(docs, "bls-suche.json"));
fs.copyFileSync(path.join(root, "daten/zutaten-welt.json"), path.join(docs, "zutaten-welt.json"));
fs.copyFileSync(path.join(root, "daten/kuechen-modell.json"), path.join(docs, "kuechen-modell.json"));
fs.copyFileSync(path.join(root, "daten/laeden-de.json"), path.join(docs, "laeden-de.json")); // Supermärkte für „Meine Läden“, lädt erst bei der Suche
fs.cpSync(path.join(root, "app/bilder"), path.join(docs, "bilder"), { recursive: true }); // Beispielbilder für Rezepte ohne Foto
fs.cpSync(path.join(root, "app/kueche"), path.join(docs, "kueche"), { recursive: true }); // 3D-Küche und Gerätebilder für den Rundgang (25.12.2026)
fs.cpSync(path.join(root, "app/video"), path.join(docs, "video"), { recursive: true }); // Video der Einführung (26.12.2026)
fs.cpSync(path.join(root, "app/schriften"), path.join(docs, "schriften"), { recursive: true }); // Schriften der App (OFL)
fs.cpSync(path.join(root, "app/sprache"), path.join(docs, "sprache"), { recursive: true }); // Spracherkennung (Whisper), geladen erst nach einem Ja
// pdf.js (Apache-2.0) für Rezepte aus PDF: eingefroren, die Prüfsumme muss stimmen. Geladen erst beim Auswählen einer PDF
{ const von = path.join(root, "app/pdf/6.5.438"); fs.readFileSync(path.join(von, "SHA256"), "utf8").trim().split("\n").forEach(z => { const [s, n] = z.split(/\s+/); if (require("crypto").createHash("sha256").update(fs.readFileSync(path.join(von, n))).digest("hex") !== s) throw new Error("pdf.js verändert: " + n); }); fs.cpSync(path.join(root, "app/pdf"), path.join(docs, "pdf"), { recursive: true }); fs.copyFileSync(path.join(root, "app/werk-schutz.js"), path.join(docs, "pdf/6.5.438/werk-schutz.js")); }
fs.mkdirSync(path.join(docs, "lesen"), { recursive: true }); fs.copyFileSync(path.join(root, "app/bon-leser.js"), path.join(docs, "lesen/bon-leser.js")); ["lesen", "sprache", "bergamot/worker"].forEach(o => fs.copyFileSync(path.join(root, "app/werk-schutz.js"), path.join(docs, o, "werk-schutz.js"))); // übrige Dateien in docs/lesen sind fest (Tesseract)
fs.writeFileSync(path.join(docs, "manifest.webmanifest"), JSON.stringify({
  name: "Kombüse – Rezepte aus Instagram", short_name: "Kombüse", lang: "de", start_url: "./", scope: "./", display: "standalone",
  background_color: "#F5F3EE", theme_color: "#F5F3EE",
  icons: [{ src: "logo-k-192.png", sizes: "192x192", type: "image/png" }, { src: "logo-k-512.png", sizes: "512x512", type: "image/png" },
          { src: "logo-k.svg", sizes: "any", type: "image/svg+xml" }]
}, null, 1));
const ver = require(path.join(root, "kern/rezept-kern.js")).VERSION + "-" + Date.now().toString(36);
// Große Daten (Übersetzer, BLS-Suche) in einem eigenen Speicher, der nur wechselt, wenn sich diese Dateien ändern (App-Vergleich C4)
const datenHash = require("crypto").createHash("sha1");
["bls-suche.json", "bergamot/registry.json", "zutaten-welt.json", "kuechen-modell.json", "laeden-de.json", "lesen/bon-leser.js", "lesen/werk-schutz.js"].concat(fs.readdirSync(path.join(docs, "bilder")).map(f => "bilder/" + f), fs.readdirSync(path.join(docs, "kueche")).map(f => "kueche/" + f)).forEach(f => { const pf = path.join(docs, f); if (fs.existsSync(pf)) datenHash.update(fs.readFileSync(pf)); });
const daten = datenHash.digest("hex").slice(0, 10);
fs.writeFileSync(path.join(docs, "sw.js"), `// Offline-Speicher der App (nur eigene Dateien, keine fremden Abrufe)
const CACHE = "rezeptbuch-${ver}";
const DATEN = "rezeptbuch-daten-${daten}";
const FILES = ["./", "index.html", "manifest.webmanifest", "logo-k.svg", "logo-k-180.png", "logo-k-192.png", "schriften/jakarta.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^rezeptbuch-/.test(k) && k !== CACHE && k !== DATEN).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET") return;
  if (/\\/gastro\\//.test(u.pathname)) return; // Kombüse Gastro und das Dashboard sind eigene Apps mit eigenem Speicher
  if (/\\/test\\//.test(u.pathname)) return; // Test-App (/test/) hat ihren eigenen Offline-Speicher – nie in den der echten App übernehmen
  // Die App selbst: mit Internet immer die neueste Fassung (unverändert = nur kurze Rückfrage, kein neuer Download), ohne Internet die gespeicherte
  // Zwischenseite fürs Teilen (15.12.2026): immer frisch aus dem Netz, nie als App-Seite speichern
  if (/\\/(teilen\\.html|t\\/(index\\.html)?)$/.test(u.pathname)) return;
  if (/\\/kurzbefehl\\//.test(u.pathname)) return; // ein Download, nie als App-Seite speichern
  if (/\\.mp4$/.test(u.pathname)) return; // Safari lädt Videos stückweise (Range), das kann der Offline-Speicher nicht beantworten
  if (e.request.mode === "navigate" || /\\/(index\\.html)?$/.test(u.pathname)) {
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(res => {
      if (res.ok && /\\/(index\\.html)?$/.test(u.pathname)) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("index.html", copy)); }
      return res;
    }).catch(() => caches.match("index.html").then(hit => hit || caches.match("./"))));
    return;
  }
  const gross = /(bls-suche|zutaten-welt|kuechen-modell|laeden-de)\\.json$/.test(u.pathname) || /\\/(bergamot|lesen|pdf|bilder|kueche|schriften)\\/|\\/sprache\\/[^/]+js$/.test(u.pathname);
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && gross) { const copy = res.clone(); caches.open(DATEN).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
`);
// Gegenprobe: ein Tippfehler im Service Worker legt das Offline-Speichern still, ohne dass die App es merkt
try { new Function(fs.readFileSync(path.join(docs, "sw.js"), "utf8")); } catch (e) { console.error("sw.js fehlerhaft: " + e.message); process.exit(1); }
fs.writeFileSync(path.join(docs, ".nojekyll"), "");
// Kurzbefehl: immer die signierte Fassung ausliefern
fs.mkdirSync(path.join(docs, "kurzbefehl"), { recursive: true }); fs.copyFileSync(path.join(root, "tools/kurzbefehl/signiert/In-die-Kombuese.shortcut"), path.join(docs, "kurzbefehl/In-die-Kombuese.shortcut"));
fs.copyFileSync(path.join(root, "app/kurzbefehl.html"), path.join(docs, "kurzbefehl/index.html")); // öffnet die App in Safari (07b-kurzbefehl.js)
// Kurze Teilen-Adresse …/t/#l.… (15.12.2026): dieselbe Zwischenseite wie teilen.html, Bilder eine Ebene höher
if (fs.existsSync(path.join(docs, "teilen.html"))) {
  fs.mkdirSync(path.join(docs, "t"), { recursive: true });
  fs.writeFileSync(path.join(docs, "t", "index.html"), fs.readFileSync(path.join(docs, "teilen.html"), "utf8").replace(/(href|src)="((?:icon|logo-k)[^"]*)"/g, '$1="../$2"'));
}
for (const f of ["index.html", "teilen.html", "t/index.html"]) require("./schutzregel.js")(path.join(docs, f)); // Content-Security-Policy
const prev = process.argv[2];
if (prev) fs.writeFileSync(prev, body);
console.log("docs/index.html", (page.length / 1024).toFixed(0) + " KB" + (prev ? " · Vorschau: " + prev : ""));
