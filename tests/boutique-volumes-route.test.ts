import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  mangaFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    manga: { findMany: mocks.mangaFindMany },
  },
}));

import { GET } from "@/app/api/boutique/volumes/route";

function volumesRequest(id: string | null) {
  const url = new URL("http://localhost/api/boutique/volumes");
  if (id !== null) url.searchParams.set("id", id);
  return new NextRequest(url.toString());
}

describe("GET /api/boutique/volumes", () => {
  beforeEach(() => {
    mocks.mangaFindMany.mockReset();
  });

  it("retourne tous les tomes d'une série triés par tome", async () => {
    mocks.mangaFindMany.mockResolvedValue([
      { title: "Berserk", tome: 1, publisher: "hachette", coverKey: "manga/hachette/berserk/1.webp", stock: { quantity: 2, reserved: 0, priceCents: 790 } },
      { title: "Berserk", tome: 2, publisher: "hachette", coverKey: null, stock: { quantity: 0, reserved: 0, priceCents: 790 } },
    ]);

    const response = await GET(volumesRequest("manga:hachette:Berserk:1"));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.mangaFindMany).toHaveBeenCalledWith({
      where: { publisher: "hachette", title: "Berserk" },
      include: { stock: true },
      orderBy: { tome: "asc" },
    });
    expect(data.volumes).toHaveLength(2);
    expect(data.volumes[0]).toMatchObject({ id: "manga:hachette:Berserk:1", seriesTitle: "Berserk", name: "Berserk · Tome 1" });
    expect(data.volumes[1].available).toBe(false);
  });

  it("refuse un identifiant manquant", async () => {
    const response = await GET(volumesRequest(null));
    expect(response.status).toBe(400);
  });

  it("renvoie 404 si la série est introuvable", async () => {
    mocks.mangaFindMany.mockResolvedValue([]);
    const response = await GET(volumesRequest("manga:hachette:inconnu:1"));
    expect(response.status).toBe(404);
  });

  it("renvoie 404 pour un identifiant non-manga sans interroger la base", async () => {
    const response = await GET(volumesRequest("coque:apple:iphone"));
    expect(response.status).toBe(404);
    expect(mocks.mangaFindMany).not.toHaveBeenCalled();
  });
});