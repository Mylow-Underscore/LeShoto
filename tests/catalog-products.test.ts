import { describe, expect, it } from "vitest";
import { getProductById, PRODUCTS } from "@/lib/catalog";

describe("catalogue de la boutique", () => {
  it("retire les articles demandés et ajoute le manga au bon prix", () => {
    expect(PRODUCTS.map((product) => product.id)).not.toContain("coque-shoto");
    expect(PRODUCTS.map((product) => product.id)).not.toContain("coque-anime");
    expect(PRODUCTS.map((product) => product.id)).not.toContain("figurine-mystere");
    expect(getProductById("manga")).toMatchObject({
      name: "Manga",
      category: "Mangas",
      priceCents: 790,
    });
  });

  it("conserve l'identifiant du porte-clés tout en simplifiant son nom", () => {
    expect(getProductById("porte-cle-shoto")?.name).toBe("Porte-clès");
  });
});
