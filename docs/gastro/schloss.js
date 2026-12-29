// Öffnet die verschlüsselten Gastro-Apps mit dem Zugangscode. Läuft auf der Startseite und im Service Worker
(function (raum) {
  "use strict";
  const ZEIGER = "kombuese-gastro-zeiger";
  const db = (art, f) => new Promise((ok, nein) => { const q = indexedDB.open("kombuese-gastro-schloss", 1); q.onupgradeneeded = () => q.result.createObjectStore("k"); q.onerror = () => nein(q.error); q.onsuccess = () => { const t = q.result.transaction("k", art), r = f(t.objectStore("k")); t.oncomplete = () => { q.result.close(); ok(r.result); }; t.onerror = () => { q.result.close(); nein(t.error); }; }; });
  const glatt = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const hol = async (u, art) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error("netz"); return r[art](); };
  async function schluessel(code, salz) {
    const roh = await crypto.subtle.importKey("raw", new TextEncoder().encode(glatt(code)), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salz, iterations: 600000 }, roh, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  }
  const aktuell = async () => { const c = await caches.open(ZEIGER), r = await c.match("/kombuese-gastro-stand"); return r ? r.text() : ""; };
  /** Paket holen, entschlüsseln, ablegen. Erst wenn alles da ist, zeigt der Zeiger auf die neue Fassung */
  async function auspacken(B, stand, key) {
    const d = new Uint8Array(await hol(B + "paket.bin?" + stand.v, "arrayBuffer")); let klar; try { klar = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: d.slice(0, 12) }, key, d.slice(12))); } catch (e) { throw new Error("code"); }
    const n = new DataView(klar.buffer).getUint32(0), index = JSON.parse(new TextDecoder().decode(klar.slice(4, 4 + n))), name = "kombuese-gastro-" + stand.v, c = await caches.open(name);
    for (const [pfad, typ, von, bis] of index) await c.put(B + pfad, new Response(klar.slice(4 + n + von, 4 + n + bis), { headers: { "Content-Type": typ } }));
    await (await caches.open(ZEIGER)).put("/kombuese-gastro-stand", new Response(name)); for (const k of await caches.keys()) if (/^kombuese-gastro-[0-9a-f]{12}$/.test(k) && k !== name) await caches.delete(k);
  }
  const sperren = async () => { await db("readwrite", s => s.clear()); for (const k of await caches.keys()) if (/^kombuese-gastro-/.test(k)) await caches.delete(k); };
  raum.Schloss = {
    aktuell, sperren,
    async oeffnen(B, code) { const stand = await hol(B + "stand.json", "json"), key = await schluessel(code, Uint8Array.from(stand.salz.match(/../g).map(x => parseInt(x, 16)))); await auspacken(B, stand, key); await db("readwrite", s => s.put(key, "key")); },
    /** Neue Fassung im Hintergrund. Passt der alte Code nicht mehr, wird wieder gefragt */
    async neu(B) { const stand = await hol(B + "stand.json", "json"); if (await aktuell() === "kombuese-gastro-" + stand.v) return; const key = await db("readonly", s => s.get("key")); if (!key) return; try { await auspacken(B, stand, key); } catch (e) { if (e.message === "code") await sperren(); } }
  };
})(self);
