"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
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

export default function CommunityRecipesPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [recipes, setRecipes] = useState<UserRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [favouriteDocIds, setFavouriteDocIds] = useState<Set<string>>(new Set());
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [mealPlanTarget, setMealPlanTarget] = useState<UserRecipe | null>(null);
  const [showNudge, setShowNudge] = useState(false);

  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      const result = await userRecipeController.getPublicRecipes();
      if (result.ok) setRecipes(result.recipes);

      if (user) {
        setIsLoggedIn(true);
        setUserId(user.$id);
        const [favIds, loadedPlan] = await Promise.all([
          userRecipeFavouriteController.getFavouriteDocIds(user.$id),
          mealPlanController.getPlan(user.$id),
        ]);
        setFavouriteDocIds(favIds);
        setPlan(loadedPlan);
      }
      setAuthLoading(false);
      setLoading(false);
    })();
  }, []);

  const handleViewDetail = useCallback((recipe: UserRecipe) => {
    router.push(`/pages/recipes/${recipe.$id}`);
  }, [router]);

  const handleToggleFavourite = useCallback(async (recipe: UserRecipe) => {
    if (!isLoggedIn || !userId) { setShowNudge(true); return; }
    const isFav = favouriteDocIds.has(recipe.$id);
    setFavouriteDocIds((p) => { const n = new Set(p); isFav ? n.delete(recipe.$id) : n.add(recipe.$id); return n; });
    const result = await userRecipeFavouriteController.toggle(userId, recipe.$id, recipe.name, recipe.image);
    if (!result.ok) {
      setFavouriteDocIds((p) => { const n = new Set(p); isFav ? n.add(recipe.$id) : n.delete(recipe.$id); return n; });
    }
  }, [isLoggedIn, userId, favouriteDocIds]);

  const handleOpenMealPlan = useCallback((recipe: UserRecipe) => {
    if (!isLoggedIn) { setShowNudge(true); return; }
    setMealPlanTarget(recipe);
  }, [isLoggedIn]);

  const handleConfirmMealPlan = useCallback(async (dayIndex: number, mealTime: MealTime) => {
    if (!userId || !mealPlanTarget) return;
    const result = await mealPlanController.setSlot(userId, {
      dayIndex,
      mealTime,
      recipeId: mealPlanTarget.$id,
      title: mealPlanTarget.name,
      image: mealPlanTarget.image,
    });
    if (result.ok) setPlan(result.plan);
    setMealPlanTarget(null);
  }, [userId, mealPlanTarget]);

  if (authLoading || loading) {
    return (
      <>
        <Header />
        <div className="page-loading"><span className="spinner" /></div>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="search-main">
        <div className="page-header">
          <div>
            <h1 className="page-title">Recetas de la comunidad 👨‍🍳</h1>
            <p className="page-subtitle">
              {recipes.length > 0
                ? `${recipes.length} receta${recipes.length !== 1 ? "s" : ""} compartida${recipes.length !== 1 ? "s" : ""} por otros usuarios`
                : "Aún no hay recetas compartidas"}
            </p>
          </div>
          <Link href="/pages/my-recipes/form" className="cta-primary" style={{ alignSelf: "center" }}>
            + Compartir receta
          </Link>
        </div>

        {recipes.length === 0 && (
          <section className="empty-state" style={{ marginTop: "2rem" }}>
            <div className="empty-inner">
              <span className="empty-icon">👨‍🍳</span>
              <h2 className="empty-title">Nadie ha compartido recetas aún</h2>
              <p className="empty-msg">
                Sé el primero en compartir tus creaciones culinarias.
              </p>
              <div style={{ marginTop: "1.5rem" }}>
                <Link href="/pages/my-recipes/form" className="cta-primary">
                  Crear receta →
                </Link>
              </div>
            </div>
          </section>
        )}

        {recipes.length > 0 && (
          <div className="recipe-grid" role="list" style={{ marginTop: "1.5rem" }}>
            {recipes.map((recipe, i) => (
              <article
                key={recipe.$id}
                className="recipe-card"
                role="listitem"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="card-image-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="card-image" src={recipe.image || "/placeholder.svg"} alt={recipe.name} loading="lazy" />
                  <button
                    className={`card-fav-btn${favouriteDocIds.has(recipe.$id) ? " saved" : ""}`}
                    onClick={(e) => { e.stopPropagation(); handleToggleFavourite(recipe); }}
                    aria-label={favouriteDocIds.has(recipe.$id) ? "Quitar de favoritas" : "Guardar en favoritas"}
                    type="button"
                  >
                    {favouriteDocIds.has(recipe.$id) ? "❤️" : "🤍"}
                  </button>
                </div>
                <div className="card-body">
                  <h3 className="card-title">{recipe.name}</h3>
                  <div className="card-meta">
                    <span>⏱ {recipe.time > 0 ? `${recipe.time} min` : "—"}</span>
                    <span>🍽 {recipe.servings} porción{recipe.servings !== 1 ? "es" : ""}</span>
                  </div>
                  <div className="card-actions">
                    <button className="view-btn" onClick={() => handleViewDetail(recipe)} type="button">
                      Ver receta
                    </button>
                    {isLoggedIn && (
                      <button
                        className="card-plan-btn"
                        onClick={() => handleOpenMealPlan(recipe)}
                        type="button"
                        title="Añadir al horario de comidas"
                      >
                        🗓️
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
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
