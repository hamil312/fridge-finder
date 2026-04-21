// ─── User Controller ──────────────────────────────────────────────────────────
// Business logic for the "users" collection (pantry / ingredients).
// Components call this; never the repository directly.

import { userRepository } from "@/app/repositories/userRepository";

export type UserResult =
  | { ok: true; ingredients: string[] }
  | { ok: false; message: string };

export const userController = {
  /**
   * Load the current ingredient list for a user.
   * Returns an empty array when the document doesn't exist yet.
   */
  async getIngredients(userId: string): Promise<string[]> {
    const doc = await userRepository.getByUserId(userId);
    return doc?.ingredients ?? [];
  },

  /**
   * Save the ingredient list.
   * Called from the onboarding page when the user confirms.
   * Validates that the list is not completely empty.
   */
  async saveIngredients(
    userId: string,
    ingredients: string[]
  ): Promise<UserResult> {
    const cleaned = ingredients
      .map((i) => i.trim().toLowerCase())
      .filter(Boolean);

    if (cleaned.length === 0) {
      return {
        ok: false,
        message:
          "Agrega al menos un ingrediente antes de continuar.",
      };
    }

    try {
      const doc = await userRepository.upsertIngredients(userId, cleaned);
      return { ok: true, ingredients: doc.ingredients };
    } catch {
      return {
        ok: false,
        message:
          "No se pudieron guardar los ingredientes. Intenta de nuevo.",
      };
    }
  },
};
