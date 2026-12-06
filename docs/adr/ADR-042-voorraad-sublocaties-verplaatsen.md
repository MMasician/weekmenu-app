# ADR-042: Sublocaties binnen een voorraadlocatie + product verplaatsen via drag (edit-modus)

Status: geaccepteerd — akkoord per scherm op de mocks in `docs/ux/gebruikswensen-dec-2026/VOORSTEL.md` (scherm 3 = versie A subsecties, scherm 4 = versie B insertielijn + dropzone); geïmplementeerd in PR #110.

## Context

- Wens 4: binnen een locatie (bijv. voorraadkast) meerdere sublocaties (plank 1, plank 2…). Een sublocatie is optioneel — een fruitmand heeft er geen. Sublocatie én product toevoegen alleen in edit-modus van de locatie.
- Wens 5: een product in de lijst verslepen: invoegen vóór de doelregel (of onder een sublocatie-kop), of naar een andere (sub)locatie. Bij een lange lijst scrollt het scherm automatisch als de vinger boven-/onderaan het scherm is.

## Besluit

1. **Model** (`src/domain/stock.js`): `stockLocations[]` krijgt `subs: [{ id, name }]` (`normalizeSubs`, max 20, dedup op id). Een voorraadproduct krijgt optioneel `sub` — `normalizeStock` bewaart `sub` alleen als deze bij de locatie hoort (anders weg). Backwards compatible: oude data zonder subs gedraagt zich als voorheen.
2. **Weergave**: per open locatie secties per sublocatie (in opgegeven volgorde) + afsluitende groep "Zonder sublocatie". Sublocatie-kop (`.subhead`) met in edit-modus een ✕ (verwijderen pas als de sublocatie leeg is, `disabled` anders). "＋ Sublocatie toevoegen" (inline naamrij) en "＋ Product toevoegen" verschijnen **alleen in edit-modus**.
3. **Verplaatsen via drag** (alleen in edit-modus): long-press 450 ms op een productregel start de drag; `.insertline` vóór de doelregel, `.droptarget` op een sublocatie-kop; auto-scroll (±14 px/50 ms) als de vinger < 90 px van de boven-/onderrand is (`useEffect` op `stockDrag.edge`). Loslaten: `moveStockItem(fromI, toI, sub)` — invoegen vóór `toI` (doelregel-sublocatie wordt overgenomen) of, bij loslaten op een sublocatie-kop, dat product naar die sublocatie. Nooit gewisseld: het product komt vóór het doel te staan.
4. **Tests**: `tools/test-wensen-dec-2026.cjs` (groepering, add/delete sub in edit-modus, edit-gating, drag naar sublocatie + reorder met insertielijn). `test-voorraad-locaties.cjs` aangepast (product toevoegen nu in edit-modus). **Cache**: `weekmenu-app-v45` / `?v=45`.

## Gevolgen

- Bestaande voorraden zonder sublocaties renderen als één groep; de teller per locatie blijft ongewijzigd.
- Verplaatsen is puur visueel/ordelijk binnen de locatie (en sub) — have/want en categorie blijven aan het product hangen.
