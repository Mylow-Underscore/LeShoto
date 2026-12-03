import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { parseEuroAmountToCents } from "@/lib/loyalty";
import { isUniqueConstraintError, parseIdempotencyKey } from "@/lib/orders";
import {
  creditRecoveredOrder,
  LoyaltyConflictError,
} from "@/lib/services/clientService";

const MAX_DETAILS_LENGTH = 1000;

type OrderWithLines = Prisma.CommandeGetPayload<{ include: { lignes: true } }>;
type OnsiteOrderResult = {
  commande: OrderWithLines;
  loyalty: Awaited<ReturnType<typeof creditRecoveredOrder>>;
  duplicate: boolean;
};

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin || !session.clientId) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Corps de requête JSON invalide." }, { status: 400 });
    }

    const codeClient = typeof body.codeclient === "string" ? body.codeclient.trim().toUpperCase() : "";
    const details = typeof body.details === "string" ? body.details.trim() : "";
    const totalCents = parseEuroAmountToCents(body.points);
    const suppliedKey = body.idempotencyKey === undefined ? null : parseIdempotencyKey(body.idempotencyKey);

    if (!codeClient || !details || !totalCents || details.length > MAX_DETAILS_LENGTH) {
      return NextResponse.json(
        { error: "Code client, détail et montant de commande valide sont requis (1 000 caractères maximum)." },
        { status: 400 },
      );
    }
    if (body.idempotencyKey !== undefined && !suppliedKey) {
      return NextResponse.json({ error: "Clé d'idempotence invalide." }, { status: 400 });
    }

    const idempotencyKey = suppliedKey ?? `onsite:${session.clientId}:${crypto.randomUUID()}`;
    const matchesRequest = (commande: OrderWithLines) => commande.clientCode === codeClient
      && commande.total === totalCents
      && commande.noteGlobale === details;

    let result: OnsiteOrderResult;

    try {
      result = await prisma.$transaction(async (tx): Promise<OnsiteOrderResult> => {
        const existing = await tx.commande.findUnique({
          where: { idempotencyKey },
          include: { lignes: true },
        });

        if (existing) {
          if (!matchesRequest(existing)) {
            throw new LoyaltyConflictError("Cette clé d'idempotence a déjà été utilisée pour une autre commande.");
          }
          return { commande: existing, loyalty: null, duplicate: true };
        }

        const client = await tx.fiche_Client.findUnique({ where: { code_Reference: codeClient } });
        if (!client) throw new Error("CLIENT_NOT_FOUND");

        const commande = await tx.commande.create({
          data: {
            clientCode: client.code_Reference,
            clientNom: client.nom_Prenom,
            clientEmail: client.email,
            clientTel: client.tel,
            total: totalCents,
            statut: "recuperee",
            noteGlobale: details,
            idempotencyKey,
          },
          include: { lignes: true },
        });

        const loyalty = await creditRecoveredOrder(tx, commande);
        return { commande, loyalty, duplicate: false };
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;

      const existing = await prisma.commande.findUnique({
        where: { idempotencyKey },
        include: { lignes: true },
      });
      if (!existing) throw error;
      if (!matchesRequest(existing)) {
        throw new LoyaltyConflictError("Cette clé d'idempotence a déjà été utilisée pour une autre commande.");
      }
      result = { commande: existing, loyalty: null, duplicate: true };
    }

    return NextResponse.json({
      success: true,
      commande: result.commande,
      duplicate: result.duplicate,
      pointsCredites: result.loyalty?.points ?? 0,
      pointsFidelite: result.loyalty?.nouveauTotal,
      pointsTotal: result.loyalty?.pointsTotal,
      niveau: result.loyalty?.level,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "CLIENT_NOT_FOUND") {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }
    if (error instanceof LoyaltyConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error("[COMMANDE CLIENT] Erreur :", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
