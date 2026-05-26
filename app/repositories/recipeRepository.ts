import type {
  SpoonacularFindResult,
  SpoonacularInfoResult,
  ComplexSearchResponse,
  ComplexSearchFullResult,
} from "@/app/models/Recipe";

const BASE = "https://api.spoonacular.com";
const API_KEY = process.env.SPOONACULAR_API_KEY!;
const DEFAULT_NUMBER = Number(process.env.SPOONACULAR_RESULTS_NUMBER ?? 20);

export const recipeRepository = {
  /**
   * complexSearch — supports diet, intolerances, fillIngredients, nutrition.
   * Replaces findByIngredients as the primary search method.
   */
  async complexSearch(
    ingredients: string[],
    options?: {
      number?: number;
      diet?: string;
      intolerances?: string;
    }
  ): Promise<{ results: ComplexSearchFullResult[]; total: number }> {
    const params = new URLSearchParams({
      apiKey:           API_KEY,
      fillIngredients:  "true",
      addRecipeInformation: "true",
      addRecipeNutrition:   "true",
      number:           String(options?.number ?? DEFAULT_NUMBER),
      sort:             "max-used-ingredients",
      sortDirection:    "desc",
      ranking:          "1",
    });

    if (ingredients.length > 0) {
      params.set("includeIngredients", ingredients.join(","));
    }
    if (options?.diet) {
      params.set("diet", options.diet);
    }
    if (options?.intolerances) {
      params.set("intolerances", options.intolerances);
    }

    const res = await fetch(
      `${BASE}/recipes/complexSearch?${params}`,
      { next: { revalidate: 3600 } }
    );

    if (!res.ok) {
      throw new Error(`Spoonacular complexSearch ${res.status}`);
    }

    const body = (await res.json()) as ComplexSearchResponse;
    return { results: body.results ?? [], total: body.totalResults ?? 0 };
  },

  /**
   * Bulk info — used to enrich recipe details (including nutrition).
   */
  async getInfoBulk(
    ids: number[],
    includeNutrition = false
  ): Promise<SpoonacularInfoResult[]> {
    if (ids.length === 0) return [];

    const params = new URLSearchParams({
      apiKey: API_KEY,
      ids:    ids.join(","),
    });
    if (includeNutrition) {
      params.set("includeNutrition", "true");
    }

    const res = await fetch(
      `${BASE}/recipes/informationBulk?${params}`,
      { next: { revalidate: 3600 } }
    );

    if (!res.ok) {
      throw new Error(`Spoonacular informationBulk ${res.status}`);
    }

    return res.json() as Promise<SpoonacularInfoResult[]>;
  },
};
