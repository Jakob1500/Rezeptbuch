// Rauchtest der gebauten App im Browser (Chromium, iPhone-Größe): Zeit, Geräte, Portionen, Einstellungen,
// Ausschluss, Kochmodus mit Timer, eigene Einkaufseinträge, Wochenplan, Listen, „Nochmal kochen?“.
// Aufruf: node tools/app-rauchtest.js docs   (Playwright nötig; Chromium-Pfad über CHROME=…)
let pw; try { pw = require("playwright"); } catch (e) { pw = require(require("child_process").execSync("npm root -g").toString().trim() + "/playwright"); }
const { chromium } = pw;
const http = require("http"), fs = require("fs"), path = require("path");
const root = require("path").resolve(process.argv[2] || "docs");
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".wasm": "application/wasm" };
const srv = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s);
});
const caption = "Schnelle Blechpizza\n\nZutaten\n450 g Mehl\n240 g Wasser\n50 g Olivenöl\n1 TL Backpulver\n100 g passierte Tomaten\n1 Mozzarella\n\nZubereitung\nMehl, Wasser, Öl und Backpulver zu einem Teig verkneten und abgedeckt 20 Minuten ruhen lassen.\nTeig ausrollen und aufs Blech legen.\nMit Tomaten und Mozzarella belegen und 20–25 Minuten bei 220 °C backen.";
let ok = 0, bad = 0;
const check = (name, cond, info) => { if (cond) ok++; else { bad++; console.log("✗ " + name + (info !== undefined ? "  → " + JSON.stringify(info) : "")); } };
(async () => {
  await new Promise(r => srv.listen(8765, r));
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = []; page.on("pageerror", e => errors.push(String(e)));
  await page.goto("http://127.0.0.1:8765/index.html");
  await page.waitForTimeout(800);
  const gesehen = []; // Einführungsfenster, die der Test weggeklickt hat
  const coachWeg = async () => { await page.waitForTimeout(400); for (let k = 0; k < 12; k++) { const c = await page.$('#coach [data-a="coach-skip"], #coach [data-a="coach-next"]'); if (!c) break; gesehen.push(await page.innerText("#coach")); await c.click(); await page.waitForTimeout(150); } };
  const klick = async (sel) => { await coachWeg(); const el = await page.$(sel); if (el) { await el.click(); await page.waitForTimeout(300); await coachWeg(); return true; } return false; };
  const antippen = async (sel) => { const el = await page.waitForSelector(sel); await el.evaluate(e => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(150); await el.click(); }; // erst hinrollen, sonst trifft der Tipp die Menüleiste
  await page.waitForTimeout(300); check("Einführung beim ersten Start", /Willkommen in der Kombüse/.test(await page.innerText("#layer").catch(() => "")));
  await require("./einfuehrung-weg")(page); await klick('[data-a="einwilligung-ok"]');
  if (!(await page.$('[data-a="ob-wahl"]'))) await klick('[data-a="onboard"]');
  check("Einrichter beginnt mit dem Aussehen", !!(await page.$('.dstart [data-a="design-standard"]')) && !!(await page.$('.dstart [data-a="design-selbst"]'))); await page.$eval('[data-a="design-standard"]', e => e.click()); await page.waitForTimeout(300);
  const obSeiten = []; // Erstbefragung: eine Frage pro Seite
  for (let k = 0; k < 12 && (await page.$('[data-a="ob-weiter"], [data-a="kueche-skip"]')); k++) { if (await page.$('[data-a="kueche-skip"]')) { obSeiten.push("Küchengeräte: " + (await page.innerText("#layer h1"))); await page.$eval('[data-a="kueche-skip"]', e => e.click()); await page.waitForTimeout(250); continue; } obSeiten.push((await page.innerText("#layer .sheet h2")).trim()); await page.$eval('[data-a="ob-weiter"]', e => e.click()); await page.waitForTimeout(250); }
  check("Einrichter: sieben Fragen (Haushalt bis Funktionen), dann Abschluss", obSeiten.length === 7 && /Küchengeräte/.test(obSeiten.join("|")) && /gut kochst/.test(obSeiten.join("|")) && !!(await page.$('[data-a="onboard-save"]')), obSeiten.join(" / "));
  await page.$eval('[data-a="onboard-save"]:not([data-sc])', e => e.click()); await page.waitForTimeout(300);
  // Erster Gebrauch: Angebot, alle gespeicherten Instagram-Rezepte zu holen (0.20.34)
  check("Erster Gebrauch: Instagram-Export wird angeboten", !!(await page.$('.sheet [data-a="export-spaeter"]')) && !!(await page.$('.sheet label[for="expfile"]')));
  await klick('.sheet [data-a="export-spaeter"]'); await page.waitForTimeout(200); await coachWeg();
  check("Reiter „Neu“ ist weg, Plus-Knopf bei Rezepte", !(await page.$('.tabbar [data-t="neu"]')) && !!(await page.$('#add-neu')));
  await klick('#add-neu'); await klick('[data-a="fab-neu"]'); await page.waitForTimeout(250); await coachWeg();
  check("+ öffnet „Hinzufügen“ ohne Export-Abschnitt", !!(await page.$('#paste')) && !(await page.$('#app label[for="expfile"]')));
  await klick('#app [data-a="tab"][data-t="rezepte"]'); await page.waitForTimeout(250); await coachWeg();
  await klick('[data-a="close-sheet"]');
  await page.evaluate((c) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/TEST1/") + "&t=" + encodeURIComponent(c); }, caption);
  await page.waitForTimeout(1500);
  for (let k = 0; k < 3; k++) if (!(await klick('.sheet [data-a="close-sheet"]'))) break;
  // Rezept öffnen, falls die App nicht schon dort ist
  if (!(await page.$('[data-a="serv"]'))) {
    const t = await page.$('text=Schnelle Blechpizza'); if (t) { await t.click(); await page.waitForTimeout(500); }
  }
  for (let k = 0; k < 3; k++) if (!(await klick('.sheet [data-a="close-sheet"]'))) break;
  let txt = await page.innerText("body");
  check("Rezept geöffnet", /Blechpizza/.test(txt) && !!(await page.$('[data-a="serv"]')), txt.slice(0, 300));
  check("Zeit als eine Angabe mit „ca.“", /ca\.\s*\n?\s*1:00|ca\.\s*\d+/.test(txt), (txt.match(/.{0,20}(Minuten|Stunden).{0,20}/) || [""])[0]);
  check("Geräte-Zeile", /Du brauchst: Backofen · Backblech · Nudelholz/.test(txt), (txt.match(/Du brauchst.*/) || [""])[0]);
  // Portionen halbieren
  const serv = await page.$eval('.stepper output', el => el.textContent);
  const minus = await page.$('[data-a="serv"][data-d="-1"]');
  const zahl = parseInt(serv, 10) || 4;
  for (let k = 0; k < Math.round(zahl / 2); k++) { await minus.click(); await page.waitForTimeout(150); }
  txt = await page.innerText("body");
  check("Umrechnen rundet Gramm auf 10 g (450 g → 230 g bzw. 110 g)", /\b(230|110) g\s*\n?\s*Mehl/.test(txt), [serv, (txt.match(/\d+ g\s*\n?\s*Mehl/) || [""])[0]]);
  check("Hinweis zu Form und Backzeit", /Form und Backzeit/.test(txt));
  await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: path.join(require("os").tmpdir(), "rezept.png") });
  // Einstellungen: keine Tastatur, d. h. kein Eingabefeld im Fokus
  await klick('[data-a="back"]');
  await klick('[data-a="settings"]');
  await page.waitForTimeout(400);
  const fokus = await page.evaluate(() => { const a = document.activeElement; return a ? a.tagName + (a.className ? "." + a.className : "") : ""; });
  check("Einstellungen: kein Eingabefeld im Fokus", !/^(INPUT|TEXTAREA|SELECT)/.test(fokus), fokus);
  await klick('[data-a="einstell"][data-k="funktionen"]'); await page.waitForTimeout(200);
  check("Einstellungen: Schalter für die Prüf-Ampel", !!(await page.$('.sheet [data-a="pruef-toggle"][aria-checked="true"]')));
  check("Prüf-Ampel im Kern erreichbar", await page.evaluate(() => { const c = "Burger\n\n2 Burger Buns\n400 g Tofu\n\nZubereitung:\n1. Den Tofu goldbraun braten."; const r = RezeptKern.analyse({ caption: c }).recipe; r.ingredients = r.ingredients.slice(1); return RezeptKern.pruefeRezept(r, c).ampel === "gelb"; }));
  check("Zurück zur Übersicht vorhanden", !!(await page.$('.sheet .zurueckzu')));
  // Jede Option genau einmal: kein Schalter doppelt über Übersicht, Seiten und Profil hinweg (25.12.2026)
  const optionen = {}; const zaehl = async wo => (await page.$$eval("#layer [data-a]", l => [...new Set(l.map(x => x.dataset.a + (x.dataset.f ? ":" + x.dataset.f : "")))])).filter(x => !/^(close-sheet|settings|einstell|coach-start)$/.test(x)).forEach(x => (optionen[x] = optionen[x] || []).push(wo));
  for (const k of ["funktionen", "holen", "sprache", "daten", "hilfe"]) { await klick('.sheet .zurueckzu'); await page.waitForTimeout(100); if (k === "funktionen") await zaehl("Übersicht"); await klick('[data-a="einstell"][data-k="' + k + '"]'); await page.waitForTimeout(150); await zaehl(k); if (k === "daten") check("Sicherung und Profil-Nummer unter Daten", /K-[0-9A-Z]{4}-[0-9A-Z]{4}/.test(await page.innerText(".sheet")) && /Jetzt sichern/.test(await page.innerText(".sheet"))); }
  await klick('.sheet .zurueckzu'); await page.waitForTimeout(200);
  const ver = await page.innerText("body");
  const appV = (require("./vorlage.js")().match(/APP_VERSION\s*=\s*"([^"]+)"/) || [])[1], kernV = require("../kern/rezept-kern.js").VERSION;
  check("Version " + appV + " · Kern " + kernV, ver.includes(appV) && ver.includes(kernV), (ver.match(/.{0,20}Kern.{0,10}/) || [""])[0]);

  // ---- Ich & Haushalt (Profil, 12.12.2026)
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  await klick('[data-a="profil"]'); await page.waitForTimeout(300);
  const prof = await page.innerText(".sheet");
  check("Ich & Haushalt: Haushalt, Kochniveau, Geräte, Nährwerte, Aussehen, Weg zu den Einstellungen", /Personen im Haushalt/.test(prof) && /Kochniveau/.test(prof) && /Küchengeräte/.test(prof) && /Nährwerte/.test(prof) && /Aussehen/.test(prof) && /Einstellungen/.test(prof) && !/Baukasten|Kassenbon|Profil ·/.test(prof), prof.slice(0, 200)); await zaehl("Profil"); await klick('.sheet [data-a="einstell"][data-k="aussehen"]'); await page.waitForTimeout(200); await zaehl("Aussehen"); await klick(".sheet .zurueckzu"); await page.waitForTimeout(200); check("Aussehen führt zurück ins Profil", /Personen im Haushalt/.test(await page.innerText(".sheet"))); const doppelt = Object.keys(optionen).filter(k => optionen[k].length > 1 && k !== "tipp-auf" /* Info-Knopf: öffnet nur eine Erklärung, stellt nichts um */ && k !== "pref-funktion:kompass" /* gewollt an zwei Stellen: bei den Funktionen und bei Nährwerte im Profil (Jakob, 26.12.2026) */); check("Keine Option doppelt", !doppelt.length, doppelt.map(k => k + ": " + optionen[k]).join("; "));
  check("App-Einstellungen enthalten keine Profil-Felder mehr", !/Personen im Haushalt/.test(ver));
  // ---- Paket 2: Ausschluss dauerhaft (jetzt unter „Ich & Haushalt“)
  await page.fill("#ohne-immer-q", "Mozzarella"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  check("Einstellungen: Zutat dauerhaft ausgeschlossen", /Mozzarella/.test(await page.innerText(".sheet")));
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  let liste = await page.innerText("body");
  check("Rezept mit Mozzarella ist ausgeblendet", !/Blechpizza/.test(liste), (liste.match(/.{0,40}Blechpizza.{0,40}/) || [""])[0]);
  await klick('[data-a="profil"]'); await klick('[data-a="ohne-immer-weg"]'); await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  liste = await page.innerText("body");
  check("Wieder erlaubt: Rezept sichtbar", /Blechpizza/.test(liste));
  // ---- Ausschluss im Filter (Suche liegt auf der Startseite hinter der Lupe)
  await klick('[data-a="home-suche"]');
  await klick('[data-a="filters"]');
  await page.fill("#ohne-q", "Mozzarella");  await klick('[data-a="ohne-add"]');
  check("Filter zeigt „ohne Mozzarella“", /ohne Mozzarella/.test(await page.innerText(".sheet")));
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  liste = await page.innerText("body");
  check("Filter blendet aus und zeigt Chip", !/Blechpizza/.test(liste) && /ohne Mozzarella/.test(liste));
  await klick('[data-a="ohne-weg"]'); await klick('[data-a="schnell-chip"][data-k="alle"]');
  // ---- Kochmodus: Vorheizen und Timer
  const t2 = await page.$('text=Blechpizza'); if (t2) { await t2.click(); await page.waitForTimeout(400); }
  await klick('[data-a="cook"]');
  if (/Vorbereitung/.test(await page.innerText(".cook"))) await klick('[data-a="cook-next"]'); // 28.10.: Kochmodus beginnt mit „Alles bereitlegen“
  let koch = await page.innerText(".cook");
  check("Kochmodus: Anleitung und Vorheiz-Hinweis im ersten Schritt", /Kochmodus/.test(gesehen.join("\n")) && /Ofen jetzt vorheizen auf 220 °C/.test(koch), koch.slice(0, 300));
  check("Kochmodus: Timer-Knopf „20 Min. starten“", /20 Min\. starten/.test(koch));
  await klick('[data-a="timer-start"]');
  await page.waitForTimeout(1200);
  koch = await page.innerText(".cook");
  check("Timer läuft und zählt", /19:5\d|20:00/.test(koch), (koch.match(/\d+:\d\d.*/) || [""])[0]);
  await klick('[data-a="cook-next"]');
  check("Timer bleibt beim nächsten Schritt sichtbar", /19:5\d/.test(await page.innerText(".cook")));
  await klick('[data-a="timer-stop"]');
  check("Timer gestoppt", !/19:5\d/.test(await page.innerText(".cook")));
  await page.screenshot({ path: path.join(require("os").tmpdir(), "kochen.png") });
  await klick('[data-a="cook-close"]');
  // ---- Einkaufsliste: eigener Eintrag
  await klick('[data-a="tab"][data-t="einkauf"]') || await coachWeg(); await page.click('text=Einkauf', { force: true });
  await page.waitForTimeout(300);
  await page.fill("#extra-q", "Spülmittel"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  const ek = await page.innerText("body");
  check("Eigener Eintrag steht auf der Liste", /Spülmittel/.test(ek) && /eigener Eintrag/.test(ek), ek.slice(0, 300));
  await page.screenshot({ path: path.join(require("os").tmpdir(), "einkauf.png") });

  // ---- Paket 3: Wochenplan
  await coachWeg(); await page.click('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(300);
  const t3 = await page.$('text=Blechpizza'); if (t3) { await t3.click({ force: true }); await page.waitForTimeout(400); }
  await klick('[data-a="plan"]');
  let sh = await page.innerText(".sheet");
  check("Einplanen: Anleitung und Tage", /Wochenplan/.test(gesehen.join("\n")) && /Heute/.test(sh) && /Morgen/.test(sh), sh.slice(0, 200));
  await coachWeg(); await page.click('.sheet [data-a="plan-tag"]'); await page.waitForTimeout(300);
  check("Einplanen: Heute gewählt", (await page.getAttribute('.sheet [data-a="plan-tag"]', "aria-pressed")) === "true");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  check("Rezept zeigt „Geplant: Heute“", /Geplant: Heute/.test(await page.innerText("body")));
  await klick('[data-a="back"]');
  let start = await page.innerText("body");
  check("Startseite: „Diese Woche“ mit dem Rezept", /Diese Woche/.test(start) && /Heute/i.test(start) && /Blechpizza/.test(start), (start.match(/Diese Woche[\s\S]{0,80}/) || [""])[0]);
  await page.screenshot({ path: path.join(require("os").tmpdir(), 'start.png'), fullPage: true });
  await coachWeg(); await page.click('[data-a="woche-einkauf"]'); await page.waitForTimeout(500); await coachWeg();
  check("Woche „Einkaufen“: Einkaufsliste offen, Zutaten drauf", /Einkauf/.test(await page.innerText("h1")) && /Mehl/.test(await page.innerText("body")));
  // ---- Eigene Listen
  await coachWeg(); await page.click('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(300);
  const t4 = await page.$('text=Blechpizza'); if (t4) { await t4.click({ force: true }); await page.waitForTimeout(400); }
  await klick('[data-a="more"]'); await klick('[data-a="listen"]');
  await page.fill("#liste-neu", "Meal-Prep"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  check("Liste angelegt und Rezept drin", (await page.getAttribute('.sheet [data-a="liste-tag"]', "aria-checked")) === "true");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  await coachWeg(); await page.click('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(200); await page.click('[data-a="home-suche"]'); await page.waitForTimeout(300);
  check("Kategorien: „Deine Listen“", /Deine Listen[\s\S]*Meal-Prep/.test(await page.innerText("body")));
  await klick('[data-a="liste-zeigen"]');
  check("Liste zeigt das Rezept", /Meal-Prep[\s\S]*Blechpizza/.test(await page.innerText("body")));
  // ---- Nochmal kochen?
  await coachWeg(); await antippen('[data-a="open"][aria-label="Blechpizza"], [data-a="open"]:has-text("Blechpizza")'); await page.waitForTimeout(400);
  await klick('[data-a="cook"]');
  for (let k = 0; k < 5; k++) { if (!(await klick('[data-a="cook-next"]'))) break; }
  await klick('[data-a="cook-done"]');
  if (await page.$('.sheet [data-a="foto-nein"]')) { check("Nach dem Kochen: Frage nach einem Foto", true); await page.$eval('.sheet [data-a="foto-nein"]', e => e.click()); await page.waitForTimeout(500); }
  sh = await page.innerText(".sheet");
  check("Nach dem Kochen: „nochmal kochen?“", /nochmal kochen/.test(sh), sh.slice(0, 120));
  await klick('.sheet [data-v="ja"]');
  await klick('[data-a="more"]');
  check("Antwort im Rezept-Menü", /Nochmal kochen\?\s*Ja/.test(await page.innerText(".sheet")));
  await page.keyboard.press("Escape");
  // ---- App-Vergleich (Pakete 2–4): Kochbegriffe, Ersatz, Herkunft, Teilen-Link, Gänge, Reste, Woche, Hinweis aufs Original
  await coachWeg(); await page.click('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(300); await coachWeg();
  await antippen('[data-a="open"][aria-label="Blechpizza"], [data-a="open"]:has-text("Blechpizza")'); await page.waitForTimeout(400); await coachWeg();
  check("Kochbegriff antippbar", !!(await page.$('.steps [data-a="begriff"]')));
  if (await klick('.steps [data-a="begriff"]')) { check("Kochbegriff erklärt", /Ofen|Hitze|kühlen|Teig|garen/i.test(await page.innerText(".sheet"))); await page.keyboard.press("Escape"); await page.waitForTimeout(200); }
  check("Ersetzen-Knopf bei Zutat", !!(await page.$('[data-a="ersatz"]')));
  if (await klick('[data-a="ersatz"]')) { check("Ersatz-Vorschlag mit Nährwerten", /ersetzen[\s\S]*je 100 g/i.test(await page.innerText(".sheet")), await page.innerText(".sheet")); await page.keyboard.press("Escape"); await page.waitForTimeout(200); }
  check("Herkunft sichtbar", /Zutaten aus der Beschreibung/.test(await page.innerText("body")));
  const geteilt = await page.evaluate(() => { let t = ""; navigator.share = (d) => { t = (d.text || "") + (d.url ? "\n" + d.url : ""); return Promise.resolve(); }; document.querySelector('[data-a="more"]').click(); document.querySelector('[data-a="share-recipe"]').click(); return t; });
  check("Teilen mit Kombüse-Link (gepackt, kürzer)", /#(?:z=)?k\.[A-Za-z0-9_-]{100,}/.test(geteilt) && /Original/.test(geteilt), geteilt.slice(0, 160));
  const kLink = ((geteilt.match(/#(?:k=|z=k\.|k\.)[A-Za-z0-9_-]+/) || [""])[0]).replace(/^#k\./, "#z=k.");
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await coachWeg(); await page.click('.tabbar [data-t="einkauf"]'); await page.waitForTimeout(300); await coachWeg();
  for (const w of ["Klopapier", "Chips"]) { await page.fill("#extra-q", w); await page.keyboard.press("Enter"); await page.waitForTimeout(200); }
  let ek2 = await page.innerText("body");
  check("Gang Drogerie & Haushalt", /Drogerie & Haushalt[\s\S]*Klopapier/.test(ek2), ek2.slice(0, 300));
  check("Gang Süßes & Snacks", /Süßes & Snacks[\s\S]*Chips/.test(ek2));
  const chips = await page.$('.row[data-gang][data-n="Chips"] .title'); await chips.evaluate(e => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(200); const cb = await chips.boundingBox(); // lange drücken statt Pfeil-Symbol (Rundgang 25.12.2026)
  await page.mouse.move(cb.x + 10, cb.y + 8); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up(); await page.waitForTimeout(600);
  check("Einkauf: lange drücken öffnet die Abteilungen, kein Pfeil-Symbol mehr", /Abteilung im Laden/.test(await page.innerText("#layer")) && !/⇅/.test(await page.innerText("#app"))); await klick('.sheet [data-g="Getränke"]');
  check("Gang gelernt", /Getränke[\s\S]*Chips/.test(await page.innerText("body")) && (await page.evaluate(() => JSON.stringify(window.localStorage) + "")).length >= 0);
  await coachWeg(); await page.click('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(300);
  await klick('[data-a="home-suche"]');
  // Kacheln: langes Drücken -> anpassen, „Ich habe …“ hinzufügen
  check("Suche: 5 Kacheln, erste „Zuletzt hinzugefügt“", (await page.$$(".kacheln .kachel")).length === 5 && /Zuletzt hinzugefügt/.test(await page.innerText(".kacheln .kachel")), (await page.$$(".kacheln .kachel")).length);
  const k0 = await page.$(".kacheln .kachel"); await k0.evaluate(e => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(200); const bb = await k0.boundingBox();
  await page.mouse.move(bb.x + 20, bb.y + 20); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up(); await page.waitForTimeout(300);
  check("Langes Drücken: Kacheln anpassen", /Kacheln anpassen/.test(await page.innerText("body")));
  await klick('[data-a="kachel-dazu"][data-k="reste"]'); await klick('[data-a="kachel-fertig"]');
  check("Kachel hinzugefügt", !!(await page.$('.kacheln [data-k="reste"]')));
  await coachWeg(); await page.evaluate(() => document.querySelector(".kacheln [data-k=reste]").click()); await page.waitForTimeout(300); await page.fill("#reste-q", "Mozzarella, Mehl"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  check("Reste-Suche findet Rezept", /Blechpizza/.test(await page.innerText(".sheet")), await page.innerText(".sheet"));
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await page.click('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(200); await klick('[data-a="woche-vorschlag"]');
  check("Woche vorschlagen öffnet", /Woche vorschlagen/.test(await page.innerText(".sheet")));
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await page.evaluate(() => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/GETEILT1/") + "&t=" + encodeURIComponent("Bananenbrot\n\nZutaten\n3 Bananen\n250 g Mehl\n1 TL Backpulver\n\nZubereitung\nBananen zerdrücken und mit Mehl und Backpulver verrühren.\n50 Minuten bei 180 °C backen.") + "&g=1"; });
  await page.waitForTimeout(1500);
  let hin = ""; for (let k = 0; k < 4; k++) { const t = await page.$(".sheet"); if (!t) break; hin += await t.innerText(); if (/Original auf Instagram öffnen/.test(hin)) break; await page.keyboard.press("Escape"); await page.waitForTimeout(600); }
  if (!/Original auf Instagram öffnen/.test(hin)) { const t = await page.$('text=Bananenbrot'); if (t) { await t.click(); await page.waitForTimeout(900); const s2 = await page.$(".sheet"); if (s2) hin += await s2.innerText(); } }
  check("Geteiltes Rezept: Hinweis aufs Original", /Original auf Instagram öffnen/.test(hin), hin.slice(0, 200));
  // Kombüse-Form: eigener Titel kommt beim Empfänger an (wie geschickt)
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  await page.evaluate((h) => { localStorage.clear(); }, kLink);
  const p2 = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
  p2.on("pageerror", e => errors.push(String(e)));
  await p2.goto("http://127.0.0.1:8765/index.html" + kLink); await p2.waitForTimeout(1800);
  check("Empfänger: Rezept in Kombüse-Form angekommen", /Blechpizza/.test(await p2.textContent("#app")) && /Mehl/.test(await p2.textContent("#app")), (await p2.innerText("body")).slice(0, 300));
  await p2.close();
  // Kochmodus: Vorbereitung mit allen Zutaten
  await coachWeg(); await page.click('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(300); await coachWeg();
  const bp = await page.$('text=Blechpizza'); if (bp) { await bp.click(); await page.waitForTimeout(400); }
  await coachWeg(); await klick('[data-a="cook"]');
  const koch0 = await page.innerText(".cook");
  check("Kochmodus beginnt mit „Alles bereitlegen“ und allen Zutaten", /Vorbereitung[\s\S]*Alles bereitlegen[\s\S]*Mehl[\s\S]*Mozzarella/.test(koch0), koch0.slice(0, 200));
  await klick('[data-a="cook-close"]');
  // Zeit eintragen
  await klick('[data-a="zeit"]'); await page.fill("#zeit-q", "35"); await klick('[data-a="zeit-ok"]');
  check("Eigene Zeit wird angezeigt", /35[\s\S]{0,40}bei dir/.test(await page.innerText("body")));
  // Label antippen
  if (await klick('[data-a="label-info"]')) { check("Label erklärt mit Rechenweg und Melden-Knopf", /Rechnung stimmt nicht – melden/.test(await page.innerText(".sheet")) && /Min\.|je 100 g/.test(await page.innerText(".sheet")), await page.innerText(".sheet")); await page.keyboard.press("Escape"); }
  // Kategorien: nicht zugeordnete Rezepte zuordnen, die App lernt mit
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  const lahm = (t, u) => page.evaluate(([t, u]) => { location.hash = "u=" + encodeURIComponent("https://www.instagram.com/p/" + u + "/") + "&t=" + encodeURIComponent(t + "\n\nZutaten\n200 g Sojahack\n4 Dürüm\n1 Paprika\n\nZubereitung\nAlles pürieren und auf den Dürüm verteilen.\nIm Ofen backen."); }, [t, u]);
  await lahm("Veganes Lahmacun", "KAT1"); await page.waitForTimeout(1500);
  for (let k = 0; k < 4; k++) { if (!(await page.$(".sheet"))) break; await page.keyboard.press("Escape"); await page.waitForTimeout(400); }
  await coachWeg(); await page.click('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(200); await page.click('[data-a="home-suche"]'); await page.waitForTimeout(300); await coachWeg();
  check("Kategorien: Kachel „Nicht zugeordnet“", /Nicht zugeordnet/.test(await page.innerText("body")));
  await klick('[data-c="__offen"]');
  check("Nicht zugeordnet: Lahmacun steht drin", /Lahmacun/.test(await page.innerText("body")));
  await klick('[data-a="kat-waehlen"]'); await klick('.sheet [data-c="Snack"]'); await klick('.sheet [data-a="kat-speichern"]');
  await page.waitForTimeout(300);
  check("Zuordnung gespeichert, Liste leer", /Alles zugeordnet/.test(await page.innerText("body")), (await page.innerText("body")).slice(0, 200));
  await lahm("Lahmacun mit Minze", "KAT2"); await page.waitForTimeout(1500);
  for (let k = 0; k < 4; k++) { if (!(await page.$(".sheet"))) break; await page.keyboard.press("Escape"); await page.waitForTimeout(400); }
  await coachWeg(); await page.click('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(200); await page.click('[data-a="home-suche"]'); await page.waitForTimeout(300); await klick('[data-c="Snack"]');
  const gelernt = await page.innerText("body");
  check("Neues ähnliches Rezept: Kategorie gelernt", /2 Rezepte/.test(gelernt) && (gelernt.match(/Lahmacun/g) || []).length === 2, gelernt.slice(0, 300));
  // Teilen allein ausprobieren: eigener Kombüse-Link -> als Kopie speichern
  await page.evaluate((h) => { location.hash = h.slice(1); }, kLink); await page.waitForTimeout(1500);
  const dsh = await page.$(".sheet") ? await page.innerText(".sheet") : "";
  check("Eigener Kombüse-Link: „Als Kopie speichern“", /Als Kopie speichern/.test(dsh), dsh.slice(0, 150));
  if (await klick('.sheet [data-a="paket-kopie"]')) check("Kopie geöffnet", /\(Kopie\)/.test(await page.innerText("body")));
  // Blogseite: Vergleich Blog/Kombüse (F) und Hinweis ohne Rezeptkarte (G)
  const blogHtml = '<html><head><title>Bolognese</title><script type="application/ld+json">' + JSON.stringify({ "@type": "Recipe", name: "Blog-Bolognese", recipeYield: "4", nutrition: { calories: "814 kcal", proteinContent: "43.8 g" }, recipeIngredient: ["500 g Rinderhackfleisch", "500 g Spaghetti", "800 g Tomaten, geschälte (aus der Dose)", "2 EL Olivenöl"], recipeInstructions: [{ text: "Hackfleisch anbraten." }, { text: "Tomaten dazugeben und 20 Minuten köcheln." }, { text: "Pasta kochen." }] }) + '</script></head><body></body></html>';
  await page.evaluate((h) => { location.hash = "u=" + encodeURIComponent("https://blog.example/bolognese/") + "&t=" + encodeURIComponent(h); }, blogHtml); await page.waitForTimeout(1500);
  for (let k = 0; k < 4; k++) { if (!(await page.$(".sheet"))) break; await page.keyboard.press("Escape"); await page.waitForTimeout(400); }
  const nwAuf = await page.$('[data-a="nw-auf"]'); check("Blog: Nährwerte stehen im Hintergrund, zum Aufklappen", !!nwAuf); if (nwAuf) { await nwAuf.click(); await page.waitForTimeout(400); }
  let bt = await page.innerText("body");
  check("Blog: Vergleich „Laut Blog … Kombüse rechnet“", /Laut Blog: 814 kcal[\s\S]*Kombüse rechnet/.test(bt), (bt.match(/Laut Blog.{0,120}/) || [bt.slice(0, 200)])[0]);
  const artHtml = '<html><head><title>Ofenkartoffeln - Blog</title></head><body><article><h1>Ofenkartoffeln</h1><div class="entry-content"><p>Einfach und lecker.</p><p><b>Zutaten:</b></p><ul><li>1 kg Kartoffeln</li><li>2 EL Olivenöl</li><li>1 TL Salz</li></ul><p><b>Zubereitung:</b></p><ol><li>Kartoffeln würfeln und mit Öl und Salz mischen.</li><li>30 Minuten bei 200 °C backen.</li></ol></div></article></body></html>';
  await page.evaluate((h) => { location.hash = "u=" + encodeURIComponent("https://blog.example/ofenkartoffeln/") + "&t=" + encodeURIComponent(h); }, artHtml); await page.waitForTimeout(1500);
  for (let k = 0; k < 4; k++) { if (!(await page.$(".sheet"))) break; await page.keyboard.press("Escape"); await page.waitForTimeout(400); }
  bt = await page.innerText("body");
  check("Blog: Hinweis „Ohne Rezeptkarte gelesen“", /Ohne Rezeptkarte gelesen/.test(bt), bt.slice(0, 300));
  // ---- Haushalt teilen, Stufe 1 (12.12.2026)
  await page.evaluate(() => { const code = RezeptKern.paketKodieren({ v: 1, typ: "liste", von: "Lena", z: ["2 Zitronen", "Hafermilch"] }); location.hash = "l=" + code; }); await page.waitForTimeout(900);
  check("Geteilte Einkaufsliste: Vorschau mit Absender", /Einkaufsliste von Lena/.test(await page.innerText("body")));
  await klick('[data-a="teil-uebernehmen"]'); await page.waitForTimeout(400);
  check("Geteilte Einkaufsliste: Einträge übernommen", /Hafermilch/.test(await page.innerText("body")));
  await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 1); const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const rp = { v: 1, t: "Linsensuppe von Lena", z: ["200 g rote Linsen", "1 Zwiebel"], s: ["Zwiebel anbraten.", "Linsen dazugeben und 15 Minuten köcheln lassen."], p: 2 };
    location.hash = "w=" + RezeptKern.paketKodieren({ v: 1, typ: "woche", von: "Lena", tage: [{ d: key, r: [rp] }] }); }); await page.waitForTimeout(900);
  check("Geteilter Wochenplan: Vorschau", /Wochenplan von Lena/.test(await page.innerText("body")));
  await klick('[data-a="teil-uebernehmen"]'); await page.waitForTimeout(500); await klick('.tabbar [data-t="rezepte"]'); await page.waitForTimeout(300);
  const wt = await page.innerText("body");
  check("Geteilter Wochenplan: Rezept eingeplant (Diese Woche + Teilen)", /Diese Woche[\s\S]*Linsensuppe von Lena/.test(wt) && !!(await page.$('[data-a="share-plan"]')), wt.slice(0, 300));
  check("keine JavaScript-Fehler", errors.length === 0, errors);
  await page.screenshot({ path: path.join(require("os").tmpdir(), "einstellungen.png") });
  await browser.close(); srv.close();
  console.log(`${ok} bestanden, ${bad} fehlgeschlagen`);
  process.exit(bad ? 1 : 0);
})();
