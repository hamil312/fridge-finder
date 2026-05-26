"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/app/components/Header";
import UserRecipeCard from "@/app/components/UserRecipeCard";
import { authController } from "@/app/controllers/authController";
import { userRecipeController } from "@/app/controllers/userRecipeController";
import type { UserRecipe } from "@/app/models/UserRecipe";

export default function MyRecipesPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [recipes, setRecipes] = useState<UserRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      const user = await authController.getCurrentUser();
      if (!user) { router.replace("/pages/login"); return; }
      setUserId(user.$id);
      const result = await userRecipeController.getUserRecipes(user.$id);
      if (result.ok) setRecipes(result.recipes);
      setLoading(false);
    })();
  }, [router]);

  const handleViewDetail = useCallback((recipe: UserRecipe) => {
    router.push(`/pages/recipes/${recipe.$id}`);
  }, [router]);

  const handleEdit = useCallback((recipe: UserRecipe) => {
    router.push(`/pages/my-recipes/form?edit=${recipe.$id}`);
  }, [router]);

  const handleDelete = useCallback(async (recipe: UserRecipe) => {
    if (!userId) return;
    setDeleting((p) => new Set(p).add(recipe.$id));
    const result = await userRecipeController.delete(recipe.$id, userId);
    if (result.ok) {
      setRecipes((p) => p.filter((r) => r.$id !== recipe.$id));
    }
    setDeleting((p) => { const n = new Set(p); n.delete(recipe.$id); return n; });
  }, [userId]);

  if (loading) {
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
            <h1 className="page-title">Mis recetas 🍳</h1>
            <p className="page-subtitle">
              {recipes.length > 0
                ? `${recipes.length} receta${recipes.length !== 1 ? "s" : ""} creada${recipes.length !== 1 ? "s" : ""}`
                : "Aún no has creado ninguna receta"}
            </p>
          </div>
          <Link href="/pages/my-recipes/form" className="cta-primary" style={{ alignSelf: "center" }}>
            + Nueva receta
          </Link>
        </div>

        {recipes.length === 0 && (
          <section className="empty-state" style={{ marginTop: "2rem" }}>
            <div className="empty-inner">
              <span className="empty-icon">🍳</span>
              <h2 className="empty-title">Crea tu primera receta</h2>
              <p className="empty-msg">
                Comparte tus creaciones culinarias con la comunidad.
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
              <UserRecipeCard
                key={recipe.$id}
                recipe={recipe}
                index={i}
                isOwner={true}
                onViewDetail={handleViewDetail}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
