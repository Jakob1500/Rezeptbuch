// Offline-Speicher der App (nur eigene Dateien, keine fremden Abrufe)
const CACHE = "rezeptbuch-0.9.9-myae9ejd";
const DATEN = "rezeptbuch-daten-7a3b2a5de0";
const FILES = ["./", "index.html", "manifest.webmanifest", "logo-k.svg", "logo-k-180.png", "logo-k-192.png", "schriften/jakarta.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^rezeptbuch-/.test(k) && k !== CACHE && k !== DATEN).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET") return;
  if (/\/gastro\//.test(u.pathname)) return; // Kombüse Gastro und das Dashboard sind eigene Apps mit eigenem Speicher
  if (/\/test\//.test(u.pathname)) return; // Test-App (/test/) hat ihren eigenen Offline-Speicher – nie in den der echten App übernehmen
  // Die App selbst: mit Internet immer die neueste Fassung (unverändert = nur kurze Rückfrage, kein neuer Download), ohne Internet die gespeicherte
  // Zwischenseite fürs Teilen (15.12.2026): immer frisch aus dem Netz, nie als App-Seite speichern
  if (/\/(teilen\.html|t\/(index\.html)?)$/.test(u.pathname)) return;
  if (/\/kurzbefehl\//.test(u.pathname)) return; // ein Download, nie als App-Seite speichern
  if (/\.mp4$/.test(u.pathname)) return; // Safari lädt Videos stückweise (Range), das kann der Offline-Speicher nicht beantworten
  if (e.request.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname)) {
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
