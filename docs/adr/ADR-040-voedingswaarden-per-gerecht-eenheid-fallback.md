# ADR-040: Voedingswaarden per gerecht + eenheid-fallback (volume) + verpakkingseenheid als apart veld

Status: geaccepteerd — akkoord per scherm op de mocks in `docs/ux/voedingswaarden-per-gerecht/VOORSTEL.md` (ronde 1 t/m 3: scherm 1 = B2/r3-01, scherm 2 = A, scherm 3 = r2-05/r3-02, scherm 4 = r2-06); geïmplementeerd in PR #109.

## Context

- Wens: per gerecht de voedingswaarde berekenen en tonen in de **Recepten-tab, readonly uitgeklapt, onder de bereidingswijze**. Daarvoor moet per ingrediënt het product (EAN/OFF-koppeling, ADR-024) en de hoeveelheid bekend zijn.
- Gemixte eenheden (g én el/tl/ml) zijn toegestaan: `UNIT_FACTOR` kent el = 15 ml, tl = 5 ml; volume wordt met **dichtheid 1 g/ml** naar gram gerekend (voor kleine eenheden ruim nauwkeurig genoeg).
- Bug: een ingrediënt-rij met lege `unit` erfde niet de product-standaard, waardoor readonly "3 Rode curry's" toonde en de boodschappenlijst het aantal als **aantal verpakkingen** interpreteerde ("3 potten").
- De product-kaart had één `unit`-veld dat dubbel werk deed (standaard in recepten én winkelweergave bij pack).

## Besluit

1. **Voedingswaarden per gerecht** — nieuwe pure module `src/domain/nutrition.js` (`dishNutrition(recipe, prodById, eaters)`): per ingrediënt grammen = `amount × UNIT_FACTOR[unit]` (volume × dichtheid 1 g/ml), vermenigvuldigd met `product.nutrition.per100 / 100`. Alleen producten met gecachete OFF-waarden tellen mee; bij or-groepen (ADR-037) telt alleen de hoofdregel. Resultaat: `perDish`, `perPortion` (= perDish / `settings.householdSize`), `per100` (per 100 g van het bekende gewicht) + tellers `knownCount/totalCount` en `knownGrams/totalGrams`.
2. **Weergave (recepten-tab readonly, onder Bereiding)** — blok "Voedingswaarden" met segmented **per gerecht / per portie / per 100 g** (vluchtige UI-state `nutriView`, default "per portie") en 5 rijen (Energie kcal, Vet, Koolhydraten, Eiwitten, Zout in g). Footer alleen de teller: `"{known} van {total} producten · {knownG} van {totalG} g bekend (OFF)"`. Blok verschijnt alleen als minstens 1 ingrediënt OFF-waarden heeft.
3. **Eenheid-fallback (`ingUnit`)** — een lege ingrediënt-eenheid erft de product-standaard **alleen voor volume-eenheden** (ml/cl/l/el/tl). Massa/verpakkings-standaarden (g/pot/stuks, vaak impliciet uit "200 g ui"-invoer) worden niet overgenomen: "1 ui" blijft "1 Ui". Reden: bij "3 el Rode curry" moet de chip de el tonen en de boodschappenlijst in gram rekenen (45 g → 1 pot), zonder dat stuks/gram-ingrediënten vervormen.
4. **Boodschappenlijst (`shopDisplayAmount`)** — een converteerbare eenheid wordt altijd in basiseenheid gesommeerd (3 el = 45 ml ≈ 45 g); alleen een lege of niet-converteerbare eenheid (pot/blik/stuks) telt als aantal verpakkingen. Weergave bij pack: hele verpakkingen (ceil) in de **verpakkingseenheid** (`packLabel`, bijv. "pot"); de inhoud van de verpakking verschijnt als `.datechip`-tag rechts in de regel (net als de datum-tags bij groente/zuivel, ADR-040 scherm 3 = r2-05). Min. 100 g/ml regel en "nooit el/tl op de lijst" (#35) blijven gelden.
5. **Product-kaart** — twee aparte velden: "Standaard eenheid in recepten" (`unit`) en "Verpakkingseenheid (winkel)" (`packLabel`, nieuw, gevalideerd tegen `UNITS` in `normalizeProducts`), plus bestaand "Inhoud per verpakking" (`pack`). `packLabel` is backwards compatible: ontbreekt het, dan valt de lijstweergave terug op `unit` (oude data).
6. **OFF-verificatie** (Thaise viscurry, EAN's aangeleverd): 6 van 7 producten gevonden met nutriments per 100 g (zalm 2340577506030 = AH Zalmfilet op huid 220 kcal/100 g; rode curry 8717662260827 = 88; kokosmelk 8719587106884 = 60; rijst 8718781602390 = 355; wokgroente 8718265338920 = 29; kroepoek 7311312010971 = 505). Alleen Rivolo-tomaatjes (EAN-8 20988067) hebben geen nutriments in OFF — daarvoor is handmatige invoer of een variant-keuze nodig; de teller in het blok maakt dit zichtbaar.
7. **Tests**: nieuw `tools/test-voedingswaarden-per-gerecht.cjs` (fallback, blok + segmented, boodschappenlijst in potten + tag, product-kaart velden); 2 bestaande tests aangepast aan het hernoemde label. **Cache**: `CACHE_VERSION` → `weekmenu-app-v43`, `?v=43` in `index.html`.

## Gevolgen

- Voedingswaarden per gerecht zijn zichtbaar zonder extra tekst; de dekking (aantal producten + gram) is als compacte teller af te lezen. Per 100 g is de basis voor de toekomstige "wat heb ik zelf gegeten"-functionaliteit (zelf wegen per gerecht).
- De "3 Rode curry's"/"3 potten"-bug is opgelost: readonly toont "3 el Rode curry", de lijst "1 pot Rode curry" met tag "225 g".
- Bestaande data zonder `packLabel` gedraagt zich als voorheen (pack-weergave in `product.unit`).
