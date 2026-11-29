# ADR-034 — OFF-zoekopdracht via expliciete knoppen, paginatie ("Meer laden") en categorie-filter (feedback na #48/#97)

- **Status:** voorgesteld (owner-feedback na implementatie van #48 t/m #97)
- **Context:** in het koppelen/zoeken-sheet werd bij elke letter (debounce 350 ms) een OFF-search-request afgevuurd — dat leidde tot vertraging, timeouts en 429/rate-limits. De resultatenlijst was bovendien begrensd tot `page_size=8`, waardoor het juiste product (bv. de groente zelf bij "courgette") niet altijd in de eerste 8 zat. En een zoekterm als "courgette" gaf vooral maaltijden/soepen/sauzen mét courgette, niet de groente zelf.

## Besluiten
1. **Geen request per toetsaanslag meer.** Ophalen gebeurt alleen via expliciete knoppen: EAN-veld → knop **"Opzoeken"** (Enter werkt ook) via `/api/v2/product/{ean}.json`; zoekveld → knop **"Zoeken"** (Enter werkt ook). Bij openen van het sheet wordt het zoekveld nog wel vooringevuld met de productnaam, maar er wordt niet automatisch gezocht. De debounce (`offSearchSoon`, 350 ms) is verwijderd; `offSearch`/`offLookup` houden de sequence-counter + auto-retry (#91) en strikte naam/merk/EAN-filter (#93).
2. **Paginatie.** `SEARCH_PAGE_SIZE` 8 → 20; nieuwe `searchProductsPaged(terms, page, category)` → `{ results, count, page }` (`parseSearchMeta`). De resultatenlijst toont "{n} van {total} resultaten" en een knop **"Meer laden"** (zichtbaar zolang `results.length < count`) die pagina N+1 opvraagt (`&page=N` op het v1 CGI-endpoint) en bijlaadt met dedupe per EAN (`offSearchMore` → `offSearch(q, { append: true })`).
3. **Categorie-filter + ranking.** Nieuwe `OFF.OFF_CATEGORIES` (alle categorieën, groente, fruit, vlees, vis & zeevruchten, zuivel & eieren, brood & graanproducten, broodbeleg, dranken, snacks) als `<select>` in het sheet. Gekozen categorie wordt server-side meegegeven via v1-CGI tag-params: `tagtype_0=categories_tags&tag_contains_0=contains&tag_0=en:vegetables` (alleen ids uit de allowlist `OFF_CATEGORIES` worden doorgelaten in `searchUrl`). Daarnaast sorteert `rankResults` de (gefilterde) resultaten stabiel: exacte naam match eerst, dan prefix, dan merk — zodat "courgette" de groente zelf bovenaan zet.
4. **Ongewijzigd:** v1 CGI-endpoint als productie-search (#97/ADR-033), `ts`-cachebuster (#93), `cache: 'no-store'` + `Accept: application/json` + `mode: 'cors'` zonder User-Agent (#87), URL-allowlists (`assertApiUrl`, `imgUrlAllowed`), `JSON.parse`-only, numerieke validatie, EAN-8 20–29 restricted-circulation multi-match, diagnose-paneel (#89), security-regel: nooit `innerHTML`/`eval` met remote data.

## Gevolgen
- `src/openFoodFacts.js`: `SEARCH_PAGE_SIZE=20`, `OFF_CATEGORIES`, `searchUrl(terms, { page, category })`, `parseSearchMeta`, `searchProductsPaged`, `rankResults`; exports aangevuld.
- `src/state/store.js`: `offDraft` krijgt `page/count/cat/loadingMore`; `offSearch(q, { append, cat })` met paginatie + ranking + dedupe; `offSearchMore()`; `offSearchSoon` verwijderd; `openOffLink` vult alleen voor (geen auto-zoek); ctx-lijst: `offSearchSoon` → `offSearchMore`.
- `src/ui/components.jsx`: knoppen "Opzoeken"/"Zoeken", categorie-`<select>`, teller "{n} van {total} resultaten" + "Meer laden".
- i18n nl/en/fr/de: nieuwe sleutels (Opzoeken, Zoeken, Meer laden, Laden…, {n} van {total} resultaten, categorie-labels, …).
- Tests (`tools/test-open-food-facts.cjs`): page_size 20, `page`/`tag_0`-params, `searchProductsPaged`/`rankResults`/`parseSearchMeta`, UI: geen fetch bij typen/openen, wel bij knop; "Meer laden" laadt pagina 2 bij; categorie-select voegt tag-params toe.
- SPECS.md bijgewerkt; ADR-034. Cache-bump: `CACHE_VERSION` → `weekmenu-app-v37`, `?v=37` in `index.html`.

## Vervolg
Na deployen: "courgette" + categorie groente → de groente zelf bovenaan; "Meer laden" toont meer dan 20 resultaten; per letter typen vuurt geen request af (zie diagnose-log: geen `/cgi/search.pl`-calls bij typen).
