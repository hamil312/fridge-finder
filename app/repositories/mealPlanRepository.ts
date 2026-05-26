// ─── MealPlan Repository ──────────────────────────────────────────────────────
// All Appwrite calls for the meal_plans collection.
//
// One document per user — documentId === userId for O(1) lookup.
//
// ⚠️  Before using: create a "meal_plans" collection in Appwrite Console with:
//   - userId    : String, required
//   - slots     : String, required, default ""
//   - weekStart : String, required, default ""

import { databases }              from "@/lib/appwrite";
import { Permission, Role }        from "appwrite";
import type { MealPlanDocument }   from "@/app/models/MealPlan";

const DB_ID       = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!;
const PLANS_COL   = process.env.NEXT_PUBLIC_APPWRITE_MEAL_PLANS_COLLECTION_ID!;

export const mealPlanRepository = {
  /** Fetch the meal plan document for a user. Returns null if not yet created. */
  async getByUserId(userId: string): Promise<MealPlanDocument | null> {
    try {
      const doc = await databases.getDocument(DB_ID, PLANS_COL, userId);
      return doc as unknown as MealPlanDocument;
    } catch {
      return null; // 404 = no plan yet
    }
  },

  /** Create the initial meal plan document (called the first time). */
  async create(
    userId:    string,
    slots:     string,
    weekStart: string
  ): Promise<MealPlanDocument> {
    const doc = await databases.createDocument(
      DB_ID,
      PLANS_COL,
      userId,           // documentId === userId
      { userId, slots, weekStart },
      [
        Permission.read(Role.user(userId)),
        Permission.update(Role.user(userId)),
        Permission.delete(Role.user(userId)),
      ]
    );
    return doc as unknown as MealPlanDocument;
  },

  /** Update slots and/or weekStart on an existing document. */
  async update(
    userId:    string,
    slots:     string,
    weekStart: string
  ): Promise<MealPlanDocument> {
    const doc = await databases.updateDocument(
      DB_ID,
      PLANS_COL,
      userId,
      { slots, weekStart }
    );
    return doc as unknown as MealPlanDocument;
  },

  /** Upsert — create if missing, update otherwise. */
  async upsert(
    userId:    string,
    slots:     string,
    weekStart: string
  ): Promise<MealPlanDocument> {
    const existing = await this.getByUserId(userId);
    return existing
      ? this.update(userId, slots, weekStart)
      : this.create(userId, slots, weekStart);
  },
};
