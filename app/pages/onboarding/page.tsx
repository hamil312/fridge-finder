"use client";

// ─── Onboarding / Ingredient Setup Page ──────────────────────────────────────
// US-03: shown after register (first time) and at start of each week.
// US-04: add ingredients via text input or suggestion chips — no duplicates.
// US-05: remove ingredients; the removed chip reappears in suggestions.
// US-07: also reachable from the profile page via "Editar ingredientes".
//
// Flow: load existing ingredients → user edits → confirm → save to Appwrite →
//       redirect to /pages/search.

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Header from "@/app/components/Header";
import FormError from "@/app/components/FormError";
import { authController } from "@/app/controllers/authController";
import { userController } from "@/app/controllers/userController";

// ─── Suggestion chips shown below the input ──────────────────────────────────
const ALL_SUGGESTIONS = [
  { emoji: "🍗", label: "pollo" },
  { emoji: "🍅", label: "tomate" },
  { emoji: "🧄", label: "ajo" },
  { emoji: "🫒", label: "aceite de oliva" },
  { emoji: "🥚", label: "huevos" },
  { emoji: "🧅", label: "cebolla" },
  { emoji: "🥕", label: "zanahoria" },
  { emoji: "🥔", label: "papa" },
  { emoji: "🫘", label: "frijoles" },
  { emoji: "🧀", label: "queso" },
  { emoji: "🌾", label: "arroz" },
  { emoji: "🍋", label: "limón" },
  { emoji: "🌿", label: "cilantro" },
  { emoji: "🥩", label: "carne" },
  { emoji: "🐟", label: "atún" },
  { emoji: "🧈", label: "mantequilla" },
  { emoji: "🥛", label: "leche" },
  { emoji: "🌶️", label: "ají" },
  { emoji: "🫙", label: "pasta" },
  { emoji: "🥬", label: "espinaca" },
];

export default function OnboardingPage() {
  const router = useRouter();

  const [userId,      setUserId]      = useState<string | null>(null);
  const [userName,    setUserName]    = useState<string>("");
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputVal,    setInputVal]    = useState("");
  const [error,       setError]       = useState<string | null>(null);
  const [saving,      setSaving]      = useState(false);
  const [loading,     setLoading]     = useState(true);

  // ── Auth guard + load existing ingredients ────────────────────────────────
  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      if (!user) {
        router.replace("/pages/login");
        return;
      }
      setUserId(user.$id);
      setUserName(user.name);

      // Load existing pantry (empty array for new users)
      const existing = await userController.getIngredients(user.$id);
      setIngredients(existing);
      setLoading(false);
    })();
  }, [router]);

  // ── Derived: which suggestions are NOT already in the list ───────────────
  const availableSuggestions = ALL_SUGGESTIONS.filter(
    (s) => !ingredients.includes(s.label)
  );

  // ── Add one ingredient (from input or suggestion chip) ───────────────────
  const addIngredient = useCallback(
    (raw: string) => {
      const val = raw.trim().toLowerCase();
      if (!val) return;
      // US-04: prevent duplicates
      if (ingredients.includes(val)) {
        setError(`"${val}" ya está en tu lista.`);
        setTimeout(() => setError(null), 2500);
        return;
      }
      setIngredients((prev) => [...prev, val]);
      setInputVal("");
    },
    [ingredients]
  );

  // ── Remove an ingredient (US-05: its chip will reappear) ─────────────────
  const removeIngredient = useCallback((label: string) => {
    setIngredients((prev) => prev.filter((i) => i !== label));
  }, []);

  // ── Confirm and save ──────────────────────────────────────────────────────
  async function handleConfirm() {
    if (!userId) return;
    setSaving(true);
    setError(null);

    const result = await userController.saveIngredients(userId, ingredients);

    if (result.ok) {
      router.push("/pages/search");
    } else {
      setError(result.message);
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <>
        <Header user={null} />
        <div className="onboarding-loading">
          <span className="spinner" style={{ borderTopColor: "var(--color-primary)", borderColor: "var(--color-border)", width: 32, height: 32 }} />
        </div>
      </>
    );
  }

  const isFirstTime = ingredients.length === 0;

  return (
    <>
      <Header user={userName ? { name: userName } : null} />

      <div className="onboarding-page">
        <div className="onboarding-card">

          {/* ── Step label ── */}
          <p className="onboarding-step">
            {isFirstTime
              ? "Configuración inicial · Paso 1 de 1"
              : "Actualización de despensa"}
          </p>

          <h1 className="onboarding-title">
            ¿Qué tienes en casa esta semana? 🛒
          </h1>
          <p className="onboarding-sub">
            Agrega los ingredientes disponibles. Los usaremos para recomendarte
            recetas sin que tengas que buscar cada vez.
          </p>

          {/* ── Error banner ── */}
          <FormError message={error} />

          {/* ── Text input row ── */}
          <div className="ob-input-row">
            <input
              className="ob-input"
              type="text"
              placeholder="ej. pollo, arroz, cebolla…"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              // US-04: Enter key adds the ingredient
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addIngredient(inputVal);
                }
              }}
              aria-label="Escribir ingrediente"
            />
            <button
              className="ob-add-btn"
              onClick={() => addIngredient(inputVal)}
              aria-label="Añadir ingrediente"
              type="button"
            >
              +
            </button>
          </div>

          {/* ── Added ingredients list (US-04: shows ✕ to remove) ── */}
          <div
            className="ob-tags-container"
            aria-label="Ingredientes añadidos"
            aria-live="polite"
          >
            {ingredients.length === 0 ? (
              <p className="ob-empty-hint">
                Tus ingredientes aparecerán aquí…
              </p>
            ) : (
              ingredients.map((ing) => (
                <span key={ing} className="tag-removable">
                  {ing}
                  {/* US-05: remove button */}
                  <button
                    className="tag-remove"
                    onClick={() => removeIngredient(ing)}
                    aria-label={`Eliminar ${ing}`}
                    type="button"
                  >
                    ✕
                  </button>
                </span>
              ))
            )}
          </div>

          {/* ── Suggestion chips (US-04/05: hides when added, reappears when removed) ── */}
          {availableSuggestions.length > 0 && (
            <>
              <p className="ob-hints-label">Sugerencias rápidas</p>
              <div className="ob-hints">
                {availableSuggestions.map((s) => (
                  <button
                    key={s.label}
                    className="ob-hint"
                    onClick={() => addIngredient(s.label)}
                    type="button"
                    aria-label={`Añadir ${s.label}`}
                  >
                    {s.emoji} {s.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* ── Confirm button ── */}
          <button
            className="form-btn"
            onClick={handleConfirm}
            disabled={saving || ingredients.length === 0}
            type="button"
          >
            {saving ? (
              <>
                <span className="spinner" />
                Guardando…
              </>
            ) : (
              "Confirmar ingredientes →"
            )}
          </button>

        </div>
      </div>
    </>
  );
}
