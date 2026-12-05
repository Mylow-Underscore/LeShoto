export const POINTS_PER_LEVEL = 1000;
export const POINTS_PER_EURO = 10;

export function calculateLevel(pointsTotal: number): number {
  return Math.floor(Math.max(0, pointsTotal) / POINTS_PER_LEVEL);
}

export function pointsFromCents(totalCents: number): number {
  if (!Number.isSafeInteger(totalCents) || totalCents <= 0) return 0;
  return Math.floor(totalCents / 100) * POINTS_PER_EURO;
}

export function toPositiveInteger(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;

  const normalized = String(value).trim();
  if (!/^\d+$/.test(normalized)) return null;

  const amount = Number(normalized);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export function parseEuroAmountToCents(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;

  const normalized = String(value).trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?€?$/.test(normalized)) return null;

  const [euros, decimals = ""] = normalized.replace(/€$/, "").split(".");
  const cents = Number(euros) * 100 + Number(decimals.padEnd(2, "0"));

  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}
