# UX-voorstel: boodschappen-telling, of-relaties, leesbaarheid & titel (4 wensen, 4 schermen)

**Status: ALLE SCHERMEN GOEDGEKEURD (ronde 1) — geïmplementeerd in PR #114 (ADR-044, tests `tools/test-adr-044.cjs` + aanpassingen, cache v46).**

Vier wensen, vertaald naar schermen. Mock-data is generiek (geen household-context, ADR-010); gerenderd op 390×844 in de eigen huisstijl.

1. **Boodschappen doen t/m gelockte dagen** — het max. aantal dagen in de boodschappen-kop telt nu alleen gelockte dagen met een bekend recept (`e.locked && e.id` in `maxShopDays`, `src/state/store.js`). Een gelockte dag met **vrije tekst** (`{ custom, locked }`) telt nu niet mee; dat moet wél.
2. **Of-relaties in het weekmenu leesbaar** — in het uitgeklapte gelockte gerecht toont een of-groep (ADR-037) nu áltijd alle opties als radio-rijen. Gewenst: initieel één ingeklapte **OF-tag** (zoals in de recepten-tab); pas na klik op de tag de keuze-mogelijkheden; na een keuze klapt de tag terug met alleen het gekozen ingrediënt, maar herkenbaar als of-relatie; opnieuw klikken opent de keuze opnieuw.
3. **Weekmenu-detail volledig leesbaar** — bij een lang gerecht zijn ingrediënten + bereiding nu afgekapt. Gewenst: scrollbaar als de tekst niet past.
4. **Titelbalk weg** — de altijd zichtbare kop `Weekmenu & Boodschappen` + `n eters` (`<header>` in `src/App.jsx`) neemt ruimte in en moet weg.

---

## Scherm 1 — Boodschappen: dagen t/m gelockte vrije tekst (wens 1)

Context in de mocks: za (vandaag) = 🔒 vrije tekst "Eten bij oma in Breda", zo + ma = 🔒 recept, di = niet gelockt → max. is nu 2, gewenst 3.

- `01-boodschappen-dagen-versie-A-stapper-alleen.png` — **A**: alleen de logica wijzigt (`e.locked` ipv `e.locked && e.id`); de kop blijft zoals hij is (stepper + dagen + supermarkt-chips, `+` disabled op max). Geen extra tekst.
- `02-boodschappen-dagen-versie-B-met-max-uitleg.png` — **B**: idem, plus een kleine caption onder de stepper: "max. 3 dagen — aaneengesloten gelockte dagen vanaf vandaag (incl. vrije tekst met 🔒)".

**Open vraag:** A (minimaal, huidige "geen range/max-telling in de kop"-lijn) of B (met subtiele max-uitleg)?

## Scherm 2 — Of-relatie in uitgeklapt gelockt gerecht (wens 2)

Gerecht "Kip teriyaki" met losse chips (rijst, sojasaus, paprika) + of-groep (400 g kipfilet / 300 g tofu).

- `03-ofrelatie-versie-A-tag-ingeklapt.png` — **A, initieel**: of-groep als één ingeklapte `ortag` (`OF 400 g kipfilet · 300 g tofu ▾`), klik opent de keuze.
- `04-ofrelatie-versie-A-geopend.png` — **A, na klik op de tag**: tag klapt open, radio-rijen met kop "kies 1 van deze" (huidige `orpick`-blok).
- `05-ofrelatie-versie-A-gekozen-teruggeklapt.png` — **A, na keuze**: tag klapt terug naar `OF 300 g tofu ▾` in accent-stijl (groene rand/achtergrond) — gekozen én herkenbaar als of-relatie; niet-gekozen opties verborgen; opnieuw klikken opent de keuze opnieuw.
- `06-ofrelatie-versie-B-gekozen-als-chip.png` — **B, na keuze**: in plaats van de teruggeklapte tag staat het gekozen product als gewone prodchip met OF-markering (`300 g tofu OF`), klik op de chip opent de radio-rijen opnieuw.

**GOEDKEURD: versie A** — tag klapt na keuze terug naar `OF <gekozen> ▾` in accent-stijl (05), klik opent de radio-rijen (04).

## Scherm 3 — Uitgeklapt gerecht scrollbaar (wens 3)

- `07-detail-versie-A-alles-scrollt.png` — **A**: het hele detailblok (metarij + ingrediënten + bereiding) in één scrollcontainer (`max-height` + `overflow-y:auto`, vervaagde onderkant als hint).
- `08-detail-versie-B-alleen-bereiding-scrollt.png` — **B**: ingrediënten altijd volledig zichtbaar; alleen het bereidingsblok scrollt.

**GOEDKEURD: versie A** — het hele detailblok scrollt in `.daydetail` (07).

## Scherm 4 — Titel "Weekmenu & Boodschappen · n eters" weg (wens 4)

- `09-titel-weg-versie-A-alleen-h1-weg.png` — **A**: alleen de `<header>` met `Weekmenu & Boodschappen` + `n eters` uit `src/App.jsx` verwijderen; de tab-titelbalk (`Weekmenu · Week van …` met 📅/ℹ️) blijft zoals hij is.
- `10-titel-weg-versie-B-ook-titelbalk-weg.png` — **B**: óók de titelbalk van de weekmenu-tab verwijderen; 📅 (kies een datum) en ℹ️ (uitleg) komen als eigen iconen-rij rechtsboven, direct boven de VANDAAG-kaart.

**GOEDKEURD: versie A** — alleen de h1-app-kop weg; tab-titelbalk blijft (09).
