# ADR-037 — Of-relaties bij recepten als aparte productregels (met keuze per weekmenu-dag)

- **Status:** geaccepteerd (UX-akkoord per mocks in PR #105, `docs/ux/of-relaties-productregels/`)
- **Context:** ADR-025 legde een of-relatie vast als **één tag** op één ingrediënt
  (`"bulgur of rijst"`), waarin elk alternatief geen eigen hoeveelheid/eenheid kon krijgen.
  Voor bijv. "Vis, groente en aardappelen" moet de groente registreerbaar zijn als
  1 bloemkool OF 5 maïskolven OF 500 g wortels — elk met eigen aantal/eenheid. Mocks (ronde 1–3,
  4 schermen, alle akkoord): edit = indentatie (versie A), readonly = OF-tag met breedte = tekst,
  weekmenu = inline radio-keuze (versie B), boodschappen onbeslist = 1 regel met alle opties + ❗.

## Besluiten
1. **Gegevensmodel:** een ingrediënt-rij krijgt optioneel `orGroup: <string>`. Rijen met dezelfde
   `orGroup` binnen één recept zijn de_of-alternatieven; de eerste rij is de hoofdregel.
   `normalizeOrGroups` wist `orGroup` bij groepen met < 2 leden (bij verwijderen van een rij).
2. **Edit-modus (recepten, "Nieuw recept"-sheet):** de `of +`-knop op de hoofdregel voegt een
   **lege productregel** toe aan dezelfde groep (eigen aantal/eenheid/naam, met autocomplete).
   Alternatieven renderen ingesprongen (`orindent` + `of`-label + connectielijn); alleen de
   hoofdregel toont `of +`. Het oude inline of-invoerveld (or-tag) is vervallen.
   Alle invoer-handlers (naam via blur/Enter/autocomplete, aantal, eenheid) behouden `orGroup`
   (spread over de bestaande rij) — de of-relatie blijft dus staan tijdens én na het invullen.
3. **Readonly (recepten-tab):** een or-groep rendert als **één OF-tag** (`ortag`, breedte past
   zich aan de tekst aan — niet schermvullend) met alle opties mét hoeveelheden, `·`-gescheiden.
   Losse ingrediënten blijven prodchips.
4. **Weekmenu (gelockte dag uitgeklapt):** een or-groep rendert als klikbaar blok met per optie
   een **radio-rij** (`orow`); klik zet de definitieve keuze `menuByDate[<datum>].orChoice =
   { [orGroup]: <index> }` (index in de gefilterde ingrediëntenlijst). Opnieuw klikken wist de
   keuze. De gekozen rij is gemarkeerd (gevulde radio + accent).
5. **Boodschappenlijst:** per (dag, gerecht) wordt een or-groep als volgt opgenomen:
   - **keuze gemaakt** → alleen de gekozen rij (gewone sleutel `<datum>-<receptId>-<index>`),
     schaling per eters werkt normaal;
   - **nog geen keuze** → één gezamelijke regel `<datum>-<receptId>-or-<orGroup>` met alle
     opties `" / "`-gescheiden en `orWarn: true` → amber **❗** achter de regel (title: "Nog geen
     keuze gemaakt in het weekmenu — alle opties staan in de lijst"). Categorie/winkelvoorkeur van
     het eerste lid; de gezamelijke regel wordt niet geschaald per eters.
   `mealStatus`/"Verwerk update" werken ongewijzigd op de rij-sleutels.
6. **Migratie:** bij laden (`normalizeRecipe`) wordt een legacy or-tag (ADR-025) omgezet naar een
   or-groep: de hoofdregel behoudt pid/naam/aantal/eenheid, elk ander deel van de tag wordt een
   eigen rij eronder (zelfde `orGroup`, `pid: null`, naam = deel). `PN.splitProduct` met
   relatie OF produceert voortaan direct orGroup-rijen (in plaats van een or-tag).
   `makeOrTag`/`parseOrTag`/`isOrTag` blijven bestaan voor de migratie.
7. **Local-first** (ADR-009/010): orGroup en orChoice leven in dezelfde localStorage per huishouden.

## Gevolgen
- `src/domain/recipes.js`: `newOrGroupId`, `normalizeOrGroups`, migratie in `normalizeRecipe`.
- `src/productNormalisatie.js`: split OF → orGroup-rijen.
- `src/state/store.js`: acties `addOrRow`/`addNewOrRow`/`setOrChoice`; `shoppingRows` met
  or-groeplogica; oude or-tag-acties (`addIngOr`/`setNewIngOr`/`orOpen`/`orDrafts`) verwijderd.
- UI: `src/ui/components.jsx` (edit-rijen met indentatie), `recipesTab.jsx` (OF-tag),
  `menuTab.jsx` (radio-keuze), `shoppingTab.jsx` (❗); CSS-klassen in `styles.css`;
  i18n-sleutels in nl/en/fr/de.
- Tests: `tools/test-of-relaties.cjs` (migratie, readonly, weekmenu-keuze, boodschappen
  onbeslist/beslist); `tools/test-product-normalisatie.cjs` aangepast aan orGroup.
- Cache: `CACHE_VERSION` → `weekmenu-app-v40` in `sw.js`, `?v=40` in `index.html`.
- Vervangt de or-tag-weergave uit ADR-025; merges/splitsen en per-recept tags blijven zoals aldaar.
