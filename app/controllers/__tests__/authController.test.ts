import { describe, it, expect, vi, beforeEach } from "vitest";

const mockRegister  = vi.fn();
const mockLogin     = vi.fn();

vi.mock("@/app/repositories/authRepository", () => ({
  authRepository: {
    register:  mockRegister,
    login:     mockLogin,
    getCurrentUser: vi.fn(),
    logout:    vi.fn(),
  },
}));

vi.mock("@/app/repositories/userRepository", () => ({
  userRepository: {
    create: vi.fn(),
  },
}));

const { authRepository } = await import("@/app/repositories/authRepository");
const { userRepository } = await import("@/app/repositories/userRepository");
const { authController } = await import("@/app/controllers/authController");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("authController.register", () => {
  it("devuelve error si el nombre está vacío", async () => {
    const result = await authController.register("", "a@b.com", "12345678");
    expect(result).toEqual({ ok: false, message: "El nombre es obligatorio." });
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it("devuelve error si el email no es válido", async () => {
    const result = await authController.register("Test", "invalido", "12345678");
    expect(result).toEqual({ ok: false, message: "El correo no tiene un formato válido." });
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it("devuelve error si la contraseña tiene menos de 8 caracteres", async () => {
    const result = await authController.register("Test", "a@b.com", "123");
    expect(result).toEqual({ ok: false, message: "La contraseña debe tener al menos 8 caracteres." });
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it("registra usuario y crea documento cuando los datos son válidos", async () => {
    mockRegister.mockResolvedValue({ $id: "user_123" });

    const result = await authController.register("Test User", "test@example.com", "12345678");

    expect(result).toEqual({ ok: true });
    expect(mockRegister).toHaveBeenCalledWith("Test User", "test@example.com", "12345678");
    expect(userRepository.create).toHaveBeenCalledWith("user_123", []);
  });

  it("devuelve error 409 si el correo ya existe", async () => {
    mockRegister.mockRejectedValue(new Error("A user with the same id already exists (409)"));

    const result = await authController.register("Test", "dup@example.com", "12345678");

    expect(result).toEqual({ ok: false, message: "Ya existe una cuenta con ese correo. Inicia sesión." });
  });

  it("devuelve error genérico en fallo inesperado", async () => {
    mockRegister.mockRejectedValue(new Error("Network error"));

    const result = await authController.register("Test", "a@b.com", "12345678");

    expect(result).toEqual({ ok: false, message: "No se pudo crear la cuenta. Intenta de nuevo." });
  });
});

describe("authController.login", () => {
  it("devuelve error si el email está vacío", async () => {
    const result = await authController.login("", "12345678");
    expect(result).toEqual({ ok: false, message: "Ingresa tu correo y contraseña." });
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("devuelve error si la contraseña está vacía", async () => {
    const result = await authController.login("a@b.com", "");
    expect(result).toEqual({ ok: false, message: "Ingresa tu correo y contraseña." });
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("inicia sesión correctamente con credenciales válidas", async () => {
    mockLogin.mockResolvedValue(undefined);

    const result = await authController.login("user@example.com", "correct_password");

    expect(result).toEqual({ ok: true });
    expect(mockLogin).toHaveBeenCalledWith("user@example.com", "correct_password");
  });

  it("devuelve error con credenciales incorrectas", async () => {
    mockLogin.mockRejectedValue(new Error("Invalid credentials"));

    const result = await authController.login("bad@example.com", "wrong");

    expect(result).toEqual({ ok: false, message: "Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo." });
  });
});
