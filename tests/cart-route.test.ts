import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  session: {
    isLoggedIn: true,
    code: "CLIENT-TEST",
    panier: [] as unknown[],
    save: vi.fn(async () => undefined),
  },
}));

vi.mock("@/lib/session", () => ({
  getSession: async () => mocks.session,
}));

import { POST } from "@/app/api/panier/route";

describe("POST /api/panier", () => {
  beforeEach(() => {
    mocks.session.isLoggedIn = true;
    mocks.session.panier = [];
    mocks.session.save.mockClear();
  });

  it("ignore le prix et les informations produit falsifiés par le navigateur", async () => {
    const request = new NextRequest("http://localhost/api/panier", {
      method: "POST",
      body: JSON.stringify({
        productId: "coque-custom",
        quantite: 2,
        prix: "0,01€",
        produit: "Produit falsifié",
        categorie: "Falsifié",
        personnalise: false,
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.item).toMatchObject({
      productId: "coque-custom",
      categorie: "Coques",
      produit: "Coque personnalisée",
      prix: "24,90€",
      quantite: 2,
      personnalise: true,
    });
    expect(mocks.session.save).toHaveBeenCalledOnce();
  });

  it("refuse un produit inconnu ou une quantité excessive", async () => {
    const unknownProduct = await POST(new NextRequest("http://localhost/api/panier", {
      method: "POST",
      body: JSON.stringify({ productId: "inconnu", quantite: 1 }),
    }));
    expect(unknownProduct.status).toBe(400);

    const excessiveQuantity = await POST(new NextRequest("http://localhost/api/panier", {
      method: "POST",
      body: JSON.stringify({ productId: "coque-custom", quantite: 21 }),
    }));
    expect(excessiveQuantity.status).toBe(400);
    expect(mocks.session.save).not.toHaveBeenCalled();
  });
});
