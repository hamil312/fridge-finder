import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetByUserId        = vi.fn();
const mockUpsertIngredients  = vi.fn();

vi.mock("@/app/repositories/userRepository", () => ({
  userRepository: {
    getByUserId:       mockGetByUserId,
    upsertIngredients: mockUpsertIngredients,
  },
}));

const { userController } = await import("@/app/controllers/userController");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("userController.getIngredients", () => {
  it("retorna ingredientes del documento de usuario", async () => {
    mockGetByUserId.mockResolvedValue({
      $id: "u1",
      userId: "u1",
      ingredients: ["pollo", "arroz", "tomate"],
      pantryUpdatedAt: "2025-01-01",
    });

    const ings = await userController.getIngredients("u1");

    expect(ings).toEqual(["pollo", "arroz", "tomate"]);
  });

  it("retorna arreglo vacío si el documento no existe", async () => {
    mockGetByUserId.mockResolvedValue(null);

    const ings = await userController.getIngredients("u1");

    expect(ings).toEqual([]);
  });
});

describe("userController.isPantryStale", () => {
  it("retorna false si pantryUpdatedAt es reciente", async () => {
    const recent = new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(); // 2 hours ago
    mockGetByUserId.mockResolvedValue({
      $id: "u1", userId: "u1", ingredients: ["a"], pantryUpdatedAt: recent,
    });

    const stale = await userController.isPantryStale("u1");

    expect(stale).toBe(false);
  });

  it("retorna true si han pasado 7+ días", async () => {
    const old = new Date(Date.now() - 1000 * 60 * 60 * 24 * 8).toISOString(); // 8 days ago
    mockGetByUserId.mockResolvedValue({
      $id: "u1", userId: "u1", ingredients: ["a"], pantryUpdatedAt: old,
    });

    const stale = await userController.isPantryStale("u1");

    expect(stale).toBe(true);
  });

  it("retorna false si el usuario no tiene documento", async () => {
    mockGetByUserId.mockResolvedValue(null);

    const stale = await userController.isPantryStale("u1");

    expect(stale).toBe(false);
  });

  it("retorna true si pantryUpdatedAt es null", async () => {
    mockGetByUserId.mockResolvedValue({
      $id: "u1", userId: "u1", ingredients: [], pantryUpdatedAt: null,
    });

    const stale = await userController.isPantryStale("u1");

    expect(stale).toBe(true);
  });
});

describe("userController.saveIngredients", () => {
  it("devuelve error si la lista de ingredientes está vacía", async () => {
    const result = await userController.saveIngredients("u1", []);
    expect(result).toEqual({ ok: false, message: "Agrega al menos un ingrediente antes de continuar." });
    expect(mockUpsertIngredients).not.toHaveBeenCalled();
  });

  it("limpia, normaliza y guarda ingredientes correctamente", async () => {
    mockUpsertIngredients.mockResolvedValue({
      $id: "u1",
      ingredients: ["arroz", "pollo", "tomate"],
      pantryUpdatedAt: new Date().toISOString(),
    });

    const result = await userController.saveIngredients("u1", ["  POLLO ", "arroz", "Tomate "]);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ingredients).toEqual(["arroz", "pollo", "tomate"]);
    expect(mockUpsertIngredients).toHaveBeenCalled();
    const args = mockUpsertIngredients.mock.calls[0][1];
    expect(args).toContain("pollo");
    expect(args).toContain("arroz");
    expect(args).toContain("tomate");
  });

  it("filtra strings vacíos tras el trim", async () => {
    mockUpsertIngredients.mockResolvedValue({
      $id: "u1", ingredients: ["pollo"], pantryUpdatedAt: new Date().toISOString(),
    });

    const result = await userController.saveIngredients("u1", ["pollo", "  ", ""]);

    expect(result.ok).toBe(true);
    expect(mockUpsertIngredients).toHaveBeenCalledWith("u1", ["pollo"]);
  });

  it("devuelve error si upsert falla", async () => {
    mockUpsertIngredients.mockRejectedValue(new Error("DB error"));

    const result = await userController.saveIngredients("u1", ["pollo"]);

    expect(result).toEqual({ ok: false, message: "No se pudieron guardar los ingredientes. Intenta de nuevo." });
  });
});
