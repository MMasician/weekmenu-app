# ADR-027 — Feedback-rondje na #81/#83 (issue #84)

- **Status:** geaccepteerd (owner-feedback in issue #84)
- **Context:** na het mergen van #81 (merge/split) en #83 (boodschappen-workflow) testte de eigenaar de app en had nog een aantal punten.

## Besluiten
1. **Toast-symbolen echt renderen (#84).** In `App.jsx` stonden `⟲`/`✕` als letterlijke `\u27f2`/`\u2715` in JSX-tekst (de mini-bundler decodeert geen escapes in JSX-tekst), waardoor de knoppen als tekst "\u27f2 Ongedaan maken" erschienen. Nu echte tekens, met titles: ⟲ = "Wijziging terugdraaien", ✕ = "Melding sluiten (wijziging blijft)". **Antwoord op de vraag:** klik op ✕ om de melding weg te klikken zonder iets terug te draaien.
2. **Merge vindbaar maken (#84).** In de cataloguskop (bij uitgeklapt) staat ☑ Selecteer; zodra ≥ 2 producten zijn aangevinkt verschijnt in de kop direct **"Samenvoegen… (n)"** (naast de bestaande balk onder de lijst). De info-popover legt de flow uit (selecteer → aanvinken → Samenvoegen… → kanjer + per-recept tags kiezen).
3. **Filter op "overig" (#84).** De categorie-filterrij in de catalogus krijgt een extra **overig**-chip (als "overig" niet in `shopCats` zit), zodat producten zonder categorie ook te filteren zijn.
4. **OFF-foutafhandeling (#84).** `Failed to fetch` is een browser-netwerkfout (offline of geblokkeerd) — de app zelf kan dat niet "oplossen"; Open Food Facts is alleen online bereikbaar (de rest van de app werkt offline). Welverbeterd: `navigator.onLine === false` → "Je bent offline…"; "Failed to fetch" → netwerkfout-melding met hint (incl. file:// → lokale webserver); overige fouten → "Ophalen mislukt (offline of rate limit): {fout}". Bij een foutmelding in de koppelen/zoeken-sheet verschijnt een knop **"Probeer opnieuw"** plus een hint dat OFF alleen online is.
5. **Vervolg (issue #85, needs-approval):** meerdere EAN-codes per product (per supermarkt), met altijd 1 voorkeurs-EAN. Nog niet geïmplementeerd.
6. **Categorie als tag in de catalogus, weg in de voorraad (#84).** In de product-kaart staat de categorie als chip naast het Tags-label; in de voorraad-tab wordt de categorie niet meer in de productrij getoond (wel via de product-kaart).
7. **Receptfoto in de lijst (#84).** In de receptenlijst staat (indien beschikbaar) een 1.75rem-thumbnail naast de receptnaam; de lijst laadt dazu alle gerechtfoto's uit de lokale image-store (net als het weekmenu dat al deed). Detail/edit tonen de foto zoals voorheen.

## Gevolgen
- `src/App.jsx` (toast), `src/ui/settingsTab.jsx` (header merge-knop, overig-chip, info), `src/ui/components.jsx` (retry-knop + OFF-hint, cat-chip in product-kaart), `src/ui/stockTab.jsx` (categorie weg), `src/ui/recipesTab.jsx` (thumbnail), `src/state/store.js` (offErrMsg + recept-foto-effect).
- Tests uitgebreid: `test-product-normalisatie.cjs` (toast-symbolen/✕/header-knop), `test-producten-catalogus.cjs` (overig-filter), `test-voorraad-locaties.cjs` (geen cat in rij, cat-chip in kaart), `test-gerecht-fotos.cjs` (lijst-thumbnail), `test-open-food-facts.cjs` (retry-knop + hint). i18n nl/en/fr/de bijgewerkt.
- Cache-bump: `CACHE_VERSION` → `weekmenu-app-v30`, `?v=30` in `index.html`.
