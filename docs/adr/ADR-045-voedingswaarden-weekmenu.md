# ADR-045: voedingswaarden in het weekmenu-detail, mét gekozen of-optie

Status: geaccepteerd — versie A akkoord op de mocks in `docs/ux/voedingswaarden-weekmenu/VOORSTEL.md` (ronde 1); geïmplementeerd in PR #116.

## Context

- ADR-040 toont voedingswaarden per gerecht in de recepten-tab (onder de bereiding), maar bij or-groepen (ADR-037) telt daar noodgedwongen alleen de hoofdregel — de definitieve keuze per dag staat in het weekmenu.
- Wens: in het weekmenu, bij een uitgeklapt gelockt gerecht (ingrediënten + bereiding), óók de voedingswaarden tonen; daar kunnen de gekozen or-opties wél in de berekening meegenomen worden.

## Besluit

1. **`dishNutrition(recipe, prodById, eaters, orChoice)`** (`src/domain/nutrition.js`): optionele 4e parameter `orChoice` (`{ [orGroup]: index }`, zoals `menuByDate[<datum>].orChoice`). Bij een or-groep telt dan de gekozen rij in plaats van de hoofdregel; zonder keuze gedraagt het zich als ADR-040 (hoofdregel). Resultaat bevat extra `orChosen` (aantal or-groepen met een keuze).
2. **Gedeelde UI**: nieuw `NutriBlock({ dn, nutriView, setNutriView, footerExtra })` in `src/ui/components.jsx` — het ADR-040-blok (segmented per gerecht / per portie / per 100 g + 6 rijen + dekkings-footer), nu gedeeld door recepten-tab en weekmenu.
3. **Weekmenu** (`src/ui/menuTab.jsx`): bij een uitgeklapt gelockt gerecht staat het blok onder de bereiding (binnen de scrollbare `.daydetail`, ADR-044). Berekening met `entry.orChoice` en `effectiveEaters` van die dag (per portie schaalt dus op het dag-aantal eters). Bij `orChosen > 0` meldt de footer "incl. gekozen of-optie" (`incl. gekozen of-optie`, i18n nl/en/fr/de).
4. Blok verschijnt alleen als minstens 1 ingrediënt OFF-waarden heeft (`knownCount > 0`), net als in de recepten-tab.

## Gevolgen

- Recepten-tab gebruikt nu dezelfde `NutriBlock` (render-identiek, bestaande ADR-040-tests ongewijzigd groen).
- Tests: `tools/test-adr-045.cjs` (blok zichtbaar, hoofdregel vs gekozen rij, per-portie op dag-eters, footer, geen blok zonder OFF-waarden).
- Cache: `CACHE_VERSION` → `weekmenu-app-v47` in `sw.js`, `?v=47` in `index.html`.
