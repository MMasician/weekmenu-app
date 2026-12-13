/* Tests voor ADR-045 — voedingswaarden in het weekmenu-detail (mocks docs/ux/voedingswaarden-weekmenu/):
   - weekmenu (gelockte dag uitgeklapt): blok Voedingswaarden onder de bereiding (alleen bij bekende OFF-waarden)
   - or-groep: zonder keuze telt de hoofdregel; na keuze (entry.orChoice) telt de gekozen rij + footer "incl. gekozen of-optie"
   - per portie schaalt op het aantal eters van die dag (entry.eaters override)
   Run: node tools/test-adr-045.cjs (of via tools/run-tests.cjs) */
'use strict';
const path = require("path");
const { loadApp, serialize } = require(path.join(__dirname, "render-harness.cjs"));

const APP = path.join(__dirname, "..", "src", "app.js");

const pad2 = (n) => String(n).padStart(2, "0");
const dateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const TODAY = dateKey(new Date());

let fails = 0;
const check = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " - " + name); if (!ok) fails++; };

const PRODUCTS = [
  { id: "p-kip", name: "Kipfilet", cat: "vlees/vis", market: null, unit: "g", tags: [], pack: null, nutrition: { per100: { energyKcal: 165, fat: 3.6, carbs: 0, fiber: 0, protein: 31, salt: 0.1 } } },
  { id: "p-tofu", name: "Tofu", cat: "vega", market: null, unit: "g", tags: [], pack: null, nutrition: { per100: { energyKcal: 76, fat: 4.8, carbs: 1.9, fiber: 0.3, protein: 8, salt: 0 } } },
  { id: "p-rijst", name: "Rijst", cat: "granen", market: null, unit: "g", tags: [], pack: null, nutrition: { per100: { energyKcal: 130, fat: 0.3, carbs: 28, fiber: 0.4, protein: 2.7, salt: 0 } } },
  { id: "p-saus", name: "Teriyakisaus", cat: "(maaltijd)saus", market: null, unit: "ml", tags: [], pack: null }, // geen nutrition -> telt niet mee
];
const RECIPE = {
  id: "r-wok", name: "Wokschotel", cat: "vlees", timeCat: "normaal", tags: [], bereiding: "Wokken.",
  ingredients: [
    { pid: "p-kip", amount: 400, unit: "g", name: "Kipfilet", orGroup: "g1" },
    { pid: "p-tofu", amount: 300, unit: "g", name: "Tofu", orGroup: "g1" },
    { pid: "p-rijst", amount: 400, unit: "g", name: "Rijst" },
    { pid: "p-saus", amount: 45, unit: "ml", name: "Teriyakisaus" },
  ],
};
// hoofdregel kip: 400 g kip (165 kcal/100g) + 400 g rijst (130) = 660 + 520 = 1180 kcal per gerecht
// gekozen tofu: 300 g tofu (76) + 520 = 748 kcal per gerecht
const seedWith = (menuByDate) => ({
  settings: { householdSize: 4, weekStartDay: 0, markets: [{ key: "ah", label: "Albert Heijn", defaultShop: true }] },
  products: PRODUCTS, recipes: [RECIPE],
  stock: [], stockLocations: [], extraItems: [], menuByDate, checked: {},
});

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
  const html = () => JSON.stringify(serialize(render()));
  render();
  return { m, render, findAll, findNode, html };
}

// ---------- 1. Blok verschijnt + or-keuze telt mee (4 eters standaard) ----------
{
  const t = make(seedWith({ [TODAY]: { id: "r-wok", locked: true } }));
  const dishInput = t.findNode((n) => n.type === "input" && String(n.props.className || "") === "dish-input" && n.props.value === "Wokschotel");
  check("setup: gelockte dag van vandaag gevonden", !!dishInput);
  dishInput.props.onClick(); // uitklappen
  let h = t.html();
  check("ADR-045 weekmenu: blok 'Voedingswaarden' onder de bereiding (bekende OFF-waarden)", h.indexOf("Voedingswaarden") !== -1 && h.indexOf("Energie") !== -1);
  check("ADR-045 weekmenu: default per portie (4 eters), hoofdregel kip — 1180/4 = 295 kcal", h.indexOf("295 kcal") !== -1);
  check("ADR-045 weekmenu: zónder or-keuze géén 'incl. gekozen of-optie'", h.indexOf("incl. gekozen of-optie") === -1);

  // per gerecht wisselen -> 1180 kcal
  t.findNode((n) => n.type === "button" && JSON.stringify(n.children || []).indexOf("per gerecht") !== -1).props.onClick();
  h = t.html();
  check("ADR-045 weekmenu: per gerecht toont 1180 kcal (hoofdregel kip)", h.indexOf("1180 kcal") !== -1);

  // or-keuze maken: tag openklappen, tofu-rij klikken
  t.findNode((n) => n.type === "button" && String(n.props.className || "").indexOf("ortag") === 0).props.onClick();
  const orows = t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("orow") === 0);
  orows.find((n) => JSON.stringify(n.children || []).indexOf("Tofu") !== -1).props.onClick();
  h = t.html();
  check("ADR-045 weekmenu: na or-keuze (tofu) per gerecht = 748 kcal", h.indexOf("748 kcal") !== -1 && h.indexOf("1180 kcal") === -1);
  check("ADR-045 weekmenu: footer meldt 'incl. gekozen of-optie'", h.indexOf("incl. gekozen of-optie") !== -1);

  // terug naar per portie -> 748/4 = 187 kcal
  t.findNode((n) => n.type === "button" && JSON.stringify(n.children || []).indexOf("per portie") !== -1).props.onClick();
  h = t.html();
  check("ADR-045 weekmenu: per portie na keuze = 748/4 = 187 kcal", h.indexOf("187 kcal") !== -1);
}

// ---------- 2. Per portie schaalt op eters-override van de dag (2 eters) ----------
{
  const t = make(seedWith({ [TODAY]: { id: "r-wok", locked: true, eaters: 2, orChoice: { g1: 1 } } }));
  t.findNode((n) => n.type === "input" && String(n.props.className || "") === "dish-input" && n.props.value === "Wokschotel").props.onClick();
  const h = t.html();
  check("ADR-045 weekmenu: per portie gebruikt eters van de dag (748/2 = 374 kcal)", h.indexOf("374 kcal") !== -1);
  check("ADR-045 weekmenu: footer 'incl. gekozen of-optie' bij seeded orChoice", h.indexOf("incl. gekozen of-optie") !== -1);
}

// ---------- 3. Geen blok zonder bekende OFF-waarden ----------
{
  const noNutri = PRODUCTS.map((p) => ({ ...p, nutrition: undefined }));
  const seed = seedWith({ [TODAY]: { id: "r-wok", locked: true } });
  seed.products = noNutri;
  const t = make(seed);
  t.findNode((n) => n.type === "input" && String(n.props.className || "") === "dish-input" && n.props.value === "Wokschotel").props.onClick();
  check("ADR-045 weekmenu: geen blok als geen enkel ingrediënt OFF-waarden heeft", t.html().indexOf("Voedingswaarden") === -1);
}

console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
