export interface RecipeIngredient {
  id: number;
  name: string;
  original: string;
  image: string;
}

export interface RecipeStep {
  number: number;
  step: string;
}

export interface RecipeNutrition {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
}

export interface Recipe {
  id: number;
  title: string;
  image: string;
  readyInMinutes: number;
  servings: number;
  usedIngredientCount: number;
  missedIngredientCount: number;
  usedIngredients: RecipeIngredient[];
  missedIngredients: RecipeIngredient[];
  steps: RecipeStep[];
  nutrition?: RecipeNutrition;
}

// ── Raw shapes from Spoonacular ─────────────────────────────────────────────

export interface SpoonacularFindResult {
  id: number;
  title: string;
  image: string;
  usedIngredientCount: number;
  missedIngredientCount: number;
  usedIngredients: Array<{ id: number; name: string; original: string; image: string }>;
  missedIngredients: Array<{ id: number; name: string; original: string; image: string }>;
}

export interface SpoonacularInfoResult {
  id: number;
  title: string;
  image: string;
  readyInMinutes: number;
  servings: number;
  extendedIngredients: Array<{ id: number; name: string; original: string; image: string }>;
  analyzedInstructions: Array<{
    steps: Array<{ number: number; step: string }>;
  }>;
  nutrition?: {
    nutrients: Array<{
      name: string;
      amount: number;
      unit: string;
    }>;
  };
}

// ── Wrapper for complexSearch response ─────────────────────────────────────
export interface ComplexSearchResponse {
  results: ComplexSearchFullResult[];
  totalResults: number;
}

/** Result shape when addRecipeInformation=true + fillIngredients=true */
export interface ComplexSearchFullResult {
  id: number;
  title: string;
  image: string;
  usedIngredientCount: number;
  missedIngredientCount: number;
  usedIngredients: SpoonacularFindResult["usedIngredients"];
  missedIngredients: SpoonacularFindResult["missedIngredients"];
  readyInMinutes: number;
  servings: number;
  extendedIngredients: SpoonacularInfoResult["extendedIngredients"];
  analyzedInstructions: SpoonacularInfoResult["analyzedInstructions"];
  nutrition?: SpoonacularInfoResult["nutrition"];
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function extractNutrition(info: SpoonacularInfoResult): RecipeNutrition | undefined {
  const nutrients = info.nutrition?.nutrients;
  if (!nutrients) return undefined;
  const find = (name: string) => {
    const n = nutrients.find((x) => x.name.toLowerCase() === name.toLowerCase());
    return n ? `${Math.round(n.amount)}${n.unit}` : undefined;
  };
  const calories = find("calories");
  const protein  = find("protein");
  const carbs    = find("carbohydrates");
  const fat      = find("fat");
  if (!calories && !protein && !carbs && !fat) return undefined;
  return { calories: calories ?? "—", protein: protein ?? "—", carbs: carbs ?? "—", fat: fat ?? "—" };
}

export function recipeFromInfo(info: SpoonacularInfoResult): Recipe {
  const allIngredients = info.extendedIngredients ?? [];
  const rawSteps = info.analyzedInstructions?.[0]?.steps ?? [];
  return {
    id:                   info.id,
    title:                info.title,
    image:                info.image,
    readyInMinutes:       info.readyInMinutes ?? 0,
    servings:             info.servings ?? 1,
    usedIngredientCount:  allIngredients.length,
    missedIngredientCount: 0,
    usedIngredients:      allIngredients,
    missedIngredients:    [],
    steps:                rawSteps,
    nutrition:            extractNutrition(info),
  };
}

/** Build a Recipe from a complexSearch result (already has full info + nutrition) */
export function recipeFromComplexResult(r: ComplexSearchFullResult): Recipe {
  const steps = r.analyzedInstructions?.[0]?.steps ?? [];
  const nut = r.nutrition?.nutrients;
  let nutrition: RecipeNutrition | undefined;
  if (nut) {
    const f = (name: string) => { const n = nut.find((x) => x.name.toLowerCase() === name.toLowerCase()); return n ? `${Math.round(n.amount)}${n.unit}` : undefined; };
    const c = f("calories"), p = f("protein"), ca = f("carbohydrates"), fa = f("fat");
    if (c || p || ca || fa) nutrition = { calories: c ?? "—", protein: p ?? "—", carbs: ca ?? "—", fat: fa ?? "—" };
  }
  return {
    id: r.id, title: r.title, image: r.image,
    readyInMinutes: r.readyInMinutes ?? 0,
    servings: r.servings ?? 1,
    usedIngredientCount: r.usedIngredientCount,
    missedIngredientCount: r.missedIngredientCount,
    usedIngredients: r.usedIngredients,
    missedIngredients: r.missedIngredients,
    steps,
    nutrition,
  };
}

export function mergeRecipe(
  find: SpoonacularFindResult,
  info: SpoonacularInfoResult
): Recipe {
  const rawSteps = info.analyzedInstructions?.[0]?.steps ?? [];
  return {
    id:                   find.id,
    title:                find.title,
    image:                find.image,
    readyInMinutes:       info.readyInMinutes ?? 0,
    servings:             info.servings ?? 1,
    usedIngredientCount:  find.usedIngredientCount,
    missedIngredientCount: find.missedIngredientCount,
    usedIngredients:      find.usedIngredients,
    missedIngredients:    find.missedIngredients,
    steps:                rawSteps,
    nutrition:            extractNutrition(info),
  };
}
