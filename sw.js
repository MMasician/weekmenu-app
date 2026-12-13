/* Service worker: cache-first app shell zodat de geinstalleerde app volledig offline werkt.
   Bij een nieuwe release CACHE_VERSION ophogen. */
const CACHE_VERSION = "weekmenu-app-v47"; // ADR-045: voedingswaarden in weekmenu-detail met gekozen of-optie (was v46) // ADR-044: gelockte vrije tekst telt mee in boodschappen-scope + of-relaties als inklapbare tag + scrollbaar dagdetail + app-kop weg (was v45) // ADR-041/042/043: weekmenu drag-wissel + sublocaties + handmatige EAN (was v44) // ADR-040: voedingswaarden per gerecht + eenheid-fallback + verpakkingseenheid (was v43) // ADR-039: voorraad read-only/edit uitgekleed + roze tekort + bugfix voorgevinkt tekort (was v42) // ADR-037-fix: orGroup blijft behouden bij invullen naam of hoeveelheid in edit-modus (was v40) // ADR-037: of-relaties als aparte productregels (orGroup) + keuze per dag + boodschappenregel met ❗ (was v39) // ADR-036: consistente UI (titelbalken, klapsecties, deel/taal-pulldowns met SVG-vlaggen, accent-variabelen per thema) (was v38) // ADR-035: diagnose-paneel verwijderd, varianten per product, foto bij naam in 3 tabs, Meer laden onderaan (was v37) // ADR-034: OFF-zoekopdracht via knoppen + paginatie + categorie-filter (was v36) // #97: OFF-search standaard naar v1 CGI (/cgi/search.pl) na timeouts/429 op /api/v2/search // #95: OFF-search met minimale v2-params + EAN-in-zoekveld via product-endpoint + debounce // #93: ts-cachebuster op OFF-search + strikte zoekfilter + extra diagnose-probes // #91: auto-retry bij OFF-netwerkfout + diagnose-foto-URL fix // #89: split-sheet sluitknoppen gefixt + OFF diagnose-paneel // #48-fix: cross-origin API-calls (Open Food Facts) niet meer uit de app-shell-cache bedienen; #87: OFF-fetch zonder User-Agent-header + expliciete 429/CORS-meldingen
const sw = /** @type {ServiceWorkerGlobalScope} */ (/** @type {unknown} */ (self));
const APP_SHELL = [
  "./",
  "index.html",
  "styles.css",
  "manifest.webmanifest",
  "src/app.js",
  "src/productNormalisatie.js",
  "src/timetags.js",
  "src/gerechtFotos.js",
  "src/openFoodFacts.js",
  "vendor/react.min.js",
  "vendor/react-dom.min.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
];

sw.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)).then(() => sw.skipWaiting())
  );
});

sw.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => sw.clients.claim())
  );
});

sw.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // Alleen same-origin (app shell) wordt uit de cache bediend. Cross-origin requests
  // (bv. Open Food Facts API met query-parameters) gaan áltijd naar het netwerk:
  // met ignoreSearch zou de eerste search-response voor élke query worden hergebruikt.
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        // App-shell bijwerken op de achtergrond.
        const copy = response.clone();
        caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy)).catch(() => {});
        return response;
      });
    }).catch(() => caches.match("./"))
  );
});
