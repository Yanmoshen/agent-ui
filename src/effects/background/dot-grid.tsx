import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { smoothK } from '../pointer/engine';
import { clamp, fxVars } from '../text/shared';
import { useFollow } from '../follow/shared';
import { FX_BG, OPAQUE, r2, t3, type BackgroundBaseProps } from './shared';

export type DotGridVariant = 'dots' | 'lines' | 'crosses';

export interface DotGridProps extends BackgroundBaseProps {
  /** Distance between grid points, px. Default 22. */
  gap?: number;
  /** Dot diameter (line width for `lines`, arm width for `crosses`), px. Default 1.6. */
  dotSize?: number;
  /** Pattern: dots, thin lines or small crosses. Default `dots`. */
  variant?: DotGridVariant;
  /** How much the grid fades toward the edges, 0 (none) – 1 (a small clear centre). Default 0.6. */
  fade?: number;
  /** Radius round the pointer where points turn gold and swell, px (0: no pointer reaction). Default 150. */
  highlightRadius?: number;
  /** How much a point under the pointer swells, 1–3×. Default 1.9. */
  swell?: number;
  /** Colour of the grid. Default the theme's faint ink. */
  color?: string;
  /** Colour of the points near the pointer. Default the theme gold. */
  highlightColor?: string;
  /** How smoothly the highlight trails the pointer, 0 (at once) – 1 (slow). Default 0.25. */
  smoothing?: number;
}

/** The SVG tile (as a CSS `url()`) of one grid cell, drawn in black for a mask. */
export function gridTile(variant: DotGridVariant, gap: number, size: number): string {
  const g = r2(Math.max(4, gap));
  const s = Math.max(0.3, size);
  const c = r2(g / 2);
  let body: string;
  if (variant === 'lines') {
    const w = r2(s * 0.6);
    body = `<path d='M0 ${c}H${g}M${c} 0V${g}' stroke='%23000' stroke-width='${w}' fill='none'/>`;
  } else if (variant === 'crosses') {
    const a = r2(Math.min(g * 0.42, s * 2.6));
    const w = r2(s * 0.6);
    body = `<path d='M${r2(c - a)} ${c}H${r2(c + a)}M${c} ${r2(c - a)}V${r2(c + a)}' stroke='%23000' stroke-width='${w}' stroke-linecap='round' fill='none'/>`;
  } else {
    body = `<circle cx='${c}' cy='${c}' r='${r2(s / 2)}' fill='%23000'/>`;
  }
  return `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='${g}' height='${g}' viewBox='0 0 ${g} ${g}'>${body}</svg>")`;
}

/** The edge fade as a mask image (`none` when there is no fade). */
export function gridFade(fade: number): string {
  const f = clamp(fade, 0, 1);
  if (f <= 0) return 'none';
  const solid = r2((1 - f) * 78);
  const clear = r2(100 - f * 12);
  return `radial-gradient(ellipse farthest-side at 50% 50%, #000 ${solid}%, rgba(0,0,0,0.55) ${r2((solid + clear) / 2)}%, transparent ${clear}%)`;
}

interface State {
  x: number;
  y: number;
  tx: number;
  ty: number;
  on: number;
  tOn: number;
  last: string;
}

/**
 * 点阵网格背景 — a quiet grid of dots, lines or crosses behind the content, fading softly
 * toward the edges. Near the pointer the points warm to gold and swell, under a faint gold
 * glow, trailing the pointer a little and fading in and out. The grid is one tiled SVG
 * mask; the highlight is a pre-rendered lens (a gold copy of the grid with swollen points)
 * moved with transforms from the shared pointer loop while its grid is moved back the
 * other way, so the points stay in register and nothing is repainted per frame. The layer
 * is decorative and never takes the pointer.
 */
export const DotGrid = React.forwardRef<HTMLElement, DotGridProps>(
  (
    {
      as,
      gap = 22,
      dotSize = 1.6,
      variant = 'dots',
      fade = 0.6,
      highlightRadius = 150,
      swell = 1.9,
      color,
      highlightColor,
      smoothing = 0.25,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const lensRef = React.useRef<HTMLSpanElement | null>(null);
    const innerRef = React.useRef<HTMLSpanElement | null>(null);
    const R = Math.max(0, highlightRadius);
    const cfg = { R, smoothing: clamp(smoothing, 0, 1) };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const s = React.useRef<State>({ x: 0, y: 0, tx: 0, ty: 0, on: 0, tOn: 0, last: '' });

    const write = () => {
      const lens = lensRef.current;
      const inner = innerRef.current;
      if (!lens || !inner) return;
      const st = s.current;
      const R = cfgRef.current.R;
      const key = `${r2(st.x)}|${r2(st.y)}|${st.on.toFixed(3)}`;
      if (key === st.last) return;
      st.last = key;
      const lx = r2(st.x - R);
      const ly = r2(st.y - R);
      lens.style.transform = t3(lx, ly);
      inner.style.transform = t3(-lx, -ly);
      lens.style.opacity = String(Math.min(OPAQUE, Math.round(st.on * 1000) / 1000));
    };

    const follow = useFollow(rootRef, {
      margin: 0,
      measure(_root, size) {
        const inner = innerRef.current;
        if (!inner) return;
        inner.style.width = `${size.w}px`;
        inner.style.height = `${size.h}px`;
      },
      move(p) {
        const st = s.current;
        if (p && cfgRef.current.R > 0) {
          // a fresh entry starts where the pointer is, not where the lens faded out
          if (st.on < 0.02) {
            st.x = p.x;
            st.y = p.y;
          }
          st.tx = p.x;
          st.ty = p.y;
          st.tOn = 1;
        } else st.tOn = 0;
      },
      tick(dt, reduced) {
        const st = s.current;
        if (reduced) {
          st.x = st.tx;
          st.y = st.ty;
          st.on = st.tOn;
          write();
          return false;
        }
        const k = smoothK(dt, cfgRef.current.smoothing);
        st.x += (st.tx - st.x) * k;
        st.y += (st.ty - st.y) * k;
        // in a little quicker than out
        st.on += (st.tOn - st.on) * smoothK(dt, st.tOn > st.on ? 0.4 : 1);
        const still =
          Math.abs(st.tx - st.x) < 0.2 &&
          Math.abs(st.ty - st.y) < 0.2 &&
          Math.abs(st.tOn - st.on) < 0.002;
        if (still) {
          st.x = st.tx;
          st.y = st.ty;
          st.on = st.tOn;
        }
        write();
        return !still;
      },
    });

    React.useEffect(() => {
      s.current.last = '';
      follow.kick();
    }, [follow, R]);

    const size = Math.max(0.3, dotSize);
    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn(FX_BG, 'aui-fx-dots', className)}
        data-variant={variant}
        style={fxVars(
          {
            '--fx-gap': `${r2(Math.max(4, gap))}px`,
            '--fx-tile': gridTile(variant, gap, size),
            '--fx-tile-hi': gridTile(variant, gap, size * clamp(swell, 1, 3)),
            '--fx-fade': gridFade(fade),
            '--fx-dot-c': color,
            '--fx-dot-hi': highlightColor,
            '--fx-lens': `${r2(R * 2)}px`,
          },
          style,
        )}
        {...props}
      >
        <span aria-hidden="true" className="aui-fx-bg-layer aui-fx-dots-layer">
          <span className="aui-fx-dots-fade">
            <span className="aui-fx-dots-grid" />
            {R > 0 ? (
              <span ref={lensRef} className="aui-fx-dots-lens">
                <span className="aui-fx-dots-glow" />
                <span ref={innerRef} className="aui-fx-dots-hi" />
              </span>
            ) : null}
          </span>
        </span>
        {children}
      </Comp>
    );
  },
);
DotGrid.displayName = 'DotGrid';
