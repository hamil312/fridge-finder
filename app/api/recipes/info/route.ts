// ─── API Route: /api/recipes/info ──────────────────────────────────────────────
// GET /api/recipes/info?id=479101
//
// Returns full Spoonacular recipe info (all ingredients, steps, ready time, etc.)
// so the client can show the complete detail modal without needing the search context.

import { NextRequest, NextResponse } from "next/server";
import { recipeController } from "@/app/controllers/recipeController";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawId = searchParams.get("id");
  if (!rawId) {
    return NextResponse.json({ error: "Falta el parámetro id." }, { status: 400 });
  }

  const id = Number(rawId);
  if (Number.isNaN(id)) {
    return NextResponse.json({ error: "El id debe ser un número válido." }, { status: 400 });
  }

  try {
    const recipes = await recipeController.getRecipeInfoByIds([id]);
    if (recipes.length === 0) {
      return NextResponse.json({ error: "Receta no encontrada." }, { status: 404 });
    }
    return NextResponse.json(recipes[0], {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    console.error("[API] /api/recipes/info:", err);
    return NextResponse.json(
      { error: "No se pudo obtener la información de la receta." },
      { status: 500 }
    );
  }
}
