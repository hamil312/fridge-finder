// ─── User Repository ──────────────────────────────────────────────────────────
// Handles all database operations on the "users" collection.
//
// Key design decision:
//   The document's ID in the "users" collection is set equal to the Appwrite
//   auth user's $id.  This means we never need a separate "look up by userId
//   field" query — we can call getDocument(userId) directly, which is an O(1)
//   indexed lookup.
//
// Collection schema (Appwrite Console):
//   - userId     : String  (the auth user $id — stored for reference / rules)
//   - ingredients: String[] (array of ingredient names)

import { databases } from "@/lib/appwrite";
import { Permission, Role } from "appwrite";

const DB_ID        = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!;
const USERS_COL_ID = process.env.NEXT_PUBLIC_APPWRITE_USERS_COLLECTION_ID!;

export interface UserDocument {
  $id: string;
  userId: string;
  ingredients: string[];
}

export const userRepository = {
  /**
   * Fetch the user document for a given auth user ID.
   * Returns null when no document exists yet (new user).
   */
  async getByUserId(userId: string): Promise<UserDocument | null> {
    try {
      // Document ID equals the auth user ID — direct lookup, no query needed
      const doc = await databases.getDocument(DB_ID, USERS_COL_ID, userId);
      return doc as unknown as UserDocument;
    } catch {
      // Appwrite throws a 404 AppwriteException when the document doesn't exist
      return null;
    }
  },

  /**
   * Create the user document for the first time (called after registration).
   * We pin the documentId to userId so reads are always O(1).
   */
  async create(userId: string, ingredients: string[] = []): Promise<UserDocument> {
    const doc = await databases.createDocument(
      DB_ID,
      USERS_COL_ID,
      userId,           // documentId === userId
      { userId, ingredients },
      [
        Permission.read(Role.user(userId)),
        Permission.update(Role.user(userId)),
        Permission.delete(Role.user(userId)),
      ]
    );
    return doc as unknown as UserDocument;
  },

  /**
   * Replace the ingredient list for an existing user document.
   * Deduplicates and sorts alphabetically before saving.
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
      userId,           // documentId === userId
      { ingredients: deduped }
    );
    return doc as unknown as UserDocument;
  },

  /**
   * Upsert: create the document if it doesn't exist, update it otherwise.
   * Called from the onboarding page every time the user confirms their list.
   */
  async upsertIngredients(
    userId: string,
    ingredients: string[]
  ): Promise<UserDocument> {
    const existing = await this.getByUserId(userId);
    if (existing) {
      return this.updateIngredients(userId, ingredients);
    }
    const deduped = [...new Set(ingredients.map((i) => i.trim().toLowerCase()))]
      .filter(Boolean)
      .sort();
    return this.create(userId, deduped);
  },
};
