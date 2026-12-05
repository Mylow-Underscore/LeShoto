import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  session: { isLoggedIn: true, isAdmin: true, isCompta: false },
  findMany: vi.fn(),
  logsFindMany: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  getSession: async () => mocks.session,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    fiche_Client: { findMany: mocks.findMany },
    logs_Points_Fidelite: { findMany: mocks.logsFindMany },
  },
}));

import { GET } from "@/app/api/clients/search/route";

function request(query = "martin", limit?: string) {
  const suffix = limit === undefined ? "" : `&limit=${limit}`;
  return new NextRequest(`http://localhost/api/clients/search?q=${encodeURIComponent(query)}${suffix}`);
}

const client = {
  id: 42,
  code_Reference: "MM001",
  nom_Prenom: "Martin Martin",
  email: "martin@example.fr",
  tel: "0600000000",
  points_Fidelite: 120,
  pointsTotal: 250,
  level: 0,
  bonus_Acquis: 1,
  achats: 3,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

describe("GET /api/clients/search", () => {
  beforeEach(() => {
    mocks.session.isLoggedIn = true;
    mocks.session.isAdmin = true;
    mocks.session.isCompta = false;
    mocks.findMany.mockReset();
    mocks.findMany.mockResolvedValue([client]);
    mocks.logsFindMany.mockReset();
  });

  it("exige une session et un rôle autorisé", async () => {
    mocks.session.isLoggedIn = false;
    expect((await GET(request())).status).toBe(401);

    mocks.session.isLoggedIn = true;
    mocks.session.isAdmin = false;
    expect((await GET(request())).status).toBe(403);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("valide la longueur de la recherche avant d'interroger Prisma", async () => {
    expect((await GET(request("a"))).status).toBe(400);
    expect((await GET(request("a".repeat(101)))).status).toBe(400);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("retourne uniquement les clients utiles à la barre de recherche", async () => {
    const response = await GET(request());
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(data).toMatchObject({ query: "martin", count: 1 });
    expect(data.clients[0]).toMatchObject({
      id: 42,
      code: "MM001",
      nomPrenom: "Martin Martin",
      points: 120,
      pointsTotal: 250,
      bonus: 1,
    });
    expect(data.logs_points_fidelite).toBeUndefined();
    expect(mocks.logsFindMany).not.toHaveBeenCalled();
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 10 }));
  });

  it("recherche aussi par identifiant numérique et limite le nombre de résultats", async () => {
    const response = await GET(request("42", "5000"));

    expect(response.status).toBe(200);
    const call = mocks.findMany.mock.calls[0][0];
    expect(call.take).toBe(50);
    expect(call.where.OR).toContainEqual({ id: 42 });
  });
});
