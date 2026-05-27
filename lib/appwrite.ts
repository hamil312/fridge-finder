import { Client, Account, Databases, Storage } from "appwrite";

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!);

export const account   = new Account(client);
export const databases = new Databases(client);
export const storage   = new Storage(client);
export { client };

// ─── Convenience constants ────────────────────────────────────────────────────
export const DB_ID     = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!;
export const USERS_COL = process.env.NEXT_PUBLIC_APPWRITE_USERS_COLLECTION_ID!;
export const FAVS_COL  = process.env.NEXT_PUBLIC_APPWRITE_FAVOURITES_COLLECTION_ID!;
export const RECIPES_COL = process.env.NEXT_PUBLIC_APPWRITE_USER_RECIPES_COLLECTION_ID!;
export const USER_RECIPE_FAVS_COL = process.env.NEXT_PUBLIC_APPWRITE_USER_RECIPE_FAVOURITES_COLLECTION_ID!;
