import { NextRequest, NextResponse } from "next/server";
import { recipeController } from "@/app/controllers/recipeController";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ingredients   = searchParams.get("ingredients") ?? "";
  const number        = Number(searchParams.get("number") ?? 20);
  const diet          = searchParams.get("diet") ?? undefined;
  const intolerances  = searchParams.get("intolerances") ?? undefined;

  const result = await recipeController.searchByIngredients(ingredients, number, {
    diet,
    intolerances,
  });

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
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300",
      },
    }
  );
}
