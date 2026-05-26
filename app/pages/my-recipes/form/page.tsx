"use client";

import { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/app/components/Header";
import FormError from "@/app/components/FormError";
import { authController } from "@/app/controllers/authController";
import { userRecipeController } from "@/app/controllers/userRecipeController";

export default function RecipeFormPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const router = useRouter();
  const { edit: editDocId } = use(searchParams);

  const [userId, setUserId] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [ingInput, setIngInput] = useState("");
  const [servings, setServings] = useState(1);
  const [time, setTime] = useState(15);
  const [steps, setSteps] = useState<string[]>([""]);
  const [isPublic, setIsPublic] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      if (!user) { router.replace("/pages/login"); return; }
      setUserId(user.$id);

      if (editDocId) {
        const result = await userRecipeController.getById(editDocId);
        if (result.ok) {
          const r = result.recipe;
          if (r.userId !== user.$id) { router.replace("/pages/my-recipes"); return; }
          setName(r.name);
          setIngredients(r.ingredients);
          setServings(r.servings);
          setTime(r.time);
          setSteps(r.steps.length > 0 ? r.steps : [""]);
          setIsPublic(r.isPublic);
          if (r.image) setImagePreview(r.image);
        }
      }
      setAuthLoading(false);
    })();
  }, [router, editDocId]);

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  function addIngredient() {
    const trimmed = ingInput.trim();
    if (!trimmed || ingredients.includes(trimmed)) return;
    setIngredients((p) => [...p, trimmed]);
    setIngInput("");
  }

  function removeIngredient(i: number) {
    setIngredients((p) => p.filter((_, idx) => idx !== i));
  }

  function updateStep(index: number, value: string) {
    setSteps((p) => p.map((s, i) => (i === index ? value : s)));
  }

  function addStep() { setSteps((p) => [...p, ""]); }

  function removeStep(index: number) {
    setSteps((p) => p.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setError(null);

    const validSteps = steps.filter((s) => s.trim());
    const data = {
      userId,
      name: name.trim(),
      ingredients,
      servings,
      time,
      steps: validSteps,
      isPublic,
    };

    let result;
    if (editDocId) {
      result = await userRecipeController.update(editDocId, userId, data, imageFile);
    } else {
      result = await userRecipeController.create(userId, data, imageFile);
    }

    if (result.ok) {
      router.push("/pages/my-recipes");
    } else {
      setError(result.message);
    }
    setSaving(false);
  }

  if (authLoading) {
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
      <main className="profile-main">
        <div className="page-header">
          <div>
            <h1 className="page-title">{editDocId ? "Editar receta" : "Nueva receta"}</h1>
            <p className="page-subtitle">
              {editDocId ? "Actualiza los datos de tu receta" : "Comparte tu receta con la comunidad"}
            </p>
          </div>
          <Link href="/pages/my-recipes" className="nav-btn-ghost" style={{ alignSelf: "center" }}>
            ← Mis recetas
          </Link>
        </div>

        <div className="profile-sections" style={{ marginTop: "1.5rem" }}>
          <div className="profile-card">
            {error && <FormError message={error} />}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Nombre de la receta</label>
                <input
                  className="form-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ej. Pollo al horno con verduras"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Foto de la receta</label>
                <div className="recipe-form-image-row">
                  <button
                    type="button"
                    className="recipe-form-image-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {imagePreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="recipe-form-preview" src={imagePreview} alt="Vista previa" />
                    ) : (
                      <span className="recipe-form-placeholder">📷 Añadir foto</span>
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    style={{ display: "none" }}
                    onChange={handleImageSelect}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Ingredientes</label>
                <div className="ob-input-row">
                  <input
                    className="ob-input"
                    type="text"
                    value={ingInput}
                    onChange={(e) => setIngInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addIngredient(); } }}
                    placeholder="ej. pollo, 2 tazas de harina"
                  />
                  <button type="button" className="ob-add-btn" onClick={addIngredient}>+</button>
                </div>
                <div className="ob-tags-container">
                  {ingredients.length === 0 && <span className="ob-empty-hint">Añade los ingredientes de tu receta</span>}
                  {ingredients.map((ing, i) => (
                    <span key={i} className="tag-removable">
                      {ing}
                      <button type="button" className="tag-remove" onClick={() => removeIngredient(i)}>✕</button>
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                <div className="form-group" style={{ flex: 1, minWidth: 120 }}>
                  <label className="form-label">Porciones</label>
                  <input
                    className="form-input"
                    type="number"
                    min={1}
                    max={100}
                    value={servings}
                    onChange={(e) => setServings(Math.max(1, Number(e.target.value)))}
                  />
                </div>
                <div className="form-group" style={{ flex: 1, minWidth: 120 }}>
                  <label className="form-label">Tiempo (minutos)</label>
                  <input
                    className="form-input"
                    type="number"
                    min={1}
                    max={1440}
                    value={time}
                    onChange={(e) => setTime(Math.max(1, Number(e.target.value)))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Pasos de preparación</label>
                {steps.map((step, i) => (
                  <div key={i} className="recipe-step-row">
                    <span className="recipe-step-num">{i + 1}.</span>
                    <textarea
                      className="form-input recipe-step-input"
                      rows={2}
                      value={step}
                      onChange={(e) => updateStep(i, e.target.value)}
                      placeholder={`Paso ${i + 1}`}
                    />
                    {steps.length > 1 && (
                      <button type="button" className="step-remove-btn" onClick={() => removeStep(i)}>✕</button>
                    )}
                  </div>
                ))}
                <button type="button" className="step-add-btn" onClick={addStep}>+ Añadir paso</button>
              </div>

              <div className="form-group">
                <label className="recipe-form-checkbox">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                  />
                  <span>Publicar esta receta en la comunidad</span>
                </label>
              </div>

              <button className="form-btn" type="submit" disabled={saving || !name.trim() || ingredients.length === 0}>
                {saving ? <span className="spinner" /> : null}
                {editDocId ? "Guardar cambios" : "Crear receta"}
              </button>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
