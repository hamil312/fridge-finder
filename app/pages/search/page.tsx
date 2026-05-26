"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Header              from "@/app/components/Header";
import RecipeCard          from "@/app/components/RecipeCard";
import RecipeModal         from "@/app/components/RecipeModal";
import LoginNudge          from "@/app/components/LoginNudge";
import WeeklyUpdateModal   from "@/app/components/WeeklyUpdateModal";
import AddToMealPlanModal  from "@/app/components/AddToMealPlanModal";
import { authController }      from "@/app/controllers/authController";
import { userController }      from "@/app/controllers/userController";
import { favouriteController } from "@/app/controllers/favouriteController";
import { mealPlanController }  from "@/app/controllers/mealPlanController";
import { usePantryCheck }      from "@/app/hooks/usePantryCheck";
import { userRepository }      from "@/app/repositories/userRepository";
import type { Recipe }         from "@/app/models/Recipe";
import type { MealPlan, MealSlot, MealTime } from "@/app/models/MealPlan";

export default function SearchPage() {
  // ── Auth & user state ─────────────────────────────────────────────────────
  const [isLoggedIn,      setIsLoggedIn]      = useState(false);
  const [userId,          setUserId]          = useState<string | null>(null);
  const [userIngredients, setUserIngredients] = useState<string[]>([]);
  const [pantryUpdatedAt, setPantryUpdatedAt] = useState<string | null>(null);
  const [authLoading,     setAuthLoading]     = useState(true);

  // ── Weekly check ──────────────────────────────────────────────────────────
  const pantryIsStale    = usePantryCheck(userId);
  const [weeklyDismissed, setWeeklyDismissed] = useState(false);
  const showWeeklyModal  = pantryIsStale === true && !weeklyDismissed && isLoggedIn;

  // ── Search state ──────────────────────────────────────────────────────────
  const [inputVal,    setInputVal]    = useState("");
  const [tagPreviews, setTagPreviews] = useState<string[]>([]);
  const [recipes,     setRecipes]     = useState<Recipe[]>([]);
  const [searching,   setSearching]   = useState(false);
  const [searched,    setSearched]    = useState(false);
  const [searchTitle, setSearchTitle] = useState("Recetas recomendadas para ti");
  const [errorMsg,    setErrorMsg]    = useState<string | null>(null);

  // ── Diet & intolerance filters ────────────────────────────────────────────
  const DIETS = ["", "Gluten Free", "Ketogenic", "Vegetarian", "Lacto-Vegetarian", "Ovo-Vegetarian", "Vegan", "Pescetarian", "Paleo", "Primal", "Low FODMAP", "Whole30"];
  const INTOLERANCES = ["Dairy", "Egg", "Gluten", "Grain", "Peanut", "Seafood", "Sesame", "Shellfish", "Soy", "Sulfite", "Tree Nut", "Wheat"];
  const [selectedDiet,         setSelectedDiet]         = useState("");
  const [selectedIntolerances, setSelectedIntolerances] = useState<string[]>([]);

  // ── Favorites ─────────────────────────────────────────────────────────────
  const [favouriteIds, setFavouriteIds] = useState<Set<number>>(new Set());
  const [toggling,     setToggling]     = useState<Set<number>>(new Set());

  // ── Meal plan ─────────────────────────────────────────────────────────────
  const [plan,              setPlan]              = useState<MealPlan | null>(null);
  const [mealPlanTarget,    setMealPlanTarget]    = useState<Recipe | null>(null); // recipe to add
  const [mealPlanSaving,    setMealPlanSaving]    = useState(false);

  // ── UI modals ─────────────────────────────────────────────────────────────
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [showNudge,      setShowNudge]      = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // ── Load on mount ─────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      if (user) {
        setIsLoggedIn(true);
        setUserId(user.$id);

        const [ings, favIds, doc, loadedPlan] = await Promise.all([
          userController.getIngredients(user.$id),
          favouriteController.getFavouriteIds(user.$id),
          userRepository.getByUserId(user.$id),
          mealPlanController.getPlan(user.$id),
        ]);

        setUserIngredients(ings);
        setFavouriteIds(favIds);
        setPantryUpdatedAt(doc?.pantryUpdatedAt ?? null);
        setPlan(loadedPlan);

        if (ings.length > 0) {
          await runSearch(ings.join(","), "Recetas recomendadas para tu despensa");
        }
      }
      setAuthLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runSearch = useCallback(async (ingredientString: string, title?: string) => {
    if (!ingredientString.trim()) { inputRef.current?.focus(); return; }
    setSearching(true); setErrorMsg(null); setRecipes([]);
    try {
      let url = `/api/recipes?ingredients=${encodeURIComponent(ingredientString)}&number=20`;
      if (selectedDiet) url += `&diet=${encodeURIComponent(selectedDiet)}`;
      if (selectedIntolerances.length > 0) url += `&intolerances=${encodeURIComponent(selectedIntolerances.join(","))}`;
      const res  = await fetch(url);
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
    } catch { setErrorMsg("Error de conexión. Intenta de nuevo."); }
    finally   { setSearching(false); setSearched(true); }
  }, [selectedDiet, selectedIntolerances]);

  function handleSearch() { runSearch(inputVal); }
  function handleClear() {
    setInputVal(""); setTagPreviews([]); setRecipes([]);
    setSearched(false); setErrorMsg(null);
    if (userIngredients.length > 0)
      runSearch(userIngredients.join(","), "Recetas recomendadas para tu despensa");
    inputRef.current?.focus();
  }

  // ── Favourites ────────────────────────────────────────────────────────────
  const handleToggleFavourite = useCallback(async (recipe: Recipe) => {
    if (!isLoggedIn || !userId) { setShowNudge(true); return; }
    if (toggling.has(recipe.id)) return;
    setToggling((p) => new Set(p).add(recipe.id));
    setFavouriteIds((p) => { const n = new Set(p); n.has(recipe.id) ? n.delete(recipe.id) : n.add(recipe.id); return n; });
    const result = await favouriteController.toggle(userId, recipe);
    if (!result.ok) {
      setFavouriteIds((p) => { const n = new Set(p); result.isFavourite ? n.delete(recipe.id) : n.add(recipe.id); return n; });
    } else {
      setFavouriteIds((p) => { const n = new Set(p); result.isFavourite ? n.add(recipe.id) : n.delete(recipe.id); return n; });
    }
    setToggling((p) => { const n = new Set(p); n.delete(recipe.id); return n; });
  }, [isLoggedIn, userId, toggling]);

  // ── Meal plan ─────────────────────────────────────────────────────────────
  function handleOpenMealPlanModal(recipe: Recipe) {
    if (!isLoggedIn) { setShowNudge(true); return; }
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
        {/* Search card */}
        <section className="search-section">
          <div className="search-card">
            <label htmlFor="ingredient-input" className="input-label">¿Qué ingredientes tienes hoy?</label>
            <div className="input-row">
              <input
                ref={inputRef} id="ingredient-input" type="text"
                className="ingredient-input"
                placeholder="ej. pollo, tomate, ajo, arroz"
                value={inputVal}
                onChange={(e) => { setInputVal(e.target.value); setTagPreviews(e.target.value.split(",").map((s) => s.trim()).filter(Boolean)); }}
                onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
                autoComplete="off"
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

        {/* ── Diet & intolerance filters ── */}
        <section className="search-section" style={{ marginTop: 0 }}>
          <div className="search-card" style={{ padding: "0.75rem 1rem" }}>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <label htmlFor="diet-select" style={{ fontSize: "0.85rem", whiteSpace: "nowrap" }}>Dieta:</label>
                <select
                  id="diet-select"
                  className="ingredient-input"
                  style={{ width: "auto", padding: "0.35rem 0.6rem", fontSize: "0.85rem" }}
                  value={selectedDiet}
                  onChange={(e) => { setSelectedDiet(e.target.value); if (searched) runSearch(inputVal); }}
                >
                  {DIETS.map((d) => (
                    <option key={d} value={d}>{d || "Sin filtro"}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", flexWrap: "wrap" }}>
                <span style={{ fontSize: "0.85rem", whiteSpace: "nowrap" }}>Intolerancias:</span>
                {INTOLERANCES.map((intol) => {
                  const active = selectedIntolerances.includes(intol);
                  return (
                    <button
                      key={intol}
                      type="button"
                      className={`pantry-chip${active ? "" : ""}`}
                      style={{
                        fontSize: "0.75rem",
                        padding: "0.2rem 0.5rem",
                        cursor: "pointer",
                        background: active ? "var(--color-primary)" : "transparent",
                        color: active ? "#fff" : "var(--color-text)",
                        border: "1px solid",
                        borderColor: active ? "var(--color-primary)" : "var(--color-border)",
                        borderRadius: "var(--radius-sm)",
                      }}
                      onClick={() => {
                        setSelectedIntolerances((prev) =>
                          prev.includes(intol) ? prev.filter((i) => i !== intol) : [...prev, intol]
                        );
                        if (searched) runSearch(inputVal);
                      }}
                    >
                      {intol}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Pantry strip */}
        {userIngredients.length > 0 && (
          <div className="pantry-strip">
            <span className="pantry-label">📦 Tu despensa:</span>
            {userIngredients.map((ing) => (
              <span key={ing} className="pantry-chip"
                onClick={() => { setInputVal((p) => p ? `${p}, ${ing}` : ing); setTagPreviews((p) => [...p, ing]); inputRef.current?.focus(); }}
                style={{ cursor: "pointer" }} title="Añadir a la búsqueda">{ing}</span>
            ))}
          </div>
        )}

        {/* Results */}
        <section className="results-section">
          <div className="results-header">
            <h2 className="results-title">{searchTitle}</h2>
            {searched && <button className="clear-btn" onClick={handleClear} type="button">✕ Limpiar</button>}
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
                  occupiedSlots={plan?.slots ?? []}
                  onViewDetail={(r) => setSelectedRecipe(r)}
                  onToggleFavorite={handleToggleFavourite}
                  onAddToMealPlan={handleOpenMealPlanModal}
                />
              ))}
            </div>
          )}

          {!searching && searched && recipes.length === 0 && !errorMsg && (
            <section className="empty-state">
              <div className="empty-inner">
                <span className="empty-icon">🔍</span>
                <h2 className="empty-title">Sin resultados</h2>
                <p className="empty-msg">No encontramos recetas con esos ingredientes. Intenta con otros o usa menos a la vez.</p>
              </div>
            </section>
          )}
        </section>
      </main>

      {/* Modals */}
      {selectedRecipe && (
        <RecipeModal
          recipe={selectedRecipe}
          userIngredients={userIngredients}
          isFavorite={favouriteIds.has(selectedRecipe.id)}
          isLoggedIn={isLoggedIn}
          onClose={() => setSelectedRecipe(null)}
          onToggleFavorite={handleToggleFavourite}
        />
      )}
      {showNudge && <LoginNudge onClose={() => setShowNudge(false)} />}
      {showWeeklyModal && (
        <WeeklyUpdateModal lastUpdated={pantryUpdatedAt} onDismiss={() => setWeeklyDismissed(true)} />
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
