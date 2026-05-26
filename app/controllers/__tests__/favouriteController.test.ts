import { describe, it, expect, vi, beforeEach } from "vitest";

const mockListByUser    = vi.fn();
const mockCreate        = vi.fn();
const mockDelete        = vi.fn();
const mockFindByRecipeId = vi.fn();

vi.mock("@/app/repositories/favouriteRepository", () => ({
  favouriteRepository: {
    listByUser:     mockListByUser,
    create:         mockCreate,
    delete:         mockDelete,
    findByRecipeId: mockFindByRecipeId,
  },
}));

const { favouriteController } = await import("@/app/controllers/favouriteController");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("favouriteController.getFavouriteIds", () => {
  it("retorna un Set con los recipeId de los favoritos", async () => {
    mockListByUser.mockResolvedValue([
      { $id: "1", userId: "u1", recipeId: 101, title: "R1", image: "i1.jpg", $createdAt: "" },
      { $id: "2", userId: "u1", recipeId: 202, title: "R2", image: "i2.jpg", $createdAt: "" },
    ]);

    const ids = await favouriteController.getFavouriteIds("u1");

    expect(ids).toEqual(new Set([101, 202]));
  });

  it("retorna Set vacío si ocurre un error", async () => {
    mockListByUser.mockRejectedValue(new Error("DB error"));

    const ids = await favouriteController.getFavouriteIds("u1");

    expect(ids).toEqual(new Set());
  });
});

describe("favouriteController.toggle", () => {
  const recipe = { id: 101, title: "Pollo al horno", image: "img.jpg" };

  it("elimina favorito si ya existe", async () => {
    mockFindByRecipeId.mockResolvedValue({ $id: "fav_1" });

    const result = await favouriteController.toggle("u1", recipe);

    expect(result).toEqual({ ok: true, isFavourite: false });
    expect(mockDelete).toHaveBeenCalledWith("fav_1");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("crea favorito si no existe", async () => {
    mockFindByRecipeId.mockResolvedValue(null);

    const result = await favouriteController.toggle("u1", recipe);

    expect(result).toEqual({ ok: true, isFavourite: true });
    expect(mockCreate).toHaveBeenCalledWith({
      userId: "u1",
      recipeId: 101,
      title: "Pollo al horno",
      image: "img.jpg",
    });
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it("maneja error devolviendo mensaje amigable", async () => {
    mockFindByRecipeId.mockRejectedValue(new Error("DB error"));

    const result = await favouriteController.toggle("u1", recipe);

    expect(result.ok).toBe(false);
    expect(result.message).toContain("No se pudo actualizar");
  });
});

describe("favouriteController.remove", () => {
  it("elimina favorito por documentId", async () => {
    mockDelete.mockResolvedValue(undefined);

    const result = await favouriteController.remove("doc_1");

    expect(result).toEqual({ ok: true });
    expect(mockDelete).toHaveBeenCalledWith("doc_1");
  });

  it("maneja error al eliminar", async () => {
    mockDelete.mockRejectedValue(new Error("DB error"));

    const result = await favouriteController.remove("doc_1");

    expect(result).toEqual({ ok: false, message: "No se pudo eliminar la receta de favoritas." });
  });
});
