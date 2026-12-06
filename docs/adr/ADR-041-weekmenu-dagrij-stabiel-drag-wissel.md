# ADR-041: Weekmenu-dagrij stabiel bij uitklappen + gerechten wisselen via long-press drag

Status: geaccepteerd — akkoord per scherm op de mocks in `docs/ux/gebruikswensen-dec-2026/VOORSTEL.md` (ronde 1: scherm 1 = versie A, scherm 2 = long-press drag zonder banner/toast; ronde 2: `r2-01` dropzone ⇄ zonder tekst); geïmplementeerd in PR #110.

## Context

- Wens 1: bij het aantikken van een vastgezet (gelockt) gerecht klapt het detail open, maar de dagregel zelf mag niet verspringen — er werd "ineens" ruimte gemaakt voor een foto.
- Wens 2: gerechten makkelijk verwisselen tussen dagen (bijv. meer bereidingstijd op een dag met meer tijd). Gewenst: drag-and-drop op telefoon: long-press op een gelockt gerecht, vinger naar een andere dag, loslaten = wisselen.
- Wens 3: bij verplaatsen (wissel of 🪫-afwijking) moet behouden blijven welke ingrediënten al gecheckt zijn.

## Besluit

1. **Dagrij ongewijzigd bij uitklappen** — de inline 2.75rem foto/placeholder in de dagrij vervalt (ADR-038 líneas doorgetrokken). De grote foto staat alleen in het uitgeklapte detail; zonder foto een compacte 📷-knop in het detail. De dagkolom, het gerechtveld en de knoppen blijven exact staan.
2. **Long-press drag-wissel (ADR-041)** — op een gelockte dagregel: 450 ms ingedrukt houden (< 10 px beweging, anders scroll) start de drag. Tijdens het slepen: bronkaart lift (`.draglift`), doel-dag met gestippelde highlight (`.droptarget`) + ⇄-badge (`.swapbadge`). Loslaten op een andere dag wisselt de twee `menuByDate`-entries. **Geen banner, geen toast, geen undo** — per ongeluk gewisseld = terugwisselen. Gelockte regels hebben `touch-action: none` zodat de verticale sleep niet door scroll geannuleerd wordt.
3. **Afvinkjes mee (wens 3)** — `swapDays(a, b)` in `src/state/store.js` wisselt niet alleen de `menuByDate`-entries maar ook alle `checked`-sleutels met prefix `<datum>-`. Bij de 🪫-afwijking (ADR-012/#42) schuiven de vinkjes al mee in de bestaande cascade.
4. **Tests**: `tools/test-wensen-dec-2026.cjs` (drag-simulatie via pointer-events, swap + checked-remap, geen inline foto in de rij). Bestaande tests `test-gerecht-fotos.cjs` / `test-leesbaarheid-uniformiteit.cjs` aangepast aan het nieuwe gedrag. **Cache**: `CACHE_VERSION` → `weekmenu-app-v45`, `?v=45` in `index.html`.

## Gevolgen

- Het weekmenu-scherm ziet er visueel identiek uit; de enige nieuwe affordance is het slepen zelf (tijdelijke lift/highlight tijdens de drag).
- Afvinkstatus blijft bij het gerecht horen, ook na wisselen of een dag-opschuiving door een afwijking.
