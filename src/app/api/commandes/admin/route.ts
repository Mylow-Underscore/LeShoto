import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { isOrderStatus } from "@/types/api";
import { toPositiveInteger } from "@/lib/loyalty";
import {
  creditRecoveredOrder,
  InsufficientPointsError,
  LoyaltyConflictError,
  reverseRecoveredOrder,
} from "@/lib/services/clientService";

export async function GET() {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const commandes = await prisma.commande.findMany({
      orderBy: { createdAt: "desc" },
      include: { lignes: true },
    });
    return NextResponse.json({ commandes });
  } catch (error) {
    console.error("List admin commandes error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const body = await req.json();
    const id = toPositiveInteger(body.id);
    const statut = body.statut;

    if (!id || !isOrderStatus(statut)) {
      return NextResponse.json({ error: "Commande ou statut invalide" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const commande = await tx.commande.findUnique({
        where: { id },
        include: { lignes: true },
      });
      if (!commande) return null;

      if (commande.statut === statut) {
        return { commande, loyalty: null, direction: "none" as const };
      }

      const statusUpdate = await tx.commande.updateMany({
        where: { id, statut: commande.statut },
        data: { statut },
      });
      if (statusUpdate.count !== 1) {
        throw new LoyaltyConflictError("La commande vient d’être modifiée. Recharge-la avant de réessayer.");
      }

      let loyalty: Awaited<ReturnType<typeof creditRecoveredOrder>> = null;
      let direction: "credit" | "reverse" | "none" = "none";

      if (statut === "recuperee") {
        loyalty = await creditRecoveredOrder(tx, commande);
        direction = "credit";
      } else if (commande.statut === "recuperee") {
        loyalty = await reverseRecoveredOrder(tx, commande);
        direction = "reverse";
      }

      const updated = await tx.commande.findUniqueOrThrow({
        where: { id },
        include: { lignes: true },
      });

      return { commande: updated, loyalty, direction };
    });

    if (!result) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    const points = result.loyalty?.points ?? 0;

    return NextResponse.json({
      success: true,
      commande: result.commande,
      pointsCredites: result.direction === "credit" ? points : 0,
      pointsRetires: result.direction === "reverse" ? points : 0,
      nouveauTotal: result.loyalty?.nouveauTotal,
      pointsTotal: result.loyalty?.pointsTotal,
      niveau: result.loyalty?.level,
      message: result.direction === "credit"
        ? `+${points} pts crédités à ${result.commande.clientNom}`
        : result.direction === "reverse"
          ? `${points} pts retirés à ${result.commande.clientNom}`
          : undefined,
    });
  } catch (error) {
    if (error instanceof InsufficientPointsError || error instanceof LoyaltyConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error("Update admin commande error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
