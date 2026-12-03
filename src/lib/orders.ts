import { createHash } from "node:crypto";
import type { PanierSessionItem } from "@/lib/session";

export function createOnlineOrderKey(
  clientId: number,
  items: PanierSessionItem[],
  noteGlobale: string | null,
): string {
  const normalizedItems = items
    .map((item) => ({
      id: item.id,
      productId: item.productId,
      categorie: item.categorie,
      produit: item.produit,
      modele: item.modele,
      quantite: item.quantite,
      noteClient: item.noteClient,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const hash = createHash("sha256")
    .update(JSON.stringify({ clientId, items: normalizedItems, noteGlobale }))
    .digest("hex");

  return `online:${hash}`;
}

export function parseIdempotencyKey(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const key = value.trim();
  return /^[A-Za-z0-9:_-]{8,128}$/.test(key) ? key : null;
}

export function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object"
    && error !== null
    && "code" in error
    && (error as { code?: unknown }).code === "P2002";
}
