"use client";

// ─── Search Page ──────────────────────────────────────────────────────────────
// US-09: search bar + pantry strip + recommended recipes
// US-10: comma-separated ingredient search, Enter key support
// US-11: results in 3-column grid, sorted by match count
// US-12: recipe detail modal
// US-13: login nudge when guest tries to favorite

import { useState, useEffect, useRef, useCallback } from "react";
import Header     from "@/app/components/Header";
import RecipeCard from "@/app/components/RecipeCard";
import RecipeModal from "@/app/components/RecipeModal";
import LoginNudge  from "@/app/components/LoginNudge";
import { authController }      from "@/app/controllers/authController";
import { userController }      from "@/app/controllers/userController";
import { favouriteController } from "@/app/controllers/favouriteController";
import type { Recipe } from "@/app/models/Recipe";

export default function SearchPage() {
  // ── Auth & user state ─────────────────────────────────────────────────────
  const [isLoggedIn,      setIsLoggedIn]      = useState(false);
  const [userId,          setUserId]          = useState<string | null>(null);
  const [userIngredients, setUserIngredients] = useState<string[]>([]);
  const [authLoading,     setAuthLoading]     = useState(true);

  // ── Search state ──────────────────────────────────────────────────────────
  const [inputVal,    setInputVal]    = useState("");
  const [tagPreviews, setTagPreviews] = useState<string[]>([]);
  const [recipes,     setRecipes]     = useState<Recipe[]>([]);
  const [searching,   setSearching]   = useState(false);
  const [searched,    setSearched]    = useState(false);
  const [searchTitle, setSearchTitle] = useState("Recetas recomendadas para ti");
  const [errorMsg,    setErrorMsg]    = useState<string | null>(null);

  // ── UI state ──────────────────────────────────────────────────────────────
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  // favouriteIds: Set<recipeId> for O(1) isFavourite checks
  const [favouriteIds,   setFavouriteIds]   = useState<Set<number>>(new Set());
  // toggling: Set of recipeIds currently being saved/removed (optimistic lock)
  const [toggling,       setToggling]       = useState<Set<number>>(new Set());
  const [showNudge,      setShowNudge]      = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // ── Load user + favourites on mount ──────────────────────────────────────
  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      if (user) {
        setIsLoggedIn(true);
        setUserId(user.$id);

        // Load pantry ingredients and favourite IDs in parallel
        const [ings, favIds] = await Promise.all([
          userController.getIngredients(user.$id),
          favouriteController.getFavouriteIds(user.$id),
        ]);

        setUserIngredients(ings);
        setFavouriteIds(favIds);

        if (ings.length > 0) {
          await runSearch(ings.join(","), "Recetas recomendadas para tu despensa");
        }
      }
      setAuthLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Tag preview ───────────────────────────────────────────────────────────
  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setInputVal(val);
    setTagPreviews(val.split(",").map((s) => s.trim()).filter(Boolean));
  }

  // ── Core search ───────────────────────────────────────────────────────────
  const runSearch = useCallback(async (ingredientString: string, title?: string) => {
    if (!ingredientString.trim()) { inputRef.current?.focus(); return; }

    setSearching(true);
    setErrorMsg(null);
    setRecipes([]);

    try {
      const res  = await fetch(`/api/recipes?ingredients=${encodeURIComponent(ingredientString)}&number=20`);
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "Error al buscar recetas.");
      } else {
        setRecipes(data.recipes);
        setSearchTitle(
          title ??
          (data.total > 0
            ? `${data.total} receta${data.total !== 1 ? "s" : ""} encontrada${data.total !== 1 ? "s" : ""} para "${ingredientString.split(",").map((s: string) => s.trim()).join(", ")}"`
            : "Sin resultados")
        );
      }
    } catch {
      setErrorMsg("Error de conexión. Intenta de nuevo.");
    } finally {
      setSearching(false);
      setSearched(true);
    }
  }, []);

  function handleSearch() { runSearch(inputVal); }

  function handleClear() {
    setInputVal(""); setTagPreviews([]); setRecipes([]);
    setSearched(false); setErrorMsg(null);
    if (userIngredients.length > 0) {
      runSearch(userIngredients.join(","), "Recetas recomendadas para tu despensa");
    }
    inputRef.current?.focus();
  }

  // ── Toggle favourite (optimistic update + Appwrite persist) ───────────────
  const handleToggleFavourite = useCallback(async (recipe: Recipe) => {
    if (!isLoggedIn || !userId) { setShowNudge(true); return; }
    // Prevent double-click while request is in flight
    if (toggling.has(recipe.id)) return;

    // 1. Optimistic update
    setToggling((prev) => new Set(prev).add(recipe.id));
    setFavouriteIds((prev) => {
      const next = new Set(prev);
      next.has(recipe.id) ? next.delete(recipe.id) : next.add(recipe.id);
      return next;
    });

    // 2. Persist to Appwrite
    const result = await favouriteController.toggle(userId, recipe);

    // 3. If server disagrees, roll back
    if (!result.ok) {
      setFavouriteIds((prev) => {
        const next = new Set(prev);
        // reverse: if we optimistically added, remove; if removed, add back
        result.isFavourite ? next.delete(recipe.id) : next.add(recipe.id);
        return next;
      });
    } else {
      // Ensure local state matches server truth
      setFavouriteIds((prev) => {
        const next = new Set(prev);
        result.isFavourite ? next.add(recipe.id) : next.delete(recipe.id);
        return next;
      });
    }

    setToggling((prev) => { const n = new Set(prev); n.delete(recipe.id); return n; });
  }, [isLoggedIn, userId, toggling]);

  // ── Modal ─────────────────────────────────────────────────────────────────
  const openModal  = useCallback((r: Recipe) => setSelectedRecipe(r), []);
  const closeModal = useCallback(() => setSelectedRecipe(null), []);

  // ── Render ────────────────────────────────────────────────────────────────
  if (authLoading) {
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
        {/* ── Search card ── */}
        <section className="search-section">
          <div className="search-card">
            <label htmlFor="ingredient-input" className="input-label">
              ¿Qué ingredientes tienes hoy?
            </label>
            <div className="input-row">
              <input
                ref={inputRef}
                id="ingredient-input"
                type="text"
                className="ingredient-input"
                placeholder="ej. pollo, tomate, ajo, arroz"
                value={inputVal}
                onChange={handleInputChange}
                onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
                autoComplete="off"
                aria-label="Ingresa ingredientes separados por comas"
              />
              <button className="search-btn" onClick={handleSearch} disabled={searching} type="button">
                {searching ? <span className="spinner" /> : "Buscar recetas"}
              </button>
            </div>
            <p className="input-hint">Separa múltiples ingredientes con comas.</p>
            {tagPreviews.length > 0 && (
              <div className="tag-preview" aria-live="polite">
                {tagPreviews.map((t) => <span key={t} className="tag">{t}</span>)}
              </div>
            )}
          </div>
        </section>

        {/* ── Pantry strip ── */}
        {userIngredients.length > 0 && (
          <div className="pantry-strip">
            <span className="pantry-label">📦 Tu despensa:</span>
            {userIngredients.map((ing) => (
              <span
                key={ing}
                className="pantry-chip"
                onClick={() => {
                  setInputVal((prev) => prev ? `${prev}, ${ing}` : ing);
                  setTagPreviews((prev) => [...prev, ing]);
                  inputRef.current?.focus();
                }}
                title="Añadir a la búsqueda"
                style={{ cursor: "pointer" }}
              >
                {ing}
              </span>
            ))}
          </div>
        )}

        {/* ── Results ── */}
        <section className="results-section">
          <div className="results-header">
            <h2 className="results-title">{searchTitle}</h2>
            {searched && (
              <button className="clear-btn" onClick={handleClear} type="button">✕ Limpiar</button>
            )}
          </div>

          {errorMsg && (
            <div className="form-error" style={{ marginBottom: "1.5rem" }}>
              <span className="form-error-icon">⚠️</span>{errorMsg}
            </div>
          )}

          {searching && (
            <div className="search-loading">
              <span className="spinner" style={{ width: 28, height: 28, borderTopColor: "var(--color-primary)", borderColor: "var(--color-border)" }} />
              <p>Buscando recetas…</p>
            </div>
          )}

          {!searching && recipes.length > 0 && (
            <div className="recipe-grid" role="list">
              {recipes.map((recipe, i) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  isFavorite={favouriteIds.has(recipe.id)}
                  isLoggedIn={isLoggedIn}
                  index={i}
                  onViewDetail={openModal}
                  onToggleFavorite={handleToggleFavourite}
                />
              ))}
            </div>
          )}

          {!searching && searched && recipes.length === 0 && !errorMsg && (
            <section className="empty-state">
              <div className="empty-inner">
                <span className="empty-icon">🔍</span>
                <h2 className="empty-title">Sin resultados</h2>
                <p className="empty-msg">
                  No encontramos recetas con esos ingredientes. Intenta con otros
                  o usa menos a la vez. ¡Con un solo ingrediente encontramos algo rico!
                </p>
              </div>
            </section>
          )}
        </section>
      </main>

      {selectedRecipe && (
        <RecipeModal
          recipe={selectedRecipe}
          userIngredients={userIngredients}
          isFavorite={favouriteIds.has(selectedRecipe.id)}
          isLoggedIn={isLoggedIn}
          onClose={closeModal}
          onToggleFavorite={handleToggleFavourite}
        />
      )}

      {showNudge && <LoginNudge onClose={() => setShowNudge(false)} />}
    </>
  );
}
