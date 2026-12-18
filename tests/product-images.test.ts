import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/lib/catalog";
import { UNIVERS_PANELS_DATA } from "@/constants";
import { shotoImageLoader } from "@/lib/imageLoader";

function imageExists(src: string, width: number) {
  const filename = shotoImageLoader({ src, width });
  return existsSync(path.join(process.cwd(), "public", filename));
}

describe("images des produits", () => {
  it("associe chaque produit à une image optimisée et à un texte alternatif", () => {
    for (const product of PRODUCTS) {
      expect(product.imageAlt.length).toBeGreaterThan(20);
      for (const width of [480, 960, 1600]) {
        expect(imageExists(product.image, width), `${product.id} ${width}`).toBe(true);
      }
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
      expect(imageExists(panel.image, 1600), panel.title).toBe(true);
    }
  });
});
