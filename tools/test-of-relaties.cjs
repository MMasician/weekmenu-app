/* Tests voor ADR-037 + ADR-044 — of-relaties als aparte productregels (orGroup) bij recepten:
   - migratie van legacy or-tag ("bulgur of rijst", ADR-025) naar orGroup-rijen bij laden
   - readonly recepten-tab: or-groep als één OF-tag (breedte = tekst), losse producten als prodchip
   - weekmenu (gelockte dag uitgeklapt, ADR-044): or-groep initieel als ingeklapte OF-tag; klik op de tag
     klapt de radio-keuze open; na een keuze klapt de tag terug met alleen het gekozen ingrediënt (chosen);
     opnieuw klikken wist/opent de keuze weer
   - boodschappenlijst: onbeslist = 1 gezamelijke regel met alle opties + ❗; na keuze alleen het gekozen product
   Run: node tools/test-of-relaties.cjs (of via tools/run-tests.cjs) */
'use strict';
const path = require("path");
const { loadApp, serialize } = require(path.join(__dirname, "render-harness.cjs"));

const APP = path.join(__dirname, "..", "src", "app.js");

const pad2 = (n) => String(n).padStart(2, "0");
const dateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const TODAY = dateKey(new Date());

let fails = 0;
const check = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " - " + name); if (!ok) fails++; };

const BASE_SETTINGS = { householdSize: 2, weekStartDay: 0, markets: [{ key: "ah", label: "Albert Heijn", defaultShop: true }] };
const PRODUCTS = [
  { id: "p-zalm", name: "Zalm", cat: "vlees/vis", market: null, unit: "g", tags: [], pack: null },
  { id: "p-bloemkool", name: "Bloemkool", cat: "groente", market: null, unit: "stuks", tags: [], pack: null },
  { id: "p-mais", name: "Maïskolven", cat: "groente", market: null, unit: "stuks", tags: [], pack: null },
  { id: "p-wortel", name: "Wortels", cat: "groente", market: null, unit: "g", tags: [], pack: null },
  { id: "p-aardappel", name: "Aardappelen", cat: "groente", market: null, unit: "g", tags: [], pack: null },
  { id: "p-bulgur", name: "Bulgur", cat: "granen", market: null, unit: "g", tags: [], pack: null },
];
const RECIPE_VIS = {
  id: "r-vis", name: "Vis, groente en aardappelen", cat: "vis", timeCat: "normaal", tags: [], bereiding: "Bak alles.",
  ingredients: [
    { pid: "p-zalm", amount: 400, unit: "g", name: "Zalm" },
    { pid: "p-bloemkool", amount: 1, unit: "stuks", name: "Bloemkool", orGroup: "g1" },
    { pid: "p-mais", amount: 5, unit: "stuks", name: "Maïskolven", orGroup: "g1" },
    { pid: "p-wortel", amount: 500, unit: "g", name: "Wortels", orGroup: "g1" },
    { pid: "p-aardappel", amount: 800, unit: "g", name: "Aardappelen" },
  ],
};

function make(seed) {
  const m = loadApp(APP, seed);
  const render = () => { m.hooks.cursor = 0; return m.App(); };
  const walk = (n, f) => {
    if (Array.isArray(n)) { n.forEach((x) => walk(x, f)); return; }
    if (n && n.children) n.children.forEach((x) => walk(x, f));
    f(n);
  };
  const findAll = (pred) => { const out = []; walk(render(), (n) => { if (n && pred(n)) out.push(n); }); return out; };
  const findNode = (pred) => { let f = null; walk(render(), (n) => { if (!f && n && pred(n)) f = n; }); return f; };
  const findTab = (label) => findNode((n) => n.type === "button" && String(n.props["aria-label"] || n.props.title || "").indexOf(label) === 0);
  const btnByText = (txt) => findNode((n) => n.type === "button" && JSON.stringify(n.children || []).indexOf(txt) !== -1);
  const btnByTitle = (txt) => findNode((n) => n.type === "button" && String(n.props.title || "").indexOf(txt) !== -1);
  const html = () => JSON.stringify(serialize(render()));
  const recipesState = () => { render(); return m.hooks.state.find((x) => Array.isArray(x) && x.length && x[0] && x[0].id && "ingredients" in x[0] && "cat" in x[0]); };
  const nrState = () => { render(); return m.hooks.state.find((x) => x && typeof x === "object" && !Array.isArray(x) && "tagDraft" in x && Array.isArray(x.ingredients)); };
  const menuState = () => { render(); return m.hooks.state.find((x) => x && typeof x === "object" && !Array.isArray(x) && x[TODAY] && x[TODAY].id === "r-vis"); };
  return { m, render, findAll, findNode, findTab, btnByText, btnByTitle, html, recipesState, nrState, menuState };
}

const seedWith = (recipes, menuByDate) => ({
  settings: BASE_SETTINGS, products: PRODUCTS, recipes,
  stock: [], stockLocations: [], extraItems: [], menuByDate: menuByDate || {}, checked: {},
});

// ---------- 1. Migratie: legacy or-tag (ADR-025) -> orGroup-rijen ----------
{
  const t = make(seedWith([
    { id: "r-pilav", name: "Pilav", cat: "vega", timeCat: "normaal", tags: [], bereiding: "", ingredients: [{ pid: "p-bulgur", amount: 200, unit: "g", name: "Bulgur", tags: ["bulgur of rijst"] }] },
  ]));
  const r = t.recipesState().find((x) => x.id === "r-pilav");
  check("ADR-037 migratie: or-tag 'bulgur of rijst' -> 2 rijen met zelfde orGroup", r.ingredients.length === 2 && !!r.ingredients[0].orGroup && r.ingredients[0].orGroup === r.ingredients[1].orGroup);
  check("ADR-037 migratie: or-tag uit tags verwijderd, hoofdregel behoudt pid/amount/unit", !r.ingredients[0].tags.some((x) => / of /.test(x)) && r.ingredients[0].pid === "p-bulgur" && r.ingredients[0].amount === 200);
  check("ADR-037 migratie: alternatief als eigen rij met naam 'rijst' en orGroup", r.ingredients[1].name === "rijst" && !!r.ingredients[1].orGroup);
}

// ---------- 2. Readonly recepten-tab: or-groep als OF-tag ----------
{
  const t = make(seedWith([RECIPE_VIS]));
  t.findTab("Recepten").props.onClick();
  t.btnByText("Vis, groente en aardappelen").props.onClick(); // rij uitklappen (readonly)
  const h = t.html();
  check("ADR-037 readonly: or-groep als één OF-tag (class ortag)", h.indexOf("ortag") !== -1 && h.indexOf("OF") !== -1);
  check("ADR-037 readonly: OF-tag bevat alle opties met hoeveelheden (·-gescheiden)", h.indexOf("Bloemkool") !== -1 && h.indexOf("Maïskolven") !== -1 && h.indexOf("Wortels") !== -1 && h.indexOf("·") !== -1);
  check("ADR-037 readonly: losse ingrediënten blijven prodchips (zalm, aardappelen)", h.indexOf("prodchip") !== -1 && h.indexOf("400 g Zalm") !== -1 && h.indexOf("800 g Aardappelen") !== -1);
}

// ---------- 3. Weekmenu + boodschappen: onbeslist = 1 regel met ❗; na keuze alleen gekozen product ----------
{
  const t = make(seedWith([RECIPE_VIS], { [TODAY]: { id: "r-vis", locked: true } }));

  // boodschappen onbeslist: gezamelijke regel met alle opties + ❗
  t.findTab("Boodschappen").props.onClick();
  let h = t.html();
  check("ADR-037 boodschappen onbeslist: alle opties in 1 regel (\" / \"-gescheiden)", h.indexOf(" / ") !== -1 && h.indexOf("Bloemkool") !== -1 && h.indexOf("Maïskolven") !== -1 && h.indexOf("Wortels") !== -1);
  check("ADR-037 boodschappen onbeslist: ❗ (warn) achter de regel", h.indexOf("❗") !== -1);
  check("ADR-037 boodschappen onbeslist: losse ingrediënten normaal in de lijst", h.indexOf("400 g Zalm") !== -1 && h.indexOf("800 g Aardappelen") !== -1);

  // weekmenu: gelockte dag uitklappen -> or-groep initieel als ingeklapte OF-tag (ADR-044), géén radio-rijen
  t.findTab("Weekmenu").props.onClick();
  const dishInput = t.findNode((n) => n.type === "input" && String(n.props.className || "") === "dish-input" && n.props.value === "Vis, groente en aardappelen");
  check("ADR-037 weekmenu: gelockt gerecht van vandaag gevonden", !!dishInput);
  dishInput.props.onClick();
  let orows = t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("orow") === 0);
  check("ADR-044 weekmenu: initieel géén radio-rijen zichtbaar", orows.length === 0);
  let h2 = t.html();
  check("ADR-044 weekmenu: or-groep als ingeklapte OF-tag met alle opties (·-gescheiden)",
    h2.indexOf("ortag") !== -1 && h2.indexOf("Bloemkool") !== -1 && h2.indexOf("Maïskolven") !== -1 && h2.indexOf("Wortels") !== -1 && h2.indexOf("·") !== -1);
  check("ADR-044 weekmenu: tag is nog niet gekozen (geen 'ortag chosen')", h2.indexOf("ortag chosen") === -1);

  // klik op de tag -> radio-rijen klappen open
  const orTag = t.findNode((n) => n.type === "button" && String(n.props.className || "").indexOf("ortag") === 0);
  check("ADR-044 weekmenu: OF-tag is klikbaar", !!orTag);
  orTag.props.onClick();
  orows = t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("orow") === 0);
  check("ADR-044 weekmenu: na klik op tag toont 3 klikbare radio-rijen", orows.length === 3);
  check("ADR-044 weekmenu: geen radio geselecteerd (onbeslist)", t.findAll((n) => n.props && String(n.props.className || "") === "radio on").length === 0);

  // klik op 'Wortels' -> definitieve keuze én tag klapt dicht met alleen het gekozen ingrediënt
  orows.find((n) => JSON.stringify(n.children || []).indexOf("Wortels") !== -1).props.onClick();
  const menu = t.menuState();
  check("ADR-044 weekmenu: klik op radio zet orChoice (index van wortels = 3)", menu && menu[TODAY].orChoice && menu[TODAY].orChoice.g1 === 3);
  orows = t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("orow") === 0);
  h2 = t.html();
  check("ADR-044 weekmenu: na keuze klapt de tag dicht (geen radio-rijen meer)", orows.length === 0);
  check("ADR-044 weekmenu: tag toont alleen '500 g Wortels' met chosen-stijl, andere opties verborgen",
    h2.indexOf("ortag chosen") !== -1 && h2.indexOf("500 g Wortels") !== -1 && h2.indexOf("Bloemkool") === -1 && h2.indexOf("Maïskolven") === -1);

  // boodschappen na keuze: alleen het gekozen product, zonder ❗
  t.findTab("Boodschappen").props.onClick();
  h = t.html();
  check("ADR-037 boodschappen beslist: alleen '500 g Wortels' in de lijst", h.indexOf("500 g Wortels") !== -1 && h.indexOf("Bloemkool") === -1 && h.indexOf("Maïskolven") === -1);
  check("ADR-037 boodschappen beslist: geen ❗ meer", h.indexOf("❗") === -1);

  // tag opnieuw openen -> radio-rijen; opnieuw klikken op 'Wortels' wist de keuze -> tag met alle opties
  t.findTab("Weekmenu").props.onClick();
  t.findNode((n) => n.type === "button" && String(n.props.className || "").indexOf("ortag") === 0).props.onClick();
  orows = t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("orow") === 0);
  check("ADR-044 weekmenu: opnieuw klikken op tag opent de keuze weer (3 radio-rijen)", orows.length === 3);
  orows.find((n) => JSON.stringify(n.children || []).indexOf("Wortels") !== -1).props.onClick();
  check("ADR-044 weekmenu: opnieuw klikken op de gekozen rij wist de keuze (orChoice leeg)", t.menuState() && !(t.menuState()[TODAY].orChoice || {}).g1);
  h2 = t.html();
  check("ADR-044 weekmenu: na wissen toont de tag weer alle opties (zonder chosen)", h2.indexOf("ortag chosen") === -1 && h2.indexOf("Bloemkool") !== -1 && h2.indexOf("Wortels") !== -1);
  t.findTab("Boodschappen").props.onClick();
  h = t.html();
  check("ADR-037 boodschappen na wissen: weer alle opties met ❗", h.indexOf(" / ") !== -1 && h.indexOf("❗") !== -1);
}

// ---------- 4. Regressie: or-relatie blijft behouden bij invullen van naam/hoeveelheid ----------
{
  const onlyZalm = { ...RECIPE_VIS, ingredients: [RECIPE_VIS.ingredients[0]] };
  const t = make(seedWith([onlyZalm]));
  t.findTab("Recepten").props.onClick();
  t.btnByTitle("Recept bewerken").props.onClick();
  t.btnByTitle("Of-alternatief toevoegen als extra productregel").props.onClick();
  let r = t.recipesState().find((x) => x.id === "r-vis");
  check("ADR-037 bugfix setup: na of+ heeft de nieuwe regel dezelfde orGroup", r.ingredients.length === 2 && !!r.ingredients[1].orGroup && r.ingredients[0].orGroup === r.ingredients[1].orGroup);
  // hoeveelheid eerst invullen (onChange -> setIngAmount, onBlur -> commitIngAmount) — dekt cur.amount != null
  let qtyInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "#");
  qtyInputs[qtyInputs.length - 1].props.onChange({ target: { value: "500" } });
  qtyInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "#");
  qtyInputs[qtyInputs.length - 1].props.onBlur();
  // productnaam invullen (onChange -> draft, onBlur -> resolveIng) met amount al gezet
  let nameInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…");
  nameInputs[nameInputs.length - 1].props.onChange({ target: { value: "Wortels" } });
  nameInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…");
  nameInputs[nameInputs.length - 1].props.onBlur();
  r = t.recipesState().find((x) => x.id === "r-vis");
  check("ADR-037 bugfix: na invullen productnaam (met amount) blijft orGroup behouden", r.ingredients[1].name === "Wortels" && r.ingredients[1].amount === 500 && r.ingredients[1].orGroup === r.ingredients[0].orGroup);
  check("ADR-037 bugfix: rij blijft ingesprongen (orindent) in de UI", t.html().indexOf("orindent") !== -1);
  // autocomplete-selectie (selectIngProduct) met amount al gezet behoudt orGroup ook
  t.btnByTitle("Of-alternatief toevoegen als extra productregel").props.onClick();
  qtyInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "#");
  qtyInputs[qtyInputs.length - 1].props.onChange({ target: { value: "5" } });
  t.findAll((n) => n.type === "input" && n.props.placeholder === "#")[qtyInputs.length - 1].props.onBlur();
  nameInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…");
  const last = nameInputs[nameInputs.length - 1];
  last.props.onChange({ target: { value: "Wort" } }); // >= 2 letters -> suggestielijst
  const sugg = t.findAll((n) => n.props && String(n.props.className || "").indexOf("suggest-item") !== -1);
  check("ADR-037 bugfix setup: suggestielijst verschijnt bij >= 2 letters", sugg.length > 0);
  if (sugg.length) sugg[0].props.onMouseDown({ preventDefault() {} }); // selectIngProduct
  r = t.recipesState().find((x) => x.id === "r-vis");
  check("ADR-037 bugfix: na autocomplete-selectie blijft orGroup behouden op alle 3 regels", r.ingredients.length === 3 && r.ingredients.every((i) => i.orGroup === r.ingredients[0].orGroup));
}

// ---------- 5. Dekking: lege-naam paden (resolveIng/resolveNewIng) + Nieuw-recept-sheet ----------
{
  // edit-modus: naam van een or-alternatief wissen -> rij weg, orGroup bij overgebleven 1 lid gewist
  const onlyZalm = { ...RECIPE_VIS, ingredients: [RECIPE_VIS.ingredients[0]] };
  const t = make(seedWith([onlyZalm]));
  t.findTab("Recepten").props.onClick();
  t.btnByTitle("Recept bewerken").props.onClick();
  t.btnByTitle("Of-alternatief toevoegen als extra productregel").props.onClick();
  let nameInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…");
  nameInputs[nameInputs.length - 1].props.onChange({ target: { value: "Wortels" } });
  nameInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…");
  nameInputs[nameInputs.length - 1].props.onBlur();
  let r = t.recipesState().find((x) => x.id === "r-vis");
  check("setup: 2e regel 'Wortels' in orGroup", r.ingredients.length === 2 && r.ingredients[1].name === "Wortels" && r.ingredients[1].orGroup === r.ingredients[0].orGroup);
  nameInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…");
  nameInputs[nameInputs.length - 1].props.onChange({ target: { value: "" } });
  t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…")[nameInputs.length - 1].props.onBlur();
  r = t.recipesState().find((x) => x.id === "r-vis");
  check("lege naam wist de rij (orGroup-opschoning bij 1 lid gebeurt via ✕/load)", r.ingredients.length === 1);
}
{
  // Nieuw-recept-sheet: resolveNewIng (naam + lege naam) en selectNewIngProduct (autocomplete)
  const t = make(seedWith([RECIPE_VIS]));
  t.findTab("Recepten").props.onClick();
  t.btnByTitle("Recept toevoegen").props.onClick();
  t.btnByText("Ingrediënt toevoegen").props.onClick();
  let nameInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…");
  check("Nieuw recept: 1 lege ingrediënt-rij na toevoegen", nameInputs.length === 1);
  nameInputs[0].props.onChange({ target: { value: "Wortels" } });
  t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…")[0].props.onBlur();
  t.btnByText("Ingrediënt toevoegen").props.onClick();
  nameInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…");
  nameInputs[nameInputs.length - 1].props.onChange({ target: { value: "Wort" } });
  const sugg = t.findAll((n) => n.props && String(n.props.className || "").indexOf("suggest-item") !== -1);
  if (sugg.length) sugg[0].props.onMouseDown({ preventDefault() {} });
  t.btnByText("Ingrediënt toevoegen").props.onClick();
  nameInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Productnaam…");
  nameInputs[nameInputs.length - 1].props.onBlur(); // lege naam -> resolveNewIng('') -> rij weg
  const nr = t.nrState();
  check("Nieuw recept: resolveNewIng + selectNewIngProduct + lege-naam gedekt", Array.isArray(nr.ingredients) && nr.ingredients.length === 2 && nr.ingredients.some((i) => i && i.name === "Wortels"));
}

console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
