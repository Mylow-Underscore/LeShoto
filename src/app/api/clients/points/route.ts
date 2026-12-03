import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { POINTS_BON, VALEUR_BON } from "@/constants";
import { toPositiveInteger } from "@/lib/loyalty";
import { adjustClientPoints, LoyaltyConflictError } from "@/lib/services/clientService";

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const body = await req.json();
    const clientId = toPositiveInteger(body.clientId);
    const montant = toPositiveInteger(body.montant);
    const operation = body.operation;

    if (!clientId || !montant || !["ajouter", "retirer"].includes(operation)) {
      return NextResponse.json(
        { error: "clientId, operation (ajouter ou retirer) et montant entier positif sont requis." },
        { status: 400 },
      );
    }

    const result = await prisma.$transaction((tx) => adjustClientPoints(tx, {
      clientId,
      operation,
      amount: montant,
      reason: typeof body.raison === "string" ? body.raison : undefined,
    }));

    if (!result) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const { client, ancienTotal, nouveauTotal, deltaReel, pointsTotal, level } = result;
    const bonsAvant = Math.floor(ancienTotal / POINTS_BON);
    const bonsApres = Math.floor(nouveauTotal / POINTS_BON);
    const pointsRestants = nouveauTotal % POINTS_BON;

    console.info(
      `[POINTS] ${operation} ${deltaReel}pts | ${client.code_Reference} | ${ancienTotal} → ${nouveauTotal} | ${pointsTotal}`,
    );

    return NextResponse.json({
      success: true,
      code: client.code_Reference,
      nomPrenom: client.nom_Prenom,
      ancienTotal,
      nouveauTotal,
      pointsTotal,
      niveau: level,
      delta: operation === "ajouter" ? `+${deltaReel}` : `-${deltaReel}`,
      bonDachatDisponibles: bonsApres,
      nouveauBon: bonsApres > bonsAvant,
      pointsRestants,
      prochainBon: POINTS_BON - pointsRestants,
      valeurBon: VALEUR_BON,
    });
  } catch (error) {
    if (error instanceof LoyaltyConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error("[POINTS] Error:", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
