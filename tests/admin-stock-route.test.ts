import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  session: { isLoggedIn: true, isAdmin: true },
  stockCreate: vi.fn(),
  mangaCreate: vi.fn(),
  stockDeleteMany: vi.fn(),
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
  },
}));

import { POST, DELETE } from "@/app/api/admin/stock/route";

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
});