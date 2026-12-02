# UX-voorstel: voedingswaarden per gerecht + fix eenheid-weergave (issue-ronde november 2026)

**Status: VOORSTEL — wacht op keuze per scherm van de opdrachtgever.**

## Aanleiding (wens van de gebruiker)

1. Per gerecht de **voedingswaarde berekenen en tonen** in de **gerechten-tab (Recepten), readonly uitgeklapt, onder de bereidingswijze**.
2. Dit stelt eisen aan de **ingrediëntenregistratie**: per ingrediënt moet duidelijk zijn welk product het is (EAN/OFF-koppeling) en hoeveel ervan gebruikt wordt.
3. Vraag: is het voldoende om bij een recept van sommige ingrediënten **gram** op te geven en van andere **el / tl / ml**? Kan de app el/tl zelf naar gram omrekenen (hoeft niet super nauwkeurig)?
4. Bug-melding: in de readonly-tag staat **"3 Rode curry's"** in plaats van **"3 el Rode curry"**; de ingevulde standaard eenheid (el) op het product wordt genegeerd; de boodschappenlijst suggereert daardoor **3 potten** rode curry.
5. Aanbod: de gebruiker kan **EAN-codes + gram/el/ml per ingrediënt van de Thaise viscurry** aanleveren, zodat met Open Food Facts de berekening geverifieerd kan worden en de lokale data gecontroleerd kan worden.

## Antwoorden op de vragen (vooraf, ter onderbouwing van het voorstel)

- **Gemixte eenheden (g én el/tl/ml) zijn voldoende.** De app kent al `UNIT_FACTOR` (`el = 15 ml`, `tl = 5 ml`, `cl = 10 ml`, `dl/l`, `g/kg`) en rekent volume- en massa-eenheden al om binnen hun groep (`convertAmount`). Voor de boodschappenlijst geldt al de aanname **dichtheid 1 g/ml** (el/tl → gram). Voor de voedingswaarden per gerecht wordt dezelfde aanname gebruikt: `el/tl/ml → ml → gram (× 1 g/ml)`, optioneel later per product instelbaar (dichtheid). Voor kleine eenheden (kruiden, olie, curry) is dat ruim nauwkeurig genoeg.
- **Oorzaak van de "3 Rode curry's"-bug:** een ingrediënt-rij slaat `unit` expliciet op (ook als leeg: `unit: null`). Bij weergave valt `ingUnit()` alleen terug op de product-standaardeenheid als de sleutel `unit` **ontbreekt** — bij `null` niet. Daardoor toont de readonly-chip `3 Rode curry's` (meervoud, zonder eenheid) en interpreteert `shopDisplayAmount()` het aantal 3 als **aantal verpakkingen** (3 × 225 g → "3 pot"). De ingevulde standaard eenheid wordt dus действительно genegeerd zodra de rij leeg is opgeslagen.
- **Verificatie met OFF:** zodra de EAN-codes + hoeveelheden van de Thaise viscurry worden aangeleverd, kan per product de OFF-`nutriments` (per 100 g) worden opgehaald, de som per gerecht worden berekend en vergeleken met wat lokaal gecachet is (`product.nutrition.per100`). Zo wordt Splits geverifieerd of de lokaal opgeslagen data volstaat.

## Gedeelde regels (ter vastlegging bij goedkeuring)

- **Nutritie per gerecht** wordt berekend uit de **gestructureerde ingrediënten** (`{ pid, amount, unit }`): per ingrediënt grams = `amount × UNIT_FACTOR[unit]` (volume met dichtheid 1 g/ml), vermenigvuldigd met `product.nutrition.per100 / 100`. Alleen producten met gekoppelde EAN + gecachete `nutrition` tellen mee; het scherm toont hoeveel van de N ingrediënten bekend zijn. Som per gerecht + per portie (gedeeld door `settings.householdSize` of de dag-override).
- **Eenheid-fallback (de fix):** als een ingrediënt-rij geen eenheid heeft, wordt de **standaard eenheid van het product** gebruikt — in de readonly-chip ("3 el Rode curry"), in de edit-rij (vooringevuld) én in de boodschappenlijst-som (3 el = 45 ml ≈ 45 g → `ceil(45/225)` = **1 pot**). Product zonder standaard eenheid: huidig gedrag (aantal + meervoud) blijft.
- **Boodschappenlijst** blijft hele verpakkingen tonen als het product een `pack` heeft, maar nu op basis van de **geconverteerde gram**; nooit el/tl op de lijst (onveranderd, issue #35).
- **Product-kaart:** de twee rollen van `unit` worden explicieter gescheiden (zie scherm 4): standaard eenheid **in recepten** vs. **verpakkingseenheid in de winkel**.
- Mock-data is generiek (recept `r25` Thaise viscurry uit `BASE_RECIPES`); geen household-specifieke context (ADR-010). PNG-mocks 390×844 in eigen huisstijl.

## Schermen (4 schermen × 2–3 versies)

### 1. Recepten-tab, readonly uitgeklapt: voedingswaarden onder de bereiding (nieuwe feature)
- `01-readonly-voedingswaarden-versie-A-compact.png` — **A**: compact blok: 1 regel per gerecht (kcal + 4 macro's + zout) + 1 muted regel per portie + teller "6 van 7 producten bekend (OFF)".
- `02-readonly-voedingswaarden-versie-B-segmented-tabel.png` — **B**: blok met segmented **per gerecht / per portie** + tabel van 5 rijen (Energie/Vet/Koolhydraten/Eiwitten/Zout).
- `03-readonly-voedingswaarden-versie-C-chip-klaprow.png` — **C**: minimale chip in de metarij (⚡ 624 kcal/portie) + ingeklapte "Voedingswaarden ▾"-rij onder de bereiding.

### 2. Recepten-tab, readonly chip: eenheid-fallback (fix "3 Rode curry's")
- `04-readonly-eenheid-versie-A-fallback-el.png` — **A**: chip toont "3 el Rode curry" (lege eenheid in de rij erft de product-standaard "el"); verder geen extra tekst.
- `05-readonly-eenheid-versie-B-el-plus-gram.png` — **B**: als A, plus een kleine grijze regel onder de chips: "3 el ≈ 45 g (dichtheid 1 g/ml)".

### 3. Boodschappenlijst: correcte hoeveelheid na de fix (was "3 pot")
- `06-boodschappen-versie-A-pot-met-subtekst.png` — **A**: "1 pot Rode curry" + subtekst "nodig: 3 el ≈ 45 g · pot = 225 g".
- `07-boodschappen-versie-B-pot-met-inhoud.png` — **B**: "1 pot Rode curry · 225 g" op één regel, subtekst alleen "nodig: 3 el ≈ 45 g".
- `08-boodschappen-versie-C-gram-naar-pot.png` — **C**: productnaam links, rechts "45 g → 1 pot (225 g)".

### 4. Product-kaart: standaard eenheid vs. verpakking scheiden (was onduidelijk: "in een pot")
- `09-productkaart-versie-A-twee-velden.png` — **A**: twee aparte velden: "Standaard eenheid in recepten" (el) + "Verpakkingseenheid (winkel)" (pot) + "Inhoud per verpakking: 225 g".
- `10-productkaart-versie-B-huidig-plus-uitleg.png` — **B**: huidige layout (één eenheid-veld + inhoud per verpakking) + nadrukkelijke uitleg dat een lege eenheid in een recept de product-standaard overneemt.

## Verificatie-plan OFF/EAN (nadat de gebruiker de EAN's + hoeveelheden aanlevert)

1. Per EAN de OFF-productgegevens ophalen (`/api/v2/product/{ean}.json`, nutriments per 100 g) — dit is precies wat de app zelf ook doet bij koppelen.
2. Per ingrediënt van de Thaise viscurry grammen berekenen (amount × factor, dichtheid 1 g/ml voor el/tl/ml) en de som per gerecht berekenen. Vergelijk met de lokale cache.
3. Rapport: welke ingrediënten nutrition-waarden missen in de lokale opslag en of de berekende waarden overeenkomen.

## Na goedkeuring (implementatie, zelfde branch/PR)

`docs/SPECS.md` + nieuw ADR (volgend nummer na ADR-038), tests in `tools/test-*.cjs` (nutrition-berekening, eenheid-fallback, boodschappenlijst-conversie), implementatie in `src/domain/catalog.js` / `src/ui/recipesTab.jsx` / `src/ui/shoppingTab.jsx` / `src/ui/components.jsx` (+ `src/state/store.js`), `npm run build`, `npm run verify` groen, cache-bump (`CACHE_VERSION` + `?v=`) in dezelfde PR.

## Open vragen voor de opdrachtgever

Zie de genummerde vragen in de PR-beschrijving / het bericht bij deze PR: per scherm welke versie (A/B/C) + eventuele aanpassingen.
