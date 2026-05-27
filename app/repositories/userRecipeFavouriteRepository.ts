import { databases } from "@/lib/appwrite";
import { Permission, Role, Query, ID } from "appwrite";

export interface UserRecipeFavourite {
  $id: string;
  userId: string;
  recipeDocId: string;
  title: string;
  image: string;
  $createdAt: string;
}

const DB_ID   = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!;
const FAV_COL = process.env.NEXT_PUBLIC_APPWRITE_USER_RECIPE_FAVOURITES_COLLECTION_ID!;

export const userRecipeFavouriteRepository = {
  async listByUser(userId: string): Promise<UserRecipeFavourite[]> {
    try {
      const res = await databases.listDocuments(DB_ID, FAV_COL, [
        Query.equal("userId", userId),
        Query.orderDesc("$createdAt"),
        Query.limit(200),
      ]);
      return res.documents as unknown as UserRecipeFavourite[];
    } catch {
      return [];
    }
  },

  async isFavourite(userId: string, recipeDocId: string): Promise<boolean> {
    try {
      const res = await databases.listDocuments(DB_ID, FAV_COL, [
        Query.equal("userId", userId),
        Query.equal("recipeDocId", recipeDocId),
        Query.limit(1),
      ]);
      return res.documents.length > 0;
    } catch {
      return false;
    }
  },

  async create(userId: string, recipeDocId: string, title: string, image: string): Promise<UserRecipeFavourite> {
    const doc = await databases.createDocument(DB_ID, FAV_COL, ID.unique(),
      { userId, recipeDocId, title, image },
      [
        Permission.read(Role.user(userId)),
        Permission.delete(Role.user(userId)),
      ]
    );
    return doc as unknown as UserRecipeFavourite;
  },

  async delete(userId: string, recipeDocId: string): Promise<void> {
    const res = await databases.listDocuments(DB_ID, FAV_COL, [
      Query.equal("userId", userId),
      Query.equal("recipeDocId", recipeDocId),
      Query.limit(1),
    ]);
    if (res.documents.length > 0) {
      await databases.deleteDocument(DB_ID, FAV_COL, res.documents[0].$id);
    }
  },
};
