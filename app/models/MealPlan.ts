// ─── MealPlan Model ───────────────────────────────────────────────────────────
//
// One "slot" = one meal time on one day.
// The full weekly plan = 21 slots (7 days × 3 meal times).
// We store them flat in a single JSON string in Appwrite to keep things simple.
//
// Appwrite collection: meal_plans
//   $id       → userId  (document ID equals auth user ID — O(1) lookup)
//   userId    → String
//   slots     → String  (JSON-serialised MealSlot[])
//   weekStart → String  (ISO date of the Monday of the current week, e.g. "2025-04-21")

export type MealTime = "desayuno" | "almuerzo" | "cena";

export const MEAL_TIMES: MealTime[] = ["desayuno", "almuerzo", "cena"];

export const MEAL_TIME_LABELS: Record<MealTime, string> = {
  desayuno: "Desayuno",
  almuerzo: "Almuerzo",
  cena:     "Cena",
};

export const MEAL_TIME_ICONS: Record<MealTime, string> = {
  desayuno: "🌅",
  almuerzo: "☀️",
  cena:     "🌙",
};

export const DAY_NAMES = [
  "Lunes", "Martes", "Miércoles", "Jueves",
  "Viernes", "Sábado", "Domingo",
] as const;

/** A single recipe assigned to a slot. */
export interface MealSlot {
  dayIndex:  number;   // 0 = Monday … 6 = Sunday
  mealTime:  MealTime;
  recipeId:  number | string;  // Spoonacular ID or user recipe doc ID
  title:     string;
  image:     string;
  source?:   "spoonacular" | "user";
}

/** Full weekly plan document (matches Appwrite document shape). */
export interface MealPlanDocument {
  $id:       string;
  userId:    string;
  slots:     string;    // JSON-serialised MealSlot[]
  weekStart: string;    // ISO date string
}

/** Parsed / in-memory plan used by components. */
export interface MealPlan {
  userId:    string;
  weekStart: string;
  slots:     MealSlot[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Return the ISO date string (YYYY-MM-DD) of the most recent Monday. */
export function getCurrentWeekStart(): string {
  const d    = new Date();
  const day  = d.getDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day; // shift to Monday
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

/** Parse the JSON `slots` field; returns [] on error. */
export function parseSlots(raw: string): MealSlot[] {
  try { return JSON.parse(raw) as MealSlot[]; }
  catch { return []; }
}

/** Find a slot, if any, for a given day + meal time. */
export function findSlot(
  slots: MealSlot[],
  dayIndex: number,
  mealTime: MealTime
): MealSlot | undefined {
  return slots.find((s) => s.dayIndex === dayIndex && s.mealTime === mealTime);
}

/** Replace or insert a slot; returns a new array. */
export function setSlot(slots: MealSlot[], slot: MealSlot): MealSlot[] {
  const filtered = slots.filter(
    (s) => !(s.dayIndex === slot.dayIndex && s.mealTime === slot.mealTime)
  );
  return [...filtered, slot];
}

/** Remove a slot; returns a new array. */
export function removeSlot(
  slots: MealSlot[],
  dayIndex: number,
  mealTime: MealTime
): MealSlot[] {
  return slots.filter(
    (s) => !(s.dayIndex === dayIndex && s.mealTime === mealTime)
  );
}
