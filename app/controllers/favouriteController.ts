// ─── Favourite Controller ─────────────────────────────────────────────────────
// Business logic for the favourites feature.
// Components call this; never the repository directly.

import { favouriteRepository } from "@/app/repositories/favouriteRepository";
import type { Favourite }       from "@/app/models/Favourite";
import type { Recipe }          from "@/app/models/Recipe";

export type FavouriteResult =
  | { ok: true }
  | { ok: false; message: string };

export const favouriteController = {
  /** Load all favourites for a user and return a Set of recipeIds for O(1) lookup. */
  async getFavouriteIds(userId: string): Promise<Set<number>> {
    try {
      const docs = await favouriteRepository.listByUser(userId);
      return new Set(docs.map((d) => Number(d.recipeId)));
    } catch {
      return new Set();
    }
  },

  /** Load full favourite documents (for the favourites page). */
  async getFavourites(userId: string): Promise<Favourite[]> {
    try {
      return await favouriteRepository.listByUser(userId);
    } catch {
      return [];
    }
  },

  /**
   * Toggle a recipe in/out of the user's favourites.
   * Returns the new isFavourite state so the UI can update optimistically.
   */
  async toggle(
    userId: string,
    recipe: Pick<Recipe, "id" | "title" | "image">
  ): Promise<{ ok: boolean; isFavourite: boolean; message?: string }> {
    try {
      const existing = await favouriteRepository.findByRecipeId(
        userId,
        recipe.id
      );

      if (existing) {
        await favouriteRepository.delete(existing.$id);
        return { ok: true, isFavourite: false };
      } else {
        await favouriteRepository.create({
          userId,
          recipeId: recipe.id,
          title:    recipe.title,
          image:    recipe.image,
        });
        return { ok: true, isFavourite: true };
      }
    } catch (err) {
      console.error("[favouriteController] toggle:", err);
      return {
        ok:          false,
        isFavourite: false,
        message:     "No se pudo actualizar favoritas. Intenta de nuevo.",
      };
    }
  },

  /** Remove a favourite by its Appwrite document $id. */
  async remove(documentId: string): Promise<FavouriteResult> {
    try {
      await favouriteRepository.delete(documentId);
      return { ok: true };
    } catch {
      return { ok: false, message: "No se pudo eliminar la receta de favoritas." };
    }
  },
};
