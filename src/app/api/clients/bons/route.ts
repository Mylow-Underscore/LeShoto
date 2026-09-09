import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { VALEUR_BON } from "@/constants";

type Operation = "ajouter" | "retirer";

function toPositiveInteger(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;

  const normalized = String(value).trim();
  if (!/^\d+$/.test(normalized)) return null;

  const amount = Number(normalized);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    let body: { clientId?: unknown; operation?: unknown; montant?: unknown; raison?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Corps de requête JSON invalide." }, { status: 400 });
    }

    const clientId = toPositiveInteger(body.clientId);
    const montant = toPositiveInteger(body.montant);
    const operation = body.operation as Operation;

    if (!clientId || !montant || !["ajouter", "retirer"].includes(operation)) {
      return NextResponse.json(
        { error: "clientId, operation (ajouter ou retirer) et montant entier positif sont requis." },
        { status: 400 }
      );
    }

    const client = await prisma.fiche_Client.findUnique({ where: { id: clientId } });
    if (!client) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    // Les anciennes fiches utilisent "Aucun" : elles sont considérées comme ayant 0 bon.
    const bonsAvant = toPositiveInteger(client.bonus_Acquis) ?? 0;
    const bonsDisponibles = operation === "ajouter"
      ? bonsAvant + montant
      : Math.max(0, bonsAvant - montant);
    if (!Number.isSafeInteger(bonsDisponibles)) {
      return NextResponse.json({ error: "Le nombre de bons est trop élevé." }, { status: 400 });
    }
    const deltaReel = operation === "ajouter" ? montant : bonsAvant - bonsDisponibles;

    await prisma.fiche_Client.update({
      where: { id: clientId },
      data: { bonus_Acquis: String(bonsDisponibles) },
    });

    console.info(
      `[BONS] ${operation} ${deltaReel} bon(s) | ${client.code_Reference} | ${bonsAvant} → ${bonsDisponibles} | raison: ${typeof body.raison === "string" ? body.raison : "—"}`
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
    console.error("[BONS] Erreur :", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
