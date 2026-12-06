// ADR-038: leesbaarheid & uniformiteit van de uitklapbare lijsten (akkoord PR #107, mocks docs/ux/leesbaarheid-uniformiteit/):
// - weekmenu: dagkolom 2.5rem met 2-letter dagnaam (hoofdletter+kleine, "Za"), bij vandaag alleen "vandaag" (datum weg),
//   gerechtstatus ✅/❗ klein (.mealmini) naast de dagnaam i.p.v. rechts in de regel, geen thumbnail/placeholder bij
//   ingeklapt (wel bij uitgeklapt), invoerveld kaderloos maar nog steeds een typbaar <input>
// - recepten: kaart blijft, regel-kop zonder grijs buttonface-kader (.rowhead), ✏️/📅 knoppen kaal (.iconbtn.bare)
// - voorraad: "op lijst"-tag weg bij tekort, locatienaam zonder grijs kader (.rowhead), kaart blijft
// - instellingen: sectie-info-knopjes kaal (.iconbtn.sm.bare)
const path = require("path");
const fs = require("fs");
const { loadApp, serialize } = require(path.join(__dirname, "render-harness.cjs"));

const APP = path.join(__dirname, "..", "src", "app.js");
const CSS_FILE = path.join(__dirname, "..", "styles.css");

let fails = 0;
const check = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " - " + name); if (!ok) fails++; };

// Vaste klok: wo 2026-11-25 (weekstart za -> week 21-11 t/m 27-11, vandaag = Wo 25-11)
const FIXED_NOW = new Date(2026, 10, 25, 12, 0, 0);
const pad2 = (n) => String(n).padStart(2, "0");
const dateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const TODAY = dateKey(new Date(FIXED_NOW.getTime())); // 2026-11-25

function make(seed) {
  const m = loadApp(APP, seed, FIXED_NOW);
  const render = () => { m.hooks.cursor = 0; return m.App(); };
  const walk = (n, f) => {
    if (Array.isArray(n)) { n.forEach((x) => walk(x, f)); return; }
    if (n && n.children) n.children.forEach((x) => walk(x, f));
    f(n);
  };
  const findTab = (label) => {
    let found = null;
    walk(render(), (n) => { if (n && n.type === "button" && String(n.props["aria-label"] || n.props.title || "") === label) found = n; });
    return found;
  };
  const goTab = (label) => { findTab(label).props.onClick(); render(); };
  const findAll = (pred) => { const out = []; walk(render(), (n) => { if (n && pred(n)) out.push(n); }); return out; };
  const findOne = (pred) => { let f = null; walk(render(), (n) => { if (!f && n && pred(n)) f = n; }); return f; };
  const dayCells = () => findAll((n) => n.type === "div" && n.props.className === "shrink-0" && n.props.style && n.props.style.width === "2.5rem");
  const dayLabel = (c) => { const d = c.children[0]; return d && d.children ? d.children[0] : null; };
  const dayDate = (c) => { const d = c.children[1]; return d && d.children ? d.children.join("") : ""; };
  return { m, render, walk, findTab, goTab, findAll, findOne, dayCells, dayLabel, dayDate, html: () => JSON.stringify(serialize(render())) };
}

const baseSeed = () => ({
  settings: { householdSize: 4, weekStartDay: 0, fishDays: [0, 4], vegaTarget: 2, tagRules: [] },
  products: [{ id: "p1", name: "Kaas", cat: "zuivel", market: null, unit: "g", tags: [] }],
  recipes: [
    { id: "rA", name: "Gerecht A", cat: "vega", timeCat: "normaal", tags: [], bereiding: "Bak 20 min.", ingredients: [] },
    { id: "rB", name: "Gerecht B", cat: "vlees", timeCat: "kort", tags: ["snel"], bereiding: "Roer.", ingredients: [{ pid: "p1", amount: 50, unit: "g", name: "Kaas" }] },
  ],
  menuByDate: { [TODAY]: { id: "rA", locked: true } },
  // #43: recept zonder ingrediënten -> één regel <datum>-rA-noing; na "Verwerk update" (done) -> ✅ in het weekmenu
  done: { [`${TODAY}-rA-noing`]: true },
  stock: [{ i: "s1", loc: "loc-kast", name: "Melk", have: 0, want: 2 }],
  stockLocations: [{ id: "loc-kast", name: "Voorraadkast" }],
  extraItems: [],
  checked: {},
});

// ---------- 1. Weekmenu (ADR-038, akkoord r2-02 vF) ----------
{
  const t = make(baseSeed());
  t.goTab("Weekmenu");
  const tree = t.render();
  const cells = [];
  const minis = [];
  t.walk(tree, (n) => {
    if (n && n.type === "div" && n.props.className === "shrink-0" && n.props.style && n.props.style.width === "2.5rem") cells.push(n);
    if (n && n.type === "span" && String(n.props.className || "") === "mealmini") minis.push(n);
  });
  check("weekmenu: 7 dagkolommen van 2.5rem", cells.length === 7);
  check("weekmenu: daglabels 2 letters, hoofdletter+kleine (Za..Vr)", JSON.stringify(cells.map((c) => t.dayLabel(c))) === JSON.stringify(["Za", "Zo", "Ma", "Di", "Wo", "Do", "Vr"]));
  const dates = cells.map((c) => t.dayDate(c));
  check("weekmenu: datums DD-MM behalve vandaag", dates[0] === "21-11" && dates[6] === "27-11");
  check("weekmenu: bij vandaag alleen 'vandaag' (datum weg)", dates[4] === "vandaag" && dates[4].indexOf("25-11") === -1);
  // gerechtstatus ✅ staat klein (.mealmini) IN de dagkolom, niet als losse span rechts in de regel
  const mini = minis[0];
  check("weekmenu: ✅/❗ als .mealmini naast de dagnaam", !!mini && JSON.stringify(mini.children).indexOf("\u2705") !== -1);
  const miniInDayCell = !!mini && cells.some((c) => { let hit = false; t.walk(c, (x) => { if (x === mini) hit = true; }); return hit; });
  check("weekmenu: .mealmini zit in de dagkolom (niet rechts in de regel)", miniInDayCell);
  const statusRight = [];
  t.walk(tree, (n) => { if (n && n.type === "span" && String(n.props.className || "") === "shrink-0 text-sm" && JSON.stringify(n.children || []).indexOf("\u2705") !== -1) statusRight.push(n); });
  check("weekmenu: geen statusicoon meer als losse span rechts (tussen eters en slot)", statusRight.length === 0);
  // ingeklapt: geen thumbnail/placeholder in de dagrij; uitgeklapt (gelockt) wel
  const thumbCollapsed = [];
  t.walk(tree, (n) => { if (n && (n.type === "img" || (n.type === "button" && n.props.title === "Foto toevoegen")) && n.props.style && n.props.style.width === "2.75rem") thumbCollapsed.push(n); });
  check("weekmenu: ingeklapt géén 44px thumbnail/placeholder in de dagrij", thumbCollapsed.length === 0);
  const inputs = [];
  t.walk(tree, (n) => { if (n && n.type === "input" && String(n.props.className || "").indexOf("dish-input") !== -1) inputs.push(n); });
  const input = inputs.find((i) => i.props.value === "Gerecht A");
  check("weekmenu: gerechtveld is nog steeds een typbaar <input.dish-input>", !!input);
  input.props.onClick(); // gelockte dag (vandaag) uitklappen
  const tree2 = t.render();
  const thumbOpen = [];
  const bigImg = [];
  t.walk(tree2, (n) => {
    if (n && n.type === "button" && n.props.title === "Foto toevoegen" && n.props.style && n.props.style.width === "2.75rem") thumbOpen.push(n);
    if (n && n.type === "img" && n.props.style && n.props.style.maxHeight === "140px") bigImg.push(n);
  });
  check("weekmenu: uitgeklapt (gelockt) toont géén foto in de dagrij zelf (ADR-041 — de rij wijzigt niet); detailblok met foto-knop/foto blijft", thumbOpen.length === 0);
}

// ---------- 2. Recepten (ADR-038, akkoord r2-03) ----------
{
  const t = make(baseSeed());
  t.goTab("Recepten");
  const card = t.findOne((n) => n.type === "div" && n.props.className === "bg-white rounded-xl shadow-sm overflow-hidden" && JSON.stringify(n.children || []).indexOf("Gerecht B") !== -1);
  check("recepten: kaart per regel blijft (bg-white rounded-xl)", !!card);
  const rowHead = t.findOne((n) => n.type === "button" && String(n.props.className || "").indexOf("rowhead") === 0 && String(n.props.className || "").indexOf("flex-1 text-left min-w-0") !== -1);
  check("recepten: regel-kop heeft .rowhead (geen grijs buttonface-kader in de kaart)", !!rowHead);
  const editBtn = t.findOne((n) => n.type === "button" && n.props.title === "Recept bewerken");
  const weekBtn = t.findOne((n) => n.type === "button" && n.props.title === "Toevoegen aan een onvergrendelde dag van deze week");
  check("recepten: ✏️/📅 knoppen kaal (.iconbtn.bare, geen omlijning)", !!editBtn && !!weekBtn && editBtn.props.className === "iconbtn bare" && weekBtn.props.className === "iconbtn bare");
}

// ---------- 3. Voorraad (ADR-038, akkoord r2-04) ----------
{
  const t = make(baseSeed());
  t.goTab("Voorraad");
  const locHead0 = t.findOne((n) => n.type === "button" && JSON.stringify(n.children || []).indexOf("Voorraadkast") !== -1);
  locHead0.props.onClick(); // locatie uitklappen
  t.render();
  check("voorraad: productregel zichtbaar (Melk)", t.html().indexOf("Melk") !== -1);
  check("voorraad: geen 'op lijst'-tag bij tekort (Melk 0/2)", t.html().indexOf("op lijst") === -1);
  check("voorraad: tekort getal met roze .tekort-klasse (ADR-039)", t.html().indexOf("font-medium tekort") !== -1 && t.html().indexOf("text-orange-600") === -1);
  const locCard = t.findOne((n) => n.type === "div" && n.props.className === "bg-white rounded-xl shadow-sm mb-3 overflow-hidden");
  check("voorraad: locatie-kaart blijft", !!locCard);
  const locHead = t.findOne((n) => n.type === "button" && String(n.props.className || "").indexOf("rowhead") === 0 && JSON.stringify(n.children || []).indexOf("Voorraadkast") !== -1);
  check("voorraad: locatienaam heeft .rowhead (geen grijs kader)", !!locHead);
}

// ---------- 4. Instellingen (ADR-038, akkoord vB) ----------
{
  const t = make(baseSeed());
  t.goTab("Instellingen");
  const bareInfo = t.findAll((n) => n.type === "button" && n.props.className === "iconbtn sm bare" && n.props.title === "Uitleg");
  check("instellingen: sectie-info-knopjes kaal (.iconbtn sm bare)", bareInfo.length >= 3);
  const krights = t.findAll((n) => n.type === "span" && n.props.className === "kright");
  let borderedInKright = 0;
  krights.forEach((k) => t.walk(k, (n) => { if (n && n.type === "button" && String(n.props.className || "") === "iconbtn sm" && n.props.title === "Uitleg") borderedInKright++; }));
  check("instellingen: geen omlijnde info-knopjes meer in de sectiekoppen (.kright)", borderedInKright === 0);
}

// ---------- 5. styles.css: nieuwe klassen + kaderloos invoerveld ----------
{
  const css = fs.readFileSync(CSS_FILE, "utf8");
  check("styles.css: .rowhead en .mealmini aanwezig", css.indexOf(".rowhead") !== -1 && css.indexOf(".mealmini") !== -1);
  check("styles.css: .dish-input kaderloos (transparante rand), focus krijgt rand terug", /\.dish-input \{[^}]*border: 1px solid transparent/.test(css) && /\.dish-input:focus \{[^}]*border-color: var\(--accent\)/.test(css));
}

console.log(fails === 0 ? "\nALLES GROEN" : `\n${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
