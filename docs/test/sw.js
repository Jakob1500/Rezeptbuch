// Offline-Speicher der TEST-App – löscht nur eigene Speicher, nie die der echten App
const CACHE = "kombuese-test-20def0537a-6b318d30";
const DATEN = "kombuese-test-daten-6cbdfad4";
const FILES = ["./", "index.html", "manifest.webmanifest", "logo-k-180.png", "logo-k-192.png", "schriften/jakarta.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kombuese-test-") && k !== CACHE && k !== DATEN).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET") return;
  if (/\/(teilen\.html|t\/(index\.html)?)$/.test(u.pathname)) return; // Zwischenseite fürs Teilen: nie als App-Seite speichern
  if (/\.mp4$/.test(u.pathname)) return; // Safari lädt Videos stückweise (Range), das kann der Offline-Speicher nicht beantworten
  if (/\/(symbol|logo-test)\/|\/webapp-test\.html$|\/kurzbefehl(\.html$|\/)/.test(u.pathname)) return; // Symbol holt iOS direkt aus dem Netz; Nebenseiten nie als App-Seite speichern
  if (e.request.mode === "navigate" || /\/test\/(index\.html)?$/.test(u.pathname)) {
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("index.html", copy)); }
      return res;
    }).catch(() => caches.match("index.html").then(hit => hit || caches.match("./"))));
    return;
  }
  const gross = /(bls-suche|zutaten-welt|kuechen-modell|laeden-de)\.json$/.test(u.pathname) || /\/(bergamot|lesen|pdf|bilder|kueche|schriften)\/|\/sprache\/[^/]+js$/.test(u.pathname);
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && gross) { const copy = res.clone(); caches.open(DATEN).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
