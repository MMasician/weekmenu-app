# ADR-038: Leesbaarheid & uniformiteit van de uitklapbare lijsten (weekmenu, recepten, voorraad, instellingen)

Status: geaccepteerd — akkoord per scherm op de mocks in `docs/ux/leesbaarheid-uniformiteit/VOORSTEL.md` (ronde 1 + ronde 2 r2-01 t/m r2-04); geïmplementeerd in PR #107.

## Context

De uitklapbare lijsten in weekmenu, recepten, voorraad en instellingen hadden per regel kaders/omlijningen die als storend werden ervaren:

- De regel-kopknoppen in recepten en voorraad waren kale `<button>`s zonder eigen styling; de standaard `buttonface`-achtergrond (`rgb(239,239,239)` + outset-rand) toonde zich als een **grijs kader ín de witte kaart** (geverifieerd via computed style).
- In recepten en instellingen hadden de knoppen rechts in de regel een omlijning (`.iconbtn`).
- In het weekmenu nam de gerechtnaam te weinig ruimte in: 44px thumbnail bij ingeklapt, volledige dagnaam (5rem kolom), datum + "vandaag", en het ✅/❗-statusicoon rechts in de regel tussen eters-knop en slot.
- In de voorraad verplichste de "op lijst"-tag bij een tekort de regel — bij tikken op − verschoof de rij en kon per ongeluk op + worden gedrukt.

## Besluit

1. **Nieuwe CSS-klassen** in `styles.css`: `.rowhead` (`appearance:none; background:none; border:none; padding:0`) voor regel-kopknoppen zonder eigen vlak, en `.mealmini` (klein statusicoon met `margin-left:.45rem`) voor het weekmenu.
2. **Weekmenu-dagrij** (`src/ui/menuTab.jsx`): dagkolom 2.5rem (was 5rem); dagnaam = eerste 2 letters met 1 hoofdletter + 1 kleine letter (`Za`); datumregel = DD-MM, bij vandaag alleen `vandaag`; ✅/❗ als `.mealmini` naast de dagnaam (niet meer rechts in de regel); 44px thumbnail/placeholder alleen bij uitgeklapt (`openDay === key`), het grote plaatje in het detail blijft; `.dish-input` kaderloos (transparante rand, transparante achtergrond; bij focus rand + witte achtergrond) — blijft een gewoon typbaar `<input>`.
3. **Recepten** (`src/ui/recipesTab.jsx`): kaart per rij blijft; regel-kop krijgt `.rowhead`; ✏️/📅-knoppen worden `.iconbtn.bare`.
4. **Voorraad** (`src/ui/stockTab.jsx`): de "op lijst"-tag bij tekorten vervalt (het tekort zie je aan het oranje getal); locatienaam in de kaartkop krijgt `.rowhead`; de kaart blijft.
5. **Instellingen** (`src/ui/components.jsx` + `src/ui/settingsTab.jsx`): `makeInfoBtn` krijgt een optionele `bare`-parameter; de sectie-info-knopjes (`.kright`) in Instellingen zijn `.iconbtn.sm.bare`. Titelbalk-knoppen blijven ongewijzigd.
6. **Tests**: nieuw `tools/test-leesbaarheid-uniformiteit.cjs`; bestaande tests aangepast aan het nieuwe gedrag (daglabels, placeholder alleen bij uitgeklapt, geen "op lijst", bare-knoppen, rowhead-klasse).
7. **Cache**: `CACHE_VERSION` → `weekmenu-app-v42` in `sw.js`, `?v=42` in `index.html`.

## Gevolgen

- De lijsten ogen rustiger en uniformer: geen kaders om teksten/knoppen, meer ruimte voor de gerechtnaam in het weekmenu.
- Het invoerveld in het weekmenu is zonder focus niet zichtbaar als veld — de placeholder "Typ een gerecht…" blijft wel staan; bij focus verschijnt rand + achtergrond.
- Foto toevoegen aan een gerecht kan vanuit het weekmenu alleen bij een uitgeklapt (gelockt) dag; in de recepten-tab kan het altijd.
- De "op lijst"-informatie is niet langer zichtbaar in de voorraad; tekorten blijven wel op de boodschappenlijst en als oranje getal.
