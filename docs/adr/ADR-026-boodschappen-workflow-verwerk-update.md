# ADR-026 — Boodschappen-workflow: vinkjes pas verwerkt bij "Verwerk update" (issue #82)

- **Status:** geaccepteerd (owner-aanvraag in issue #82)
- **Context:** in ADR-016 (#34) werden afgevinkte rijen na "Verwerk update" verborgen via een vluchtige
  `hiddenChecked`- vlag met een "n afgevinkt · toon"-chip, en er was een "Vinkjes wissen"-knop die álle
  vinkjes wiste — eng, want daarna weet je niet meer welke producten al op voorraad/gehaald waren.
  Voorraadtekorten kwamen bovendien meteen afgevinkt in de lijst (rest-vinkje van een vorige ronde)
  met een "(n van want)"-tekst. De gebruiker wil de workflow strakker (issue #82).

## Besluiten
1. **Afvinken is niet verwerken.** Afgevinkte rijen blijven in beeld (doorgehaald) todat op
   **"Verwerk update"** wordt geklikt. Pas dan verdwijnen ze uit de lijst. Dit herhaalt zich per
   supermarkt: opnieuw 1-voor-1 afvinken → "Verwerk update" → de lijst wordt zichtbaar ingekort.
2. **Nieuwe status `done`** (map sleutel → true, opgeslagen in localStorage naast `checked`, gedeeld
   via het deelbestand met dezelfde `checkedAt`-stempel; oude `menu`-sleutels worden net als bij
   `checked` geremapt). Bij "Verwerk update" gaan alle volledig afgevinkte rij-sleutels naar `done`.
   Rijen waarvan alle sleutels in `done` staan, worden uit `listRows` gefilterd — permanent, ook op
   latere dagen binnen het bereik. Dagen vóór vandaag zitten sowieso niet in de scope (`scopeKeys`
   start bij vandaag), ongeacht of iets al dan niet als gehaald bekend is.
3. **Voorraadtekorten**: Verschijnen in de lijst **niet afgevinkt** en zonder "(n van want)"-tekst.
   Bij het verwerken van een tekort-rij: `have = want` én het vinkje (`checked`) wordt gewist, zodat
   een volgende tekort van hetzelfde product niet voorgevinkt verschijnt (de stand staat in `have`).
4. **Bij "Verwerk update" = "gehaald"**: naast `done` wordt de voorraad bijgewerkt (tekort →
   `have = want`; ingrediënt met product in de voorraad → `have += gekocht aantal`, geconverteerd
   naar de product-eenheid), en de **gerechtstatus ✅/❗ in het weekmenu telt op `done`** — dus pas ná
   "Verwerk update", niet bij los afvinken. Bij een gerecht zonder ingrediënten (#43) telt de regel
   "Ingrediënten voor x" als enige rij van die dag.
5. **"Vinkjes wissen"-knop en "n afgevinkt · toon"-chip zijn vervallen** (evenals `hiddenChecked`/
   `showChecked`). Los afvinken kun je per rij corrigeren; de stand "wat is gehaald/op voorraad" is
   terug te zien in de voorraad (`have`) en de gerechtstatus in het weekmenu. Leeg na alles verwerkt:
   "Niets meer te halen in dit bereik — alles is al verwerkt." De knop/melding blijven zichtbaar
   (`totalItems > 0 || shopDone`) ook als de lijst daarna leeg is.
6. **Scope-ongewijzigd (ADR-016)**: vandaag + instelbaar aantal dagen (0..max gelockte dagen; bij 0
   dagen geen ingrediënt-rijen, wel extra/voorraad).

## Gevolgen
- `src/state/store.js`: nieuwe `done`-state (+ wrapper met `checkedAt`-stempel), `listRows` filtert
  `done`-sleutels (ing/extra/noing; tekorten niet via `have`), `processChecked` schrijft `done`, wist
  verwerkte tekort-vinkjes en update `have`; `mealStatus` op `done`; `visibleRows = listRows`.
- `src/ui/shoppingTab.jsx`: knop "Vinkjes wissen" en chip weg, info-popover bijgewerkt, leeg-melding
  voor "alles verwerkt".
- `src/domain/share.js` / `src/domain/storage.js`: `done` mee in export/import/migratie (zelfde
  stempel/remap als `checked`).
- Tests: `tools/test-boodschappen-lijst.cjs` (vinkjes blijven staan tot Verwerk update, verwerkt =
  uit lijst + have + done, geen knop/chip, tekorten niet voorgevinkt/zonder note, done-exclusie binnen
  bereik, dagen vóór vandaag niet in scope, status pas na Verwerk update) en
  `tools/test-voorraad-locaties.cjs` (note weg). i18n: nieuwe/verwijderde sleutels in nl/en/fr/de.
- Cache-bump in dezelfde PR: `CACHE_VERSION` → `weekmenu-app-v29` (`sw.js`), `?v=29` (`index.html`).
- Vervangt de #34-variant van afvinken/verbergen in ADR-016.
