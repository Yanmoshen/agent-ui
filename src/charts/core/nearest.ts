/*
 * The nearest point in two dimensions: a quadtree over the points' pixel positions, so one
 * listener serves any number of points (10,000 points: a few dozen steps per pointer move).
 */
import { quadtree } from 'd3-quadtree';

export interface PointIndex {
  /** Index of the point nearest to (x, y) within `radius` px, or -1. */
  find: (x: number, y: number, radius?: number) => number;
}

/** Points added to the tree per lookup while it is being built. */
const SLICE = 1500;

/**
 * Builds the index; points that are not finite (or that `skip` drops) are left out. A large
 * tree is built over the first few lookups, which compare the points not yet in it one by
 * one: the answer is exact from the first, and no single pointer move pays for all of it.
 */
export function pointIndex(
  xs: readonly number[],
  ys: readonly number[],
  skip?: (i: number) => boolean,
): PointIndex {
  const ids: number[] = [];
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]!;
    const y = ys[i]!;
    if (!Number.isFinite(x) || !Number.isFinite(y) || skip?.(i)) continue;
    ids.push(i);
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const tree = quadtree<number>()
    .x((i) => xs[i]!)
    .y((i) => ys[i]!);
  if (ids.length)
    tree.extent([
      [x0, y0],
      [x1, y1],
    ]);
  let built = 0;
  return {
    find: (x, y, radius = Infinity) => {
      for (const end = Math.min(ids.length, built + SLICE); built < end; built++)
        tree.add(ids[built]!);
      let best = tree.find(x, y, radius) ?? -1;
      let near = best < 0 ? radius : Math.hypot(xs[best]! - x, ys[best]! - y);
      for (let k = built; k < ids.length; k++) {
        const i = ids[k]!;
        const dx = xs[i]! - x;
        const dy = ys[i]! - y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < near) {
          near = d;
          best = i;
        }
      }
      return best;
    },
  };
}

/**
 * The bubble under (x, y): the smallest one containing the point (small bubbles are drawn on
 * top), else the one whose edge is nearest within `slack` px, else -1.
 */
export function bubbleAt(
  x: number,
  y: number,
  xs: readonly number[],
  ys: readonly number[],
  rs: readonly number[],
  slack = 6,
): number {
  let inside = -1;
  let near = -1;
  let best = slack;
  for (let i = 0; i < xs.length; i++) {
    const r = rs[i]!;
    if (!(r > 0)) continue;
    const d = Math.hypot(xs[i]! - x, ys[i]! - y) - r;
    if (d <= 0) {
      if (inside < 0 || r <= rs[inside]!) inside = i;
    } else if (d <= best) {
      best = d;
      near = i;
    }
  }
  return inside >= 0 ? inside : near;
}
