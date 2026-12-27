// Texterkennung für Kassenbon und Rezeptfoto – läuft als eigener Hintergrundprozess komplett auf dem Gerät (24.12.2026).
// Tesseract (Apache-2.0) als WebAssembly aus tesseract.js-core 7.0.0, deutsche Daten aus tessdata_fast. Keine fremden Abrufe.
"use strict";
importScripts("werk-schutz.js");
let api = null, Kern = null;
const SIMD = (() => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } })();
async function start() {
  if (api) return;
  const datei = SIMD ? "tesseract-core-simd-lstm" : "tesseract-core-lstm";
  const [w, d] = await Promise.all([datei + ".wasm", "deu.traineddata"].map(f => fetch(f).then(r => { if (!r.ok) throw new Error("Datei fehlt: " + f); return r.arrayBuffer(); })));
  importScripts(datei + ".js");
  Kern = await self.TesseractCore({ wasmBinary: w, TesseractProgress: () => {} });
  Kern.FS.writeFile("./deu.traineddata", new Uint8Array(d));
  api = new Kern.TessBaseAPI(); if (api.Init(null, "deu", 1) === -1) throw new Error("Start fehlgeschlagen");
}
// Nur sicher gelesene Wörter innerhalb der Bonspalte behalten – Tischmuster und Schatten am Rand ergeben sonst Buchstabensalat
function sauber(tsv) {
  const w = tsv.split("\n").map(z => z.split("\t")).filter(f => f.length > 11 && f[0] === "5" && f[11].trim()).map(f => ({ z: f[2] + "." + f[3] + "." + f[4], x: +f[6], y: +f[7], b: +f[8], h: +f[9], c: +f[10], t: f[11].trim() }));
  const gut = w.filter(a => a.c >= 75 && a.t.replace(/[^A-Za-zÄÖÜäöüß0-9]/g, "").length >= 4); if (gut.length < 4) return [];
  const mitte = l => l.sort((a, b) => a - b)[l.length >> 1], hoch = mitte(gut.map(a => a.h)), preis = w.filter(a => a.c >= 60 && /^\d{1,3}[.,]\d{2}$/.test(a.t));
  const li = gut.map(a => a.x).sort((a, b) => a - b)[Math.floor(gut.length * 0.04)] - hoch * 1.5, re = Math.max(gut.map(a => a.x + a.b).sort((a, b) => b - a)[Math.floor(gut.length * 0.04)], preis.length ? mitte(preis.map(a => a.x + a.b)) : 0) + hoch * 3.2;
  const zeilen = new Map(); w.forEach(a => { if (a.x < li || a.x + a.b > re || a.h > hoch * 2.6 || a.h < hoch * 0.25 || a.c < (a.t.length < 3 ? 55 : 28)) return; if (!zeilen.has(a.z)) zeilen.set(a.z, []); zeilen.get(a.z).push(a); });
  const seite = tsv.split("\n").map(z => z.split("\t")).find(f => f[0] === "1"), H = seite ? +seite[9] : 1; // Lage als Anteil der Bildhöhe: so lassen sich Durchgänge in verschiedener Größe zusammenlegen
  return [...zeilen.values()].map(l => ({ t: l.map(a => a.t).join(" "), y: mitte(l.map(a => a.y + a.h / 2)) / H, h: hoch / H, c: Math.round(l.reduce((s, a) => s + a.c, 0) / l.length) }));
}
self.onmessage = async ev => {
  try {
    await start(); self.postMessage({ stand: "lesen" });
    Kern.FS.writeFile("/input", new Uint8Array(ev.data.bild)); api.SetVariable("tessedit_pageseg_mode", String(ev.data.psm || 6)); api.SetVariable("preserve_interword_spaces", "1");
    if (api.SetImageFile(1, 0) === 1) throw new Error("Bild nicht lesbar");
    api.Recognize(null); self.postMessage(ev.data.art === "rezept" ? { tsv: api.GetTSVText(0) } : (z => ({ text: z.map(l => l.t).join("\n"), zeilen: z }))(sauber(api.GetTSVText(0)))); // Rezeptseiten brauchen die Lage der Wörter: Titel, Spalten, Absätze (kern/foto-kern.js)
  } catch (e) { self.postMessage({ fehler: String(e && e.message || e) }); }
};
