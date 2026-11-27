import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const optionalText = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const body = await req.json();
    const id = Number(body.id);
    const nomPrenom = typeof body.nomPrenom === "string" ? body.nomPrenom.trim() : "";

    if (!Number.isSafeInteger(id) || id <= 0 || !nomPrenom) {
      return NextResponse.json({ error: "Client ou nom invalide." }, { status: 400 });
    }

    const client = await prisma.fiche_Client.update({
      where: { id },
      data: {
        nom_Prenom: nomPrenom,
        tel: optionalText(body.tel),
        email: optionalText(body.email),
      },
    });

    return NextResponse.json({ success: true, client });
  } catch (error) {
    console.error("Update client error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
