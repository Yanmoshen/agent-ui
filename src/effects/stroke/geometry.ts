/*
 * Geometry of the stroke effects (phase 4, batch 4). Pure functions, no DOM, so the shapes
 * can be tested and are the same on every render for the same input and seed.
 *
 * A drawn line is a "pen stroke": a centre line plus a filled ribbon around it whose
 * width follows the pen's speed. The pen lands slowly, speeds up, slows into sharp turns
 * and before it lifts; where it is slow the ink builds up (the ribbon swells and a darker
 * pool is left), where it is quick the line thins. The same speed curve gives the timing
 * keyframes, so the drawing visibly slows exactly where the line is thicker.
 */
import { seeded } from '../transform/motion';

export { seeded };

/** A point `[x, y]` in px (y down). */
export type Pt = readonly [number, number];

/** A box in px. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};
const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

/** Total length of a polyline. */
export function polyLength(p: readonly Pt[]): number {
  let L = 0;
  for (let i = 1; i < p.length; i++)
    L += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]);
  return L;
}

/** Chaikin corner cutting, `n` rounds; the end points stay where they are. */
export function chaikin(p: readonly Pt[], n = 2): Pt[] {
  let cur: Pt[] = [...p];
  for (let r = 0; r < n && cur.length > 2; r++) {
    const out: Pt[] = [cur[0]!];
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i]!,
        b = cur[i + 1]!;
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    out.push(cur[cur.length - 1]!);
    cur = out;
  }
  return cur;
}

/** Points every `step` px along a polyline (first and last kept); at least two. */
export function resample(p: readonly Pt[], step: number): Pt[] {
  if (p.length === 0) return [];
  if (p.length === 1) return [p[0]!, p[0]!];
  const L = polyLength(p);
  const n = Math.max(1, Math.round(L / Math.max(0.25, step)));
  const out: Pt[] = [p[0]!];
  let seg = 0,
    segStart = 0;
  for (let k = 1; k < n; k++) {
    const s = (L * k) / n;
    while (seg < p.length - 2) {
      const len = Math.hypot(p[seg + 1]![0] - p[seg]![0], p[seg + 1]![1] - p[seg]![1]);
      if (segStart + len >= s) break;
      segStart += len;
      seg++;
    }
    const a = p[seg]!,
      b = p[seg + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u = clamp01((s - segStart) / len);
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  out.push(p[p.length - 1]!);
  return out;
}

/** SVG path data through the points (`M … L …`), optionally closed. */
export function pathD(p: readonly Pt[], close = false): string {
  if (!p.length) return '';
  let d = `M${f1(p[0]![0])} ${f1(p[0]![1])}`;
  for (let i = 1; i < p.length; i++) d += `L${f1(p[i]![0])} ${f1(p[i]![1])}`;
  return close ? d + 'Z' : d;
}

/** Smooth 1-D value noise in about [-1, 1], seeded: `noise(x)` changes over ~1 unit of x. */
export function valueNoise(seed: number) {
  const rand = seeded(seed);
  const table = Array.from({ length: 64 }, () => rand() * 2 - 1);
  return (x: number) => {
    const i = Math.floor(x),
      f = x - i;
    const a = table[((i % 64) + 64) % 64]!,
      b = table[(((i + 1) % 64) + 64) % 64]!;
    return a + (b - a) * smooth(f);
  };
}

/* ================================================================== pen strokes */

export interface PenOptions {
  /** Nominal pen width, px. */
  width: number;
  /** Pen speed at full pace, px per ms. Default 1 (scale the result with `retime`). */
  speed?: number;
  /** 0–1: how much the width follows the speed (pressure). Default 0.6. */
  pressure?: number;
  /** 0–1: how much the pen slows at the start, the end and sharp turns. Default 0.65. */
  linger?: number;
  /** 0–1: how thin the line gets as the pen lifts. Default 0.5. */
  taper?: number;
  /** Seed for the small irregularities. Default 1. */
  seed?: number;
  /** Corner-cutting rounds before sampling. Default 2. */
  smoothing?: number;
  /** Timing keyframes per stroke. Default 14. */
  frames?: number;
}

/** A timing keyframe: at time `t` (0–1 of the stroke) the pen has covered `s` (0–1). */
export interface PenFrame {
  t: number;
  s: number;
}

export interface PenSample {
  x: number;
  y: number;
  nx: number;
  ny: number;
  w: number;
  s: number;
}

export interface PenStroke {
  /** Centre line, path data. */
  center: string;
  /** The filled ribbon (variable width, round ends), path data. */
  ribbon: string;
  /** Length of the centre line, px. */
  length: number;
  /** Widest point of the ribbon, px. */
  maxWidth: number;
  /** ms at `speed`. */
  duration: number;
  /** Timing keyframes, evenly spaced in time. */
  frames: PenFrame[];
  /** Where the ink built up: darker pools at the landing, the lift and sharp turns (`s`: 0–1 along). */
  pools: { x: number; y: number; r: number; s: number }[];
  /** The samples: point, unit normal, width and distance along (0–1), for partial drawing. */
  samples: PenSample[];
  /** Bounding box of the ribbon. */
  box: Box;
  /** First and last points of the centre line. */
  start: Pt;
  end: Pt;
}

/**
 * Turns a centre line into a pen stroke: the line smoothed and resampled, a speed for each
 * sample (slow landing, quick middle, slow turns, slow lift, a little irregular), a width
 * for each sample (thicker where slower), the ribbon outline around it and timing keyframes.
 */
export function penStroke(points: readonly Pt[], o: PenOptions): PenStroke {
  const W = Math.max(0.2, o.width);
  const speed = Math.max(1e-3, o.speed ?? 1);
  const pressure = clamp01(o.pressure ?? 0.6);
  const linger = clamp01(o.linger ?? 0.65);
  const taper = clamp01(o.taper ?? 0.5);
  const seed = o.seed ?? 1;
  const F = Math.max(2, Math.round(o.frames ?? 14));

  let src = points.length ? [...points] : ([[0, 0]] as Pt[]);
  if (polyLength(src) < 0.5) {
    // a dot: a tiny stroke so it still has a direction and two ends
    const p = src[0]!;
    src = [
      [p[0] - W * 0.15, p[1]],
      [p[0] + W * 0.15, p[1]],
    ];
  }
  const step = Math.max(1, W * 0.7);
  const pts = resample(chaikin(src, o.smoothing ?? 2), step);
  const n = pts.length;
  const cum = [0];
  for (let i = 1; i < n; i++)
    cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const L = Math.max(1e-3, cum[n - 1]!);

  // tangents and turning at each sample (over a window of about one pen width each side)
  const k = Math.max(1, Math.round(W / step));
  const tan: Pt[] = [];
  const turn: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - k)]!,
      b = pts[Math.min(n - 1, i + k)]!,
      c = pts[i]!;
    const tx = b[0] - a[0],
      ty = b[1] - a[1];
    const tl = Math.hypot(tx, ty) || 1;
    tan.push([tx / tl, ty / tl]);
    const u1x = c[0] - a[0],
      u1y = c[1] - a[1],
      u2x = b[0] - c[0],
      u2y = b[1] - c[1];
    const l1 = Math.hypot(u1x, u1y),
      l2 = Math.hypot(u2x, u2y);
    if (l1 < 1e-6 || l2 < 1e-6) turn.push(0);
    else {
      const cos = (u1x * u2x + u1y * u2y) / (l1 * l2);
      turn.push(Math.acos(Math.max(-1, Math.min(1, cos))));
    }
  }

  // speed per sample: slow landing, slow lift, slow sharp turns, gentle irregularity
  const nz = valueNoise(seed * 7 + 3);
  const nw = valueNoise(seed * 13 + 5);
  const land = Math.min(L * 0.32, W * 6),
    lift = Math.min(L * 0.28, W * 5);
  const v: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = cum[i]!;
    let f = 1;
    f *= 1 - linger * 0.78 * (1 - smooth(s / Math.max(1e-3, land)));
    f *= 1 - linger * 0.62 * (1 - smooth((L - s) / Math.max(1e-3, lift)));
    f *= 1 - linger * 0.6 * smooth(turn[i]! / (Math.PI * 0.42));
    f *= 1 + 0.14 * nz(s / (W * 9));
    v.push(speed * Math.max(0.12, f));
  }
  // time per sample
  const time = [0];
  for (let i = 1; i < n; i++)
    time.push(time[i - 1]! + (cum[i]! - cum[i - 1]!) / ((v[i]! + v[i - 1]!) / 2));
  const T = Math.max(1, time[n - 1]!);

  // width per sample: the slower, the wider; thinner as the pen lifts
  const lift2 = Math.min(L * 0.2, W * 4);
  const w: number[] = [];
  let maxW = 0;
  for (let i = 0; i < n; i++) {
    const s = cum[i]!;
    const slow = 1 - Math.min(1, v[i]! / speed);
    let ww = W * (1 + pressure * (0.75 * slow - 0.12) + pressure * 0.09 * nw(s / (W * 6)));
    ww *= 1 - taper * 0.55 * (1 - smooth((L - s) / Math.max(1e-3, lift2)));
    ww = Math.max(W * 0.28, ww);
    w.push(ww);
    if (ww > maxW) maxW = ww;
  }

  // ribbon: left side forward, a round cap, right side back, a round cap
  const left: Pt[] = [],
    right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [tx, ty] = tan[i]!;
    const nx = -ty,
      ny = tx;
    const h = w[i]! / 2;
    left.push([pts[i]![0] + nx * h, pts[i]![1] + ny * h]);
    right.push([pts[i]![0] - nx * h, pts[i]![1] - ny * h]);
  }
  const cap = (c: Pt, t: Pt, r: number, forward: boolean): Pt[] => {
    const out: Pt[] = [];
    const nx = -t[1],
      ny = t[0];
    for (let j = 1; j < 6; j++) {
      const th = (j / 6) * Math.PI;
      const cs = Math.cos(th),
        sn = Math.sin(th);
      // forward: from +n round through +t to -n; back: from -n through -t to +n
      const dx = forward ? nx * cs + t[0] * sn : -nx * cs - t[0] * sn;
      const dy = forward ? ny * cs + t[1] * sn : -ny * cs - t[1] * sn;
      out.push([c[0] + dx * r, c[1] + dy * r]);
    }
    return out;
  };
  const outline = [
    ...left,
    ...cap(pts[n - 1]!, tan[n - 1]!, w[n - 1]! / 2, true),
    ...right.reverse(),
    ...cap(pts[0]!, tan[0]!, w[0]! / 2, false),
  ];

  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const [x, y] of outline) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }

  // timing keyframes, evenly spaced in time
  const frames: PenFrame[] = [];
  let j = 0;
  for (let f = 0; f <= F; f++) {
    const tt = (T * f) / F;
    while (j < n - 2 && time[j + 1]! < tt) j++;
    const ta = time[j]!,
      tb = time[j + 1] ?? ta;
    const u = tb > ta ? clamp01((tt - ta) / (tb - ta)) : 1;
    const s = cum[j]! + ((cum[j + 1] ?? cum[j]!) - cum[j]!) * u;
    frames.push({ t: f / F, s: f === F ? 1 : clamp01(s / L) });
  }

  // ink pools: the landing, the lift, and the sharpest turns
  const pools: PenStroke['pools'] = [{ x: pts[0]![0], y: pts[0]![1], r: w[0]! * 0.42, s: 0 }];
  for (let i = k + 1; i < n - k - 1; i++) {
    const t = turn[i]!;
    if (t > 0.9 && t >= turn[i - 1]! && t >= turn[i + 1]!)
      pools.push({ x: pts[i]![0], y: pts[i]![1], r: w[i]! * 0.4, s: cum[i]! / L });
  }
  if (L > W * 1.5) pools.push({ x: pts[n - 1]![0], y: pts[n - 1]![1], r: w[n - 1]! * 0.34, s: 1 });
  const samples: PenSample[] = pts.map((p, i) => ({
    x: p[0],
    y: p[1],
    nx: -tan[i]![1],
    ny: tan[i]![0],
    w: w[i]!,
    s: cum[i]! / L,
  }));

  return {
    center: pathD(pts),
    ribbon: pathD(outline, true),
    length: L,
    maxWidth: maxW,
    duration: T,
    frames,
    pools,
    samples,
    box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
    start: pts[0]!,
    end: pts[n - 1]!,
  };
}

/* ================================================================== line boxes */

/**
 * Line boxes from client rects (an inline element's `getClientRects()`, relative to an
 * origin): empty rects dropped, rects on the same line merged (they overlap vertically by
 * more than half the smaller height), sorted top to bottom, then left to right. One box
 * per line, in reading order.
 */
export function lineBoxes(rects: readonly Box[]): Box[] {
  const list = rects.filter((r) => r.w > 0.5 && r.h > 0.5).sort((a, b) => a.y - b.y || a.x - b.x);
  const out: Box[] = [];
  for (const r of list) {
    const same = out.find((o) => {
      const top = Math.max(o.y, r.y),
        bot = Math.min(o.y + o.h, r.y + r.h);
      return bot - top > Math.min(o.h, r.h) * 0.5;
    });
    if (same) {
      const x0 = Math.min(same.x, r.x),
        y0 = Math.min(same.y, r.y);
      same.w = Math.max(same.x + same.w, r.x + r.w) - x0;
      same.h = Math.max(same.y + same.h, r.y + r.h) - y0;
      same.x = x0;
      same.y = y0;
    } else out.push({ ...r });
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

/** The smallest box around all boxes (zero box when there are none). */
export function unionBox(boxes: readonly Box[]): Box {
  if (!boxes.length) return { x: 0, y: 0, w: 0, h: 0 };
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const b of boxes) {
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w);
    y1 = Math.max(y1, b.y + b.h);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * Splits `total` ms between items by their weights (lengths), leaving `gap` ms between
 * consecutive items: start and duration of each. Items never get less than `min` ms.
 */
export function shareTime(
  weights: readonly number[],
  total: number,
  gap = 0,
  min = 60,
): { start: number; duration: number }[] {
  const n = weights.length;
  if (!n) return [];
  const g = Math.max(0, gap);
  const avail = Math.max(n * min, total - g * (n - 1));
  const sum = weights.reduce((a, b) => a + Math.max(0, b), 0) || n;
  let t = 0;
  return weights.map((wt) => {
    const d = Math.max(min, (avail * (sum === n && !wt ? 1 : Math.max(0, wt))) / sum);
    const r = { start: t, duration: d };
    t += d + g;
    return r;
  });
}

/* ================================================================== underline */

export type UnderlineStyle = 'straight' | 'wobble' | 'double' | 'wave';

/**
 * Centre lines under one line box: `y` is the line's baseline for the underline (box
 * bottom plus offset). `double` gives two lines (the second a little shorter, drawn
 * after); the rest one. Units px; `em` is the font size.
 */
export function underlineLines(
  x0: number,
  x1: number,
  y: number,
  style: UnderlineStyle,
  thickness: number,
  em: number,
  seed: number,
): Pt[][] {
  const rand = seeded(seed * 977 + 11);
  const len = Math.max(1, x1 - x0);
  const n = Math.max(8, Math.round(len / Math.max(2, em * 0.12)));
  const line = (a: number, b: number, yy: number, amp: number, drift: number, s: number) => {
    const nz = valueNoise(s);
    const out: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = a + (b - a) * u;
      out.push([x, yy + amp * nz((u * (b - a)) / (em * 1.6)) - drift * u]);
    }
    return out;
  };
  switch (style) {
    case 'wobble':
      // a hand drawing it: the line wanders and drifts up a little toward the end
      return [line(x0, x1, y, thickness * 0.55 + em * 0.018, em * 0.03 * (0.5 + rand()), seed)];
    case 'double': {
      const gap = thickness * 1.6 + em * 0.05;
      const inset = len * (0.02 + rand() * 0.03);
      return [
        line(x0, x1, y, thickness * 0.25, em * 0.008, seed),
        line(x0 + inset, x1 - inset * 1.8, y + gap, thickness * 0.3, -em * 0.006, seed + 101),
      ];
    }
    case 'wave': {
      const amp = thickness * 0.9 + em * 0.045;
      const wl = em * 0.55;
      const m = Math.max(12, Math.round(len / (wl / 10)));
      const phase = rand() * Math.PI * 2;
      const out: Pt[] = [];
      for (let i = 0; i <= m; i++) {
        const x = x0 + (len * i) / m;
        out.push([x, y + amp * Math.sin(((x - x0) / wl) * Math.PI * 2 + phase)]);
      }
      return [out];
    }
    default:
      return [line(x0, x1, y, 0, 0, seed)];
  }
}

/* ================================================================== highlighter */

export interface MarkerBand {
  /** The band outline: rough top and bottom edges, slanted chisel ends. */
  outline: Pt[];
  /** Rotation in degrees around (cx, cy). */
  angle: number;
  cx: number;
  cy: number;
  /** Darker streaks along the band (the felt's grain), as centre lines. */
  streaks: Pt[][];
  /** Where the marker paused (start and end): darker pools. */
  pools: { x: number; y: number; rx: number; ry: number }[];
  /** Horizontal extent, for the sweep. */
  x0: number;
  x1: number;
}

/**
 * Marker bands over line boxes: each box (already padded) becomes one sweep, or two that
 * overlap when the line is longer than `maxSweep` px (the overlap reads darker). The edges
 * are rough, the ends cut at the felt's angle, each band tilted by up to `jitter` degrees.
 */
export function markerBands(
  boxes: readonly Box[],
  jitter: number,
  seed: number,
  maxSweep = Infinity,
): MarkerBand[] {
  const out: MarkerBand[] = [];
  boxes.forEach((b, li) => {
    const parts = Math.max(1, Math.ceil(b.w / Math.max(40, maxSweep)));
    const overlap = Math.min(b.h * 0.6, b.w * 0.05);
    for (let p = 0; p < parts; p++) {
      const rand = seeded(seed * 7919 + li * 131 + p * 17 + 1);
      const nz = valueNoise(seed * 31 + li * 7 + p);
      const a = b.x + (b.w * p) / parts - (p > 0 ? overlap : 0);
      const z = b.x + (b.w * (p + 1)) / parts + (p < parts - 1 ? overlap * 0.2 : 0);
      const top = b.y,
        bot = b.y + b.h,
        h = b.h;
      const slant = h * (0.18 + rand() * 0.12); // chisel tip
      const rough = h * 0.045;
      const n = Math.max(6, Math.round((z - a) / Math.max(3, h * 0.35)));
      const upper: Pt[] = [],
        lower: Pt[] = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const x = a + slant + (z - a - slant * 1.4) * u;
        upper.push([x, top + rough * nz(u * n * 0.7) + rough * 0.6 * (rand() - 0.5)]);
        lower.push([
          x - slant * 0.6,
          bot + rough * nz(u * n * 0.7 + 17) + rough * 0.6 * (rand() - 0.5),
        ]);
      }
      // start: a slanted, slightly frayed edge; end: the marker lifting, a softer slant
      const outline: Pt[] = [
        [a + slant * 0.2, top + h * 0.12],
        ...upper,
        [z + slant * 0.15, top + h * 0.35],
        [z - slant * 0.1, bot - h * 0.1],
        ...lower.reverse(),
        [a - slant * 0.25, bot - h * 0.2],
        [a - slant * 0.05, top + h * 0.55],
      ];
      const streaks: Pt[][] = [];
      const ns = 2 + Math.floor(rand() * 2);
      for (let s = 0; s < ns; s++) {
        const yy = top + h * (0.2 + 0.6 * ((s + rand() * 0.6) / ns));
        const sa = a + (z - a) * rand() * 0.25,
          sz = z - (z - a) * rand() * 0.2;
        streaks.push([
          [sa, yy],
          [(sa + sz) / 2, yy + rough * (rand() - 0.5) * 2],
          [sz, yy + rough * (rand() - 0.5)],
        ]);
      }
      out.push({
        outline,
        angle: (rand() * 2 - 1) * jitter,
        cx: (a + z) / 2,
        cy: (top + bot) / 2,
        streaks,
        pools: [
          { x: a + slant * 0.35, y: top + h * 0.5, rx: h * 0.22, ry: h * 0.5 },
          { x: z - slant * 0.2, y: top + h * 0.5, rx: h * 0.16, ry: h * 0.46 },
        ],
        x0: a - slant,
        x1: z + slant,
      });
    }
  });
  return out;
}

/* ================================================================== hand annotations */

export type AnnotateType =
  'circle' | 'box' | 'underline' | 'strike' | 'bracket' | 'cross' | 'arrow';
export type ArrowFrom = 'left' | 'right' | 'top' | 'bottom';

/** Samples a cubic Bézier into `n + 1` points. */
function cubic(a: Pt, b: Pt, c: Pt, d: Pt, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      m = 1 - t;
    out.push([
      m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c[0] + t * t * t * d[0],
      m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c[1] + t * t * t * d[1],
    ]);
  }
  return out;
}

/**
 * A hand-drawn line from `a` to `b`: ends nudged and run a little past, the middle bowed
 * by up to `rough` (0–3, relative to the length, capped in px).
 */
export function roughLine(a: Pt, b: Pt, rough: number, rand: () => number, over = 0.04): Pt[] {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len,
    uy = dy / len,
    nx = -uy,
    ny = ux;
  const off = Math.min(len * 0.035 + 1, 9) * rough;
  const j = () => (rand() * 2 - 1) * off;
  const o1 = len * over * rand(),
    o2 = len * over * rand();
  const A: Pt = [a[0] - ux * o1 + nx * j() * 0.5, a[1] - uy * o1 + ny * j() * 0.5];
  const D: Pt = [b[0] + ux * o2 + nx * j() * 0.5, b[1] + uy * o2 + ny * j() * 0.5];
  const bow = j();
  const B: Pt = [
    a[0] + dx * (0.3 + rand() * 0.1) + nx * (bow + j() * 0.3),
    a[1] + dy * (0.3 + rand() * 0.1) + ny * (bow + j() * 0.3),
  ];
  const C: Pt = [
    a[0] + dx * (0.65 + rand() * 0.1) + nx * (bow * 0.7 + j() * 0.3),
    a[1] + dy * (0.65 + rand() * 0.1) + ny * (bow * 0.7 + j() * 0.3),
  ];
  return cubic(A, B, C, D, Math.max(8, Math.min(48, Math.round(len / 6))));
}

/**
 * One loop round an ellipse: starts at a random angle, goes a little more than once round
 * (so the ends overlap rather than meet) and spirals slightly, so the end misses the start.
 */
export function roughEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rough: number,
  rand: () => number,
): Pt[] {
  const start = rand() * Math.PI * 2;
  const sweep = Math.PI * 2 * (1.06 + rand() * 0.1);
  const tilt = (rand() * 2 - 1) * 0.06 * rough;
  const drift = (0.05 + rand() * 0.05) * rough * (rand() < 0.5 ? -1 : 1);
  const wob = 0.025 * rough;
  const ph = rand() * 6.28,
    k = 2 + Math.floor(rand() * 2);
  const dcx = (rand() * 2 - 1) * rx * 0.04 * rough,
    dcy = (rand() * 2 - 1) * ry * 0.06 * rough;
  const n = Math.max(40, Math.round(((rx + ry) * sweep) / 6));
  const out: Pt[] = [];
  const ct = Math.cos(tilt),
    st = Math.sin(tilt);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const th = start + sweep * u;
    const f = 1 + drift * u + wob * Math.sin(th * k + ph);
    const x = Math.cos(th) * rx * f,
      y = Math.sin(th) * ry * f;
    out.push([cx + dcx + x * ct - y * st, cy + dcy + x * st + y * ct]);
  }
  return out;
}

export interface AnnotateOptions {
  type: AnnotateType;
  /** Bounding box of the element, px. */
  box: Box;
  /** Line boxes, for `underline` and `strike` (one stroke each); default `[box]`. */
  lines?: readonly Box[];
  /** 0–3. Default 1. */
  roughness?: number;
  /** Times the pen goes round (1–4). Default 2. */
  passes?: number;
  /** Space between the element and the mark, px. Default 6. */
  padding?: number;
  /** Seed: the same seed draws the same shape. Default 1. */
  seed?: number;
  /** Arrow: where it comes from. Default `left`. */
  arrowFrom?: ArrowFrom;
  /** Font size, px, for proportions that follow the text. Default 16. */
  em?: number;
}

/**
 * The strokes of a hand-drawn annotation, in drawing order: each is a centre line in px.
 * Pure and seeded, so a render, a resize or a replay draws the same marks.
 */
export function annotateStrokes(o: AnnotateOptions): Pt[][] {
  const rough = Math.max(0, Math.min(3, o.roughness ?? 1));
  const passes = Math.max(1, Math.min(4, Math.round(o.passes ?? 2)));
  const pad = o.padding ?? 6;
  const em = o.em ?? 16;
  const seed = o.seed ?? 1;
  const b = o.box;
  const x0 = b.x - pad,
    y0 = b.y - pad,
    x1 = b.x + b.w + pad,
    y1 = b.y + b.h + pad;
  const out: Pt[][] = [];
  for (let p = 0; p < passes; p++) {
    const rand = seeded(seed * 1009 + p * 7 + 1);
    // later passes a touch off the first: a hand going round again
    const sh = p === 0 ? 0 : 1;
    const jx = sh * (rand() * 2 - 1) * Math.min(4, 1 + rough * 1.5);
    const jy = sh * (rand() * 2 - 1) * Math.min(3, 1 + rough);
    switch (o.type) {
      case 'circle': {
        const rx = (b.w / 2 + pad) * 1.08 + 2,
          ry = (b.h / 2 + pad) * 1.12 + 2;
        out.push(roughEllipse(b.x + b.w / 2 + jx, b.y + b.h / 2 + jy, rx, ry, rough, rand));
        break;
      }
      case 'box': {
        const c: Pt[] = [
          [x0 + jx, y0 + jy],
          [x1 + jx, y0 - jy],
          [x1 - jx, y1 + jy],
          [x0 - jx, y1 - jy],
        ];
        for (let s = 0; s < 4; s++) out.push(roughLine(c[s]!, c[(s + 1) % 4]!, rough, rand, 0.05));
        break;
      }
      case 'underline':
      case 'strike': {
        for (const l of o.lines?.length ? o.lines : [b]) {
          const y =
            o.type === 'underline'
              ? l.y + l.h + pad * 0.35 + jy * 0.5
              : l.y + l.h * 0.56 + jy * 0.4;
          out.push(
            roughLine(
              [l.x - pad * 0.3, y],
              [l.x + l.w + pad * 0.3, y - jy * 0.3],
              rough,
              rand,
              0.03,
            ),
          );
        }
        break;
      }
      case 'bracket': {
        const arm = Math.min(em * 0.6, b.w * 0.2 + 4);
        const L: Pt[] = [
          [x0 + arm + jx, y0 + jy],
          [x0 + jx * 0.5, y0 + jy * 0.5 + 1],
          [x0 - jx * 0.5, y1 - 1],
          [x0 + arm - jx, y1 - jy],
        ];
        const R: Pt[] = [
          [x1 - arm + jx, y0 - jy],
          [x1 - jx * 0.5, y0 + 1],
          [x1 + jx * 0.5, y1 - jy * 0.5 - 1],
          [x1 - arm - jx, y1 + jy],
        ];
        for (const side of [L, R]) {
          const line: Pt[] = [];
          for (let s = 0; s < 3; s++) {
            const seg = roughLine(side[s]!, side[s + 1]!, rough * 0.6, rand, 0.01);
            line.push(...(s ? seg.slice(1) : seg));
          }
          out.push(line);
        }
        break;
      }
      case 'cross': {
        out.push(roughLine([x0 + jx, y0 + jy], [x1 - jx, y1 + jy], rough, rand, 0.03));
        out.push(roughLine([x1 + jx, y0 - jy], [x0 - jx, y1 - jy], rough, rand, 0.03));
        break;
      }
      case 'arrow': {
        if (p > 0) break; // one arrow; extra passes go over the head only
        const from = o.arrowFrom ?? 'left';
        const reach = Math.max(em * 2.2, 36);
        const cy = b.y + b.h / 2,
          cx = b.x + b.w / 2;
        let tip: Pt, tail: Pt, bend: Pt;
        if (from === 'left') {
          tip = [x0 - 2, cy];
          tail = [x0 - reach, cy + reach * 0.7];
          bend = [x0 - reach * 0.95, cy + reach * 0.05];
        } else if (from === 'right') {
          tip = [x1 + 2, cy];
          tail = [x1 + reach, cy + reach * 0.7];
          bend = [x1 + reach * 0.95, cy + reach * 0.05];
        } else if (from === 'top') {
          tip = [cx, y0 - 2];
          tail = [cx - reach * 0.8, y0 - reach];
          bend = [cx - reach * 0.05, y0 - reach * 0.9];
        } else {
          tip = [cx, y1 + 2];
          tail = [cx - reach * 0.8, y1 + reach];
          bend = [cx - reach * 0.05, y1 + reach * 0.9];
        }
        const j = () => (rand() * 2 - 1) * rough * 3;
        const shaft = cubic(
          [tail[0] + j(), tail[1] + j()],
          [bend[0] + j(), bend[1] + j()],
          [bend[0] * 0.4 + tip[0] * 0.6 + j(), bend[1] * 0.4 + tip[1] * 0.6 + j()],
          tip,
          32,
        );
        out.push(shaft);
        // the head: two short strokes back from the tip, either side of the arrival direction
        const q = shaft[shaft.length - 4]!;
        const ang = Math.atan2(tip[1] - q[1], tip[0] - q[0]);
        const hl = Math.max(9, em * 0.55);
        for (let h = 0; h < passes; h++) {
          for (const side of [-1, 1]) {
            const a = ang + Math.PI + side * (0.5 + rand() * 0.12);
            const end: Pt = [tip[0] + Math.cos(a) * hl, tip[1] + Math.sin(a) * hl];
            out.push(roughLine(end, [tip[0] + h * 0.8, tip[1] - h * 0.6], rough * 0.4, rand, 0.02));
          }
        }
        break;
      }
    }
  }
  return out;
}
