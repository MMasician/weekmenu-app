/* Tests voor ADR-044 — weekmenu/boodschappen UX-wensen (mocks docs/ux/boodschappen-ofrelaties-leesbaarheid/):
   - gelockt gerecht uitgeklapt: detailblok (ingrediënten + bereiding) zit in een scrollbare container (.daydetail)
   - geen app-kop "Weekmenu & Boodschappen · n eters" meer (alleen tabbalk + tab-titelbalk)
   - (maxShopDays incl. gelockte vrije tekst staat in tools/test-boodschappen-lijst.cjs)
   Run: node tools/test-adr-044.cjs (of via tools/run-tests.cjs) */
'use strict';
const path = require("path");
const { loadApp, serialize } = require(path.join(__dirname, "render-harness.cjs"));

const APP = path.join(__dirname, "..", "src", "app.js");

const pad2 = (n) => String(n).padStart(2, "0");
const dateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const TODAY = dateKey(new Date());

let fails = 0;
const check = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " - " + name); if (!ok) fails++; };

const RECIPE = {
  id: "r-lang", name: "Lange stoofpot", cat: "vlees", timeCat: "lang", tags: [],
  bereiding: "Heel lang verhaal ".repeat(60),
  ingredients: [{ pid: "p-gehakt", amount: 500, unit: "g", name: "Gehakt" }],
};
const seed = {
  settings: { householdSize: 5, weekStartDay: 0, markets: [{ key: "ah", label: "Albert Heijn", defaultShop: true }] },
  products: [{ id: "p-gehakt", name: "Gehakt", cat: "vlees/vis", market: null, unit: "g", tags: [], pack: null }],
  recipes: [RECIPE],
  stock: [], stockLocations: [], extraItems: [],
  menuByDate: { [TODAY]: { id: "r-lang", locked: true } },
  checked: {},
};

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

// ---------- 1. ADR-044: geen app-kop meer ----------
{
  const h = html();
  check("ADR-044: geen <h1> app-kop 'Weekmenu & Boodschappen'", findAll((n) => n.type === "h1").length === 0 && h.indexOf("Weekmenu &") === -1);
  check("ADR-044: geen 'n eters'-kop bovenaan (tabbalk + tab-titelbalk blijven)", h.indexOf("Weekmenu · Week van") !== -1);
}

// ---------- 2. ADR-044: uitgeklapt gelockt gerecht zit in scrollbare .daydetail ----------
{
  const dishInput = findNode((n) => n.type === "input" && String(n.props.className || "") === "dish-input" && n.props.value === "Lange stoofpot");
  check("setup: gelockte dag van vandaag gevonden", !!dishInput);
  dishInput.props.onClick(); // uitklappen
  const detail = findNode((n) => n.type === "div" && String(n.props.className || "").indexOf("daydetail") !== -1);
  check("ADR-044: detailblok heeft scroll-container class 'daydetail'", !!detail);
  const h = html();
  check("ADR-044: detail bevat ingrediënten én bereiding binnen de container", h.indexOf("Ingrediënten") !== -1 && h.indexOf("Bereiding") !== -1 && h.indexOf("500 g Gehakt") !== -1);
  check("ADR-044: lange bereiding niet afgekapt in de markup (hele tekst aanwezig)", h.indexOf("Heel lang verhaal") !== -1);
}

console.log(fails ? `\n${fails} FAIL` : "\nALL PASS");
process.exit(fails ? 1 : 0);
