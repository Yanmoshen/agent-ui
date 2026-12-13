/*
 * Timeline and easing helpers shared by the particle and story effects. They are the
 * approved samples' helpers, typed: every effect draws "the moment t" from closed-form
 * curves, so any moment can be drawn (and tested) without playing up to it.
 */

/** `v` limited to [a, b] (default [0, 1]). */
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** Linear interpolation from `a` to `b`. */
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Progress 0→1 of `t` through the segment [a, b], clamped. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

/** Cubic ease-in. */
export const eIn = (k: number) => k * k * k;
/** Cubic ease-out. */
export const eOut = (k: number) => 1 - Math.pow(1 - k, 3);
/** Cubic ease-in-out. */
export const eIO = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
/** Sine ease-in-out. */
export const eSine = (k: number) => -(Math.cos(Math.PI * k) - 1) / 2;
/** Ease-out with a small overshoot. */
export const eBack = (k: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
};
/** Inverse of `eIO`: the progress at which `eIO` reaches `y`. */
export const invEIO = (y: number) => (y < 0.5 ? Math.cbrt(y / 4) : 1 - Math.cbrt(2 * (1 - y)) / 2);

/** A small seeded random generator (mulberry32): same seed, same sequence. */
export const mulberry = (seed: number) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** A stable pseudo-random number in [0, 1) for an integer-ish input. */
export const hash = (n: number) => {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** SVG path data for a circle (empty when r ≤ 0), so many circles fit in one path. */
export const circ = (x: number, y: number, r: number) => {
  if (r <= 0) return '';
  // each number formatted once (scenes build hundreds of these a frame)
  const a = r.toFixed(2),
    d = (2 * r).toFixed(2);
  return `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${a} ${a} 0 1 0 ${d} 0a${a} ${a} 0 1 0 -${d} 0`;
};

/** SVG path data for a four-point star centred on (x, y). */
export const star4 = (x: number, y: number, r: number) =>
  `M${x} ${y - r} Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y} Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r} Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y} Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r} Z`;
