// ─── Auth Repository ─────────────────────────────────────────────────────────
// Thin layer that wraps all Appwrite account calls.
// Controllers call this; never call Appwrite directly from components.

import { account } from "@/lib/appwrite";
import { ID }      from "appwrite";
import type { AppwriteUser } from "@/app/models/User";

export const authRepository = {
  /**
   * Create a new account and open a session.
   *
   * WHY the extra steps:
   *   - account.create() returns the new user's $id but does NOT open a session.
   *   - If a stale session exists from a previous attempt, createEmailPasswordSession
   *     returns 401. We delete it first, then create the new session.
   *   - We return the $id so the controller can create the DB document
   *     WITHOUT needing to call account.get() again.
   */
  async register(
    name: string,
    email: string,
    password: string
  ): Promise<{ $id: string }> {
    // 1. Create the auth account — returns the user object with $id
    const newUser = await account.create(ID.unique(), email, password, name);

    // 2. Clear any stale session that could cause a 401 on the next step
    try {
      await account.deleteSession("current");
    } catch {
      // No active session — that's fine, continue
    }

    // 3. Open a fresh session with the new credentials
    await account.createEmailPasswordSession(email, password);

    return { $id: newUser.$id };
  },

  /** Open an email/password session */
  async login(email: string, password: string): Promise<void> {
    await account.createEmailPasswordSession(email, password);
  },

  /** Fetch the currently authenticated user — returns null if not logged in */
  async getCurrentUser(): Promise<AppwriteUser | null> {
    try {
      const user = await account.get();
      return user as unknown as AppwriteUser;
    } catch {
      return null;
    }
  },

  /** Destroy the active session */
  async logout(): Promise<void> {
    await account.deleteSession("current");
  },

  /** Persist arbitrary key-value pairs to the user's preferences */
  async updatePrefs(prefs: Record<string, unknown>): Promise<void> {
    await account.updatePrefs(prefs);
  },
};
