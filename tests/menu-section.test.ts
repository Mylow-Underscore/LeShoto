import { describe, expect, it, vi } from "vitest";
import { MENU_ITEMS } from "@/constants";

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

import { redirect } from "next/navigation";
import MenuPage from "@/app/menu/page";

describe("section menu", () => {
  it("conserve les trois catégories et les informations des produits", () => {
    expect(MENU_ITEMS.map((section) => section.cat)).toEqual([
      "Boissons Chaudes",
      "Boissons Froides",
      "Snacks",
    ]);
    expect(MENU_ITEMS.every((section) => section.items.every((item) => item.name && item.price && item.desc))).toBe(true);
  });

  it("redirige l'ancienne page /menu vers la section de l'accueil", () => {
    MenuPage();
    expect(redirect).toHaveBeenCalledWith("/#menu");
  });
});
