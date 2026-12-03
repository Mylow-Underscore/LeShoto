import { Prisma, type Fiche_Client } from "@prisma/client";
import { calculateLevel, pointsFromCents } from "@/lib/loyalty";

export type PointsOperation = "ajouter" | "retirer";
type Tx = Prisma.TransactionClient;

type OrderForLoyalty = {
  id: number;
  clientCode: string;
  total: number;
};

export class LoyaltyConflictError extends Error {
  constructor(message = "Le solde a été modifié par une autre opération. Réessaie.") {
    super(message);
    this.name = "LoyaltyConflictError";
  }
}

export class InsufficientPointsError extends Error {
  constructor() {
    super("Le solde du client est insuffisant pour annuler les points de cette commande.");
    this.name = "InsufficientPointsError";
  }
}

async function updateClientAtomically(
  tx: Tx,
  client: Fiche_Client,
  data: Prisma.Fiche_ClientUpdateManyMutationInput,
) {
  const result = await tx.fiche_Client.updateMany({
    where: {
      id: client.id,
      points_Fidelite: client.points_Fidelite,
      pointsTotal: client.pointsTotal,
      achats: client.achats,
      bonus_Acquis: client.bonus_Acquis,
      level: client.level,
    },
    data,
  });

  if (result.count !== 1) throw new LoyaltyConflictError();
}

export async function adjustClientPoints(
  tx: Tx,
  {
    clientId,
    operation,
    amount,
    reason,
  }: {
    clientId: number;
    operation: PointsOperation;
    amount: number;
    reason?: string;
  },
) {
  const client = await tx.fiche_Client.findUnique({ where: { id: clientId } });
  if (!client) return null;

  const ancienTotal = client.points_Fidelite;
  const nouveauTotal = operation === "ajouter"
    ? ancienTotal + amount
    : Math.max(0, ancienTotal - amount);
  const deltaReel = operation === "ajouter" ? amount : ancienTotal - nouveauTotal;
  const pointsTotal = client.pointsTotal + (operation === "ajouter" ? deltaReel : 0);
  const level = calculateLevel(pointsTotal);

  if (deltaReel === 0) {
    return { client, ancienTotal, nouveauTotal, deltaReel, pointsTotal, level };
  }

  await updateClientAtomically(tx, client, {
    points_Fidelite: nouveauTotal,
    pointsTotal,
    level,
  });

  await tx.logs_Points_Fidelite.create({
    data: {
      clientCode: client.code_Reference,
      pointsGagnes: operation === "ajouter" ? deltaReel : 0,
      pointsUtilises: operation === "retirer" ? deltaReel : 0,
      description: reason?.trim()
        || `Points ${operation === "ajouter" ? "ajoutés" : "retirés"} via l'administration`,
    },
  });

  return { client, ancienTotal, nouveauTotal, deltaReel, pointsTotal, level };
}

export async function adjustClientVouchers(
  tx: Tx,
  {
    clientId,
    operation,
    amount,
  }: {
    clientId: number;
    operation: PointsOperation;
    amount: number;
  },
) {
  const client = await tx.fiche_Client.findUnique({ where: { id: clientId } });
  if (!client) return null;

  const bonsAvant = client.bonus_Acquis;
  const bonsDisponibles = operation === "ajouter"
    ? bonsAvant + amount
    : Math.max(0, bonsAvant - amount);

  if (!Number.isSafeInteger(bonsDisponibles)) throw new LoyaltyConflictError("Le nombre de bons est trop élevé.");

  await updateClientAtomically(tx, client, { bonus_Acquis: bonsDisponibles });

  return {
    client,
    bonsAvant,
    bonsDisponibles,
    deltaReel: operation === "ajouter" ? amount : bonsAvant - bonsDisponibles,
  };
}

export async function creditRecoveredOrder(tx: Tx, commande: OrderForLoyalty) {
  const points = pointsFromCents(commande.total);
  if (points === 0) return null;

  const client = await tx.fiche_Client.findUnique({
    where: { code_Reference: commande.clientCode },
  });
  if (!client) throw new LoyaltyConflictError("Le client associé à la commande est introuvable.");

  const nouveauTotal = client.points_Fidelite + points;
  const pointsTotal = client.pointsTotal + points;
  const level = calculateLevel(pointsTotal);

  await updateClientAtomically(tx, client, {
    points_Fidelite: nouveauTotal,
    pointsTotal,
    level,
    achats: client.achats + 1,
  });

  await tx.logs_Points_Fidelite.create({
    data: {
      clientCode: client.code_Reference,
      pointsGagnes: points,
      pointsUtilises: 0,
      description: `Points crédités après récupération de la commande #${commande.id}`,
    },
  });

  return { client, points, nouveauTotal, pointsTotal, level };
}

export async function reverseRecoveredOrder(tx: Tx, commande: OrderForLoyalty) {
  const points = pointsFromCents(commande.total);
  if (points === 0) return null;

  const client = await tx.fiche_Client.findUnique({
    where: { code_Reference: commande.clientCode },
  });
  if (!client) throw new LoyaltyConflictError("Le client associé à la commande est introuvable.");
  if (client.points_Fidelite < points) throw new InsufficientPointsError();

  const nouveauTotal = client.points_Fidelite - points;
  const pointsTotal = Math.max(0, client.pointsTotal - points);
  const level = calculateLevel(pointsTotal);

  await updateClientAtomically(tx, client, {
    points_Fidelite: nouveauTotal,
    pointsTotal,
    level,
    achats: Math.max(0, client.achats - 1),
  });

  await tx.logs_Points_Fidelite.create({
    data: {
      clientCode: client.code_Reference,
      pointsGagnes: 0,
      pointsUtilises: points,
      description: `Points retirés après changement de statut de la commande #${commande.id}`,
    },
  });

  return { client, points, nouveauTotal, pointsTotal, level };
}
