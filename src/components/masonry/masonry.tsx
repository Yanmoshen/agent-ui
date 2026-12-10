import * as React from 'react';
import { cn } from '../../lib/cn';
import { prefersReducedMotion, useComposedRefs } from '../../lib/compose-refs';
import {
  breakpointFor,
  mergeBreakpoints,
  resolveResponsive,
  type Breakpoints,
  type Responsive,
} from '../../lib/responsive';

export interface MasonryProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Number of columns, or one per breakpoint of the masonry's width. Defaults to 3. */
  columns?: Responsive<number>;
  /** Space between cards, in px, or one per breakpoint. Defaults to 10. */
  gap?: Responsive<number>;
  /** Widths (px) where `sm`, `md` and `lg` start. Defaults to 480 / 640 / 860. */
  breakpoints?: Partial<Breakpoints>;
  /** Cards glide to new places, and new cards fade and rise in. Defaults to true. */
  animate?: boolean;
  /** Delay between new cards rising in, in ms. Defaults to 55. */
  stagger?: number;
  /** How far a new card rises, in px. Defaults to 30. */
  rise?: number;
  /** Called after each layout with the number of columns used. */
  onLayout?: (info: { columns: number; height: number }) => void;
}

const ITEM = 'aui-masonry-item';

/**
 * Cards of different heights packed into columns: each goes into the shortest column, so
 * there are no big holes. Cards are absolutely positioned and move with a transform
 * transition; heights are measured only when the layout changes (props, the masonry's width,
 * or a card's own size), never per frame.
 */
export const Masonry = React.forwardRef<HTMLDivElement, MasonryProps>(
  (
    {
      columns = 3,
      gap = 10,
      breakpoints,
      animate = true,
      stagger = 55,
      rise = 30,
      onLayout,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const box = React.useRef<HTMLDivElement>(null);
    const composed = useComposedRefs(ref, box);
    const placed = React.useRef(new WeakSet<Element>());
    const heights = React.useRef(new WeakMap<Element, number>());
    const timers = React.useRef<number[]>([]);
    const bps = mergeBreakpoints(breakpoints);
    const colsR = resolveResponsive(columns, 3);
    const gapR = resolveResponsive(gap, 10);

    const opts = React.useRef({ colsR, gapR, bps, animate, stagger, rise, onLayout });
    /** The width the current layout was computed for. */
    const laidW = React.useRef(-1);
    React.useLayoutEffect(() => {
      opts.current = { colsR, gapR, bps, animate, stagger, rise, onLayout };
    });

    const layout = React.useCallback(() => {
      const c = box.current;
      if (!c) return;
      const o = opts.current;
      const W = c.clientWidth;
      laidW.current = W;
      const bp = breakpointFor(W, o.bps);
      const cols = Math.max(1, Math.round(o.colsR[bp]));
      const g = Math.max(0, o.gapR[bp]);
      const cw = Math.max(0, (W - g * (cols - 1)) / cols);
      const items = Array.from(c.children).filter((el) =>
        el.classList.contains(ITEM),
      ) as HTMLElement[];
      // 1. widths, 2. one read of every height, 3. positions
      for (const el of items) el.style.width = `${cw}px`;
      const hs = items.map((el) => el.offsetHeight);
      const col = new Array<number>(cols).fill(0);
      const pos = items.map((el, i) => {
        let k = 0;
        for (let j = 1; j < cols; j++) if (col[j]! < col[k]! - 0.5) k = j;
        const x = k * (cw + g);
        const y = col[k]!;
        col[k] = y + hs[i]! + g;
        heights.current.set(el, hs[i]!);
        return { x, y };
      });
      const height = Math.max(0, Math.max(0, ...col) - g);
      c.style.height = `${height}px`;
      const motion = o.animate && !prefersReducedMotion();
      const fresh: HTMLElement[] = [];
      items.forEach((el, i) => {
        const { x, y } = pos[i]!;
        el.dataset.column = String(Math.round(x / Math.max(1, cw + g)));
        if (!placed.current.has(el) && motion) {
          el.style.transition = 'none';
          el.style.transform = `translate(${x}px, ${y + o.rise}px)`;
          el.style.opacity = '0';
          fresh.push(el);
        } else {
          el.style.transform = `translate(${x}px, ${y}px)`;
        }
        el.dataset.x = String(Math.round(x));
        el.dataset.y = String(Math.round(y));
        placed.current.add(el);
      });
      if (fresh.length) {
        void c.offsetWidth; // commit the start state before the transition
        fresh.forEach((el, i) => {
          el.style.transition = '';
          el.style.transitionDelay = `${i * o.stagger}ms`;
          el.style.transform = `translate(${el.dataset.x}px, ${el.dataset.y}px)`;
          el.style.opacity = '';
          timers.current.push(
            window.setTimeout(
              () => {
                el.style.transitionDelay = '';
              },
              700 + i * o.stagger,
            ),
          );
        });
      }
      o.onLayout?.({ columns: cols, height });
    }, []);

    // relayout whenever props or children change
    React.useLayoutEffect(() => {
      layout();
    });

    // …when the masonry's width changes (height changes are ours: ignored, no loop). Compared
    // with the width of the last layout, so a page scrollbar that appears because of our own
    // new height (between the layout effect and this effect) still triggers a relayout.
    React.useEffect(() => {
      const c = box.current;
      if (!c || typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(() => {
        if (c.clientWidth !== laidW.current) layout();
      });
      ro.observe(c);
      return () => ro.disconnect();
    }, [layout]);

    // …and when a card's own height changes (an image loads, text wraps)
    const itemRO = React.useRef<ResizeObserver | null>(null);
    React.useEffect(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver((entries) => {
        const changed = entries.some((e) => {
          const h = (e.target as HTMLElement).offsetHeight;
          return heights.current.get(e.target) !== h;
        });
        if (changed) layout();
      });
      itemRO.current = ro;
      box.current?.querySelectorAll(`:scope > .${ITEM}`).forEach((el) => ro.observe(el));
      return () => {
        ro.disconnect();
        itemRO.current = null;
      };
    }, [layout]);
    React.useEffect(() => {
      const ro = itemRO.current;
      box.current?.querySelectorAll(`:scope > .${ITEM}`).forEach((el) => ro?.observe(el));
    });

    React.useEffect(
      () => () => {
        timers.current.forEach((t) => window.clearTimeout(t));
      },
      [],
    );

    return (
      <div
        ref={composed}
        data-animate={animate ? '' : undefined}
        className={cn('aui-masonry', className)}
        style={style}
        {...props}
      >
        {React.Children.map(children, (child) =>
          child === null || child === undefined || child === false ? null : (
            <div className={ITEM}>{child}</div>
          ),
        )}
      </div>
    );
  },
);
Masonry.displayName = 'Masonry';
