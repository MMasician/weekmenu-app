# ADR-039: Voorraad-tab read-only/edit uitgekleed, roze tekort-markering en bugfix voorgevinkt tekort

Status: geaccepteerd — akkoord per scherm op de mocks in `docs/ux/voorraad-readonly-edit/VOORSTEL.md` (ronde 1: read-only versie B, edit versie A, bugfix akkoord); geïmplementeerd in PR #108.

## Context

- Op de voorraad-tab toonde elke productrij in read-only én edit-modus de supermarkt-tag (winkelvoorkeur-chip), de grijze `gewenst n`-tekst en de ✕ verwijder-knop. De winkelvoorkeur is op deze tab niet relevant (alleen op de boodschappenlijst en in de product-kaart); de ✕ is juist de functie van de edit-modus; `gewenst n` is overbodig omdat het tekort al aan het getal te zien is.
- Het tekort-getal was alleen oranje-rood gekleurd (`text-orange-600`) — lastig te onderscheiden voor iemand die licht kleurenblind is.
- Bug (gereproduceerd met de test-harness): een voorraadtekort kon op de boodschappenlijst **al direct afgevinkt** verschijnen. Oorzaak: `checked["stock-<naam>"]` bleef in localStorage staan als een product eerder was afgevinkt maar het tekort tussendoor verdween (bijv. `have` handmatig hersteld) zonder "Verwerk update". Bij een nieuw tekort verscheen de rij dan voorgevinkt — en bij blind "Verwerk update" werd het product als gekocht verwerkt (`have = want`) zonder dat het gekocht was.

## Besluit

1. **Productrij** (`src/ui/stockTab.jsx`): klikbare productnaam + −/+ stapper voor `have`. Read-only (standaard): géén winkel-chip, géén `gewenst n`, géén ✕. Edit-modus (✏️): additionally want-stapper en ✕. De supermarkt-tag wordt in geen van beide modi op de voorraad-tab getoond.
2. **Tekort-markering**: nieuw CSS-klasse `.tekort` in `styles.css` (achtergrond `#fbcfe8`, tekst `#9d174d`, vet, afgerond) — alleen lokaal om het have-getal.
3. **Bugfix** (`src/state/store.js`): `bumpHave`/`bumpWant` wissen `checked["stock-<naam>"]` zodra een tekort ontstaat (have < want), zodat een (nieuw) tekort nooit voorgevinkt verschijnt; `processChecked` ("Verwerk update") wist additionally de vinkjes van **alle huidige tekorten** (`stockShort`), ook van rijen die op dat moment niet zichtbaar zijn (winkel-filter).
4. **Tests**: `tools/test-voorraad-locaties.cjs` aangepast (read-only zonder chip/gewenst/✕, edit-modus met ✕, `.tekort`-klasse); `tools/test-boodschappen-lijst.cjs` sectie 11–12 nieuw (nieuw tekort niet voorgevinkt; "Verwerk update" wist stale vinkje van verborgen tekort); `tools/test-leesbaarheid-uniformiteit.cjs` aangepast aan `.tekort`.
5. **Cache**: `CACHE_VERSION` → `weekmenu-app-v43` in `sw.js`, `?v=43` in `index.html`.

## Gevolgen

- De voorraad-tab is in read-only compacter; de winkelvoorkeur blijft zichtbaar waar relevant (boodschappenlijst, product-kaart).
- Het tekort is ook zonder kleuronderscheid duidelijk (roze vlak achter het getal).
- Een terugkerend tekort start altijd-onafgevinkt; "Verwerk update" kan geen stale vinkjes meer als "gehaald" verwerken.
