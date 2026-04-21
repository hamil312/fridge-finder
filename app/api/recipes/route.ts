// ─── API Route: /api/recipes ──────────────────────────────────────────────────
// GET /api/recipes?ingredients=pollo,tomate,ajo&number=20
//
// This runs on the server — the Spoonacular API key is never sent to the client.
// The client (search page) calls this endpoint via fetch().

import { NextRequest, NextResponse } from "next/server";
import { recipeController } from "@/app/controllers/recipeController";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ingredients = searchParams.get("ingredients") ?? "";
  const number      = Number(searchParams.get("number") ?? 20);

  const result = await recipeController.searchByIngredients(ingredients, number);

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { recipes: result.recipes, total: result.total },
    {
      status: 200,
      headers: {
        // Cache at the CDN/browser level for 10 min — same ingredient set
        // searched repeatedly won't hit Spoonacular again
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300",
      },
    }
  );
}
