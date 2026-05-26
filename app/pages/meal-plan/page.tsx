"use client";

// ─── Meal Plan Page ───────────────────────────────────────────────────────────
// Weekly grid: 7 columns (days) × 3 rows (meal times).
// Each cell shows the assigned recipe or an empty "+" placeholder.
// Removing a recipe empties the cell in real time.

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import { authController }     from "@/app/controllers/authController";
import { mealPlanController } from "@/app/controllers/mealPlanController";
import {
  DAY_NAMES, MEAL_TIMES,
  MEAL_TIME_LABELS, MEAL_TIME_ICONS,
  findSlot,
} from "@/app/models/MealPlan";
import type { MealPlan, MealSlot, MealTime } from "@/app/models/MealPlan";

export default function MealPlanPage() {
  const router = useRouter();

  const [userId,   setUserId]   = useState<string | null>(null);
  const [plan,     setPlan]     = useState<MealPlan | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [removing, setRemoving] = useState<string>("");  // "dayIndex-mealTime" key

  // ── Auth guard + load plan ────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      if (!user) { router.replace("/pages/login"); return; }
      setUserId(user.$id);
      const loaded = await mealPlanController.getPlan(user.$id);
      setPlan(loaded);
      setLoading(false);
    })();
  }, [router]);

  // ── Remove a slot ─────────────────────────────────────────────────────────
  const handleRemove = useCallback(
    async (dayIndex: number, mealTime: MealTime) => {
      if (!userId || !plan) return;
      const key = `${dayIndex}-${mealTime}`;
      setRemoving(key);

      // Optimistic update
      setPlan((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          slots: prev.slots.filter(
            (s) => !(s.dayIndex === dayIndex && s.mealTime === mealTime)
          ),
        };
      });

      await mealPlanController.removeSlot(userId, dayIndex, mealTime);
      setRemoving("");
    },
    [userId, plan]
  );

  // ── Render ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <>
        <Header />
        <div className="page-loading">
          <span className="spinner" style={{ width: 32, height: 32, borderTopColor: "var(--color-primary)", borderColor: "var(--color-border)" }} />
        </div>
      </>
    );
  }

  const slots = plan?.slots ?? [];
  const hasAnySlot = slots.length > 0;

  // Build display label for the week
  const weekLabel = (() => {
    if (!plan?.weekStart) return "";
    const d = new Date(plan.weekStart + "T00:00:00");
    const end = new Date(d);
    end.setDate(end.getDate() + 6);
    const fmt = (dt: Date) =>
      dt.toLocaleDateString("es-CO", { day: "numeric", month: "short" });
    return `Semana del ${fmt(d)} al ${fmt(end)}`;
  })();

  return (
    <>
      <Header />

      <main className="mealplan-main">
        {/* ── Page header ── */}
        <div className="page-header">
          <div>
            <h1 className="page-title">Horario de comidas 🗓️</h1>
            <p className="page-subtitle">{weekLabel}</p>
          </div>
          <p className="mealplan-hint">
            Añade recetas desde{" "}
            <a href="/pages/search" className="mealplan-hint-link">Buscar</a>
            {" "}o{" "}
            <a href="/pages/favorites" className="mealplan-hint-link">Favoritas</a>
          </p>
        </div>

        {/* ── Empty state ── */}
        {!hasAnySlot && (
          <section className="empty-state" style={{ marginTop: "2rem" }}>
            <div className="empty-inner">
              <span className="empty-icon">🗓️</span>
              <h2 className="empty-title">Tu horario está vacío</h2>
              <p className="empty-msg">
                Busca recetas y usa el botón{" "}
                <strong>"Añadir al horario"</strong> para organizar tus comidas
                de la semana.
              </p>
              <div style={{ marginTop: "1.5rem", display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
                <a href="/pages/search"    className="cta-primary">Buscar recetas →</a>
                <a href="/pages/favorites" className="cta-secondary">Mis favoritas</a>
              </div>
            </div>
          </section>
        )}

        {/* ── Weekly grid ── */}
        {hasAnySlot && (
          <div className="mealplan-grid-wrap">
            <table className="mealplan-table">
              <thead>
                <tr>
                  <th className="mealplan-th mealplan-th-meal"></th>
                  {DAY_NAMES.map((day) => (
                    <th key={day} className="mealplan-th">{day}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MEAL_TIMES.map((mt) => (
                  <tr key={mt}>
                    {/* Meal-time label */}
                    <td className="mealplan-meal-label">
                      <span className="mealplan-meal-icon">{MEAL_TIME_ICONS[mt]}</span>
                      <span>{MEAL_TIME_LABELS[mt]}</span>
                    </td>

                    {/* One cell per day */}
                    {DAY_NAMES.map((_, dayIndex) => {
                      const slot = findSlot(slots, dayIndex, mt);
                      const key  = `${dayIndex}-${mt}`;
                      return (
                        <td key={dayIndex} className="mealplan-cell">
                          {slot ? (
                            <div className="mealplan-card">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                className="mealplan-card-img"
                                src={slot.image}
                                alt={slot.title}
                                loading="lazy"
                              />
                              <p className="mealplan-card-title">{slot.title}</p>
                              <button
                                className="mealplan-remove-btn"
                                onClick={() => handleRemove(dayIndex, mt)}
                                disabled={removing === key}
                                aria-label={`Quitar ${slot.title} del horario`}
                                type="button"
                              >
                                {removing === key
                                  ? <span className="spinner" style={{ width: 12, height: 12, borderTopColor: "var(--color-primary)", borderColor: "var(--color-border)" }} />
                                  : "✕"}
                              </button>
                            </div>
                          ) : (
                            <div className="mealplan-empty-cell">
                              <a
                                href="/pages/search"
                                className="mealplan-add-link"
                                title="Buscar receta para este horario"
                              >
                                +
                              </a>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Mobile card view (visible only on small screens) ── */}
        {hasAnySlot && (
          <div className="mealplan-mobile">
            {DAY_NAMES.map((day, dayIndex) => {
              const daySlots = MEAL_TIMES.map((mt) => ({
                mt,
                slot: findSlot(slots, dayIndex, mt),
              })).filter(({ slot }) => slot);

              if (daySlots.length === 0) return null;

              return (
                <div key={day} className="mealplan-mobile-day">
                  <h3 className="mealplan-mobile-day-title">{day}</h3>
                  {daySlots.map(({ mt, slot }) => (
                    <div key={mt} className="mealplan-mobile-slot">
                      <span className="mealplan-mobile-meal-label">
                        {MEAL_TIME_ICONS[mt]} {MEAL_TIME_LABELS[mt]}
                      </span>
                      <div className="mealplan-mobile-card">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          className="mealplan-mobile-img"
                          src={slot!.image}
                          alt={slot!.title}
                          loading="lazy"
                        />
                        <span className="mealplan-mobile-title">{slot!.title}</span>
                        <button
                          className="mealplan-remove-btn"
                          onClick={() => handleRemove(dayIndex, mt)}
                          disabled={removing === `${dayIndex}-${mt}`}
                          type="button"
                          aria-label="Quitar"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
