"use client";

import type { UserRecipe } from "@/app/models/UserRecipe";

interface UserRecipeCardProps {
  recipe: UserRecipe;
  index: number;
  isOwner: boolean;
  onViewDetail: (recipe: UserRecipe) => void;
  onEdit?: (recipe: UserRecipe) => void;
  onDelete?: (recipe: UserRecipe) => void;
}

export default function UserRecipeCard({
  recipe, index, isOwner, onViewDetail, onEdit, onDelete,
}: UserRecipeCardProps) {
  return (
    <article
      className="recipe-card"
      role="listitem"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="card-image-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="card-image"
          src={recipe.image || "/placeholder.svg"}
          alt={recipe.name}
          loading="lazy"
        />
      </div>

      <div className="card-body">
        <h3 className="card-title">{recipe.name}</h3>

        <div className="card-meta">
          <span>⏱ {recipe.time > 0 ? `${recipe.time} min` : "—"}</span>
          <span>🍽 {recipe.servings} porción{recipe.servings !== 1 ? "es" : ""}</span>
        </div>

        <p className="card-ingredients-count">
          🥘 {recipe.ingredients.length} ingrediente{recipe.ingredients.length !== 1 ? "s" : ""}
        </p>

        <div className="card-actions">
          <button
            className="view-btn"
            onClick={() => onViewDetail(recipe)}
            type="button"
          >
            Ver receta
          </button>

          {isOwner && onEdit && (
            <button
              className="card-edit-btn"
              onClick={() => onEdit(recipe)}
              type="button"
              title="Editar receta"
            >
              ✏️
            </button>
          )}
          {isOwner && onDelete && (
            <button
              className="card-del-btn"
              onClick={() => onDelete(recipe)}
              type="button"
              title="Eliminar receta"
            >
              🗑️
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
