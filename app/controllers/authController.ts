// ─── Auth Controller ─────────────────────────────────────────────────────────
// Business logic layer between the UI and the auth repository.
// Returns typed result objects so components never catch raw Appwrite errors.

import { authRepository } from "@/app/repositories/authRepository";
import { userRepository  } from "@/app/repositories/userRepository";
import { fromAppwriteUser } from "@/app/models/User";
import type { User } from "@/app/models/User";

export type AuthResult =
  | { ok: true; user?: User }
  | { ok: false; message: string };

export const authController = {
  async register(
    name: string,
    email: string,
    password: string
  ): Promise<AuthResult> {
    // ── Client-side validation ────────────────────────────────────────────────
    if (!name.trim()) {
      return { ok: false, message: "El nombre es obligatorio." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, message: "El correo no tiene un formato válido." };
    }
    if (password.length < 8) {
      return {
        ok: false,
        message: "La contraseña debe tener al menos 8 caracteres.",
      };
    }

    try {
      // ── Step 1: create account + open session ─────────────────────────────
      // authRepository.register() now returns { $id } directly from
      // account.create(), so we don't need a second account.get() call.
      const { $id: userId } = await authRepository.register(
        name.trim(),
        email.trim(),
        password
      );

      // ── Step 2: create the user document in the DB ────────────────────────
      // This only runs if Step 1 succeeded, so the document is always in sync
      // with the auth account.
      await userRepository.create(userId, []);

      return { ok: true };
    } catch (err: unknown) {
      const msg = (err as { message?: string }).message ?? "";

      // Appwrite 409 = email already taken
      if (msg.toLowerCase().includes("already") || msg.includes("409")) {
        return {
          ok: false,
          message: "Ya existe una cuenta con ese correo. Inicia sesión.",
        };
      }

      console.error("[authController] register:", err);
      return {
        ok: false,
        message: "No se pudo crear la cuenta. Intenta de nuevo.",
      };
    }
  },

  async login(email: string, password: string): Promise<AuthResult> {
    if (!email.trim() || !password) {
      return { ok: false, message: "Ingresa tu correo y contraseña." };
    }

    try {
      await authRepository.login(email.trim(), password);
      return { ok: true };
    } catch {
      return {
        ok: false,
        message:
          "Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.",
      };
    }
  },

  async getCurrentUser(): Promise<User | null> {
    const raw = await authRepository.getCurrentUser();
    if (!raw) return null;
    return fromAppwriteUser(raw);
  },

  async logout(): Promise<void> {
    await authRepository.logout();
  },
};
