import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';
import { smoothK, sleep, wake, type Ticker } from '../pointer/engine';
import { clamp, fxVars } from '../text/shared';
import { useFollow } from '../follow/shared';
import type { BackgroundElement } from '../background/shared';
import { r2 } from '../background/shared';
import { parallaxShift, viewProgress } from './math';

export interface ParallaxProps extends React.HTMLAttributes<HTMLElement> {
  /** The section element. Default `div`. */
  as?: BackgroundElement;
  /** Travel of a depth-1 layer while the section crosses the viewport, px. Default 160. */
  strength?: number;
  /** Scrolling moves the layers up and down (`y`) or sideways (`x`). Default `y`. */
  axis?: 'y' | 'x';
  /** Layers also lean with the pointer over the section. Default false. */
  pointer?: boolean;
  /** How far a depth-1 layer leans with the pointer, px. Default 18. */
  pointerStrength?: number;
  /** How smoothly the layers follow the pointer, 0 (at once) – 1 (slow). Default 0.6. */
  smoothing?: number;
  /** Clip the layers to the section. Default true. */
  clip?: boolean;
  /**
   * What moves the layers on scroll: `css` a scroll-driven animation (view timeline), `script`
   * the shared frame loop on scroll while the section is on screen. `auto` (default) uses `css`
   * where view timelines exist.
   */
  driver?: 'auto' | 'css' | 'script';
}

export interface ParallaxLayerProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * Depth: positive layers lag behind the page (far: backgrounds), negative ones run ahead
   * (near: foreground), 0 moves with the page. Typically −1 … 1. Default 0.5.
   */
  depth?: number;
  /** The element. Default `div`. */
  as?: BackgroundElement;
}

interface Ctx {
  add(el: HTMLElement): () => void;
}
const ParallaxCtx = React.createContext<Ctx | null>(null);

const viewTimelines = () =>
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('view-timeline-name: --a') &&
  CSS.supports('animation-timeline: --a');

const depthOf = (el: HTMLElement) => Number(el.dataset.depth ?? 0.5) || 0;

/**
 * 视差层 — `Parallax.Layer`s inside a section move at their own speed as it scrolls by: far
 * layers (positive `depth`) lag behind the page, near ones (negative) run ahead, and the
 * section looks deep. Where browsers have view timelines it is a scroll-driven CSS animation
 * of each layer's `translate` (no script at all while scrolling); elsewhere the shared frame
 * loop writes the layers on scroll, only while the section is on screen, from offsets
 * measured on resize (no layout read per frame). With `pointer` the layers also lean with
 * the pointer, the deeper the further. Reduced motion keeps every layer in place.
 */
const ParallaxRoot = React.forwardRef<HTMLElement, ParallaxProps>(
  (
    {
      as,
      strength = 160,
      axis = 'y',
      pointer = false,
      pointerStrength = 18,
      smoothing = 0.6,
      clip = true,
      driver = 'auto',
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(rootRef, forwardedRef);
    const layers = React.useRef(new Set<HTMLElement>());
    const [css, setCss] = React.useState(driver === 'css');
    React.useLayoutEffect(() => {
      setCss(driver === 'css' || (driver === 'auto' && viewTimelines()));
    }, [driver]);
    const cfg = {
      strength,
      axis,
      pointer,
      pointerStrength: Math.max(0, pointerStrength),
      smoothing: clamp(smoothing, 0, 1),
    };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });

    const [ctx] = React.useState<Ctx>(() => ({
      add(el) {
        layers.current.add(el);
        return () => layers.current.delete(el);
      },
    }));

    /* ---------- pointer lean ---------- */
    const lean = React.useRef({ x: 0, y: 0, tx: 0, ty: 0, last: '' });
    const writeLean = () => {
      const l = lean.current;
      const key = `${l.x.toFixed(3)}|${l.y.toFixed(3)}`;
      if (key === l.last) return;
      l.last = key;
      const ps = cfgRef.current.pointerStrength;
      for (const el of layers.current) {
        const d = depthOf(el);
        el.style.transform =
          l.x === 0 && l.y === 0
            ? ''
            : `translate3d(${r2(-l.x * ps * d)}px, ${r2(-l.y * ps * d)}px, 0)`;
      }
    };
    const follow = useFollow(rootRef, {
      move(p) {
        const l = lean.current;
        const { w, h } = follow.size.current;
        if (p && cfgRef.current.pointer && w > 0 && h > 0) {
          l.tx = clamp((p.x / w) * 2 - 1, -1, 1);
          l.ty = clamp((p.y / h) * 2 - 1, -1, 1);
        } else {
          l.tx = 0;
          l.ty = 0;
        }
      },
      tick(dt, reduced) {
        const l = lean.current;
        if (reduced) {
          l.x = l.y = 0;
          writeLean();
          return false;
        }
        const k = smoothK(dt, cfgRef.current.smoothing);
        l.x += (l.tx - l.x) * k;
        l.y += (l.ty - l.y) * k;
        const still = Math.abs(l.tx - l.x) < 0.002 && Math.abs(l.ty - l.y) < 0.002;
        if (still) {
          l.x = l.tx;
          l.y = l.ty;
        }
        writeLean();
        return !still;
      },
    });
    const { gate } = follow;

    /* ---------- script driver: scroll, only while on screen ---------- */
    const geo = React.useRef({ top: 0, h: 0, vh: 0 });
    const [ticker] = React.useState<Ticker>(() => () => {
      const c = cfgRef.current;
      const g = geo.current;
      const p = viewProgress(g.top, g.h, g.vh, window.scrollY);
      for (const el of layers.current) {
        const v = r2(parallaxShift(p, depthOf(el), c.strength));
        el.style.translate = c.axis === 'x' ? `${v}px 0` : `0 ${v}px`;
      }
      return false;
    });
    const scripted = !css && !gate.reduced && gate.inView;
    React.useEffect(() => {
      const el = rootRef.current;
      if (!scripted || !el || typeof window === 'undefined') return;
      const measure = () => {
        const r = el.getBoundingClientRect();
        geo.current = { top: r.top + window.scrollY, h: r.height, vh: window.innerHeight };
        wake(ticker);
      };
      const onScroll = () => wake(ticker);
      measure();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', measure, { passive: true });
      let ro: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(measure);
        ro.observe(el);
      }
      return () => {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', measure);
        ro?.disconnect();
        sleep(ticker);
      };
    }, [scripted, ticker]);
    // leaving the script driver (or reduced motion): drop the written shifts
    React.useEffect(() => {
      if (scripted) return;
      for (const el of layers.current) el.style.translate = '';
    }, [scripted]);
    React.useEffect(() => {
      if (scripted) wake(ticker);
      lean.current.last = '';
      follow.kick();
    }, [strength, axis, pointerStrength, pointer, scripted, ticker, follow]);

    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <ParallaxCtx.Provider value={ctx}>
        <Comp
          ref={ref}
          className={cn('aui-fx aui-fx-plx', className)}
          data-driver={css ? 'css' : 'script'}
          data-axis={axis}
          data-clip={clip ? '' : undefined}
          data-paused={!gate.running ? '' : undefined}
          style={fxVars({ '--fx-plx-s': `${strength}px` }, style)}
          {...props}
        >
          {children}
        </Comp>
      </ParallaxCtx.Provider>
    );
  },
);
ParallaxRoot.displayName = 'Parallax';

/** A layer of a Parallax section that moves at its own `depth`. */
const ParallaxLayer = React.forwardRef<HTMLElement, ParallaxLayerProps>(
  ({ depth = 0.5, as, className, style, ...props }, forwardedRef) => {
    const local = React.useRef<HTMLElement | null>(null);
    const ref = useComposedRefs<HTMLElement | null>(local, forwardedRef);
    const ctx = React.useContext(ParallaxCtx);
    React.useLayoutEffect(() => {
      const el = local.current;
      if (!el || !ctx) return;
      return ctx.add(el);
    }, [ctx]);
    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx-plx-layer', className)}
        data-depth={depth}
        style={fxVars({ '--fx-depth': depth }, style)}
        {...props}
      />
    );
  },
);
ParallaxLayer.displayName = 'Parallax.Layer';

export const Parallax = Object.assign(ParallaxRoot, { Layer: ParallaxLayer });
