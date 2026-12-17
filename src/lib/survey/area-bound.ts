/**
 * A consistency check on four edge lengths in boundary order.
 * The result is an upper bound only. It cannot determine the parcel area.
 */
export type AreaCheck =
  | { status: "held"; reason: "missing" | "format" | "length" | "degenerate"; upperBoundFt2: null }
  | { status: "bounded"; upperBoundFt2: number };

function held(reason: "missing" | "format" | "length" | "degenerate"): AreaCheck {
  return { status: "held", reason, upperBoundFt2: null };
}

/** Accept only integer hundredths of a foot. Never infer units or missing edges. */
export function quadrilateralAreaBound(input: unknown): AreaCheck {
  if (input == null) return held("missing");
  if (typeof input !== "object" || Array.isArray(input)) return held("format");
  const row = input as Record<string, unknown>;
  if (
    Object.keys(row).length !== 2 ||
    !Object.hasOwn(row, "unit") ||
    !Object.hasOwn(row, "edges") ||
    row.unit !== "hundredth-foot" ||
    !Array.isArray(row.edges) ||
    row.edges.length !== 4
  ) return held("format");

  // These arithmetic limits keep both products and sums within safe integers.
  const lengths: number[] = [];
  for (const edge of row.edges) {
    if (typeof edge !== "number" || !Number.isSafeInteger(edge) || edge < 1 || edge > 1_000_000) {
      return held("length");
    }
    lengths.push(edge);
  }
  const [a, b, c, d] = lengths as [number, number, number, number];
  if (2 * Math.max(a, b, c, d) >= a + b + c + d) return held("degenerate");

  // Each diagonal gives two triangles. For each, area <= adjacent edge product / 2.
  const twiceAreaBound = Math.min(a * b + c * d, a * d + b * c);
  return { status: "bounded", upperBoundFt2: twiceAreaBound / (2 * 100 ** 2) };
}
