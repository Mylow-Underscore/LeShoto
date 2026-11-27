import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const POINTS_PAR_NIVEAU = 1000;

function pointsDepuisTotal(total: string | number): number {
  const montant = typeof total === "number"
    ? total
    : Number.parseFloat(total.replace(",", ".").replace("€", "").trim());
  return Number.isFinite(montant) && montant > 0 ? Math.floor(montant) : 0;
}
 
export async function GET() {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    const commandes = await prisma.commande.findMany({
      orderBy: { createdAt: "desc" },
      include: { lignes: true },
    });
    return NextResponse.json({ commandes });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
 
export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
 
    const { id, statut } = await req.json();
 
    const STATUTS_VALIDES = ["en_attente", "confirmee", "en_preparation", "prete", "recuperee", "annulee"];
    if (!STATUTS_VALIDES.includes(statut)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }
 
    const commande = await prisma.commande.findUnique({
      where: { id },
      include: { lignes: true },
    });
    if (!commande) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
 
    const ancienStatut = commande.statut;
 
    const updated = await prisma.commande.update({
      where: { id },
      data: { statut },
      include: { lignes: true },
    });
 
    if (statut === "recuperee" && ancienStatut !== "recuperee") {
      const total = parseFloat(commande.total.replace(",", ".").replace("€", "").trim());
      const pointsGagnes = pointsDepuisTotal(total);
 
      if (pointsGagnes > 0) {
        const client = await prisma.fiche_Client.findUnique({
          where: { code_Reference: commande.clientCode },
        });
 
        if (client) {
          const current = parseInt(client.points_Fidelite ?? "0", 10) || 0;
          const newPoints = current + pointsGagnes;
          const currentAchats = parseInt(client.achats ?? "0", 10) || 0;
          const pointsTotal = (client.pointsTotal ?? 0) + pointsGagnes;
          const niveau = Math.floor(pointsTotal / POINTS_PAR_NIVEAU);
 
          await prisma.fiche_Client.update({
            where: { code_Reference: commande.clientCode },
            data: {
              points_Fidelite: newPoints.toString(),
              achats: (currentAchats + 1).toString(),
              pointsTotal,
              level: niveau,
            },
          });

          await prisma.logs_Points_Fidelite.create({
            data: {
              clientCode: client.code_Reference,
              pointsGagnes,
              pointsUtilises: 0,
              description: `Points crédités après récupération de la commande #${commande.id}`,
            },
          });
 
          return NextResponse.json({
            success: true,
            commande: updated,
            pointsCredites: pointsGagnes,
            nouveauTotal: newPoints,
            pointsTotal,
            niveau,
            message: `+${pointsGagnes} pts crédités à ${commande.clientNom}`,
          });
        }
      }
    }
 
    if (ancienStatut === "recuperee" && statut !== "recuperee") {
      const total = parseFloat(commande.total.replace(",", ".").replace("€", "").trim());
      const pointsARetirer = pointsDepuisTotal(total);
 
      if (pointsARetirer > 0) {
        const client = await prisma.fiche_Client.findUnique({
          where: { code_Reference: commande.clientCode },
        });
 
        if (client) {
          const current = parseInt(client.points_Fidelite ?? "0", 10) || 0;
          const newPoints = Math.max(0, current - pointsARetirer);
          const pointsRetires = current - newPoints;
          const currentAchats = parseInt(client.achats ?? "0", 10) || 0;
          const pointsTotal = Math.max(0, (client.pointsTotal ?? 0) - pointsARetirer);
          const niveau = Math.floor(pointsTotal / POINTS_PAR_NIVEAU);
 
          await prisma.fiche_Client.update({
            where: { code_Reference: commande.clientCode },
            data: {
              points_Fidelite: newPoints.toString(),
              achats: Math.max(0, currentAchats - 1).toString(),
              pointsTotal,
              level: niveau,
            },
          });

          await prisma.logs_Points_Fidelite.create({
            data: {
              clientCode: client.code_Reference,
              pointsGagnes: 0,
              pointsUtilises: pointsRetires,
              description: `Points retirés après changement de statut de la commande #${commande.id}`,
            },
          });
        }
      }
    }
 
    return NextResponse.json({ success: true, commande: updated });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
