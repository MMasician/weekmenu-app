# UX-voorstel: leesbaarheid en uniformiteit van de uitklapbare lijsten (weekmenu, recepten, voorraad, instellingen)

**Status: GEACCORDEERD & GEÏMPLEMENTEERD (PR #107, ADR-038).** Alle schermen akkoord in ronde 2: weekmenu r2-02 (vF), recepten r2-03, voorraad r2-04, instellingen vB.

## Aanleiding (wensen eigenaar)

1. **Kaders weg**: in de uitklapbare lijsten van weekmenu, recepten, voorraad en instellingen zitten kaders/omlijningen die niet fijn ogen — een kader om de (hoofd)tekst per regel (recepten: de kaart per receptregel; weekmenu: het kader om het gerecht-invoerveld) en omlijningen om de knoppen rechts op de regel (recepten: ✏️/📅; instellingen: ℹ️ per sectie). Deze kaders/omlijningen moeten weg.
2. **Weekmenu compacter, naam beter leesbaar**:
   - bij **ingeklapt** geen thumbnail meer naast de gerechtnaam (het grote plaatje bij **uitklappen** blijft);
   - weekdagen afgekort tot **eerste 2 letters** (ZA ipv Zaterdag);
   - het vinkje/uitroepteken (✅/❗ "alle ingrediënten in huis?") kost nu ruimte van de gerechtnaam rechts in de regel → klein **naast de datum**, met 1–2 spaties/lege ruimte ertussen (niet pal ernaast).
3. **Voorraad: tag "op lijst" weg** bij producten met een tekort — bij tikken op − versprong de regel door die tag en kon per ongeluk op + worden gedrukt.

Mocks zijn gerenderd in de eigen huisstijl van de app (390×844, eigen `styles.css`), met realistische data (huidige week, recepten uit de startpool).

## Schermen en versies

### 1. Weekmenu
- `01-weekmenu-vA-huidig.png` — **A: huidige staat** (referentie): thumbnail bij ingeklapt, volledige dagnaam, ✅/❗ rechts in de regel, kader om het invoerveld.
- `02-weekmenu-vB-compact-status-bij-datum.png` — **B**: geen thumbnail bij ingeklapt (wel bij uitgeklapt), dag = 2 letters (ZA), ✅/❗ klein **naast de datum** met een beetje ruimte ertussen; invoerveld nog met kader.
- `03-weekmenu-vC-compact-status-bij-dag.png` — **C**: idem als B, maar ✅/❗ klein naast de **afgekorte dagnaam** (bijv. "WO ✅") in plaats van naast de datum.
- `10-weekmenu-vD-compact-zonder-invoerkader.png` — **D**: idem als B, **plus** kader om het gerecht-invoerveld weg (vlakke tekst).

### 2. Recepten
- `04-recepten-vA-huidig.png` — **A: huidige staat** (referentie): kaart per regel + omlijnde ✏️/📅-knoppen rechts.
- `05-recepten-vB-knoppen-zonder-omlijning.png` — **B**: ✏️/📅 rechts **kaal** (geen omlijning, zoals `.iconbtn.bare` in de voorraad), kaart per regel blijft.
- `11-recepten-vC-zonder-kaart-en-omlijning.png` — **C**: daarenboven **geen kaart meer** om de tekst — vlakke rijen met alleen scheidingslijnen (zoals de productcatalogus-lijst), knoppen kaal; een uitgeklapt detail blijft een kaart.

### 3. Voorraad
- `06-voorraad-vA-huidig.png` — **A: huidige staat** (referentie): oranje "op lijst" tag bij tekorten.
- `07-voorraad-vB-zonder-op-lijst.png` — **B**: **"op lijst" tag weg** — de −/n/+ knoppen blijven zo op hun vaste plaats (geen verspringen meer).
- `12-voorraad-vC-zonder-op-lijst-en-kaart.png` — **C**: idem als B, **plus** de witte locatie-kaart weg (vlakke lijst met kop + scheidingslijnen).

### 4. Instellingen
- `08-instellingen-vA-huidig.png` — **A: huidige staat** (referentie): omlijnd ℹ️-knopje rechts per sectiekaart.
- `09-instellingen-vB-knoppen-zonder-omlijning.png` — **B**: ℹ️ rechts **kaal** (geen omlijning).

## Keuzes gevraagd bij akkoord (per scherm)

1. **Weekmenu**: versie **B**, **C** of **D**? (B = statusicoon bij datum + kader invoerveld houdt; C = statusicoon bij dagnaam; D = B + kader invoerveld weg)
2. **Recepten**: alleen knoppen kaal (**B**) of ook de kaart om de tekst weg (**C**)?
3. **Voorraad**: alleen "op lijst" weg (**B**) of ook de locatie-kaart weg (**C**)?
4. **Instellingen**: **B** (ℹ️ kaal) — bevestiging?

## Ronde 2 (feedback eigenaar) — r2-* mocks in dezelfde map; ronde-1 mocks blijven ter referentie

### Vastgelegd uit de feedback
- **Weekmenu**: versie **C** (statusicoon bij de dagnaam) ziet er beter uit dan B. Verder: tekstvak verder naar links, bij "vandaag" de datum weg (staat al bovenaan), dagletters als 1 hoofdletter + 1 kleine letter (**Za** ipv ZA). Versie D (kaderloos invoerveld) oogt rustig — **randvoorwaarde: er moet wel in getypt kunnen worden** (blijft een echt `<input>`, alleen zonder zichtbare rand).
- **Recepten**: knoppen zonder omlijning = goed (vB). De kaart blijft; het **grijze kader ín de kaart** (de standaard `buttonface`-achtergrond van de regel-kopknop, `rgb(239,239,239)` + outset-rand — geverifieerd via computed style) moet weg.
- **Voorraad**: "op lijst" weg (vB) + idem: het grijze kader om de locatienaam in de kaart weg; kaart zelf blijft.
- **Instellingen**: versie **B (ℹ️ kaal) VOLLEDIG AKKOORD** ✅.

### r2-mocks
- `r2-01-weekmenu-vE-dagkolom-3rem.png` — **vE**: Za/Zo/Ma… (hoofdletter+kleine), ✅/❗ klein naast dagnaam met ruimte, bij vandaag alleen "vandaag" (datum weg), geen thumbnail ingeklapt, kaderloos invoerveld (nog steeds typbaar), dagkolom 3rem → invoerveld start ~46px eerder (x=84 vs x=176 in vA).
- `r2-02-weekmenu-vF-dagkolom-2-5rem.png` — **vF**: idem, dagkolom 2,5rem → invoerveld start x=76 (nog ~8px extra).
- `r2-03-recepten-vB2-zonder-grijs-kader.png` — kaart blijft, regel-kopknop zonder grijs kader (transparent), ✏️/📅 kaal.
- `r2-04-voorraad-vB2-zonder-op-lijst-zonder-grijs-kader.png` — "op lijst" weg, locatie-kaart blijft, locatienaam zonder grijs kader, −/+ knoppen onveranderd op hun vaste plaats.

### Keuzes ronde 2 (definitief)
1. **Weekmenu**: **vF gekozen** (dagkolom 2,5rem; vE met 3rem bleef als alternatief staan).
2. **r2-03 (recepten) en r2-04 (voorraad) bevestigd**; instellingen vB was al volledig akkoord.

Geïmplementeerd in PR #107: `src/ui/menuTab.jsx` (dagrij vF), `src/ui/recipesTab.jsx` + `src/ui/stockTab.jsx` + `src/ui/components.jsx` + `src/ui/settingsTab.jsx` (kaders/omlijningen weg), `styles.css` (`.rowhead`, `.mealmini`, kaderloze `.dish-input`), `tools/test-leesbaarheid-uniformiteit.cjs` + aangepaste bestaande tests, SPECS.md/TESTS.md, ADR-038, CACHE_VERSION v42.
