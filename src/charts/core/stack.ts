/*
 * Stacking for the stacked area and bar charts. Positive values stack up from 0 and
 * negative ones down from 0 (diverging, so a loss never hides under a gain). In 100% mode
 * every category is divided by the sum of its absolute values, so the stack fills 0–1.
 * `weights` scale each series (a series being hidden through the legend eases to 0).
 */

export interface Stacked {
  /** Lower and upper end of each segment: [series][category]. */
  y0: number[][];
  y1: number[][];
  /** Sum of the positive values per category (after weights and normalising). */
  totals: number[];
  /** Sum of the absolute values per category, before normalising. */
  sums: number[];
}

export function stackValues(
  values: readonly (readonly number[])[],
  options: { normalize?: boolean; weights?: readonly number[] } = {},
): Stacked {
  const { normalize = false, weights } = options;
  const s = values.length;
  const n = Math.max(0, ...values.map((r) => r.length));
  const y0 = values.map(() => new Array<number>(n).fill(0));
  const y1 = values.map(() => new Array<number>(n).fill(0));
  const totals = new Array<number>(n).fill(0);
  const sums = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let k = 0; k < s; k++) {
      const v = (values[k]?.[i] ?? 0) * (weights?.[k] ?? 1);
      if (Number.isFinite(v)) sum += Math.abs(v);
    }
    sums[i] = sum;
    const div = normalize ? sum || 1 : 1;
    let up = 0;
    let down = 0;
    for (let k = 0; k < s; k++) {
      let v = (values[k]?.[i] ?? 0) * (weights?.[k] ?? 1);
      if (!Number.isFinite(v)) v = 0;
      v /= div;
      const rowLo = y0[k]!;
      const rowHi = y1[k]!;
      if (v >= 0) {
        rowLo[i] = up;
        up += v;
        rowHi[i] = up;
      } else {
        rowHi[i] = down;
        down += v;
        rowLo[i] = down;
      }
    }
    totals[i] = up;
  }
  return { y0, y1, totals, sums };
}
