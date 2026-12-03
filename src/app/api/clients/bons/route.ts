import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { VALEUR_BON } from "@/constants";
import { toPositiveInteger } from "@/lib/loyalty";
import { adjustClientVouchers, LoyaltyConflictError } from "@/lib/services/clientService";

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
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

    const result = await prisma.$transaction((tx) => adjustClientVouchers(tx, {
      clientId,
      operation,
      amount: montant,
    }));

    if (!result) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const { client, bonsAvant, bonsDisponibles, deltaReel } = result;

    console.info(
      `[BONS] ${operation} ${deltaReel} bon(s) | ${client.code_Reference} | ${bonsAvant} → ${bonsDisponibles}`,
    );

    return NextResponse.json({
      success: true,
      client: {
        id: client.id,
        code: client.code_Reference,
        nomPrenom: client.nom_Prenom,
      },
      operation,
      delta: operation === "ajouter" ? `+${deltaReel}` : `-${deltaReel}`,
      bonsAvant,
      bonsDisponibles,
      valeurUnitaire: VALEUR_BON,
    });
  } catch (error) {
    if (error instanceof LoyaltyConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error("[BONS] Erreur :", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
