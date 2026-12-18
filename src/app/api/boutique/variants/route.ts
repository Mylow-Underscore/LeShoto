import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ProductVariantMap } from "@/types/boutique";

export async function GET() {
  try {
    const [mangas, coques] = await Promise.all([
      prisma.manga.findMany({
        include: { stock: true },
        orderBy: [{ title: "asc" }, { tome: "asc" }],
      }),
      prisma.coque.findMany({
        include: { stock: true },
        orderBy: [{ brand: "asc" }, { model: "asc" }],
      }),
    ]);

    const variants: ProductVariantMap = {
      manga: mangas.map((manga) => ({
        id: `manga:${manga.publisher}:${manga.title}:${manga.tome}`,
        label: `${manga.title} · Tome ${manga.tome}`,
        available: manga.stock.quantity - manga.stock.reserved > 0,
        quantity: Math.max(0, manga.stock.quantity - manga.stock.reserved),
      })),
      "coque-custom": coques.map((coque) => ({
        id: `coque:${coque.brand}:${coque.model}`,
        label: `${coque.brand} · ${coque.model}`,
        available: coque.stock.quantity - coque.stock.reserved > 0,
        quantity: Math.max(0, coque.stock.quantity - coque.stock.reserved),
      })),
    };

    return NextResponse.json(
      { variants },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[BOUTIQUE VARIANTS] Erreur :", error);
    return NextResponse.json({ error: "Impossible de charger les variantes." }, { status: 500 });
  }
}
