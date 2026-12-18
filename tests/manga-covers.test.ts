import { afterEach, describe, expect, it, vi } from "vitest";
import { findMangaCover, normalizeTitle } from "@/lib/coverSearch";
import { buildMangaCoverKey, buildPublicCoverUrl } from "@/lib/mangaCover";

describe("couvertures de mangas", () => {
  afterEach(() => {
    delete process.env.S3_PUBLIC_BASE_URL;
    vi.unstubAllGlobals();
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

  it("normalise les tiretés avant d'interroger les API de couvertures", async () => {
    const fetchMock = vi.fn(async (input: URL | string) => {
      const url = String(input);
      const body = url.includes("openlibrary.org") ? { docs: [] } : { items: [] };
      return {
        ok: true,
        json: async () => body,
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(findMangaCover("spy-family")).resolves.toBeNull();
    expect(String(fetchMock.mock.calls[0][0])).toContain("title=spy+family");
    expect(String(fetchMock.mock.calls[1][0])).toContain("intitle%3Aspy+family");
  });
});
