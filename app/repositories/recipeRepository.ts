// ─── Recipe Repository ────────────────────────────────────────────────────────
// All Spoonacular HTTP calls live here.
// This module runs ONLY on the server (called from the API Route Handler),
// so the API key never reaches the browser.

import type {
  SpoonacularFindResult,
  SpoonacularInfoResult,
} from "@/app/models/Recipe";

const BASE = "https://api.spoonacular.com";
const API_KEY = process.env.SPOONACULAR_API_KEY!;
const DEFAULT_NUMBER = Number(process.env.SPOONACULAR_RESULTS_NUMBER ?? 20);

export const recipeRepository = {
  /**
   * Step 1 — Find recipes by ingredient list.
   * ranking=1 → maximize used ingredients (best for "what's in my fridge").
   * ignorePantry=true → don't count salt/water/oil as missing.
   */
  async findByIngredients(
    ingredients: string[],
    number = DEFAULT_NUMBER
  ): Promise<SpoonacularFindResult[]> {
    const params = new URLSearchParams({
      apiKey:       API_KEY,
      ingredients:  ingredients.join(","),
      number:       String(number),
      ranking:      "1",     // maximize used ingredients
      ignorePantry: "true",
    });

    const res = await fetch(
      `${BASE}/recipes/findByIngredients?${params}`,
      { next: { revalidate: 3600 } } // cache 1 hour per ingredient combination
    );

    if (!res.ok) {
      throw new Error(`Spoonacular findByIngredients ${res.status}`);
    }

    return res.json() as Promise<SpoonacularFindResult[]>;
  },

  /**
   * Step 2 — Enrich results with readyInMinutes, servings & instructions.
   * Uses the bulk endpoint to fetch all in a single request.
   */
  async getInfoBulk(ids: number[]): Promise<SpoonacularInfoResult[]> {
    if (ids.length === 0) return [];

    const params = new URLSearchParams({
      apiKey: API_KEY,
      ids:    ids.join(","),
    });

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
