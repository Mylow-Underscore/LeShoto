import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isOrderChannel } from "@/types/api";
import { VENUE_LEAD_PHOTO, VENUE_PHOTOS } from "@/constants/venueGallery";
import { shotoImageLoader } from "@/lib/imageLoader";

describe("canaux de commande", () => {
  it("distingue uniquement les ventes en ligne et sur place", () => {
    expect(isOrderChannel("en_ligne")).toBe(true);
    expect(isOrderChannel("sur_place")).toBe(true);
    expect(isOrderChannel("autre")).toBe(false);
    expect(isOrderChannel(null)).toBe(false);
  });
});

describe("galerie du Shoto", () => {
  it("propose sept photos avec des textes alternatifs explicites", () => {
    const photos = [VENUE_LEAD_PHOTO, ...VENUE_PHOTOS];
    expect(photos).toHaveLength(7);
    expect(photos.every((photo) => photo.alt.length > 30)).toBe(true);
  });

  it("possède les trois tailles WebP pour chaque photo", () => {
    for (const photo of [VENUE_LEAD_PHOTO, ...VENUE_PHOTOS]) {
      for (const width of [480, 960, 1600]) {
        const filename = shotoImageLoader({ src: photo.src, width });
        expect(existsSync(path.join(process.cwd(), "public", filename))).toBe(true);
      }
    }
  });

  it("choisit la taille adaptée à l'affichage", () => {
    const src = "/shoto/optimized/IMG_1640-1600.webp";
    expect(shotoImageLoader({ src, width: 320 })).toBe("/shoto/optimized/IMG_1640-480.webp");
    expect(shotoImageLoader({ src, width: 800 })).toBe("/shoto/optimized/IMG_1640-960.webp");
    expect(shotoImageLoader({ src, width: 1920 })).toBe("/shoto/optimized/IMG_1640-1600.webp");
  });
});
