import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentMonthRange, loyaltyPointsToEuroCents } from "@/lib/stats";

const mocks = vi.hoisted(() => ({
  session: { isLoggedIn: true, isCompta: true, isAdmin: false },
  aggregate: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  getSession: async () => mocks.session,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    logs_Points_Fidelite: { aggregate: mocks.aggregate },
  },
}));

import { GET } from "@/app/api/compta/stats/route";

describe("statistiques comptables", () => {
  it("calcule les limites du mois courant, y compris le changement d'année", () => {
    const { start, end } = getCurrentMonthRange(new Date(2026, 11, 3, 12));
    expect(start.getTime()).toBe(new Date(2026, 11, 1).getTime());
    expect(end.getTime()).toBe(new Date(2027, 0, 1).getTime());
  });

  it("convertit les points dépensés en centimes d'euros", () => {
    expect(loyaltyPointsToEuroCents(0)).toBe(0);
    expect(loyaltyPointsToEuroCents(500)).toBe(500);
    expect(loyaltyPointsToEuroCents(1000)).toBe(1000);
    expect(loyaltyPointsToEuroCents(1250)).toBe(1250);
    expect(loyaltyPointsToEuroCents(-100)).toBe(0);
  });
});

describe("GET /api/compta/stats", () => {
  beforeEach(() => {
    mocks.session.isLoggedIn = true;
    mocks.session.isCompta = true;
    mocks.session.isAdmin = false;
    mocks.aggregate.mockReset();
    mocks.aggregate.mockResolvedValue({ _sum: { pointsUtilises: 1250 }, _count: { _all: 4 } });
  });

  it("refuse les utilisateurs non autorisés", async () => {
    mocks.session.isLoggedIn = false;
    expect((await GET()).status).toBe(401);

    mocks.session.isLoggedIn = true;
    mocks.session.isCompta = false;
    expect((await GET()).status).toBe(403);
    expect(mocks.aggregate).not.toHaveBeenCalled();
  });

  it("agrège les points utilisés du mois et leur équivalent en euros", async () => {
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(data).toMatchObject({
      pointsDepenses: 1250,
      equivalentCentimes: 1250,
      operations: 4,
    });

    const call = mocks.aggregate.mock.calls[0][0];
    const now = new Date();
    expect(call.where.createdAt.gte.getFullYear()).toBe(now.getFullYear());
    expect(call.where.createdAt.gte.getMonth()).toBe(now.getMonth());
    expect(call.where.createdAt.gte.getDate()).toBe(1);
    expect(call.where.createdAt.lt.getTime()).toBeGreaterThan(call.where.createdAt.gte.getTime());
    expect(call._sum).toEqual({ pointsUtilises: true });
  });
});
