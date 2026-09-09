import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const POINTS_PAR_NIVEAU = 1000;

function toPositiveInteger(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;

  const normalized = String(value).trim();
  if (!/^\d+$/.test(normalized)) return null;

  const amount = Number(normalized);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

/**
 * Ajoute des points dépensés au cumul d'un client et recalcule son niveau.
 * Le niveau 0 couvre 0 à 999 points, le niveau 1 commence à 1 000 points.
 */
export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    let body: { clientId?: unknown; montant?: unknown; raison?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Corps de requête JSON invalide." }, { status: 400 });
    }

    const clientId = toPositiveInteger(body.clientId);
    const pointsDepenses = toPositiveInteger(body.montant);
    if (!clientId || !pointsDepenses) {
      return NextResponse.json(
        { error: "clientId et montant entier positif sont requis." },
        { status: 400 }
      );
    }

    const client = await prisma.fiche_Client.findUnique({ where: { id: clientId } });
    if (!client) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const pointsAvant = client.pointsTotal ?? 0;
    const pointsTotal = pointsAvant + pointsDepenses;
    if (!Number.isSafeInteger(pointsTotal)) {
      return NextResponse.json({ error: "Le total de points est trop élevé." }, { status: 400 });
    }

    const niveauAvant = client.level ?? 0;
    const niveau = Math.floor(pointsTotal / POINTS_PAR_NIVEAU);

    await prisma.fiche_Client.update({
      where: { id: clientId },
      data: { pointsTotal, level: niveau },
    });

    console.info(
      `[NIVEAU] +${pointsDepenses} points dépensés | ${client.code_Reference} | niveau ${niveauAvant} → ${niveau} | raison: ${typeof body.raison === "string" ? body.raison : "—"}`
    );

    return NextResponse.json({
      success: true,
      client: {
        id: client.id,
        code: client.code_Reference,
        nomPrenom: client.nom_Prenom,
      },
      pointsAjoutes: pointsDepenses,
      pointsAvant,
      pointsTotal,
      niveauAvant,
      niveau,
      niveauAugmente: niveau > niveauAvant,
      pointsParNiveau: POINTS_PAR_NIVEAU,
      pointsAvantProchainNiveau: POINTS_PAR_NIVEAU - (pointsTotal % POINTS_PAR_NIVEAU),
    });
  } catch (error) {
    console.error("[NIVEAU] Erreur :", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
