// ─── Profile Repository ───────────────────────────────────────────────────────
// Handles all profile-related Appwrite calls:
//   - account.updateName()
//   - account.updatePassword()
//   - account.updatePrefs()          (stores avatarFileId)
//   - storage.createFile()           (upload avatar)
//   - storage.deleteFile()           (replace / remove old avatar)
//   - storage.getFilePreview()       (build public URL)
//
// ⚠️  Before using: create a Storage Bucket in Appwrite Console named
//     "avatars" (or any name) and note its Bucket ID.
//     Set the bucket permission: Read for "any", Create for "users".

import { account, storage } from "@/lib/appwrite";
import { ID }               from "appwrite";

const BUCKET_ID = process.env.NEXT_PUBLIC_APPWRITE_AVATARS_BUCKET_ID!;

export const profileRepository = {
  // ── Name ──────────────────────────────────────────────────────────────────
  async updateName(name: string): Promise<void> {
    await account.updateName(name);
  },

  // ── Password ──────────────────────────────────────────────────────────────
  /**
   * Appwrite requires the current password to set a new one.
   * Throws AppwriteException with code 401 if currentPassword is wrong.
   */
  async updatePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    await account.updatePassword(newPassword, currentPassword);
  },

  // ── Avatar ────────────────────────────────────────────────────────────────
  /**
   * Upload a new avatar image.
   * 1. Delete the previous file if one exists (keeps the bucket clean).
   * 2. Upload the new file with a unique ID.
   * 3. Persist the new file ID in user prefs so we can delete it later.
   * 4. Return the preview URL.
   */
  async uploadAvatar(
    file: File,
    oldFileId: string | null
  ): Promise<{ fileId: string; url: string }> {
    // 1. Delete old avatar if present
    if (oldFileId) {
      try { await storage.deleteFile(BUCKET_ID, oldFileId); }
      catch { /* Already deleted or never existed — safe to ignore */ }
    }

    // 2. Upload new file
    const uploaded = await storage.createFile(
      BUCKET_ID,
      ID.unique(),
      file
    );

    // 3. Build direct view URL
    const url = storage.getFileView(BUCKET_ID, uploaded.$id).toString();

    return { fileId: uploaded.$id, url };
  },

  /** Build the direct view URL for an existing fileId (called on page load). */
  getAvatarUrl(fileId: string): string {
    return storage.getFileView(BUCKET_ID, fileId).toString();
  },

  /** Persist avatarFileId in user prefs (merged with existing prefs). */
  async saveAvatarFileId(
    fileId: string,
    existingPrefs: Record<string, unknown>
  ): Promise<void> {
    await account.updatePrefs({ ...existingPrefs, avatarFileId: fileId });
  },
};
