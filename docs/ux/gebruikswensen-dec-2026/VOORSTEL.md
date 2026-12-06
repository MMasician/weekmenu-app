# UX-voorstel: gebruikswensen december 2026 (6 wensen, 5 schermen)

**Status: ALLE SCHERMEN GOEDGEKEURD (ronde 1 + ronde 2) — geïmplementeerd in PR #110 (ADR-041/042/043, tests `tools/test-wensen-dec-2026.cjs`, cache v45).**

Zes wensen, gerubriceerd in een efficiënte volgorde (UI-schermen eerst; domeinslogica en tests er direct achteraan in dezelfde PR-rondes):

1. **Weekmenu-dagrij** — bij uitklappen van een gelockt gerecht mag de regel met de gerechtnaam niet verspringen (geen ruimte voor een foto die er "ineens" bij komt).
2. **Gerechten wisselen tussen dagen** — drag-and-drop (long-press) van een gelockt gerecht naar een andere dag; bij loslaten wisselen de twee dagen van gerecht.
3. **Afvinkstatus mee bij verplaatsen** — als gerechten verplaatst worden (wisselen via drag, of de cascade bij de 🪫-afwijking), blijven de vinkjes (`checked`-sleutels `<datum>-…`) aan het gerecht hangen. (Logica; feedback via toast, zie scherm 2.)
4. **Voorraad: sublocaties** — binnen een locatie meerdere sublocaties (bijv. plank 1, plank 2); sublocatie optioneel (fruitmand heeft geen sublocaties); sublocatie én product toevoegen alleen in edit-modus van de locatie.
5. **Voorraad: product verplaatsen** — in edit-modus een product verslepen in de lijst: invoegen vóór de doelregel (of onder een sublocatie-kop), of naar een andere (sub)locatie; auto-scroll als de sleep boven-/onderaan het scherm is.
6. **EAN handmatig + voedingswaarden** — zelf een EAN kunnen invullen en vastzetten (ook zonder OFF-treffer) en zelf voedingswaarden kunnen invullen, ook later aanpasbaar. Knoppen naast het EAN-veld worden iconen: 🔍 opzoeken, 📷 scan, 💾 opslaan.

Voorgestelde implementatievolgorde: scherm 1 → 2 (+3) → 4 → 5 → 6.

Mock-data is generiek (geen household-context, ADR-010); gerenderd op 390×844 in de eigen huisstijl.

---

## Scherm 1 — Weekmenu-dagrij zonder verspringing (wens 1)

- `01-weekmenu-dagrij-versie-A-geen-foto-in-rij.png` — **A**: geen thumbnail/placeholder in de dagrij; de foto staat alleen groot in het uitgeklapte detail. De gerechtnaam blijft exact staan (gemeten: alle invoervelden op x=72).
- `02-weekmenu-dagrij-versie-B-foto-vast-rechts.png` — **B**: vaste 2.75rem-thumbnail links in de rij, áltijd gereserveerd (ook ingeklapt) — er verspringt dan nooit iets, maar de rij is wel altijd breder.

**Open vraag:** A (minimaler, huidige ADR-038-lijn doorgetrokken) of B (foto altijd zichtbaar)?

## Scherm 2 — Gerechten wisselen tussen dagen (wens 2 + 3)

Beide versies tonen dezelfde feedback-toast na het wisselen: "✅ Ma ⇄ di gewisseld — afvinkstatus mee verplaatst" (wens 3: `checked`-sleutels wisselen mee met de dag; bij de 🪫-cascade schuiven ze al mee, zie ADR-012/#42).

- `03-wisselen-versie-A-longpress-drag.png` — **A**: long-press (~500 ms) op een gelockte dagregel lift de kaart; doel-dag highlight; loslaten = wisselen. Pure drag-and-drop zoals gewenst.
- `04-wisselen-versie-B-tik-verplaatsmodus.png` — **B**: tik op een gelockte dag → verplaatsmodus-banner; tik op doel-dag = wisselen. Minder precisie nodig op telefoon.

**Open vraag:** A (long-press drag) of B (tik-modus)? Of A met B als fallback?

## Scherm 3 — Voorraad: sublocaties binnen een locatie (wens 4)

Beide versies: sublocatie optioneel (Fruitschaal blijft zonder), "＋ Sublocatie toevoegen" en "＋ Product toevoegen" alleen zichtbaar in edit-modus (✏️ actief).

- `05-voorraad-sublocaties-versie-A-subsecties.png` — **A**: sublocaties als inklapbare subsecties binnen de locatiekaart (Plank 1 / Plank 2 / Zonder plank), producten gegroepeerd eronder.
- `06-voorraad-sublocaties-versie-B-chips.png` — **B**: chip-rij bovenaan (Alles / Plank 1 / Plank 2 / ＋ plank) als filter; elke productregel toont een sublocatie-chip.

**Open vraag:** A (subsecties) of B (chips)?

## Scherm 4 — Voorraad: product verplaatsen in edit-modus (wens 5)

Beide versies alleen actief in edit-modus; het gesleepte product wordt ingevoegd vóór de doelregel / onder de sublocatie-kop (nooit gewisseld); auto-scroll pijlen als de vinger boven-/onderaan het scherm is.

- `07-product-verplaatsen-versie-A-insertielijn-autoscroll.png` — **A**: pure drag met insertielijn + auto-scroll boven/onder.
- `08-product-verplaatsen-versie-B-dropzone-sublocatie.png` — **B**: idem, plus expliciete dropzone op een sublocatie-kop (loslaten daarop = verplaats naar die sublocatie).

**Open vraag:** A of B?

## Scherm 5 — EAN handmatig vastzetten + voedingswaarden (wens 6)

Beide versies: knoppen naast het EAN-veld zijn iconen zonder tekst — 🔍 opzoeken (OFF), 📷 scan, 💾 EAN vastzetten zónder OFF. 💾 slaat het EAN op als "handmatig"; voedingswaarden per 100 g (energie/vet/koolhydraten/eiwitten/zout) invulbaar en later te wijzigen.

- `09-ean-handmatig-versie-A-sheet-met-nutrition.png` — **A**: in het koppelen/zoeken-sheet klapt na 💾 direct een blok "Voedingswaarden (handmatig, per 100 g)" open met 5 velden.
- `10-ean-handmatig-versie-B-productkaart-nutrition.png` — **B**: 💾 slaat op en sluit; de voedingswaarden bewerk je in de product-kaart in een sectie "Voedingswaarden (handmatig)" (chip ✍️ handmatig bij de EAN-chip), op elk moment aanpasbaar.

**Open vraag:** A (alles in het sheet) of B (sheet kort, nutrition in product-kaart)?

---

## Ronde 1 — feedback opdrachtgever (2026-12-06)

- **Scherm 1: versie A akkoord.** Tekstuele bevestiging (geen nieuwe mock nodig): de dagregels met gerechtnamen worden **in principe niet gewijzigd** — zelfde dagkolom, zelfde invoerveld, zelfde knoppen. De énige wijziging: bij het selecteren van een vastgezet (gelockt) gerecht klapt het detail open zónder dat de layout van de gerechtregel wijzigt (de inline 2.75rem-foto/placeholder in de rij vervalt; de grote foto blijft in het uitgeklapte detail). Gemeten in de mock: alle gerecht-invoervelden starten op x=72, ook bij uitgeklapt.
- **Scherm 2: versie A (long-press drag) akkoord, zónder in-beeld beschrijving.** Er verandert niets aan de huidige visualisatie van het weekmenu-scherm; de enige nieuwe affordance is het slepen zelf (tijdens het slepen: kaart lift + doel-dag met gestippelde highlight en ⇄-badge — zie `r2-01-weekmenu-wisselen-dropzone-zonder-banner.png`). Geen banner, geen toast, geen undo (per ongeluk gewisseld = terugwisselen).
- **Scherm 3: versie A (subsecties) akkoord.** De ✕ achteraan een sublocatie-rij ís het verwijdericoon voor de sublocatie (alleen zichtbaar in edit-modus, en pas als er geen producten in zitten). De nummers in "Plank 1 / Plank 2" zijn mock-voorbeelden — in de app kiest de gebruiker zelf de naam van een sublocatie.
- **Scherm 4: versie B akkoord** (insertielijn + dropzone op sublocatie-kop + auto-scroll boven/onderaan tijdens slepen), alleen in edit-modus.
- **Scherm 5: ronde 2** — extra mocks: `r2-02-ean-sheet-voor-opslaan.png` (iconen 🔍📷💾, geen nutrition-blok vóór opslaan), `r2-03-ean-sheet-na-opslaan-nutrition.png` (na 💾: chip "EAN opgeslagen · ✍️ handmatig" + voedingswaarden-velden in het sheet), `r2-04-productgegevens-handmatige-ean.png` (Productgegevens-sheet bij handmatige EAN: waarden te allen tide bewerkbaar). Eenmaal een EAN heeft (gekoppeld óf handmatig) → knop "Productgegevens" toont de gegevens. **Ronde-2 feedback verwerkt**: géén uitlegtekst bij de 💾-knop, kopje alleen "Voedingswaarden per 100 g" (zonder Zusatz-tekst), knop "Waarden opslaan" (ook in Productgegevens), géén "Geen OFF-treffer"-tekst, en **vezels** als 6e veld tussen koolhydraten en eiwitten (ook uit OFF opgehaald).

## Na goedkeuring per scherm (zelfde PR, ronden)

Per goedgekeurd scherm: `docs/SPECS.md` + nieuw ADR (`docs/adr/ADR-041+`), tests in `tools/test-*.cjs`, implementatie in `src/ui/*` + `src/state/store.js` + `src/domain/*`, `npm run build` (houd `src/app.js` synchroon), `npm run lint` + `npm run typecheck` + `npm test` groen, en in dezelfde PR de cache-bump (`CACHE_VERSION` in `sw.js` v44→v45 en `?v=45` op alle 4 plekken in `index.html`).
