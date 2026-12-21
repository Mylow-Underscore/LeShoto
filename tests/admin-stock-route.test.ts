import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  session: { isLoggedIn: true, isAdmin: true },
  stockCreate: vi.fn(),
  mangaCreate: vi.fn(),
  stockDeleteMany: vi.fn(),
  mangaFindMany: vi.fn(),
  coqueFindMany: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  getSession: async () => mocks.session,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: (callback: (tx: unknown) => Promise<unknown>) => callback({
      stock: { create: mocks.stockCreate },
      manga: { create: mocks.mangaCreate },
    }),
    stock: { deleteMany: mocks.stockDeleteMany },
    manga: { findMany: mocks.mangaFindMany },
    coque: { findMany: mocks.coqueFindMany },
  },
}));

import { POST, DELETE, GET } from "@/app/api/admin/stock/route";

function jsonRequest(body: unknown) {
  return new NextRequest("http://localhost/api/admin/stock", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

describe("/api/admin/stock", () => {
  beforeEach(() => {
    mocks.stockCreate.mockReset();
    mocks.mangaCreate.mockReset();
    mocks.stockDeleteMany.mockReset();
    mocks.mangaFindMany.mockReset();
    mocks.coqueFindMany.mockReset();
    mocks.session.isAdmin = true;
  });

  it("refuse un utilisateur non administrateur", async () => {
    mocks.session.isAdmin = false;
    const response = await POST(jsonRequest({ type: "manga" }));
    expect(response.status).toBe(403);
  });

  it("crée le stock et la fiche manga dans la même transaction", async () => {
    mocks.stockCreate.mockResolvedValue({ id: 12 });
    mocks.mangaCreate.mockResolvedValue({
      stockId: 12,
      title: "Berserk",
      publisher: "hachette",
      tome: 1,
      stock: { quantity: 4, reserved: 0, priceCents: 990 },
    });

    const response = await POST(jsonRequest({
      type: "manga",
      title: "Berserk",
      publisher: "hachette",
      tome: 1,
      quantity: 4,
      priceCents: 990,
    }));
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(mocks.stockCreate).toHaveBeenCalledWith({
      data: {
        productId: "manga:hachette:Berserk:1",
        quantity: 4,
        reserved: 0,
        priceCents: 990,
      },
    });
    expect(data.item).toMatchObject({ id: 12, available: 4, priceCents: 990 });
  });

  it("supprime la ligne de stock reliée à la fiche produit", async () => {
    mocks.stockDeleteMany.mockResolvedValue({ count: 1 });
    const request = new NextRequest("http://localhost/api/admin/stock", {
      method: "DELETE",
      body: JSON.stringify({ id: 12 }),
    });

    const response = await DELETE(request);
    expect(response.status).toBe(200);
    expect(mocks.stockDeleteMany).toHaveBeenCalledWith({ where: { id: 12 } });
  });

  it("liste le stock bas (≤ 1) du plus urgent (0) au moins urgent (1)", async () => {
    mocks.mangaFindMany.mockResolvedValue([
      { stockId: 1, title: "Dispo", tome: 1, publisher: "hachette", stock: { quantity: 5, reserved: 0, priceCents: 790 } },
      { stockId: 2, title: "Epuise", tome: 1, publisher: "hachette", stock: { quantity: 0, reserved: 0, priceCents: 790 } },
      { stockId: 3, title: "Faible", tome: 1, publisher: "hachette", stock: { quantity: 1, reserved: 0, priceCents: 790 } },
    ]);

    const response = await GET(new NextRequest("http://localhost/api/admin/stock?low=1&category=manga"));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.total).toBe(2);
    expect(data.items.map((item: { available: number }) => item.available)).toEqual([0, 1]);
    expect(data.items[0].name).toBe("Epuise · Tome 1");
  });
});