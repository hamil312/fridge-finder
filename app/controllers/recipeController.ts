// ─── Recipe Controller ────────────────────────────────────────────────────────
// Business logic: validates input, orchestrates the two-step Spoonacular fetch,
// merges results, and sorts by relevance.
// Called only from the API Route Handler (server-side).

import { recipeRepository }     from "@/app/repositories/recipeRepository";
import { mergeRecipe }          from "@/app/models/Recipe";
import type { Recipe }          from "@/app/models/Recipe";

export type RecipeSearchResult =
  | { ok: true;  recipes: Recipe[]; total: number }
  | { ok: false; message: string };

export const recipeController = {
  /**
   * Search recipes by a comma-separated ingredient string.
   * Returns recipes sorted by (usedIngredientCount DESC, missedIngredientCount ASC).
   */
  async searchByIngredients(
    rawIngredients: string,
    number?: number
  ): Promise<RecipeSearchResult> {
    // ── Validate ─────────────────────────────────────────────────────────────
    const ingredients = rawIngredients
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (ingredients.length === 0) {
      return { ok: false, message: "Ingresa al menos un ingrediente." };
    }
    if (ingredients.length > 30) {
      return { ok: false, message: "Máximo 30 ingredientes por búsqueda." };
    }

    try {
      // ── Step 1: findByIngredients ─────────────────────────────────────────
      const findResults = await recipeRepository.findByIngredients(
        ingredients,
        number
      );

      if (findResults.length === 0) {
        return { ok: true, recipes: [], total: 0 };
      }

      // ── Step 2: informationBulk (one call for all IDs) ────────────────────
      const ids = findResults.map((r) => r.id);
      const infoResults = await recipeRepository.getInfoBulk(ids);

      // Build a lookup map id → info
      const infoMap = new Map(infoResults.map((info) => [info.id, info]));

      // ── Merge + sort ──────────────────────────────────────────────────────
      const recipes: Recipe[] = findResults
        .map((find) => {
          const info = infoMap.get(find.id);
          // If bulk call missed an ID (edge case), use safe defaults
          return mergeRecipe(find, info ?? {
            id: find.id,
            readyInMinutes: 0,
            servings: 1,
            analyzedInstructions: [],
          });
        })
        .sort((a, b) => {
          // Primary: more used ingredients first
          if (b.usedIngredientCount !== a.usedIngredientCount) {
            return b.usedIngredientCount - a.usedIngredientCount;
          }
          // Secondary: fewer missing ingredients first
          return a.missedIngredientCount - b.missedIngredientCount;
        });

      return { ok: true, recipes, total: recipes.length };
    } catch (err) {
      console.error("[recipeController] searchByIngredients:", err);
      return {
        ok: false,
        message: "No se pudieron obtener recetas. Intenta de nuevo.",
      };
    }
  },
};
