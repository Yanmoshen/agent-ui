/*
 * Sequential colour for the heatmaps: six stops from pale paper to deep foil gold (dark
 * theme: dark ink to bright gold), as CSS variables `--aui-chart-seq-0` … `-5`, mixed in
 * OKLab between stops. A value's colour depends only on the value and the scale's domain:
 * every cell is one flat colour, and the ramp starts at the domain's end, not at the
 * smallest value present. Pin `domain` to compare charts or updates.
 */
import { scaleLinear } from 'd3-scale';

export const RAMP_STOPS = 6;

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** CSS colour at `t` (0–1) of the ramp, or of `colors` when given. */
export function rampColor(t: number, colors?: readonly string[]): string {
  const stop = (i: number) => (colors?.length ? colors[i]! : `var(--aui-chart-seq-${i})`);
  const last = (colors?.length || RAMP_STOPS) - 1;
  if (last === 0) return stop(0);
  const p = clamp01(t) * last;
  const i = Math.min(last - 1, Math.floor(p));
  const f = Math.round((p - i) * 100);
  if (f <= 0) return stop(i);
  if (f >= 100) return stop(i + 1);
  return `color-mix(in oklab, ${stop(i + 1)} ${f}%, ${stop(i)})`;
}

/** Readable text colour on the ramp at `t`. */
export const rampInk = (t: number) =>
  `var(--aui-chart-seq-ink-${Math.round(clamp01(t) * (RAMP_STOPS - 1))})`;

/** The ramp as a CSS gradient, for the colour legend. */
export function rampGradient(colors?: readonly string[], angle = 90): string {
  const n = Math.max(2, colors?.length || RAMP_STOPS);
  const stops = Array.from({ length: n }, (_, i) => rampColor(i / (n - 1), colors));
  return `linear-gradient(${angle}deg in oklab, ${stops.join(', ')})`;
}

/** A round domain for the values: from 0 unless some are negative. */
export function rampDomain(
  values: readonly number[],
  fixed?: readonly [number, number],
): [number, number] {
  if (fixed) return [fixed[0], fixed[1]];
  let lo = 0;
  let hi = 0;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (lo === hi) return [0, 1];
  const [a, b] = scaleLinear().domain([lo, hi]).nice(5).domain();
  return [a ?? lo, b ?? hi];
}

/** Position of a value in a domain, 0–1. */
export const rampAt = (v: number, [lo, hi]: readonly [number, number]) =>
  hi === lo ? 0 : clamp01((v - lo) / (hi - lo));

const NICE_STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** `levels - 1` round cut points, evenly spaced from 0 to about the largest value. */
export function levelThresholds(max: number, levels: number): number[] {
  const n = Math.max(1, Math.round(levels));
  if (!(max > 0) || n === 1) return [];
  const step = max / n;
  const mag = 10 ** Math.floor(Math.log10(step));
  const nice = NICE_STEPS.find((k) => k * mag >= step * 0.94) ?? 10;
  return Array.from({ length: n - 1 }, (_, i) => Number((nice * mag * (i + 1)).toPrecision(12)));
}

/** Level of a value: 0 for nothing (missing, 0 or less), else 1 … thresholds + 1. */
export function levelOf(v: number, thresholds: readonly number[]): number {
  if (!(v > 0)) return 0;
  let k = 1;
  for (const t of thresholds) if (v >= t) k++;
  return k;
}
