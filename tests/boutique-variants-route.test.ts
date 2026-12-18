import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  mangaFindMany: vi.fn(),
  coqueFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    manga: { findMany: mocks.mangaFindMany },
    coque: { findMany: mocks.coqueFindMany },
  },
}));

import { GET } from "@/app/api/boutique/variants/route";

describe("GET /api/boutique/variants", () => {
  beforeEach(() => {
    mocks.mangaFindMany.mockReset();
    mocks.coqueFindMany.mockReset();
    mocks.mangaFindMany.mockResolvedValue([
      { title: "Berserk", tome: 1, publisher: "hachette", stock: { quantity: 3, reserved: 1 } },
      { title: "Berserk", tome: 2, publisher: "hachette", stock: { quantity: 1, reserved: 1 } },
    ]);
    mocks.coqueFindMany.mockResolvedValue([
      { brand: "apple", model: "iphone-11-2019", stock: { quantity: 10, reserved: 2 } },
    ]);
  });

  it("retourne les variantes avec disponibilité et stock restant", async () => {
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(data.variants.manga).toEqual([
      {
        id: "manga:hachette:Berserk:1",
        label: "Berserk · Tome 1",
        available: true,
        quantity: 2,
      },
      {
        id: "manga:hachette:Berserk:2",
        label: "Berserk · Tome 2",
        available: false,
        quantity: 0,
      },
    ]);
    expect(data.variants["coque-custom"]).toEqual([
      {
        id: "coque:apple:iphone-11-2019",
        label: "apple · iphone-11-2019",
        available: true,
        quantity: 8,
      },
    ]);
  });
});
