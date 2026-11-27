import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { POINTS_BON, VALEUR_BON } from "@/constants";

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    const body = await req.json();
    const { clientId, operation, montant, raison } = body;

    if (!clientId || !operation || !montant) {
      return NextResponse.json({ error: "clientId, operation et montant sont requis." }, { status: 400 });
    }

    if (!["ajouter", "retirer"].includes(operation)) {
      return NextResponse.json({ error: "Opération invalide. Valeurs acceptées : ajouter, retirer." }, { status: 400 });
    }

    const delta = parseInt(String(montant), 10);
    if (isNaN(delta) || delta <= 0) {
      return NextResponse.json({ error: "Le montant doit être un entier positif." }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const client = await tx.fiche_Client.findUnique({ where: { id: Number(clientId) } });
      if (!client) return null;

      const ancienTotal = parseInt(client.points_Fidelite ?? "0", 10) || 0;
      const nouveauTotal = operation === "ajouter"
        ? ancienTotal + delta
        : Math.max(0, ancienTotal - delta);
      const deltaReel = operation === "ajouter" ? delta : ancienTotal - nouveauTotal;

      // pointsTotal est le cumul des points gagnés : un retrait de solde ne le diminue pas.
      const pointsTotal = (client.pointsTotal ?? 0) + (operation === "ajouter" ? deltaReel : 0);
      const level = Math.floor(pointsTotal / 1000);

      await tx.fiche_Client.update({
        where: { id: client.id },
        data: { points_Fidelite: nouveauTotal.toString(), pointsTotal, level },
      });

      await tx.logs_Points_Fidelite.create({
        data: {
          clientCode: client.code_Reference,
          pointsGagnes: operation === "ajouter" ? deltaReel : 0,
          pointsUtilises: operation === "retirer" ? deltaReel : 0,
          description: typeof raison === "string" && raison.trim()
            ? raison.trim()
            : `Points ${operation === "ajouter" ? "ajoutés" : "retirés"} via l'administration`,
        },
      });

      return { client, ancienTotal, nouveauTotal, deltaReel, pointsTotal };
    });

    if (!result) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const { client, ancienTotal, nouveauTotal, deltaReel, pointsTotal } = result;

    const bonsAvant = Math.floor(ancienTotal / POINTS_BON);
    const bonsApres = Math.floor(nouveauTotal / POINTS_BON);
    const nouveauBon = bonsApres > bonsAvant;
    const pointsRestants = nouveauTotal % POINTS_BON;
    const prochainBon = POINTS_BON - pointsRestants;

    console.log(
      `[POINTS] ${operation} ${deltaReel}pts | ${client.code_Reference} | ${ancienTotal} → ${nouveauTotal} | ${pointsTotal} | raison: ${raison ?? "—"}`
    );

    return NextResponse.json({
      success: true,
      code: client.code_Reference,
      nomPrenom: client.nom_Prenom,
      ancienTotal,
      nouveauTotal,
      pointsTotal,
      delta: operation === "ajouter" ? `+${deltaReel}` : `-${deltaReel}`,
      bonDachatDisponibles: bonsApres,
      nouveauBon,
      pointsRestants,
      prochainBon,
      valeurBon: VALEUR_BON,
    });
  } catch (error) {
    console.error("[POINTS] Error:", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
