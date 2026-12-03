import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  session: {
    isLoggedIn: true,
    clientId: 10,
    isAdmin: false,
  },
  findUnique: vi.fn(),
  deleteClient: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  getSession: async () => mocks.session,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    fiche_Client: {
      findUnique: mocks.findUnique,
      delete: mocks.deleteClient,
    },
  },
}));

import { DELETE } from "@/app/api/clients/delete/route";

function request(id: number) {
  return new NextRequest("http://localhost/api/clients/delete", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

describe("DELETE /api/clients/delete", () => {
  beforeEach(() => {
    mocks.session.isLoggedIn = true;
    mocks.session.clientId = 10;
    mocks.session.isAdmin = false;
    mocks.findUnique.mockReset();
    mocks.deleteClient.mockReset();
  });

  it("refuse un utilisateur non administrateur", async () => {
    const response = await DELETE(request(42));

    expect(response.status).toBe(403);
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.deleteClient).not.toHaveBeenCalled();
  });

  it("refuse une session absente", async () => {
    mocks.session.isLoggedIn = false;
    mocks.session.clientId = 0;

    const response = await DELETE(request(42));
    expect(response.status).toBe(401);
  });

  it("autorise un administrateur avec un identifiant valide", async () => {
    mocks.session.isAdmin = true;
    mocks.findUnique.mockResolvedValue({ id: 42 });
    mocks.deleteClient.mockResolvedValue({ id: 42 });

    const response = await DELETE(request(42));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toMatchObject({ success: true, id: 42, deleted: true });
    expect(mocks.deleteClient).toHaveBeenCalledWith({ where: { id: 42 } });
  });
});
