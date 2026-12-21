import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => {
  const state = {
    commande: {
      id: 1,
      clientCode: "CLIENT-TEST",
      clientNom: "Client Test",
      total: 1990,
      statut: "confirmee",
      lignes: [] as unknown[],
    },
    client: {
      id: 10,
      code_Reference: "CLIENT-TEST",
      points_Fidelite: 100,
      pointsTotal: 500,
      achats: 2,
      bonus_Acquis: 0,
      level: 0,
    },
    logs: [] as unknown[],
  };

  const tx = {
    commandeEnLigne: {
      findUnique: vi.fn(async () => ({ ...state.commande })),
      findUniqueOrThrow: vi.fn(async () => ({ ...state.commande })),
      updateMany: vi.fn(async ({ where, data }: {
        where: { id: number; statut: string };
        data: { statut: string };
      }) => {
        if (state.commande.id !== where.id || state.commande.statut !== where.statut) return { count: 0 };
        state.commande.statut = data.statut;
        return { count: 1 };
      }),
    },
    manga: { findUnique: vi.fn(async () => ({ stockId: 5 })) },
    coque: { findUnique: vi.fn(async () => null) },
    stock: { updateMany: vi.fn(async () => ({ count: 1 })) },
    fiche_Client: {
      findUnique: vi.fn(async () => ({ ...state.client })),
      updateMany: vi.fn(async ({ where, data }: {
        where: Record<string, number>;
        data: Record<string, number>;
      }) => {
        const current = state.client as unknown as Record<string, number>;
        const matches = Object.entries(where).every(([field, value]) => field === "id" || current[field] === value);
        if (!matches) return { count: 0 };
        Object.assign(state.client, data);
        return { count: 1 };
      }),
    },
    logs_Points_Fidelite: {
      create: vi.fn(async ({ data }: { data: unknown }) => {
        state.logs.push(data);
        return data;
      }),
    },
  };

  return { state, tx };
});

vi.mock("@/lib/session", () => ({
  getSession: async () => ({ isLoggedIn: true, isAdmin: true, clientId: 99 }),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: async (callback: (tx: typeof mocks.tx) => Promise<unknown>) => {
      const snapshot = structuredClone(mocks.state);
      try {
        return await callback(mocks.tx);
      } catch (error) {
        Object.assign(mocks.state.commande, snapshot.commande);
        Object.assign(mocks.state.client, snapshot.client);
        mocks.state.logs = snapshot.logs;
        throw error;
      }
    },
  },
}));

import { PATCH } from "@/app/api/commandes/admin/route";

function request(statut: string) {
  return new NextRequest("http://localhost/api/commandes/admin", {
    method: "PATCH",
    body: JSON.stringify({ id: 1, statut, canal: "en_ligne" }),
  });
}

describe("PATCH /api/commandes/admin", () => {
  beforeEach(() => {
    Object.assign(mocks.state.commande, {
      id: 1,
      statut: "confirmee",
      total: 1990,
      lignes: [],
    });
    Object.assign(mocks.state.client, {
      points_Fidelite: 100,
      pointsTotal: 500,
      achats: 2,
      bonus_Acquis: 0,
      level: 0,
    });
    mocks.state.logs = [];
    vi.clearAllMocks();
  });

  it("crédite les points une seule fois lors d'une relance du même statut", async () => {
    const firstResponse = await PATCH(request("recuperee"));
    const firstData = await firstResponse.json();

    expect(firstResponse.status).toBe(200);
    expect(firstData.pointsCredites).toBe(19);
    expect(mocks.state.commande.statut).toBe("recuperee");
    expect(mocks.state.client).toMatchObject({
      points_Fidelite: 119,
      pointsTotal: 519,
      achats: 3,
    });
    expect(mocks.state.logs).toHaveLength(1);

    const secondResponse = await PATCH(request("recuperee"));
    const secondData = await secondResponse.json();

    expect(secondResponse.status).toBe(200);
    expect(secondData.pointsCredites).toBe(0);
    expect(mocks.state.client.points_Fidelite).toBe(119);
    expect(mocks.state.logs).toHaveLength(1);
  });

  it("refuse un retrait qui rendrait le solde négatif et annule la transition", async () => {
    mocks.state.commande.statut = "recuperee";
    mocks.state.client.points_Fidelite = 10;

    const response = await PATCH(request("annulee"));
    const data = await response.json();

    expect(response.status).toBe(409);
    expect(data.error).toContain("insuffisant");
    expect(mocks.state.commande.statut).toBe("recuperee");
    expect(mocks.state.client.points_Fidelite).toBe(10);
    expect(mocks.state.logs).toHaveLength(0);
  });

  it("retire du stock la quantité commandée quand la commande est validée (confirmee)", async () => {
    mocks.state.commande.statut = "en_attente";
    mocks.state.commande.lignes = [{ productId: "manga:hachette:berserk:1", quantite: 2 }];

    const response = await PATCH(request("confirmee"));
    expect(response.status).toBe(200);

    expect(mocks.tx.manga.findUnique).toHaveBeenCalledWith({
      where: { publisher_title_tome: { publisher: "hachette", title: "berserk", tome: 1 } },
      select: { stockId: true },
    });
    expect(mocks.tx.stock.updateMany).toHaveBeenCalledWith({
      where: { id: 5, quantity: { gte: 2 } },
      data: { quantity: { decrement: 2 } },
    });
  });
});
