// Kombüse Gastro: zeigt die entschlüsselten Dateien von diesem Gerät. Ohne Code gibt es nur die Startseite
importScripts("schloss.js");
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), B = self.registration.scope; if (e.request.method !== "GET" || !u.href.startsWith(B)) return;
  const rest = u.href.slice(B.length).replace(/[?#].*$/, "");
  if (/^(stand\.json|paket\.bin|schloss\.js|sw\.js)$/.test(rest)) return;
  if (/^lesen\//.test(rest)) { e.respondWith(caches.open("kombuese-gastro-lesen").then(c => c.match(B + rest).then(x => x || fetch(e.request).then(r => { if (r.ok) c.put(B + rest, r.clone()); return r; })))); return; }
  const start = e.request.mode === "navigate", pfad = !rest || rest.endsWith("/") ? rest + "index.html" : rest;
  if (start) e.waitUntil(Schloss.neu(B).catch(() => {}));
  e.respondWith(Schloss.aktuell().then(async n => (n && await (await caches.open(n)).match(B + pfad)) || fetch(e.request)));
});
