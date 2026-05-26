import { userRecipeFavouriteRepository } from "@/app/repositories/userRecipeFavouriteRepository";

export type FavouriteResult =
  | { ok: true; isFavourite: boolean }
  | { ok: false; message: string };

export const userRecipeFavouriteController = {
  async getFavouriteDocIds(userId: string): Promise<Set<string>> {
    try {
      const docs = await userRecipeFavouriteRepository.listByUser(userId);
      return new Set(docs.map((d) => d.recipeDocId));
    } catch {
      return new Set();
    }
  },

  async isFavourite(userId: string, recipeDocId: string): Promise<boolean> {
    return userRecipeFavouriteRepository.isFavourite(userId, recipeDocId);
  },

  async toggle(
    userId: string,
    recipeDocId: string,
    title: string,
    image: string
  ): Promise<FavouriteResult> {
    try {
      const isFav = await userRecipeFavouriteRepository.isFavourite(userId, recipeDocId);
      if (isFav) {
        await userRecipeFavouriteRepository.delete(userId, recipeDocId);
        return { ok: true, isFavourite: false };
      } else {
        await userRecipeFavouriteRepository.create(userId, recipeDocId, title, image);
        return { ok: true, isFavourite: true };
      }
    } catch {
      return { ok: false, message: "No se pudo actualizar favoritas." };
    }
  },
};
