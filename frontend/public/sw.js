/*
 * ClimbConnect – Service Worker für die Offline-Nutzung (#358).
 *
 * Idee: Alles, was man sich online angesehen hat (Gebiete, Sektoren, Routen, Topos, Bilder),
 * wird nebenbei gespeichert. Ohne Handyempfang am Fels zeigt die App dann diese letzte Version.
 *
 * - Seite (index.html): erst Netz, sonst gespeicherte Version → die App startet auch offline.
 * - App-Dateien (JS/CSS/Schriften, haben Hash im Namen): gespeicherte Version, sonst Netz.
 * - Öffentliche Gebietsdaten (API): erst Netz, sonst gespeichert. Antworten aus dem Speicher
 *   tragen den Header "X-CC-Offline: 1", damit die App „Offline – gespeicherter Stand“ anzeigt.
 * - Bilder (/uploads, /assets): gespeichert, sonst Netz.
 * - Persönliches (Logbuch, Termine, Profil, Login) und alles außer GET wird NIE gespeichert.
 *
 * Kein Paket nötig – bewusst klein gehalten. Neue Version: CACHE_VERSION erhöhen.
 */
const CACHE_VERSION = 'v1';
const SHELL = `cc-shell-${CACHE_VERSION}`;
const STATIC = `cc-static-${CACHE_VERSION}`;
const API = `cc-api-${CACHE_VERSION}`;
const IMAGES = `cc-images-${CACHE_VERSION}`;
const KNOWN = [SHELL, STATIC, API, IMAGES];

/** Höchstzahl gespeicherter Einträge pro Speicher – älteste fliegen zuerst raus. */
const LIMITS = { [STATIC]: 150, [API]: 400, [IMAGES]: 300 };

/**
 * Öffentliche Lese-Endpunkte, die offline verfügbar sein sollen.
 * Absichtlich NICHT dabei: Wetter (veraltet wäre irreführend), Termine, Benutzer, Fortschritt.
 */
const PUBLIC_API = [
  /^\/api\/areas$/,                         // Gebietsliste (mit Query)
  /^\/api\/areas\/\d+$/,                    // Gebiet
  /^\/api\/areas\/\d+\/sectors$/,           // Sektoren eines Gebiets
  /^\/api\/sectors\/\d+\/(routes|topos)$/,  // Routen und Topos eines Sektors
  /^\/api\/routes$/,                        // Routensuche
  /^\/api\/routes\/\d+$/,                   // Route
  /^\/api\/routes\/\d+\/community-grade$/,  // Community-Grad
  /^\/api\/routes\/styles$/,
  /^\/api\/grades$/
];

self.addEventListener('install', event => {
  // Die Startseite gleich mitnehmen, damit die App beim ersten Offline-Start schon geht
  event.waitUntil(caches.open(SHELL).then(c => c.add('/index.html')).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  // Speicher alter Versionen löschen
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('cc-') && !KNOWN.includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/** Von der App: beim Abmelden alle gespeicherten Daten löschen. */
self.addEventListener('message', event => {
  if (event.data === 'cc-clear') {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('cc-')).map(k => caches.delete(k)))));
  }
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Kartenkacheln, Open-Meteo usw. nicht anfassen

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL, '/index.html'));
  } else if (url.pathname.startsWith('/api/')) {
    if (PUBLIC_API.some(rule => rule.test(url.pathname))) event.respondWith(networkFirst(request, API));
  } else if (url.pathname.startsWith('/uploads/') || url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request, IMAGES));
  } else if (/\.(?:js|css|woff2?|ttf|svg|ico|png|webmanifest)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(request, STATIC));
  }
});

/** Erst Netz; klappt das nicht, die gespeicherte Antwort (markiert mit X-CC-Offline). */
async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(fallbackUrl ?? request, response.clone());
      trim(cacheName);
    }
    return response;
  } catch (err) {
    const cached = await cache.match(fallbackUrl ?? request);
    if (!cached) throw err;
    return markOffline(cached);
  }
}

/** Gespeicherte Antwort, sonst Netz (und dann speichern). */
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    trim(cacheName);
  }
  return response;
}

/** Kopie der Antwort mit dem Header X-CC-Offline: 1. */
async function markOffline(response) {
  const headers = new Headers(response.headers);
  headers.set('X-CC-Offline', '1');
  return new Response(await response.blob(), { status: response.status, statusText: response.statusText, headers });
}

/** Älteste Einträge löschen, wenn ein Speicher zu groß wird. */
async function trim(cacheName) {
  const limit = LIMITS[cacheName];
  if (!limit) return;
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - limit))) await cache.delete(key);
}
