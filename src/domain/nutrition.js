// Voedingswaarden per gerecht (ADR-040): pure logica — som van ingrediënt-grammen × product.nutrition.per100.
// Volume-eenheden (el/tl/ml/cl/dl/l) gelden met dichtheid 1 g/ml. Alleen producten met gecachete
// OFF-waarden (nutrition.per100 via EAN-koppeling, ADR-024) tellen mee; de teller "x van y bekend"
// maakt de dekking zichtbaar. Bij or-groepen (ADR-037) telt alleen de hoofdregel.
import { UNIT_FACTOR } from "./catalog.js";

export const NUTRI_KEYS = ["energyKcal", "fat", "carbs", "fiber", "protein", "salt"]; // ADR-043: vezels tussen koolhydraten en eiwitten
export const NUTRI_LABELS = { energyKcal: "Energie", fat: "Vet", carbs: "Koolhydraten", fiber: "Vezels", protein: "Eiwitten", salt: "Zout" };

const round2 = (v) => Math.round(v * 100) / 100;

// Grammen van een ingrediënt-rij (amount × UNIT_FACTOR[unit]); null als niet converteerbaar (geen aantal,
// geen eenheid, of eenheid zonder factor zoals blik/pak/stuks).
export function ingredientGrams(ing, prodById) {
  if (!ing || typeof ing !== "object") return null;
  const p = ing.pid && prodById ? prodById[ing.pid] : null;
  const unit = ing.unit || (p && p.unit) || "";
  const a = Number(ing.amount);
  if (!Number.isFinite(a) || a <= 0 || !unit || UNIT_FACTOR[unit] == null) return null;
  return a * UNIT_FACTOR[unit];
}

// Totale voedingswaarden van een recept.
// orChoice (optioneel, ADR-045): { [orGroup]: index } — bij or-groepen telt dan de gekozen rij
// in plaats van de hoofdregel (weekmenu: definitieve keuze per dag); zonder keuze = hoofdregel.
// Retourneert { perDish, perPortion, per100, knownCount, totalCount, knownGrams, totalGrams, orChosen }.
// perPortion = perDish / eaters (null bij eaters <= 0); per100 = per 100 g van het bekende gewicht.
export function dishNutrition(recipe, prodById, eaters, orChoice) {
  const ings = ((recipe && recipe.ingredients) || []).filter(Boolean);
  const groupRows = {};
  const loose = [];
  for (const ing of ings) {
    const g = typeof ing === "object" && ing ? ing.orGroup : null;
    if (g) (groupRows[g] = groupRows[g] || []).push(ing);
    else loose.push(ing);
  }
  const rows = [...loose];
  let orChosen = 0;
  for (const g of Object.keys(groupRows)) {
    const members = groupRows[g];
    const ci = orChoice && orChoice[g] != null ? Number(orChoice[g]) : null;
    if (ci != null && members[ci]) { rows.push(members[ci]); orChosen += 1; }
    else rows.push(members[0]); // hoofdregel
  }
  const perDish = {};
  NUTRI_KEYS.forEach((k) => { perDish[k] = 0; });
  let knownCount = 0;
  let totalCount = 0;
  let knownGrams = 0;
  let totalGrams = 0;
  for (const ing of rows) {
    const g = ingredientGrams(ing, prodById);
    if (g == null) continue;
    totalCount += 1;
    totalGrams += g;
    const p = typeof ing === "object" && ing && ing.pid && prodById ? prodById[ing.pid] : null;
    const n = p && p.nutrition && p.nutrition.per100 ? p.nutrition.per100 : null;
    if (!n) continue;
    knownCount += 1;
    knownGrams += g;
    NUTRI_KEYS.forEach((k) => {
      const v = Number(n[k]);
      if (Number.isFinite(v)) perDish[k] += (v * g) / 100;
    });
  }
  const perPortion = {};
  const per100 = {};
  const e = Number(eaters);
  NUTRI_KEYS.forEach((k) => {
    perDish[k] = round2(perDish[k]);
    perPortion[k] = Number.isFinite(e) && e > 0 ? round2(perDish[k] / e) : null;
    per100[k] = knownGrams > 0 ? round2((perDish[k] / knownGrams) * 100) : null;
  });
  return {
    perDish,
    perPortion,
    per100,
    knownCount,
    totalCount,
    knownGrams: Math.round(knownGrams),
    totalGrams: Math.round(totalGrams),
    orChosen,
  };
}
