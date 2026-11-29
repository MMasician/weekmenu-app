# ADR-030 — OFF diagnose-resultaten verwerkt: auto-retry bij netwerkfout (issue #91)

- **Status:** geaccepteerd (owner-feedback in issue #91, diagnose-log uit issue #89)
- **Context:** de diagnose-probes uit ADR-029 (#89) draaiden op de telefoon (GitHub Pages) en lieten zien: álle API-probes lukken — `fetch GET search` HTTP 200 met 8 resultaten, fetch zonder headers leesbaar, product/EAN 200, HEAD 200, XHR responseText leesbaar, no-cors opaque, same-origin manifest 200, `onLine=true`, `conn=4g`, SW actief. Alleen de auto-zoekopdracht bij het openen van het "EAN koppelen / zoeken"-sheet (en een directe "Probeer opnieuw") faalde met "Failed to fetch". Conclusie: CORS/netwerk is in orde; de request faalt alleen in het moment vlak na openen van het sheet/app (waarschijnlijk net na de service-worker-update bij deployen). Dezelfde request minuten later lukt wel. De foto-probes gaven 404/`onerror` doordat de ingebouwde test-URL (`.../871/845/230/4653/front_nl.400.jpg`) niet bestaat — de images-host zelf is wél bereikbaar.

## Besluiten
1. **Auto-retry bij netwerkfout (#91).** `offSearch` en `offLookup` (`src/state/store.js`) proberen het request automatisch opnieuw bij een netwerkfout ("Failed to fetch" / "geen response") met oplopende wachttijd `OFF_RETRY_DELAYS_MS = [1200, 3500, 8000]` (te overrulen via `globalThis.__OFF_RETRY_DELAYS_MS`, oa. voor tests). Niet retrien bij 429/rate-limit, validatiefouten of `navigator.onLine === false`. Een sequence-counter (`offReqSeq`) zorgt dat alleen de nieuwste zoek/lookup staat zet en retries van verouderde requests stoppen. Zo herstelt een tijdelijke mislukking vlak na openen vanzelf.
2. **Foto-probes gebruiken een echte foto-URL (#91).** `runOffDiag` geeft `imgUrl` mee = `offImageUrl` van het product, else het eerste zoekresultaat; zonder foto-URL melden `fetch-img`/`img-tag` "geen OFF-foto-URL bekend — voer eerst een zoekopdracht uit of koppel een EAN" in plaats van een kunstmatige test-URL (die alleen een misleidende 404 gaf). De `DIAG_IMG_URL`-fallback is verwijderd uit `src/openFoodFacts.js`.
3. **Search-probe ververst resultaten (#91).** Een geslaagde `fetch-search`/`fetch-bare`-probe roept aansluitend `offSearch(q)` nogmaals aan, zodat een oude foutmelding verdwijnt en de resultaten verschijnen zodra de netwerkverbinding het toelaat.
4. **Foutmelding herformuleerd (#91).** "Failed to fetch" is géén CORS-probleem op GitHub Pages (bewezen door de probes): de melding noemt nu tijdelijk netwerkprobleem / CORS-geblokkeerd / domein geblokkeerd + "De app probeert het automatisch opnieuw" (+ file://-hint). i18n nl/en/fr/de bijgewerkt (oude sleutel vervangen).

## Gevolgen
- `src/state/store.js`: `OFF_RETRY_DELAYS_MS`/`offReqSeq`/`waitMs`/`isNetwerkFout` + retry-loops in `offSearch`/`offLookup`; `runOffDiag` met echte `imgUrl` + refresh na geslaagde search-probe; nieuwe "Failed to fetch"-tekst in `offErrMsg`.
- `src/openFoodFacts.js`: `runDiag` gebruikt alleen `opts.imgUrl` (allowlist-gevalideerd); `DIAG_IMG_URL` verwijderd.
- Tests (`tools/test-open-food-facts.cjs`): `fetch-img` met/zonder foto-URL; "Failed to fetch"-melding na retries (korte test-delays via `__OFF_RETRY_DELAYS_MS`); nieuwe #91 UI-test met flaky fetch (eerste call faalt, retry lukt — zowel auto-zoekopdracht als EAN-lookup: resultaten zonder foutmelding).
- SPECS.md bijgewerkt; ADR-030. Cache-bump: `CACHE_VERSION` → `weekmenu-app-v33`, `?v=33` in `index.html` (8 refs).
- De CI-coverage-melding (>80%, SonarCloud quality gate) is non-blockerend en door de owner geaccepteerd; de nieuwe code is wel gedekt door tests.

## Vervolg
Als de auto-zoekopdracht na deze retry-logica op de telefoon nog steeds faalt, kan de diagnose-log uit #89 opnieuw worden teruggekoppeld — de probes blijven beschikbaar in het sheet.
