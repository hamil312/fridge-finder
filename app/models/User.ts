// ─── User Model ──────────────────────────────────────────────────────────────
// Represents the application-level user entity derived from Appwrite's account.

export interface User {
  $id: string;
  name: string;
  email: string;
  pantryItems: string[];   // weekly ingredient list
  searchCount: number;     // lifetime search count (stored in prefs)
  favoriteCount: number;   // derived from favorites collection
}

// Shape returned by Appwrite's account.get()
export interface AppwriteUser {
  $id: string;
  name: string;
  email: string;
  prefs: {
    pantryItems?: string;  // JSON-stringified string[]
    searchCount?: number;
  };
}

export function fromAppwriteUser(raw: AppwriteUser): User {
  let pantryItems: string[] = [];
  try {
    pantryItems = raw.prefs.pantryItems
      ? JSON.parse(raw.prefs.pantryItems)
      : [];
  } catch {
    pantryItems = [];
  }

  return {
    $id: raw.$id,
    name: raw.name,
    email: raw.email,
    pantryItems,
    searchCount: raw.prefs.searchCount ?? 0,
    favoriteCount: 0, // fetched separately from favorites collection
  };
}
