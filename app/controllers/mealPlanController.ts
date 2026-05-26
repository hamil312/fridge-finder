// ─── MealPlan Controller ──────────────────────────────────────────────────────

import { mealPlanRepository }              from "@/app/repositories/mealPlanRepository";
import {
  parseSlots, setSlot, removeSlot,
  getCurrentWeekStart, findSlot,
} from "@/app/models/MealPlan";
import type { MealPlan, MealSlot, MealTime } from "@/app/models/MealPlan";

export type PlanResult =
  | { ok: true;  plan: MealPlan }
  | { ok: false; message: string };

export const mealPlanController = {
  /** Load the current week's plan for a user. Creates an empty plan if none exists. */
  async getPlan(userId: string): Promise<MealPlan> {
    const weekStart = getCurrentWeekStart();
    const doc = await mealPlanRepository.getByUserId(userId);

    if (!doc) {
      return { userId, weekStart, slots: [] };
    }

    // If the stored plan is from a previous week, return empty slots
    // but keep weekStart = current so the first save resets it cleanly.
    const slots = doc.weekStart === weekStart ? parseSlots(doc.slots) : [];
    return { userId, weekStart, slots };
  },

  /** Add or replace a recipe in a specific day + meal-time slot. */
  async setSlot(
    userId:   string,
    slot:     MealSlot
  ): Promise<PlanResult> {
    try {
      const current   = await this.getPlan(userId);
      const newSlots  = setSlot(current.slots, slot);
      const weekStart = getCurrentWeekStart();

      await mealPlanRepository.upsert(
        userId,
        JSON.stringify(newSlots),
        weekStart
      );

      return { ok: true, plan: { ...current, slots: newSlots, weekStart } };
    } catch (err) {
      console.error("[mealPlanController] setSlot:", err);
      return { ok: false, message: "No se pudo guardar la receta en el horario." };
    }
  },

  /** Remove the recipe from a specific day + meal-time slot. */
  async removeSlot(
    userId:    string,
    dayIndex:  number,
    mealTime:  MealTime
  ): Promise<PlanResult> {
    try {
      const current  = await this.getPlan(userId);
      const newSlots = removeSlot(current.slots, dayIndex, mealTime);
      const weekStart = getCurrentWeekStart();

      await mealPlanRepository.upsert(
        userId,
        JSON.stringify(newSlots),
        weekStart
      );

      return { ok: true, plan: { ...current, slots: newSlots, weekStart } };
    } catch (err) {
      console.error("[mealPlanController] removeSlot:", err);
      return { ok: false, message: "No se pudo eliminar la receta del horario." };
    }
  },
};
