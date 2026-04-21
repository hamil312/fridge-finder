// ─── User Controller ──────────────────────────────────────────────────────────

import { userRepository } from "@/app/repositories/userRepository";

export type UserResult =
  | { ok: true; ingredients: string[] }
  | { ok: false; message: string };

const PANTRY_STALE_DAYS = 7;

export const userController = {
  /** Load the current ingredient list. Returns [] when the document is missing. */
  async getIngredients(userId: string): Promise<string[]> {
    const doc = await userRepository.getByUserId(userId);
    return doc?.ingredients ?? [];
  },

  /**
   * Check whether the pantry is "stale" (not updated in the last 7 days).
   *
   * Returns true when:
   *  - pantryUpdatedAt is null / missing (never set — shouldn't happen for
   *    users created after this update, but handles existing data gracefully)
   *  - more than PANTRY_STALE_DAYS days have elapsed since the last update
   *
   * Returns false when:
   *  - the pantry was updated within the last 7 days
   *  - the user document doesn't exist yet (brand-new, just registered)
   */
  async isPantryStale(userId: string): Promise<boolean> {
    const doc = await userRepository.getByUserId(userId);
    if (!doc) return false; // brand-new user — onboarding handles the first setup

    const { pantryUpdatedAt } = doc;
    if (!pantryUpdatedAt) return true; // existing user who never had this field

    const lastUpdate  = new Date(pantryUpdatedAt).getTime();
    const now         = Date.now();
    const daysPassed  = (now - lastUpdate) / (1000 * 60 * 60 * 24);

    return daysPassed >= PANTRY_STALE_DAYS;
  },

  /**
   * Save the ingredient list and stamp pantryUpdatedAt.
   * Called from the onboarding page when the user confirms.
   */
  async saveIngredients(
    userId: string,
    ingredients: string[]
  ): Promise<UserResult> {
    const cleaned = ingredients
      .map((i) => i.trim().toLowerCase())
      .filter(Boolean);

    if (cleaned.length === 0) {
      return { ok: false, message: "Agrega al menos un ingrediente antes de continuar." };
    }

    try {
      const doc = await userRepository.upsertIngredients(userId, cleaned);
      return { ok: true, ingredients: doc.ingredients };
    } catch {
      return { ok: false, message: "No se pudieron guardar los ingredientes. Intenta de nuevo." };
    }
  },
};
