"use client";

import type { Recipe } from "@/app/models/Recipe";

interface RecipeCardProps {
  recipe: Recipe;
  isFavorite: boolean;
  isLoggedIn: boolean;
  index: number;           // for stagger animation
  onViewDetail: (recipe: Recipe) => void;
  onToggleFavorite: (recipe: Recipe) => void;
}

export default function RecipeCard({
  recipe,
  isFavorite,
  isLoggedIn,
  index,
  onViewDetail,
  onToggleFavorite,
}: RecipeCardProps) {
  const total = recipe.usedIngredientCount + recipe.missedIngredientCount;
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
        <img
          className="card-image"
          src={recipe.image}
          alt={recipe.title}
          loading="lazy"
        />

        {/* Match badge */}
        <div className="card-match-badge">
          {recipe.usedIngredientCount}/{total} ingredientes
        </div>

        {/* Favorite button */}
        <button
          className={`card-fav-btn${isFavorite ? " saved" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(recipe);
          }}
          aria-label={isFavorite ? "Quitar de favoritas" : "Guardar en favoritas"}
          title={
            !isLoggedIn
              ? "Inicia sesión para guardar"
              : isFavorite
              ? "Quitar de favoritas"
              : "Guardar en favoritas"
          }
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

        {/* Match bar */}
        <div className="match-bar-wrap" title={`${matchPct}% de coincidencia`}>
          <div className="match-bar" style={{ width: `${matchPct}%` }} />
        </div>

        <button
          className="view-btn"
          onClick={() => onViewDetail(recipe)}
          type="button"
        >
          Ver receta →
        </button>
      </div>
    </article>
  );
}
