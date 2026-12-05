import { describe, expect, it } from "vitest";
import {
  calculateLevel,
  parseEuroAmountToCents,
  pointsFromCents,
  toPositiveInteger,
} from "@/lib/loyalty";

describe("règles de fidélité", () => {
  it("convertit les centimes en points entiers", () => {
    expect(pointsFromCents(1990)).toBe(190);
    expect(pointsFromCents(99)).toBe(0);
    expect(pointsFromCents(100)).toBe(10);
    expect(pointsFromCents(-500)).toBe(0);
    expect(pointsFromCents(1.5)).toBe(0);
  });

  it("calcule les niveaux à partir du cumul gagné", () => {
    expect(calculateLevel(0)).toBe(0);
    expect(calculateLevel(999)).toBe(0);
    expect(calculateLevel(1000)).toBe(1);
    expect(calculateLevel(2500)).toBe(2);
  });
});

describe("validation des montants", () => {
  it.each([
    ["19,90€", 1990],
    ["19.90", 1990],
    [19.9, 1990],
    ["0,01€", 1],
  ])("convertit %s en centimes", (value, expected) => {
    expect(parseEuroAmountToCents(value)).toBe(expected);
  });

  it.each(["", "abc", "-10", "1,234", "10€20", 0])("refuse le montant %s", (value) => {
    expect(parseEuroAmountToCents(value)).toBeNull();
  });

  it("accepte uniquement des entiers strictement positifs", () => {
    expect(toPositiveInteger("10")).toBe(10);
    expect(toPositiveInteger(10)).toBe(10);
    expect(toPositiveInteger("10abc")).toBeNull();
    expect(toPositiveInteger("1.5")).toBeNull();
    expect(toPositiveInteger(0)).toBeNull();
  });
});
