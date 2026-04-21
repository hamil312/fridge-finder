// ─── usePantryCheck hook ──────────────────────────────────────────────────────
// Checks whether the logged-in user's pantry is stale (≥ 7 days old).
// Returns a boolean that pages use to decide whether to show the modal.
//
// Usage:
//   const showWeeklyModal = usePantryCheck(userId);   // null while loading
//
// The hook returns:
//   null    → check not completed yet (userId unknown or Appwrite call in flight)
//   true    → pantry IS stale → show the weekly update modal
//   false   → pantry is fresh → do nothing

import { useState, useEffect } from "react";
import { userController }      from "@/app/controllers/userController";

export function usePantryCheck(userId: string | null): boolean | null {
  const [isStale, setIsStale] = useState<boolean | null>(null);

  useEffect(() => {
    if (!userId) return; // not logged in — nothing to check

    userController.isPantryStale(userId).then((stale) => {
      setIsStale(stale);
    });
  }, [userId]);

  return isStale;
}
