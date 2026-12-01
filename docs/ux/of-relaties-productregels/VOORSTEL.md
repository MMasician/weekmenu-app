# UX-voorstel: of-relaties als aparte productregels

**Status: ronde 1 — wacht op keuze per scherm (geen code-wijzigingen)**

## Context
Bij recepten moet een keuze tussen meerdere producten per product op een eigen regel
registreerbaar zijn, elk met eigen aantal en eenheid. Voorbeeld (recept "Vis, groente en
aardappelen", r28): de groente kan **1 bloemkool OF 5 maïskolven OF 500 g wortels** zijn.
Nu (ADR-025) is dit één ingrediënt met één or-tag (`"bloemkool of maïskolven of wortels"`),
waarbij elk alternatief geen eigen hoeveelheid/eenheid kan krijgen.

Wens:
1. **Edit-modus recepten**: klik op de bestaande `of +`-tag/knop voegt een **extra productregel**
   toe (volledig invulbaar: aantal, eenheid, productnaam); de bij elkaar horende regels zijn via
   indentatie (of andere verduidelijking) als or-groep herkenbaar.
2. **Readonly recepten-tab + uitgeklapt recept in weekmenu-tab**: alle or-producten staan in
   **1 blok/tab**, maar duidelijk van elkaar gescheiden binnen dat blok.
3. **Weekmenu**: klik op het or-blok → definitieve keuze tussen 1 van de producten.
   Alleen dat ene product komt dan in de boodschappenlijst.
4. **Boodschappenlijst**: nog geen keuze → alle mogelijke producten in de lijst met een
   **❗** erachter; na keuze alleen het gekozen product.

Mocks gerenderd in de eigen huisstijl (390×844, dsf=2), met realistisch recept r28 en week
za 28 nov – vr 4 dec (vandaag = di 1 dec).

## Scherm 1 — Recepten-tab, edit-modus
- `01-recepten-edit-versie-A-indentatie.png` — **Versie A (indentatie)**: eerste product van de
  groep op een normale regel; elke `of +`-klik voegt een lege, ingesprongen regel toe onder de
  groep (zichtbaar: connectielijn + `of`-label links; in de mock al een lege nieuwe regel
  toegevoegd na klik op `of +`).
- `01-recepten-edit-versie-B-groepblok.png` — **Versie B (groepblok)**: de or-groep is één
  omlijnd blok met `OF`-label bovenaan; binnen het blok elke optie een eigen rij; `of +` voegt
  een regel toe binnen het blok.

## Scherm 2 — Recepten-tab, readonly (uitgeklapt recept)
- `02-recepten-readonly-versie-A-chips-met-of.png` — **Versie A**: or-groep als één
  groen omlijnd blok met chips, gescheiden door "of" (`1 bloemkool of 5 maïskolven of 500 g wortels`).
- `02-recepten-readonly-versie-B-regels-in-blok.png` — **Versie B**: or-groep als één blok
  met per alternatief een aparte regel (chip per regel, stippelscheiding), kopje "groente — kies 1 van deze".

## Scherm 3 — Weekmenu-tab, uitgeklapt gelockt gerecht (keuze maken)
- `03-weekmenu-keuze-versie-A-sheet.png` — **Versie A**: or-blok is klikbaar; klik opent een
  bottom sheet "Kies groente · di 1 dec" met radio-opties en knop "Keuze opslaan".
- `03-weekmenu-keuze-versie-B-inline.png` — **Versie B**: geen sheet; in het uitgeklapte gerecht
  is elk alternatief direct een klikbare regel met radio (gekozen regel gemarkeerd met ✓).

## Scherm 4 — Boodschappenlijst
- `04-boodschappen-onbeslist-versie-A-aparte-regels.png` — **Versie A (onbeslist)**: alle
  alternatieven als aparte lijstregel, elk met amber ❗-badge en datumchip.
- `04-boodschappen-onbeslist-versie-C-een-regel.png` — **Versie C (onbeslist, alternatief)**:
  alle alternatieven in één gegroepeerde regel (`1 bloemkool / 5 maïskolven / 500 g wortels ❗`).
- `04-boodschappen-beslist-versie-B.png` — **Na keuze** (voorkeur bij versie A of C): alleen het
  gekozen product (`500 g wortels`) staat in de lijst, zonder ❗.

## Ronde 2 (na feedback: mocks opnieuw gerenderd mét leesbare tekst + extra varianten)
- Alle PNG's opnieuw gerenderd met werkende tekst (fontconfig ontbrak in ronde 1 — tekst was
  onzichtbaar; nu 2× retina, zoom in om te lezen).
- Nieuw:
  - `r2-01b-edit-groep-ingeklapt-met-hoeveelheden.png` — edit-modus, OF-groep **ingeklapt**,
    samenvatting mét hoeveelheden op 1 regel: `OF 1 bloemkool · 5 maïskolven · 500 g wortels ▾`
  - `r2-01c-edit-groep-ingeklapt-zonder-hoeveelheden.png` — ingeklapt zónder hoeveelheden:
    `OF bloemkool · maïskolven · wortels ▾` (nog compacter, past altijd op 1 regel)
  - `r2-02-recepten-readonly-versie-A-met-tekst.png` — readonly versie A met tekst
  - `r2-03-weekmenu-keuze-versie-B-inline-met-tekst.png` — weekmenu versie B met tekst
  - `r2-04a-boodschappen-onbeslist-versie-A-met-tekst.png` — boodschappen onbeslist (aparte
    regels, elk met ❗) met tekst. De ❗ is een **amber rondje met uitroepteken** = "nog geen
    keuze gemaakt in het weekmenu; alle opties staan in de lijst".
  - `r2-04b-boodschappen-beslist-met-tekst.png` — boodschappen ná keuze: alleen `500 g wortels`,
    zonder ❗.

## Status per scherm (ronde 2)
1. Edit-modus: **voorkeur B (groepblok)** — zie ook ingeklapt-varianten r2-01b (met
   hoeveelheden) / r2-01c (zonder hoeveelheden). Nog te kiezen: welke ingeklapte samenvatting.
2. Readonly recepten: **voorkeur A** (chips in 1 blok met "of") — zie r2-02 met tekst.
3. Weekmenu keuze: **✅ akkoord versie B** (inline radio in het uitgeklapte gerecht) — r2-03.
4. Boodschappenlijst: onbeslist = ❗ per optie — **nog te kiezen**: aparte regels (r2-04a,
   versie A) of één regel (versie C uit ronde 1). Beslist = alleen gekozen product (r2-04b).

## Ronde 3 (na feedback ronde 2)
- `r3-02a-recepten-readonly-OFtag-met-hoeveelheden-breedte-als-tekst.png` — readonly: OF-tag
  **breedte = tekst** (niet schermvullend), mét hoeveelheden: `OF 1 bloemkool · 5 maïskolven · 500 g wortels`
- `r3-02b-recepten-readonly-OFtag-zonder-hoeveelheden-breedte-als-tekst.png` — idem, zónder
  hoeveelheden: `OF bloemkool · maïskolven · wortels`
- `r3-03-weekmenu-keuze-versie-B-zonder-vierkantje.png` — weekmenu B zonder het vierkantje achter
  de keuze (in ronde 2 was dat een ontbrekend ✓-glyph in de mock-font; de keuze is nu puur
  gevulde radio + vetgedrukte regel)

## Finale status per scherm (akkoord)
1. **Recepten edit-modus: versie A (indentatie)** — `01-recepten-edit-versie-A-indentatie.png`
   (met tekst). `of +` voegt een lege ingesprongen productregel toe. Inklikken/inklappen van de
   groep is n.v.t. (r2-01b/r2-01c vervallen).
2. **Recepten readonly: OF-tag met breedte = tekst** — r3-02a (met hoeveelheden) / r3-02b
   (zonder). Akkoord o.v. breedte aanpassen aan tekst.
3. **Weekmenu keuze: versie B (inline radio)** — r3-03, zonder vierkantje. ✅ akkoord.
4. **Boodschappenlijst**: onbeslist = **versie C, 1 regel** (`1 bloemkool / 5 maïskolven /
   500 g wortels ❗`); beslist = alleen het gekozen product (✅ akkoord, r2-04b / 04-versie-B).

## Open vragen
- Geen. Alle 4 schermen akkoord → bij *) wordt geïmplementeerd.

*) Implementatie (zelfde PR, volgende commit(s)): `docs/SPECS.md` + `docs/INTENT.md`, nieuw ADR
(opvolger ADR-025: of-groep als aparte ingrediënt-rijen met groeps-id; keuze per datum in
`menuByDate`; boodschappenlijst: onbeslist = alle opties in 1 regel met ❗, beslist = alleen de
keuze), tests in `tools/test-*.cjs`, code in `src/` (recepten edit/readonly, weekmenu-keuze,
boodschappenlijst), `npm run build` + `npm test` + `npm run verify`, en CACHE_VERSION (`sw.js`)
+ `?v=` (`index.html`) bump in dezelfde PR.

## Na akkoord per scherm (zelfde PR, volgende ronde)
- `docs/SPECS.md` + `docs/INTENT.md` bijwerken, nieuw ADR (opvolger van ADR-025: or-groep als
  apparte ingrediënt-rijen met groeps-id i.p.v. één or-tag; keuze per datum in `menuByDate`;
  boodschappenlijst: onbeslist = alle opties met ❗, beslist = alleen keuze).
- Tests in `tools/test-*.cjs` (render-harness), implementatie in `src/` (recepten edit/readonly,
  weekmenu-keuze, boodschappenlijst), `npm run build` + `npm test` + `npm run verify`.
- CACHE_VERSION (`sw.js`) + `?v=` (`index.html`) bumpen in dezelfde PR als de app-wijziging.
