# ADR-035 — OFF: diagnose-paneel weg, "Meer laden" onderaan, productfoto's in 3 tabs, meerdere varianten per product (follow-up na #99/ADR-034)

- **Status:** voorgesteld (owner-feedback na merge van PR #99)
- **Context:** na ADR-034 werkt het OFF-zoeken met expliciete knoppen en minder requests; het diagnose-paneel (#89) was daarvoor bedoeld en is nu overbodig. Verder: "Meer laden" zat bovenaan de resultatenlijst (logischer onderaan, als je naar het eind scrollt), gekoppelde producten toonden nog geen foto in de lijsten, en soms wil je meerdere EAN's/productnamen aan één product koppelen (bv. variant per supermarkt) met één voorkeurproduct.

## Besluiten
1. **Diagnose-paneel verwijderd.** `DIAG_PROBES`, `runDiag` en de v2/legacy vergelijkings-URL's (`searchUrlV2`, `searchUrlLegacy`, `searchProductsV2`, `searchProductsLegacy`) zijn uit `src/openFoodFacts.js` gehaald; in de store de `offDiag*`-state, `runOffDiag`, `clearOffDiag` en de auto-open bij fouten; in het sheet de hele diagnose-sectie. Foutafhandeling (#84/#87/#91) blijft: melding + "Probeer opnieuw".
2. **"Meer laden" onderaan de resultatenlijst**, met de teller "{n} van {total} resultaten" (was erboven).
3. **Productfoto bij de naam** in de tabs **Voorraad, Boodschappen en Productcatalogus (Instellingen)** — niet in Weekmenu/Recepten. Bron: `prodImgOf(pid)` = blob uit de IndexedDB-cache (`prodImgs[ean]`, geladen via `ensureProdFoto` bij openen van de product-kaart) of `offImageUrl` als fallback; alleen `<img src>` met de OFF-allowlist-URL.
4. **Meerdere OFF-koppelingen per product (varianten).** Productmodel: bestaande `ean/fullName/nutrition/offImageUrl` = hoofdlink = **voorkeurproduct** (de foto hiervan wordt bij de naam getoond); nieuw `variants: [{ ean, fullName, nutrition?, offImageUrl? }]` (max 10, dedup per EAN, nooit gelijk aan hoofd-EAN), gevalideerd door `normalizeProducts` (bestaande data blijft werken). In het koppelen/zoeken-sheet: "Kies" zet/vervangt de hoofdlink (oude hoofd schuift door naar `variants`, sheet sluit); bij een al gekoppeld product een extra knop **"+ variant"** per resultaat (voegt toe, sheet blijft open, toast). Detail-sheet: chip "voorkeur" bij de hoofd-EAN + variantenlijst met knop **"hoofd"** (promoot: variant wordt voorkeurproduct, oude hoofd wordt variant) en **✕** (verwijder incl. gecachete foto). "Ontkoppelen" wist hoofd + alle varianten + hun foto's. "Waarden opnieuw ophalen" Vernieuwt de hoofdlink.
5. **Ongewijzigd:** v1 CGI search (#97), knoppen ipv per-letter (#34), paginatie/categorie/ranking (ADR-034), URL-allowlists, `JSON.parse`-only, geen User-Agent (#87), `no-store`, auto-retry (#91), strikte filter (#93), restricted EAN-8 multi-match, security (nooit `innerHTML`/`eval`).

## Gevolgen
- `src/openFoodFacts.js`: diagnose/v2-probes verwijderd; exports opgeruimd.
- `src/domain/catalog.js`: `normalizeOffLink`/`normalizeVariants` + `variants` in `normalizeProducts`.
- `src/state/store.js`: `prodImgOf`, `offPick(prod, asVariant)`, `offRemoveVariant`, `offPromoteVariant`, `offUnlink` wist varianten mee; diag-state/functies weg; ctx-lijst bijgewerkt.
- `src/ui/components.jsx`: diagnose-sectie weg, teller+"Meer laden" onderaan, "+ variant"-knop, detail-sheet met voorkeur-chip + variantenlijst.
- `src/ui/stockTab.jsx` / `shoppingTab.jsx` / `settingsTab.jsx`: foto (`prodImgOf`) bij de productnaam.
- i18n nl/en/fr/de: nieuwe sleutels (variant, Varianten, voorkeur, hoofd, …).
- `docs/SPECS.md` + ADR-035; cache-bump `weekmenu-app-v38`.
- Tests (`tools/test-open-food-facts.cjs`): diagnose-tests eruit, nieuwe checks: geen diagnose-knop, "Meer laden" onderaan, varianten (toevoegen/promoveren/verwijderen), foto in de 3 tabs maar niet in menu/recepten, `normalizeProducts` valideert `variants`.

## Vervolg
Na deployen: in Voorraad/Boodschappen/Instellingen staat een foto'tje bij gekoppelde producten; in het OFF-sheet kun je meerdere varianten koppelen en het voorkeurproduct wisselen; diagnose-knoppen zijn weg.
