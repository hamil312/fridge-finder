"use client";

// ─── AddToMealPlanModal ───────────────────────────────────────────────────────
// Shown when the user clicks "Añadir al horario" on a recipe card or modal.
// Lets the user pick which day + meal time to assign the recipe to.

import { useState } from "react";
import {
  DAY_NAMES, MEAL_TIMES,
  MEAL_TIME_LABELS, MEAL_TIME_ICONS,
} from "@/app/models/MealPlan";
import type { MealTime, MealSlot } from "@/app/models/MealPlan";

interface AddToMealPlanModalProps {
  recipe: { id: number | string; title: string; image: string };
  /** Slots already occupied so the UI can show which are taken */
  occupiedSlots: MealSlot[];
  onConfirm: (dayIndex: number, mealTime: MealTime) => void;
  onClose:   () => void;
}

export default function AddToMealPlanModal({
  recipe,
  occupiedSlots,
  onConfirm,
  onClose,
}: AddToMealPlanModalProps) {
  const [selectedDay,  setSelectedDay]  = useState<number | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<MealTime | null>(null);

  function isOccupied(dayIndex: number, mealTime: MealTime): boolean {
    return occupiedSlots.some(
      (s) => s.dayIndex === dayIndex && s.mealTime === mealTime
    );
  }

  function handleConfirm() {
    if (selectedDay === null || selectedMeal === null) return;
    onConfirm(selectedDay, selectedMeal);
  }

  const canConfirm = selectedDay !== null && selectedMeal !== null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="atp-modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="atp-modal">
        {/* Header */}
        <div className="atp-header">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="atp-thumb" src={recipe.image} alt={recipe.title} />
          <div>
            <p className="atp-eyebrow">Añadir al horario</p>
            <h2 className="atp-title" id="atp-modal-title">{recipe.title}</h2>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Cerrar" type="button">✕</button>
        </div>

        {/* Step 1 — Pick day */}
        <div className="atp-section">
          <p className="atp-section-label">1. Elige el día</p>
          <div className="atp-day-grid">
            {DAY_NAMES.map((day, i) => (
              <button
                key={day}
                className={`atp-day-btn${selectedDay === i ? " selected" : ""}`}
                onClick={() => setSelectedDay(i)}
                type="button"
              >
                {day.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2 — Pick meal time */}
        <div className="atp-section">
          <p className="atp-section-label">2. Elige el tiempo de comida</p>
          <div className="atp-meal-grid">
            {MEAL_TIMES.map((mt) => {
              const occupied = selectedDay !== null && isOccupied(selectedDay, mt);
              return (
                <button
                  key={mt}
                  className={`atp-meal-btn${selectedMeal === mt ? " selected" : ""}${occupied ? " occupied" : ""}`}
                  onClick={() => setSelectedMeal(mt)}
                  type="button"
                  title={occupied ? "Ya hay una receta en este horario" : ""}
                >
                  <span className="atp-meal-icon">{MEAL_TIME_ICONS[mt]}</span>
                  <span>{MEAL_TIME_LABELS[mt]}</span>
                  {occupied && <span className="atp-occupied-badge">Ocupado</span>}
                </button>
              );
            })}
          </div>
          {selectedDay !== null && selectedMeal !== null && isOccupied(selectedDay, selectedMeal) && (
            <p className="atp-warning">
              ⚠️ Ese horario ya tiene una receta asignada. Al confirmar la reemplazarás.
            </p>
          )}
        </div>

        {/* Confirm */}
        <button
          className="form-btn"
          onClick={handleConfirm}
          disabled={!canConfirm}
          type="button"
          style={{ marginTop: "0.25rem" }}
        >
          Añadir al horario →
        </button>
      </div>
    </div>
  );
}
