# ADR-044: weekmenu/boodschappen UX-wensen — boodschappen-telling, of-relaties als tag, scrollbaar detail, app-kop weg

Status: geaccepteerd — akkoord per scherm op de mocks in `docs/ux/boodschappen-ofrelaties-leesbaarheid/VOORSTEL.md` (ronde 1: scherm 1 logica-only, scherm 2/3/4 versie A); geïmplementeerd in PR #114.

## Context

Vier wensen over weekmenu en boodschappen:

1. Het max. aantal boodschappendagen was gebaseerd op aaneengesloten **gelockte dagen met een bekend recept** (`e.locked && e.id` in `maxShopDays`); een gelockte dag met **vrije tekst** (`{ custom, locked }`) telde niet mee.
2. In het uitgeklapte gelockte gerecht toonde een of-groep (ADR-037) áltijd alle opties als radio-rijen — onoverzichtelijk. Gewenst: initieel één OF-tag (zoals in de recepten-tab), keuze pas na klik, na keuze teruggeklapt met alleen het gekozen ingrediënt (herkenbaar als of-relatie).
3. Bij een lang gerecht waren ingrediënten + bereiding afgekapt; ze moeten volledig leesbaar zijn (scrollen mag).
4. De app-kop `Weekmenu & Boodschappen` + `n eters` (`<header>` in `src/App.jsx`) nam ruimte in en moest weg.

## Besluit

1. **Boodschappen-scope** (`src/state/store.js`): `maxShopDays` telt nu elke aaneengesloten **gelockte** dag vanaf vandaag (`e.locked`), óók met vrije tekst. Vrije tekst genereert nog steeds geen artikelen. UI onveranderd.
2. **Of-relaties in het weekmenu** (`src/ui/menuTab.jsx`, ADR-037 FolLow-up): or-groep rendert initieel als ingeklapte `ortag`-knop (`OF <optie1> · <optie2> ▾`). Klik op de tag klapt het bestaande radio-blok (`orpick`) open (vluchtige state `orOpen["<datum>:<orGroup>"]` in `store.js`). Klik op een radio zet `orChoice` én klapt de tag dicht; de tag toont dan `OF <gekozen> ▾` met `.ortag.chosen` (accent-rand/achtergrond — herkenbaar als of-relatie, niet-gekozen opties verborgen). Opnieuw klikken op de tag opent de keuze opnieuw; clicking de al-gekozen rij wist de keuze (onbeslist). Boodschappenlijst ongewijzigd (ADR-037: onbeslist = alle opties + ❗; na keuze alleen het gekozen product).
3. **Scrollbaar detail**: het uitgeklapte dag-detail (metarij + ingrediënten + foto + bereiding) zit in een `.daydetail`-container (`max-height: 55vh; overflow-y: auto`) in `styles.css`.
4. **App-kop weg**: `<header>` met `Weekmenu & Boodschappen` + `n eters` verwijderd uit `src/App.jsx`; de tab-titelbalk (`Weekmenu · Week van …` met 📅/ℹ️) blijft. Container krijgt `pt-4` ipv de header-padding.

## Gevolgen

- `styles.css`: nieuwe `.ortag.chosen` en `.daydetail`.
- i18n: nieuwe sleutels "Of-groep: klik om 1 van deze te kiezen" en "Gekozen — klik om opnieuw te kiezen" (nl/en/fr/de).
- Tests: `tools/test-adr-044.cjs` (scroll-container + geen h1), `tools/test-of-relaties.cjs` sectie 3 herzien naar tag-gedrag, `tools/test-boodschappen-lijst.cjs` + ADR-044 sectie (gelockte vrije tekst telt mee), `tools/test-i18n.cjs`/`test-instellingen.cjs`/`test-sw.cjs` aangepast (geen header, cache v46).
- Cache: `CACHE_VERSION` → `weekmenu-app-v46` in `sw.js`, `?v=46` in `index.html` (8 plekken).
