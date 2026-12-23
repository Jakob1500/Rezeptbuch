// Haushalt-Kern: Zusammenführen ohne Server. node tests/haushalt.test.js
const H = require("../kern/haushalt-kern.js"); let ok = 0, bad = 0;
const check = (n, b, x) => { if (b) ok++; else { bad++; console.log("✗ " + n, x === undefined ? "" : JSON.stringify(x)); } };
const S0 = () => ({ pantry: { reis: { have: true, g: 1000 } }, shopping: { list: [{ id: "r1", servings: 2 }], done: {}, extra: [{ t: "Tee", at: 5 }], gaenge: { tee: "Getränke" } }, plan: { "2026-12-24": ["r1"] } });
const kl = x => JSON.parse(JSON.stringify(x));
let a = H.erfassen(null, S0(), "A", 100).stand;
check("Hin und zurück gleich", H.text(H.anwenden(a, S0()).pantry) === H.text(S0().pantry) && H.anwenden(a, S0()).plan["2026-12-24"][0] === "r1" && H.anwenden(a, S0()).shopping.gaenge.tee === "Getränke");
check("Ohne Änderung kein neuer Stempel", H.erfassen(a, S0(), "A", 200).geaendert === 0);
let sB = S0(); sB.shopping.done.reis = true; let b = H.erfassen(a, sB, "B", 200).stand;
let sA = S0(); sA.shopping.extra = []; let a2 = H.erfassen(a, sA, "A", 210).stand;
let m = H.anwenden(H.mischen(a2, b), {}); check("Haken von B und Löschen von A bleiben beide", m.shopping.done.reis && !m.shopping.extra.length, m.shopping);
let alt = H.anwenden(H.mischen(a, a2), {}); check("Gelöschtes kommt nicht zurück", !alt.shopping.extra.length);
// Zufall: Reihenfolge und Wiederholung egal
let r = 42; const z = n => (r = (r * 1103515245 + 12345) & 0x7fffffff) % n;
for (let i = 0; i < 500; i++) {
  const st = ["A", "B", "C"].map(g => { let s = S0(), x = H.erfassen(null, s, g, 100).stand; for (let k = 0; k < 6; k++) { const w = z(5); if (w === 0) s.pantry["z" + z(4)] = { g: z(9) }; if (w === 1) delete s.pantry["z" + z(4)]; if (w === 2) s.shopping.done["k" + z(3)] = !!z(2); if (w === 3) s.plan["2026-12-2" + z(9)] = ["r" + z(3)]; if (w === 4) s.shopping.extra = z(2) ? [{ t: "Tee", at: 5 }] : []; x = H.erfassen(x, kl(s), g, 100 + z(40)).stand; } return x; });
  const p = H.text(H.mischen(H.mischen(st[0], st[1]), st[2])), q = H.text(H.mischen(st[2], H.mischen(st[1], st[0])));
  if (p !== q || H.text(H.mischen(JSON.parse(p), st[1])) !== p) { check("Zufall " + i, false); break; } if (i === 499) check("500 Zufallsfälle: Reihenfolge und Wiederholung egal", true);
}
(async () => {
  // Nachgebauter Anbieter: nur ein Datenpaket mit Marke
  let d = null, marke = 0; const srv = { holen: async () => ({ daten: d, marke }), schicken: async (x, mk) => { if (mk !== marke) return false; d = x; marke++; return true; } };
  const A = S0(), B = S0(); let ra = await H.abgleichen(srv, null, A, "A", 1000); B.pantry = {}; B.shopping = { list: [], done: {}, extra: [] }; B.plan = {}; let rb = await H.abgleichen(srv, null, B, "B", 1001);
  check("Zweites Gerät tritt bei und bekommt alles", rb.app.pantry.reis && rb.app.shopping.list.length === 1);
  const A2 = Object.assign({}, ra.app), B2 = Object.assign({}, rb.app); A2.shopping.done.reis = true; B2.shopping.extra.push({ t: "Brot", at: 9 });
  const [x, y] = await Promise.all([H.abgleichen(srv, ra.stand, A2, "A", 2000), H.abgleichen(srv, rb.stand, B2, "B", 2000)]); const e = await H.abgleichen(srv, x.stand, x.app, "A", 3000);
  check("Gleichzeitig geändert: nichts geht verloren", e.app.shopping.done.reis && e.app.shopping.extra.some(q => q.t === "Brot"), e.app.shopping);
  // Verschlüsselt: Anbieter sieht keinen Klartext
  const wc = require("crypto").webcrypto, key = await wc.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const schloss = { zu: async t => { const iv = wc.getRandomValues(new Uint8Array(12)); const c = await wc.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(t)); return Buffer.from(iv).toString("base64") + "." + Buffer.from(c).toString("base64"); }, auf: async s => { const [i, c] = s.split("."); return new TextDecoder().decode(await wc.subtle.decrypt({ name: "AES-GCM", iv: Buffer.from(i, "base64") }, key, Buffer.from(c, "base64"))); } };
  d = null; marke = 0; await H.abgleichen(srv, null, S0(), "A", 1, schloss); check("Mit Verschlüsselung liegt beim Anbieter kein Klartext", !/vorrat|einkauf|servings/.test(d)); const f = await H.abgleichen(srv, null, { pantry: {} }, "B", 2, schloss); check("… und das andere Gerät liest es", !!f.app.pantry.reis);
  check("Neuere Fassung wird abgelehnt statt zerstört", (() => { try { H.mischen({ v: 2, eintraege: {} }, a); return false; } catch (x) { return true; } })());
  console.log(`Haushalt-Kern: ${ok} bestanden, ${bad} fehlgeschlagen`); process.exit(bad ? 1 : 0);
})();
