/*
 * Scales for the charts, on d3-scale and d3-array: the value axis (nice domain and ticks),
 * the category / time / number axis, and the nearest point under the pointer by bisection.
 */
import { bisector } from 'd3-array';
import { scaleBand, scaleLinear, scalePoint, scaleTime } from 'd3-scale';
import { formatDate, formatNumber, granularityFor, type NumberFormatOptions } from './format';

export type XValue = string | number | Date;

export interface ValueDomainOptions {
  /** Keep 0 inside the domain (bars always do). Default true. */
  includeZero?: boolean;
  /** Round the ends out to nice numbers for about this many ticks. Default 5. */
  tickCount?: number;
  /** Fixed lower / upper end (overrides the data). */
  min?: number;
  max?: number;
}

/** The [min, max] of every finite number in `rows`. */
export function extentOf(rows: readonly (readonly number[])[]): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const r of rows)
    for (const v of r) {
      if (!Number.isFinite(v)) continue;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  return lo === Infinity ? [0, 1] : [lo, hi];
}

/** A nice value domain for the numbers in `rows`. */
export function valueDomain(
  rows: readonly (readonly number[])[],
  options: ValueDomainOptions = {},
): [number, number] {
  const { includeZero = true, tickCount = 5 } = options;
  let [lo, hi] = extentOf(rows);
  if (includeZero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  if (options.min !== undefined) lo = options.min;
  if (options.max !== undefined) hi = options.max;
  if (lo === hi) {
    if (lo === 0) hi = 1;
    else if (lo > 0) lo = includeZero ? 0 : lo * 0.9;
    else hi = includeZero ? 0 : hi * 0.9;
    if (lo === hi) hi = lo + 1;
  }
  const s = scaleLinear().domain([lo, hi]).nice(tickCount);
  const [a, b] = s.domain() as [number, number];
  return [options.min ?? a, options.max ?? b];
}

/** Ticks inside a value domain. */
export function valueTicks(domain: readonly [number, number], tickCount = 5): number[] {
  return scaleLinear().domain(domain).ticks(tickCount);
}

/** Maps a value domain onto pixels (`range` is [bottom, top] for a vertical axis). */
export function linear(domain: readonly [number, number], range: readonly [number, number]) {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  return (v: number) => r0 + (v - d0) * k;
}

export interface XTick {
  pos: number;
  label: string;
  /** The tick's value: a category's index for category axes, the date / number otherwise. */
  value: XValue;
  index: number;
}

export interface XModel {
  kind: 'point' | 'band' | 'time' | 'linear';
  /** Pixel position of each datum (the band's centre for bars), ascending. */
  positions: number[];
  /** Width of one band (bars), or the step between points. */
  bandwidth: number;
  step: number;
  ticks: XTick[];
}

export interface XModelOptions {
  /** `band` for bars, `point` for lines (first and last point on the plot edges). */
  layout: 'band' | 'point';
  /** Gap between bands, as a share of the step (bars). Default 0.28. */
  paddingInner?: number;
  /** Space before the first band and after the last, as a share of the step. Default 0.14. */
  paddingOuter?: number;
  /** Label formatter for category / number / date values. */
  format?: (v: XValue, i: number) => string;
  /** Average width of one label character, to thin out crowded labels. Default 6.4. */
  charWidth?: number;
  /** Minimum gap between labels in px. Default 10. */
  labelGap?: number;
  /**
   * Treat date / number x values as a time or number axis (true) or as categories (false).
   * Default: continuous when there are more than 24 of them (lines only).
   */
  continuous?: boolean;
  /** Number-axis format (number x values). */
  numberFormat?: NumberFormatOptions;
}

const isDate = (v: unknown): v is Date => v instanceof Date;

/** Builds the x axis for `values` across `[0, width]`. */
export function xModel(values: readonly XValue[], width: number, options: XModelOptions): XModel {
  const n = values.length;
  const {
    layout,
    paddingInner = 0.28,
    paddingOuter = 0.14,
    charWidth = 6.4,
    labelGap = 10,
  } = options;
  const first = values[0];
  const continuous =
    layout === 'point' &&
    n > 1 &&
    (isDate(first) || typeof first === 'number') &&
    (options.continuous ?? n > 24);

  if (continuous && isDate(first)) {
    const ms = values.map((v) => (isDate(v) ? v.getTime() : Number(v)));
    const s = scaleTime()
      .domain([new Date(ms[0] ?? 0), new Date(ms[n - 1] ?? 0)])
      .range([0, width]);
    const t0 = ms[0] ?? 0;
    const k = width / Math.max(1, (ms[n - 1] ?? 0) - t0);
    const positions = ms.map((t) => (t - t0) * k);
    const tickDates = s.ticks(Math.max(2, Math.floor(width / 90)));
    const step =
      tickDates.length > 1
        ? (tickDates[1]?.getTime() ?? 0) - (tickDates[0]?.getTime() ?? 0)
        : 864e5;
    const g = granularityFor(step);
    const ticks = tickDates.map((d) => ({
      pos: s(d),
      label: options.format ? options.format(d, -1) : formatDate(d, g),
      value: d,
      index: -1,
    }));
    return { kind: 'time', positions, bandwidth: 0, step: width / Math.max(1, n - 1), ticks };
  }
  if (continuous && typeof first === 'number') {
    const nums = values.map(Number);
    const s = scaleLinear()
      .domain([nums[0] ?? 0, nums[n - 1] ?? 1])
      .range([0, width]);
    const positions = nums.map((v) => s(v));
    const ticks = s.ticks(Math.max(2, Math.floor(width / 80))).map((v) => ({
      pos: s(v),
      label: options.format ? options.format(v, -1) : formatNumber(v, options.numberFormat),
      value: v,
      index: -1,
    }));
    return { kind: 'linear', positions, bandwidth: 0, step: width / Math.max(1, n - 1), ticks };
  }

  const keys = values.map((_, i) => String(i));
  const label = (v: XValue, i: number) =>
    options.format
      ? options.format(v, i)
      : isDate(v)
        ? formatDate(v, 'month')
        : typeof v === 'number'
          ? formatNumber(v)
          : v;
  let positions: number[];
  let bandwidth = 0;
  let step: number;
  if (layout === 'band') {
    const s = scaleBand<string>()
      .domain(keys)
      .range([0, width])
      .paddingInner(paddingInner)
      .paddingOuter(paddingOuter);
    bandwidth = s.bandwidth();
    step = s.step();
    positions = keys.map((k) => (s(k) ?? 0) + bandwidth / 2);
  } else {
    const s = scalePoint<string>().domain(keys).range([0, width]).padding(0);
    step = n > 1 ? s.step() : width;
    positions = n > 1 ? keys.map((k) => s(k) ?? 0) : [width / 2];
  }
  // thin out labels that would overlap: every k-th one
  const labels = values.map(label);
  const widest = Math.max(1, ...labels.map((l) => l.length)) * charWidth + labelGap;
  const every = Math.max(1, Math.ceil(widest / Math.max(1, step)));
  const ticks: XTick[] = [];
  for (let i = 0; i < n; i += every)
    ticks.push({ pos: positions[i] ?? 0, label: labels[i] ?? '', value: values[i]!, index: i });
  return { kind: layout, positions, bandwidth, step, ticks };
}

const bisect = bisector<number, number>((d) => d).center;

/**
 * Index of the position nearest to `px` in an ascending array (binary search, so a
 * 5,000-point line costs about 13 comparisons per pointer move). -1 when empty.
 */
export function nearestIndex(positions: readonly number[], px: number): number {
  if (positions.length === 0) return -1;
  return bisect(positions as number[], px);
}

const bisectEdges = bisector<number, number>((d) => d).right;

/** Index of the band holding `px` between ascending `edges` (clamped to the ends); -1 without bands. */
export function bandIndex(edges: readonly number[], px: number): number {
  const n = edges.length - 1;
  if (n < 1) return -1;
  return Math.max(0, Math.min(n - 1, bisectEdges(edges as number[], px) - 1));
}
