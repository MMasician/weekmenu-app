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

## Ronde 2 (feedback eigenaar, 2026-11-29) — nieuwe mocks als `r2-*` bestanden; ronde-1 mocks blijven staan ter referentie

### Vastgelegd uit de feedback

- **Componenten versie A** is de keuze (consistent met Instellingen versie A). Mock 22 (Weergave open), 23 (deelmenu A), 30 (boodschappenlijst plat), 11/12/14 (thema's strategie A) zijn **akkoord**.
- **Thema-strategie A** (extra `--accent`/`--accent-soft` per thema; mock 13/strategie B dus niet gekozen).
- **Instellingen ingeklapt versie A** akkoord; het ℹ️-icoon van de titel staat **rechts in de iconengroep** (niet over de tekst).
- **Taalmenu met echte vlaggen** (inline SVG-vlaggen, want emoji-vlaggen renderen op sommige platformen als 2 letters, bijv. "NL" op Windows) — zie `r2-05`/`r2-06`.
- **Weekmenu + Recepten**: gerechtfoto tonen indien beschikbaar; tags (vega/bereidingstijd) **alleen bij uitgeklapt**, niet in de lijst.
- **Voorraad**: knoppen "Alles aangevuld" en "Standaardlijst terug" **verwijderen**; edit-knop zonder omlijning zolang niet getoggled.
- **Thema-fixes**: donker — "vandaag"-kaart donkerder (geen lichtgroene kaart); kerstmis — achtergrond duidelijk rood→groen; sinterklaas — settings-icoon is een **mijter met geel kruis** (inline SVG), geen kerstman-🎅.
- Themabenamingen worden bij implementatie mee vertaald via `t()` (i18n-sleutels).

### Nieuwe mocks (ronde 2)

- `r2-01-weekmenu-versie-A-volledig.svg` — weekmenu volledig in versie A: foto's per dag, geen tags in dagrijen.
- `r2-02-recepten-versie-A-fotos-tags-alleen-bij-open.svg` — titelbalk met ℹ️/⏷ sorteer/⚙️ filter rechts (zoekbalk staat eronder, geen overlap); foto per recept; tags alleen in opengeklapte kaart.
- `r2-03-voorraad-versie-A-zonder-knoppen-edit-zonder-omlijning.svg` — zonder de twee bottom-knoppen; edit-icoon borderless tenzij actief.
- `r2-04-instellingen-ingeklapt-versie-A-info-rechts.svg` — ℹ️ rechts in de iconengroep [ℹ️][📤][vlag].
- `r2-05-instellingen-taalmenu-svg-vlaggen.svg` — pulldown met inline SVG-vlaggen 🇳🇱🇬🇧🇫🇷🇩🇪 + vinkje; titelbalk toont NL-vlag als SVG.
- `r2-06-instellingen-na-deutsch-svg-vlag.svg` — na keuze Deutsch: DE-vlag in titelbalk + GUI Duits.
- `r2-07-themas-weekmenu-5-themas-strategie-A.svg` — alle 5 thema's in strategie A met bovenstaande fixes.
- `r2-08-tabs-overzicht-versie-A-ronde-2.svg` — alle 4 content-tabs in versie A met alle ronde-2 feedback verwerkt.

### Antwoorden op de verificatievragen

- **Wordt bij implementatie rekening gehouden met de huidige code?** Ja: het is herstyling van de bestaande schermen — dezelfde JSX-structuur en dezelfde handlers/actions (bijv. `setDelenOpen("export"/"info")`, `importShareFile`, `updateSettings({ language })`); alleen classNames gaan naar de gedeelde componenten in `styles.css` en de nieuwe pulldowns/klaprijen. Er komen geen nieuwe knoppen bij; integendeel, twee worden verwijderd (zie boven).
- **"Standaardlijst terug" in mock 01**: dat was een voorbeeld van een ghost-knop zoals die nu op de Voorraad-tab staat (`stockTab.jsx`); conform feedback staat hij niet meer in `r2-03`.
- **Betekent keuze A dat dit de enige componenten zijn?** Ja: één vaste componentenset (titelbalk, klaprij, chip, tag, primary/ghost-knop, iconbtn, invoervelden) die op alle 5 tabs identiek is; alleen de inhoud per tab verschilt.
- **Hoe ziet het weekmenu eruit?** Zie `r2-01` (volledig) en frame 1 van `r2-08`.

## Na akkoord — geïmplementeerd in PR #101 (ADR-036, `docs/adr/ADR-036-consistente-ui.md`)

- `styles.css`: titelbalk-/klaprij-/pulldown-componenten + (bij strategie A) `--accent`/`--accent-soft` per `[data-theme]`, of (strategie B) missende `emerald-*` overrides aanvullen.
- `src/App.jsx` + `src/ui/*.jsx`: titelbalk per tab; instellingen-secties als klapblokken (state in `store.js`); deel- en taal-pulldowns in de titelbalk (bestaande `delenOpen`/`importShareFile`/`updateSettings({language})` hergebruiken; vlag-icoon uit `settings.language`).
- Gerealiseerd: `docs/SPECS.md` + `docs/adr/ADR-036-consistente-ui.md`; tests in `tools/test-consistente-ui.cjs` + aanpassingen in bestaande testbestanden; `npm run build` (app.js synchroon) + `npm test`/`lint`/`typecheck` groen; cache-bump `weekmenu-app-v39` (`sw.js` + `?v=39` in `index.html`).
