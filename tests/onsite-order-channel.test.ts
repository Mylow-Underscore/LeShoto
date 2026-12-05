import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  findExisting: vi.fn(),
  findClient: vi.fn(),
  createOrder: vi.fn(),
  credit: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  getSession: async () => ({ isLoggedIn: true, isAdmin: true, clientId: 99 }),
}));

vi.mock("@/lib/services/clientService", () => ({
  creditRecoveredOrder: mocks.credit,
  LoyaltyConflictError: class LoyaltyConflictError extends Error {},
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: async (callback: (tx: {
      commandeSurPlace: { findUnique: typeof mocks.findExisting; create: typeof mocks.createOrder };
      fiche_Client: { findUnique: typeof mocks.findClient };
    }) => Promise<unknown>) => callback({
      commandeSurPlace: { findUnique: mocks.findExisting, create: mocks.createOrder },
      fiche_Client: { findUnique: mocks.findClient },
    }),
  },
}));

import { POST } from "@/app/api/clients/commande/route";

describe("POST /api/clients/commande", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findExisting.mockResolvedValue(null);
    mocks.findClient.mockResolvedValue({
      id: 1,
      code_Reference: "WM100",
      nom_Prenom: "Wailly Mylowann",
      email: "wailly.mylowann@hotmail.com",
      tel: "652835239",
    });
    mocks.createOrder.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 123,
      ...data,
      lignes: [],
    }));
    mocks.credit.mockResolvedValue({ points: 190, nouveauTotal: 290, pointsTotal: 690, level: 0 });
  });

  it("enregistre explicitement une commande sur place avec le bon canal", async () => {
    const request = new NextRequest("http://localhost/api/clients/commande", {
      method: "POST",
      body: JSON.stringify({
        codeclient: "WM100",
        points: "19,00€",
        details: "test",
        idempotencyKey: "c47aaaf4-2467-4519-8d03-7a6b3cbcbb4d",
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.commande).toMatchObject({ id: 123, canal: "sur_place", total: 1900 });
    expect(mocks.createOrder).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        clientCode: "WM100",
        total: 1900,
        statut: "recuperee",
        idempotencyKey: "c47aaaf4-2467-4519-8d03-7a6b3cbcbb4d",
      }),
    }));
    expect(mocks.credit).toHaveBeenCalledOnce();
  });
});
