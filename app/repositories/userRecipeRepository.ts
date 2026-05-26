import { databases, storage } from "@/lib/appwrite";
import { ID, Permission, Role, Query } from "appwrite";
import type { UserRecipe, CreateUserRecipeInput, UpdateUserRecipeInput } from "@/app/models/UserRecipe";

const DB_ID  = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!;
const COL_ID = process.env.NEXT_PUBLIC_APPWRITE_USER_RECIPES_COLLECTION_ID!;
const BUCKET_ID = process.env.NEXT_PUBLIC_APPWRITE_RECIPE_IMAGES_BUCKET_ID!;

export const userRecipeRepository = {
  async listByUser(userId: string): Promise<UserRecipe[]> {
    const res = await databases.listDocuments(DB_ID, COL_ID, [
      Query.equal("userId", userId),
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ]);
    return res.documents as unknown as UserRecipe[];
  },

  async listPublic(): Promise<UserRecipe[]> {
    const res = await databases.listDocuments(DB_ID, COL_ID, [
      Query.equal("isPublic", true),
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ]);
    return res.documents as unknown as UserRecipe[];
  },

  async getById(docId: string): Promise<UserRecipe | null> {
    try {
      const doc = await databases.getDocument(DB_ID, COL_ID, docId);
      return doc as unknown as UserRecipe;
    } catch {
      return null;
    }
  },

  async create(input: CreateUserRecipeInput): Promise<UserRecipe> {
    const doc = await databases.createDocument(
      DB_ID, COL_ID, ID.unique(),
      {
        userId: input.userId,
        name: input.name,
        image: "",
        ingredients: input.ingredients,
        servings: input.servings,
        time: input.time,
        steps: input.steps,
        isPublic: input.isPublic,
      },
      [
        Permission.read(Role.any()),
        Permission.update(Role.user(input.userId)),
        Permission.delete(Role.user(input.userId)),
      ]
    );
    return doc as unknown as UserRecipe;
  },

  async update(docId: string, data: UpdateUserRecipeInput): Promise<UserRecipe> {
    const doc = await databases.updateDocument(DB_ID, COL_ID, docId, data);
    return doc as unknown as UserRecipe;
  },

  async delete(docId: string): Promise<void> {
    await databases.deleteDocument(DB_ID, COL_ID, docId);
  },

  async uploadImage(file: File): Promise<{ url: string }> {
    const uploaded = await storage.createFile(BUCKET_ID, ID.unique(), file);
    const url = storage.getFileView(BUCKET_ID, uploaded.$id).toString();
    return { url };
  },

  async updateImage(docId: string, url: string): Promise<void> {
    await databases.updateDocument(DB_ID, COL_ID, docId, { image: url });
  },
};
