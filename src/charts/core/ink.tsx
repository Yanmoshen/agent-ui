/*
 * A canvas laid over (or instead of) the SVG marks. Highlights that touch many marks (a
 * Sankey path, a task's dependencies, a node's neighbours) are painted here: the SVG only
 * fades as one layer and nothing in it changes, so hovering causes no layout at all.
 *
 * Canvas knows no CSS variables: colours are read through a hidden probe element, kept until
 * the theme around the chart changes, and the chart is then asked to paint again.
 */
import * as React from 'react';
import { cn } from '../../lib/cn';

export interface Painter {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Any CSS colour (variables, color-mix) as one the canvas takes. */
  color: (css: string) => string;
  /** The gold foil gradient between two points. */
  foil: (x0: number, y0: number, x1: number, y1: number) => CanvasGradient;
  /** The chart's font family. */
  family: string;
}

export interface InkHandle {
  /** Clears and paints; null fades the layer out (the last picture stays while it fades). */
  paint: (draw: ((p: Painter) => void) | null) => void;
}

const FOIL: readonly [number, string][] = [
  [0, 'var(--aui-chart-foil-0)'],
  [0.3, 'var(--aui-chart-foil-1)'],
  [0.52, 'var(--aui-chart-foil-2)'],
  [0.74, 'var(--aui-chart-foil-3)'],
  [1, 'var(--aui-chart-foil-4)'],
];

export const InkLayer = React.memo(function InkLayer({
  ref,
  width,
  height,
  always = false,
  className,
  onStale,
}: {
  ref: React.Ref<InkHandle>;
  width: number;
  height: number;
  /** Always visible (the marks themselves, not a highlight). */
  always?: boolean;
  className?: string;
  /** The picture is gone or outdated (new size, new theme): paint again. */
  onStale?: () => void;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const probeRef = React.useRef<HTMLSpanElement>(null);
  const cache = React.useRef({ colors: new Map<string, string>(), family: '' });
  const stale = React.useRef(onStale);
  React.useLayoutEffect(() => {
    stale.current = onStale;
  });
  const dpr = typeof window === 'undefined' ? 1 : Math.min(2, window.devicePixelRatio || 1);

  React.useImperativeHandle(ref, () => {
    const color = (css: string) => {
      const { colors } = cache.current;
      const known = colors.get(css);
      if (known !== undefined) return known;
      const probe = probeRef.current;
      if (!probe) return css;
      probe.style.color = css;
      const c = getComputedStyle(probe).color || css;
      colors.set(css, c);
      return c;
    };
    return {
      paint: (draw) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        if (!draw) {
          if (!always) canvas.classList.remove('is-on');
          return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const c = cache.current;
        if (!c.family && probeRef.current) c.family = getComputedStyle(probeRef.current).fontFamily;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.globalAlpha = 1;
        draw({
          ctx,
          width,
          height,
          color,
          foil: (x0, y0, x1, y1) => {
            const g = ctx.createLinearGradient(x0, y0, x1, y1);
            for (const [at, css] of FOIL) g.addColorStop(at, color(css));
            return g;
          },
          family: c.family || 'sans-serif',
        });
        if (!always) canvas.classList.add('is-on');
      },
    };
  }, [dpr, width, height, always]);

  // a new size empties the canvas
  React.useLayoutEffect(() => {
    stale.current?.();
  }, [dpr, width, height]);

  // a theme switch on any ancestor: forget the colours
  React.useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(() => {
      cache.current.colors.clear();
      stale.current?.();
    });
    for (let p: Element | null = el.closest('.aui-chart'); p; p = p.parentElement)
      if (p === document.documentElement || p === document.body || p.matches(THEMED))
        mo.observe(p, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => mo.disconnect();
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className={cn('aui-chart-ink', always && 'is-on', className)}
        aria-hidden="true"
        width={Math.max(1, Math.round(width * dpr))}
        height={Math.max(1, Math.round(height * dpr))}
        style={{ width, height }}
      />
      <span ref={probeRef} hidden />
    </>
  );
});

const THEMED = '.dark, .light, [data-theme]';

/** Text with a halo in the card's colour, so it reads over lines and marks. */
export function haloText(p: Painter, text: string, x: number, y: number, width = 3) {
  const { ctx } = p;
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = p.color('var(--aui-chart-ring)');
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}
