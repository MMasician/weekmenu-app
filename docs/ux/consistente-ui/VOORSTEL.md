# UX-voorstel: consistente look-and-feel over alle tabbladen + thema's in alle tabs + inklapbare Instellingen met deel-/taal-icoontjes

**Status: WACHT OP AKKOORD — alleen mocks, nog niets geïmplementeerd.** Na akkoord van alle schermen en keuze van de gewenste versies wordt dit in een aparte PR geïmplementeerd.

## Aanleiding (wensen eigenaar)

1. **Consistente look-and-feel over de 5 tabbladen**: layout van knoppen, titels en tags gelijk trekken. Functioneel is alles goed; het gaat om de schil.
2. **5 thema's** zien er in de weekmenu-tab goed uit, maar de andere tabs nemen ze niet volledig mee (in sinterklaas/kerstmis blijven o.a. knoppen en actieve states groen, omdat daar de `emerald-*` variabelen niet worden overschreven). Onzeker: extra kleuren per thema, of huidige kleuren hergebruiken — daarom mocks van beide.
3. **Lijsten uitklapbaar**: weekmenu-, gerechten- en voorraad-tab hebben al uitklapbare lijsten (die blijven). De **boodschappenlijst blijft één platte lijst** (alles in 1 lijst zichtbaar). Op de **instellingen-tab** zijn alle secties initieel **ingeklapt** en pas uitklapbaar indien nodig — met **2 uitzonderingen** die als los icoontje rechts in de titelbalk van Instellingen staan:
   - **Deelopties** (icoon 📤) → klik opent een **pulldownmenu** met **Exporteer…** en **Importeer…** (plus de bestaande ℹ️-uitleg).
   - **Taal** (icoon = vlag van de huidige taal, nu 🇳🇱) → klik opent een **pulldownmenu met de mogelijke talen mét vlaggetje**; direct te selecteren; het icoon wijzigt mee (🇳🇱 / 🇬🇧 / 🇫🇷 / 🇩🇪).

## Gedeelde regels (voorstel, ter vastlegging bij akkoord)

- **Elke tab begint met dezelfde titelbalk**: titel links, iconknoppen (max. 2–3, bestaand `.iconbtn`) rechts. Weekmenu krijgt er dus ook een (`Weekmenu · week van …` met 📅 datumkiezer + ℹ️); Recepten/Voorraad/Boodschappen sluiten hierop aan.
- **Klaprij = één vaste stijl** (keuze A of B hieronder): chevron + sectienaam + teller (+ ℹ️ direct achter het onderwerp, per GUI-minimalisatie SPECS).
- **Boodschappenlijst: géén klapsecties**, één platte lijst op categorie-volgorde (huidige werking #82/ADR-016 blijft).
- **Instellingen**: secties Weergave, Huishouden, Eetpatroon, Supermarkten, Afhaalmaaltijden, Productcatalogus als **ingeklapt blok**; Deelopties en Taal **niet** als sectie maar als icoon rechts in de titelbalk met pulldownmenu (analoog aan bestaand `.sortmenu`/`.pop`).
- **Thema's**: alle 5 tabs volgen het thema via CSS-variabelen (geen per-tab overrides); feestthema's houden eigen achtergrond + tabicoontjes (#40/#41).
- Alles blijft inline in `styles.css` + bestaande componenten — geen externe assets/fonts, werkt offline.

## Schermen en versies (SVG-mocks, 390×844; overzichten multipes frames)

### 1. Componentenbibliotheek — basis voor alle tabs (keuze A of B)
- `01-componenten-versie-A-kaart-met-klaprij.svg` — **A**: aparte kaart per sectie, klaprij met chevron **links** + teller + ℹ️ (stijl zoals huidige voorraad-locaties), chips/tags/knoppen/invoer in één vaste stijl.
- `02-componenten-versie-B-groepslijst.svg` — **B**: iOS-achtige **gegroepeerde lijst** (één kaart, rijen met chevron **rechts**), verder identieke chips/knoppen.
- `03-tabs-overzicht-versie-A.svg` — alle 4 content-tabs (Weekmenu/Recepten/Voorraad/Boodschappen) met dezelfde titelbalk-opbouw, in standaard thema, versie A.

### 2. Thema's in alle tabs — twee strategieën (keuze A of B)
- `10-themas-overzicht-weekmenu-5-themas-huidige-werking.svg` — weekmenu in alle 5 thema's zoals het **nu** is (feestthema's: accent nog groen → het gemis).
- `11-thema-strategie-A-extra-accentkleur-kerstmis.svg` — **strategie A**: nieuwe `--accent`/`--accent-soft` per thema (kerstmis = goud #fbbf24) toegepast op knoppen, actieve chips, links, radio/vinkjes, highlights — op Boodschappen + Instellingen.
- `12-thema-strategie-A-extra-accentkleur-sinterklaas.svg` — strategie A op Weekmenu + Recepten in sinterklaas (goud accent op paars).
- `13-thema-strategie-B-hergebruik-kleuren-kerstmis-sinterklaas.svg` — **strategie B**: geen nieuwe kleuren; de bestaande `emerald-*` variabelen worden per thema overschreven/aangevuld (zoals roze nu al doet) — kerstmis + sinterklaas.
- `14-thema-donker-strategie-A-vs-B.svg` — verschil in donker: A = helder accent #34d399, B = bestaand emerald #059669 hergebruiken.

### 3. Instellingen-tab herstructurering
- `20-instellingen-ingeklapt-versie-A.svg` — alle secties ingeklapt (kaarten-stijl A); titelbalk `Instellingen` met rechts **📤 (deelopties)** en **🇳🇱 (taal)**.
- `21-instellingen-ingeklapt-versie-B.svg` — idem in groepslijst-stijl B.
- `22-instellingen-weergave-uitgeklapt.svg` — één sectie open (Weergave, radio-lijst 5 thema's met kleur-dots), rest ingeklapt.
- `23-instellingen-deelmenu-open-versie-A.svg` — pulldown onder 📤, **versie A compact**: 📤 Exporteer… / 📥 Importeer… / ℹ️ Uitleg over delen.
- `24-instellingen-deelmenu-open-versie-B.svg` — **versie B** met subtekst per item ("deelbestand maken (JSON)", "bestand overnemen + samenvoegen", …).
- `25-instellingen-taalmenu-open.svg` — pulldown onder 🇳🇱: 🇳🇱 Nederlands ✓, 🇬🇧 English, 🇫🇷 Français, 🇩🇪 Deutsch (vlag per taal, vinkje bij actief).
- `26-instellingen-taal-deutsch-gekozen.svg` — na keuze Deutsch: titelbalk toont **🇩🇪**, tabbalk en secties in het Duits (`Wochenmenü/Rezepte/Vorrat/Einkäufe/Einstellungen`, `Darstellung` open) — controle dat vlag + taal mee wisselen.

### 4. Lijsten per tab (bevestiging gedrag)
- `30-boodschappenlijst-plat-niet-inklapbaar.svg` — boodschappenlijst als **één platte lijst**, met de nieuwe titelbalk.
- `31-recepten-klapbaar-versie-A.svg` — recepten klapbaar (één open met ingrediënten/bereiding).
- `32-voorraad-klapbaar-versie-A.svg` — locaties klapbaar (één open met producten + stepper).

## Keuzes gevraagd bij akkoord

1. Componentenstijl: **A** (kaarten, chevron links) of **B** (groepslijst, chevron rechts)?
2. Thema-strategie: **A** (extra accentkleur per thema) of **B** (bestaande kleuren hergebruiken)?
3. Deel-pulldown: **A** compact of **B** met subteksten?
4. Bevestig: boodschappenlijst plat; instellingen-secties ingeklapt; deel + taal als icoontjes rechts in titelbalk met pulldowns (incl. vlag-wissel).

## Na akkoord (implementatie, aparte PR)

- `styles.css`: titelbalk-/klaprij-/pulldown-componenten + (bij strategie A) `--accent`/`--accent-soft` per `[data-theme]`, of (strategie B) missende `emerald-*` overrides aanvullen.
- `src/App.jsx` + `src/ui/*.jsx`: titelbalk per tab; instellingen-secties als klapblokken (state in `store.js`); deel- en taal-pulldowns in de titelbalk (bestaande `delenOpen`/`importShareFile`/`updateSettings({language})` hergebruiken; vlag-icoon uit `settings.language`).
- `docs/SPECS.md` + evt. nieuw ADR; tests in `tools/test-instellingen.cjs` (en evt. `test-tabicoontjes.cjs`); `npm run build` (app.js synchroon) + `npm run verify` groen; cache-bump (`CACHE_VERSION` + `?v=`).
