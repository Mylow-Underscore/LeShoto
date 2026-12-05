import { POINTS_BON, VALEUR_BON } from "@/constants";

export function getCurrentMonthRange(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return { start, end };
}

export function loyaltyPointsToEuroCents(points: number): number {
  if (!Number.isFinite(points) || points <= 0) return 0;
  return Math.round((points / POINTS_BON) * VALEUR_BON * 100);
}
