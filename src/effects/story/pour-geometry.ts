/*
 * PourText's geometry, from a rasterised copy of the text (the approved sample's code):
 * the vertical runs of "glass" in every pixel column, so the wine and its foam sit only on
 * liquid that is really inside a letter, and how far each column is from the end of its
 * top stroke, so the foam crown rounds off toward stroke ends.
 */
import { clamp } from '../lib/timeline';

/** A vertical run of glass in one column: [top y, bottom y]. */
export type Run = readonly [number, number];

/** The runs of every column (alpha above `thr` counts as glass). */
export function glassRuns(
  alpha: (x: number, y: number) => number,
  w: number,
  h: number,
  thr = 140,
): Run[][] {
  const runs: Run[][] = [];
  for (let x = 0; x < w; x++) {
    const rs: Run[] = [];
    let s = -1;
    for (let y = 0; y < h; y++) {
      const on = alpha(x, y) > thr;
      if (on && s < 0) s = y;
      if (!on && s >= 0) {
        rs.push([s, y - 1]);
        s = -1;
      }
    }
    if (s >= 0) rs.push([s, h - 1]);
    runs.push(rs);
  }
  return runs;
}

/** The top of each column's first run (null for an empty column). */
export const topOf = (runs: Run[][]) => runs.map((rs) => (rs.length ? rs[0]![0] : null));

/**
 * For each column, how many columns to either side continue its top stroke at about the
 * same height (1…14): small near a stroke's end, where the foam rounds off.
 */
export function strokeEdge(top0: (number | null)[]): Float32Array {
  const n = top0.length,
    edge = new Float32Array(n);
  for (let x = 0; x < n; x++) {
    const t = top0[x];
    if (t == null) continue;
    let d = 1;
    while (d < 14) {
      const a = top0[x - d],
        b = top0[x + d];
      if (a == null || b == null || Math.abs(a - t) > 3 || Math.abs(b - t) > 3) break;
      d++;
    }
    edge[x] = d;
  }
  return edge;
}

/** Foam crown height factor at x: 0 at a stroke's very end, 1 well inside it. */
export const domeAt = (edge: Float32Array, x: number) => {
  const i = Math.max(0, Math.min(edge.length - 1, Math.round(x)));
  return Math.sqrt(clamp(edge[i]! / 11));
};

/**
 * Where the liquid surface at height `s` meets glass in column x: the top of the column's
 * first run when the surface is above it, `s` itself when `s` is inside a run, null when
 * the surface there is in a gap (no wine to put foam on).
 */
export function liquidAt(runs: Run[][], x: number, s: number): number | null {
  return liquidIn(runs[columnOf(runs, x)], s);
}

/** The column index of x (rounded, clamped to the image). */
export const columnOf = (runs: Run[][], x: number) =>
  Math.max(0, Math.min(runs.length - 1, Math.round(x)));

/** liquidAt for one column's runs (the foam looks its bubbles' columns up once). */
export function liquidIn(rs: Run[] | undefined, s: number): number | null {
  if (!rs || !rs.length) return null;
  if (s <= rs[0]![0]) return rs[0]![0];
  for (const r of rs) if (s >= r[0] && s <= r[1]) return s;
  return null;
}
