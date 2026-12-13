/*
 * The gold-dust particle engine shared by GoldDust, Celebrate, CursorTrail, HoverSplash and
 * DustText — the approved sample's engine, typed and made per-instance.
 *
 * - One requestAnimationFrame loop for every layer on the page. A layer is one canvas plus
 *   its particles; the loop steps and draws only the busy ones (alive particles, on screen,
 *   motion allowed) and stops completely when none is busy or the tab is hidden.
 * - Every look is pre-rendered once into small sprite canvases (gold-leaf faces and backs,
 *   glints, dots, bokeh, streaks, stars, rim light) and reused: no blur or shadow at run time.
 * - Each layer has a particle cap; at the cap the oldest particle goes first. A shared layer
 *   can also cap each caller (`Owner`) on its own.
 * - Canvases render at the device pixel ratio, at most 2.
 *
 * Nothing here touches the DOM until a layer or sprite is first needed, so importing it is
 * SSR-safe.
 */
import { lerp, eOut, mulberry } from '../lib/timeline';

export const TAU = Math.PI * 2;

/* ---------- random (seedable for tests) ---------- */
let R: () => number = Math.random;
/** Replace the random source (tests use a seeded one); call with no argument to restore. */
export function setRandom(fn?: () => number) {
  R = fn ?? Math.random;
}
export const rand = () => R();
export const rnd = (a: number, b: number) => a + R() * (b - a);
export const pick = () => (R() * 6) | 0;
export const shp = () => (R() * 3) | 0;

/** Device pixel ratio, at most 2. */
export const dprCap = () =>
  Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);

/* ================= palettes + pre-rendered sprites ================= */
const LIGHT = ['#E8BC55', '#D9A23A', '#C99426', '#B9861E', '#A87A1A', '#EDC765'];
const DARK = ['#FBEBB8', '#F3D58A', '#EDC765', '#E8BC55', '#D9A23A', '#F9E6AE'];
/** Left → right, deepening (DustText). */
export const RAMP = [
  '#FBEDC0',
  '#F6DE98',
  '#EFCC72',
  '#E8BC55',
  '#DFAE45',
  '#D4A038',
  '#C8922C',
  '#B9861E',
];
const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255] as const;
};
export const hexA = (hex: string, a: number) => {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};
const shade = (hex: string, k: number) => {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * (1 + k))));
  const [r, g, b] = rgb(hex);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
};
type Sprite = HTMLCanvasElement;
/** The canvas's 2D context, or null where there is none (jsdom, old browsers). */
export function context2d(
  c: HTMLCanvasElement | null,
  settings?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D | null {
  try {
    return c?.getContext('2d', settings) ?? null;
  } catch {
    return null;
  }
}
/** A canvas of w×h drawn once by `draw` (left blank where 2D canvas is missing, e.g. jsdom). */
export const mk = (
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): Sprite => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = context2d(c);
  if (g) draw(g, w, h);
  return c;
};
/* Every sprite is built once per page (by key) and shared. */
const sprites = new Map<string, Sprite>();
const memo = (key: string, make: () => Sprite): Sprite => {
  let sp = sprites.get(key);
  if (!sp) {
    sp = make();
    sprites.set(key, sp);
  }
  return sp;
};
type Pt = readonly [number, number];
const SHAPES: readonly (readonly Pt[])[] = [
  [
    [0.5, 0.04],
    [0.95, 0.34],
    [0.82, 0.93],
    [0.2, 0.88],
    [0.05, 0.32],
  ],
  [
    [0.28, 0.06],
    [0.9, 0.16],
    [0.97, 0.68],
    [0.52, 0.97],
    [0.07, 0.7],
  ],
  [
    [0.1, 0.22],
    [0.6, 0.03],
    [0.95, 0.48],
    [0.68, 0.95],
    [0.04, 0.8],
  ],
];
const poly = (g: CanvasRenderingContext2D, pts: readonly Pt[], s: number) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s)));
  g.closePath();
};
/** A crumpled scrap of gold leaf: the face is bright foil, the back darker. */
function flakeSprite(c: string, si: number, back: boolean) {
  return memo(`flake${si}${back ? 'b' : 'f'}${c}`, () => drawFlake(c, si, back));
}
function drawFlake(c: string, si: number, back: boolean) {
  return mk(40, 40, (g) => {
    const pts = SHAPES[si]!,
      rr = mulberry(si * 31 + 7),
      gr = g.createLinearGradient(2, 2, 38, 38);
    if (back) {
      gr.addColorStop(0, shade(c, -0.16));
      gr.addColorStop(1, shade(c, -0.5));
    } else {
      gr.addColorStop(0, '#FFF4D2');
      gr.addColorStop(0.3, c);
      gr.addColorStop(0.72, shade(c, -0.2));
      gr.addColorStop(1, shade(c, -0.42));
    }
    g.fillStyle = gr;
    poly(g, pts, 40);
    g.fill();
    g.save();
    poly(g, pts, 40);
    g.clip();
    g.lineWidth = 0.8;
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = i % 2 ? 'rgba(255,248,225,.55)' : 'rgba(90,60,8,.32)';
      g.beginPath();
      let x = rr() * 40,
        y = rr() * 40;
      g.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += (rr() - 0.5) * 24;
        y += (rr() - 0.5) * 24;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    if (!back) {
      g.fillStyle = 'rgba(255,255,255,.45)';
      g.beginPath();
      g.moveTo(pts[0]![0] * 40, pts[0]![1] * 40);
      g.lineTo(pts[1]![0] * 32 + 6, pts[1]![1] * 24 + 6);
      g.lineTo(pts[4]![0] * 40 + 10, pts[4]![1] * 40 + 2);
      g.closePath();
      g.fill();
    }
    g.restore();
    g.strokeStyle = back ? 'rgba(60,40,5,.35)' : 'rgba(255,246,214,.75)';
    g.lineWidth = 1;
    poly(g, pts, 40);
    g.stroke();
  });
}
const glintSprite = (si: number) => memo(`glint${si}`, () => drawGlint(si));
const drawGlint = (si: number) =>
  mk(40, 40, (g) => {
    const r = g.createRadialGradient(16, 14, 0, 20, 20, 26);
    r.addColorStop(0, '#FFFFFF');
    r.addColorStop(0.5, '#FFF6D6');
    r.addColorStop(1, '#F9E3A3');
    g.fillStyle = r;
    poly(g, SHAPES[si]!, 40);
    g.fill();
  });
const dotSprite = (c: string, soft: number) => memo(`dot${c}${soft}`, () => drawDot(c, soft));
const drawDot = (c: string, soft: number) =>
  mk(32, 32, (g) => {
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, '#FFFBEA');
    r.addColorStop(0.18, c);
    r.addColorStop(0.42, hexA(c, soft));
    r.addColorStop(1, hexA(c, 0));
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
  });
const bokehSprite = (c: string) => memo(`bokeh${c}`, () => drawBokeh(c));
const drawBokeh = (c: string) =>
  mk(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 31);
    r.addColorStop(0, hexA(c, 0.14));
    r.addColorStop(0.7, hexA(c, 0.22));
    r.addColorStop(0.87, hexA(c, 0.42));
    r.addColorStop(1, hexA(c, 0));
    g.fillStyle = r;
    g.beginPath();
    g.arc(32, 32, 31, 0, TAU);
    g.fill();
  });
const streakSprite = (c: string) => memo(`streak${c}`, () => drawStreak(c));
const drawStreak = (c: string) =>
  mk(64, 16, (g) => {
    g.filter = 'blur(1.1px)';
    const l = g.createLinearGradient(0, 0, 64, 0);
    l.addColorStop(0, hexA(c, 0));
    l.addColorStop(0.62, hexA(c, 0.55));
    l.addColorStop(0.9, '#FFF6DA');
    l.addColorStop(1, hexA(c, 0));
    g.fillStyle = l;
    g.beginPath();
    g.ellipse(32, 8, 30, 3.2, 0, 0, TAU);
    g.fill();
  });
function starSprite(core: string, glow: string) {
  return memo(`star${core}${glow}`, () => drawStar(core, glow));
}
function drawStar(core: string, glow: string) {
  return mk(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 20);
    r.addColorStop(0, hexA(glow, 0.6));
    r.addColorStop(1, hexA(glow, 0));
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    const ray = (ang: number, len: number, w: number) => {
      g.save();
      g.translate(32, 32);
      g.rotate(ang);
      const l = g.createLinearGradient(-len, 0, len, 0);
      l.addColorStop(0, hexA(core, 0));
      l.addColorStop(0.5, core);
      l.addColorStop(1, hexA(core, 0));
      g.fillStyle = l;
      g.beginPath();
      g.ellipse(0, 0, len, w, 0, 0, TAU);
      g.fill();
      g.restore();
    };
    ray(0, 31, 1.7);
    ray(Math.PI / 2, 31, 1.7);
    ray(Math.PI / 4, 12, 1);
    ray(-Math.PI / 4, 12, 1);
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.arc(32, 32, 2.4, 0, TAU);
    g.fill();
  });
}
function rimSprite(core: string, glow: string) {
  return memo(`rim${core}${glow}`, () => drawRim(core, glow));
}
function drawRim(core: string, glow: string) {
  return mk(128, 32, (g) => {
    g.save();
    g.scale(1, 0.25);
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, hexA(glow, 0.85));
    r.addColorStop(0.45, hexA(glow, 0.3));
    r.addColorStop(1, hexA(glow, 0));
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    g.restore();
    const l = g.createLinearGradient(0, 0, 128, 0);
    l.addColorStop(0, hexA(core, 0));
    l.addColorStop(0.5, core);
    l.addColorStop(1, hexA(core, 0));
    g.fillStyle = l;
    g.fillRect(6, 15, 116, 2);
  });
}

export interface Kit {
  face: Sprite[][];
  back: Sprite[][];
  glint: Sprite[];
  dot: Sprite[];
  bokeh: Sprite[];
  streak: Sprite[];
  star: Sprite;
  rim: Sprite;
  ring: string;
  trail: readonly [string, string, string];
  ribbon: { face: string; back: string; hi: string }[];
}
function kit(shades: string[], dark: boolean): Kit {
  return {
    face: SHAPES.map((_, s) => shades.map((c) => flakeSprite(c, s, false))),
    back: SHAPES.map((_, s) => shades.map((c) => flakeSprite(c, s, true))),
    glint: SHAPES.map((_, s) => glintSprite(s)),
    dot: shades.map((c) => dotSprite(c, dark ? 0.32 : 0.5)),
    bokeh: shades.map(bokehSprite),
    streak: shades.map(streakSprite),
    star: dark ? starSprite('#FFF8E2', '#F3D58A') : starSprite('#D9A23A', '#E8BC55'),
    rim: dark ? rimSprite('#FFF6DA', '#F3D58A') : rimSprite('#D9A23A', '#E8BC55'),
    ring: dark ? '#F3D58A' : '#C99426',
    trail: dark ? ['#F3D58A', '#E8BC55', '#FFF6DA'] : ['#E8BC55', '#D9A23A', '#FFF3CF'],
    ribbon: shades.map((c) => ({
      face: c,
      back: shade(c, -0.34),
      hi: dark ? '#FFF6DA' : '#FFF1C8',
    })),
  };
}

/* Sprites are built on first use (in the browser) and shared by every layer. */
let kitLight: Kit | undefined;
let kitDark: Kit | undefined;
let flashSprite: Sprite | undefined;
let rampKit: { dot: Sprite[]; streak: Sprite[]; spark: Sprite; star: Sprite } | undefined;
export const getKit = (dark: boolean): Kit =>
  dark ? (kitDark ??= kit(DARK, true)) : (kitLight ??= kit(LIGHT, false));
const getFlash = () => (flashSprite ??= memo('flash', () => drawFlash()));
const drawFlash = () =>
  mk(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,253,240,1)');
    r.addColorStop(0.18, 'rgba(255,240,196,.85)');
    r.addColorStop(0.45, 'rgba(232,188,85,.28)');
    r.addColorStop(1, 'rgba(232,188,85,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
/** The DustText sprites: dots and streaks along the deepening ramp. */
export const getRampKit = () =>
  (rampKit ??= {
    dot: RAMP.map((c) => dotSprite(c, 0.3)),
    streak: RAMP.map(streakSprite),
    spark: dotSprite('#FFFDF2', 0.55),
    star: getKit(true).star,
  });

/** Every sprite a look needs, one builder each (warmed a few at a time when idle). */
function spriteJobs(look: 'light' | 'dark' | 'ramp'): (() => unknown)[] {
  if (look === 'ramp')
    return [
      ...RAMP.map((c) => () => dotSprite(c, 0.3)),
      ...RAMP.map((c) => () => streakSprite(c)),
      () => dotSprite('#FFFDF2', 0.55),
      () => getKit(true).star,
    ];
  const dark = look === 'dark',
    shades = dark ? DARK : LIGHT;
  const jobs: (() => unknown)[] = [];
  SHAPES.forEach((_, si) => {
    for (const c of shades)
      jobs.push(
        () => flakeSprite(c, si, false),
        () => flakeSprite(c, si, true),
      );
    jobs.push(() => glintSprite(si));
  });
  for (const c of shades)
    jobs.push(
      () => dotSprite(c, dark ? 0.32 : 0.5),
      () => bokehSprite(c),
      () => streakSprite(c),
    );
  jobs.push(
    () => (dark ? starSprite('#FFF8E2', '#F3D58A') : starSprite('#D9A23A', '#E8BC55')),
    () => (dark ? rimSprite('#FFF6DA', '#F3D58A') : rimSprite('#D9A23A', '#E8BC55')),
    getFlash,
  );
  return jobs;
}
const warmed = new Set<string>();
let primeCtx: CanvasRenderingContext2D | null | undefined;
const primer = () => (primeCtx ??= context2d(mk(2, 2, () => {})));
/**
 * Builds the sprites of the given looks a few at a time in idle moments, so the first
 * burst does not pay for them in one long task. Safe to call often.
 */
export function warmSprites(...looks: ('light' | 'dark' | 'ramp')[]) {
  if (typeof window === 'undefined') return;
  const jobs: (() => unknown)[] = [];
  for (const l of looks) {
    if (warmed.has(l)) continue;
    warmed.add(l);
    jobs.push(...spriteJobs(l));
  }
  if (!jobs.length) return;
  const ric = (window as Window & { requestIdleCallback?: Window['requestIdleCallback'] })
    .requestIdleCallback;
  const slice = (deadline?: IdleDeadline) => {
    const t0 = performance.now();
    while (jobs.length) {
      const sp = jobs.shift()!();
      // draw it once too: a canvas's first use as an image source costs a snapshot,
      // which would otherwise land in the first frame of the first burst
      if (sp instanceof HTMLCanvasElement) primer()?.drawImage(sp, 0, 0, 1, 1);
      // short slices: an idle callback that runs ~50 ms is itself a long task
      if (performance.now() - t0 > 8 || (deadline && deadline.timeRemaining() < 3)) break;
    }
    if (jobs.length) schedule();
  };
  const schedule = () =>
    ric ? ric.call(window, slice, { timeout: 2000 }) : window.setTimeout(slice, 30);
  schedule();
}

/* ================= particles ================= */

/** Caps one caller's particles on a shared layer. */
export interface Owner {
  /** Particles of this owner alive now. */
  n: number;
  /** At most this many; at the cap the owner's oldest goes first. */
  max: number;
}

export type StepFn = (p: Particle, dt: number, t: number, L: Layer) => boolean;
export type DrawFn = (c: CanvasRenderingContext2D, p: Particle, K: Kit, L: Layer) => void;

/**
 * One particle. Fields are read by its kind's step and draw functions; only the ones
 * that kind uses are set.
 */
export interface Particle {
  k: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  fade?: number;
  /** Opacity multiplier. */
  a?: number;
  /** Drawn additively ('lighter') on a dark layer. */
  add?: boolean;
  /** Draw on the dark kit (overrides the layer). */
  dk?: boolean;
  draw?: string;
  update?: StepFn;
  alpha?: (p: Particle, t: number) => number;
  own?: Owner;
  // motion
  g: number;
  kd: number;
  size: number;
  rot: number;
  vr: number;
  flip: number;
  vf: number;
  flut: number;
  ph: number;
  shade: number;
  shape: number;
  settled?: boolean;
  floor?: number | null;
  fx0: number;
  fx1: number;
  streak?: boolean;
  follow?: Particle;
  sprite?: Sprite;
  // flash, ring, rim
  r0: number;
  r1: number;
  sq: number;
  len: number;
  // streamer
  pts: number[];
  n: number;
  tw: number;
  vt: number;
  w: number;
  amp: number;
  // effect-specific state (ambient motes, dust text)
  [extra: string]: unknown;
}

/** A particle from the fields its kind needs. */
export const part = (o: Partial<Particle> & { k: string }) => o as Particle;

/** Something drawn with the particles that is not one: CursorTrail's ribbon. */
export interface Extra {
  under?: boolean;
  step(dt: number, t: number, L: Layer): boolean;
  draw(c: CanvasRenderingContext2D, L: Layer): void;
}
export interface Ticker {
  active(): boolean;
  fn(dt: number, t: number): void;
}

export const STEP: Record<string, StepFn> = {
  flake(p, dt, _t, L) {
    if (p.settled) return p.age < p.life;
    const dk = Math.exp(-p.kd * dt);
    p.vx *= dk;
    p.vy = p.vy * dk + p.g * dt;
    p.x += (p.vx + Math.sin(p.flip) * p.flut) * dt; // a leaf glides sideways as it turns
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.flip += p.vf * dt;
    if (p.floor != null && p.vy > 0 && p.y >= p.floor && p.x > p.fx0 && p.x < p.fx1) {
      // lands on the floor and lies flat
      p.settled = true;
      p.y = p.floor - rnd(0, 2.5);
      p.rot = rnd(-0.3, 0.3);
      p.flip = Math.PI / 2 + (R() < 0.5 ? -1 : 1) * rnd(0.22, 0.4);
      p.life = p.age + rnd(1.2, 2.4);
      p.fade = 1;
      if (R() < 0.12)
        L.spawn(
          part({
            k: 'star',
            x: p.x,
            y: p.y - 1,
            size: rnd(5, 8),
            rot: rnd(0, 1),
            life: rnd(0.4, 0.6),
            age: 0,
            fade: 0.01,
            add: true,
            dk: p.dk,
            own: p.own,
          }),
        );
    }
    return p.age < p.life && p.y < L.h + 60;
  },
  dot(p, dt, _t, L) {
    const dk = Math.exp(-p.kd * dt);
    p.vx *= dk;
    p.vy = p.vy * dk + p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    return p.age < p.life && p.y < L.h + 40;
  },
  star(p) {
    if (p.follow) {
      p.x = p.follow.x;
      p.y = p.follow.y;
    }
    return p.age < p.life;
  },
  flash: (p) => p.age < p.life,
  ring: (p) => p.age < p.life,
  rim: (p) => p.age < p.life,
  streamer(p, dt, _t, L) {
    const dk = Math.exp(-p.kd * dt);
    p.vx = p.vx * dk + Math.sin(p.age * 3.2 + p.ph) * 260 * dt;
    p.vy = p.vy * dk + p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.tw += p.vt * dt;
    p.pts.unshift(p.x, p.y, p.tw);
    if (p.pts.length > p.n * 3) p.pts.length = p.n * 3;
    return p.age < p.life && p.y < L.h + 120;
  },
};

const SX: number[] = [],
  SY: number[] = [],
  SW: number[] = [],
  SC: number[] = []; // scratch arrays reused by every ribbon

export const DRAW: Record<string, DrawFn> = {
  flake(c, p, K, L) {
    const cf = Math.cos(p.flip),
      sy = Math.max(0.07, Math.abs(cf)),
      cs = Math.cos(p.rot),
      sn = Math.sin(p.rot),
      D = L.D,
      s = p.size;
    c.setTransform(cs * D, sn * D, -sn * sy * D, cs * sy * D, p.x * D, p.y * D);
    c.drawImage((cf >= 0 ? K.face : K.back)[p.shape]![p.shade]!, -s / 2, -s / 2, s, s);
    if (cf > 0) {
      // specular flash when the foil turns to face us
      const gl = Math.pow(cf, 12) * (0.55 + 0.45 * Math.cos(p.rot * 2 + p.ph));
      if (gl > 0.05) {
        const a0 = c.globalAlpha;
        c.globalAlpha = a0 * gl;
        c.drawImage(K.glint[p.shape]!, -s / 2, -s / 2, s, s);
        if (gl > 0.6 && s > 5) {
          const ss = s * 2.6 * gl;
          c.setTransform(D, 0, 0, D, p.x * D, p.y * D);
          c.drawImage(K.star, -ss / 2, -ss / 2, ss, ss);
        }
        c.globalAlpha = a0;
      }
    }
  },
  dot(c, p, K, L) {
    const D = L.D,
      s = p.size;
    if (p.streak) {
      // fast sparks are drawn stretched along their motion
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 40) {
        const len = Math.min(s * 10, Math.max(s * 2, sp * 0.045)),
          cs = p.vx / sp,
          sn = p.vy / sp;
        c.setTransform(cs * D, sn * D, -sn * D, cs * D, p.x * D, p.y * D);
        c.drawImage(K.streak[p.shade]!, -len * 0.9, -s, len, s * 2);
        return;
      }
    }
    c.setTransform(D, 0, 0, D, p.x * D, p.y * D);
    c.drawImage(K.dot[p.shade]!, -s, -s, s * 2, s * 2);
  },
  bokeh(c, p, K, L) {
    const D = L.D,
      s = p.size;
    c.setTransform(D, 0, 0, D, p.x * D, p.y * D);
    c.drawImage(K.bokeh[p.shade]!, -s, -s, s * 2, s * 2);
  },
  star(c, p, K, L) {
    const k = p.age / p.life,
      s = p.size * Math.sin(Math.PI * k),
      r = p.rot + k * 1.2,
      cs = Math.cos(r),
      sn = Math.sin(r),
      D = L.D;
    c.setTransform(cs * D, sn * D, -sn * D, cs * D, p.x * D, p.y * D);
    c.drawImage(p.sprite || K.star, -s, -s, s * 2, s * 2);
  },
  flash(c, p, _K, L) {
    const k = p.age / p.life,
      s = p.size * (0.35 + 0.9 * eOut(k)),
      D = L.D;
    c.globalAlpha *= (1 - k) * (1 - k);
    c.setTransform(D, 0, 0, D, p.x * D, p.y * D);
    c.drawImage(getFlash(), -s / 2, -s / 2, s, s);
  },
  ring(c, p, K, L) {
    const k = p.age / p.life,
      r = lerp(p.r0, p.r1, eOut(k)),
      D = L.D;
    c.setTransform(D, 0, 0, D, 0, 0);
    c.strokeStyle = K.ring;
    c.globalAlpha *= 0.85 * (1 - k);
    c.lineWidth = (1 - k) * 3.6 + 0.4;
    c.beginPath();
    c.ellipse(p.x, p.y, r, r * p.sq, 0, 0, TAU);
    c.stroke();
    c.lineWidth = (1 - k) * 1.4 + 0.3;
    c.beginPath();
    c.ellipse(p.x, p.y, r * 0.78, r * 0.78 * p.sq, 0, 0, TAU);
    c.stroke();
  },
  rim(c, p, K, L) {
    const k = p.age / p.life,
      len = p.len * (0.5 + 0.7 * eOut(k)),
      D = L.D,
      cs = Math.cos(p.rot),
      sn = Math.sin(p.rot);
    c.globalAlpha *= Math.pow(1 - k, 1.4);
    c.setTransform(cs * D, sn * D, -sn * D, cs * D, p.x * D, p.y * D);
    c.drawImage(K.rim, -len / 2, -12, len, 24);
  },
  streamer(c, p, K, L) {
    // a curling paper ribbon: serpentine centre line, width follows the twist, quads
    // batched into three fills (face, back, highlight)
    const P = p.pts,
      n = P.length / 3;
    if (n < 3) return;
    const col = K.ribbon[p.shade]!,
      D = L.D,
      xs = SX,
      ys = SY,
      ws = SW,
      cs = SC;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1),
        b = Math.min(n - 1, i + 1);
      let dx = P[b * 3]! - P[a * 3]!,
        dy = P[b * 3 + 1]! - P[a * 3 + 1]!;
      const l = Math.hypot(dx, dy) || 1;
      dx /= l;
      dy /= l;
      const off = Math.sin(i * 0.5 - p.age * 7 + p.ph) * p.amp * Math.min(1, i / 3),
        tw = Math.cos(P[i * 3 + 2]!);
      xs[i] = P[i * 3]! - dy * off;
      ys[i] = P[i * 3 + 1]! + dx * off;
      ws[i] = (p.w * (0.12 + 0.88 * Math.abs(tw)) * (1 - (i / n) * 0.4)) / 2;
      cs[i] = tw > 0.8 ? 2 : tw > 0 ? 0 : 1;
    }
    c.setTransform(D, 0, 0, D, 0, 0);
    for (let k = 0; k < 3; k++) {
      let any = false;
      c.beginPath();
      for (let i = 1; i < n; i++) {
        if (cs[i] !== k) continue;
        any = true;
        let nx = -(ys[i]! - ys[i - 1]!),
          ny = xs[i]! - xs[i - 1]!;
        const l = Math.hypot(nx, ny) || 1;
        nx /= l;
        ny /= l;
        c.moveTo(xs[i - 1]! + nx * ws[i - 1]!, ys[i - 1]! + ny * ws[i - 1]!);
        c.lineTo(xs[i]! + nx * ws[i]!, ys[i]! + ny * ws[i]!);
        c.lineTo(xs[i]! - nx * ws[i]!, ys[i]! - ny * ws[i]!);
        c.lineTo(xs[i - 1]! - nx * ws[i - 1]!, ys[i - 1]! - ny * ws[i - 1]!);
        c.closePath();
      }
      if (any) {
        c.fillStyle = k === 0 ? col.face : k === 1 ? col.back : col.hi;
        c.fill();
      }
    }
  },
};

/* ================= layer: one canvas + its particles ================= */

export interface LayerOptions {
  /** Particle cap; at the cap the oldest particle goes first. Default 900. */
  max?: number;
  /** Draw on the dark kit with additive light (a dark stage). Default false. */
  dark?: boolean;
}

export class Layer {
  cv: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  ps: Particle[] = [];
  pending: Particle[] = [];
  extras: Extra[] = [];
  tickers: Ticker[] = [];
  max: number;
  dark: boolean;
  /** Seconds this layer has run. */
  t = 0;
  w = 0;
  h = 0;
  /** Device pixel ratio the canvas renders at (≤ 2). */
  D = 1;
  /** On screen (set by the owner from an IntersectionObserver). */
  visible = true;
  /** Frozen: reduced motion. Nothing steps; the owner draws once. */
  still = false;
  dirty = false;
  /** Drawn first, under the particles (DustText's glow and baked text). */
  under?: (c: CanvasRenderingContext2D, L: Layer) => void;
  /** Called after the last clear, once nothing is alive. */
  onIdle?: () => void;

  constructor(canvas: HTMLCanvasElement | null, { max = 900, dark = false }: LayerOptions = {}) {
    this.cv = canvas;
    this.ctx = context2d(canvas);
    this.max = max;
    this.dark = dark;
  }
  /** Size in CSS pixels; the canvas backing store follows at the capped DPR. */
  resize(w: number, h: number) {
    this.D = dprCap();
    this.w = w;
    this.h = h;
    if (this.cv) {
      this.cv.width = Math.round(w * this.D);
      this.cv.height = Math.round(h * this.D);
    }
  }
  private drop(p: Particle) {
    if (p.own) p.own.n--;
  }
  /** Add a particle now (and wake the loop). At the cap the oldest goes first. */
  add(p: Particle) {
    if (p.own) {
      if (p.own.n >= p.own.max) {
        const i = this.ps.findIndex((q) => q.own === p.own);
        if (i >= 0) this.drop(this.ps.splice(i, 1)[0]!);
      }
      p.own.n++;
    }
    if (this.ps.length >= this.max) this.drop(this.ps.shift()!);
    this.ps.push(p);
    wake();
  }
  /** Add a particle after the current step (from inside a step function). */
  spawn(p: Particle) {
    this.pending.push(p);
  }
  get busy() {
    return (
      !this.still &&
      this.visible &&
      (this.ps.length > 0 || this.extras.length > 0 || this.tickers.some((t) => t.active()))
    );
  }
  step(dt: number) {
    this.t += dt;
    const t = this.t;
    for (const tk of this.tickers) if (tk.active()) tk.fn(dt, t);
    const ps = this.ps;
    let j = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i]!;
      p.age += dt;
      if ((p.update || STEP[p.k]!)(p, dt, t, this) === false) {
        this.drop(p);
        continue;
      }
      ps[j++] = p;
    }
    ps.length = j;
    if (this.pending.length) {
      for (const p of this.pending) {
        if (ps.length < this.max && (!p.own || p.own.n < p.own.max)) {
          if (p.own) p.own.n++;
          ps.push(p);
        }
      }
      this.pending.length = 0;
    }
    if (this.extras.length) this.extras = this.extras.filter((e) => e.step(dt, t, this) !== false);
  }
  /*
   * Drawing. A frame is normally drawn straight onto the canvas in the loop's frame. When
   * that took more than twice `budget` (thousands of motes on a slow CPU), the next frames
   * are drawn in slices instead: into a back buffer, `budget` ms per task, then shown with
   * one copy. Each frame shows exactly what a direct draw would; only the frame rate drops
   * under load, and no single task runs long. Direct drawing resumes once a whole frame
   * fits the budget again.
   */
  /** Draw time per task, ms. */
  budget = 12;
  /** The last direct frame overran: draw the next ones in slices. */
  slow = false;
  /** A sliced frame is being drawn. */
  slicing = false;
  /** Slowest recent draw time per particle, ms: predicts a heavy frame before it runs. */
  cpp = 0;
  private drawn = 0;
  /** True when this frame should be drawn in slices. */
  get heavy() {
    return this.slow || this.ps.length * this.cpp > this.budget * 2;
  }
  private learn(work: number) {
    this.cpp = Math.max(this.cpp * 0.995, work / Math.max(this.drawn, 50));
  }
  private back: HTMLCanvasElement | null = null;
  private backCtx: CanvasRenderingContext2D | null = null;

  private begin(c: CanvasRenderingContext2D) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    if (this.under) this.under(c, this);
    for (const e of this.extras) if (e.under) e.draw(c, this);
  }
  /** Draws particles from index `i`; stops after the deadline (if any). Returns the next index. */
  private particles(c: CanvasRenderingContext2D, i: number, until = Infinity) {
    const ps = this.ps;
    let op: GlobalCompositeOperation = 'source-over';
    c.globalCompositeOperation = op;
    for (; i < ps.length; i++) {
      if ((i & 15) === 0 && until !== Infinity && performance.now() > until) break;
      const p = ps[i]!;
      const a = p.alpha
        ? p.alpha(p, this.t)
        : Math.min(1, (p.life - p.age) / (p.fade || 0.5)) * (p.a ?? 1);
      if (a <= 0.01) continue;
      const dk = p.dk ?? this.dark;
      const want: GlobalCompositeOperation = dk && p.add ? 'lighter' : 'source-over';
      if (want !== op) c.globalCompositeOperation = op = want;
      c.globalAlpha = a > 1 ? 1 : a;
      DRAW[p.draw || p.k]!(c, p, getKit(dk), this);
      this.drawn++;
    }
    return i;
  }
  private end(c: CanvasRenderingContext2D) {
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    for (const e of this.extras) if (!e.under) e.draw(c, this);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  draw() {
    const c = this.ctx;
    if (!c || !this.cv) return;
    const t0 = performance.now();
    this.drawn = 0;
    this.begin(c);
    this.particles(c, 0);
    this.end(c);
    const work = performance.now() - t0;
    this.learn(work);
    if (work > this.budget * 2) this.slow = true;
  }
  /** Draws one frame in slices (see above), then calls `done`. */
  drawSliced(done: () => void) {
    const front = this.ctx,
      cv = this.cv;
    if (!front || !cv) return done();
    if (!this.back || this.back.width !== cv.width || this.back.height !== cv.height) {
      this.back = document.createElement('canvas');
      this.back.width = cv.width;
      this.back.height = cv.height;
      this.backCtx = context2d(this.back);
    }
    const g = this.backCtx,
      back = this.back;
    if (!g) {
      this.draw();
      return done();
    }
    this.slicing = true;
    this.drawn = 0;
    let i = 0,
      work = 0,
      started = false;
    const run = () => {
      if (!this.slicing) return; // cancelled: the layer left the loop
      const t0 = performance.now();
      if (!started) {
        this.begin(g);
        started = true;
      }
      i = this.particles(g, i, t0 + this.budget);
      work += performance.now() - t0;
      if (i < this.ps.length) return yieldTask(run);
      this.end(g);
      front.setTransform(1, 0, 0, 1, 0, 0);
      front.globalAlpha = 1;
      front.globalCompositeOperation = 'source-over';
      front.clearRect(0, 0, cv.width, cv.height);
      front.drawImage(back, 0, 0);
      this.slicing = false;
      this.learn(work);
      if (work < this.budget) this.slow = false;
      done();
    };
    run();
  }
  /** Remove every particle, extra and pending spawn. */
  clear() {
    for (const p of this.ps) this.drop(p);
    this.ps.length = 0;
    this.pending.length = 0;
    this.extras.length = 0;
    this.dirty = true;
    wake();
  }
}

/* ================= one shared loop for every layer ================= */
const layers = new Set<Layer>();
let raf = 0;
let last = 0;
let listening = false;

const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';
const onVisibility = () => {
  if (hidden()) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  } else wake();
};

/** Put a layer on the shared loop. */
export function register(L: Layer) {
  layers.add(L);
  if (!listening && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
    listening = true;
  }
}
/** Take a layer off the loop; the loop stops listening once no layer is left. */
export function unregister(L: Layer) {
  layers.delete(L);
  L.slicing = false;
  if (layers.size === 0) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (listening) {
      document.removeEventListener('visibilitychange', onVisibility);
      listening = false;
    }
  }
}
/** Start the loop if it is stopped and the tab is visible. */
export function wake() {
  if (raf || layers.size === 0 || typeof requestAnimationFrame === 'undefined' || hidden()) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
/** True while a frame is scheduled. */
export const loopRunning = () => raf !== 0;
/** Particles alive on every registered layer. */
export function aliveCount() {
  let n = 0;
  for (const L of layers) n += L.ps.length;
  return n;
}

function frame(now: number) {
  raf = 0;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  let any = false;
  for (const L of layers) {
    if (L.slicing) {
      // still drawing its last frame in slices; it steps again once that is shown
      any = true;
      continue;
    }
    if (L.busy) {
      L.step(dt);
      if (L.heavy) L.drawSliced(wake);
      else L.draw();
      L.dirty = true;
      any = true;
    } else if (L.dirty && L.visible && !L.still) {
      // one last clear once it empties
      L.draw();
      L.dirty = false;
      if (L.ps.length === 0 && L.extras.length === 0) L.onIdle?.();
    }
  }
  // a sliced frame that finished within this frame has already woken the loop
  if (any && !raf && !hidden()) raf = requestAnimationFrame(frame);
}

/* Yield between slices with a message (a task, not clamped like a timeout). */
let channel: MessageChannel | null = null;
const queue: (() => void)[] = [];
/** Runs `fn` in a task of its own, soon (a posted message; no timeout clamping). */
export function yieldTask(fn: () => void) {
  if (typeof MessageChannel === 'undefined') {
    setTimeout(fn, 0);
    return;
  }
  if (!channel) {
    channel = new MessageChannel();
    channel.port1.onmessage = () => queue.shift()?.();
  }
  queue.push(fn);
  channel.port2.postMessage(0);
}

/* ================= particle factories ================= */
export interface Spawn {
  /** Dark kit and additive light for this particle. */
  dk?: boolean;
  own?: Owner;
}

export function flake(x: number, y: number, vx: number, vy: number, o?: Partial<Particle>) {
  return part({
    k: 'flake',
    x,
    y,
    vx,
    vy,
    g: 400,
    kd: rnd(2.2, 3.4),
    size: rnd(5, 11),
    rot: rnd(0, TAU),
    vr: rnd(-5, 5),
    flip: rnd(0, TAU),
    vf: rnd(5, 12) * (R() < 0.5 ? -1 : 1),
    flut: rnd(20, 70),
    ph: rnd(0, TAU),
    shade: pick(),
    shape: shp(),
    age: 0,
    life: rnd(2.4, 3.6),
    fade: 0.8,
    ...o,
  });
}
export const spark = (x: number, y: number, vx: number, vy: number, o?: Partial<Particle>) =>
  part({
    k: 'dot',
    streak: true,
    add: true,
    x,
    y,
    vx,
    vy,
    g: 260,
    kd: 3.4,
    size: rnd(1.5, 2.8),
    shade: pick(),
    age: 0,
    life: rnd(0.7, 1.3),
    fade: 0.5,
    ...o,
  });
export const star = (x: number, y: number, size: number, life: number, o?: Partial<Particle>) =>
  part({ k: 'star', x, y, size, rot: rnd(0, 1), life, age: 0, fade: 0.01, add: true, ...o });

/* ================= helpers for the components ================= */

/** True when the nearest themed ancestor (`.dark` / `data-theme`) is dark. */
export function isDarkAt(el: Element | null): boolean {
  const t = el?.closest('.dark, [data-theme="dark"], .light, [data-theme="light"]');
  return !!t && (t.classList.contains('dark') || t.getAttribute('data-theme') === 'dark');
}

/** True when the user asked for reduced motion. */
export const prefersReduced = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
