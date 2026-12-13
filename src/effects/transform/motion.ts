/*
 * Motion curves for the transform effects. Pure functions, no DOM: each effect samples a
 * curve into Web Animations keyframes, so a reel can overshoot by a fixed amount in its
 * own units, a ghost copy can trail the reel by a few milliseconds, and the same curve
 * answers "where is it now?" when a new value interrupts a roll.
 */

/** A CSS-style cubic Bézier timing function as a plain function of progress. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1,
    bx = 3 * (x2 - x1) - cx,
    ax = 1 - cx - bx;
  const cy = 3 * y1,
    by = 3 * (y2 - y1) - cy,
    ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    // Newton, then bisection if the slope is flat
    let t = x;
    for (let i = 0; i < 6; i++) {
      const e = sx(t) - x;
      const d = dx(t);
      if (Math.abs(e) < 1e-5) return sy(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0,
      hi = 1;
    t = x;
    for (let i = 0; i < 24; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-5) break;
      if (v < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

/** Named curves the effects accept. */
export type MotionEasing = 'spring' | 'smooth' | 'out' | 'inOut' | 'linear';

const SMOOTH = cubicBezier(0.22, 1, 0.36, 1);
const OUT = cubicBezier(0.16, 1, 0.3, 1);
const IN_OUT = cubicBezier(0.65, 0, 0.35, 1);
// the run-up of a spring: a quick start, a long glide into the peak
const RUN = cubicBezier(0.45, 0.05, 0.2, 1);

/** CSS timing functions matching the curves below. */
export const CSS_EASE = {
  run: 'cubic-bezier(0.45, 0.05, 0.2, 1)',
  swing: 'cubic-bezier(0.37, 0, 0.63, 1)',
  smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
  out: 'cubic-bezier(0.16, 1, 0.3, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
} as const;
const SWING = cubicBezier(0.37, 0, 0.63, 1);

/** A point of a curve: at time `t` (0–1) the value is `v`; `ease` leads to the next point. */
export interface CurveNode {
  t: number;
  v: number;
  ease: string;
}

/**
 * A curve as a few nodes joined by CSS easings, so it becomes a handful of keyframes
 * (cheap to build) while JavaScript can still read any moment of it (`fromNodes`).
 * `spring` runs up to `1 + over` at `peak` of the time with zero speed, swings back
 * once (about a tenth of the overshoot below 1) and settles exactly on 1.
 */
export function curveNodes(name: MotionEasing | string, over = 0.12, peak = 0.7): CurveNode[] {
  if (name === 'spring') {
    const o = Math.max(0, over);
    if (o === 0)
      return [
        { t: 0, v: 0, ease: CSS_EASE.run },
        { t: 1, v: 1, ease: 'linear' },
      ];
    const p = Math.min(0.95, Math.max(0.3, peak));
    return [
      { t: 0, v: 0, ease: CSS_EASE.run },
      { t: p, v: 1 + o, ease: CSS_EASE.swing },
      { t: p + (1 - p) * 0.62, v: 1 - o * 0.1, ease: CSS_EASE.swing },
      { t: 1, v: 1, ease: 'linear' },
    ];
  }
  const ease = name === 'smooth' || name === 'out' || name === 'inOut' ? CSS_EASE[name] : 'linear';
  return [
    { t: 0, v: 0, ease },
    { t: 1, v: 1, ease: 'linear' },
  ];
}

const EASE_FN: Record<string, (t: number) => number> = {
  [CSS_EASE.run]: RUN,
  [CSS_EASE.swing]: SWING,
  [CSS_EASE.smooth]: SMOOTH,
  [CSS_EASE.out]: OUT,
  [CSS_EASE.inOut]: IN_OUT,
};

/** The curve the nodes describe, as a function of time 0–1. */
export function fromNodes(nodes: readonly CurveNode[]) {
  return (t: number) => {
    if (t <= nodes[0]!.t) return nodes[0]!.v;
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i]!,
        b = nodes[i + 1]!;
      if (t <= b.t) {
        const k = (t - a.t) / Math.max(1e-9, b.t - a.t);
        const e = EASE_FN[a.ease] ?? ((x: number) => x);
        return a.v + (b.v - a.v) * e(k);
      }
    }
    return nodes[nodes.length - 1]!.v;
  };
}

/** Travel 0 → 1 past the end by `over`, back once, settled at 1 (see `curveNodes`). */
export function overshoot(over: number, peak = 0.7) {
  return fromNodes(curveNodes('spring', over, peak));
}

/** A named curve (with `over` for `spring`) as a function of progress. */
export function curve(name: MotionEasing | string, over = 0.12): (t: number) => number {
  return fromNodes(curveNodes(name, over));
}

/** `n + 1` evenly spaced samples of `f` over [0, 1]. */
export function samples(f: (t: number) => number, n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(f(i / n));
  return out;
}

/** Positive modulo. */
export const mod = (a: number, n: number) => ((a % n) + n) % n;

/** A small seeded random generator (mulberry32). */
export function seeded(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** True where the Web Animations API is available on `el`. */
export const canAnimate = (el: Element | null | undefined): el is Element =>
  !!el && typeof (el as Element).animate === 'function';
