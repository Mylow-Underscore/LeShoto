import { describe, expect, it } from "vitest";
import { NAV_LINKS, NAV_LINKS_MOBILE } from "@/constants";

describe("navigation", () => {
  it("associe chaque lien desktop à sa section et à son URL", () => {
    expect(NAV_LINKS.map((link) => [link.label, link.targetId, link.href])).toEqual([
      ["Accueil", "hero", "/"],
      ["Concept", "concept", "/#concept"],
      ["Menu", "menu", "/#menu"],
      ["Boutique", "produits", "/boutique"],
      ["Le lieu", "le-lieu", "/#le-lieu"],
      ["Infos", "infos", "/#infos"],
    ]);
  });

  it("associe chaque lien mobile au bon targetId", () => {
    expect(NAV_LINKS_MOBILE.map((link) => [link.label, link.targetId, link.href])).toEqual([
      ["Accueil", "hero", "/"],
      ["Concept", "conceptmobile", "/#conceptmobile"],
      ["Menu", "menu", "/#menu"],
      ["Boutique", "produits", "/boutique"],
      ["Le lieu", "le-lieu", "/#le-lieu"],
      ["Infos", "infosmobile", "/#infosmobile"],
    ]);
  });
});
