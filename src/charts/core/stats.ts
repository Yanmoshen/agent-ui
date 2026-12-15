/*
 * The statistics behind the distribution and flow charts, as plain functions: histogram
 * bins, a Gaussian density curve, box plot quartiles and outliers, waterfall running
 * totals, funnel conversion, a least-squares line and the square-root bubble scale.
 */
import { bisectRight, deviation, quantileSorted, tickIncrement } from 'd3-array';

const finite = (values: readonly number[]) => values.filter(Number.isFinite);
/** The finite values in order. Values already in order are only checked, not sorted again. */
export function ascending(values: readonly number[]): number[] {
  const v = finite(values);
  for (let i = 1; i < v.length; i++)
    if (v[i]! < v[i - 1]!) return Array.from(Float64Array.from(v).sort());
  return v;
}

/* ---------- histogram ---------- */

export interface BinOptions {
  /** About how many bins (edges fall on round numbers). Default: from the data (Freedman–Diaconis, 5–40). */
  bins?: number;
  /** Width of one bin; overrides `bins`. */
  binWidth?: number;
  /** Exact cut points; overrides both. Values outside them get a bin of their own at that end. */
  thresholds?: readonly number[];
  /** Round the edges to nice numbers (`bins` only). Default true. */
  nice?: boolean;
}

export interface Bins {
  /** Bin edges, ascending, one more than there are bins. */
  edges: number[];
  counts: number[];
  /** Number of values counted. */
  total: number;
}

const EMPTY_BINS: Bins = { edges: [], counts: [], total: 0 };

/** Counts `values` into bins; the last bin includes its upper edge, the others do not. */
export function binValues(values: readonly number[], options: BinOptions = {}): Bins {
  const v = ascending(values);
  const n = v.length;
  if (!n) return EMPTY_BINS;
  const lo = v[0]!;
  const hi = v[n - 1]!;
  let edges: number[];
  if (options.thresholds && options.thresholds.length > 0) {
    edges = [...new Set(ascending(options.thresholds))];
    if (!edges.length || lo < edges[0]!) edges.unshift(lo);
    if (hi > edges[edges.length - 1]!) edges.push(hi);
    if (edges.length < 2) edges.push(edges[0]! + 1);
  } else if (options.binWidth && options.binWidth > 0) {
    const w = options.binWidth;
    const a = Math.floor(lo / w + 1e-9);
    const b = Math.max(a + 1, Math.ceil(hi / w - 1e-9));
    edges = Array.from({ length: b - a + 1 }, (_, i) => clean((a + i) * w));
  } else if (lo === hi) {
    edges = [lo - 0.5, lo + 0.5];
  } else {
    let count = options.bins;
    if (!count || count < 1) {
      const iqr = quantileSorted(v, 0.75)! - quantileSorted(v, 0.25)!;
      const fd = iqr > 0 ? (hi - lo) / (2 * iqr * n ** (-1 / 3)) : Math.log2(n) + 1;
      count = Math.max(5, Math.min(40, Math.ceil(fd)));
    }
    count = Math.max(1, Math.round(count));
    if (options.nice === false) {
      const bins = count;
      edges = Array.from({ length: bins + 1 }, (_, i) =>
        i === bins ? hi : lo + ((hi - lo) * i) / bins,
      );
    } else {
      // d3's tick step: positive, or the negative inverse for steps below 1 (exact decimals)
      const inc = tickIncrement(lo, hi, count);
      const k = inc > 0 ? 1 / inc : -inc;
      const a = Math.floor(lo * k + 1e-9);
      const b = Math.max(a + 1, Math.ceil(hi * k - 1e-9));
      edges = Array.from({ length: b - a + 1 }, (_, i) =>
        inc > 0 ? (a + i) * inc : (a + i) / -inc,
      );
    }
  }
  const counts = new Array<number>(edges.length - 1).fill(0);
  for (const x of v) {
    const i = Math.max(0, Math.min(counts.length - 1, bisectRight(edges, x) - 1));
    counts[i]!++;
  }
  return { edges, counts, total: n };
}

/** Drops binary noise (0.30000000000000004). */
const clean = (x: number) => (x === 0 ? 0 : Number(x.toPrecision(12)));

/** Silverman's rule-of-thumb bandwidth. */
export function silverman(values: readonly number[]): number {
  const v = ascending(values);
  if (v.length < 2) return 1;
  const sd = deviation(v) ?? 0;
  const iqr = (quantileSorted(v, 0.75)! - quantileSorted(v, 0.25)!) / 1.34;
  const s = Math.min(sd || Infinity, iqr || Infinity);
  return Number.isFinite(s) ? 0.9 * s * v.length ** -0.2 : 1;
}

/** Gaussian kernel density of `values` at each of `at` (integrates to 1). */
export function density(
  values: readonly number[],
  at: readonly number[],
  bandwidth?: number,
): number[] {
  const v = finite(values);
  if (!v.length) return at.map(() => 0);
  const h = bandwidth && bandwidth > 0 ? bandwidth : silverman(v);
  const k = 1 / (v.length * h * Math.sqrt(2 * Math.PI));
  // many values: gather them on a grid much finer than the kernel and weigh by how many
  let at0: readonly number[] = v;
  let weight: readonly number[] | null = null;
  if (v.length > 200) {
    const cells = new Map<number, number>();
    const step = h / 10;
    for (const x of v) {
      const c = Math.round(x / step);
      cells.set(c, (cells.get(c) ?? 0) + 1);
    }
    at0 = [...cells.keys()].map((c) => c * step);
    weight = [...cells.values()];
  }
  return at.map((x) => {
    let s = 0;
    for (let i = 0; i < at0.length; i++) {
      const u = (x - at0[i]!) / h;
      if (u > -5 && u < 5) s += Math.exp(-0.5 * u * u) * (weight ? weight[i]! : 1);
    }
    return s * k;
  });
}

/* ---------- box plot ---------- */

export interface BoxStats {
  /** Lower whisker end. */
  min: number;
  q1: number;
  median: number;
  q3: number;
  /** Upper whisker end. */
  max: number;
  mean?: number;
  /** Values beyond the whiskers, ascending. */
  outliers?: readonly number[];
}

/**
 * Quartiles (linear interpolation, R-7) with Tukey whiskers: each reaches the furthest value
 * within `range` × IQR of the box, and what lies beyond is an outlier. `range` 0 runs the
 * whiskers to the minimum and maximum. Null when there is no number.
 */
export function boxStats(
  values: readonly number[],
  range = 1.5,
): (Required<BoxStats> & { count: number }) | null {
  const v = ascending(values);
  const n = v.length;
  if (!n) return null;
  const q1 = quantileSorted(v, 0.25)!;
  const median = quantileSorted(v, 0.5)!;
  const q3 = quantileSorted(v, 0.75)!;
  const mean = v.reduce((a, b) => a + b, 0) / n;
  let min = v[0]!;
  let max = v[n - 1]!;
  let outliers: number[] = [];
  if (range > 0) {
    const lo = q1 - range * (q3 - q1);
    const hi = q3 + range * (q3 - q1);
    const inside = v.filter((x) => x >= lo && x <= hi);
    outliers = v.filter((x) => x < lo || x > hi);
    min = Math.min(q1, inside[0] ?? q1);
    max = Math.max(q3, inside[inside.length - 1] ?? q3);
  }
  return { min, q1, median, q3, max, mean, outliers, count: n };
}

/* ---------- waterfall ---------- */

export interface WaterfallInput {
  /** The change (or, on a total row, the total itself). */
  value?: number;
  /** A total: drawn from zero. With a `value` it sets the running total, without it shows it. */
  total?: boolean;
}

export interface WaterfallStep {
  kind: 'up' | 'down' | 'total';
  /** Running total before and after this row (a total starts at 0). */
  start: number;
  end: number;
  delta: number;
}

/** Running totals of a waterfall, one step per row. */
export function waterfallSteps(rows: readonly WaterfallInput[]): WaterfallStep[] {
  let run = 0;
  return rows.map((r) => {
    const v = typeof r.value === 'number' && Number.isFinite(r.value) ? r.value : null;
    if (r.total) {
      if (v !== null) run = v;
      return { kind: 'total', start: 0, end: run, delta: run };
    }
    const delta = v ?? 0;
    const start = run;
    run = clean(run + delta);
    return { kind: delta < 0 ? 'down' : 'up', start, end: run, delta };
  });
}

/* ---------- funnel ---------- */

export interface FunnelStep {
  value: number;
  /** Share of the previous stage that reached this one (the first: 1). NaN after an empty stage. */
  rate: number;
  /** Share of the first stage. */
  overall: number;
  /** How many the previous stage lost. */
  lost: number;
}

/** Conversion from stage to stage. Missing and negative values count as 0. */
export function funnelSteps(values: readonly number[]): FunnelStep[] {
  const v = values.map((x) => (Number.isFinite(x) ? Math.max(0, x) : 0));
  const first = v[0] ?? 0;
  return v.map((value, i) => {
    const prev = i ? v[i - 1]! : value;
    return {
      value,
      rate: i === 0 ? 1 : prev > 0 ? value / prev : NaN,
      overall: i === 0 ? 1 : first > 0 ? value / first : NaN,
      lost: i === 0 ? 0 : clean(prev - value),
    };
  });
}

/* ---------- scatter ---------- */

export interface LinearFit {
  slope: number;
  intercept: number;
  /** Coefficient of determination, 0–1. */
  r2: number;
  /** x range of the points. */
  from: number;
  to: number;
}

/** Least-squares line through the points; null with fewer than two distinct x values. */
export function linearFit(xs: readonly number[], ys: readonly number[]): LinearFit | null {
  let n = 0;
  let mx = 0;
  let my = 0;
  let from = Infinity;
  let to = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]!;
    const y = ys[i]!;
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    n++;
    mx += (x - mx) / n;
    my += (y - my) / n;
    if (x < from) from = x;
    if (x > to) to = x;
  }
  if (n < 2 || from === to) return null;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < xs.length; i++) {
    const dx = xs[i]! - mx;
    const dy = ys[i]! - my;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) continue;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }
  const slope = sxy / sxx;
  const r2 = syy > 0 ? (sxy * sxy) / (sxx * syy) : 1;
  return { slope, intercept: my - slope * mx, r2, from, to };
}

/** Bubble radius on a square-root scale, so the area follows the value. */
export function bubbleRadius(value: number, max: number, maxRadius: number, minRadius = 0) {
  if (!Number.isFinite(value) || value <= 0 || !(max > 0)) return minRadius;
  return Math.max(minRadius, Math.sqrt(value / max) * maxRadius);
}
