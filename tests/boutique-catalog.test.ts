import { describe, expect, it } from "vitest";
import {
  buildCatalogCoverUrl,
  groupMangasByFirstVolume,
  parseVariantProductId,
  staticCatalogItem,
} from "@/lib/boutiqueCatalog";
import { PRODUCTS } from "@/lib/catalog";

describe("catalogue de boutique", () => {
  it("conserve le premier tome de chaque série", () => {
    const mangas = [
      { title: "Berserk", tome: 3, publisher: "hachette", coverKey: null, stock: { quantity: 1, reserved: 0, priceCents: 900 } },
      { title: "Berserk", tome: 1, publisher: "hachette", coverKey: "manga/hachette/berserk/1.webp", stock: { quantity: 2, reserved: 1, priceCents: 800 } },
      { title: "Berserk", tome: 2, publisher: "hachette", coverKey: null, stock: { quantity: 1, reserved: 0, priceCents: 850 } },
    ];

    expect(groupMangasByFirstVolume(mangas)).toEqual([mangas[1]]);
  });

  it("relit les identifiants de variantes contenant des deux-points dans le titre", () => {
    expect(parseVariantProductId("manga:hachette:Cover: Exemple:1")).toEqual({
      kind: "manga",
      publisher: "hachette",
      title: "Cover: Exemple",
      tome: 1,
    });
    expect(parseVariantProductId("coque:apple:iphone-11")).toEqual({
      kind: "coque",
      brand: "apple",
      model: "iphone-11",
    });
    expect(parseVariantProductId("manga:hachette:sans-tome")).toBeNull();
  });

  it("construit une URL de couverture sécurisée et conserve les produits statiques", () => {
    expect(buildCatalogCoverUrl("manga/hachette/berserk/1.webp"))
      .toBe("/api/boutique/cover?key=manga%2Fhachette%2Fberserk%2F1.webp");
    expect(buildCatalogCoverUrl(null)).toBe("");
    expect(staticCatalogItem(PRODUCTS[0])).toMatchObject({ id: "manga", category: "Mangas" });
  });
});