import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/lib/catalog";
import { UNIVERS_PANELS_DATA } from "@/constants";

// Les assets statiques sont servis depuis S3 (préfixe site/) ;
// on vérifie que chaque produit/panneau référence bien un asset S3.
function isS3SiteAsset(src: string): boolean {
  return src.includes("/site/") && /\.(webp|jpe?g|png)$/.test(src);
}

describe("images des produits", () => {
  it("associe chaque produit à une image S3 et à un texte alternatif", () => {
    for (const product of PRODUCTS) {
      expect(product.imageAlt.length).toBeGreaterThan(20);
      expect(isS3SiteAsset(product.image), product.id).toBe(true);
    }
  });
});

describe("images des panneaux Univers", () => {
  it("illustre les mangas, les goodies et les figurines", () => {
    expect(UNIVERS_PANELS_DATA.map((panel) => panel.sub)).toEqual([
      "Manga",
      "& Accessoires",
      "& Collections",
    ]);

    for (const panel of UNIVERS_PANELS_DATA) {
      expect(isS3SiteAsset(panel.image), panel.title).toBe(true);
    }
  });
});