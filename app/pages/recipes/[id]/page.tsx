"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import Header from "@/app/components/Header";
import LoginNudge from "@/app/components/LoginNudge";
import AddToMealPlanModal from "@/app/components/AddToMealPlanModal";
import { authController } from "@/app/controllers/authController";
import { userRecipeController } from "@/app/controllers/userRecipeController";
import { userRecipeFavouriteController } from "@/app/controllers/userRecipeFavouriteController";
import { mealPlanController } from "@/app/controllers/mealPlanController";
import type { UserRecipe } from "@/app/models/UserRecipe";
import type { MealPlan, MealTime } from "@/app/models/MealPlan";

export default function RecipeDetailPage() {
  const router = useRouter();
  const params = useParams();
  const recipeId = params?.id as string;

  const [userId, setUserId] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [recipe, setRecipe] = useState<UserRecipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavourite, setIsFavourite] = useState(false);
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [showNudge, setShowNudge] = useState(false);
  const [mealPlanTarget, setMealPlanTarget] = useState<UserRecipe | null>(null);

  useEffect(() => {
    if (!recipeId) return;
    (async () => {
      const user = await authController.getCurrentUser();
      if (user) {
        setIsLoggedIn(true);
        setUserId(user.$id);
        const [result, isFav, loadedPlan] = await Promise.all([
          userRecipeController.getById(recipeId),
          userRecipeFavouriteController.isFavourite(user.$id, recipeId),
          mealPlanController.getPlan(user.$id),
        ]);
        if (result.ok) setRecipe(result.recipe);
        setIsFavourite(isFav);
        setPlan(loadedPlan);
      } else {
        const result = await userRecipeController.getById(recipeId);
        if (result.ok) setRecipe(result.recipe);
      }
      setLoading(false);
    })();
  }, [recipeId]);

  const isOwner = userId !== null && recipe?.userId === userId;

  const handleToggleFavourite = async () => {
    if (!isLoggedIn || !userId || !recipe) { setShowNudge(true); return; }
    const prev = isFavourite;
    setIsFavourite(!prev);
    const result = await userRecipeFavouriteController.toggle(userId, recipe.$id, recipe.name, recipe.image);
    if (!result.ok) setIsFavourite(prev);
  };

  const handleDelete = async () => {
    if (!userId || !recipe) return;
    if (!window.confirm("¿Eliminar esta receta? Esta acción no se puede deshacer.")) return;
    const result = await userRecipeController.delete(recipe.$id, userId);
    if (result.ok) router.push("/pages/my-recipes");
  };

  const handleConfirmMealPlan = async (dayIndex: number, mealTime: MealTime) => {
    if (!userId || !mealPlanTarget) return;
    const result = await mealPlanController.setSlot(userId, {
      dayIndex, mealTime,
      recipeId: mealPlanTarget.$id,
      title: mealPlanTarget.name,
      image: mealPlanTarget.image,
    });
    if (result.ok) setPlan(result.plan);
    setMealPlanTarget(null);
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="page-loading"><span className="spinner" /></div>
      </>
    );
  }

  if (!recipe) {
    return (
      <>
        <Header />
        <main className="search-main">
          <div className="empty-state" style={{ marginTop: "3rem" }}>
            <span className="empty-icon">😕</span>
            <h2 className="empty-title">Receta no encontrada</h2>
            <p className="empty-msg">La receta que buscas no existe o fue eliminada.</p>
            <div style={{ marginTop: "1.5rem" }}>
              <Link href="/pages/community-recipes" className="cta-primary">Ver recetas de la comunidad →</Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="search-main">
        <div className="page-header">
          <Link href="/pages/community-recipes" className="nav-btn-ghost" style={{ alignSelf: "flex-start" }}>
            ← Comunidad
          </Link>
        </div>

        <div className="recipe-detail">
          <div className="recipe-detail-image-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="recipe-detail-image"
              src={recipe.image || "/placeholder.svg"}
              alt={recipe.name}
            />
          </div>

          <div className="recipe-detail-body">
            <h1 className="recipe-detail-title">{recipe.name}</h1>

            <div className="recipe-detail-meta">
              <span>⏱ {recipe.time > 0 ? `${recipe.time} minutos` : "—"}</span>
              <span>🍽 {recipe.servings} porción{recipe.servings !== 1 ? "es" : ""}</span>
              {recipe.isPublic && <span className="recipe-detail-badge">🌍 Pública</span>}
            </div>

            {isOwner && (
              <div className="recipe-detail-owner-actions">
                <Link href={`/pages/my-recipes/form?edit=${recipe.$id}`} className="cta-secondary" style={{ fontSize: "0.85rem", padding: "0.5rem 1.2rem" }}>
                  ✏️ Editar
                </Link>
                <button onClick={handleDelete} className="cta-secondary" style={{ fontSize: "0.85rem", padding: "0.5rem 1.2rem", color: "var(--color-primary)", borderColor: "var(--color-primary)" }} type="button">
                  🗑️ Eliminar
                </button>
              </div>
            )}

            <section>
              <h2 className="recipe-detail-section-title">Ingredientes</h2>
              <ul className="recipe-detail-ingredients">
                {recipe.ingredients.map((ing, i) => (
                  <li key={i}>{ing}</li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="recipe-detail-section-title">Preparación</h2>
              <ol className="recipe-detail-steps">
                {recipe.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </section>

            {isLoggedIn && !isOwner && (
              <div className="recipe-detail-actions">
                <button
                  className={`modal-fav-action${isFavourite ? " saved" : ""}`}
                  onClick={handleToggleFavourite}
                  type="button"
                >
                  <span>{isFavourite ? "❤️" : "🤍"}</span>
                  <span>{isFavourite ? "Guardada en favoritas" : "Guardar en favoritas"}</span>
                </button>

                <button
                  className="cta-primary"
                  onClick={() => setMealPlanTarget(recipe)}
                  type="button"
                  style={{ textAlign: "center" }}
                >
                  🗓️ Añadir al horario
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {showNudge && <LoginNudge onClose={() => setShowNudge(false)} />}
      {mealPlanTarget && (
        <AddToMealPlanModal
          recipe={{ id: mealPlanTarget.$id, title: mealPlanTarget.name, image: mealPlanTarget.image }}
          occupiedSlots={plan?.slots ?? []}
          onConfirm={handleConfirmMealPlan}
          onClose={() => setMealPlanTarget(null)}
        />
      )}
    </>
  );
}
