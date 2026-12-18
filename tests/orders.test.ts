import { describe, expect, it } from "vitest";
import { formatPrice, getProductById, PRODUCTS } from "@/lib/catalog";
import { createOnlineOrderKey, isUniqueConstraintError, parseIdempotencyKey } from "@/lib/orders";
import type { PanierSessionItem } from "@/lib/session";

const cart: PanierSessionItem[] = [
  {
    id: "item-b",
    productId: "sticker-pack",
    categorie: "Goodies",
    produit: "Pack de stickers",
    modele: null,
    quantite: 1,
    prix: "4,90€",
    personnalise: false,
    noteClient: null,
  },
  {
    id: "item-a",
    productId: "coque-custom",
    categorie: "Coques",
    produit: "Coque personnalisée",
    modele: null,
    quantite: 2,
    prix: "24,90€",
    personnalise: true,
    noteClient: null,
  },
];

describe("catalogue", () => {
  it("contient des identifiants uniques et des prix entiers", () => {
    expect(new Set(PRODUCTS.map((product) => product.id)).size).toBe(PRODUCTS.length);
    expect(PRODUCTS.every((product) => Number.isSafeInteger(product.priceCents) && product.priceCents > 0)).toBe(true);
    expect(formatPrice(5470)).toBe("54,70€");
    expect(getProductById("inconnu")).toBeUndefined();
  });
});

describe("idempotence des commandes", () => {
  it("retrouve la même empreinte même si les articles changent d'ordre", () => {
    expect(createOnlineOrderKey(42, cart, null)).toBe(
      createOnlineOrderKey(42, [...cart].reverse(), null),
    );
  });

  it("change l'empreinte si le client, le panier ou la note change", () => {
    const initial = createOnlineOrderKey(42, cart, null);
    expect(createOnlineOrderKey(43, cart, null)).not.toBe(initial);
    expect(createOnlineOrderKey(42, cart, "Sans oignons")).not.toBe(initial);
    expect(createOnlineOrderKey(42, cart.slice(1), null)).not.toBe(initial);
  });

  it("valide les clés et reconnaît les erreurs Prisma de contrainte unique", () => {
    const key = createOnlineOrderKey(42, cart, null);
    expect(parseIdempotencyKey(key)).toBe(key);
    expect(parseIdempotencyKey("abc")).toBeNull();
    expect(isUniqueConstraintError({ code: "P2002" })).toBe(true);
    expect(isUniqueConstraintError(new Error("autre"))).toBe(false);
  });
});
