import { NextResponse, NextRequest } from 'next/server';
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.clientId) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }

    if (!session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const { id } = await req.json();

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Identifiant client invalide" }, { status: 400 });
    }

    const client = await prisma.fiche_Client.findUnique({
      where: { id },
    });

    if (!client) {
      return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
    }

    await prisma.fiche_Client.delete({ where: { id } });

    return NextResponse.json({ success: true, id: client.id, deleted: true });
  } catch (error) {
    console.error("Delete client error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
