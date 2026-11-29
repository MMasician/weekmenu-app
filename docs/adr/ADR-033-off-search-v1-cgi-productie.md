# ADR-033 — OFF search in productie naar v1 CGI-endpoint `/cgi/search.pl` (issue #97)

- **Status:** geaccepteerd (owner-feedback in issue #97, diagnose-log na v35 op de telefoon)
- **Context:** na mergen van #96 (v35, ADR-032) falen veel search-queries in productie regelmatig met timeouts of rate-limit (429) via `/api/v2/search`. Van de 13 diagnose-knoppen werkt er precies één:
  - `fetch GET search (v1 cgi)` → HTTP 200, `count=64, 8 resultaten voor "appelstroop": Rinse appelstroop [8710742020076] | Rinse Appelstroop [20473587] | appelstroop [8710400003137]` — correcte, gerelateerde resultaten.
  - Alle andere knoppen (incl. beide `/api/v2/search`-varianten) falen of geven verkeerde resultaten.

## Besluiten
1. **Productie-search = v1 CGI-endpoint.** `searchUrl` = `/cgi/search.pl?action=process&search_terms=…&search_simple=1&json=1&page_size=8&fields=…&ts=<Date.now()>` — exact de paramset van de werkende probe, binnen de bestaande allowlist (`world.openfoodfacts.org` only; `assertApiUrl` ongewijzigd). De responsevorm `{ count, products: [...] }` is identiek, dus `parseSearchResponse`/`searchProducts` blijven ongewijzigd; `ts` = cachebuster (#93).
2. **v2 blijft als vergelijkings-probe.** `searchUrlV2` = `/api/v2/search?search_terms=…&page_size=8&fields=…&ts=…` (minimale v2-params, de productie van #96) met probe-knop `fetch GET search (v2 api)` (kind `search-v2`); `search-legacy` (v2 + v1-isms) blijft. `DIAG_PROBES` blijft 13 stuks.
3. **Ongewijzigd:** EAN-in-zoekveld → direct product-lookup via `/api/v2/product/{ean}.json` (#95; werkte in de #94-log), debounce 350 ms op de zoekinput, auto-retry bij netwerkfout met [1200, 3500, 8000] ms (ADR-030), strikte filter op naam/merk/EAN (#93), geen User-Agent-header + `Accept: application/json` + `mode: 'cors'` + `cache: 'no-store'` (#87).

## Gevolgen
- `src/openFoodFacts.js`: `searchUrl` nu v1 CGI; `searchUrlV1`/`searchProductsV1` vervangen door `searchUrlV2`/`searchProductsV2`; probe `search-v1` → `search-v2`; `runDiag` en exports bijgewerkt.
- i18n nl/en/fr/de: probe-label `fetch GET search (v1 cgi)` → `fetch GET search (v2 api)`.
- Tests (`tools/test-open-food-facts.cjs`): fake fetch serveert `/cgi/search.pl` (productie) én `/api/v2/search` (v2-probe); URL-assertions van productie-search naar `/cgi/search.pl`; exports/probe-checks naar v2; UI-checks: auto-zoek → `/cgi/search.pl`, probe-knop `fetch GET search (v2 api)`.
- SPECS.md bijgewerkt; ADR-033. Cache-bump: `CACHE_VERSION` → `weekmenu-app-v36`, `?v=36` in `index.html` (8 refs).

## Vervolg
Na deployen: zoeken op "appelstroop" moet appelstroop-resultaten tonen (bv. EAN 8718452811878) zonder timeouts/429. Als `/api/v2/product/{ean}.json` (EAN-lookup) óók 429't, is een v0/v1-product-endpoint de volgende stap — nu bewust niet gewijzigd. Bij nieuwe problemen vergelijkt de log van `huidig` vs `v2 api` de endpoints direct op het toestel.
