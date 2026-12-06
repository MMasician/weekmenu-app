# ADR-043: EAN handmatig vastzetten + voedingswaarden handmatig invullen (incl. vezels)

Status: geaccepteerd — akkoord per scherm op de mocks in `docs/ux/gebruikswensen-dec-2026/VOORSTEL.md` (ronde 2: `r2-02`/`r2-03`/`r2-04` met tekst-minimalisatie); geïmplementeerd in PR #110.

## Context

- Wens 6: sommige producten hebben geen EAN-treffer in Open Food Facts, maar wel een EAN op de verpakking. Die moet je zelf kunnen invullen/vastzetten, met zelf in te vullen voedingswaarden (ook later aanpasbaar). Knoppen naast het EAN-veld worden iconen (🔍 opzoeken, 📷 scan, 💾 opslaan).
- Toevoeging: **vezels** als zesde voedingswaarde (tussen koolhydraten en eiwitten), ook opgehaald uit OFF (`fiber_100g`/`fiber_serving`).

## Besluit

1. **Productmodel**: optioneel `eanManual: true` (bewaard in `normalizeProducts`, ADR-024-velden verder ongewijzigd). Bij een OFF-koppeling (`offPick`) vervalt `eanManual`; bij ontkoppelen (`offUnlink`) wordt EAN + `eanManual` gewist.
2. **OFF-koppelen/zoeken-sheet**: EAN-veld met drie icoonknoppen (geen tekst): 🔍 = opzoeken bij OFF, 📷 = scan, 💾 = EAN handmatig vastzetten. 💾 valideert de EAN (8/12/13 cijfers; foutmelding bij ongeldig), slaat `ean` + `eanManual: true` op en toont direct het blok **"Voedingswaarden per 100 g"** met 6 velden (Energie kcal, Vet, Koolhydraten, Vezels, Eiwitten, Zout in g) + knop **"Waarden opslaan"**. Geen uitlegtekst in beeld (alleen tooltips).
3. **Productgegevens-sheet**: heeft een product een EAN (gekoppeld óf handmatig), dan toont "Productgegevens" de gegevens. Bij handmatige EAN: chip "✍️ handmatig ingevuld" en de 6 velden **altijd bewerkbaar** ("Waarden opslaan"); bij OFF-koppeling blijft de read-only weergave + "Waarden opnieuw ophalen".
4. **Vezels overal**: `NUTRI_FIELDS` in `src/openFoodFacts.js` + `NUTRI_KEYS`/`NUTRI_LABELS` in `src/domain/nutrition.js` + `normalizeNutrition` in `src/domain/catalog.js` + `OFF_NUTRI_ROWS` in de UI — alle met `fiber` tussen `carbs` en `protein`. Per-gerechtberekening (ADR-040) telt vezels automatisch mee.
5. **Tests**: `tools/test-wensen-dec-2026.cjs` (icoonknoppen, 💾 valideert + slaat op, nutrition-blok na opslaan, waarden opslaan incl. vezels, later wijzigen via Productgegevens, vezels in recept-detail). **Cache**: `weekmenu-app-v45` / `?v=45`.

## Gevolgen

- Producten zonder OFF-treffer krijgen handmatige EAN + voedingswaarden; de "x van y bekend"-teller (ADR-040) telt ze mee als bekend.
- i18n: nieuwe sleutels (o.a. "Vezels", "Waarden opslaan", "handmatig ingevuld") in nl/en/fr/de.
