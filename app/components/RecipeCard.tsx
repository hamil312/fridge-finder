"use client";

import type { Recipe }    from "@/app/models/Recipe";
import type { MealSlot }  from "@/app/models/MealPlan";

interface RecipeCardProps {
  recipe:           Recipe;
  isFavorite:       boolean;
  isLoggedIn:       boolean;
  index:            number;
  occupiedSlots:    MealSlot[];       // for the AddToMealPlan modal
  onViewDetail:     (recipe: Recipe) => void;
  onToggleFavorite: (recipe: Recipe) => void;
  onAddToMealPlan:  (recipe: Recipe) => void;
}

export default function RecipeCard({
  recipe,
  isFavorite,
  isLoggedIn,
  index,
  onViewDetail,
  onToggleFavorite,
  onAddToMealPlan,
}: RecipeCardProps) {
  const total    = recipe.usedIngredientCount + recipe.missedIngredientCount;
  const matchPct = total > 0
    ? Math.round((recipe.usedIngredientCount / total) * 100)
    : 0;

  return (
    <article
      className="recipe-card"
      role="listitem"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* ── Image ── */}
      <div className="card-image-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="card-image" src={recipe.image} alt={recipe.title} loading="lazy" />

        <div className="card-match-badge">
          {recipe.usedIngredientCount}/{total} ingredientes
        </div>

        <button
          className={`card-fav-btn${isFavorite ? " saved" : ""}`}
          onClick={(e) => { e.stopPropagation(); onToggleFavorite(recipe); }}
          aria-label={isFavorite ? "Quitar de favoritas" : "Guardar en favoritas"}
          type="button"
        >
          {isFavorite ? "❤️" : "🤍"}
        </button>
      </div>

      {/* ── Body ── */}
      <div className="card-body">
        <h3 className="card-title">{recipe.title}</h3>

        <div className="card-meta">
          <span>⏱ {recipe.readyInMinutes > 0 ? `${recipe.readyInMinutes} min` : "—"}</span>
          <span>🍽 {recipe.servings} porción{recipe.servings !== 1 ? "es" : ""}</span>
        </div>

        <div className="match-bar-wrap" title={`${matchPct}% de coincidencia`}>
          <div className="match-bar" style={{ width: `${matchPct}%` }} />
        </div>

        {/* ── Nutrition row ── */}
        {recipe.nutrition && (
          <div className="card-nutrition">
            <span>🔥 {recipe.nutrition.calories}</span>
            <span>💪 {recipe.nutrition.protein}</span>
            <span>🍚 {recipe.nutrition.carbs}</span>
            <span>🧈 {recipe.nutrition.fat}</span>
          </div>
        )}

        {/* Two action buttons */}
        <div className="card-actions">
          <button
            className="view-btn"
            onClick={() => onViewDetail(recipe)}
            type="button"
          >
            Ver receta
          </button>

          {isLoggedIn && (
            <button
              className="card-plan-btn"
              onClick={() => onAddToMealPlan(recipe)}
              type="button"
              title="Añadir al horario de comidas"
            >
              🗓️
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
