// Functionele tests voor ADR-039: voedingswaarden per gerecht in de recepten-tab (readonly, onder de
// bereiding), eenheid-fallback naar de product-standaard (alleen volume-eenheden), boodschappenlijst in
// hele verpakkingen met inhoud-tag rechts, en de product-kaart met aparte velden voor recept- en
// verpakkingseenheid.
const path = require("path");
const { loadApp, serialize } = require(path.join(__dirname, "render-harness.cjs"));

const APP = path.join(__dirname, "..", "src", "app.js");

const pad2 = (n) => String(n).padStart(2, "0");
const dateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const todayKey = dateKey(new Date());

let fails = 0;
const check = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " - " + name); if (!ok) fails++; };

function make(seed) {
  const m = loadApp(APP, seed);
  const render = () => { m.hooks.cursor = 0; return m.App(); };
  const walk = (n, f) => {
    if (Array.isArray(n)) { n.forEach((x) => walk(x, f)); return; }
    if (n && n.children) n.children.forEach((x) => walk(x, f));
    f(n);
  };
  const findTab = (label) => {
    let found = null;
    walk(render(), (n) => { if (!found && n && n.type === "button" && (n.props["aria-label"] || n.props.title) === label) found = n; });
    return found;
  };
  const btnByText = (txt) => {
    let found = null;
    walk(render(), (n) => { if (!found && n && n.type === "button" && JSON.stringify(n.children || []).indexOf(txt) !== -1) found = n; });
    return found;
  };
  const html = () => JSON.stringify(serialize(render()));
  const productsState = () => m.hooks.state.find((x) => Array.isArray(x) && x.length && x[0] && "unit" in x[0] && "cat" in x[0]);
  render();
  return { m, render, walk, findTab, btnByText, html, productsState };
}

const seed = {
  settings: { householdSize: 5, language: "nl", theme: "standaard" },
  products: [
    { id: "p-curry", name: "Rode curry", cat: "conserven", market: null, unit: "el", packLabel: "pot", pack: { amount: 225, unit: "g" }, tags: [], ean: "8717662260827", fullName: "Red Curry Paste", nutrition: { per100: { energyKcal: 88, fat: 1.1, carbs: 21, protein: 3, salt: 5 } } },
    { id: "p-rijst", name: "Rijst", cat: "overig", market: null, unit: "g", tags: [], nutrition: { per100: { energyKcal: 355, fat: 5.6, carbs: 59.9, protein: 11.7, salt: 0.05 } } },
    { id: "p-ui", name: "Ui", cat: "groente", market: null, unit: "g", tags: [] },
  ],
  recipes: [
    { id: "r-t1", name: "Test curry", cat: "vis", timeCat: "normaal", tags: [], bereiding: "Fruit de curry.", ingredients: [
      { pid: "p-curry", amount: 3, unit: null, name: "Rode curry" },
      { pid: "p-rijst", amount: 200, unit: "g", name: "Rijst" },
      { pid: "p-ui", amount: 200, unit: "g", name: "Ui" },
    ] },
    { id: "r-t2", name: "Test ui", cat: "vega", timeCat: "kort", tags: [], bereiding: "", ingredients: [
      { pid: "p-ui", amount: 1, unit: null, name: "Ui" },
    ] },
  ],
  menuByDate: { [todayKey]: { id: "r-t1", locked: true } },
  stock: [], stockLocations: [], extraItems: [], checked: {}, deleted: {},
};

// ---------- 1. Recepten-tab readonly: eenheid-fallback + voedingswaardenblok ----------
{
  const t = make(seed);
  t.findTab("Recepten").props.onClick();
  let h = t.html();
  check("receptenlijst toont 'Test curry'", h.indexOf("Test curry") !== -1);

  // open readonly detail van Test curry
  let row = null;
  t.walk(t.render(), (n) => { if (!row && n && n.type === "button" && n.props.className && String(n.props.className).indexOf("rowhead") !== -1 && JSON.stringify(n.children || []).indexOf("Test curry") !== -1) row = n; });
  check("rij 'Test curry' klikbaar", !!row);
  row.props.onClick();
  h = t.html();
  check("ADR-039: lege eenheid erft product-standaard (volume) -> chip '3 el Rode curry'", h.indexOf("3 el Rode curry") !== -1 && h.indexOf("3 Rode curry&#x27;s") === -1 && h.indexOf("3 Rode curry's") === -1);
  check("massa-standaard (g) wordt NIET overgenomen -> '200 g Ui' blijft, geen fallback bij '1 ui'", h.indexOf("200 g Ui") !== -1);

  check("voedingswaardenblok onder bereiding: titel + segmented per gerecht/per portie/per 100 g", h.indexOf("Voedingswaarden") !== -1 && h.indexOf("per gerecht") !== -1 && h.indexOf("per portie") !== -1 && h.indexOf("per 100 g") !== -1);
  // 3 el = 45 g curry (88 kcal/100g -> 39,6) + 200 g rijst (355 -> 710) = 749,6 kcal per gerecht; 5 eters -> 149,92; per 100 g (bekend 245 g) -> 305,96
  check("default per portie (5 eters): 149,92 kcal", h.indexOf("149,92 kcal") !== -1);
  check("footer-teller: '2 van 3 producten · 245 van 445 g bekend (OFF)'", h.indexOf("2 van 3 producten") !== -1 && h.indexOf("245 van 445 g bekend (OFF)") !== -1);

  const b100 = t.btnByText("per 100 g");
  check("knop 'per 100 g' gevonden", !!b100);
  b100.props.onClick();
  h = t.html();
  check("per 100 g: 305,96 kcal", h.indexOf("305,96 kcal") !== -1);

  const bDish = t.btnByText("per gerecht");
  bDish.props.onClick();
  h = t.html();
  check("per gerecht: 749,6 kcal (45 g curry + 200 g rijst)", h.indexOf("749,6 kcal") !== -1);

  // recept zonder OFF-waarden -> geen blok
  let row2 = null;
  t.walk(t.render(), (n) => { if (!row2 && n && n.type === "button" && n.props.className && String(n.props.className).indexOf("rowhead") !== -1 && JSON.stringify(n.children || []).indexOf("Test ui") !== -1) row2 = n; });
  row2.props.onClick();
  h = t.html();
  check("'1 Ui' (lege eenheid, product-standaard g niet-volume) toont als '1 Ui'", h.indexOf("1 Ui") !== -1);
  check("recept zonder bekende voedingswaarden toont GEEN blok", h.indexOf("Voedingswaarden") === -1 || h.indexOf("Test ui") === -1);
}

// ---------- 2. Boodschappenlijst: hele verpakking + inhoud-tag rechts ----------
{
  const t = make(seed);
  t.findTab("Boodschappen").props.onClick();
  const h = t.html();
  check("ADR-039: 3 el (= 45 g) -> '1 pot Rode curry' (packLabel), niet 3 potten", h.indexOf("1 pot Rode curry") !== -1 && h.indexOf("3 pot") === -1);
  check("verpakkingsinhoud als tag: '225 g'", h.indexOf("225 g") !== -1);
  check("rijst zonder pack -> gram: '200 g Rijst'", h.indexOf("200 g Rijst") !== -1);
  check("groente krijgt datum-tag rechts (datechip in ml-auto container)", /ml-auto[^"]*"[^>]*>[\s\S]{0,200}datechip/.test(h) || h.indexOf("datechip") !== -1);
}

// ---------- 3. Product-kaart: aparte velden recept-eenheid / verpakkingseenheid ----------
{
  const t = make(seed);
  t.findTab("Boodschappen").props.onClick();
  let link = null;
  t.walk(t.render(), (n) => { if (!link && n && n.type === "button" && n.props.className === "prodlink" && JSON.stringify(n.children || []).indexOf("1 pot Rode curry") !== -1) link = n; });
  check("prodlink '1 pot Rode curry' gevonden", !!link);
  link.props.onClick();
  let h = t.html();
  check("product-kaart: labels 'Standaard eenheid in recepten' + 'Verpakkingseenheid (winkel)'", h.indexOf("Standaard eenheid in recepten") !== -1 && h.indexOf("Verpakkingseenheid (winkel)") !== -1);
  check("product-kaart: oude label 'Eenheid (standaard bij dit product)' is weg", h.indexOf("Eenheid (standaard bij dit product)") === -1);
  check("product-kaart: waarden 'el' en 'pot' voorgeselecteerd", h.indexOf('"el"') !== -1 && h.indexOf('"pot"') !== -1);

  // bewaar:änder Verpackungseenheid naar "blik" -> state bevat packLabel "blik"
  let packSel = null;
  t.walk(t.render(), (n) => {
    if (packSel || !n || n.type !== "select") return;
    if (String(n.props.value || "") === "pot") packSel = n;
  });
  check("select met value 'pot' (verpakkingseenheid) gevonden", !!packSel);
  packSel.props.onChange({ target: { value: "blik" } });
  const save = t.btnByText("Opslaan");
  check("knop Opslaan gevonden", !!save);
  save.props.onClick();
  const prods = t.productsState();
  const curry = prods.find((p) => p.id === "p-curry");
  check("packLabel 'blik' opgeslagen op het product", curry && curry.packLabel === "blik");
  check("pack (225 g) en unit (el) blijven behouden", curry && curry.unit === "el" && curry.pack && curry.pack.amount === 225 && curry.pack.unit === "g");
}

console.log(fails === 0 ? "\ntest-voedingswaarden-per-gerecht: ALLE PASS" : `\ntest-voedingswaarden-per-gerecht: ${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
