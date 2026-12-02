# UX-voorstel: voorraad-tab read-only/edit uitgekleed + tekort-markering + bugfix voorgevinkt tekort

**Status: ronde 1 goedgekeurd** — scherm 1: **versie B** (sterk roze); scherm 2: **versie A** (inline); bugfix akkoord. Verwerkt in ADR-039, `docs/SPECS.md`, `tools/test-voorraad-locaties.cjs` + `tools/test-boodschappen-lijst.cjs` (sectie 11–12), `src/ui/stockTab.jsx` + `src/state/store.js` (+ build/`src/app.js`, `npm test` groen, CACHE_VERSION v43 + `?v=43`).

## Aanleiding (wensen)

1. Op de voorraad-tab staat per locatie de gewenste voorraad. Elke locatie klapt standaard **ingeklapt** open als **read-only**; met de ✏️-knop schakel je naar **edit-modus** (gewenste hoeveelheden aanpasbaar).
2. De **supermarkt-tag** (winkelvoorkeur-chip) is op de voorraad-tab in **geen van beide modi** relevant — die hoort bij de boodschappenlijst en het product-edit-dialoog.
3. Read-only modus verder uitkleden: de **✕ verwijder-knop** achteraan is daar niet nodig (dat is juist de functie van de edit-modus), en **"gewenst n"** hoeft niet getoond (het gewenste aantal staat initieel in beeld; een tekort zie je aan het getal).
4. **Tekort-markering toegankelijker**: het tekort-getal staat nu in rood/oranje tekst, maar voor iemand die licht kleurenblind is is dat lastig. Het getal krijgt daarom **lokaal een roze achtergrond** (alleen bij het getal zelf).
5. **Bug (gereproduceerd)**: een voorraadtekort verschijnt op de boodschappenlijst soms **al direct afgevinkt**. Oorzaak: als een product eerder op de lijst stond en afgevinkt was, maar het tekort tussendoor verdween (bijv. `have` handmatig hersteld) zonder "Verwerk update", blijft `checked["stock-<naam>"]` in localStorage staan. Bij een **nieuw** tekort verschijnt de rij dan voorgevinkt — en bij blind "Verwerk update" wordt het product zelfs als gekocht verwerkt (`have = want`) zonder dat het gekocht is. Reproductie met de test-harness: seed `checked: {"stock-Kaas": true}` + `have 2/want 2`, daarna `have` via − naar 1 → rij "Kaas" verschijnt met `checked === true`, en na "Verwerk update" staat `have` op 2.

## Voorgestelde oplossing bug

- Bij **"Verwerk update"** worden niet alleen de verwerkte rijen afgehandeld, maar wordt ook het vinkje **gewist voor alle huidige voorraadtekorten** (`stock-*`-sleutels van `stockShort`) — "vergeet" dat een product al eens was afgevinkt.
- Daarnaast wordt bij het **aanmaken van een tekort** (via −/+ op `have`, of via de edit-modus op `want`) het vinkje voor dat product direct gewist, zodat een (nieuw) tekort **nooit voorgevinkt** verschijnt.

## Mocks (gerenderd in de eigen huisstijl, 390×844)

Per scherm 2 versies:

### Scherm 1 — locatie uitgeklapt, read-only (standaard)
- `01-readonly-versie-A-zacht-roze.png` — rij = productnaam + −/+ stapper voor de huidige voorraad; **geen** supermarkt-chip, **geen** "gewenst n", **geen** ✕. Tekort-getal met **zachte roze achtergrond** (`#fce7f3`, oranje-rode tekst).
- `02-readonly-versie-B-sterk-roze.png` — idem, maar tekort-getal met **sterkere roze achtergrond** (`#fbcfe8`, donkerroze vetgedrukte tekst) voor meer contrast.

### Scherm 2 — locatie in edit-modus (✏️ actief)
- `03-edit-versie-A-inline.png` — rij = productnaam + −/+ stapper (have) + −/+ stapper (want) + ✕; **geen** supermarkt-chip. Tekort-getal roze zoals versie A.
- `04-edit-versie-B-gegroepeerd.png` — idem, maar de twee steppers gegroepeerd met mini-labels **"nu"** en **"gewenst"**; tekort-getal roze zoals versie B.

## Goedgekeurde keuzes (ronde 1)

1. Scherm 1 (read-only): **versie B** — tekort-getal met sterke roze achtergrond (`#fbcfe8`, donkerroze vetgedrukte tekst).
2. Scherm 2 (edit-modus): **versie A** — inline steppers (zoals bestaand), zonder supermarkt-tag.
3. Bugfix: akkoord — vinkje wissen bij aanmaken van een tekort én bij "Verwerk update" voor alle huidige tekorten.
