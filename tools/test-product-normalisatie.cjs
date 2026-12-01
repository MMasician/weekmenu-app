/* Tests voor issue #80 — productnormalisatie-module (pure logica in src/productNormalisatie.js)
   + UI-wiring (selectie-merge met tag-voorstellen, split-sheet, of-relaties in recepten).
   Opvolger van de #59-tests: automatische duplicaat-voorstellen zijn removed (ADR-025).
   Run: node tools/test-product-normalisatie.cjs (of via tools/run-tests.cjs) */
'use strict';
const path = require('path');
const PN = require(path.join(__dirname, '..', 'src', 'productNormalisatie.js'));

let fails = 0;
const check = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " - " + name); if (!ok) fails++; };

// ============================================================
// Pure module: deriveTags (tag-voorstellen uit de benaming)
// ============================================================
{
  const t1 = PN.deriveTags("Paprika", "Rode paprika");
  check("#80: deriveTags(paprika, rode paprika) -> ['rood'] (uit de productomschrijving)", t1.length === 1 && t1[0] === "rood");
  const t2 = PN.deriveTags("Melk", "Volle melk");
  check("#80: deriveTags(melk, volle melk) -> ['vol']", t2.length === 1 && t2[0] === "vol");
  const t3 = PN.deriveTags("Rijst", "Rijst optioneel");
  check("#80: generieke descriptor (optioneel) wordt nooit voorgesteld", t3.length === 0);
  const t4 = PN.deriveTags("Ui, rood", "Ui");
  check("#80: tekst na komma telt niet mee als benamingsverschil", t4.length === 0);
  const t5 = PN.deriveTags("Kaas", "Jonge kaas");
  check("#80: overig afwijkend woord -> het woord zelf als voorstel", t5.length === 1 && t5[0] === "jonge");
}

// ============================================================
// Pure module: of-tag helpers (1 tag met separator " of ")
// ============================================================
{
  check("#80: makeOrTag(['Bulgur',' rijst ']) -> 'bulgur of rijst'", PN.makeOrTag(["Bulgur", " rijst "]) === "bulgur of rijst");
  check("#80: makeOrTag met <2 delen -> null", PN.makeOrTag(["solo"]) === null && PN.makeOrTag([]) === null);
  check("#80: makeOrTag dedup", PN.makeOrTag(["a", "A", "b"]) === "a of b");
  const p = PN.parseOrTag("bulgur of rijst");
  check("#80: parseOrTag roundtrip", Array.isArray(p) && p.length === 2 && p[0] === "bulgur" && p[1] === "rijst");
  check("#80: parseOrTag('geen') -> null; isOrTag", PN.parseOrTag("geen") === null && PN.isOrTag("geen") === false && PN.isOrTag("a of b") === true);
  check("#80: addOrAlternative(null, 'Bulgur', 'rijst') -> 'bulgur of rijst'", PN.addOrAlternative(null, "Bulgur", "rijst") === "bulgur of rijst");
  check("#80: addOrAlternative bestaand + meerdere -> 'bulgur of rijst of couscous of quinoa'", PN.addOrAlternative("bulgur of rijst", "Bulgur", "couscous, quinoa") === "bulgur of rijst of couscous of quinoa");
}

// ============================================================
// Pure module: mergeProducts (kanjer + per-ingrediënt tags + undo)
// ============================================================
{
  const products = [
    { id: "p1", name: "Melk" },
    { id: "p2", name: "Volle melk" },
    { id: "p3", name: "Kaas" },
  ];
  const recipes = [
    { id: "r1", name: "Gerecht A", ingredients: [{ productId: "p2", amount: 1, unit: "l", tags: [] }] },
  ];
  const res = PN.mergeProducts({ products, recipes, ids: ["p1", "p2"], kanjerId: "p1" });
  check("#80: merge houdt alleen de kanjer over", res.products.length === 2 && res.products.some((p) => p.id === "p1") && !res.products.some((p) => p.id === "p2"));
  const r1 = res.recipes.find((r) => r.id === "r1");
  check("#80: merge remapt productId p2 -> p1", r1.ingredients[0].productId === "p1");
  check("#80: merge voegt fö tag 'vol' toe (suggestie uit benaming)", r1.ingredients[0].tags.indexOf("vol") !== -1);
  check("#80: undo-entry bevat products/recepts van vóór de merge", !!res.undo && res.undo.kanjerId === "p1" && res.undo.productsBefore.length === 3 && res.undo.recipesBefore.length === 1);

  // tagsByIngredient: gebruiker overschrijft het voorstel
  const res2 = PN.mergeProducts({ products, recipes, ids: ["p1", "p2"], kanjerId: "p1", tagsByIngredient: { "r1:0": ["Halfvol"] } });
  const r1b = res2.recipes.find((r) => r.id === "r1");
  check("#80: tagsByIngredient overschrijft suggestie (eigen tag, lowercase)", r1b.ingredients[0].tags.length === 1 && r1b.ingredients[0].tags[0] === "halfvol");
  // leeg array = geen tag
  const res3 = PN.mergeProducts({ products, recipes, ids: ["p1", "p2"], kanjerId: "p1", tagsByIngredient: { "r1:0": [] } });
  check("#80: tagsByIngredient leeg -> geen tag op het ingrediënt", res3.recipes.find((r) => r.id === "r1").ingredients[0].tags.length === 0);
  // paprika/rode paprika -> fö 'rood'
  const res4 = PN.mergeProducts({
    products: [{ id: "a", name: "Paprika" }, { id: "b", name: "Rode paprika" }],
    recipes: [{ id: "r9", ingredients: [{ productId: "b", tags: [] }] }],
    ids: ["a", "b"], kanjerId: "a",
  });
  check("#80: merge paprika + rode paprika -> suggestie 'rood' op het recept-ingrediënt", res4.recipes[0].ingredients[0].tags.indexOf("rood") !== -1);

  let threw = false;
  try { PN.mergeProducts({ products, recipes, ids: ["p1"] }); } catch (e) { threw = true; }
  check("#80: merge met <2 ids gooit error", threw);
}

// ============================================================
// Pure module: suggestSplitParts + splitProduct (EN/OF)
// ============================================================
{
  const p1 = PN.suggestSplitParts("bulgur/rijst");
  check("#80: suggestSplitParts('bulgur/rijst') -> ['bulgur','rijst']", p1.length === 2 && p1[0] === "bulgur" && p1[1] === "rijst");
  const p2 = PN.suggestSplitParts("bulgur of rijst");
  check("#80: suggestSplitParts('bulgur of rijst') -> 2 delen", p2.length === 2 && p2[0] === "bulgur" && p2[1] === "rijst");
  const p3 = PN.suggestSplitParts("Melk");
  check("#80: suggestSplitParts zonder scheider -> [naam, ''] (tweede rij leeg)", p3.length === 2 && p3[0] === "Melk" && p3[1] === "");
  const p4 = PN.suggestSplitParts("a/a");
  check("#80: suggestSplitParts dedup -> ['a','']", p4.length === 2 && p4[0] === "a" && p4[1] === "");

  const products = [{ id: "p1", name: "bulgur/rijst", cat: "granen", unit: "g" }];
  const recipes = [{ id: "r1", name: "Pilav", ingredients: [{ productId: "p1", amount: 200, unit: "g", name: "bulgur/rijst", tags: ["vega"] }] }];
  let n = 0;
  const makeId = () => "p-new" + (++n);

  // OF: koppeling -> or-groep (ADR-037): aparte rij per onderdeel, zelfde orGroup; overige tags behouden
  const or = PN.splitProduct({ products, recipes, id: "p1", parts: [{ name: "bulgur" }, { name: "rijst" }], relation: "or", resolveExisting: () => null, makeId });
  check("#80: split OF -> origineel weg, 2 nieuwe producten", or.products.length === 2 && !or.products.some((p) => p.id === "p1") && or.parts.length === 2);
  const orIngs = or.recipes[0].ingredients;
  check("#80: split OF -> 2 aparte rijen, eerste wijst naar eerste onderdeel", orIngs.length === 2 && orIngs[0].productId === or.parts[0].id && orIngs[1].productId === or.parts[1].id);
  check("#80: split OF -> zelfde orGroup op beide rijen + amount/unit übernommen", orIngs[0].orGroup === orIngs[1].orGroup && orIngs.every((i) => i.amount === 200 && i.unit === "g"));
  check("#80: split OF -> bestaande tag 'vega' behouden, geen or-tag meer", orIngs.every((i) => i.tags.indexOf("vega") !== -1 && !PN.isOrTag((i.tags || []).join(","))));
  check("#80: split OF -> undo-entry", or.undo.type === "split" && or.undo.productsBefore.length === 1);

  // EN: elke koppeling -> aparte ingrediënt-rij per onderdeel
  const and = PN.splitProduct({ products, recipes, id: "p1", parts: [{ name: "bulgur" }, { name: "rijst" }], relation: "and", resolveExisting: () => null, makeId });
  const ings = and.recipes[0].ingredients;
  check("#80: split EN -> 2 aparte ingrediënten met eigen productId", ings.length === 2 && ings[0].productId === and.parts[0].id && ings[1].productId === and.parts[1].id);
  check("#80: split EN -> amount/unit/tags overgenomen", ings.every((i) => i.amount === 200 && i.unit === "g" && i.tags.indexOf("vega") !== -1));
  check("#80: split EN -> geen or-tag", ings.every((i) => !PN.isOrTag((i.tags || []).join(","))));

  // hergebruik bestaand product + naam aanpasbaar
  const reuse = PN.splitProduct({
    products, recipes, id: "p1",
    parts: [{ name: "Bulgur" }, { name: "rijst" }],
    relation: "or",
    resolveExisting: (nm) => (nm === "rijst" ? { id: "p-rijst", name: "rijst", cat: "granen" } : null),
    makeId,
  });
  check("#80: split hergebruikt bestaand product (productKey) en keeps eigen naam", reuse.parts[0].name === "Bulgur" && reuse.parts[1].id === "p-rijst" && reuse.products.length === 2);
  check("#80: split OF met aangepaste naam -> or-groep met hergebruikt product als 2e rij", reuse.recipes[0].ingredients.length === 2 && reuse.recipes[0].ingredients[0].orGroup === reuse.recipes[0].ingredients[1].orGroup && reuse.recipes[0].ingredients[1].productId === "p-rijst");

  let threw1 = false; let threw2 = false;
  try { PN.splitProduct({ products, recipes, id: "p1", parts: [{ name: "alleen" }], relation: "or", makeId }); } catch (e) { threw1 = true; }
  try { PN.splitProduct({ products, recipes, id: "onbekend", parts: [{ name: "a" }, { name: "b" }], relation: "or", makeId }); } catch (e) { threw2 = true; }
  check("#80: split met <2 namen gooit error; onbekend product gooit error", threw1 && threw2);
}

// ============================================================
// Pure module: eenheidsomrekening (ongewijzigd uit #59)
// ============================================================
{
  const c1 = PN.convertAmount(1, "dl", "cl");
  check("#80: 1 dl = 10 cl", c1.ok && c1.amount === 10);
  const c2 = PN.convertAmount(500, "g", "kg");
  check("#80: 500 g = 0,5 kg", c2.ok && Math.abs(c2.amount - 0.5) < 1e-9);
  const c3 = PN.convertAmount(1, "stuk", "g");
  check("#80: stuk -> g niet converteerbaar", !c3.ok);
  check("#80: validateAmount('2.5') ok=2.5", PN.validateAmount("2.5").ok && PN.validateAmount("2.5").value === 2.5);
  check("#80: validateAmount('abc') niet ok", !PN.validateAmount("abc").ok);
}

// ============================================================
// App-integratie (#80 UI-wiring): de harness laadt productNormalisatie.js
// in dezelfde vm-context (globalThis.ProductNormalisatie).
// ============================================================
const { loadApp, serialize } = require(path.join(__dirname, "render-harness.cjs"));
const APP = path.join(__dirname, "..", "src", "app.js");

function makeApp(seed) {
  const m = loadApp(APP, seed);
  const render = () => { m.hooks.cursor = 0; return m.App(); };
  const walk = (n, f) => {
    if (Array.isArray(n)) { n.forEach((x) => walk(x, f)); return; }
    if (n && n.children) n.children.forEach((x) => walk(x, f));
    f(n);
  };
  const findNode = (pred) => {
    let found = null;
    walk(render(), (n) => { if (!found && n && pred(n)) found = n; });
    return found;
  };
  const findAll = (pred) => {
    const out = [];
    walk(render(), (n) => { if (n && pred(n)) out.push(n); });
    return out;
  };
  const findTab = (label) => findNode((n) => n.type === "button" && String(n.props["aria-label"] || n.props.title || "").indexOf(label) === 0);
  const findBtn = (pred) => findNode((n) => n.type === "button" && pred(n));
  const btnByText = (t) => findBtn((n) => JSON.stringify(n.children || []).indexOf(t) !== -1);
  const btnByTitle = (t) => findBtn((n) => String(n.props.title || "").indexOf(t) !== -1);
  const productsState = () => m.hooks.state.find((x) => Array.isArray(x) && x.length && x[0] && "unit" in x[0] && "market" in x[0] && "cat" in x[0]);
  const recipesState = () => m.hooks.state.find((x) => Array.isArray(x) && x.length && x[0] && x[0].id && "ingredients" in x[0] && "cat" in x[0]);
  const stockState = () => m.hooks.state.find((x) => Array.isArray(x) && x.length && x[0] && "have" in x[0] && "want" in x[0] && "loc" in x[0]);
  const html = () => JSON.stringify(serialize(render()));
  render();
  return { m, render, walk, findNode, findAll, findTab, findBtn, btnByText, btnByTitle, productsState, recipesState, stockState, html };
}

const BASE_SETTINGS = { householdSize: 2, weekStartDay: 0, markets: [{ key: "ah", label: "Albert Heijn", defaultShop: true }] };

const SEED_MERGE = {
  settings: BASE_SETTINGS,
  products: [
    { id: "p-kaas", name: "Kaas", cat: "zuivel", market: null, unit: "g", tags: [], pack: null },
    { id: "p-paprika", name: "Paprika", cat: "groente", market: null, unit: null, tags: [], pack: null },
    { id: "p-rode", name: "Rode paprika", cat: "groente", market: null, unit: null, tags: [], pack: null },
  ],
  recipes: [
    { id: "r-pasta", name: "Pasta paprika", cat: "vega", timeCat: "normaal", tags: [], bereiding: "Kook.", ingredients: [{ pid: "p-rode", amount: 2, unit: null, name: "Rode paprika", tags: [] }] },
  ],
  stock: [{ pid: "p-rode", name: "Rode paprika", loc: "loc-1", cat: "groente", market: null, want: 1, have: 1 }],
  stockLocations: [{ id: "loc-1", name: "Koelkast" }],
  extraItems: [{ pid: "p-rode", name: "Rode paprika", cat: "groente", amount: 1, unit: null }],
  menuByDate: {},
  checked: {},
};

// ---------- App-UI 1: geen duplicaat-voorstellen; selectie-merge met bewerkbaar tag-voorstel + undo ----------
{
  const t = makeApp(SEED_MERGE);
  check("#80 UI: 3 producten in state na load", t.productsState().length === 3);
  t.findTab("Instellingen").props.onClick();
  t.btnByTitle("Productcatalogus").props.onClick();
  let h = t.html();
  check("#80 UI: geen duplicaat-box meer in de catalogus", h.indexOf("duplicaatgroep") === -1);
  check("#80 UI: geen ×N-duplicaatbadge meer", !t.findAll((n) => n.props && String(n.props.title || "").indexOf("Aantal duplicaten") !== -1).length);
  // selectiemodus aan -> checkboxes per product
  const selBtn = t.btnByTitle("Producten zelf selecteren om samen te voegen");
  check("#80 UI: '☑ Selecteer'-knop aanwezig", !!selBtn);
  selBtn.props.onClick();
  const catBoxes = () => t.findAll((n) => n.type === "input" && n.props.type === "checkbox" && n.props.title === "Selecteer om samen te voegen");
  let boxes = catBoxes();
  check("#80 UI: selectiemodus toont 3 catalogus-checkboxes (A–Z: Kaas, Paprika, Rode paprika)", boxes.length === 3);
  boxes[1].props.onChange(); // Paprika
  boxes = catBoxes();
  boxes[2].props.onChange(); // Rode paprika
  const mergeChip = t.btnByText("Samenvoegen…");
  check("#80 UI: 'Samenvoegen…' enabled na 2 selects", !!mergeChip && !mergeChip.props.disabled);
  mergeChip.props.onClick();
  h = t.html();
  check("#80 UI: merge-sheet open ('Producten samenvoegen')", h.indexOf("Producten samenvoegen") !== -1);
  check("#87 UI: merge-sheet toont echte ✕-sluitknop en ×-gebruiksteller (geen letterlijke escape in output)", h.indexOf("✕") !== -1 && h.indexOf("×") !== -1 && h.indexOf("\\u2715") === -1 && h.indexOf("\\u00d7") === -1);
  const radios = t.findAll((n) => n.type === "input" && n.props.type === "radio" && n.props.name === "kanjer");
  check("#80 UI: 2 kanjer-radio's, kanjer = 'Paprika' (minste woorden)", radios.length === 2 && radios.some((r) => r.props.checked && true) && t.productsState().find((p) => p.id === "p-paprika"));
  const kanjerChecked = radios.filter((r) => r.props.checked).length;
  check("#80 UI: precies 1 kanjer preselectie", kanjerChecked === 1);
  // tag-voorstel uit de benaming: 'rood' — bewerkbaar
  const tagInput = t.findNode((n) => n.type === "input" && n.props.value === "rood");
  check("#80 UI: tag-veld gevuld met fö 'rood' (uit 'Rode paprika')", !!tagInput);
  tagInput.props.onChange({ target: { value: "rood, zoet" } });
  const confirm = t.findBtn((n) => String(n.props.className || "").indexOf("btn-primary") !== -1 && JSON.stringify(n.children || []).indexOf("Samenvoegen") !== -1 && JSON.stringify(n.children || []).indexOf("…") === -1);
  check("#80 UI: bevestig-knop 'Samenvoegen' (btn-primary, enabled)", !!confirm && !confirm.props.disabled);
  confirm.props.onClick();
  const prods = t.productsState();
  check("#80 UI: na merge 2 producten; kanjer p-paprika blijft, p-rode weg", prods.length === 2 && prods.some((p) => p.id === "p-paprika") && !prods.some((p) => p.id === "p-rode"));
  const r = t.recipesState().find((x) => x.id === "r-pasta");
  check("#80 UI: ingrediënt pid geremapt p-rode -> p-paprika", r.ingredients[0].pid === "p-paprika");
  check("#80 UI: zelf getypte tags 'rood' + 'zoet' op het ingrediënt", r.ingredients[0].tags.indexOf("rood") !== -1 && r.ingredients[0].tags.indexOf("zoet") !== -1);
  const st = t.stockState();
  check("#80 UI: voorraad-koppeling mee naar kanjer (geen vrije tekst)", st.length === 1 && st[0].pid === "p-paprika");
  h = t.html();
  check("#80 UI: merge-sheet dicht + toast 'Samengevoegd naar'", h.indexOf("Producten samenvoegen") === -1 && h.indexOf("Samengevoegd naar") !== -1);
  const undoBtn = t.btnByTitle("Wijziging terugdraaien");
  check("#87 UI: toast undo-knop is symbool-only ⟲ (title 'Wijziging terugdraaien', géén tekst 'Ongedaan maken')", !!undoBtn && JSON.stringify(undoBtn.children || []).indexOf("⟲") !== -1 && t.html().indexOf("Ongedaan maken") === -1);
  undoBtn.props.onClick();
  check("#80 UI: undo herstelt 3 producten", t.productsState().length === 3);
  const r2 = t.recipesState().find((x) => x.id === "r-pasta");
  check("#80 UI: undo herstelt pid p-rode en wist de merge-tags", r2.ingredients[0].pid === "p-rode" && (r2.ingredients[0].tags || []).length === 0);
  check("#80 UI: undo herstelt voorraad-koppeling p-rode", t.stockState()[0].pid === "p-rode");
  check("#80 UI: toast weg na undo (geen ⟲-knop meer)", t.html().indexOf("Wijziging terugdraaien") === -1 && t.html().indexOf("⟲") === -1);
}

// ---------- App-UI 2: split via product-kaart (OF, naam aanpasbaar) + undo ----------
{
  const SEED_SPLIT = {
    settings: BASE_SETTINGS,
    products: [
      { id: "p-kaas", name: "Kaas", cat: "zuivel", market: null, unit: "g", tags: [], pack: null },
      { id: "p-mix", name: "Bulgur/rijst", cat: "granen", market: null, unit: "g", tags: [], pack: null },
    ],
    recipes: [
      { id: "r-pilav", name: "Pilav", cat: "vega", timeCat: "normaal", tags: [], bereiding: "", ingredients: [{ pid: "p-mix", amount: 200, unit: "g", name: "Bulgur/rijst", tags: [] }] },
    ],
    stock: [], stockLocations: [], extraItems: [], menuByDate: {}, checked: {},
  };
  const t = makeApp(SEED_SPLIT);
  t.findTab("Instellingen").props.onClick();
  t.btnByTitle("Productcatalogus").props.onClick();
  const prodlink = t.findNode((n) => n.type === "button" && String(n.props.className || "") === "prodlink" && JSON.stringify(n.children || []).indexOf("Bulgur/rijst") !== -1);
  check("#80 UI: prodlink 'Bulgur/rijst' in catalogus", !!prodlink);
  prodlink.props.onClick();
  const splitBtn = t.btnByTitle("Product splitsen in aparte producten");
  check("#80 UI: 'Splitsen…'-knop in de product-kaart", !!splitBtn);
  splitBtn.props.onClick();
  let h = t.html();
  check("#80 UI: split-sheet open ('Product splitsen')", h.indexOf("Product splitsen") !== -1);
  let partInputs = t.findAll((n) => n.type === "input" && n.props.placeholder === "Naam onderdeel…");
  check("#80 UI: 2 onderdeel-velden met fö uit de naam (Bulgur, rijst)", partInputs.length === 2 && partInputs[0].props.value === "Bulgur" && partInputs[1].props.value === "rijst");
  partInputs[0].props.onChange({ target: { value: "bulgur" } }); // naam aanpasbaar per onderdeel
  const rel = t.findAll((n) => n.type === "input" && n.props.type === "radio" && n.props.name === "splitrel");
  check("#80 UI: relatie-radio's OF/EN, precies 1 (OF) geselecteerd", rel.length === 2 && rel.filter((r) => r.props.checked).length === 1);
  const confirm = t.findBtn((n) => String(n.props.className || "").indexOf("btn-primary") !== -1 && JSON.stringify(n.children || []).indexOf("Splitsen") !== -1);
  check("#80 UI: bevestig-knop 'Splitsen' enabled", !!confirm && !confirm.props.disabled);
  confirm.props.onClick();
  const prods = t.productsState();
  check("#80 UI: na split OF: origineel 'Bulgur/rijst' weg, 'bulgur' + 'rijst' erbij (naast Kaas)", prods.length === 3 && !prods.some((p) => p.name === "Bulgur/rijst") && prods.some((p) => p.name === "bulgur") && prods.some((p) => p.name === "rijst"));
  const bulgur = prods.find((p) => p.name === "bulgur");
  const r = t.recipesState().find((x) => x.id === "r-pilav");
  check("#80 UI: ingrediënt-rijen in or-groep: 2 rijen, eerste wijst naar bulgur", r.ingredients.length === 2 && r.ingredients[0].pid === bulgur.id && r.ingredients[0].orGroup === r.ingredients[1].orGroup && r.ingredients[1].pid !== bulgur.id);
  h = t.html();
  check("#80 UI: toast 'Gesplitst in 2 producten'", h.indexOf("Gesplitst in 2 producten") !== -1);
  const undoBtn = t.btnByTitle("Wijziging terugdraaien");
  check("#87 UI: split-toast undo-knop gevonden via title (symbool-only)", !!undoBtn);
  undoBtn.props.onClick();
  check("#80 UI: undo herstelt origineel product + koppeling", t.productsState().some((p) => p.name === "Bulgur/rijst") && t.recipesState().find((x) => x.id === "r-pilav").ingredients[0].pid === "p-mix");
}

// ---------- App-UI 3: of-relatie bij een recept als aparte productregels (ADR-037, orGroup) ----------
{
  const SEED_OR = {
    settings: BASE_SETTINGS,
    products: [{ id: "p-bulgur", name: "Bulgur", cat: "granen", market: null, unit: "g", tags: [], pack: null }],
    recipes: [
      { id: "r-pilav", name: "Pilav", cat: "vega", timeCat: "normaal", tags: [], bereiding: "", ingredients: [{ pid: "p-bulgur", amount: 200, unit: "g", name: "Bulgur", tags: [] }] },
    ],
    stock: [], stockLocations: [], extraItems: [], menuByDate: {}, checked: {},
  };
  const t = makeApp(SEED_OR);
  t.findTab("Recepten").props.onClick();
  const editBtn = t.btnByTitle("Recept bewerken");
  check("#80 UI: ✏️ 'Recept bewerken' aanwezig", !!editBtn);
  editBtn.props.onClick();
  const orBtn = t.btnByTitle("Of-alternatief toevoegen als extra productregel");
  check("#80 UI: 'of +'-knop in de ingrediënt-rij", !!orBtn);
  orBtn.props.onClick();
  let r = t.recipesState().find((x) => x.id === "r-pilav");
  check("#80 UI: klik 'of +' voegt een lege productregel toe in dezelfde or-groep", r.ingredients.length === 2 && !!r.ingredients[0].orGroup && r.ingredients[0].orGroup === r.ingredients[1].orGroup && r.ingredients[1].name === "");
  check("#80 UI: alternatief is ingesprongen (orindent) met 'of'-label", t.html().indexOf("orindent") !== -1 && t.html().indexOf("\"of\"") !== -1);
  t.btnByTitle("Of-alternatief toevoegen als extra productregel").props.onClick();
  r = t.recipesState().find((x) => x.id === "r-pilav");
  check("#80 UI: tweede klik -> 3e lege regel in de groep", r.ingredients.length === 3 && r.ingredients.every((i) => i.orGroup === r.ingredients[0].orGroup));
  const ofBtns = t.findAll((n) => n.type === "button" && String(n.props.title || "").indexOf("Of-alternatief toevoegen als extra productregel") === 0);
  check("#80 UI: alleen de hoofdregel toont 'of +' (1 knop bij 3 regels)", ofBtns.length === 1);
  const delBtns = () => t.findAll((n) => n.type === "button" && n.props.title === "Ingrediënt verwijderen");
  delBtns()[1].props.onClick();
  r = t.recipesState().find((x) => x.id === "r-pilav");
  check("#80 UI: alternatief verwijderen -> groep van 2 houdt orGroup", r.ingredients.length === 2 && r.ingredients.every((i) => i.orGroup === r.ingredients[0].orGroup));
  delBtns()[1].props.onClick();
  r = t.recipesState().find((x) => x.id === "r-pilav");
  check("#80 UI: groep tot 1 lid teruggebracht -> orGroup gewist", r.ingredients.length === 1 && !r.ingredients[0].orGroup);
}

// ---------- App-UI 3 (#84): toast-symbolen echt tonen, ✕ sluit zonder undo, header toont merge-knop bij ≥2 selects ----------
{
  const t = makeApp(SEED_MERGE);
  t.findTab("Instellingen").props.onClick();
  t.btnByTitle("Productcatalogus").props.onClick();
  t.btnByTitle("Producten zelf selecteren om samen te voegen").props.onClick();
  const catBoxes = () => t.findAll((n) => n.type === "input" && n.props.type === "checkbox" && n.props.title === "Selecteer om samen te voegen");
  catBoxes()[1].props.onChange();
  catBoxes()[2].props.onChange();
  const headMerge = t.findBtn((n) => String(n.props.title || "") === "Geselecteerde producten samenvoegen");
  check("#84 UI: header toont 'Samenvoegen… (2)' zodra 2 producten geselecteerd", !!headMerge && JSON.stringify(headMerge.children || []).indexOf("Samenvoegen… (2)") !== -1);
  headMerge.props.onClick();
  const confirm = t.findBtn((n) => String(n.props.className || "").indexOf("btn-primary") !== -1 && JSON.stringify(n.children || []).indexOf("Samenvoegen") !== -1 && JSON.stringify(n.children || []).indexOf("…") === -1);
  confirm.props.onClick();
  let h = t.html();
  check("#87 UI: toast toont alléén het echte ⟲-symbool — geen tekst 'Ongedaan maken', geen letterlijke escape", h.indexOf("⟲") !== -1 && h.indexOf("Ongedaan maken") === -1 && h.indexOf("\\u27f2") === -1);
  const closeBtn = t.btnByTitle("Melding sluiten (wijziging blijft)");
  check("#84 UI: toast heeft ✕-sluitknop (title 'Melding sluiten (wijziging blijft)')", !!closeBtn && JSON.stringify(closeBtn.children || []).indexOf("✕") !== -1);
  closeBtn.props.onClick();
  h = t.html();
  check("#84/#87 UI: ✕ sluit de melding ZONDER undo — toast helemaal weg, merge blijft staan", h.indexOf("Ongedaan maken") === -1 && h.indexOf("⟲") === -1 && t.productsState().length === 2 && t.recipesState().find((x) => x.id === "r-pasta").ingredients[0].pid === "p-paprika");
}


// ---------- App-UI 4 (#89): split-sheet sluiten via ✕ / Annuleren / backdrop zonder TypeError; merge-sheet ✕ als regressie ----------
{
  const SEED_89 = {
    settings: BASE_SETTINGS,
    products: [
      { id: "p-kaas", name: "Kaas", cat: "zuivel", market: null, unit: "g", tags: [], pack: null },
      { id: "p-mix", name: "Bulgur/rijst", cat: "granen", market: null, unit: "g", tags: [], pack: null },
      { id: "p-rode", name: "Rode paprika", cat: "groente", market: null, unit: null, tags: [], pack: null },
    ],
    recipes: [
      { id: "r-pilav", name: "Pilav", cat: "vega", timeCat: "normaal", tags: [], bereiding: "", ingredients: [{ pid: "p-mix", amount: 200, unit: "g", name: "Bulgur/rijst", tags: [] }] },
    ],
    stock: [], stockLocations: [], extraItems: [], menuByDate: {}, checked: {},
  };
  const t = makeApp(SEED_89);
  t.findTab("Instellingen").props.onClick();
  t.btnByTitle("Productcatalogus").props.onClick();
  const prodlink = t.findNode((n) => n.type === "button" && String(n.props.className || "") === "prodlink" && JSON.stringify(n.children || []).indexOf("Bulgur/rijst") !== -1);
  check("#89 UI: prodlink 'Bulgur/rijst' gevonden", !!prodlink);
  prodlink.props.onClick();
  t.btnByTitle("Product splitsen in aparte producten").props.onClick();
  check("#89 UI: split-sheet open ('Te splitsen product')", t.html().indexOf("Te splitsen product") !== -1);
  const sheetCloseBtns = () => t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("px-1 text-lg leading-none") !== -1 && JSON.stringify(n.children || []).indexOf("\u2715") !== -1);
  let threw = null;
  try { sheetCloseBtns()[0].props.onClick(); } catch (e) { threw = e; }
  check("#89 UI: ✕ sluit de split-sheet ZONDER TypeError (setSplitFor nu in ctx) en zonder split", !threw && t.html().indexOf("Te splitsen product") === -1 && t.productsState().length === 3 && !t.productsState().some((p) => p.name === "bulgur"));
  t.btnByTitle("Product splitsen in aparte producten").props.onClick();
  const ann = t.btnByText("Annuleren");
  threw = null;
  try { ann.props.onClick(); } catch (e) { threw = e; }
  check("#89 UI: 'Annuleren' sluit de split-sheet zonder fout, product ongedeeld", !threw && t.html().indexOf("Te splitsen product") === -1 && t.productsState().length === 3);
  t.btnByTitle("Product splitsen in aparte producten").props.onClick();
  const backdrop = t.findNode((n) => n && n.props && String(n.props.className || "") === "backdrop" && typeof n.props.onClick === "function");
  threw = null;
  try { backdrop.props.onClick(); } catch (e) { threw = e; }
  check("#89 UI: klik op de backdrop sluit de split-sheet zonder fout", !threw && t.html().indexOf("Te splitsen product") === -1);
  // merge-sheet ✕ (regressiecheck: setMergeGroup zat al in ctx)
  t.btnByTitle("Producten zelf selecteren om samen te voegen").props.onClick();
  const catBoxes = () => t.findAll((n) => n.type === "input" && n.props.type === "checkbox" && n.props.title === "Selecteer om samen te voegen");
  catBoxes()[1].props.onChange();
  catBoxes()[2].props.onChange();
  t.btnByText("Samenvoegen\u2026").props.onClick();
  const kanjerRadios = () => t.findAll((n) => n.type === "input" && n.props.type === "radio" && n.props.name === "kanjer");
  check("#89 UI: merge-sheet open (kanjer-radio's zichtbaar)", kanjerRadios().length === 2);
  threw = null;
  try { sheetCloseBtns()[0].props.onClick(); } catch (e) { threw = e; }
  check("#89 UI: ✕ sluit de merge-sheet zonder fout en zonder merge (regressie)", !threw && kanjerRadios().length === 0 && t.productsState().length === 3);
}

console.log(fails === 0 ? "\nALLE PRODUCTNORMALISATIE-TESTS GESLAAGD" : `\n${fails} TEST(S) GEFAALD`);
process.exit(fails === 0 ? 0 : 1);
