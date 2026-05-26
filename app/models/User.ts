// ─── User Model ───────────────────────────────────────────────────────────────

export interface User {
  $id:           string;
  name:          string;
  email:         string;
  avatarUrl:     string | null; // Appwrite Storage file URL
  pantryItems:   string[];
  searchCount:   number;
  favoriteCount: number;
}

// Shape returned by Appwrite's account.get()
export interface AppwriteUser {
  $id:   string;
  name:  string;
  email: string;
  prefs: {
    pantryItems?: string;   // JSON-stringified string[]
    searchCount?: number;
    avatarFileId?: string;  // Appwrite Storage file $id
  };
}

export function fromAppwriteUser(raw: AppwriteUser): User {
  let pantryItems: string[] = [];
  try {
    pantryItems = raw.prefs.pantryItems
      ? JSON.parse(raw.prefs.pantryItems)
      : [];
  } catch { pantryItems = []; }

  return {
    $id:           raw.$id,
    name:          raw.name,
    email:         raw.email,
    avatarUrl:     null,   // resolved by profileRepository using avatarFileId
    pantryItems,
    searchCount:   raw.prefs.searchCount  ?? 0,
    favoriteCount: 0,
  };
}
