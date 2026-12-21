import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { isOrderChannel, isOrderStatus, type OrderChannel } from "@/types/api";
import { toPositiveInteger } from "@/lib/loyalty";
import { parseVariantProductId } from "@/lib/boutiqueCatalog";
import {
  creditRecoveredOrder,
  InsufficientPointsError,
  LoyaltyConflictError,
  reverseRecoveredOrder,
} from "@/lib/services/clientService";

function withChannel<T extends object>(commande: T, canal: OrderChannel) {
  const lignes = "lignes" in commande
    ? (commande as T & { lignes: unknown }).lignes
    : [];
  return { ...commande, canal, lignes };
}

async function findOrder(tx: Prisma.TransactionClient, id: number, canal: OrderChannel) {
  if (canal === "en_ligne") {
    return tx.commandeEnLigne.findUnique({ where: { id }, include: { lignes: true } });
  }
  return tx.commandeSurPlace.findUnique({ where: { id } });
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const [onlineOrders, onsiteOrders] = await Promise.all([
      prisma.commandeEnLigne.findMany({
        orderBy: { createdAt: "desc" },
        include: { lignes: true },
      }),
      prisma.commandeSurPlace.findMany({ orderBy: { createdAt: "desc" } }),
    ]);

    const commandes = [
      ...onlineOrders.map((commande) => withChannel(commande, "en_ligne")),
      ...onsiteOrders.map((commande) => withChannel(commande, "sur_place")),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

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
    const canal = body.canal;

    if (!id || !isOrderStatus(statut) || !isOrderChannel(canal)) {
      return NextResponse.json({ error: "Commande, statut ou canal invalide" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const commande = await findOrder(tx, id, canal);
      if (!commande) return null;

      if (commande.statut === statut) {
        return { commande: withChannel(commande, canal), loyalty: null, direction: "none" as const };
      }

      const statusUpdate = canal === "en_ligne"
        ? await tx.commandeEnLigne.updateMany({ where: { id, statut: commande.statut }, data: { statut } })
        : await tx.commandeSurPlace.updateMany({ where: { id, statut: commande.statut }, data: { statut } });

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

      // La validation (passage à « confirmee ») d'une commande en ligne retire du stock
      // la quantité commandée. Transactionnel : un stock insuffisant annule toute la validation.
      if (statut === "confirmee" && canal === "en_ligne") {
        const lignes = (commande as Prisma.CommandeEnLigneGetPayload<{ include: { lignes: true } }>).lignes;
        for (const ligne of lignes) {
          if (!ligne.productId) continue;
          const variant = parseVariantProductId(ligne.productId);
          if (!variant) continue;
          const stock = variant.kind === "manga"
            ? await tx.manga.findUnique({
                where: { publisher_title_tome: { publisher: variant.publisher, title: variant.title, tome: variant.tome } },
                select: { stockId: true },
              })
            : await tx.coque.findUnique({
                where: { brand_model: { brand: variant.brand, model: variant.model } },
                select: { stockId: true },
              });
          if (!stock) continue;
          const { count } = await tx.stock.updateMany({
            where: { id: stock.stockId, quantity: { gte: ligne.quantite } },
            data: { quantity: { decrement: ligne.quantite } },
          });
          if (count === 0) throw new Error("stock_insuffisant");
        }
      }

      const updated = canal === "en_ligne"
        ? await tx.commandeEnLigne.findUniqueOrThrow({ where: { id }, include: { lignes: true } })
        : await tx.commandeSurPlace.findUniqueOrThrow({ where: { id } });

      return { commande: withChannel(updated, canal), loyalty, direction };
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
    if (error instanceof Error && error.message === "stock_insuffisant") {
      return NextResponse.json({ error: "Stock insuffisant pour valider cette commande." }, { status: 409 });
    }

    console.error("Update admin commande error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
