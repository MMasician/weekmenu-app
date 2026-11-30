# ADR-036: Consistente look-and-feel over alle tabs (titelbalken, inklapbare secties, pulldowns, thema-accenten)

Status: geaccepteerd — akkoord op alle mocks (ronde 2, `docs/ux/consistente-ui/VOORSTEL.md`, r2-01 t/m r2-08); geïmplementeerd in PR #101. Mocks: `docs/ux/consistente-ui/` (ronde 1: mock-01 t/m 18, ronde 2: r2-01 t/m r2-08).

## Context

De vijf tabs (weekmenu, recepten, voorraad, boodschappen, instellingen) hadden elk een eigen
indeling van titels, knoppen en tags. De 5 thema's (ADR-021) waren in de weekmenu-tab goed, maar
in de andere tabs niet volledig meegenomen. Instellingen toonde alle secties tegelijk.

## Besluit

1. **Gedeelde componenten (versie A uit de mocks)** in `src/ui/components.jsx`, als
   plain-functie-aanroepen (geen `<Component/>`, zodat de test-harness de boom kan uitvouwen, ADR-022):
   - `TitleBar({ title, icons })` — elke tab begint met een `.titlebar`: titel links (`.tt`,
     truncate zodat tekst en iconen nooit overlappen) en iconknoppen rechts (`.tb-icons`).
   - `SectionCard({ title, count, infoBtn, open, onToggle, toggleTitle, right, content })` —
     inklapbare kaart met klapkop (`.klaphead`: chevron links, titel, optionele teller) en
     inhoud alleen als `open`; `content` is een functie (`content: () => (<div>…</div>)`).
   - `FlagIcon({ code, w, h })` — vlag als **inline SVG** (emoji-vlaggen tonen op Windows
     als twee letters). nl/de horizontaal, fr verticaal, `en` → `gb` (union jack).
   - Knopstijlen in `styles.css`: `.btn-primary` (accentkleur), `.btn-ghost`, `.iconbtn.bare`
     (geen omlijning zolang niet actief — o.a. edit-knop in voorraad), `.pulldown` met
     `.phead`/`.pitem`/`.pdiv`/`.check`.
2. **Titelbalk per tab** (ADR-036-details in `styles.css` `.titlebar`):
   - Weekmenu: `Weekmenu · Week van <label>` + 📅 iconbtn ("Kies een datum") + info-icoon.
     De VANDAAG-kaart houdt de primaire knop `Genereer weekmenu` (`.btn-primary`).
   - Recepten: `Recepten · <aantal>` + iconbtns ＋ (toevoegen), ⚙️ Filters, ⇅ Sorteren
     (sortmenu verankerd in de titelbalk) en ℹ️. De **zoekbalk staat op een eigen rij**
     onder de titelbalk (`mb-2`), dus nooit over de iconen heen.
   - Voorraad: `Voorraad` + info-popover; edit-knop is `.iconbtn.bare` (borderless tot toggle).
   - Boodschappen: titelbalk met de bestaande iconen; de lijst blijft **één platte lijst**.
   - Instellingen: `Instellingen` + info-icoon (rechts, niet over de tekst) + **twee pulldown-icoontjes**:
     📤 "Deelopties" → pulldown met `Exporteer…`, `Importeer…` (verborgen file-input, json) en
     `Uitleg over delen`; vlag-icoon "Taal" (= vlag van de huidige taal) → pulldown met de 4 talen
     (elke regel een SVG-vlag + label + ✓ bij de actieve), **directe selectie**: klik zet
     `settings.language`, sluit de pulldown en het vlag-icoon in de titelbalk verandert mee.
3. **Inklapbare lijsten**: weekmenu/recepten/voorraad houden de uitklapbare lijsten; de
   instellingen-tab heeft 6 `SectionCard`-secties (Weergave, Huishouden, Eetpatroon, Supermarkten,
   Afhaalmaaltijden, Productcatalogus) die **initieel ingeklapt** zijn (`secOpen`-state in
   `state/store.js`, default leeg = dicht; Productcatalogus gebruikt de bestaande `catOpen`).
4. **Tags/foto's in lijsten**: in weekmenu-dagrijen en receptenrijen staan geen cat/tijd/tag-chips
   meer; de foto van het gerecht (indien beschikbaar, 2.5rem) + naam staan in de rij, de
   metarij (categorie, bereidingstijd, tags, badges) staat alleen in het **uitgeklapte detail**.
   De weekmenu-dagrij van een vergrendeld gerecht opent via klik op het gerecht.
5. **Voorraad**: knoppen "Alles aangevuld" en "Standaardlijst terug" zijn verwijderd.
6. **Thema's — strategie A** (ADR-021-thema's uitgebreid): elk `[data-theme="…"]` (incl. `:root`
   = standaard) definieert naast de stone/emerald-overrides ook **accent-variabelen**:
   `--accent`, `--accent-hover`, `--accent-soft`, `--accent-soft-2`, `--accent-text`,
   `--accent-strong`, `--on-accent`. De bestaande accent-rollen zijn hierop herdefinieerd:
   `.bg-emerald-600` → `var(--accent)`, `button.bg-emerald-600` → `color: var(--on-accent)`,
   `.text-emerald-700`, `.bg-emerald-100`, `.accent-emerald-600`, `.chip.kort.on`, `.tb-kort`,
   `.mark`, `.dish-input:focus`, `.dayrow.today`, `.prodlink`, `.prodchip`, `.sortmenu button.on`.
   Waarden: donker `--accent:#34d399` / `--on-accent:#1c1917` / `--accent-soft:#134e4a` /
   `--accent-soft-2:#052e2b` (today-card donker); roze `#db2777`; sinterklaas `#fbbf24` /
   soft `#3b0764` / on-accent `#4c1d95`; kerstmis `#fbbf24` / soft `#7f1d1d` / on-accent `#7f1d1d`,
   achtergrond rood→groen (`#7f1d1d`→`#14532d`).
7. **Sinterklaas settings-icoon** is een puntige mijter met geel kruis (inline SVG,
   `SINTERKLAAS_MIJTER_SVG` in `src/domain/settings.js`), geen kerstman-emoji. `App.jsx` rendert
   een tabicoon-string die met `<svg` begint als inline SVG.
8. **Themabenamingen vertaald**: `t("🎁 Sinterklaas")` / `t("🎄 Kerstmis")` met vertalingen in
   en/fr/de (en: St. Nicholas/Christmas, fr: Saint-Nicolas/Noël, de: Nikolaus/Weihnachten).
9. i18n: nieuwe sleutels voor deel/taal-pulldown ("Deelopties", "Exporteer…", "Importeer…",
   "Uitleg over delen", "Standaard", "Donker", "Roze", weekmenu-uitleg) in nl/en/fr/de.

## Gevolgen

- `docs/SPECS.md`: nieuwe sectie "Consistente UI (ADR-036)" + aanpassingen bij Tabs/Recepten/Voorraad.
- Tests: `tools/test-consistente-ui.cjs` (titelbalken, secties dicht/open, deel- en taal-pulldown
  met SVG-vlaggen + directe taalwissel, tags alleen in detail, bare edit-knop, accent-variabelen
  per thema in styles.css) + aanpassingen in bestaande tests (secties openen vóór interactie,
  badges alleen in open detail checken).
- Cache-bump bij release (`CACHE_VERSION` + `?v=` in index.html).
