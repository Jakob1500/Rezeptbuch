#!/usr/bin/env python3
"""Baut die Test-App „Kombüse TEST“ aus dem fertigen docs/index.html (Jakob, 14.12.2026).

Ziel: neue Fassungen erst am eigenen iPhone prüfen, die echte App bleibt unverändert.
- eigener Speicher (IndexedDB „rezeptbuch-test“), damit die Test-App echte Rezepte nie anfasst
- eigener Offline-Speicher („kombuese-test-…“), der nur eigene Speicher löscht
- eigenes Symbol mit orangem TEST-Band, eigener Name, Hinweisleiste oben
- große Daten (Nährwerte, Übersetzer) werden von der echten App mitbenutzt (../), nicht kopiert
- Kurzbefehl: dieselbe signierte Datei wie die echte App; fehlt sie, erklärt eine Seite den Weg per AirDrop

Aufruf: python3 tools/test-app-bauen.py <ziel-ordner>   (z. B. docs/test auf main)
"""
import json, os, sys, time, hashlib, shutil
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
ziel = sys.argv[1]
os.makedirs(ziel, exist_ok=True)

seite = open(os.path.join(DOCS, "index.html"), encoding="utf-8").read()
SYMBOL = "https://jakob1500.github.io/Rezeptbuch/test/symbol/kombuese-test-"  # bei jedem neuen Logo den Namen ändern
ersetzen = [
    ('indexedDB.open("rezeptbuch", 1)', 'indexedDB.open("rezeptbuch-test", 1)'),
    ("<title>Kombüse</title>", "<title>Kombüse TEST</title>"),
    ('<link rel="manifest" href="manifest.webmanifest">', '<meta name="robots" content="noindex, nofollow">\n<link rel="manifest" href="manifest.webmanifest">'),
    # Symbol für den Home-Bildschirm (25.12.2026): iOS malte nur ein „K“. Deshalb volle, neue Adresse und am Offline-Speicher vorbei (siehe sw.js unten).
    ('<link rel="apple-touch-icon" sizes="180x180" href="logo-k-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="logo-k-192.png">',
     '<link rel="apple-touch-icon" sizes="180x180" href="' + SYMBOL + '180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="' + SYMBOL + '192.png">'),
    ('fetch("bls-suche.json")', 'fetch("../bls-suche.json")'),
    # Test-App testet immer den vollständigen Kurzbefehl (Beschreibung, Blog, Ton) – auch wenn früher „einfach“ gespeichert wurde
    ('function scVersion() { var v = S.prefs.kurzbefehl; if (!v) return ""; return v === "komplett" && !komplettBereit() ? "einfach" : v; }', 'function scVersion() { return "komplett"; }'),
    # Testprotokoll an (Jakob 15.12.2026): jeder Import wird gespeichert und lässt sich für Claude exportieren
    ("var TESTPROTOKOLL = false;", "var TESTPROTOKOLL = true;"),
    ('import("./bergamot/translator.js")', 'import("../bergamot/translator.js")'),
    # Übersetzer (15.12.): Modelldateien lädt Bergamot relativ zur Seite – die Test-App braucht eine eigene Liste mit ../bergamot/…
    ('registryUrl: "bergamot/registry.json"', 'registryUrl: "bergamot-registry.json"'),
    ('fetch("memes/memes.json"', 'fetch("../memes/memes.json"'),
    ("src=\"memes/' + encodeURIComponent(m.bild)", "src=\"../memes/' + encodeURIComponent(m.bild)"),
    # Vollständiger Kurzbefehl gilt als bereit (sonst stellt die App auf „einfach“ um, Jakob 14.12. 22:19).
    # Liegt ein signierter Test-Kurzbefehl bei, wird er direkt geladen, sonst erklärt eine kleine Seite den Weg per AirDrop.
    ('window.KURZBEFEHL_LINKS = { einfach: "kurzbefehl/In%20die%20Komb%C3%BCse.shortcut", komplett: "kurzbefehl/In%20die%20Komb%C3%BCse.shortcut" };', 'window.KURZBEFEHL_LINKS = { einfach: "__KB__", komplett: "__KB__" };'),
]
for alt, neu in ersetzen:
    n = seite.count(alt)
    if n < 1:
        sys.exit("Stelle nicht gefunden: " + alt[:60])
    seite = seite.replace(alt, neu)
# Hinweisleiste: immer sichtbar, damit Test und echte App nie verwechselt werden
# Was nur in der Test-App steckt (noch nicht veröffentlicht) – bei jeder Änderung hier pflegen (Jakob 15.12.2026)
import json as _json
NEU_IM_TEST = [x["name"] for x in _json.load(open(os.path.join(ROOT, "tools", "unveroeffentlicht.json"), encoding="utf-8"))["punkte"]]
import html as _html
leiste = ('<style>body{padding-top:21px}#testleiste{white-space:nowrap;overflow:hidden}.cook{padding-top:calc(env(safe-area-inset-top,0px) + 30px)!important}.einf .einfkopf{padding-top:calc(env(safe-area-inset-top,0px) + 26px)!important}</style><div id="testleiste" style="position:fixed;left:0;right:0;top:0;z-index:99999;background:#E8590C;color:#fff;'
          'font:600 12px/1.2 -apple-system,system-ui,sans-serif;text-align:center;padding:calc(env(safe-area-inset-top) + 2px) 8px 3px;cursor:pointer">'
          'TESTVERSION – nicht die echte Kombüse · Was ist neu? ▾</div>'
          '<div id="testneu" style="display:none;position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 24px);z-index:99999;'
          'background:#fff;color:#222;border:2px solid #E8590C;border-radius:12px;padding:12px 14px;font:14px/1.4 -apple-system,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.25)">'
          '<b>Nur in der Test-App (noch nicht veröffentlicht)</b><ul style="margin:8px 0 0;padding-left:18px">' +
          "".join("<li>" + _html.escape(x) + "</li>" for x in NEU_IM_TEST) + '</ul><div style="margin-top:8px;color:#888;font-size:12px">Alles andere ist wie in der echten Kombüse. Antippen zum Schließen.</div></div>'
          '<script>document.getElementById("testleiste").addEventListener("click",function(){var n=document.getElementById("testneu");n.style.display=n.style.display==="block"?"none":"block"});document.getElementById("testneu").addEventListener("click",function(){this.style.display="none"})</script>')
seite = seite.replace("<body>", "<body>" + leiste, 1) if "<body>" in seite else seite.replace("</body>", leiste + "</body>", 1)
signiert = os.path.join(ROOT, "tools", "kurzbefehl", "signiert", "In-die-Kombuese.shortcut")
if os.path.exists(signiert):
    os.makedirs(os.path.join(ziel, "kurzbefehl"), exist_ok=True)
    for n in ("In die Kombüse", "In-die-Kombuese"):  # iOS übernimmt den Dateinamen als Namen des Kurzbefehls
        shutil.copyfile(signiert, os.path.join(ziel, "kurzbefehl", n + ".shortcut"))
    kb = "kurzbefehl/In%20die%20Komb%C3%BCse.shortcut"
else:
    kb = "kurzbefehl.html"
    open(os.path.join(ziel, "kurzbefehl.html"), "w", encoding="utf-8").write("""<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Test-Kurzbefehl</title><body style="font:17px/1.45 -apple-system,system-ui,sans-serif;margin:24px;color:#222">
<p style="background:#E8590C;color:#fff;padding:6px 10px;border-radius:8px;display:inline-block;font-weight:600">TESTVERSION</p>
<h1 style="font-size:22px">Test-Kurzbefehl</h1>
<p>Für die Test-App nutzt du den vollständigen Kurzbefehl „In die Kombüse“, der schon auf deinem iPhone ist (Beschreibung, Blog und Ton).</p>
<p>Eine neuere Fassung kommt vom Mac per AirDrop. Sobald sie signiert ist, kannst du sie hier direkt laden.</p>
<p>Nach dem Teilen immer <b>Kombüse TEST</b> öffnen, nicht die normale App.</p></body></html>""")
seite = seite.replace("__KB__", kb)
open(os.path.join(ziel, "index.html"), "w", encoding="utf-8").write(seite)
shutil.copytree(os.path.join(ROOT, "app", "sprache"), os.path.join(ziel, "sprache"), dirs_exist_ok=True); shutil.copy(os.path.join(ROOT, "app", "werk-schutz.js"), os.path.join(ziel, "sprache"))  # Spracherkennung, geladen erst nach einem Ja
# pdf.js (Apache-2.0) für Prospekte: nur in der Test-App, geladen erst beim Auswählen einer PDF. Fest eingefroren, Prüfsumme muss stimmen.
import hashlib
_pdf = os.path.join(ROOT, "app", "pdf", "6.5.438")
for z in open(os.path.join(_pdf, "SHA256")):
    summe, name = z.split()
    if hashlib.sha256(open(os.path.join(_pdf, name), "rb").read()).hexdigest() != summe: sys.exit("pdf.js verändert: " + name)
shutil.copytree(os.path.join(ROOT, "app", "pdf"), os.path.join(ziel, "pdf"), dirs_exist_ok=True); shutil.copy(os.path.join(ROOT, "app", "werk-schutz.js"), os.path.join(ziel, "pdf", "6.5.438"))
reg = open(os.path.join(DOCS, "bergamot", "registry.json"), encoding="utf-8").read()
open(os.path.join(ziel, "bergamot-registry.json"), "w", encoding="utf-8").write(__import__("re").sub(r'"name": "bergamot/(?!v2/(?:fren|esen)/)', '"name": "../bergamot/', reg))
# Französisch und Spanisch liegen bis zur Übertragung nur bei der Test-App
import shutil
for l in ("fren", "esen"):
    shutil.copytree(os.path.join(ROOT, "docs", "bergamot", "v2", l), os.path.join(ziel, "bergamot", "v2", l), dirs_exist_ok=True)
# Zwischenseite fürs Teilen (15.12.): gleiche Seite, als Test gekennzeichnet
zw = open(os.path.join(DOCS, "teilen.html"), encoding="utf-8").read()
zw = zw.replace("<title>Geteilt aus der Kombüse</title>", "<title>Geteilt aus der Kombüse TEST</title>").replace('<b>Kombüse</b>', '<b>Kombüse TEST</b>').replace('src="icon-180.png"', 'src="icon-180.png"').replace("<body>", "<body>" + leiste, 1)
open(os.path.join(ziel, "teilen.html"), "w", encoding="utf-8").write(zw)
os.makedirs(os.path.join(ziel, "t"), exist_ok=True)
import re as _re
open(os.path.join(ziel, "t", "index.html"), "w", encoding="utf-8").write(_re.sub(r'(href|src)="((?:icon|logo-k)[^"]*)"', r'\1="../\2"', zw))
# Diagnose (15.12.): welche webapp://-Schreibweise öffnet die installierte Kombüse am iPhone?
open(os.path.join(ziel, "webapp-test.html"), "w", encoding="utf-8").write("""<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Weiterleitung testen</title><body style="font:17px/1.45 -apple-system,system-ui,sans-serif;margin:24px">
<p style="background:#E8590C;color:#fff;padding:6px 10px;border-radius:8px;display:inline-block;font-weight:600">TEST</p>
<h1 style="font-size:22px">Öffnet sich die Kombüse?</h1><p>Jeden Link einzeln antippen. Notiere je Nummer: öffnet die Kombüse / Fehlermeldung / nichts passiert. Danach mit dem Wischen zurück nach Safari.</p>
<ol style="display:grid;gap:14px;padding-left:22px">
<li><a href="webapp://jakob1500.github.io/Rezeptbuch/">webapp://…/Rezeptbuch/</a></li>
<li><a href="webapp://jakob1500.github.io/Rezeptbuch/#z=l.BcGxDkAwFEDRX5E7v0Vs_QK">webapp://…/Rezeptbuch/#z=… (mit geteilter Liste)</a></li>
<li><a href="webapp://jakob1500.github.io/Rezeptbuch/index.html">webapp://…/Rezeptbuch/index.html</a></li>
<li><a href="webapp://https://jakob1500.github.io/Rezeptbuch/">webapp://https://…/Rezeptbuch/</a></li>
<li><a href="webapp://jakob1500.github.io/Rezeptbuch/test/">webapp://…/Rezeptbuch/test/ (Kombüse TEST)</a></li>
</ol></body></html>""")

open(os.path.join(ziel, "icon.svg"), "wb").write(open(os.path.join(DOCS, "icon.svg"), "rb").read())  # Teilen-Seiten verweisen darauf
# Symbol mit TEST-Schild (gezeichnet von tools/icon-bauen.js)
basis = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "app", "icon-test-512.png")).convert("RGBA")
for groesse in (512, 192, 180):
    for name in ("logo-k-%d.png", "icon-%d.png"):  # neuer Name, weil iPhones Symbole unter dem alten Namen lange behalten; der alte bleibt für alte Verweise
        basis.resize((groesse, groesse), Image.LANCZOS).convert("RGB").save(os.path.join(ziel, name % groesse))

os.makedirs(os.path.join(ziel, "symbol"), exist_ok=True)
for groesse in (512, 192, 180):
    basis.resize((groesse, groesse), Image.LANCZOS).convert("RGB").save(os.path.join(ziel, "symbol", "kombuese-test-%d.png" % groesse))
# Prüfseite ohne App: Erscheint das Logo hier im Fenster „Zum Home-Bildschirm“, aber nicht bei der App, liegt es an der App.
os.makedirs(os.path.join(ziel, "logo-test"), exist_ok=True)
basis.resize((180, 180), Image.LANCZOS).convert("RGB").save(os.path.join(ziel, "logo-test", "apple-touch-icon.png"))
open(os.path.join(ziel, "logo-test", "index.html"), "w", encoding="utf-8").write("""<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Logo-Test</title><link rel="apple-touch-icon" href="https://jakob1500.github.io/Rezeptbuch/test/logo-test/apple-touch-icon.png"></head>
<body style="font:17px/1.45 -apple-system,system-ui,sans-serif;margin:24px;color:#222;background:#fff"><h1 style="font-size:22px">Logo-Test</h1>
<img src="apple-touch-icon.png" width="120" height="120" alt="Logo" style="border-radius:27px;box-shadow:0 1px 8px rgba(0,0,0,.2)">
<p>Teilen → „Zum Home-Bildschirm“. Siehst du dort dasselbe Logo oder ein „L“? Danach abbrechen, nichts hinzufügen.</p></body></html>""")

json.dump({
    "name": "Kombüse TEST", "short_name": "Kombüse TEST", "lang": "de", "start_url": "./", "scope": "./",
    "display": "standalone", "background_color": "#F5F3EE", "theme_color": "#E8590C",
    "icons": [{"src": SYMBOL + "192.png", "sizes": "192x192", "type": "image/png"}, {"src": SYMBOL + "512.png", "sizes": "512x512", "type": "image/png"}],
}, open(os.path.join(ziel, "manifest.webmanifest"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# Noch nicht veröffentlichte große Dateien liegen nur im Test-Ordner (24.12.2026)
import shutil
shutil.copyfile(os.path.join(DOCS, "zutaten-welt.json"), os.path.join(ziel, "zutaten-welt.json"))
shutil.copyfile(os.path.join(DOCS, "kuechen-modell.json"), os.path.join(ziel, "kuechen-modell.json"))
shutil.copyfile(os.path.join(DOCS, "laeden-de.json"), os.path.join(ziel, "laeden-de.json"))
shutil.copytree(os.path.join(DOCS, "lesen"), os.path.join(ziel, "lesen"), dirs_exist_ok=True)
shutil.copytree(os.path.join(DOCS, "bilder"), os.path.join(ziel, "bilder"), dirs_exist_ok=True)
shutil.copytree(os.path.join(DOCS, "video"), os.path.join(ziel, "video"), dirs_exist_ok=True)
shutil.copytree(os.path.join(DOCS, "kueche"), os.path.join(ziel, "kueche"), dirs_exist_ok=True)
shutil.copyfile(os.path.join(ROOT, "app", "testdaten", "blog-rezepte.json"), os.path.join(ziel, "blog-rezepte.json"))  # nur Nummern der Beiträge, keine Rezepttexte
shutil.copytree(os.path.join(DOCS, "schriften"), os.path.join(ziel, "schriften"), dirs_exist_ok=True)
daten = hashlib.sha1(open(os.path.join(ziel, "zutaten-welt.json"), "rb").read() + open(os.path.join(ziel, "kuechen-modell.json"), "rb").read() + open(os.path.join(ziel, "laeden-de.json"), "rb").read() + open(os.path.join(ziel, "lesen", "bon-leser.js"), "rb").read() + open(os.path.join(ziel, "lesen", "werk-schutz.js"), "rb").read() + b"".join(open(os.path.join(ziel, "bilder", f), "rb").read() for f in sorted(os.listdir(os.path.join(ziel, "bilder")))) + b"".join(open(os.path.join(ziel, "kueche", f), "rb").read() for f in sorted(os.listdir(os.path.join(ziel, "kueche"))))).hexdigest()[:8]
ver = hashlib.sha1(seite.encode("utf-8")).hexdigest()[:10] + "-" + format(int(time.time()), "x")
open(os.path.join(ziel, "sw.js"), "w", encoding="utf-8").write("""// Offline-Speicher der TEST-App – löscht nur eigene Speicher, nie die der echten App
const CACHE = "kombuese-test-%s";
const DATEN = "kombuese-test-daten-%s";
const FILES = ["./", "index.html", "manifest.webmanifest", "logo-k-180.png", "logo-k-192.png", "schriften/jakarta.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kombuese-test-") && k !== CACHE && k !== DATEN).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET") return;
  if (/\\/(teilen\\.html|t\\/(index\\.html)?)$/.test(u.pathname)) return; // Zwischenseite fürs Teilen: nie als App-Seite speichern
  if (/\\.mp4$/.test(u.pathname)) return; // Safari lädt Videos stückweise (Range), das kann der Offline-Speicher nicht beantworten
  if (/\\/(symbol|logo-test)\\/|\\/webapp-test\\.html$|\\/kurzbefehl(\\.html$|\\/)/.test(u.pathname)) return; // Symbol holt iOS direkt aus dem Netz; Nebenseiten nie als App-Seite speichern
  if (e.request.mode === "navigate" || /\\/test\\/(index\\.html)?$/.test(u.pathname)) {
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("index.html", copy)); }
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
""" % (ver, daten))
import subprocess
subprocess.run(["node", os.path.join(ROOT, "tools", "schutzregel.js"), "--test"] + [os.path.join(ziel, f) for f in ("index.html", "teilen.html", os.path.join("t", "index.html"))], check=True)  # Content-Security-Policy
print("Test-App gebaut:", ziel, "·", round(len(seite) / 1024), "KB")
