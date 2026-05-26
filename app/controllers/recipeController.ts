import { recipeRepository } from "@/app/repositories/recipeRepository";
import { recipeFromInfo, recipeFromComplexResult } from "@/app/models/Recipe";
import type { Recipe } from "@/app/models/Recipe";

export type RecipeSearchResult =
  | { ok: true;  recipes: Recipe[]; total: number }
  | { ok: false; message: string };

export const recipeController = {
  /**
   * Search recipes using complexSearch with optional diet/intolerance filters.
   * Returns recipes sorted by (usedIngredientCount DESC, missedIngredientCount ASC).
   */
  async searchByIngredients(
    rawIngredients: string,
    number?: number,
    options?: { diet?: string; intolerances?: string }
  ): Promise<RecipeSearchResult> {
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
      const { results } = await recipeRepository.complexSearch(ingredients, {
        number,
        diet: options?.diet,
        intolerances: options?.intolerances,
      });

      if (results.length === 0) {
        return { ok: true, recipes: [], total: 0 };
      }

      const recipes: Recipe[] = results
        .map(recipeFromComplexResult)
        .sort((a, b) => {
          if (b.usedIngredientCount !== a.usedIngredientCount) {
            return b.usedIngredientCount - a.usedIngredientCount;
          }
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

  async getRecipeInfoByIds(ids: number[]): Promise<Recipe[]> {
    if (ids.length === 0) return [];
    try {
      const infoResults = await recipeRepository.getInfoBulk(ids, true);
      return infoResults.map(recipeFromInfo);
    } catch (err) {
      console.error("[recipeController] getRecipeInfoByIds:", err);
      throw new Error("No se pudo obtener la información de la receta.");
    }
  },
};
