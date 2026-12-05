import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.clientId) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }

    const client = await prisma.fiche_Client.findUnique({
      where: { id: session.clientId },
      select: { code_Reference: true },
    });

    if (!client) return NextResponse.json({ error: "Client introuvable" }, { status: 404 });

    const [onlineOrders, onsiteOrders] = await Promise.all([
      prisma.commandeEnLigne.findMany({
        where: { clientCode: client.code_Reference },
        orderBy: { createdAt: "desc" },
        include: { lignes: true },
      }),
      prisma.commandeSurPlace.findMany({
        where: { clientCode: client.code_Reference },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const commandes = [
      ...onlineOrders.map((commande) => ({ ...commande, canal: "en_ligne" })),
      ...onsiteOrders.map((commande) => ({ ...commande, canal: "sur_place", lignes: [] })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return NextResponse.json({ commandes });
  } catch (error) {
    console.error("List commandes error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
