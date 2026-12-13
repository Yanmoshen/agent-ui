/*
 * The drawing-in of the stroke effects, on a canvas.
 *
 * In Chrome every change of an SVG stroke dash (and of an SVG transform) lays the SVG out
 * again, so an SVG drawing itself would lay out on every frame. While a drawing plays it is
 * painted on a canvas instead (one frame loop, nothing laid out, no style work) and the
 * finished drawing is the static SVG under it, shown when the play ends: the last canvas
 * frame and the SVG are the same shapes, filled the same way.
 *
 * Strokes that have finished are painted once onto a backing canvas; each frame copies it
 * and paints only the strokes in progress (a partial ribbon cut at the pen) and the pen tips.
 */
import type { Box, PenFrame, PenStroke } from './geometry';

export interface Palette {
  /** Foil stops, deep → bright → deep. */
  stops: string[];
  ridge: string;
  pool: string;
  tip: string;
  glow: string;
}

const TOKENS = ['s0', 's1', 's2', 's3', 's4'] as const;

/** The stroke tokens as resolved on `el` (its theme). */
export function readPalette(el: Element): Palette {
  const cs = getComputedStyle(el);
  const v = (n: string, fb: string) => cs.getPropertyValue(`--aui-fx-st-${n}`).trim() || fb;
  return {
    stops: TOKENS.map((t, i) => v(t, ['#a8780f', '#d2a03a', '#f0cd72', '#b9861e', '#85590a'][i]!)),
    ridge: v('ridge', 'rgba(255,246,214,.75)'),
    pool: v('pool', 'rgba(110,70,4,.42)'),
    tip: v('tip', '#fff4cc'),
    glow: v('glow', '#e2b24c'),
  };
}

/**
 * The SVG foil (`FoilGradient`: stops at 0, .3, .52, .76, 1, `spreadMethod="reflect"`)
 * as a canvas gradient over `box`: the reflected repeats written out as stops.
 */
export function foilGradient(
  ctx: CanvasRenderingContext2D,
  v: { x1: number; y1: number; x2: number; y2: number },
  box: Box,
  stops: readonly string[],
): CanvasGradient {
  const dx = v.x2 - v.x1,
    dy = v.y2 - v.y1;
  const len2 = dx * dx + dy * dy || 1;
  // how far the box reaches along the vector, in vector lengths
  const proj = (x: number, y: number) => ((x - v.x1) * dx + (y - v.y1) * dy) / len2;
  const corners = [
    proj(box.x, box.y),
    proj(box.x + box.w, box.y),
    proj(box.x, box.y + box.h),
    proj(box.x + box.w, box.y + box.h),
  ];
  const k0 = Math.floor(Math.min(...corners)),
    k1 = Math.ceil(Math.max(...corners));
  const g = ctx.createLinearGradient(
    v.x1 + dx * k0,
    v.y1 + dy * k0,
    v.x1 + dx * k1,
    v.y1 + dy * k1,
  );
  const offs = [0, 0.3, 0.52, 0.76, 1];
  const span = Math.max(1, k1 - k0);
  for (let k = k0; k < k1; k++) {
    const rev = ((k % 2) + 2) % 2 === 1;
    offs.forEach((o, i) => {
      const local = rev ? 1 - o : o;
      const stop = rev ? stops[offs.length - 1 - i]! : stops[i]!;
      g.addColorStop(Math.min(1, Math.max(0, (k - k0 + local) / span)), stop);
    });
  }
  return g;
}

/** Progress 0–1 along a stroke at time `t` (0–1), from its timing keyframes. */
export function progressAt(frames: readonly PenFrame[], t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const F = frames.length - 1;
  const i = Math.min(F - 1, Math.floor(t * F));
  const a = frames[i]!,
    b = frames[i + 1]!;
  const u = (t - a.t) / Math.max(1e-9, b.t - a.t);
  return a.s + (b.s - a.s) * u;
}

/* ================================================================== pen strokes */

const ridgeOffset = (st: PenStroke) => [-st.maxWidth * 0.14, -st.maxWidth * 0.16] as const;

const path2d = new WeakMap<PenStroke, { ribbon: Path2D; center: Path2D }>();
function paths(st: PenStroke) {
  let p = path2d.get(st);
  if (!p) path2d.set(st, (p = { ribbon: new Path2D(st.ribbon), center: new Path2D(st.center) }));
  return p;
}

/** The finished stroke: ribbon, ridge, pools (as the SVG `PenPath` draws it). */
export function drawPenFull(
  ctx: CanvasRenderingContext2D,
  st: PenStroke,
  paint: string | CanvasGradient,
  pal: Palette,
) {
  const p = paths(st);
  ctx.fillStyle = paint;
  ctx.fill(p.ribbon);
  const [ox, oy] = ridgeOffset(st);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.strokeStyle = pal.ridge;
  ctx.lineWidth = Math.max(0.5, st.maxWidth * 0.2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(p.center);
  ctx.restore();
  ctx.fillStyle = pal.pool;
  for (const c of st.pools) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Where the pen is at progress `s`: point, normal, width, and the sample before it. */
function penAt(st: PenStroke, s: number) {
  const sm = st.samples;
  let j = 0;
  while (j < sm.length - 2 && sm[j + 1]!.s <= s) j++;
  const a = sm[j]!,
    b = sm[j + 1] ?? a;
  const u = b.s > a.s ? Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s))) : 1;
  const nx = a.nx + (b.nx - a.nx) * u,
    ny = a.ny + (b.ny - a.ny) * u;
  const nl = Math.hypot(nx, ny) || 1;
  return {
    j,
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    nx: nx / nl,
    ny: ny / nl,
    w: a.w + (b.w - a.w) * u,
  };
}

/** The stroke drawn up to `s` (0–1): the ribbon cut at the pen with a round end. */
export function drawPenPartial(
  ctx: CanvasRenderingContext2D,
  st: PenStroke,
  s: number,
  paint: string | CanvasGradient,
  pal: Palette,
) {
  if (s <= 0) return;
  if (s >= 1) return drawPenFull(ctx, st, paint, pal);
  const sm = st.samples;
  const e = penAt(st, s);
  const s0 = sm[0]!;
  ctx.beginPath();
  ctx.moveTo(s0.x + (s0.nx * s0.w) / 2, s0.y + (s0.ny * s0.w) / 2);
  for (let i = 1; i <= e.j; i++) {
    const p = sm[i]!;
    ctx.lineTo(p.x + (p.nx * p.w) / 2, p.y + (p.ny * p.w) / 2);
  }
  ctx.lineTo(e.x + (e.nx * e.w) / 2, e.y + (e.ny * e.w) / 2);
  const an = Math.atan2(e.ny, e.nx);
  ctx.arc(e.x, e.y, e.w / 2, an, an - Math.PI, true);
  for (let i = e.j; i >= 0; i--) {
    const p = sm[i]!;
    ctx.lineTo(p.x - (p.nx * p.w) / 2, p.y - (p.ny * p.w) / 2);
  }
  const a0 = Math.atan2(s0.ny, s0.nx);
  ctx.arc(s0.x, s0.y, s0.w / 2, a0 + Math.PI, a0, true);
  ctx.closePath();
  ctx.fillStyle = paint;
  ctx.fill();
  // ridge up to the pen
  const [ox, oy] = ridgeOffset(st);
  ctx.beginPath();
  ctx.moveTo(s0.x + ox, s0.y + oy);
  for (let i = 1; i <= e.j; i++) ctx.lineTo(sm[i]!.x + ox, sm[i]!.y + oy);
  ctx.lineTo(e.x + ox, e.y + oy);
  ctx.strokeStyle = pal.ridge;
  ctx.lineWidth = Math.max(0.5, st.maxWidth * 0.2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.fillStyle = pal.pool;
  for (const c of st.pools) {
    if (c.s > s) continue;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The bright pen tip at `s` with its glow; `fade` 0–1 (in as it lands, out as it lifts). */
export function drawPenTip(
  ctx: CanvasRenderingContext2D,
  st: PenStroke,
  s: number,
  pal: Palette,
  glow: number,
  fade: number,
) {
  if (fade <= 0) return;
  const W = st.maxWidth;
  const e = penAt(st, s);
  const tipLen = Math.max(W * 2.2, 3);
  const back = penAt(st, Math.max(0, s - tipLen / st.length));
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.lineCap = 'round';
  if (glow > 0) {
    ctx.globalAlpha = fade * glow * 0.42;
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = W * (1.6 + glow * 2.4);
    ctx.beginPath();
    ctx.moveTo(back.x, back.y);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
    ctx.globalAlpha = fade;
  }
  ctx.strokeStyle = pal.tip;
  ctx.lineWidth = Math.max(0.8, W * 0.6);
  ctx.beginPath();
  ctx.moveTo(back.x, back.y);
  for (let i = back.j + 1; i <= e.j; i++) ctx.lineTo(st.samples[i]!.x, st.samples[i]!.y);
  ctx.lineTo(e.x, e.y);
  ctx.stroke();
  ctx.restore();
}

/** Tip opacity over a stroke's own time: in over the first frame, out over the last. */
export const tipFade = (t: number, frames: number) => {
  const k = 1 / Math.max(2, frames);
  return t <= 0 || t >= 1 ? 0 : Math.min(1, t / k, (1 - t) / k);
};

/* ================================================================== jobs */

/** One stroke to draw in, from `start` (ms) over `duration` (ms). */
export interface CanvasJob {
  start: number;
  duration: number;
  /** Paints the job at progress `t` (0–1 of its own time) onto the frame. */
  draw(ctx: CanvasRenderingContext2D, t: number): void;
  /** Paints the finished job onto the backing canvas. */
  done(ctx: CanvasRenderingContext2D): void;
  /** Paints what lies on top and must not stay (the pen tip). */
  over?(ctx: CanvasRenderingContext2D, t: number): void;
}

export interface CanvasPlay {
  cancel(): void;
}

/** Pen-stroke job with the shared tip. */
export function penJob(
  st: PenStroke,
  start: number,
  duration: number,
  paint: string | CanvasGradient,
  pal: Palette,
  glow: number,
): CanvasJob {
  return {
    start,
    duration,
    draw: (ctx, t) => drawPenPartial(ctx, st, progressAt(st.frames, t), paint, pal),
    done: (ctx) => drawPenFull(ctx, st, paint, pal),
    over: (ctx, t) =>
      drawPenTip(ctx, st, progressAt(st.frames, t), pal, glow, tipFade(t, st.frames.length - 1)),
  };
}

/** Sizes a canvas's backing store for `box` (CSS px) at `dpr`; returns its 2D context. */
export function prepareCanvas(canvas: HTMLCanvasElement, box: Box, dpr: number) {
  const w = Math.max(1, Math.ceil(box.w * dpr)),
    h = Math.max(1, Math.ceil(box.h * dpr));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, -box.x * dpr, -box.y * dpr);
  ctx.clearRect(box.x, box.y, box.w, box.h);
  return ctx;
}

export const canvasDpr = () =>
  Math.min(2, Math.max(1, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1));

/**
 * Plays jobs on `canvas` (laid over `box`, art coordinates in CSS px). `after(ctx, ms)`
 * paints extra layers under the strokes each frame (fills fading in); `end` is when the
 * play is over (ms), at least the last job's end. Cancelling clears the canvas; finishing
 * leaves the last frame for the caller to clear (`clearCanvas`) once the SVG is shown.
 */
export function playCanvas(
  canvas: HTMLCanvasElement,
  box: Box,
  jobs: readonly CanvasJob[],
  onDone: () => void,
  opts: {
    under?: (ctx: CanvasRenderingContext2D, ms: number) => void;
    end?: number;
  } = {},
): CanvasPlay | null {
  const dpr = canvasDpr();
  const ctx = prepareCanvas(canvas, box, dpr);
  if (!ctx) return null;
  const back = document.createElement('canvas');
  const bctx = prepareCanvas(back, box, dpr);
  if (!bctx) return null;
  const list = [...jobs].sort((a, b) => a.start - b.start);
  const finished = new Array<boolean>(list.length).fill(false);
  const end = Math.max(opts.end ?? 0, ...list.map((j) => j.start + j.duration));
  let raf = 0,
    t0 = -1,
    stopped = false,
    paused = false,
    pausedAt = 0;
  const clear = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  const frame = (now: number) => {
    if (stopped) return;
    if (t0 < 0) t0 = now;
    const ms = now - t0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, -box.x * dpr, -box.y * dpr);
    opts.under?.(ctx, ms);
    // newly finished strokes go onto the backing canvas once
    list.forEach((j, i) => {
      if (!finished[i] && ms >= j.start + j.duration) {
        finished[i] = true;
        j.done(bctx);
      }
    });
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(back, 0, 0);
    ctx.restore();
    const active: [CanvasJob, number][] = [];
    for (let i = 0; i < list.length; i++) {
      const j = list[i]!;
      if (j.start > ms) break;
      if (finished[i]) continue;
      const t = (ms - j.start) / Math.max(1, j.duration);
      j.draw(ctx, t);
      active.push([j, t]);
    }
    for (const [j, t] of active) j.over?.(ctx, t);
    if (ms >= end) {
      // the last frame stays up until the effect has shown the finished SVG (it clears then)
      stopped = true;
      io?.disconnect();
      onDone();
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  // off-screen the play holds where it is and goes on when it comes back
  const io =
    typeof IntersectionObserver === 'undefined'
      ? undefined
      : new IntersectionObserver((entries) => {
          const visible = entries[entries.length - 1]?.isIntersecting ?? true;
          if (stopped || visible === !paused) return;
          if (!visible) {
            paused = true;
            pausedAt = performance.now();
            cancelAnimationFrame(raf);
          } else {
            paused = false;
            if (t0 >= 0) t0 += performance.now() - pausedAt;
            raf = requestAnimationFrame(frame);
          }
        });
  io?.observe(canvas);
  return {
    cancel() {
      stopped = true;
      io?.disconnect();
      cancelAnimationFrame(raf);
      clear();
    },
  };
}

/** Clears a canvas (after a play). */
export function clearCanvas(canvas: HTMLCanvasElement | null) {
  const ctx = canvas?.getContext?.('2d');
  if (!canvas || !ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}
