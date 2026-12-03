# UX-voorstel: voedingswaarden per gerecht + fix eenheid-weergave (issue-ronde november 2026)

**Status: goedgekeurd per scherm (ronde 1 t/m 3) — geïmplementeerd in PR #109 (ADR-040).**

Akkoorden: scherm 1 = B2 zoals `r3-01` (segmented zonder eters-aantal, footer alleen de teller incl. gewicht-dekking); scherm 2 = A (alleen volume-fallback, geen conversietekst); scherm 3 = r2-05 zoals `r3-02` (alle tags rechts, < 100 g niet vermeld); scherm 4 = r2-06 (twee aparte velden, zonder notitie).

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

## Ronde 2 (feedback opdrachtgever, verwerkt in deze PR)

**Akkoorden:**
- **Scherm 2 (readonly eenheid): versie A** — de extra conversietekst van B ("3 el ≈ 45 g") is niet nodig; A (fallback naar product-standaardeenheid) is voldoende.
- **Scherm 4 (product-kaart): versie A, zonder de grijze notitie-regel** onderaan (`r2-06-productkaart-A-zonder-notitie.png`); de labels boven pulldowns/invoervelden blijven.
- **Scherm 3 (boodschappenlijst):** smalste variant (B-basis) heeft de voorkeur (zoveel mogelijk producten in beeld); hoeveelheden **< 100 g worden nowhere** vermeld; de datum-tag bij groente/zuivel (`.datechip`) wordt ook gebruikt voor de **inhoud van de verpakkingseenheid** (pot/blik). Twee r2-varianten: tag inline achter de naam (`r2-04`) vs. tag rechts uitgelijnd (`r2-05`).
- **Scherm 1 (voedingswaarden):** op basis van **versie B** (tabel), drie r2-varianten voor de gerecht/portie/100 g-vraag:
  - `r2-01-voedingswaarden-B1-twee-kolommen.png` — **B1**: per gerecht én per portie (5) naast elkaar in één tabel.
  - `r2-02-voedingswaarden-B2-segmented-per100g.png` — **B2**: segmented met 3 opties (per gerecht / per portie (5) / **per 100 g**); per 100 g is de randvoorwaarde voor de toekomstige "wat heb ik zelf gegeten"-tab (zelf wegen per gerecht).
  - `r2-03-voedingswaarden-B3-portie-plus-100g.png` — **B3**: tabel standaard per portie (5 personen), met per-100 g-waarden in de footer.

### OFF-verificatie Thaise viscurry (EAN's aangeleverd door opdrachtgever)

Gevraagd per EAN bij `world.openfoodfacts.org` (`/api/v2/product/{ean}.json`, nutriments per 100 g):

| Ingrediënt | Hoeveelheid | EAN | OFF-product | kcal/100 g | vet | koolh. | eiwit | zout |
|---|---|---|---|---|---|---|---|---|
| Zalm | 500 g | 234077506030 | **niet gevonden in OFF** | – | – | – | – | – |
| Rode curry | 3 el ≈ 45 g | 8717662260827 | KOH THAI Red Curry Paste | 88 | 1,1 | 21 | 3 | 5 |
| Kokosmelk | 100 ml ≈ 100 g | 8719587106884 | AH Biologisch Kokosmelk Light (portie 50 ml) | 60 | 6 | 0,8 | 0,6 | 0 |
| Rivolo tomaatjes | 400 g | 20988067 (EAN-8) | Witkamp Rivolo cherrytomaatjes — **wel gevonden, geen nutriments in OFF** | – | – | – | – | – |
| Rijst | 180 g | 8718781602390 | Lassie Haverrijst (portie 30 g) | 355 | 5,6 | 59,9 | 11,7 | 0,05 |
| Wokgroente met peulen | 800 g | 8718265338920 | AH Wok japans (portie 400 g) | 29 | 0,2 | 4,3 | 1,5 | 0,03 |
| Kroepoek | 75 g | 7311312010971 | Conimex Bali Kroepoek (portie 25 g) | 505 | 24 | 70 | 1,1 | 1,87 |

**Conclusie:** 5 van 7 producten hebben OFF-waarden per 100 g. Zalm (EAN 234077506030) staat niet in OFF en Rivolo-tomaatjes (EAN-8, restricted circulation) hebben geen nutriments — daarvoor is handmatige invoer of een variant-keuze nodig. De app toont daarom "5 van 7 producten bekend (OFF)".

**Berekend (alleen OFF-bekende ingrediënten, el/ml met dichtheid 1 g/ml), totaal 2.100 g:**
- per gerecht: **1.349 kcal · vet 36,2 g · koolhydraten 205 g · eiwitten 35,8 g · zout 4 g**
- per portie (5 personen): **270 kcal · 7,2 g · 41 g · 7,2 g · 0,8 g**
- per 100 g: **112 kcal · 3 g · 17 g · 3 g · 0,3 g**

Ter indicatie (zalm/tomaatjes met generieke waarden, géén OFF): per gerecht ≈ 2.461 kcal, per portie ≈ 492 kcal.

### Update ronde 3: gecorrigeerde zalm-EAN
EAN **2340577506030** = AH Zalmfilet op huid: 220 kcal/100 g · vet 16 · koolh. 0 · eiwit 19 · zout 0,2 (portie 100 g). Nu **6 van 7** producten bekend (alleen Rivolo-tomaatjes 400 g nog zonder OFF-waarden).

Herberekend (bekende 1.700 van 2.100 g = 81 % van het gewicht):
- per gerecht: **2.449 kcal · vet 116,2 g · koolhydraten 205 g · eiwitten 130,8 g · zout 5 g**
- per portie (5): **490 kcal · 23,2 g · 41 g · 26,2 g · 1 g**
- per 100 g: **144 kcal · 6,8 g · 12,1 g · 7,7 g · 0,3 g**

## Ronde 3 (feedback opdrachtgever —alle 4 schermen nu akkoord)

- **Scherm 1 = B2 met twee wijzigingen** (`r3-01-voedingswaarden-B2-definitief.png`): segmented-label "per portie" zonder (5); de begeleidende tekst vervalt, footer is alleen de compacte teller **"6 van 7 producten · 1.700 van 2.100 g bekend (OFF)"** — de gewicht-dekking (zalm+tomaatjes ≈ de helft van het gerecht) is zo als getal zichtbaar zonder extra tekst; desgewenst kan het gewicht-deel eraf.
- **Scherm 2 = versie A** (akkoord ronde 2).
- **Scherm 3 = r2-05** (tags rechts uitgelijnd), met fix: in r2-05 stond de tag bij wokgroente per ongeluk inline — in `r3-02-boodschappen-r2-05-alle-tags-rechts.png` zijn ALLE tags rechts (mock-inconsistentie, geen app-reden).
- **Scherm 4 = r2-06** (versie A zonder notitie; akkoord).
