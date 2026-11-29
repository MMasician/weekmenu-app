# ADR-031 — OFF-zoekresultaten niet query-gebaseerd: cache-buster + strikte filter + extra probes (issue #93)

- **Status:** geaccepteerd (owner-feedback in issue #93, na #92)
- **Context:** na ADR-030 (auto-retry) verschijnt er geen netwerkfout meer en komen er na enige tijd resultaten — maar altijd dezelfde 8 producten, ongeacht de zoektekst (bv. "appelstroop"), en een ingevoerde EAN lijkt niets te doen. De eigenaar wil dat zoeken op "appelstroop" minimaal EAN 8718452811878 oplevert. NB: vanuit de Vibe-sandbox is OFF niet bevraagbaar (geen externe netwerktoegang) — de in-app diagnose-probes op het toestel zijn de bron van waarheid.

## Besluiten
1. **Cache-buster op de search-URL (#93).** "Altijd dezelfde 8 producten" wijst op een cache die op pad keyed en de query negeert (ondanks `cache: 'no-store'` — sommige middleboxes/carrier-caches negeren dat). `searchUrl`/`searchUrlPlain` krijgen daarom `&ts=<Date.now()>`, zodat elke zoekopdracht een unieke URL heeft.
2. **Strikte app-side filter (#93).** De oude fallback (`bij geen naam-treffer de ongerelateerde OFF-lijst tonen`) is verwijderd: resultaten worden gefilterd op naam/merk/EAN van de zoekterm; bij geen treffer verschijnt "Geen resultaten — probeer een andere term of voer de EAN in." Zo zijn getoonde resultaten altijd gebaseerd op de zoektekst.
3. **Diagnose-probes uitgebreid (#93).** `fetch-search` logt nu de eerste 3 resultaten met `naam [ean]`, zodat op het toestel direct zichtbaar is WAT OFF teruggeeft. Nieuwe probes: `search-plain` (plain v2-URL zonder `action=process`/`search_simple`, ter vergelijking) en `product-ean` (lookup van de EAN die op dat moment in het EAN-veld staat — test de EAN-invoer direct). Totaal 12 probes.
4. **EAN-lookup ongewijzigd in code** (werkt in tests); op het toestel te verifiëren via de `product-ean`-probe en het EAN-veld (Enter). Bij transient falen retryt `offLookup` automatisch (ADR-030).

## Gevolgen
- `src/openFoodFacts.js`: `searchUrl`/`searchUrlPlain` met `&ts=`-cachebuster; `searchProductsPlain`; `runDiag`: `fetch-search`/`search-plain` loggen eerste 3 resultaten met naam+EAN, nieuw kind `product-ean` (gebruikt `opts.ean`); `DIAG_PROBES` nu 12 stuks; exports uitgebreid.
- `src/state/store.js`: `offSearch` filtert strikt op naam/merk/EAN (geen fallback-lijst); `runOffDiag` geeft `ean: offDraft.ean` mee.
- i18n nl/en/fr/de: 2 nieuwe probe-labels.
- Tests (`tools/test-open-food-facts.cjs`): exports incl. `searchUrlPlain`/`searchProductsPlain`/`runDiag`; DIAG_PROBES = 12; `fetch-search` detail bevat namen/eans; `search-plain` URL zonder action=process + met ts; `product-ean` geldige/ongeldige EAN; ts-cachebuster op searchUrl; UI: 12 probe-knoppen; strikte filter — zoekterm zonder treffer → "Geen resultaten" en geen ongerelateerde producten.
- SPECS.md bijgewerkt; ADR-031. Cache-bump: `CACHE_VERSION` → `weekmenu-app-v34`, `?v=34` in `index.html` (8 refs).

## Vervolg
Na deployen op de telefoon: zoeken op "appelstroop" — controleer of EAN 8718452811878 in de resultaten zit. Zo niet, dan draait de `fetch GET search (huidig)`-probe in het diagnose-paneel en toont die logregel welke producten OFF écht teruggeeft (naam + EAN) — plus de `search-plain`-variant ter vergelijking. Die log kun je hier terugkoppelen.
