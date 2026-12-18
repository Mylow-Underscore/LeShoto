import { NextRequest, NextResponse } from "next/server";
import { getCoverUrl } from "@/lib/mangaCover";

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key");

  if (!key || !key.startsWith("manga/") || key.includes("..") || key.includes("\0")) {
    return NextResponse.json({ error: "Couverture invalide." }, { status: 400 });
  }

  try {
    const url = await getCoverUrl(key);
    return NextResponse.redirect(url, 302);
  } catch (error) {
    console.error("[BOUTIQUE COVER] Erreur :", error);
    return NextResponse.json({ error: "Couverture indisponible." }, { status: 502 });
  }
}