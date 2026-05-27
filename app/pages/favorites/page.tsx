"use client";

import { useState, useEffect, useCallback } from "react";
import Link         from "next/link";
import { useRouter } from "next/navigation";
import Header       from "@/app/components/Header";
import RecipeModal  from "@/app/components/RecipeModal";
import AddToMealPlanModal  from "@/app/components/AddToMealPlanModal";
import { authController }      from "@/app/controllers/authController";
import { favouriteController } from "@/app/controllers/favouriteController";
import { userController }      from "@/app/controllers/userController";
import { mealPlanController }  from "@/app/controllers/mealPlanController";
import { userRecipeFavouriteRepository } from "@/app/repositories/userRecipeFavouriteRepository";
import type { Favourite }      from "@/app/models/Favourite";
import type { Recipe }         from "@/app/models/Recipe";
import type { MealPlan, MealTime } from "@/app/models/MealPlan";
import type { UserRecipeFavourite } from "@/app/repositories/userRecipeFavouriteRepository";

type Tab = "spoonacular" | "community";

export default function FavouritesPage() {
  const router = useRouter();

  const [userId,          setUserId]          = useState<string | null>(null);
  const [userIngredients, setUserIngredients] = useState<string[]>([]);
  const [favourites,      setFavourites]      = useState<Favourite[]>([]);
  const [communityFavs,   setCommunityFavs]   = useState<UserRecipeFavourite[]>([]);
  const [loading,         setLoading]         = useState(true);
  const [activeTab,       setActiveTab]       = useState<Tab>("spoonacular");

  const [selectedRecipe,  setSelectedRecipe]  = useState<Recipe | null>(null);
  const [modalLoading,    setModalLoading]    = useState(false);
  const [removing,        setRemoving]        = useState<Set<string>>(new Set());

  const [plan,           setPlan]           = useState<MealPlan | null>(null);
  const [mealPlanTarget, setMealPlanTarget] = useState<Recipe | null>(null);
  const [mealPlanSaving, setMealPlanSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      if (!user) {
        router.replace("/pages/login");
        return;
      }
      setUserId(user.$id);

      const [favs, ings, loadedPlan, community] = await Promise.all([
        favouriteController.getFavourites(user.$id),
        userController.getIngredients(user.$id),
        mealPlanController.getPlan(user.$id),
        userRecipeFavouriteRepository.listByUser(user.$id),
      ]);

      setFavourites(favs);
      setUserIngredients(ings);
      setPlan(loadedPlan);
      setCommunityFavs(community);
      setLoading(false);
    })();
  }, [router]);

  // ── Spoonacular remove ──────────────────────────────────────────────────
  const handleRemove = useCallback(async (fav: Favourite) => {
    setRemoving((prev) => new Set(prev).add(fav.$id));
    const result = await favouriteController.remove(fav.$id);
    if (result.ok) {
      setFavourites((prev) => prev.filter((f) => f.$id !== fav.$id));
    }
    setRemoving((prev) => { const n = new Set(prev); n.delete(fav.$id); return n; });
  }, []);

  // ── Community remove ────────────────────────────────────────────────────
  const handleCommunityRemove = useCallback(async (fav: UserRecipeFavourite) => {
    setRemoving((prev) => new Set(prev).add(fav.$id));
    try {
      await userRecipeFavouriteRepository.delete(userId!, fav.recipeDocId);
      setCommunityFavs((prev) => prev.filter((f) => f.$id !== fav.$id));
    } catch {}
    setRemoving((prev) => { const n = new Set(prev); n.delete(fav.$id); return n; });
  }, [userId]);

  // ── Spoonacular modal ───────────────────────────────────────────────────
  const handleViewDetail = useCallback(async (fav: Favourite) => {
    setModalLoading(true);
    try {
      const res = await fetch(`/api/recipes/info?id=${fav.recipeId}`);
      if (res.ok) {
        const recipe: Recipe = await res.json();
        setSelectedRecipe(recipe);
      } else {
        setSelectedRecipe(null);
      }
    } catch {
      setSelectedRecipe(null);
    } finally {
      setModalLoading(false);
    }
  }, []);

  const handleModalToggle = useCallback(async (recipe: Recipe) => {
    if (!userId) return;
    const fav = favourites.find((f) => Number(f.recipeId) === recipe.id);
    if (fav) {
      await handleRemove(fav);
      setSelectedRecipe(null);
    }
  }, [userId, favourites, handleRemove]);

  // ── Meal plan ───────────────────────────────────────────────────────────
  function handleOpenMealPlanModal(recipe: Recipe) {
    setMealPlanTarget(recipe);
  }

  async function handleConfirmMealPlan(dayIndex: number, mealTime: MealTime) {
    if (!userId || !mealPlanTarget) return;
    setMealPlanSaving(true);
    const result = await mealPlanController.setSlot(userId, {
      dayIndex,
      mealTime,
      recipeId: mealPlanTarget.id,
      title:    mealPlanTarget.title,
      image:    mealPlanTarget.image,
    });
    if (result.ok) setPlan(result.plan);
    setMealPlanTarget(null);
    setMealPlanSaving(false);
  }

  // ── Render ──────────────────────────────────────────────────────────────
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

  const totalFavs = favourites.length + communityFavs.length;

  return (
    <>
      <Header />

      <main className="search-main">
        {/* ── Page header ── */}
        <div className="page-header">
          <div>
            <h1 className="page-title">Mis favoritas ❤️</h1>
            <p className="page-subtitle">
              {totalFavs > 0
                ? `${totalFavs} receta${totalFavs !== 1 ? "s" : ""} guardada${totalFavs !== 1 ? "s" : ""}`
                : "Aún no tienes recetas guardadas"}
            </p>
          </div>
          <Link href="/pages/search" className="nav-btn-ghost" style={{ alignSelf: "center" }}>
            ← Buscar más
          </Link>
        </div>

        {/* ── Tabs ── */}
        {totalFavs > 0 && (
          <div className="tabs" style={{ display: "flex", gap: "0.5rem", marginTop: "1rem", borderBottom: "2px solid var(--color-border)", paddingBottom: "0.5rem" }}>
            {(["spoonacular", "community"] as Tab[]).map((tab) => {
              const count = tab === "spoonacular" ? favourites.length : communityFavs.length;
              const label = tab === "spoonacular" ? "De Spoonacular" : "De la comunidad";
              return (
                <button
                  key={tab}
                  type="button"
                  className={`tab-btn${activeTab === tab ? " active" : ""}`}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    padding: "0.4rem 1rem",
                    borderRadius: "var(--radius-sm) var(--radius-sm) 0 0",
                    border: "none",
                    background: activeTab === tab ? "var(--color-primary)" : "transparent",
                    color: activeTab === tab ? "#fff" : "var(--color-text)",
                    cursor: "pointer",
                    fontWeight: activeTab === tab ? 600 : 400,
                    fontSize: "0.9rem",
                    opacity: count === 0 ? 0.5 : 1,
                  }}
                >
                  {label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* ── Tab: Spoonacular ── */}
        {activeTab === "spoonacular" && (
          <>
            {favourites.length === 0 && (
              <section className="empty-state" style={{ marginTop: "2rem" }}>
                <div className="empty-inner">
                  <span className="empty-icon">🤍</span>
                  <h2 className="empty-title">Sin favoritas de Spoonacular</h2>
                  <p className="empty-msg">Guarda recetas al buscarlas para verlas aquí.</p>
                  <div style={{ marginTop: "1.5rem" }}>
                    <Link href="/pages/search" className="cta-primary">Explorar recetas →</Link>
                  </div>
                </div>
              </section>
            )}
            {favourites.length > 0 && (
              <div className="recipe-grid" role="list" style={{ marginTop: "1.5rem" }}>
                {favourites.map((fav, i) => (
                  <article key={fav.$id} className="recipe-card" role="listitem" style={{ animationDelay: `${i * 60}ms` }}>
                    <div className="card-image-wrap">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="card-image" src={fav.image} alt={fav.title} loading="lazy" />
                      <button className="card-fav-btn saved" onClick={() => handleRemove(fav)} disabled={removing.has(fav.$id)} aria-label="Quitar de favoritas" type="button">
                        {removing.has(fav.$id) ? <span className="spinner" style={{ width: 14, height: 14, borderTopColor: "var(--color-primary)", borderColor: "var(--color-border)" }} /> : "❤️"}
                      </button>
                    </div>
                    <div className="card-body">
                      <h3 className="card-title">{fav.title}</h3>
                      <p className="card-saved-date">Guardada el {new Date(fav.$createdAt).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}</p>
                      <div className="card-actions">
                        <button className="view-btn" onClick={() => handleViewDetail(fav)} type="button">Ver receta →</button>
                        <button className="card-plan-btn" onClick={() => handleOpenMealPlanModal({ id: Number(fav.recipeId), title: fav.title, image: fav.image, readyInMinutes: 0, servings: 0, usedIngredientCount: 0, missedIngredientCount: 0, usedIngredients: [], missedIngredients: [], steps: [] } as Recipe)} type="button">🗓 Añadir al horario</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── Tab: Community ── */}
        {activeTab === "community" && (
          <>
            {communityFavs.length === 0 && (
              <section className="empty-state" style={{ marginTop: "2rem" }}>
                <div className="empty-inner">
                  <span className="empty-icon">👨‍🍳</span>
                  <h2 className="empty-title">Sin favoritas de la comunidad</h2>
                  <p className="empty-msg">Las recetas que otros usuarios comparten también se pueden guardar.</p>
                  <div style={{ marginTop: "1.5rem" }}>
                    <Link href="/pages/community-recipes" className="cta-primary">Ver comunidad →</Link>
                  </div>
                </div>
              </section>
            )}
            {communityFavs.length > 0 && (
              <div className="recipe-grid" role="list" style={{ marginTop: "1.5rem" }}>
                {communityFavs.map((fav, i) => (
                  <article key={fav.$id} className="recipe-card" role="listitem" style={{ animationDelay: `${i * 60}ms` }}>
                    <div className="card-image-wrap">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="card-image" src={fav.image || "/placeholder.svg"} alt={fav.title} loading="lazy" />
                      <button className="card-fav-btn saved" onClick={() => handleCommunityRemove(fav)} disabled={removing.has(fav.$id)} aria-label="Quitar de favoritas" type="button">
                        {removing.has(fav.$id) ? <span className="spinner" style={{ width: 14, height: 14, borderTopColor: "var(--color-primary)", borderColor: "var(--color-border)" }} /> : "❤️"}
                      </button>
                    </div>
                    <div className="card-body">
                      <h3 className="card-title">{fav.title}</h3>
                      <p className="card-saved-date">Guardada el {new Date(fav.$createdAt).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}</p>
                      <div className="card-actions">
                        <Link href={`/pages/recipes/${fav.recipeDocId}`} className="view-btn" style={{ textDecoration: "none", textAlign: "center" }}>Ver receta →</Link>
                        <button className="card-plan-btn" onClick={() => handleOpenMealPlanModal({ id: fav.recipeDocId, title: fav.title, image: fav.image, readyInMinutes: 0, servings: 0, usedIngredientCount: 0, missedIngredientCount: 0, usedIngredients: [], missedIngredients: [], steps: [] } as unknown as Recipe)} type="button">🗓 Añadir al horario</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {modalLoading && (
        <div className="modal-overlay">
          <span className="spinner" style={{ width: 40, height: 40, borderTopColor: "#fff", borderColor: "rgba(255,255,255,0.3)" }} />
        </div>
      )}
      {selectedRecipe && !modalLoading && (
        <RecipeModal
          recipe={selectedRecipe}
          userIngredients={userIngredients}
          isFavorite={true}
          isLoggedIn={true}
          onClose={() => setSelectedRecipe(null)}
          onToggleFavorite={handleModalToggle}
        />
      )}
      {mealPlanTarget && (
        <AddToMealPlanModal
          recipe={mealPlanTarget}
          occupiedSlots={plan?.slots ?? []}
          onConfirm={handleConfirmMealPlan}
          onClose={() => setMealPlanTarget(null)}
        />
      )}
      {mealPlanSaving && (
        <div className="modal-overlay" style={{ zIndex: 1200 }}>
          <span className="spinner" style={{ width: 36, height: 36, borderTopColor: "#fff", borderColor: "rgba(255,255,255,0.3)" }} />
        </div>
      )}
    </>
  );
}
