import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const POINTS_PAR_NIVEAU = 1000;

function parseClientId(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;

  const clientId = Number(value);
  return Number.isSafeInteger(clientId) && clientId > 0 ? clientId : null;
}

/**
 * Renvoie le cumul de points gagnés par le client connecté.
 * Un administrateur peut consulter un autre client avec ?clientId=123.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn) {
      return NextResponse.json({ error: "Non connecté." }, { status: 401 });
    }

    const requestedClientId = parseClientId(req.nextUrl.searchParams.get("clientId"));
    if (req.nextUrl.searchParams.has("clientId") && !requestedClientId) {
      return NextResponse.json({ error: "clientId invalide." }, { status: 400 });
    }

    if (requestedClientId && !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const clientId = requestedClientId ?? session.clientId;
    if (!clientId) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const client = await prisma.fiche_Client.findUnique({ where: { id: clientId } });
    if (!client) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const pointsTotal = client.pointsTotal ?? 0;
    const niveau = client.level ?? Math.floor(pointsTotal / POINTS_PAR_NIVEAU);

    return NextResponse.json({
      client: {
        id: client.id,
        code: client.code_Reference,
        nomPrenom: client.nom_Prenom,
      },
      pointsTotal,
      niveau,
      pointsParNiveau: POINTS_PAR_NIVEAU,
      pointsAvantProchainNiveau: POINTS_PAR_NIVEAU - (pointsTotal % POINTS_PAR_NIVEAU),
    });
  } catch (error) {
    console.error("[TOTAL POINTS] Erreur :", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
