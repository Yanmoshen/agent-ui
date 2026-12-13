/*
 * Shared pieces of the stroke effects (phase 4, batch 4): HandwriteText, GoldUnderline,
 * Highlighter, HandAnnotate, LineDraw, CircularText.
 *
 * The drawings are SVG laid over (or behind) real content: the text stays in the page,
 * selectable and read once by screen readers; the SVG is `aria-hidden`. Geometry is
 * measured before the first paint, again when the surrounding width changes and when web
 * fonts load, never per frame. The finished drawing is static SVG. The drawing-in plays
 * on a canvas laid over it (see `canvas.ts`: in Chrome a changing SVG dash lays the SVG out
 * on every frame), or, for the marker, as Web Animations of `clip-path`.
 */
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useReducedMotion } from '../entrance/shared';
import { canAnimate } from '../transform/motion';
import { useLatest, useRootRef } from '../transform/shared';
import {
  canvasDpr,
  clearCanvas,
  foilGradient,
  penJob,
  playCanvas,
  readPalette,
  type CanvasJob,
  type Palette,
} from './canvas';
import type { Box, PenStroke } from './geometry';

export { useLatest, useRootRef };

/** When a drawing plays. */
export type StrokeTrigger = 'mount' | 'inView' | 'hover' | 'manual';
export type StrokeState = 'idle' | 'play' | 'done' | 'leave';

/** Handle for `actionRef`. */
export interface StrokeActions {
  /** Draw it again from the start (or for the first time with `trigger="manual"`). */
  replay(): void;
}

export interface StrokeOneShotProps {
  /**
   * `mount` draws at once, `inView` the first time it scrolls into view, `hover` while the
   * pointer is over it (it lifts off when the pointer leaves), `manual` only through
   * `playKey` or `actionRef.replay()`. Default `mount`.
   */
  trigger?: StrokeTrigger;
  /** Change this value to draw again. */
  playKey?: React.Key;
  /** Receives `{ replay }`. */
  actionRef?: React.Ref<StrokeActions>;
  /** Called when the drawing has finished (at once under reduced motion). */
  onComplete?: () => void;
}

export const clampNum = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Custom properties for an inline style; undefined values are left out. */
export function vars(
  v: Record<string, string | number | undefined>,
  style?: React.CSSProperties,
): React.CSSProperties {
  const out: Record<string, string | number> = {};
  for (const [k, val] of Object.entries(v)) if (val !== undefined) out[k] = val;
  return { ...out, ...style } as React.CSSProperties;
}

/** A per-instance id maker safe inside `url(#…)`: `u('m3')`. */
export function useStrokeIds() {
  const raw = React.useId();
  return React.useMemo(() => {
    const p = 'aui-st' + raw.replace(/[^a-zA-Z0-9_-]/g, '');
    return (s: string | number) => `${p}-${s}`;
  }, [raw]);
}

/**
 * Calls `measure` before the first paint, again when the root or its parent changes width
 * (an inline root reports no size of its own) and when web fonts have loaded.
 */
export function useStrokeMeasure(
  rootRef: React.RefObject<Element | null>,
  measure: () => void,
  deps: React.DependencyList,
) {
  const latest = useLatest(measure);
  React.useLayoutEffect(() => {
    latest.current();
    // deps name what the measurement depends on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const targets = [el, el.parentElement].filter(Boolean) as Element[];
    const widths = new Map<Element, number>();
    const ro =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver((entries) => {
            let changed = false;
            for (const e of entries) {
              const w = Math.round(e.contentRect.width);
              if (widths.get(e.target) !== w) {
                if (widths.has(e.target)) changed = true;
                widths.set(e.target, w);
              }
            }
            if (changed) latest.current();
          });
    for (const t of targets) ro?.observe(t);
    let live = true;
    document.fonts?.ready.then(() => live && latest.current());
    return () => {
      live = false;
      ro?.disconnect();
    };
  }, [rootRef, latest]);
}

/** A state that only changes when its key changes (measurements re-run often). */
export function useKeyed<T>(initial: T) {
  const [value, setValue] = React.useState<{ key: string; v: T }>({ key: '', v: initial });
  const set = React.useCallback((key: string, v: T) => {
    setValue((cur) => (cur.key === key ? cur : { key, v }));
  }, []);
  return [value.v, set, value.key] as const;
}

/**
 * The play state of a drawing: trigger, replays, reduced motion and completion.
 *
 * On `play`, `play(done)` starts the drawing (before paint, so its first frame is the
 * first thing seen) and returns a cancel function; the drawing completes when it calls
 * `done`. Without it (null: no canvas or Web Animations) `finalize()` shows the finished
 * drawing at once, as it does under reduced motion and whenever a finished drawing's
 * geometry changes. `ready` holds the play back until the geometry exists; `geometry`
 * restarts a play in progress when it changes.
 */
export function useStrokePlay({
  rootRef,
  artRef,
  trigger = 'mount',
  playKey,
  actionRef,
  onComplete,
  ready = true,
  geometry,
  play,
  finalize,
  autoStart = true,
}: {
  rootRef: React.RefObject<Element | null>;
  artRef: React.RefObject<Element | null>;
  trigger?: StrokeTrigger;
  playKey?: React.Key;
  actionRef?: React.Ref<StrokeActions>;
  onComplete?: () => void;
  ready?: boolean;
  geometry: string;
  play: (done: () => void) => (() => void) | null;
  finalize: () => void;
  /** False inside a group that decides when to play. */
  autoStart?: boolean;
}) {
  const startsPlaying = autoStart && trigger === 'mount';
  const [state, setState] = React.useState<StrokeState>(startsPlaying ? 'play' : 'idle');
  const [run, setRun] = React.useState(0);
  const [seenKey, setSeenKey] = React.useState(playKey);
  const reduced = useReducedMotion();
  const latest = useLatest({ play, finalize, onComplete });

  const replay = React.useCallback(() => {
    setState('play');
    setRun((r) => r + 1);
  }, []);
  const reset = React.useCallback(() => setState('idle'), []);
  React.useImperativeHandle(actionRef, () => ({ replay }), [replay]);

  if (playKey !== seenKey) {
    setSeenKey(playKey);
    if (autoStart) {
      setState('play');
      setRun((r) => r + 1);
    }
  }

  // inView: once, the first time any of it is visible
  React.useEffect(() => {
    const el = rootRef.current;
    if (!autoStart || trigger !== 'inView' || state !== 'idle' || !el) return;
    if (typeof IntersectionObserver === 'undefined') {
      queueMicrotask(replay);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        replay();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [autoStart, trigger, state, rootRef, replay]);

  // play: started before paint
  React.useLayoutEffect(() => {
    if (state !== 'play' || !ready) return;
    let live = true;
    const complete = () => {
      if (!live) return;
      setState('done');
      latest.current.onComplete?.();
    };
    const cancel = reduced ? null : latest.current.play(complete);
    if (!cancel) {
      latest.current.finalize();
      queueMicrotask(complete);
      return () => {
        live = false;
      };
    }
    return () => {
      live = false;
      cancel();
    };
  }, [state, run, ready, reduced, geometry, latest]);

  // the finished drawing (also right again after a geometry change)
  React.useLayoutEffect(() => {
    if (state === 'done') latest.current.finalize();
  }, [state, geometry, latest]);

  // hover: lift the drawing off when the pointer leaves
  React.useEffect(() => {
    if (state !== 'leave') return;
    const art = artRef.current;
    if (!canAnimate(art) || reduced) {
      setState('idle');
      return;
    }
    const a = art.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 260,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'forwards',
    });
    a.finished.then(
      () => {
        setState('idle');
        a.cancel();
      },
      () => {},
    );
    return () => a.cancel();
  }, [state, artRef, reduced]);

  const hover =
    autoStart && trigger === 'hover'
      ? {
          onPointerEnter: () => {
            if (state === 'idle' || state === 'leave') replay();
          },
          onPointerLeave: () => {
            if (state === 'play' || state === 'done') setState('leave');
          },
        }
      : undefined;

  return { state, run, replay, reset, hover, reduced };
}

/* ================================================================== gold foil */

/**
 * The foil gradient (stops from the theme tokens): light catches it in bands that repeat
 * (`reflect`) along the vector from (x1, y1) to (x2, y2), in the SVG's own px.
 */
export function FoilGradient({
  id,
  x1,
  y1,
  x2,
  y2,
}: {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}) {
  return (
    <linearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      spreadMethod="reflect"
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
    >
      <stop offset="0" className="aui-fx-st-s0" />
      <stop offset="0.3" className="aui-fx-st-s1" />
      <stop offset="0.52" className="aui-fx-st-s2" />
      <stop offset="0.76" className="aui-fx-st-s3" />
      <stop offset="1" className="aui-fx-st-s4" />
    </linearGradient>
  );
}

/* ================================================================== pen strokes */

/** One finished pen stroke: the variable-width ribbon in foil, a light ridge, ink pools. */
export function PenPath({ st, fill }: { st: PenStroke; fill: string }) {
  const W = st.maxWidth;
  return (
    <g className="aui-fx-st-pen">
      <path className="aui-fx-st-ink" d={st.ribbon} fill={fill} />
      <path
        className="aui-fx-st-ridge"
        d={st.center}
        fill="none"
        strokeWidth={Math.max(0.5, W * 0.2)}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform={`translate(${-W * 0.14} ${-W * 0.16})`}
      />
      {st.pools.map((p, i) => (
        <circle key={i} className="aui-fx-st-pool" cx={p.x} cy={p.y} r={p.r} />
      ))}
    </g>
  );
}

/**
 * The box a canvas must cover to draw these strokes in, glow included (art coordinates).
 */
export function strokesBox(strokes: readonly PenStroke[], glow: number): Box {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const st of strokes) {
    const m = st.maxWidth * (1 + glow * 1.6) + 2;
    x0 = Math.min(x0, st.box.x - m);
    y0 = Math.min(y0, st.box.y - m);
    x1 = Math.max(x1, st.box.x + st.box.w + m);
    y1 = Math.max(y1, st.box.y + st.box.h + m);
  }
  if (!Number.isFinite(x0)) return { x: 0, y: 0, w: 1, h: 1 };
  return {
    x: Math.floor(x0),
    y: Math.floor(y0),
    w: Math.ceil(x1 - Math.floor(x0)),
    h: Math.ceil(y1 - Math.floor(y0)),
  };
}

/** The canvas a drawing plays on, laid over `box` (art coordinates). */
export const PlayCanvas = React.forwardRef<HTMLCanvasElement, { box: Box | null }>(
  ({ box }, ref) => (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="aui-fx-st-canvas"
      style={
        box ? { left: box.x, top: box.y, width: box.w, height: box.h } : { width: 0, height: 0 }
      }
    />
  ),
);
PlayCanvas.displayName = 'PlayCanvas';

/** Clears what a play wrote, so every element shows the finished drawing. */
export function clearInline(root: Element | null, selector: string) {
  root?.querySelectorAll<SVGElement | HTMLElement>(selector).forEach((el) => {
    el.style.removeProperty('stroke-dashoffset');
    el.style.removeProperty('opacity');
    el.style.removeProperty('clip-path');
  });
}

/** The art layer: an SVG laid over the root at its measured origin. */
export const StrokeArt = React.forwardRef<
  SVGSVGElement,
  React.SVGProps<SVGSVGElement> & { className?: string }
>(({ className, children, ...props }, ref) => (
  <svg
    ref={ref}
    aria-hidden="true"
    focusable="false"
    className={cn('aui-fx-st-art', className)}
    {...props}
  >
    {children}
  </svg>
));
StrokeArt.displayName = 'StrokeArt';

/** Client rects of `el` relative to the top-left of `origin`. */
export function relRects(el: Element, origin: Element) {
  const o = origin.getBoundingClientRect();
  return [...el.getClientRects()].map((r) => ({
    x: r.left - o.left,
    y: r.top - o.top,
    w: r.width,
    h: r.height,
  }));
}

/** A stable short key for geometry numbers (re-measures that change nothing re-render nothing). */
export const geoKey = (nums: readonly number[]) => nums.map((n) => Math.round(n * 2) / 2).join(',');

/** The foil vector a drawing uses (shared by its SVG gradient and its canvas). */
export interface FoilVector {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Draws pen strokes in on `canvas` (over `box`), each at its time, in the theme read from
 * `themeEl`; `extra` adds other jobs. Returns a cancel function, or null without a canvas.
 */
export function playPens(
  canvas: HTMLCanvasElement | null,
  themeEl: Element | null,
  box: Box,
  strokes: readonly PenStroke[],
  times: readonly { start: number; duration: number }[],
  o: {
    delay: number;
    glow: number;
    color?: string;
    foil: FoilVector;
    extra?: (paint: string | CanvasGradient, pal: Palette) => CanvasJob[];
    under?: (ctx: CanvasRenderingContext2D, ms: number, paint: string | CanvasGradient) => void;
    end?: number;
  },
  done: () => void,
): (() => void) | null {
  const ctx = canvas?.getContext?.('2d');
  if (!canvas || !ctx || !themeEl) return null;
  const pal = readPalette(themeEl);
  const paint = o.color ?? foilGradient(ctx, o.foil, box, pal.stops);
  const d = Math.max(0, o.delay);
  const jobs: CanvasJob[] = strokes.flatMap((st, i) => {
    const t = times[i];
    return t ? [penJob(st, d + t.start, t.duration, paint, pal, o.glow)] : [];
  });
  if (o.extra) jobs.push(...o.extra(paint, pal));
  const under = o.under;
  const p = playCanvas(canvas, box, jobs, done, {
    under: under ? (c, ms) => under(c, ms, paint) : undefined,
    end: o.end,
  });
  return p ? () => p.cancel() : null;
}

export { canvasDpr, clearCanvas };
