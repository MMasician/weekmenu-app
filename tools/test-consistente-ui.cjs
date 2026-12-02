// ADR-036: consistente look-and-feel over alle tabs — titelbalk per tab, inklapbare
// instellingen-secties (initieel dicht), deel-/taal-pulldowns in de titelbalk met
// SVG-vlagicons (geen emoji-vlaggen, die tonen op Windows als 2 letters), accent-
// CSS-variabelen per thema, tags in recepten/weekmenu alleen in het open detail,
// edit-knop in voorraad "bare" (borderless) zolang niet getoggled.
const path = require("path");
const fs = require("fs");
const { loadApp, serialize } = require(path.join(__dirname, "render-harness.cjs"));

const APP = path.join(__dirname, "..", "src", "app.js");
const CSS_FILE = path.join(__dirname, "..", "styles.css");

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
    walk(render(), (n) => { if (n && n.type === "button" && String(n.props["aria-label"] || n.props.title || "").indexOf(label) === 0) found = n; });
    return found;
  };
  const goTab = (label) => { findTab(label).props.onClick(); render(); };
  const findAll = (pred) => { const out = []; walk(render(), (n) => { if (n && pred(n)) out.push(n); }); return out; };
  const findOne = (pred) => { let f = null; walk(render(), (n) => { if (!f && n && pred(n)) f = n; }); return f; };
  const btnWithTitle = (title) => findOne((n) => n.type === "button" && n.props.title === title);
  const textOf = (n) => JSON.stringify(serialize(n));
  const settingsState = () => m.hooks.state.find((x) => x && !Array.isArray(x) && typeof x === "object" && "householdSize" in x);
  return { m, render, walk, findTab, goTab, findAll, findOne, btnWithTitle, textOf, settingsState, html: () => JSON.stringify(serialize(render())) };
}

// 1. Elke tab heeft een titelbalk: titel links (.tt, truncate), iconknoppen rechts (.tb-icons).
{
  const t = make({});
  const tabs = [
    ["Weekmenu", "Weekmenu"],
    ["Recepten", "Recepten"],
    ["Voorraad", "Voorraad"],
    ["Boodschappen", "Boodschappen"],
    ["Instellingen", "Instellingen"],
  ];
  for (const [tab, part] of tabs) {
    t.goTab(tab);
    const tb = t.findOne((n) => n.type === "div" && n.props.className === "titlebar");
    const tt = tb && tb.children.find((c) => c && c.props && c.props.className === "tt");
    const icons = tb && tb.children.find((c) => c && c.props && c.props.className === "tb-icons");
    check(`titelbalk op tab '${tab}' (titel bevat '${part}' + tb-icons rechts)`, !!tb && !!tt && t.textOf(tt).indexOf(part) !== -1 && !!icons);
  }
}

// 2. Instellingen: 6 secties, initieel allemaal ingeklapt; klik opent/sluit per sectie.
{
  const t = make({});
  t.goTab("Instellingen");
  let h = t.html();
  const heads = t.findAll((n) => n.type === "button" && n.props.className === "klaphead");
  check("6 inklapbare secties, initieel dicht (geen sectie-inhoud in beeld)", heads.length === 6 &&
    h.indexOf("Standaard geselecteerd op de boodschappenlijst") === -1 && h.indexOf("+ Supermarkt toevoegen") === -1);
  const secState = () => t.m.hooks.state.find((x) => x && !Array.isArray(x) && typeof x === "object" && "supermarkten" in x && !("householdSize" in x));
  check("secOpen-state leeg/false (secties dicht)", !secState() || Object.values(secState()).every((v) => v === false));
  const sm = heads.find((b) => JSON.stringify(b.children || []).indexOf("Supermarkten") !== -1);
  sm.props.onClick();
  h = t.html();
  check("klik op klapkop 'Supermarkten' opent de sectie (per-winkel 'standaard' zichtbaar)", h.indexOf("Standaard geselecteerd op de boodschappenlijst") !== -1 && !!secState() && secState().supermarkten === true);
  const sm2 = t.findAll((n) => n.type === "button" && n.props.className === "klaphead" && JSON.stringify(n.children || []).indexOf("Supermarkten") !== -1)[0];
  sm2.props.onClick();
  check("tweede klik klapt de sectie weer dicht", t.html().indexOf("Standaard geselecteerd op de boodschappenlijst") === -1 && secState().supermarkten === false);
}

// 3. Deel-pulldown in de titelbalk van Instellingen: Exporteer / Importeer (file-input) / Uitleg.
{
  const t = make({});
  t.goTab("Instellingen");
  const pulldowns = () => t.findAll((n) => n.props && n.props.className === "pulldown");
  check("pulldowns initieel dicht", pulldowns().length === 0);
  const deel = t.btnWithTitle("Deelopties");
  check("deel-icoon in titelbalk (iconbtn, title 'Deelopties')", !!deel && String(deel.props.className).indexOf("iconbtn") !== -1);
  deel.props.onClick();
  let h = t.html();
  check("deel-pulldown open: 'Exporteer…' + 'Importeer…' + 'Uitleg over delen'", pulldowns().length === 1 &&
    h.indexOf("Exporteer…") !== -1 && h.indexOf("Importeer…") !== -1 && h.indexOf("Uitleg over delen") !== -1);
  const files = t.findAll((n) => n.type === "input" && n.props.type === "file" && String(n.props.accept || "").indexOf("json") !== -1);
  check("import-pitem bevat verborgen file-input (accept json)", files.length >= 1 && files.some((f) => String(f.props.className || "").indexOf("hidden") !== -1));
  t.btnWithTitle("Deelopties").props.onClick();
  check("tweede klik op deel-icoon sluit de pulldown", pulldowns().length === 0);
}

// 4. Taal-pulldown: vlag-icoon (inline SVG) van huidige taal; pulldown met 4 talen + vlaggen;
//    directe keuze wisselt taal én vlag-icoon (nl -> de -> en/gb).
{
  const t = make({});
  t.goTab("Instellingen");
  const flagBtn = () => t.findOne((n) => n.type === "button" && String(n.props.className || "").indexOf("flagbtn") !== -1);
  let fb = flagBtn();
  check("taal-icoon = flagbtn met inline SVG-vlag (nl: #21468B blauw)", !!fb && t.textOf(fb).indexOf("flagicon") !== -1 && t.textOf(fb).indexOf("#21468B") !== -1);
  fb.props.onClick();
  const pd = t.findOne((n) => n.props && n.props.className === "pulldown");
  const pitems = t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("pitem") !== -1);
  check("taal-pulldown open: 4 talen, elk met SVG-vlag, check bij huidige taal",
    !!pd && pitems.length === 4 && pitems.every((p) => t.textOf(p).indexOf("flagicon") !== -1) &&
    t.textOf(pd).indexOf("Nederlands") !== -1 && t.textOf(pd).indexOf("Deutsch") !== -1 &&
    t.findAll((n) => n.props && n.props.className === "check").length === 1);
  const de = pitems.find((p) => JSON.stringify(p.children || []).indexOf("Deutsch") !== -1);
  de.props.onClick();
  check("directe keuze 'Deutsch': settings.language='de' en pulldown dicht",
    t.settingsState().language === "de" && t.findAll((n) => n.props && n.props.className === "pulldown").length === 0);
  fb = flagBtn();
  check("taal-icoon verandert mee naar Duitse vlag (#FFCE00, geen NL-blauw meer)", t.textOf(fb).indexOf("#FFCE00") !== -1 && t.textOf(fb).indexOf("#21468B") === -1);
  const tb = t.findOne((n) => n.type === "div" && n.props.className === "titlebar");
  const tt = tb && tb.children.find((c) => c && c.props && c.props.className === "tt");
  check("GUI wisselt direct mee (titelbalk toont 'Einstellungen')", !!tt && t.textOf(tt).indexOf("Einstellungen") !== -1);
  flagBtn().props.onClick();
  const en = t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("pitem") !== -1)
    .find((p) => JSON.stringify(p.children || []).indexOf("English") !== -1);
  en.props.onClick();
  check("language 'en' -> vlag is UK union jack (#012169, niet 2 letters)", t.settingsState().language === "en" && t.textOf(flagBtn()).indexOf("#012169") !== -1);
}

// 5. Recepten: tags staan alleen in het uitgeklapte detail, niet in de gesloten rij.
{
  const t = make({ recipes: [{ id: "a1", name: "Alpha", cat: "vega", ingredients: ["1 appel"], bereiding: "", tags: ["favoriet"] }] });
  t.goTab("Recepten");
  const cardOf = (name) => t.findOne((n) => n.type === "div" && n.props.className === "bg-white rounded-xl shadow-sm overflow-hidden" && JSON.stringify(n.children || []).indexOf(name) !== -1);
  const tagCount = (c) => { let n = 0; t.walk(c, (x) => { if (x && x.type === "span" && x.props.className === "tag") n++; }); return n; };
  let card = cardOf("Alpha");
  check("ingeklapt recept: geen tag-chips in de rij", tagCount(card) === 0);
  let rowBtn = null;
  t.walk(card, (n) => { if (!rowBtn && n && n.type === "button" && String(n.props.className || "").indexOf("flex-1 text-left min-w-0") !== -1) rowBtn = n; });
  rowBtn.props.onClick();
  card = cardOf("Alpha");
  check("uitgeklapt recept: tag 'favoriet' zichtbaar in het detail", tagCount(card) >= 1 && t.textOf(card).indexOf("favoriet") !== -1);
}

// 6. Voorraad: geen 'Alles aangevuld'/'Standaardlijst terug'; edit-knop bare (borderless) tot toggle.
{
  const t = make({});
  t.goTab("Voorraad");
  const bare = t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("iconbtn bare") !== -1);
  check("edit-knop is 'bare' (geen omlijning) zolang niet getoggled", bare.length >= 1 && bare.every((b) => String(b.props.className).indexOf(" on") === -1));
  check("geen 'Alles aangevuld'/'Standaardlijst terug'-knoppen meer", t.html().indexOf("Alles aangevuld") === -1 && t.html().indexOf("Standaardlijst terug") === -1);
  bare[0].props.onClick();
  check("na toggle: edit-knop heeft 'on' (omlijning terug)", t.findAll((n) => n.type === "button" && String(n.props.className || "").indexOf("iconbtn bare on") !== -1).length >= 1);
}

// 7. Weekmenu: VANDAAG-kaart gebruikt btn-primary voor 'Genereer weekmenu'.
{
  const t = make({});
  t.goTab("Weekmenu");
  const gen = t.findOne((n) => n.type === "button" && String(n.props.className || "").indexOf("btn-primary") !== -1 && JSON.stringify(n.children || []).indexOf("Genereer weekmenu") !== -1);
  check("VANDAAG-kaart: btn-primary 'Genereer weekmenu'", !!gen);
}

// 8. styles.css: elk thema (incl. :root/standaard) definieert alle accent-variabelen;
//    kerstmis-achtergrond rood->groen, donker heeft donker accent; accent-rols gebruiken vars.
{
  const css = fs.readFileSync(CSS_FILE, "utf8");
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const block = (sel) => { const m = css.match(new RegExp(esc(sel) + "\\s*\\{([^}]*)\\}")); return m ? m[1] : null; };
  const vars = ["--accent:", "--accent-hover:", "--accent-soft:", "--accent-soft-2:", "--accent-text:", "--accent-strong:", "--on-accent:"];
  for (const sel of [":root", '[data-theme="donker"]', '[data-theme="roze"]', '[data-theme="sinterklaas"]', '[data-theme="kerstmis"]']) {
    const b = block(sel);
    check(`thema '${sel}' definieert alle 7 accent-variabelen (strategie A)`, !!b && vars.every((v) => b.indexOf(v) !== -1));
  }
  const kerst = block('[data-theme="kerstmis"]');
  check("kerstmis: achtergrond rood (#7f1d1d) -> groen (#14532d)", !!kerst && kerst.indexOf("#7f1d1d") !== -1 && kerst.indexOf("#14532d") !== -1);
  const donker = block('[data-theme="donker"]');
  check("donker: accent #34d399, today-card donker via --accent-soft-2:#052e2b", !!donker && donker.indexOf("#34d399") !== -1 && donker.indexOf("--accent-soft-2:#052e2b") !== -1);
  check("accent-rols herdefinieerd op de variabelen (bg-emerald-600=var(--accent), knoptekst=var(--on-accent))",
    css.indexOf(".bg-emerald-600 { background: var(--accent); }") !== -1 && css.indexOf("button.bg-emerald-600 { color: var(--on-accent); }") !== -1);
}

console.log(fails === 0 ? "\nALLE CONSISTENTE-UI-TESTS GESLAAGD" : `\n${fails} test(s) GEFAALD`);
process.exit(fails === 0 ? 0 : 1);
