/*
 * Candlestick (K-line) maths: O(n) simple moving average (MA5 / MA10 / MA20), visible window
 * price and volume domains, and clamped x-axis zoom / pan range arithmetic.
 */

export interface CandlePoint {
  date: Date | string | number;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  /** True when close >= open (rise / flat). */
  up: boolean;
  /** Change vs previous close (NaN for the first candle). */
  change: number;
  changePct: number;
}

/**
 * Simple moving average over `period` bars, O(n) sliding window. Entries before `period - 1`
 * or whose window contains a non-finite value are NaN.
 */
export function movingAverage(values: readonly number[], period: number): number[] {
  const n = values.length;
  const p = Math.floor(period);
  const out = new Array<number>(n).fill(NaN);
  if (p <= 0 || n === 0) return out;
  let sum = 0;
  let bad = 0;
  for (let i = 0; i < n; i++) {
    const v = values[i]!;
    if (Number.isFinite(v)) sum += v;
    else bad++;
    if (i >= p) {
      const old = values[i - p]!;
      if (Number.isFinite(old)) sum -= old;
      else bad--;
    }
    if (i >= p - 1 && bad === 0) out[i] = sum / p;
  }
  return out;
}

/** Price and volume bounds across the visible slice `[start, end]` (inclusive). */
export function candleDomain(
  candles: readonly CandlePoint[],
  maLines: readonly (readonly number[])[],
  start: number,
  end: number,
  padRatio = 0.06,
): { price: [number, number]; maxVolume: number } {
  const lo = Math.max(0, start);
  const hi = Math.min(candles.length - 1, end);
  let min = Infinity;
  let max = -Infinity;
  let maxVolume = 0;
  for (let i = lo; i <= hi; i++) {
    const c = candles[i]!;
    if (Number.isFinite(c.low) && c.low < min) min = c.low;
    if (Number.isFinite(c.high) && c.high > max) max = c.high;
    if (Number.isFinite(c.volume) && c.volume > maxVolume) maxVolume = c.volume;
    for (let m = 0; m < maLines.length; m++) {
      const v = maLines[m]![i]!;
      if (Number.isFinite(v)) {
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { price: [0, 100], maxVolume: 1 };
  const span = max - min || Math.max(1, Math.abs(max) * 0.05);
  const pad = span * padRatio;
  return { price: [min - pad, max + pad], maxVolume: maxVolume || 1 };
}

/**
 * Zooms a `[start, end]` index range (continuous floats) by `factor` (< 1 zooms in, > 1 zooms out)
 * around `anchorRatio` (0 = left edge, 1 = right edge), clamped to `[0, total]`.
 */
export function zoomCandleRange(
  range: readonly [number, number],
  total: number,
  factor: number,
  anchorRatio: number,
  minVisible = 12,
  maxVisible = total,
): [number, number] {
  if (total <= 1) return [0, total];
  const minSpan = Math.min(total, Math.max(4, minVisible));
  const maxSpan = Math.min(total, Math.max(minSpan, maxVisible));
  const curSpan = range[1] - range[0];
  const nextSpan = Math.max(minSpan, Math.min(maxSpan, curSpan * factor));
  const anchor = range[0] + curSpan * Math.max(0, Math.min(1, anchorRatio));
  let s = anchor - nextSpan * Math.max(0, Math.min(1, anchorRatio));
  let e = s + nextSpan;
  if (s < 0) {
    e -= s;
    s = 0;
  }
  if (e > total) {
    s -= e - total;
    e = total;
  }
  return [Math.max(0, s), Math.min(total, e)];
}

/** Pans a `[start, end]` index range by `delta` candles, preserving span. */
export function panCandleRange(
  range: readonly [number, number],
  total: number,
  delta: number,
): [number, number] {
  const span = range[1] - range[0];
  let s = range[0] + delta;
  if (s < 0) s = 0;
  if (s + span > total) s = Math.max(0, total - span);
  return [s, Math.min(total, s + span)];
}
