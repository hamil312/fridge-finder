import { Client, Account, Databases } from "appwrite";

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!);

export const account   = new Account(client);
export const databases = new Databases(client);
export { client };

// ─── Convenience constants ────────────────────────────────────────────────────
// Prefixed NEXT_PUBLIC_ so they're available in Client Components too.
export const DB_ID     = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!;
export const USERS_COL = process.env.NEXT_PUBLIC_APPWRITE_USERS_COLLECTION_ID!;
export const FAVS_COL  = process.env.NEXT_PUBLIC_APPWRITE_FAVOURITES_COLLECTION_ID!;
