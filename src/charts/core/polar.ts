/*
 * Polar maths for the round charts (pie, donut, rose, polar bars, radar, gauge): angles,
 * arc paths (d3-shape `arc`), pie layout with hidden slices, small-slice merging, outside
 * label placement without overlaps, radar and rose scaling, gauge value → angle and the
 * hit tests the hover layer uses.
 *
 * Angles are radians, 0 at 12 o'clock, growing clockwise (d3-shape's convention, and CSS
 * conic-gradient's), so one number drives a path, a mask and a rotation alike.
 */
import { arc as d3arc } from 'd3-shape';

export const TAU = Math.PI * 2;

/** Degrees → radians. */
export const rad = (deg: number) => (deg * Math.PI) / 180;
/** Radians → degrees. */
export const deg = (r: number) => (r * 180) / Math.PI;

/** `a` folded into [0, 2π). */
export const normAngle = (a: number) => ((a % TAU) + TAU) % TAU;

/** The point at radius `r` and angle `a` around (cx, cy). */
export function polarPoint(cx: number, cy: number, r: number, a: number): [number, number] {
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
}

/** Angle (0 at the top, clockwise) and distance of (x, y) from (cx, cy). */
export function toPolar(x: number, y: number, cx: number, cy: number) {
  const dx = x - cx;
  const dy = y - cy;
  return { angle: normAngle(Math.atan2(dx, -dy)), radius: Math.hypot(dx, dy) };
}

export interface ArcSpan {
  a0: number;
  a1: number;
}

/** True when angle `a` lies inside the span (any number of turns either way). */
export function inSpan(a: number, s: ArcSpan) {
  const w = s.a1 - s.a0;
  if (!(w > 1e-9)) return false;
  if (w >= TAU - 1e-9) return true;
  return normAngle(a - s.a0) < w;
}

/** Index of the span holding angle `a`, or -1. */
export function spanAt(a: number, spans: readonly ArcSpan[]) {
  for (let i = 0; i < spans.length; i++) if (inSpan(a, spans[i]!)) return i;
  return -1;
}

const arcGen = d3arc<
  unknown,
  { r0: number; r1: number; a0: number; a1: number; pad: number; corner: number }
>()
  .innerRadius((d) => d.r0)
  .outerRadius((d) => d.r1)
  .startAngle((d) => d.a0)
  .endAngle((d) => d.a1)
  .padAngle((d) => d.pad)
  // a fixed pad radius makes `gap` a constant linear width between neighbours
  .padRadius(100)
  .cornerRadius((d) => d.corner);

/**
 * An annular sector centred on (0, 0): radii r0–r1, angles a0–a1, `gap` px left between
 * it and its neighbours (half on each side) and corners rounded by `corner` px.
 */
export function arcPath(
  r0: number,
  r1: number,
  a0: number,
  a1: number,
  gap = 0,
  corner = 0,
): string {
  if (!(a1 - a0 > 1e-6) || !(r1 > r0)) return '';
  return arcGen({ r0: Math.max(0, r0), r1, a0, a1, pad: gap / 100, corner }) ?? '';
}

/**
 * Pie layout: each value's share of `sweep` (radians, from `start`), in data order.
 * Negative or missing values and `weights` of 0 (hidden through the legend) get no angle;
 * a weight between 0 and 1 (a slice easing out) gets part of its share.
 */
export function pieAngles(
  values: readonly number[],
  opts: { start?: number; sweep?: number; weights?: readonly number[] } = {},
): ArcSpan[] {
  const { start = 0, sweep = TAU, weights } = opts;
  const v = values.map((x, i) => (Number.isFinite(x) && x > 0 ? x : 0) * (weights?.[i] ?? 1));
  const sum = v.reduce((a, b) => a + b, 0);
  let at = start;
  return v.map((x) => {
    const a0 = at;
    at += sum > 0 ? (x / sum) * sweep : 0;
    return { a0, a1: at };
  });
}

/** Equal angles (rose petals, polar bars): `n` spans over `sweep`, hidden ones closed. */
export function equalAngles(
  n: number,
  opts: { start?: number; sweep?: number; weights?: readonly number[] } = {},
): ArcSpan[] {
  return pieAngles(
    Array.from({ length: n }, () => 1),
    opts,
  );
}

export interface PieItem {
  key: string;
  name: string;
  value: number;
  color?: string;
  /** Items folded into this one (the merged 其他 slice). */
  members?: readonly PieItem[];
}

/**
 * Folds every item whose share of the total is below `threshold` (0–1) into one slice
 * named `otherName`, placed last. Nothing is merged when fewer than two items qualify
 * (one small slice stays itself) or the threshold is 0.
 */
export function mergeSmall(
  items: readonly PieItem[],
  threshold: number,
  otherName = '其他',
): PieItem[] {
  if (!(threshold > 0)) return [...items];
  const total = items.reduce((a, b) => a + (b.value > 0 ? b.value : 0), 0);
  if (total <= 0) return [...items];
  const small = items.filter((it) => (it.value > 0 ? it.value : 0) / total < threshold);
  if (small.length < 2) return [...items];
  const keep = items.filter((it) => !small.includes(it));
  return [
    ...keep,
    {
      key: '__other',
      name: otherName,
      value: small.reduce((a, b) => a + (b.value > 0 ? b.value : 0), 0),
      members: small,
    },
  ];
}

/* ---------- outside labels ---------- */

export interface LabelSpot {
  /** Mid angle of the slice. */
  angle: number;
  /** Radius where the leader line starts (the slice's outer edge). */
  r: number;
}

export interface PlacedLabel {
  side: 'left' | 'right';
  /** Leader line: from the arc, out along the mid angle, then across to the text. */
  points: [number, number][];
  /** Text anchor point (baseline middle) and alignment. */
  x: number;
  y: number;
  /** Index into the input. */
  index: number;
}

/**
 * Places one label per slice outside the circle, left or right of it, with at least `gap`
 * px between label centres on each side (labels are pushed apart in order, then the column
 * is shifted back inside `top`–`bottom`; if it cannot fit, the labels are spread evenly).
 * The text sits `reach` px from the centre horizontally, beyond the leader's `out` px elbow.
 */
export function layoutLabels(
  spots: readonly LabelSpot[],
  opts: {
    cx: number;
    cy: number;
    /** Largest slice radius (the column sits beyond it). */
    radius: number;
    out?: number;
    reach?: number;
    gap?: number;
    top?: number;
    bottom?: number;
  },
): PlacedLabel[] {
  const { cx, cy, radius, out = 14, gap = 16 } = opts;
  const reach = opts.reach ?? radius + out + 14;
  const top = opts.top ?? -Infinity;
  const bottom = opts.bottom ?? Infinity;
  const placed: PlacedLabel[] = [];
  for (const side of ['right', 'left'] as const) {
    const col = spots
      .map((s, index) => {
        const a = normAngle(s.angle);
        const elbow = polarPoint(cx, cy, s.r + out, a);
        return { s, a, index, elbow, y: elbow[1] };
      })
      .filter((c) => (side === 'right' ? c.a < Math.PI : c.a >= Math.PI))
      .sort((p, q) => p.y - q.y);
    const ys = spreadColumn(
      col.map((c) => c.y),
      gap,
      top,
      bottom,
    );
    col.forEach((c, k) => {
      const y = ys[k]!;
      const dir = side === 'right' ? 1 : -1;
      const tx = cx + dir * reach;
      // keep the elbow outside the slice but on the label's level when it was pushed
      const ex = side === 'right' ? Math.max(c.elbow[0], cx) : Math.min(c.elbow[0], cx);
      placed.push({
        side,
        index: c.index,
        points: [polarPoint(cx, cy, c.s.r + 2, c.a), [ex, c.elbow[1]], [tx - dir * 4, y]],
        x: tx,
        y,
      });
    });
  }
  return placed.sort((a, b) => a.index - b.index);
}

/**
 * Sorted positions pushed apart to at least `gap`, then shifted to fit [top, bottom].
 * Too many to fit: spread evenly over the range.
 */
export function spreadColumn(ys: readonly number[], gap: number, top: number, bottom: number) {
  const n = ys.length;
  if (!n) return [];
  const out = [...ys];
  for (let i = 1; i < n; i++) out[i] = Math.max(out[i]!, out[i - 1]! + gap);
  if (Number.isFinite(bottom) && out[n - 1]! > bottom) {
    out[n - 1] = bottom;
    for (let i = n - 2; i >= 0; i--) out[i] = Math.min(out[i]!, out[i + 1]! - gap);
  }
  if (Number.isFinite(top) && out[0]! < top) {
    if (Number.isFinite(bottom) && (n - 1) * gap > bottom - top) {
      const step = n > 1 ? (bottom - top) / (n - 1) : 0;
      return out.map((_, i) => top + step * i);
    }
    out[0] = top;
    for (let i = 1; i < n; i++) out[i] = Math.max(out[i]!, out[i - 1]! + gap);
  }
  return out;
}

/* ---------- rose, radar, gauge ---------- */

/**
 * Radius of a rose petal. 'radius': the radius grows with the value; 'area': the petal's
 * area does (r² grows linearly), which reads truer for shares.
 */
export function roseRadius(
  value: number,
  max: number,
  r0: number,
  r1: number,
  mode: 'area' | 'radius' = 'area',
) {
  const t = max > 0 && Number.isFinite(value) ? Math.max(0, Math.min(1, value / max)) : 0;
  return mode === 'radius' ? r0 + (r1 - r0) * t : Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * t);
}

/** Angle of radar axis `i` of `n`, from `start`. */
export const axisAngle = (i: number, n: number, start = 0) => start + (TAU * i) / Math.max(1, n);

/**
 * Radar vertices: value `values[i]` on axis i, scaled by that axis' max (`maxes[i]`, or the
 * single number for all), clamped to the outer ring; missing values sit at the centre.
 */
export function radarPoints(
  values: readonly number[],
  maxes: number | readonly number[],
  cx: number,
  cy: number,
  R: number,
  start = 0,
): [number, number][] {
  const n = values.length;
  return values.map((v, i) => {
    const m = typeof maxes === 'number' ? maxes : (maxes[i] ?? 1);
    const t = m > 0 && Number.isFinite(v) ? Math.max(0, Math.min(1, v / m)) : 0;
    return polarPoint(cx, cy, R * t, axisAngle(i, n, start));
  });
}

/** Closed path through points. */
export const polygonPath = (pts: readonly (readonly [number, number])[]) =>
  pts.length ? `M${pts.map((p) => `${p[0]} ${p[1]}`).join('L')}Z` : '';

/** Gauge: the angle for `value` between `min` (at `start`) and `max` (at `end`), clamped. */
export function gaugeAngle(value: number, min: number, max: number, start: number, end: number) {
  const t = max > min && Number.isFinite(value) ? (value - min) / (max - min) : 0;
  return start + Math.max(0, Math.min(1, t)) * (end - start);
}

/**
 * Bounding box of an arc of radius r over [a0, a1] around (0, 0), plus the centre: what a
 * gauge or half donut needs to sit centred in its box.
 */
export function arcBounds(a0: number, a1: number, r: number) {
  const pts: [number, number][] = [[0, 0], polarPoint(0, 0, r, a0), polarPoint(0, 0, r, a1)];
  // the four compass points inside the span
  for (let k = Math.ceil(a0 / (Math.PI / 2)); k * (Math.PI / 2) <= a1; k++)
    pts.push(polarPoint(0, 0, r, k * (Math.PI / 2)));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}
