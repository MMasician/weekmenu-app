# ADR-029 — Feedback-rondje na #88 (issue #89)

- **Status:** geaccepteerd (owner-feedback in issue #89)
- **Context:** na het mergen van #88 melden twee problemen: (1) het split-sheet kon niet worden gesloten/annuleerd ("Fout bij opstarten: Uncaught TypeError: setSplitFor is not a function" onderaan het scherm); (2) de OFF-zoekopdracht op productnaam faalt op de telefoon (GitHub Pages) nog steeds met "Failed to fetch", terwijl OFF-foto's via `<img>` soms wel laden. De eigenaar wil nu eerst het probleem oplossen met in-app testknoppen + zichtbare feedback (terug te koppelen in de Vibe-sessie), later een gebruiksvriendelijke eindversie.

## Besluiten
1. **Split-sheet sluitknoppen gefixt (#89).** `setSplitFor` was gedestructureerd in `src/ui/settingsTab.jsx` maar ontbrak in de ctx-return van `src/state/store.js`, waardoor ✕ / backdrop / "Annuleren" een TypeError gooiden (zichtbaar via de `window.onerror`-melding "Fout bij opstarten" in `index.html`). Nu toegevoegd aan de ctx-lijst; gescand: `setSplitFor` was het enige ontbrekende setter in de UI. Regression-tests: split-sheet sluiten via ✕, "Annuleren" en backdrop zonder fout en zonder split; merge-sheet ✕ idem.
2. **Diagnose-paneel in het OFF-sheet (#89).** Onder de resultaten van "EAN koppelen / zoeken" zit een "Diagnose tonen/verbergen"-knop; bij een OFF-fout klapt het paneel automatisch open. Tien testknoppen (`OFF.DIAG_PROBES`), elk voert `OFF.runDiag(kind, { q, imgUrl })` uit en schrijft een logregel `{ OK/FOUT · tijd · HTTP-status · label · detail }` naar `offDiag` (sessie-only, max 30 regels, knop "Log wissen"):
   - `fetch-search` — huidige productiepath (GET `/api/v2/search` via `fetchJson`: Accept + `mode:'cors'` + `no-store`, geen UA)
   - `fetch-bare` — zelfde GET maar zonder headers (pure simple request)
   - `fetch-product` — GET `/api/v2/product/{ean}.json`
   - `fetch-nocors` — `mode:'no-cors'` → opaque response (netwerk bereikbaar, body niet leesbaar)
   - `fetch-head` — HEAD zonder headers
   - `xhr-search` — XMLHttpRequest GET (15 s timeout; rapporteert of `responseText` leesbaar is)
   - `fetch-img` — foto als blob via `downloadImage` (images.openfoodfacts.org)
   - `img-tag` — `new Image()` (laden via `<img>` vereist geen CORS — verklaart waarom foto's soms wel werken)
   - `same-origin` — fetch van `manifest.webmanifest` (controle: app zelf + fetch + SW werken wel)
   - `env` — url, `navigator.onLine`, connection, service-worker-controller, caches
   Alle probes blijven binnen de bestaande allowlists (alleen `world.openfoodfacts.org` / `images.openfoodfacts.org`; same-origin gebruikt een relatieve URL). Geen tips in beeld — alleen de meetresultaten.
3. **Sessie-only diagnose-log.** `offDiag`/`offDiagOpen`/`offDiagBusy` zijn deliberately niet gepersisteerd (niet in `saveState`); na herladen is de log leeg.

## Gevolgen
- `src/state/store.js`: `setSplitFor` in ctx; nieuwe state `offDiag/offDiagOpen/offDiagBusy` + `runOffDiag`/`clearOffDiag` (+ ctx); bij OFF-fout in het sheet (`offLookup`/`offSearch` catch) klapt het diagnose-paneel automatisch open (`setOffDiagOpen(true)`).
- `src/openFoodFacts.js`: `DIAG_PROBES`, `DIAG_IMG_URL`, `runDiag(kind, opts)` (+ exports).
- `src/ui/components.jsx`: diagnose-paneel in het koppelen/zoeken-sheet (toggle + 10 probe-knoppen + scrollbare resultatlog + "Log wissen").
- i18n nl/en/fr/de: 14 nieuwe sleutels (toggle/log/probe-labels).
- Tests: `test-product-normalisatie.cjs` (#89: split/merge-sheet sluiten zonder TypeError), `test-open-food-facts.cjs` (#89: 13 module-checks voor `runDiag` incl. 429/"Failed to fetch"/no-cors/HEAD/XHR/img/env + UI: paneel open, probe-log, auto-open bij fout, "Log wissen").
- SPECS.md bijgewerkt; ADR-029. Cache-bump: `CACHE_VERSION` → `weekmenu-app-v32`, `?v=32` in `index.html` (8 refs).

## Vervolg (na terugkoppeling van de diagnose-resultaten)
Op basis van welke probe(s) op het toestel van de eigenaar werken, wordt de productie-zoekopdracht (`offSearch`/`offLookup`) aangepast naar een werkende variant (ADR-030).
