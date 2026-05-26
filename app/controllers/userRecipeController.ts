import { userRecipeRepository } from "@/app/repositories/userRecipeRepository";
import type { CreateUserRecipeInput, UpdateUserRecipeInput, UserRecipe } from "@/app/models/UserRecipe";

export type UserRecipeResult =
  | { ok: true; recipe: UserRecipe }
  | { ok: false; message: string };

export type UserRecipeListResult =
  | { ok: true; recipes: UserRecipe[] }
  | { ok: false; message: string };

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_MB  = 5;

export const userRecipeController = {
  async getUserRecipes(userId: string): Promise<UserRecipeListResult> {
    try {
      const recipes = await userRecipeRepository.listByUser(userId);
      return { ok: true, recipes };
    } catch {
      return { ok: false, message: "Error al cargar tus recetas." };
    }
  },

  async getPublicRecipes(): Promise<UserRecipeListResult> {
    try {
      const recipes = await userRecipeRepository.listPublic();
      return { ok: true, recipes };
    } catch {
      return { ok: false, message: "Error al cargar recetas de la comunidad." };
    }
  },

  async getById(docId: string): Promise<UserRecipeResult> {
    try {
      const recipe = await userRecipeRepository.getById(docId);
      if (!recipe) return { ok: false, message: "Receta no encontrada." };
      return { ok: true, recipe };
    } catch {
      return { ok: false, message: "Error al cargar la receta." };
    }
  },

  async create(
    userId: string,
    input: CreateUserRecipeInput,
    imageFile: File | null
  ): Promise<UserRecipeResult> {
    const trimmed = input.name.trim();
    if (!trimmed) return { ok: false, message: "El nombre de la receta es obligatorio." };
    if (trimmed.length < 3) return { ok: false, message: "El nombre debe tener al menos 3 caracteres." };

    try {
      const recipe = await userRecipeRepository.create(input);

      if (imageFile) {
        if (!ALLOWED_TYPES.includes(imageFile.type)) {
          await userRecipeRepository.delete(recipe.$id);
          return { ok: false, message: "Formato de imagen no válido. Usa JPG, PNG, WebP o GIF." };
        }
        if (imageFile.size > MAX_IMAGE_MB * 1024 * 1024) {
          await userRecipeRepository.delete(recipe.$id);
          return { ok: false, message: `La imagen no puede superar ${MAX_IMAGE_MB} MB.` };
        }
        const { url } = await userRecipeRepository.uploadImage(imageFile);
        await userRecipeRepository.updateImage(recipe.$id, url);
        return { ok: true, recipe: { ...recipe, image: url } };
      }

      return { ok: true, recipe };
    } catch {
      return { ok: false, message: "Error al crear la receta. Intenta de nuevo." };
    }
  },

  async update(
    docId: string,
    userId: string,
    data: UpdateUserRecipeInput,
    imageFile: File | null
  ): Promise<UserRecipeResult> {
    try {
      const existing = await userRecipeRepository.getById(docId);
      if (!existing) return { ok: false, message: "Receta no encontrada." };
      if (existing.userId !== userId) return { ok: false, message: "No tienes permiso para editar esta receta." };

      if (imageFile) {
        if (!ALLOWED_TYPES.includes(imageFile.type)) {
          return { ok: false, message: "Formato de imagen no válido. Usa JPG, PNG, WebP o GIF." };
        }
        if (imageFile.size > MAX_IMAGE_MB * 1024 * 1024) {
          return { ok: false, message: `La imagen no puede superar ${MAX_IMAGE_MB} MB.` };
        }
        const { url } = await userRecipeRepository.uploadImage(imageFile);
        await userRecipeRepository.updateImage(docId, url);
      }

      const recipe = await userRecipeRepository.update(docId, data);
      return { ok: true, recipe };
    } catch {
      return { ok: false, message: "Error al actualizar la receta. Intenta de nuevo." };
    }
  },

  async delete(docId: string, userId: string): Promise<{ ok: boolean; message?: string }> {
    try {
      const existing = await userRecipeRepository.getById(docId);
      if (!existing) return { ok: false, message: "Receta no encontrada." };
      if (existing.userId !== userId) return { ok: false, message: "No tienes permiso para eliminar esta receta." };
      await userRecipeRepository.delete(docId);
      return { ok: true };
    } catch {
      return { ok: false, message: "Error al eliminar la receta." };
    }
  },
};
