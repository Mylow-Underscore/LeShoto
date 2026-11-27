// src/services/clientService.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const calculateLevel = (points: number): number => {
  return Math.floor(points / 1000);
};

export async function updateClientPoints(clientId: number, amountToAdd: number) {
    const currentClient = await prisma.fiche_Client.findUnique({
        where: { id: clientId }
    });

    if (!currentClient) throw new Error("Client non trouvé");

    const newTotal = (currentClient.pointsTotal || 0) + amountToAdd;
    const newLevel = calculateLevel(newTotal);

    return await prisma.fiche_Client.update({
        where: { id: clientId },
        data: {
            pointsTotal: newTotal, 
            level: newLevel 
        }
    });
}

// export async function addHistoryPoints(
//   clientId: number,
//   pointsAdded: number,
//   reason?: string,
// ): Promise<void> {
//   try {
//     await prisma.logs_Points_Fidelite.create({
//       clientCode: clientId,
//       pointsGagnes: pointsAdded,
//       description: reason
//     });
//   } catch (error) {
//     console.error("Erreur lors de l'ajout de l'historique des points:", error);
//   }
// }

export async function addHistoryPoints(clientId: number, pointsAdded: number, reason?: string): Promise<void> {
  try {
    await prisma.logs_Points_Fidelite.create({
      clientCode: clientId,
      pointsGagnes: pointsAdded,
      description: reason
    });
  } catch (error) {
    console.error("Erreur lors de l'ajout de l'historique des points:", error);
  }
}
