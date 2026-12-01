/**
 * Productnormalisatie & merge/split-logica — issue #80 (MMasician/weekmenu-app),
 * voortbouwend op issue #59 (ADR-015) en ADR-017.
 *
 * Pure logica (geen DOM): in de browser als globalThis.ProductNormalisatie,
 * in Node (tools/test-*.cjs) via module.exports.
 *
 * Owner-besluiten (issue #80):
 * - Geen automatische duplicaat-voorstellen meer: de gebruiker selecteert zelf
 *   de te mergen producten in de catalogus. De module levert alleen de merge-
 *   en split-acties.
 * - Merge zonder informatieverlies: per recept-ingrediënt van een samengevoegde
 *   variant wordt een tag-voorstel gedaan uit het benamingsverschil (bijv.
 *   'paprika' + 'rode paprika' -> 'rood'); de gebruiker kan elk voorstel
 *   overschrijven of zelf tags typen (tagsByIngredient, sleutel "rid:idx").
 * - Of-relaties bij een recept: 1 tag met een duidelijke scheiding tussen de
 *   te gebruiken producten ("bulgur of rijst", separator ' of ').
 * - Splitsen: een product wordt aparte producten met een EN- (aparte
 *   ingrediënt-rijen) of OF-relatie (1 tag met alle opties); per onderdeel is
 *   de naam aan te passen.
 * - Undo van merge/split alleen binnen dezelfde sessie (in-memory); daarna permanent.
 * - Alles local-first per huishouden (ADR-009/ADR-010), volledig offline.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ProductNormalisatie = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SYNC_TOKEN = 'productnormalisatie-#80';

  // Generieke descriptors: nooit als automatische tag-voorstel (wel zelf te typen).
  const GENERIC_DESCRIPTORS = ['optioneel', 'eventueel', 'evt', 'zakje', 'blikje', 'pak', 'pakje', 'doos', 'fles', 'stuk', 'stuks', 'sachet'];

  // Woorden uit de productomschrijving -> tag-voorstel (kanonieke/stem-vorm).
  const AUTO_TAG_MAP = {
    vol: 'vol', volle: 'vol', halfvol: 'halfvol',
    mager: 'mager', magere: 'mager',
    vers: 'vers', verse: 'vers',
    gedroogd: 'gedroogd', diepvries: 'diepvries',
    rood: 'rood', rode: 'rood', geel: 'geel', gele: 'geel', groen: 'groen', groene: 'groen',
    wit: 'wit', witte: 'wit', zwart: 'zwart', zwarte: 'zwart', bruin: 'bruin', bruine: 'bruin',
    oranje: 'oranje', paars: 'paars', paarse: 'paars', roze: 'roze', pink: 'roze'
  };

  // Scheiding in een of-tag: "bulgur of rijst".
  const OR_SEP = ' of ';

  // Omrekeningstabellen (volume in ml, massa in g). 1 dl = 10 cl, 1 el = 3 tl.
  const VOLUME_ML = { ml: 1, cl: 10, dl: 100, l: 1000, liter: 1000, el: 15, eetlepel: 15, tl: 5, theelepel: 5 };
  const MASS_G = { mg: 0.001, g: 1, gram: 1, kg: 1000, kilogram: 1000 };

  function baseName(name) {
    // tekst na komma of haakje is een toevoeging (bijv. 'ui, rood' -> 'ui')
    return String(name == null ? '' : name).split(/[,(]/)[0].trim();
  }
  function tokens(name) {
    return baseName(name).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean);
  }

  function usageCount(productId, recipes) {
    let n = 0;
    (recipes || []).forEach(function (r) {
      (r.ingredients || []).forEach(function (i) { if (i.productId === productId) n += 1; });
    });
    return n;
  }

  function wordCount(name) { return tokens(name).length; }

  // Kanjer-heuristiek: minste woorden -> kortste benaming -> meest gebruikt in recepten -> alfabetisch.
  function pickKanjer(candidates, recipes) {
    if (!candidates || !candidates.length) return null;
    const sorted = candidates.slice().sort(function (a, b) {
      const wa = wordCount(a.name); const wb = wordCount(b.name);
      if (wa !== wb) return wa - wb;
      const la = baseName(a.name).length; const lb = baseName(b.name).length;
      if (la !== lb) return la - lb;
      const ua = usageCount(a.id, recipes); const ub = usageCount(b.id, recipes);
      if (ua !== ub) return ub - ua;
      return String(a.name).localeCompare(String(b.name), 'nl');
    });
    return sorted[0];
  }

  // Tag-voorstellen uit het benamingsverschil (bijv. 'paprika' vs 'rode paprika' -> ['rood']).
  // Gemapte kwalificaties -> kanonieke tag; overige afwijkende woorden -> het woord zelf;
  // generieke descriptors (optioneel/zakje/...) worden nooit voorgesteld.
  function deriveTags(nameA, nameB) {
    const ta = tokens(nameA); const tb = tokens(nameB);
    const diff = ta.filter(function (w) { return tb.indexOf(w) === -1; })
      .concat(tb.filter(function (w) { return ta.indexOf(w) === -1; }));
    const tags = [];
    diff.forEach(function (w) {
      if (GENERIC_DESCRIPTORS.indexOf(w) !== -1) return;
      const tag = AUTO_TAG_MAP[w] || w;
      if (tags.indexOf(tag) === -1) tags.push(tag);
    });
    return tags;
  }

  // ---- of-relaties (issue #80): 1 tag met duidelijke scheiding, bijv. "bulgur of rijst" ----
  function cleanPart(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' '); }
  function makeOrTag(parts) {
    const ps = [];
    (parts || []).forEach(function (p) {
      const c = cleanPart(p);
      if (c && ps.indexOf(c) === -1) ps.push(c);
    });
    return ps.length >= 2 ? ps.join(OR_SEP) : null;
  }
  function parseOrTag(tag) {
    const parts = String(tag == null ? '' : tag).split(OR_SEP).map(function (s) { return s.trim(); }).filter(Boolean);
    return parts.length >= 2 ? parts : null;
  }
  function isOrTag(tag) { return parseOrTag(tag) != null; }
  // Bestaande of-tag (of null) + hoofdproduct + getypt(e) alternatief(en) -> nieuwe or-tag.
  function addOrAlternative(existingOrTag, mainName, altText) {
    const base = existingOrTag ? (parseOrTag(existingOrTag) || []) : [cleanPart(mainName)];
    const alts = String(altText == null ? '' : altText).split(/\s*,\s*|\s+of\s+/i).map(cleanPart).filter(Boolean);
    return makeOrTag(base.concat(alts));
  }

  function cloneRecipes(recipes) { return JSON.parse(JSON.stringify(recipes || [])); }

  /**
   * Merge van handmatig geselecteerde productvarianten naar één kanjer-product.
   * - alle recept-koppelingen gaan over naar de kanjer;
   * - de andere producten verdwijnen uit de catalogus;
   * - per ingrediënt ("rid:idx") worden tags uit het benamingsverschil voorgesteld
   *   (deriveTags); via tagsByIngredient kan de gebruiker per ingrediënt eigen
   *   tags meegeven (leeg array = geen tag);
   * - retourneert een undo-entry (herstel binnen dezelfde sessie).
   */
  function mergeProducts(opts) {
    const products = (opts.products || []).slice();
    const recipes = cloneRecipes(opts.recipes);
    const ids = (opts.ids || []).slice();
    if (ids.length < 2) throw new Error('merge vereist minstens 2 productvarianten');
    const inGroup = {};
    ids.forEach(function (id) { inGroup[id] = true; });
    const group = products.filter(function (p) { return inGroup[p.id]; });
    if (group.length < 2) throw new Error('geen geldige productgroep');
    const kanjer = (opts.kanjerId && group.find(function (p) { return p.id === opts.kanjerId; })) || pickKanjer(group, recipes);
    const variantById = {};
    group.forEach(function (p) { variantById[p.id] = p; });
    const tagsByIngredient = opts.tagsByIngredient || {};

    recipes.forEach(function (r) {
      (r.ingredients || []).forEach(function (ing, idx) {
        if (typeof ing === 'object' && ing && inGroup[ing.productId] && ing.productId !== kanjer.id) {
          const variant = variantById[ing.productId];
          ing.productId = kanjer.id;
          const key = r.id + ':' + idx;
          const suggested = variant ? deriveTags(kanjer.name, variant.name) : [];
          const chosen = Object.prototype.hasOwnProperty.call(tagsByIngredient, key) ? (tagsByIngredient[key] || []) : suggested;
          const merged = (ing.tags || []).slice();
          chosen.forEach(function (t) {
            const tt = String(t == null ? '' : t).trim().toLowerCase();
            if (tt && merged.indexOf(tt) === -1) merged.push(tt);
          });
          ing.tags = merged;
        }
      });
    });

    const mergedProducts = products.filter(function (p) { return !inGroup[p.id] || p.id === kanjer.id; });
    const undo = {
      type: 'merge',
      ids: ids,
      kanjerId: kanjer.id,
      productsBefore: opts.products || [],
      recipesBefore: opts.recipes || []
    };
    return { products: mergedProducts, recipes: recipes, kanjer: kanjer, undo: undo };
  }

  // ---- splitsen (issue #80): 1 product -> aparte producten met EN- of OF-relatie ----
  // Voorstel voor onderdelen op basis van de naam ("bulgur/rijst" -> ["bulgur","rijst"]).
  function suggestSplitParts(name) {
    const raw = String(name == null ? '' : name);
    const parts = raw.split(/\s*(?:\/|\||,|\s+of\s+|\s+en\s+)\s*/i).map(function (s) { return s.trim(); }).filter(Boolean);
    const seen = {}; const out = [];
    parts.forEach(function (p) { const k = p.toLowerCase(); if (!seen[k]) { seen[k] = true; out.push(p); } });
    if (out.length < 2) out.push('');
    return out;
  }

  /**
   * Splitst een product in aparte producten.
   * - relation 'or': elke koppeling wordt een or-groep (ADR-037): de eerste rij wijst
   *   naar het eerste onderdeel, elke volgende rij naar een next onderdeel (zelfde
   *   amount/unit, alle met dezelfde orGroup); overige tags blijven behouden.
   * - relation 'and': elke koppeling wordt vervangen door één ingrediënt per
   *   onderdeel (zelfde amount/unit/tags).
   * - resolveExisting(name) -> bestaand product (hergebruik) of null; makeId() -> nieuw id.
   * - het originele product verdwijnt uit de catalogus.
   * - retourneert een undo-entry.
   */
  function splitProduct(opts) {
    const products = (opts.products || []).slice();
    const recipes = cloneRecipes(opts.recipes);
    const id = opts.id;
    const original = products.find(function (p) { return p.id === id; });
    if (!original) throw new Error('product niet gevonden');
    const relation = opts.relation === 'and' ? 'and' : 'or';
    const names = [];
    (opts.parts || []).forEach(function (p) {
      const nm = String((p && p.name != null ? p.name : p) || '').trim();
      if (nm && names.indexOf(nm) === -1) names.push(nm);
    });
    if (names.length < 2) throw new Error('splitsen vereist minstens 2 onderdelen met een naam');
    const resolveExisting = opts.resolveExisting || function () { return null; };
    const makeId = opts.makeId || function () { return 'p-' + Math.random().toString(36).slice(2, 10); };

    const partProducts = names.map(function (nm) {
      const existing = resolveExisting(nm);
      if (existing && existing.id !== id) return existing;
      const copy = { ...original };
      delete copy.id;
      copy.name = nm;
      copy.id = makeId();
      return copy;
    });

    const orGroupId = 'og-' + Math.random().toString(36).slice(2, 10);

    recipes.forEach(function (r) {
      const out = [];
      (r.ingredients || []).forEach(function (ing) {
        if (typeof ing === 'object' && ing && ing.productId === id) {
          if (relation === 'or') {
            const tags = (ing.tags || []).filter(function (t) { return !isOrTag(t); });
            partProducts.forEach(function (pp) {
              out.push({ ...ing, productId: pp.id, name: pp.name, tags: tags.slice(), orGroup: orGroupId });
            });
          } else {
            partProducts.forEach(function (pp) {
              out.push({ ...ing, productId: pp.id, name: pp.name, tags: (ing.tags || []).slice() });
            });
          }
        } else {
          out.push(ing);
        }
      });
      r.ingredients = out;
    });

    const merged = products.filter(function (p) { return p.id !== id; });
    partProducts.forEach(function (pp) { if (!merged.some(function (p) { return p.id === pp.id; })) merged.push(pp); });
    const undo = {
      type: 'split',
      id: id,
      productsBefore: opts.products || [],
      recipesBefore: opts.recipes || []
    };
    return { products: merged, recipes: recipes, parts: partProducts, relation: relation, undo: undo };
  }

  function canonicalUnit(u) { return String(u == null ? '' : u).trim().toLowerCase(); }
  function roundSmart(v) { return Math.round(v * 100) / 100; }

  // Automatische eenheidsomrekening (1 dl = 10 cl). Handmatige correctie blijft mogelijk in de UI.
  function convertAmount(amount, fromUnit, toUnit) {
    const a = Number(amount);
    if (!isFinite(a) || a <= 0) return { ok: false, error: 'ongeldige-hoeveelheid' };
    const f = canonicalUnit(fromUnit); const t = canonicalUnit(toUnit);
    if (!f || !t) return { ok: false, error: 'ontbrekende-eenheid' };
    if (f === t) return { ok: true, amount: a };
    if (VOLUME_ML[f] != null && VOLUME_ML[t] != null) return { ok: true, amount: roundSmart((a * VOLUME_ML[f]) / VOLUME_ML[t]) };
    if (MASS_G[f] != null && MASS_G[t] != null) return { ok: true, amount: roundSmart((a * MASS_G[f]) / MASS_G[t]) };
    return { ok: false, error: 'niet-converteerbaar' };
  }

  function validateAmount(v) {
    const n = Number(v);
    if (v == null || v === '' || !isFinite(n) || n <= 0) return { ok: false, error: 'ongeldige-hoeveelheid' };
    return { ok: true, value: n };
  }

  // Undo alleen binnen dezelfde sessie (in-memory; na afsluiten is een merge/split permanent).
  function createUndoStack() {
    const stack = [];
    return {
      push: function (entry) { stack.push(entry); },
      pop: function () { return stack.pop(); },
      get length() { return stack.length; }
    };
  }

  return {
    SYNC_TOKEN: SYNC_TOKEN,
    baseName: baseName,
    tokens: tokens,
    usageCount: usageCount,
    pickKanjer: pickKanjer,
    deriveTags: deriveTags,
    OR_SEP: OR_SEP,
    makeOrTag: makeOrTag,
    parseOrTag: parseOrTag,
    isOrTag: isOrTag,
    addOrAlternative: addOrAlternative,
    mergeProducts: mergeProducts,
    suggestSplitParts: suggestSplitParts,
    splitProduct: splitProduct,
    convertAmount: convertAmount,
    validateAmount: validateAmount,
    createUndoStack: createUndoStack,
    VOLUME_ML: VOLUME_ML,
    MASS_G: MASS_G
  };
});
