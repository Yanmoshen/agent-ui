/*
 * One shared particle canvas and one requestAnimationFrame loop per document for the
 * toast gold dust.
 *
 * - The canvas covers only the area around the active toasts (plus room for dust to
 *   drift), never takes pointer events and is hidden from assistive tech.
 * - Particles live in a fixed pool and are swap-removed; nothing is allocated per frame.
 * - The loop runs only while particles or tickers are alive, and stops while the
 *   document is hidden.
 * - Nothing here reads layout: emitters hand in rects they measured outside the loop.
 */

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** gravity, px/s² */
  g: number;
  /** seconds left */
  life: number;
  max: number;
  r: number;
  c: string;
  /** additive blending (dark theme) */
  add: boolean;
}

export interface SpawnOptions {
  vx?: number;
  vy?: number;
  g?: number;
  life?: number;
  r?: number;
  c: string;
}

export type Ticker = (dt: number) => void;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Hard cap on live particles; spawns beyond it are dropped. */
export const MAX_PARTICLES = 360;
const MAX_DPR = 2;
/** Room around the toasts for dust to drift into (dissolve blows up and to the right). */
const PAD = { left: 40, top: 130, right: 190, bottom: 60 };

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class DustField {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null | undefined;
  private readonly pool: Particle[] = [];
  private n = 0;
  private tickers = new Set<Ticker>();
  private emitters = new Map<object, Rect>();
  private bounds: Rect = { x: 0, y: 0, width: 0, height: 0 };
  private boundsDirty = false;
  private raf = 0;
  private last = 0;
  private dpr = 1;
  private refs = 0;
  private destroyed = false;
  private readonly win: Window;

  constructor(private readonly doc: Document) {
    this.win = doc.defaultView ?? window;
    for (let i = 0; i < MAX_PARTICLES; i++)
      this.pool.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 0, max: 1, r: 1, c: '', add: false });
    const cv = doc.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.setAttribute('data-aui-toast-dust', '');
    cv.width = 0;
    cv.height = 0;
    cv.style.cssText =
      'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:101;';
    doc.body.appendChild(cv);
    this.canvas = cv;
    doc.addEventListener('visibilitychange', this.onVisibility);
  }

  /** Whether the frame loop is scheduled. */
  get running() {
    return this.raf !== 0;
  }

  /** Live particles. */
  get count() {
    return this.n;
  }

  retain() {
    this.refs++;
  }

  /** Drops one reference; the last one tears the canvas down. */
  release() {
    this.refs = Math.max(0, this.refs - 1);
    if (this.refs === 0) this.destroy();
  }

  /** Register or update the on-screen rect of a toast, measured by the caller. */
  setEmitter(key: object, rect: Rect) {
    this.emitters.set(key, rect);
    this.updateBounds(false);
  }

  removeEmitter(key: object) {
    this.emitters.delete(key);
    // Shrinking now would clip dust that is still drifting; wait until idle.
    this.boundsDirty = true;
    if (!this.raf) this.updateBounds(true);
  }

  spawn(x: number, y: number, o: SpawnOptions, add: boolean) {
    if (this.destroyed || this.n >= MAX_PARTICLES) return;
    const p = this.pool[this.n++]!;
    const life = o.life ?? rnd(0.35, 0.85);
    p.x = x;
    p.y = y;
    p.vx = o.vx ?? rnd(-6, 30);
    p.vy = o.vy ?? rnd(-32, 4);
    p.g = o.g ?? 0;
    p.life = life;
    p.max = life;
    p.r = o.r ?? rnd(0.6, 1.8);
    p.c = o.c;
    p.add = add;
    this.wake();
  }

  add(t: Ticker) {
    if (this.destroyed) return;
    this.tickers.add(t);
    this.wake();
  }

  remove(t: Ticker) {
    this.tickers.delete(t);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.raf) this.win.cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.tickers.clear();
    this.emitters.clear();
    this.n = 0;
    this.doc.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas.remove();
    if (fields.get(this.doc) === this) fields.delete(this.doc);
  }

  /** Canvas = union of toast rects + drift padding, in client coordinates. */
  private updateBounds(allowShrink: boolean) {
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (const r of this.emitters.values()) {
      x0 = Math.min(x0, r.x - PAD.left);
      y0 = Math.min(y0, r.y - PAD.top);
      x1 = Math.max(x1, r.x + r.width + PAD.right);
      y1 = Math.max(y1, r.y + r.height + PAD.bottom);
    }
    const b = this.bounds;
    if (!allowShrink && b.width > 0) {
      x0 = Math.min(x0, b.x);
      y0 = Math.min(y0, b.y);
      x1 = Math.max(x1, b.x + b.width);
      y1 = Math.max(y1, b.y + b.height);
    }
    const next =
      x0 === Infinity
        ? { x: 0, y: 0, width: 0, height: 0 }
        : {
            x: Math.floor(x0),
            y: Math.floor(y0),
            width: Math.ceil(x1 - x0),
            height: Math.ceil(y1 - y0),
          };
    this.boundsDirty = false;
    const dpr = Math.min(MAX_DPR, this.win.devicePixelRatio || 1);
    if (
      next.x === b.x &&
      next.y === b.y &&
      next.width === b.width &&
      next.height === b.height &&
      dpr === this.dpr
    )
      return;
    this.bounds = next;
    this.dpr = dpr;
    const cv = this.canvas;
    cv.style.left = `${next.x}px`;
    cv.style.top = `${next.y}px`;
    cv.style.width = `${next.width}px`;
    cv.style.height = `${next.height}px`;
    cv.width = Math.round(next.width * dpr);
    cv.height = Math.round(next.height * dpr);
  }

  private onVisibility = () => {
    if (this.doc.hidden) {
      if (this.raf) this.win.cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else {
      this.wake();
    }
  };

  private wake() {
    if (this.raf || this.destroyed || this.doc.hidden) return;
    if (!this.n && !this.tickers.size) return;
    this.last = this.win.performance.now();
    this.raf = this.win.requestAnimationFrame(this.loop);
  }

  private loop = (now: number) => {
    // `raf` stays set while the frame runs, so spawns from tickers never start a second loop.
    const dt = Math.min(50, Math.max(0, now - this.last));
    this.last = now;
    for (const t of this.tickers) t(dt);
    if (this.destroyed) return;
    this.draw(dt / 1000);
    if (this.n || this.tickers.size) {
      this.raf = this.win.requestAnimationFrame(this.loop);
    } else {
      this.raf = 0;
      if (this.boundsDirty) this.updateBounds(true);
    }
  };

  private draw(s: number) {
    if (this.ctx === undefined) this.ctx = this.canvas.getContext('2d');
    const ctx = this.ctx;
    const { x: bx, y: by } = this.bounds;
    if (ctx) {
      ctx.setTransform(this.dpr, 0, 0, this.dpr, -bx * this.dpr, -by * this.dpr);
      ctx.clearRect(bx, by, this.bounds.width, this.bounds.height);
    }
    let add: boolean | null = null;
    const pool = this.pool;
    for (let i = this.n - 1; i >= 0; i--) {
      const p = pool[i]!;
      p.life -= s;
      if (p.life <= 0) {
        // swap-remove: move the last live particle into this slot
        const lastIdx = --this.n;
        pool[i] = pool[lastIdx]!;
        pool[lastIdx] = p;
        continue;
      }
      p.vy += p.g * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      if (!ctx) continue;
      if (p.add !== add) {
        add = p.add;
        ctx.globalCompositeOperation = add ? 'lighter' : 'source-over';
      }
      ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
      ctx.fillStyle = p.c;
      if (p.r < 1.5) {
        ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (ctx) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

const fields = new WeakMap<Document, DustField>();

/** The document's dust field, created on first use. */
export function getDustField(doc: Document) {
  let f = fields.get(doc);
  if (!f) {
    f = new DustField(doc);
    fields.set(doc, f);
  }
  return f;
}

/** The document's dust field if one exists (for tests and teardown). */
export function peekDustField(doc: Document) {
  return fields.get(doc);
}
