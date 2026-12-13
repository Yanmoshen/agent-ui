/*
 * The pointer effects' engine: the falloff and spring maths (pure, tested), one shared
 * requestAnimationFrame loop and one shared pointer hub.
 *
 * Loop   an effect `wake`s its ticker when the pointer moves near it or a spring has to
 *        settle; the ticker returns false once nothing moves, and the loop stops when no
 *        ticker is left. Hidden tabs cancel the frame; it resumes when the tab returns.
 * Hub    one passive `pointermove` / `pointerdown` / `scroll` listener set on the window
 *        for every effect on the page, attached only while some effect is on screen.
 *        Each field caches its root's client rect and re-reads it only after a scroll or
 *        resize (never per frame); pointer positions reach the effect in root-local px.
 */

/* ---------------- maths ---------------- */

/** Falloff curves: how influence fades from the pointer (1) to the radius edge (0). */
export type FalloffCurve = 'smooth' | 'gaussian' | 'cosine' | 'linear' | 'quad';

const GAUSS_EDGE = Math.exp(-4.5);

/**
 * Influence of the pointer at distance `d` for a field of `radius`: 1 at the pointer,
 * 0 at the radius and beyond, smooth in between (every curve reaches exactly 0 at the edge).
 */
export function falloff(d: number, radius: number, curve: FalloffCurve = 'smooth'): number {
  if (!(radius > 0)) return 0;
  const x = Math.abs(d) / radius;
  if (x >= 1) return 0;
  const t = 1 - x;
  switch (curve) {
    case 'linear':
      return t;
    case 'quad':
      return t * t;
    case 'cosine':
      return 0.5 + 0.5 * Math.cos(Math.PI * x);
    case 'gaussian':
      return (Math.exp(-4.5 * x * x) - GAUSS_EDGE) / (1 - GAUSS_EDGE);
    default:
      return t * t * (3 - 2 * t);
  }
}

/**
 * Fraction of the way to move toward a target this frame for exponential smoothing.
 * `smoothing` 0 jumps at once; otherwise the time constant is `smoothing × 300 ms`
 * (0.5 → 150 ms: about 63% of the way in 150 ms), the same at any frame rate.
 */
export function smoothK(dtMs: number, smoothing: number): number {
  if (!(smoothing > 0)) return 1;
  return 1 - Math.exp(-Math.max(0, dtMs) / (smoothing * 300));
}

/** One damped spring (unit mass): position and velocity, in px (or deg) and per second. */
export interface Spring {
  x: number;
  v: number;
}

/**
 * Advances a spring toward `target` by `dtMs` (capped at 64 ms) with semi-implicit Euler
 * in fixed 1/240 s sub-steps, so stiff springs stay stable on slow frames. Acceleration is
 * `stiffness × (target − x) − damping × v`; damping below `2√stiffness` overshoots.
 */
export function stepSpring(
  s: Spring,
  target: number,
  stiffness: number,
  damping: number,
  dtMs: number,
): Spring {
  let t = Math.min(64, Math.max(0, dtMs)) / 1000;
  const h = 1 / 240;
  while (t > 1e-9) {
    const d = t < h ? t : h;
    s.v += (stiffness * (target - s.x) - damping * s.v) * d;
    s.x += s.v * d;
    t -= d;
  }
  return s;
}

/** True when a spring is at rest on its target (within `eps` px and `eps × 10` px/s). */
export const springAtRest = (s: Spring, target: number, eps = 0.02) =>
  Math.abs(s.x - target) < eps && Math.abs(s.v) < eps * 10;

/**
 * Dock-style spread for one line: given each character's width and the extra width its
 * scale adds, the horizontal shift that keeps neighbours from overlapping, anchored so the
 * point under the pointer (`px`, in line coordinates) stays put. `lefts` are the
 * characters' left edges. Characters left of the pointer move left, right of it right.
 */
export function dockShifts(
  lefts: readonly number[],
  widths: readonly number[],
  extras: readonly number[],
  px: number,
  out: number[] = [],
): number[] {
  let anchor = 0;
  for (let i = 0; i < lefts.length; i++) {
    const w = widths[i]! || 1;
    const u = Math.min(1, Math.max(0, (px - lefts[i]!) / w));
    anchor += extras[i]! * u;
  }
  let before = 0;
  for (let i = 0; i < lefts.length; i++) {
    out[i] = before + extras[i]! / 2 - anchor;
    before += extras[i]!;
  }
  out.length = lefts.length;
  return out;
}

/* ---------------- shared loop ---------------- */

/** A ticker advances its effect by `dt` ms and returns true while anything still moves. */
export type Ticker = (dt: number, now: number) => boolean;

const tickers = new Set<Ticker>();
let raf = 0;
let last = 0;
let listening = false;

const pageHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';

function frame(now: number) {
  raf = 0;
  const dt = Math.max(0, Math.min(64, now - last));
  last = now;
  for (const t of Array.from(tickers)) {
    if (!t(dt, now)) tickers.delete(t);
  }
  schedule();
}

function schedule() {
  if (raf || tickers.size === 0 || pageHidden() || typeof requestAnimationFrame === 'undefined')
    return;
  raf = requestAnimationFrame(frame);
}

function onVisibility() {
  if (pageHidden()) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  } else {
    last = performance.now();
    schedule();
  }
}

/** Runs `t` on the shared loop from the next frame until it returns false. */
export function wake(t: Ticker) {
  if (!listening && typeof document !== 'undefined') {
    listening = true;
    document.addEventListener('visibilitychange', onVisibility);
  }
  if (!tickers.has(t)) {
    if (tickers.size === 0) last = typeof performance !== 'undefined' ? performance.now() : 0;
    tickers.add(t);
  }
  schedule();
}

/** Takes `t` off the loop (off screen, unmounted). */
export function sleep(t: Ticker) {
  tickers.delete(t);
  if (tickers.size === 0 && raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
}

/** True while the shared pointer loop has a frame scheduled (tests). */
export const pointerLoopRunning = () => raf !== 0;

/* ---------------- shared pointer hub ---------------- */

/** A pointer position in px, relative to the field root's border box. */
export interface LocalPoint {
  x: number;
  y: number;
}

/** One effect listening to the pointer. */
export interface Field {
  el: HTMLElement;
  /** How far outside the root (px) the pointer still counts as near. */
  margin: number;
  /** The pointer is near (local position) or left (null). */
  move(p: LocalPoint | null): void;
  /** A press on (or near) the root. */
  down?(p: LocalPoint): void;
  /** Cached client rect (null: read it at the next use). */
  rect: DOMRect | null;
  near: boolean;
}

const fields = new Set<Field>();
let lastClient: { x: number; y: number } | null = null;

function rectOf(f: Field) {
  if (!f.rect) f.rect = f.el.getBoundingClientRect();
  return f.rect;
}

function update(f: Field) {
  if (!lastClient) {
    if (f.near) {
      f.near = false;
      f.move(null);
    }
    return;
  }
  const r = rectOf(f);
  const x = lastClient.x - r.left;
  const y = lastClient.y - r.top;
  const m = f.margin;
  const near = x >= -m && y >= -m && x <= r.width + m && y <= r.height + m;
  if (near) {
    f.near = true;
    f.move({ x, y });
  } else if (f.near) {
    f.near = false;
    f.move(null);
  }
}

function onMove(e: PointerEvent) {
  // touch drags scroll the page: they never steer a hover effect
  if (e.pointerType === 'touch') return;
  lastClient = { x: e.clientX, y: e.clientY };
  for (const f of fields) update(f);
}

function onDown(e: PointerEvent) {
  for (const f of fields) {
    if (!f.down) continue;
    const r = rectOf(f);
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (x >= 0 && y >= 0 && x <= r.width && y <= r.height) f.down({ x, y });
  }
}

function onOut(e: PointerEvent) {
  // the pointer left the window
  if (e.relatedTarget !== null || e.pointerType === 'touch') return;
  lastClient = null;
  for (const f of fields) update(f);
}

function onScroll() {
  // the page moved under a still pointer: re-read the rects (layout is clean during
  // scroll events) and recompute; no pointermove fires for this
  for (const f of fields) {
    f.rect = null;
    if (lastClient) update(f);
  }
}

function onResize() {
  for (const f of fields) f.rect = null;
}

function attach(on: boolean) {
  if (typeof window === 'undefined') return;
  const m = on ? 'addEventListener' : 'removeEventListener';
  const opts = { passive: true, capture: true } as const;
  window[m]('pointermove', onMove as EventListener, opts);
  window[m]('pointerdown', onDown as EventListener, opts);
  window[m]('pointerout', onOut as EventListener, opts);
  window[m]('scroll', onScroll, opts);
  window[m]('resize', onResize, opts);
}

/** Starts sending pointer positions to `f`. */
export function addField(f: Field) {
  if (fields.size === 0) attach(true);
  fields.add(f);
  // the pointer may already rest over it (it came into view under the pointer)
  if (lastClient) update(f);
}

/** Stops sending pointer positions to `f`. */
export function removeField(f: Field) {
  if (!fields.delete(f)) return;
  if (fields.size === 0) attach(false);
}
