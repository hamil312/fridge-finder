// ─── Favourite Model ──────────────────────────────────────────────────────────
// Represents one document in the "favourite_recipes" Appwrite collection.
// We only store the minimum needed to render the favorites page without
// calling Spoonacular again: recipeId, title, image.

export interface Favourite {
  $id: string;          // Appwrite document ID (auto-generated)
  userId: string;
  recipeId: number;     // Spoonacular recipe ID (stored as string in Appwrite)
  title: string;
  image: string;
  $createdAt: string;
}

/** Shape used to create a new favourite document */
export interface CreateFavouriteInput {
  userId: string;
  recipeId: number;
  title: string;
  image: string;
}
