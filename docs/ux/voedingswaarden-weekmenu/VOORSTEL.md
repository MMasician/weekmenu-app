# UX-voorstel: voedingswaarden in het weekmenu-detail (1 scherm, 2 versies)

**Status: GOEDGEKEURD (ronde 1, versie A) — geïmplementeerd in PR #116 (ADR-045, tests `tools/test-adr-045.cjs`, cache v47).**

Wens: in het weekmenu, bij een uitgeklapt gelockt gerecht (ingrediënten + bereiding), óók de voedingswaarden tonen — onder de bereiding. Bij or-relaties (ADR-037/044) is dit de énige plek waar de **gekozen** of-optie in de berekening meegenomen kan worden (in de recepten-tab telt ADR-040 alleen de hoofdregel).

Mock-data is generiek (geen household-context, ADR-010); gerenderd op 390×844 in de eigen huisstijl. Context in de mocks: gelockte dag "Kip teriyaki" met or-groep waarvan "300 g tofu" gekozen is, eters deze dag = 6 (👥-badge).

## Scherm 1 — Weekmenu: voedingswaarden onder de bereiding

- `01-voedingswaarden-weekmenu-versie-A-segmented-per-portie.png` — **A**: zelfde blok als in de recepten-tab (ADR-040): segmented **per gerecht / per portie / per 100 g** + 6 rijen (Energie/Vet/Koolhydraten/Vezels/Eiwitten/Zout) + dekkings-footer. Verschil met recepten-tab: **per portie schaalt op het aantal eters van die dag** (`entry.eaters || householdSize`), en or-groepen gebruiken de **gekozen** optie (`entry.orChoice`); bij onbeslist valt terug op de hoofdregel. Footer meldt bij een keuze: "incl. gekozen of-optie".
- `02-voedingswaarden-weekmenu-versie-A-segmented-per-gerecht.png` — **A** in de "per gerecht"-stand (ter illustratie van de segmented).
- `03-voedingswaarden-weekmenu-versie-B-compact-per-portie.png` — **B**: compacter — alléén "Voedingswaarden · per portie (n eters)" met 6 rijen + footer, zonder segmented control.

**Besluit: versie A** — consistent met de recepten-tab (segmented, 3 standen), met per-portie op dag-eters en de gekozen of-optie in de berekening.
