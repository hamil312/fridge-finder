import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ComplexSearchFullResult } from "@/app/models/Recipe";

const mockComplexSearch = vi.fn();

vi.mock("@/app/repositories/recipeRepository", () => ({
  recipeRepository: {
    complexSearch: mockComplexSearch,
    getInfoBulk:   vi.fn(),
  },
}));

const { recipeController } = await import("@/app/controllers/recipeController");

function makeResult(overrides: Partial<ComplexSearchFullResult> & { id: number }): ComplexSearchFullResult {
  return {
    id: overrides.id,
    title: overrides.title ?? "Recipe",
    image: overrides.image ?? "http://img.com/img.jpg",
    usedIngredientCount: overrides.usedIngredientCount ?? 0,
    missedIngredientCount: overrides.missedIngredientCount ?? 0,
    usedIngredients: overrides.usedIngredients ?? [],
    missedIngredients: overrides.missedIngredients ?? [],
    readyInMinutes: overrides.readyInMinutes ?? 0,
    servings: overrides.servings ?? 1,
    extendedIngredients: overrides.extendedIngredients ?? [],
    analyzedInstructions: overrides.analyzedInstructions ?? [],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("recipeController.searchByIngredients", () => {
  it("devuelve error si no se ingresa ningún ingrediente", async () => {
    const result = await recipeController.searchByIngredients("  ,  ");
    expect(result).toEqual({ ok: false, message: "Ingresa al menos un ingrediente." });
    expect(mockComplexSearch).not.toHaveBeenCalled();
  });

  it("devuelve error si hay más de 30 ingredientes", async () => {
    const many = Array.from({ length: 31 }, (_, i) => `ing${i}`).join(",");
    const result = await recipeController.searchByIngredients(many);
    expect(result).toEqual({ ok: false, message: "Máximo 30 ingredientes por búsqueda." });
    expect(mockComplexSearch).not.toHaveBeenCalled();
  });

  it("devuelve arreglo vacío si Spoonacular no encuentra recetas", async () => {
    mockComplexSearch.mockResolvedValue({ results: [], total: 0 });

    const result = await recipeController.searchByIngredients("pollo");

    expect(result).toEqual({ ok: true, recipes: [], total: 0 });
    expect(mockComplexSearch).toHaveBeenCalledWith(["pollo"], { number: undefined });
  });

  it("mapea resultados de complexSearch correctamente", async () => {
    mockComplexSearch.mockResolvedValue({
      results: [
        makeResult({
          id: 1, title: "Pollo al horno",
          usedIngredientCount: 3, missedIngredientCount: 1,
          readyInMinutes: 45, servings: 4,
          usedIngredients: [{ id: 100, name: "chicken", original: "1 chicken", image: "" }],
          analyzedInstructions: [{ steps: [{ number: 1, step: "Hornear" }] }],
        }),
        makeResult({
          id: 2, title: "Ensalada",
          usedIngredientCount: 1, missedIngredientCount: 3,
          readyInMinutes: 10, servings: 2,
        }),
      ],
      total: 2,
    });

    const result = await recipeController.searchByIngredients("pollo,lechuga");

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.recipes).toHaveLength(2);
    expect(result.recipes[0].id).toBe(1);
    expect(result.recipes[0].readyInMinutes).toBe(45);
    expect(result.recipes[0].steps).toHaveLength(1);
    expect(result.recipes[0].usedIngredients).toHaveLength(1);
    expect(result.recipes[1].id).toBe(2);
  });

  it("pasa opciones de dieta e intolerancias a complexSearch", async () => {
    mockComplexSearch.mockResolvedValue({ results: [], total: 0 });

    await recipeController.searchByIngredients("pollo", 10, {
      diet: "Vegetarian",
      intolerances: "gluten,dairy",
    });

    expect(mockComplexSearch).toHaveBeenCalledWith(["pollo"], {
      number: 10,
      diet: "Vegetarian",
      intolerances: "gluten,dairy",
    });
  });

  it("maneja error de Spoonacular y devuelve mensaje amigable", async () => {
    mockComplexSearch.mockRejectedValue(new Error("API rate limit"));

    const result = await recipeController.searchByIngredients("pollo");

    expect(result).toEqual({ ok: false, message: "No se pudieron obtener recetas. Intenta de nuevo." });
  });
});
