import { NextRequest, NextResponse } from "next/server";
import { getMangaVolumes } from "@/lib/boutiqueCatalog";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Identifiant de manga requis." }, { status: 400 });
  }

  try {
    const volumes = await getMangaVolumes(id);
    if (volumes.length === 0) {
      return NextResponse.json({ error: "Série introuvable." }, { status: 404 });
    }
    return NextResponse.json(
      { volumes },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[BOUTIQUE VOLUMES] Erreur :", error);
    return NextResponse.json({ error: "Impossible de charger les tomes." }, { status: 500 });
  }
}