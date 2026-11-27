import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const POINTS_PAR_NIVEAU = 1000;

function parseMontant(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;

  const normalized = String(value).trim().replace(",", ".").replace("€", "");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;

  const montant = Number(normalized);
  return Number.isFinite(montant) && montant > 0 ? montant : null;
}

/** Crée une commande réglée sur place et crédite immédiatement les points du client. */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    let body: { codeclient?: unknown; points?: unknown; details?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Corps de requête JSON invalide." }, { status: 400 });
    }

    const codeClient = typeof body.codeclient === "string" ? body.codeclient.trim() : "";
    const details = typeof body.details === "string" ? body.details.trim() : "";
    const montant = parseMontant(body.points);
    if (!codeClient || !details || !montant) {
      return NextResponse.json(
        { error: "Code client, détail et montant de commande valide sont requis." },
        { status: 400 }
      );
    }

    const pointsCredites = Math.floor(montant);
    const result = await prisma.$transaction(async (tx) => {
      const client = await tx.fiche_Client.findUnique({ where: { code_Reference: codeClient } });
      if (!client) return null;

      const pointsFideliteAvant = Number.parseInt(client.points_Fidelite ?? "0", 10) || 0;
      const pointsTotalAvant = client.pointsTotal ?? 0;
      const pointsFidelite = pointsFideliteAvant + pointsCredites;
      const pointsTotal = pointsTotalAvant + pointsCredites;
      const niveau = Math.floor(pointsTotal / POINTS_PAR_NIVEAU);
      const achats = (Number.parseInt(client.achats ?? "0", 10) || 0) + 1;

      const commande = await tx.commande.create({
        data: {
          clientCode: client.code_Reference,
          clientNom: client.nom_Prenom,
          clientEmail: client.email,
          clientTel: client.tel,
          total: `${montant.toFixed(2).replace(".", ",")}€`,
          statut: "recuperee",
          noteGlobale: details,
        },
      });

      await tx.fiche_Client.update({
        where: { id: client.id },
        data: {
          points_Fidelite: String(pointsFidelite),
          pointsTotal,
          level: niveau,
          achats: String(achats),
        },
      });

      await tx.logs_Points_Fidelite.create({
        data: {
          clientCode: client.code_Reference,
          pointsGagnes: pointsCredites,
          pointsUtilises: 0,
          description: `Points crédités pour une commande sur place #${commande.id}`,
        },
      });

      return { client, commande, pointsFidelite, pointsTotal, niveau };
    });

    if (!result) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      commande: result.commande,
      pointsCredites,
      pointsFidelite: result.pointsFidelite,
      pointsTotal: result.pointsTotal,
      niveau: result.niveau,
    });
  } catch (error) {
    console.error("[COMMANDE CLIENT] Erreur :", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
