# ADR-032 — OFF search: minimale v2-params in productie, EAN-in-zoekveld via product-endpoint (issue #95)

- **Status:** geaccepteerd (owner-feedback in issue #95, diagnose-log #94 op de telefoon)
- **Context:** de #94-log op de telefoon (GitHub Pages) liet beslissend zien:
  - `fetch GET search (huidig)` → HTTP 200, **8 resultaten voor "Appelstroop" die géén appelstroop zijn** (`Fromage Blanc Nature[6111246721261] | sidi ali [6111035000430] | Eau minérale naturelle [6111035000058]`) — ook mét de `ts`-cachebuster uit #93. Conclusie: geen cache; `/api/v2/search?action=process&search_terms=…&search_simple=1&json=1&…` negeert de `search_terms` **server-side** (de v1-params `action=process`/`json=1`/`search_simple=1` zijn de hoofdverdachte) en stuurt een ongerelateerde standaardlijst.
  - `fetch GET product (EAN uit veld)` → HTTP 200, `gevonden: Appelstroop [8718452811878]` — het product-endpoint `/api/v2/product/{ean}.json` werkt wél (precies de EAN die de eigenaar verwachtte).
  - Daarnaast veel gefaalde requests (vermoedelijk 429 rate-limit): de auto-zoekopdracht vuurde per letter een request + retries af.

## Besluiten
1. **Productie-search = minimale v2-params.** `searchUrl` = `/api/v2/search?search_terms=…&page_size=8&fields=…&ts=<Date.now()>` (zonder `action=process`/`search_simple=1`/`json=1`; `ts` = cachebuster uit #93). De oude paramset blijft als probe beschikbaar (`search-legacy`), plus een v1-probe (`search-v1` via `/cgi/search.pl?action=process&…`), zodat op het toestel te zien is welk endpoint correcte resultaten geeft.
2. **EAN in het zoekveld → direct product-lookup.** Een valide EAN (8/12/13 cijfers) als zoekterm doet geen search maar `lookupEan` (het endpoint dat bewezen werkt), met dezelfde netwerk-retry (ADR-030).
3. **Debounce op de zoekinput (350 ms)** (`offSearchSoon`), zodat per letter niet meteen een request + retries wordt afgevuurd — minder 429/"gefaalde requests".
4. **Probes loggen `count` + eerste 3 resultaten met `naam [EAN]`** per endpoint-variant, zodat de log exact laat zien wat OFF teruggeeft.

## Gevolgen
- `src/openFoodFacts.js`: `searchUrl` (minimaal v2 + ts), `searchUrlLegacy`, `searchUrlV1` (+ `searchProductsLegacy`/`searchProductsV1`); `DIAG_PROBES` nu 13 stuks (search-plain vervangen door search-legacy + search-v1); `runDiag` logt count + namen per search-variant; exports bijgewerkt.
- `src/state/store.js`: `offSearch` → bij valide EAN direct `offLookup(query)`; `offSearchSoon` (debounce 350 ms) + in ctx; zoekinput gebruikt `offSearchSoon`.
- `src/ui/components.jsx`: zoekinput `onChange` → `offSearchSoon`.
- i18n nl/en/fr/de: label `fetch GET search (plain v2)` vervangen door `fetch GET search (oude params)` + `fetch GET search (v1 cgi)`.
- Tests (`tools/test-open-food-facts.cjs`): exports incl. legacy/v1; DIAG_PROBES = 13; productie-URL zonder action=process + mét ts; search-legacy/search-v1 probes (count + namen in log); fake search-responses met `count`; UI: 13 probe-knoppen; EAN-in-zoekveld → product-endpoint (geen search-call) en direct resultaat "Appelstroop [8718452811878]" met Kies.
- SPECS.md bijgewerkt; ADR-032. Cache-bump: `CACHE_VERSION` → `weekmenu-app-v35`, `?v=35` in `index.html` (8 refs).

## Vervolg
Na deployen: zoeken op "appelstroop" moet nu appelstroop-resultaten tonen (incl. EAN 8718452811878). Als dat niet zo is, vergelijkt de log van `search-legacy`/`search-v1` in het diagnose-paneel de endpoint-varianten direct op het toestel.
