// ─── User Repository ──────────────────────────────────────────────────────────
// Handles all database operations on the "users" collection.
//
// Key design decision:
//   The document's ID equals the Appwrite auth user's $id — O(1) lookups.
//
// Collection schema (Appwrite Console):
//   - userId          : String   (auth user $id — for reference / rules)
//   - ingredients     : String[] (array of ingredient names)
//   - pantryUpdatedAt : String   (ISO-8601 datetime of last pantry save)
//                                 ← ADD THIS FIELD in Appwrite Console
//                                    Type: String, required: false, default: ""

import { databases } from "@/lib/appwrite";
import { Permission, Role } from "appwrite";

const DB_ID        = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!;
const USERS_COL_ID = process.env.NEXT_PUBLIC_APPWRITE_USERS_COLLECTION_ID!;

export interface UserDocument {
  $id: string;
  userId: string;
  ingredients: string[];
  pantryUpdatedAt: string | null; // ISO-8601 string, null for brand-new users
}

export const userRepository = {
  /** Fetch the user document. Returns null when the document doesn't exist. */
  async getByUserId(userId: string): Promise<UserDocument | null> {
    try {
      const doc = await databases.getDocument(DB_ID, USERS_COL_ID, userId);
      return doc as unknown as UserDocument;
    } catch {
      return null;
    }
  },

  /**
   * Create the user document for the first time (called after registration).
   * pantryUpdatedAt is set to NOW so the weekly reminder doesn't fire
   * immediately after registration (the user just set their pantry).
   */
  async create(
    userId: string,
    ingredients: string[] = []
  ): Promise<UserDocument> {
    const doc = await databases.createDocument(
      DB_ID,
      USERS_COL_ID,
      userId,
      {
        userId,
        ingredients,
        pantryUpdatedAt: new Date().toISOString(),
      },
      [
        Permission.read(Role.user(userId)),
        Permission.update(Role.user(userId)),
        Permission.delete(Role.user(userId)),
      ]
    );
    return doc as unknown as UserDocument;
  },

  /**
   * Update ingredients AND stamp pantryUpdatedAt = now.
   * Called every time the user confirms their pantry on the onboarding page.
   */
  async updateIngredients(
    userId: string,
    ingredients: string[]
  ): Promise<UserDocument> {
    const deduped = [...new Set(ingredients.map((i) => i.trim().toLowerCase()))]
      .filter(Boolean)
      .sort();

    const doc = await databases.updateDocument(
      DB_ID,
      USERS_COL_ID,
      userId,
      {
        ingredients:     deduped,
        pantryUpdatedAt: new Date().toISOString(), // ← stamp the update time
      }
    );
    return doc as unknown as UserDocument;
  },

  /** Upsert: create if missing, update otherwise. */
  async upsertIngredients(
    userId: string,
    ingredients: string[]
  ): Promise<UserDocument> {
    const existing = await this.getByUserId(userId);
    if (existing) return this.updateIngredients(userId, ingredients);

    const deduped = [...new Set(ingredients.map((i) => i.trim().toLowerCase()))]
      .filter(Boolean)
      .sort();
    return this.create(userId, deduped);
  },
};
