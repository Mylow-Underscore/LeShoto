import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_QUERY_LENGTH = 100;

function parseLimit(value: string | null): number {
  if (!value || !/^\d+$/.test(value)) return DEFAULT_LIMIT;
  return Math.min(Math.max(Number(value), 1), MAX_LIMIT);
}

/**
 * Recherche rapide des clients pour une barre d'autocomplétion.
 * GET /api/clients/search?q=martin&limit=10
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn) {
      return NextResponse.json({ error: "Non connecté." }, { status: 401 });
    }
    if (!session.isAdmin && !session.isCompta) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const query = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    if (query.length < 2) {
      return NextResponse.json(
        { error: "Saisissez au moins 2 caractères pour rechercher un client." },
        { status: 400 },
      );
    }
    if (query.length > MAX_QUERY_LENGTH) {
      return NextResponse.json(
        { error: `La recherche est limitée à ${MAX_QUERY_LENGTH} caractères.` },
        { status: 400 },
      );
    }

    const numericId = /^\d+$/.test(query) ? Number(query) : undefined;
    const clients = await prisma.fiche_Client.findMany({
      select: {
        id: true,
        code_Reference: true,
        nom_Prenom: true,
        email: true,
        tel: true,
        points_Fidelite: true,
        pointsTotal: true,
        level: true,
        bonus_Acquis: true,
        achats: true,
        createdAt: true,
      },
      where: {
        OR: [
          { nom_Prenom: { contains: query } },
          { code_Reference: { contains: query } },
          { email: { contains: query } },
          { tel: { contains: query } },
          ...(numericId !== undefined && Number.isSafeInteger(numericId) ? [{ id: numericId }] : []),
        ],
      },
      orderBy: { nom_Prenom: "asc" },
      take: parseLimit(req.nextUrl.searchParams.get("limit")),
    });

    return NextResponse.json(
      {
        query,
        count: clients.length,
        clients: clients.map((client) => ({
          id: client.id,
          code: client.code_Reference,
          nomPrenom: client.nom_Prenom,
          email: client.email,
          tel: client.tel,
          points: client.points_Fidelite,
          pointsTotal: client.pointsTotal,
          level: client.level,
          niveau: client.level,
          bonus: client.bonus_Acquis,
          achats: client.achats,
          createdAt: client.createdAt,
        })),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[RECHERCHE CLIENTS] Erreur :", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
