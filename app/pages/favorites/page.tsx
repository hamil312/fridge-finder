"use client";

// ─── Favourites Page ──────────────────────────────────────────────────────────
// US-15: shows all recipes saved by the logged-in user in a 3-column grid.
//        Removing a favourite updates the list in real time.
//        Clicking a card opens the recipe modal (fetches detail from Spoonacular).

import { useState, useEffect, useCallback } from "react";
import Link         from "next/link";
import { useRouter } from "next/navigation";
import Header       from "@/app/components/Header";
import RecipeModal  from "@/app/components/RecipeModal";
import { authController }      from "@/app/controllers/authController";
import { favouriteController } from "@/app/controllers/favouriteController";
import { userController }      from "@/app/controllers/userController";
import type { Favourite }      from "@/app/models/Favourite";
import type { Recipe }         from "@/app/models/Recipe";

export default function FavouritesPage() {
  const router = useRouter();

  const [userId,          setUserId]          = useState<string | null>(null);
  const [userIngredients, setUserIngredients] = useState<string[]>([]);
  const [favourites,      setFavourites]      = useState<Favourite[]>([]);
  const [loading,         setLoading]         = useState(true);

  // Modal state — we lazy-fetch full recipe detail when a card is clicked
  const [selectedRecipe,  setSelectedRecipe]  = useState<Recipe | null>(null);
  const [modalLoading,    setModalLoading]    = useState(false);
  // Keep track of which recipeIds are "removing" to show spinner on that card
  const [removing,        setRemoving]        = useState<Set<string>>(new Set());

  // ── Auth guard + load data ────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      if (!user) {
        router.replace("/pages/login");
        return;
      }
      setUserId(user.$id);

      const [favs, ings] = await Promise.all([
        favouriteController.getFavourites(user.$id),
        userController.getIngredients(user.$id),
      ]);

      setFavourites(favs);
      setUserIngredients(ings);
      setLoading(false);
    })();
  }, [router]);

  // ── Remove from favourites (real-time update) ─────────────────────────────
  const handleRemove = useCallback(async (fav: Favourite) => {
    setRemoving((prev) => new Set(prev).add(fav.$id));

    const result = await favouriteController.remove(fav.$id);

    if (result.ok) {
      // Remove from local list immediately (US-15: real-time update)
      setFavourites((prev) => prev.filter((f) => f.$id !== fav.$id));
    }
    setRemoving((prev) => { const n = new Set(prev); n.delete(fav.$id); return n; });
  }, []);

  // ── Open modal: fetch full recipe detail from Spoonacular ─────────────────
  const handleViewDetail = useCallback(async (fav: Favourite) => {
    setModalLoading(true);
    try {
      const res  = await fetch(`/api/recipes?ingredients=${encodeURIComponent(fav.title)}&number=1`);
      const data = await res.json();
      // Try to find the exact recipe by id in the results
      const match = data.recipes?.find((r: Recipe) => r.id === Number(fav.recipeId));
      if (match) {
        setSelectedRecipe(match);
      } else {
        // Fall back: construct a minimal Recipe from the Favourite data
        setSelectedRecipe({
          id:                   Number(fav.recipeId),
          title:                fav.title,
          image:                fav.image,
          readyInMinutes:       0,
          servings:             0,
          usedIngredientCount:  0,
          missedIngredientCount: 0,
          usedIngredients:      [],
          missedIngredients:    [],
          steps:                [],
        });
      }
    } catch {
      // On network error still show a minimal modal
      setSelectedRecipe({
        id:                   Number(fav.recipeId),
        title:                fav.title,
        image:                fav.image,
        readyInMinutes:       0,
        servings:             0,
        usedIngredientCount:  0,
        missedIngredientCount: 0,
        usedIngredients:      [],
        missedIngredients:    [],
        steps:                [],
      });
    } finally {
      setModalLoading(false);
    }
  }, []);

  // When the modal's own fav button is toggled, remove from the favourites list
  const handleModalToggle = useCallback(async (recipe: Recipe) => {
    if (!userId) return;
    const fav = favourites.find((f) => Number(f.recipeId) === recipe.id);
    if (fav) {
      await handleRemove(fav);
      setSelectedRecipe(null);
    }
  }, [userId, favourites, handleRemove]);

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

  return (
    <>
      <Header />

      <main className="search-main">
        {/* ── Page header ── */}
        <div className="page-header">
          <div>
            <h1 className="page-title">Mis favoritas ❤️</h1>
            <p className="page-subtitle">
              {favourites.length > 0
                ? `${favourites.length} receta${favourites.length !== 1 ? "s" : ""} guardada${favourites.length !== 1 ? "s" : ""}`
                : "Aún no tienes recetas guardadas"}
            </p>
          </div>
          <Link href="/pages/search" className="nav-btn-ghost" style={{ alignSelf: "center" }}>
            ← Buscar más
          </Link>
        </div>

        {/* ── Empty state ── */}
        {favourites.length === 0 && (
          <section className="empty-state" style={{ marginTop: "2rem" }}>
            <div className="empty-inner">
              <span className="empty-icon">🤍</span>
              <h2 className="empty-title">Aún no tienes favoritas</h2>
              <p className="empty-msg">
                Guarda las recetas que más te gusten para acceder a ellas
                rápidamente aquí.
              </p>
              <div style={{ marginTop: "1.5rem" }}>
                <Link href="/pages/search" className="cta-primary">
                  Explorar recetas →
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* ── US-15: 3-column grid ── */}
        {favourites.length > 0 && (
          <div className="recipe-grid" role="list" style={{ marginTop: "1.5rem" }}>
            {favourites.map((fav, i) => (
              <article
                key={fav.$id}
                className="recipe-card"
                role="listitem"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                {/* Image */}
                <div className="card-image-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="card-image"
                    src={fav.image}
                    alt={fav.title}
                    loading="lazy"
                  />

                  {/* Remove button — top-left heart */}
                  <button
                    className="card-fav-btn saved"
                    onClick={() => handleRemove(fav)}
                    disabled={removing.has(fav.$id)}
                    aria-label="Quitar de favoritas"
                    type="button"
                  >
                    {removing.has(fav.$id)
                      ? <span className="spinner" style={{ width: 14, height: 14, borderTopColor: "var(--color-primary)", borderColor: "var(--color-border)" }} />
                      : "❤️"}
                  </button>
                </div>

                {/* Body */}
                <div className="card-body">
                  <h3 className="card-title">{fav.title}</h3>

                  {/* Saved date */}
                  <p className="card-saved-date">
                    Guardada el {new Date(fav.$createdAt).toLocaleDateString("es-CO", {
                      day:   "numeric",
                      month: "long",
                    })}
                  </p>

                  <button
                    className="view-btn"
                    onClick={() => handleViewDetail(fav)}
                    type="button"
                  >
                    Ver receta →
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* ── Modal spinner overlay ── */}
      {modalLoading && (
        <div className="modal-overlay">
          <span className="spinner" style={{ width: 40, height: 40, borderTopColor: "#fff", borderColor: "rgba(255,255,255,0.3)" }} />
        </div>
      )}

      {/* ── Recipe detail modal ── */}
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
    </>
  );
}
