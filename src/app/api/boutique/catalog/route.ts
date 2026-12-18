import { NextRequest, NextResponse } from "next/server";
import { getBoutiqueCatalog } from "@/lib/boutiqueCatalog";
import type { BoutiqueCategory } from "@/types/boutique";

const CATEGORIES: readonly BoutiqueCategory[] = ["Mangas", "Coques", "Goodies", "Figurines"];

function parseCategory(value: string | null): BoutiqueCategory {
  return CATEGORIES.includes(value as BoutiqueCategory) ? value as BoutiqueCategory : "Mangas";
}

function parsePositiveInteger(value: string | null, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const category = parseCategory(params.get("category"));
  const query = (params.get("q") ?? "").trim().slice(0, 120);
  const offset = parsePositiveInteger(params.get("offset"), 0);
  const limit = Math.min(120, parsePositiveInteger(params.get("limit"), 60));

  try {
    const catalog = await getBoutiqueCatalog({ category, query, offset, limit });
    return NextResponse.json(
      { ...catalog, offset, limit },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[BOUTIQUE CATALOG] Erreur :", error);
    return NextResponse.json({ error: "Impossible de charger le catalogue." }, { status: 500 });
  }
}