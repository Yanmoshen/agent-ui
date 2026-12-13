import * as React from 'react';
import { cn } from '../../lib/cn';
import { cubicBezier, curve } from '../transform/motion';
import { playCanvas, progressAt, readPalette, tipFade, type CanvasJob } from './canvas';
import { penStroke, seeded, type Box, type PenFrame } from './geometry';
import {
  PlayCanvas,
  clearCanvas,
  useLatest,
  useRootRef,
  useStrokeMeasure,
  useStrokePlay,
  vars,
  type StrokeOneShotProps,
} from './shared';

export type LineDrawOrder = 'sequence' | 'together' | 'random';
/** `pen`: a hand's pace (slow landing, quick middle, slow lift, a little uneven). */
export type LineDrawEasing = 'pen' | 'smooth' | 'out' | 'inOut' | 'linear' | (string & {});

export interface LineDrawProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color'>, StrokeOneShotProps {
  /** The element to render. Default `div`. */
  as?: 'div' | 'span' | 'figure' | 'section';
  /** The SVG to draw (any paths, lines, circles, ellipses, rects, polylines, polygons). */
  children?: React.ReactNode;
  /** ms each element takes. Default 1200. */
  duration?: number;
  /** ms between one element's start and the next. Default 160. */
  stagger?: number;
  /** `sequence` in document order, `together` all at once, `random` shuffled. Default `sequence`. */
  order?: LineDrawOrder;
  /** Pace of each line: `pen`, a named curve or `cubic-bezier(…)`. Default `pen`. */
  easing?: LineDrawEasing;
  /** ms before the first element. Default 0. */
  delay?: number;
  /** Fade the shapes' fills in after their lines are drawn. Default true. */
  fillAfter?: boolean;
  /** ms the fills take. Default 600. */
  fillDuration?: number;
  /** 0–1: a bright tip with a glow leads each line. 0: none. Default 0.7. */
  penGlow?: number;
  /** Seed of the `random` order and the pen's unevenness. Default 1. */
  seed?: number;
}

const SHAPES = 'path, line, polyline, polygon, circle, ellipse, rect';
const SKIP = 'defs, mask, clipPath, symbol, marker, pattern';

type Mat = [number, number, number, number, number, number];

/** One shape as measured: its outline, where it sits, how it is painted. */
interface Item {
  path: Path2D;
  /** Element space → root (CSS px). */
  m: Mat;
  len: number;
  width: number;
  cap: CanvasLineCap;
  join: CanvasLineJoin;
  stroke: string | null;
  strokeAlpha: number;
  fill: string | null;
  fillAlpha: number;
}

const num = (el: Element, a: string) => parseFloat(el.getAttribute(a) ?? '0') || 0;

/** Path data for any basic shape (the SVG's own geometry, in its user units). */
function shapeD(el: SVGGeometryElement): string | null {
  switch (el.tagName.toLowerCase()) {
    case 'path':
      return el.getAttribute('d');
    case 'line':
      return `M${num(el, 'x1')} ${num(el, 'y1')}L${num(el, 'x2')} ${num(el, 'y2')}`;
    case 'polyline':
    case 'polygon': {
      const p = (el.getAttribute('points') ?? '')
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      if (p.length < 4) return null;
      let d = `M${p[0]} ${p[1]}`;
      for (let i = 2; i + 1 < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`;
      return el.tagName.toLowerCase() === 'polygon' ? d + 'Z' : d;
    }
    case 'circle':
    case 'ellipse': {
      const cx = num(el, 'cx'),
        cy = num(el, 'cy');
      const rx = el.tagName.toLowerCase() === 'circle' ? num(el, 'r') : num(el, 'rx');
      const ry = el.tagName.toLowerCase() === 'circle' ? rx : num(el, 'ry');
      // starts at the right, clockwise, as SVG draws a circle's dash
      return `M${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}Z`;
    }
    case 'rect': {
      const x = num(el, 'x'),
        y = num(el, 'y'),
        w = num(el, 'width'),
        h = num(el, 'height');
      const rx = Math.min(w / 2, num(el, 'rx') || num(el, 'ry'));
      if (!rx) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
      return `M${x + rx} ${y}H${x + w - rx}A${rx} ${rx} 0 0 1 ${x + w} ${y + rx}V${y + h - rx}A${rx} ${rx} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${rx} 0 0 1 ${x} ${y + h - rx}V${y + rx}A${rx} ${rx} 0 0 1 ${x + rx} ${y}Z`;
    }
  }
  return null;
}

/** A computed paint as a canvas colour: gradients and patterns by their middle stop. */
function paintOf(value: string, doc: Document): string | null {
  if (!value || value === 'none') return null;
  const m = /url\(["']?#([^"')]+)["']?\)/.exec(value);
  if (!m) return value;
  const stops = doc.getElementById(m[1]!)?.querySelectorAll('stop');
  const stop = stops?.[Math.floor((stops.length - 1) / 2)];
  return stop ? getComputedStyle(stop).stopColor || null : null;
}

/** Keyframes (time → progress) for a named or `cubic-bezier()` CSS curve. */
function curveFrames(easing: string): PenFrame[] {
  const bz = /cubic-bezier\(([^)]+)\)/.exec(easing);
  let f: (t: number) => number;
  if (bz) {
    const [a = 0, b = 0, c = 1, d = 1] = bz[1]!.split(',').map(Number);
    f = cubicBezier(a, b, c, d);
  } else if (easing === 'linear') f = (t) => t;
  else f = curve(easing === 'smooth' || easing === 'out' || easing === 'inOut' ? easing : 'smooth');
  return Array.from({ length: 25 }, (_, i) => ({ t: i / 24, s: f(i / 24) }));
}

/**
 * 线条自画 — any SVG draws itself: every path, line, circle, rect, polyline and polygon
 * is traced in turn (or all at once, or in a shuffled order) at a hand's pace, led by a
 * bright pen tip, and the fills fade in afterwards. Lengths and positions are measured once
 * on mount, on resize and when the SVG changes. While it draws, your SVG is hidden and the
 * drawing is painted on a canvas over it (no per-frame layout); then your SVG, untouched,
 * is shown again. Gradient strokes draw in their middle colour.
 */
export const LineDraw = React.forwardRef<HTMLElement, LineDrawProps>(
  (
    {
      as,
      duration = 1200,
      stagger = 160,
      order = 'sequence',
      easing = 'pen',
      delay = 0,
      fillAfter = true,
      fillDuration = 600,
      penGlow = 0.7,
      seed = 1,
      trigger,
      playKey,
      actionRef,
      onComplete,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const items = React.useRef<Item[]>([]);
    const penCache = React.useRef(new Map<string, PenFrame[]>());
    const [geo, setGeo] = React.useState<{ key: string; box: Box } | null>(null);

    const measure = () => {
      const root = rootRef.current;
      if (!root) return;
      const o = root.getBoundingClientRect();
      const list: Item[] = [];
      let maxW = 0;
      root.querySelectorAll<SVGGeometryElement>(SHAPES).forEach((el) => {
        if (el.closest(SKIP) || typeof el.getTotalLength !== 'function') return;
        const d = shapeD(el);
        const own = el.getScreenCTM?.();
        if (!d || !own) return;
        let len: number;
        try {
          len = el.getTotalLength();
        } catch {
          return;
        }
        if (!(len > 0)) return;
        const cs = getComputedStyle(el);
        const width = parseFloat(cs.strokeWidth) || 1;
        const scale = Math.sqrt(Math.abs(own.a * own.d - own.b * own.c)) || 1;
        maxW = Math.max(maxW, width * scale);
        list.push({
          path: new Path2D(d),
          m: [own.a, own.b, own.c, own.d, own.e - o.left, own.f - o.top],
          len,
          width,
          cap: (cs.strokeLinecap as CanvasLineCap) || 'butt',
          join: (cs.strokeLinejoin as CanvasLineJoin) || 'miter',
          stroke: paintOf(cs.stroke, el.ownerDocument),
          strokeAlpha: (parseFloat(cs.strokeOpacity) || 1) * (parseFloat(cs.opacity) || 1),
          fill: paintOf(cs.fill, el.ownerDocument),
          fillAlpha: parseFloat(cs.fillOpacity || '1') * (parseFloat(cs.opacity) || 1),
        });
      });
      items.current = list;
      const m = Math.ceil(maxW * 3 + 4);
      const key = `${list.map((it) => `${Math.round(it.len)}:${it.m.map(Math.round)}`).join(',')}|${Math.round(o.width)}x${Math.round(o.height)}`;
      setGeo((g) =>
        g?.key === key
          ? g
          : { key, box: { x: -m, y: -m, w: o.width + m * 2, h: o.height + m * 2 } },
      );
    };
    useStrokeMeasure(rootRef, measure, []);

    // the SVG changed (new children, new attributes): measure again on the next frame
    const latestMeasure = useLatest(measure);
    React.useEffect(() => {
      const root = rootRef.current;
      if (!root || typeof MutationObserver === 'undefined') return;
      let raf = 0;
      const mo = new MutationObserver((list) => {
        if (list.every((r) => r.target === root || (r.target as Element).tagName === 'CANVAS'))
          return;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => latestMeasure.current());
      });
      mo.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
      return () => {
        mo.disconnect();
        cancelAnimationFrame(raf);
      };
    }, [rootRef, latestMeasure]);

    const opts = useLatest({
      duration,
      stagger,
      order,
      easing,
      delay,
      fillAfter,
      fillDuration,
      penGlow,
      seed,
      box: geo?.box,
    });

    const play = (done: () => void) => {
      const o = opts.current;
      const canvas = canvasRef.current;
      const root = rootRef.current;
      if (!canvas || !root || !o.box || !canvas.getContext?.('2d')) return null;
      const pal = readPalette(root);
      const list = items.current;
      const idx = list.map((_, i) => i);
      if (o.order === 'random') {
        const rand = seeded(o.seed * 7 + 3);
        for (let i = idx.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [idx[i], idx[j]] = [idx[j]!, idx[i]!];
        }
      }
      const glow = Math.max(0, Math.min(1, o.penGlow));
      const dur = Math.max(1, o.duration);
      const named = o.easing === 'pen' ? null : curveFrames(o.easing);
      const jobs: CanvasJob[] = [];
      let end = 0;
      idx.forEach((i, k) => {
        const it = list[i]!;
        const start =
          Math.max(0, o.delay) + (o.order === 'together' ? 0 : k * Math.max(0, o.stagger));
        end = Math.max(end, start + dur);
        const L = it.len;
        const key = `${o.seed}|${i}|${Math.round(L)}|${it.width}`;
        let pen = penCache.current.get(key);
        if (!named && !pen)
          penCache.current.set(
            key,
            (pen = penStroke(
              [
                [0, 0],
                [Math.max(8, L), 0],
              ],
              { width: Math.max(1, it.width), seed: o.seed * 31 + i, pressure: 0 },
            ).frames),
          );
        const frames = named ?? pen!;
        const tip = Math.max(it.width * 3, 4);
        const stroke = (ctx: CanvasRenderingContext2D, s: number | null) => {
          if (!it.stroke) return;
          ctx.save();
          ctx.transform(...it.m);
          ctx.globalAlpha = it.strokeAlpha;
          ctx.strokeStyle = it.stroke;
          ctx.lineWidth = it.width;
          ctx.lineCap = it.cap;
          ctx.lineJoin = it.join;
          if (s !== null) {
            ctx.setLineDash([L, L + 2]);
            ctx.lineDashOffset = (L + 1) * (1 - s);
          }
          ctx.stroke(it.path);
          ctx.restore();
        };
        jobs.push({
          start,
          duration: dur,
          draw: (ctx, t) => stroke(ctx, progressAt(frames, t)),
          done: (ctx) => stroke(ctx, null),
          over: (ctx, t) => {
            const f = tipFade(t, frames.length - 1);
            if (f <= 0 || glow <= 0 || !it.stroke) return;
            const s = progressAt(frames, t);
            ctx.save();
            ctx.transform(...it.m);
            ctx.lineCap = 'round';
            ctx.setLineDash([tip, L + tip + 8]);
            ctx.lineDashOffset = tip - L * s;
            ctx.globalAlpha = f * glow * 0.42;
            ctx.strokeStyle = pal.glow;
            ctx.lineWidth = it.width * (1.6 + glow * 2.6);
            ctx.stroke(it.path);
            ctx.globalAlpha = f;
            ctx.strokeStyle = pal.tip;
            ctx.lineWidth = Math.max(0.8, it.width * 0.75);
            ctx.stroke(it.path);
            ctx.restore();
          },
        });
      });
      const fillStart = end - Math.min(200, dur * 0.2);
      const fillMs = Math.max(1, o.fillDuration);
      const filled = list.filter((it) => it.fill);
      const p = playCanvas(canvas, o.box, jobs, done, {
        end: o.fillAfter && filled.length ? fillStart + fillMs : end,
        // fills: none while drawing (unless not faded), then in under the lines
        under: (ctx, ms) => {
          const k = o.fillAfter ? Math.min(1, Math.max(0, (ms - fillStart) / fillMs)) : 1;
          if (k <= 0) return;
          const a = 1 - (1 - k) * (1 - k) * (1 - k);
          for (const it of filled) {
            ctx.save();
            ctx.transform(...it.m);
            ctx.globalAlpha = it.fillAlpha * a;
            ctx.fillStyle = it.fill!;
            ctx.fill(it.path);
            ctx.restore();
          }
        },
      });
      return p ? () => p.cancel() : null;
    };
    const finalize = () => clearCanvas(canvasRef.current);

    const { state, hover } = useStrokePlay({
      rootRef,
      artRef: rootRef,
      trigger,
      playKey,
      actionRef,
      onComplete,
      ready: !!geo,
      geometry: `${geo?.key}|${duration}|${stagger}|${order}|${easing}|${delay}|${fillAfter}|${fillDuration}|${penGlow}|${seed}`,
      play,
      finalize,
    });

    const Comp = (as ?? 'div') as React.ElementType;
    const Inner = as === 'span' ? 'span' : 'div';
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-st aui-fx-ld', className)}
        data-state={state}
        style={vars({}, style)}
        {...hover}
        {...props}
      >
        <Inner className="aui-fx-ld-c">{children}</Inner>
        <PlayCanvas ref={canvasRef} box={geo?.box ?? null} />
      </Comp>
    );
  },
);
LineDraw.displayName = 'LineDraw';
