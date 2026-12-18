import { afterEach, describe, expect, it } from "vitest";
import { normalizeTitle } from "@/lib/coverSearch";
import { buildMangaCoverKey, buildPublicCoverUrl } from "@/lib/mangaCover";

describe("couvertures de mangas", () => {
  afterEach(() => {
    delete process.env.S3_PUBLIC_BASE_URL;
  });

  it("normalise les titres pour comparer les éditions", () => {
    expect(normalizeTitle("  Berserk: L'Âge d'or  ")).toBe("berserk l age d or");
    expect(normalizeTitle("2.5 Dimensional Seduction")).toBe("2 5 dimensional seduction");
  });

  it("construit une clé S3 et une URL publique propres", () => {
    process.env.S3_PUBLIC_BASE_URL = "https://cdn.example.fr/covers/";
    const key = buildMangaCoverKey("hachette", "berserk", 1);
    expect(key).toBe("manga/hachette/berserk/1.webp");
    expect(buildPublicCoverUrl(key)).toBe("https://cdn.example.fr/covers/manga/hachette/berserk/1.webp");
  });
});
