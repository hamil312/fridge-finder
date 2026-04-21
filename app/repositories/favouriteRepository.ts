// ─── Favourite Repository ─────────────────────────────────────────────────────
// All Appwrite database calls for the "favourite_recipes" collection.

import { databases }              from "@/lib/appwrite";
import { ID, Permission, Role, Query } from "appwrite";
import type { Favourite, CreateFavouriteInput } from "@/app/models/Favourite";

const DB_ID    = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!;
const FAVS_COL = process.env.NEXT_PUBLIC_APPWRITE_FAVOURITES_COLLECTION_ID!;

export const favouriteRepository = {
  /**
   * Fetch all favourite documents belonging to a user,
   * ordered by creation date (newest first).
   */
  async listByUser(userId: string): Promise<Favourite[]> {
    const res = await databases.listDocuments(DB_ID, FAVS_COL, [
      Query.equal("userId", userId),
      Query.orderDesc("$createdAt"),
      Query.limit(200),
    ]);
    return res.documents as unknown as Favourite[];
  },

  /**
   * Create a new favourite document.
   * Permissions: only the owner can read/update/delete it.
   * recipeId is stored as a string because Appwrite integer fields
   * have a 32-bit limit and Spoonacular IDs can be large.
   */
  async create(input: CreateFavouriteInput): Promise<Favourite> {
    const doc = await databases.createDocument(
      DB_ID,
      FAVS_COL,
      ID.unique(),
      {
        userId:   input.userId,
        recipeId: input.recipeId,   // stored as integer attribute in Appwrite
        title:    input.title,
        image:    input.image,
      },
      [
        Permission.read(Role.user(input.userId)),
        Permission.update(Role.user(input.userId)),
        Permission.delete(Role.user(input.userId)),
      ]
    );
    return doc as unknown as Favourite;
  },

  /**
   * Delete a favourite document by its Appwrite $id.
   */
  async delete(documentId: string): Promise<void> {
    await databases.deleteDocument(DB_ID, FAVS_COL, documentId);
  },

  /**
   * Find the Appwrite document for a specific (userId, recipeId) pair.
   * Returns null if the recipe is not in the user's favourites.
   */
  async findByRecipeId(
    userId: string,
    recipeId: number
  ): Promise<Favourite | null> {
    const res = await databases.listDocuments(DB_ID, FAVS_COL, [
      Query.equal("userId",   userId),
      Query.equal("recipeId", recipeId),
      Query.limit(1),
    ]);
    return res.documents.length > 0
      ? (res.documents[0] as unknown as Favourite)
      : null;
  },
};
