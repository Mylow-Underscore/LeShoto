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

  it("interroge Anilist puis OpenLibrary puis Google Books avec le titre normalisé", async () => {
    const urls: string[] = [];
    let anilistBody = "";
    const fetchMock = vi.fn(async (input: URL | string, init?: { body?: string }) => {
      const url = String(input);
      urls.push(url);
      if (url.includes("graphql.anilist.co")) {
        anilistBody = init?.body ?? "";
        return { ok: true, json: async () => ({ data: { Page: { media: [] } } }) };
      }
      if (url.includes("openlibrary.org")) return { ok: true, json: async () => ({ docs: [] }) };
      return { ok: true, json: async () => ({ items: [] }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(findMangaCover("spy-family")).resolves.toBeNull();
    expect(urls[0]).toContain("graphql.anilist.co");
    expect(anilistBody).toContain("spy family");
    expect(urls[1]).toContain("title=spy+family");
    expect(urls[2]).toContain("intitle%3Aspy+family");
  });

  it("retourne la couverture Anilist quand le titre correspond", async () => {
    const fetchMock = vi.fn(async (input: URL | string) => {
      if (String(input).includes("graphql.anilist.co")) {
        return {
          ok: true,
          json: async () => ({
            data: {
              Page: {
                media: [
                  { title: { romaji: "Ao no Exorcist", english: "Blue Exorcist" }, coverImage: { extraLarge: "https://img.example/blue.jpg" } },
                ],
              },
            },
          }),
        };
      }
      return { ok: true, json: async () => ({ docs: [], items: [] }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(findMangaCover("blue-exorcist")).resolves.toEqual({
      imageUrl: "https://img.example/blue.jpg",
      source: "anilist",
    });
  });

  it("ignore une couverture Anilist dont le titre ne correspond pas", async () => {
    const fetchMock = vi.fn(async (input: URL | string) => {
      if (String(input).includes("graphql.anilist.co")) {
        return {
          ok: true,
          json: async () => ({
            data: {
              Page: {
                media: [
                  { title: { romaji: "Anoko no Hana ga Hoshii", english: null }, coverImage: { extraLarge: "https://img.example/other.jpg" } },
                ],
              },
            },
          }),
        };
      }
      return { ok: true, json: async () => ({ docs: [], items: [] }) };
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(findMangaCover("ano-hana")).resolves.toBeNull();
  });
});
