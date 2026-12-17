import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { quadrilateralAreaBound } from "../../lib/survey/area-bound.js";

const fixture = new URL("./fixtures/synthetic-edges.json", import.meta.url);
const edges = (...values: unknown[]) => ({ unit: "hundredth-foot", edges: values });

describe("synthetic quadrilateral consistency check", () => {
  it("takes the tighter of the two diagonal bounds", () => {
    const data: unknown = JSON.parse(readFileSync(fixture, "utf8"));
    expect(quadrilateralAreaBound(data)).toEqual({ status: "bounded", upperBoundFt2: 3500 });
  });

  it("keeps the same upper bound after rotation or reversal", () => {
    const order = [10000, 5000, 8000, 3000];
    for (let shift = 0; shift < 4; shift++) {
      const loop = order.slice(shift).concat(order.slice(0, shift));
      for (const side of [loop, [...loop].reverse()]) {
        expect(quadrilateralAreaBound(edges(...side)).upperBoundFt2).toBe(3500);
      }
    }
  });

  it("keeps fractional square feet for a rectangle", () => {
    expect(quadrilateralAreaBound(edges(125, 240, 125, 240)).upperBoundFt2).toBe(3);
    expect(quadrilateralAreaBound(edges(1, 1, 1, 1)).upperBoundFt2).toBe(0.0001);
  });

  it("does not promote a bound to a measured area", () => {
    const result = quadrilateralAreaBound(edges(100, 100, 100, 100));
    expect(result).toEqual({ status: "bounded", upperBoundFt2: 1 });
    // A rhombus with these sides and an included angle of 30 degrees has area 0.5.
    expect(result.upperBoundFt2).toBeGreaterThan(0.5);
  });

  it("accepts the inclusive integer limit", () => {
    expect(quadrilateralAreaBound(edges(...Array(4).fill(1_000_000))).upperBoundFt2).toBe(100_000_000);
  });

  it.each([
    ["missing", undefined], ["missing", null], ["format", {}], ["format", []],
    ["format", { edges: [1, 1, 1, 1] }], ["format", { ...edges(1, 1, 1, 1), unit: "ft" }],
    ["format", { ...edges(1, 1, 1, 1), area: 1 }], ["format", edges(1, 2, 3)],
    ["format", edges(1, 2, 3, 4, 5)], ["length", edges(1, 1, 1, 0)],
    ["length", edges(-1, 1, 1, 1)], ["length", edges(1.1, 1, 1, 1)],
    ["length", edges(NaN, 1, 1, 1)], ["length", edges(Infinity, 1, 1, 1)],
    ["length", edges("1", 1, 1, 1)], ["length", edges(1_000_001, 1, 1, 1)],
    ["degenerate", edges(3, 1, 1, 1)], ["degenerate", edges(1, 1, 4, 1)],
  ] as const)("holds %s case %#", (reason, value) => {
    expect(quadrilateralAreaBound(value)).toEqual({ status: "held", reason, upperBoundFt2: null });
  });
});
