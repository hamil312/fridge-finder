"use client";

// US-12: Modal with full recipe detail, highlighted owned ingredients.

import { useEffect } from "react";
import type { Recipe } from "@/app/models/Recipe";

interface RecipeModalProps {
  recipe: Recipe | null;
  userIngredients: string[];   // from pantry — used to highlight owned
  isFavorite: boolean;
  isLoggedIn: boolean;
  onClose: () => void;
  onToggleFavorite: (recipe: Recipe) => void;
}

export default function RecipeModal({
  recipe,
  userIngredients,
  isFavorite,
  isLoggedIn,
  onClose,
  onToggleFavorite,
}: RecipeModalProps) {
  // ── Keyboard & scroll lock ────────────────────────────────────────────────
  useEffect(() => {
    if (!recipe) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [recipe, onClose]);

  if (!recipe) return null;

  const total = recipe.usedIngredientCount + recipe.missedIngredientCount;
  const matchPct = total > 0
    ? Math.round((recipe.usedIngredientCount / total) * 100)
    : 0;

  // Set of lowercase pantry ingredient names for O(1) lookup
  const pantrySet = new Set(userIngredients.map((i) => i.toLowerCase()));

  function userHasIngredient(name: string): boolean {
    const n = name.toLowerCase();
    return [...pantrySet].some((p) => n.includes(p) || p.includes(n));
  }

  const allIngredients = [
    ...recipe.usedIngredients,
    ...recipe.missedIngredients,
  ];

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal">
        {/* Close button */}
        <button
          className="modal-close"
          onClick={onClose}
          aria-label="Cerrar"
          type="button"
          autoFocus
        >
          ✕
        </button>

        {/* Image */}
        <div className="modal-image-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="modal-image"
            src={recipe.image}
            alt={recipe.title}
          />
          <div className="modal-badge">
            {recipe.usedIngredientCount} coincidencia{recipe.usedIngredientCount !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Body */}
        <div className="modal-body">
          <h2 className="modal-title" id="modal-title">
            {recipe.title}
          </h2>

          {/* Meta row */}
          <div className="modal-meta">
            <span>⏱ {recipe.readyInMinutes > 0 ? `${recipe.readyInMinutes} min` : "—"}</span>
            <span>🍽 {recipe.servings} porción{recipe.servings !== 1 ? "es" : ""}</span>
            {/* US-12: prominent match chip */}
            <span className="modal-match-chip">
              ✅ {recipe.usedIngredientCount} de {total} ingredientes tuyos
            </span>
          </div>

          {/* Match bar */}
          <div className="match-bar-wrap" style={{ marginBottom: "1.25rem" }}>
            <div className="match-bar" style={{ width: `${matchPct}%` }} />
          </div>

          {/* ── Nutrition ── */}
          {recipe.nutrition && (
            <div className="modal-nutrition">
              <h3 className="modal-section-title">Información nutricional</h3>
              <div className="modal-nutrition-grid">
                <div className="nutri-item"><span className="nutri-label">Calorías</span><span className="nutri-value">{recipe.nutrition.calories}</span></div>
                <div className="nutri-item"><span className="nutri-label">Proteína</span><span className="nutri-value">{recipe.nutrition.protein}</span></div>
                <div className="nutri-item"><span className="nutri-label">Carbohidratos</span><span className="nutri-value">{recipe.nutrition.carbs}</span></div>
                <div className="nutri-item"><span className="nutri-label">Grasa</span><span className="nutri-value">{recipe.nutrition.fat}</span></div>
              </div>
            </div>
          )}

          {/* Ingredients — US-12: green = owned */}
          <h3 className="modal-section-title">Ingredientes</h3>
          <ul className="modal-ingredients">
            {allIngredients.map((ing) => {
              const have = userHasIngredient(ing.name);
              return (
                <li key={`${ing.id}-${ing.name}`} className={have ? "have" : ""}>
                  {have ? "✓ " : ""}{ing.original}
                  {have && (
                    <em style={{ fontSize: "0.76rem", opacity: 0.7, marginLeft: "0.3rem" }}>
                      (lo tienes)
                    </em>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Steps */}
          {recipe.steps.length > 0 && (
            <>
              <h3 className="modal-section-title">Preparación</h3>
              <ol className="modal-steps">
                {recipe.steps.map((s) => (
                  <li key={s.number}>{s.step}</li>
                ))}
              </ol>
            </>
          )}

          {/* Favorite button */}
          <button
            className={`modal-fav-action${isFavorite ? " saved" : ""}`}
            onClick={() => onToggleFavorite(recipe)}
            type="button"
            title={!isLoggedIn ? "Inicia sesión para guardar" : ""}
          >
            <span>{isFavorite ? "❤️" : "🤍"}</span>
            <span>{isFavorite ? "Guardada en favoritas" : "Guardar en favoritas"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
