// ─── Recipe Model ─────────────────────────────────────────────────────────────
// Canonical recipe shape used throughout the app.
// Built by merging findByIngredients + informationBulk responses.

export interface RecipeIngredient {
  id: number;
  name: string;
  original: string; // "2 cups flour"
  image: string;    // ingredient thumbnail filename
}

export interface RecipeStep {
  number: number;
  step: string;
}

export interface Recipe {
  id: number;
  title: string;
  image: string;             // full URL from Spoonacular CDN
  readyInMinutes: number;
  servings: number;
  usedIngredientCount: number;
  missedIngredientCount: number;
  usedIngredients: RecipeIngredient[];
  missedIngredients: RecipeIngredient[];
  steps: RecipeStep[];       // flattened from analyzedInstructions[0].steps
}

// ─── Raw shapes returned by Spoonacular ──────────────────────────────────────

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
  readyInMinutes: number;
  servings: number;
  analyzedInstructions: Array<{
    steps: Array<{ number: number; step: string }>;
  }>;
}

/** Merge findByIngredients + informationBulk into our canonical Recipe */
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
  };
}
