// ─── Profile Controller ───────────────────────────────────────────────────────

import { profileRepository } from "@/app/repositories/profileRepository";
import { authRepository }    from "@/app/repositories/authRepository";

export type ProfileResult =
  | { ok: true;  message?: string }
  | { ok: false; message: string };

export type AvatarResult =
  | { ok: true;  url: string; fileId: string }
  | { ok: false; message: string };

const MAX_AVATAR_MB  = 5;
const ALLOWED_TYPES  = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export const profileController = {
  // ── Name ──────────────────────────────────────────────────────────────────
  async updateName(name: string): Promise<ProfileResult> {
    const trimmed = name.trim();
    if (!trimmed) return { ok: false, message: "El nombre no puede estar vacío." };
    if (trimmed.length < 2) return { ok: false, message: "El nombre debe tener al menos 2 caracteres." };

    try {
      await profileRepository.updateName(trimmed);
      return { ok: true, message: "Nombre actualizado correctamente." };
    } catch {
      return { ok: false, message: "No se pudo actualizar el nombre. Intenta de nuevo." };
    }
  },

  // ── Password ──────────────────────────────────────────────────────────────
  async updatePassword(
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<ProfileResult> {
    if (!currentPassword)
      return { ok: false, message: "Ingresa tu contraseña actual." };
    if (newPassword.length < 8)
      return { ok: false, message: "La nueva contraseña debe tener al menos 8 caracteres." };
    if (newPassword !== confirmPassword)
      return { ok: false, message: "Las contraseñas nuevas no coinciden." };
    if (currentPassword === newPassword)
      return { ok: false, message: "La nueva contraseña debe ser diferente a la actual." };

    try {
      await profileRepository.updatePassword(currentPassword, newPassword);
      return { ok: true, message: "Contraseña actualizada correctamente." };
    } catch (err: unknown) {
      const msg = (err as { message?: string }).message ?? "";
      // Appwrite returns 401 when the current password is wrong
      if (msg.includes("401") || msg.toLowerCase().includes("invalid")) {
        return { ok: false, message: "La contraseña actual es incorrecta." };
      }
      return { ok: false, message: "No se pudo actualizar la contraseña. Intenta de nuevo." };
    }
  },

  // ── Avatar ────────────────────────────────────────────────────────────────
  async uploadAvatar(
    file: File,
    oldFileId: string | null,
    existingPrefs: Record<string, unknown>
  ): Promise<AvatarResult> {
    // Validate file type and size
    if (!ALLOWED_TYPES.includes(file.type)) {
      return { ok: false, message: "Formato no válido. Usa JPG, PNG, WebP o GIF." };
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      return { ok: false, message: `La imagen no puede superar ${MAX_AVATAR_MB} MB.` };
    }

    try {
      const { fileId, url } = await profileRepository.uploadAvatar(file, oldFileId);
      await profileRepository.saveAvatarFileId(fileId, existingPrefs);
      return { ok: true, url, fileId };
    } catch {
      return { ok: false, message: "No se pudo subir la foto. Intenta de nuevo." };
    }
  },

  /** Resolve the avatar URL from prefs on page load. Returns null if none. */
  getAvatarUrl(fileId: string | null | undefined): string | null {
    if (!fileId) return null;
    try { return profileRepository.getAvatarUrl(fileId); }
    catch { return null; }
  },
};
