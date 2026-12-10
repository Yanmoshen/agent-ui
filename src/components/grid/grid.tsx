import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useFlip } from '../../lib/flip';
import {
  breakpointFor,
  breakpointKeys,
  containerRules,
  defaultBreakpoints,
  mergeBreakpoints,
  resolveResponsive,
  responsiveVars,
  sameBreakpoints,
  useScopeClass,
  type BreakpointKey,
  type Breakpoints,
  type Responsive,
} from '../../lib/responsive';
import { gapValue, type StackGap } from '../stack/stack';

interface GridContextValue {
  /** Columns per breakpoint (null in auto-fit mode). */
  cols: Record<BreakpointKey, number> | null;
}
const GridContext = React.createContext<GridContextValue>({ cols: null });

export interface GridProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Number of equal columns, or one per breakpoint (`{ base: 4, md: 6, lg: 12 }`). Defaults to 12. */
  columns?: Responsive<number>;
  /** Space between cells: a scale token, px, a CSS length, or one per breakpoint. Defaults to `md` (12px). */
  gap?: Responsive<StackGap>;
  /**
   * Auto-fit mode: as many columns as fit, each at least this wide (px or a CSS length).
   * Overrides `columns`.
   */
  minChildWidth?: number | string;
  /** Container widths (px) where `sm`, `md` and `lg` start. Defaults to 480 / 640 / 860. */
  breakpoints?: Partial<Breakpoints>;
  /** Dev aid: draw the columns as gold guides behind the cells. */
  showGuides?: boolean;
  /** Cells glide to their new places when the column count or breakpoint changes. Defaults to true. */
  animate?: boolean;
  /** Called when the container crosses into another breakpoint. */
  onBreakpointChange?: (breakpoint: BreakpointKey) => void;
}

const isItem = (el: Element) => !el.classList.contains('aui-grid-guides');

const GridRoot = React.forwardRef<HTMLDivElement, GridProps>(
  (
    {
      columns = 12,
      gap = 'md',
      minChildWidth,
      breakpoints: bpsProp,
      showGuides = false,
      animate = true,
      onBreakpointChange,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const outer = React.useRef<HTMLDivElement>(null);
    const inner = React.useRef<HTMLDivElement>(null);
    const composed = useComposedRefs(ref, outer);
    const bps = mergeBreakpoints(bpsProp);
    const custom = !sameBreakpoints(bps, defaultBreakpoints);
    const scope = useScopeClass('aui-grid');
    const auto = minChildWidth !== undefined;
    const cols = resolveResponsive(columns, 12);
    const colsKey = auto ? `auto:${minChildWidth}` : breakpointKeys.map((k) => cols[k]).join(',');
    const [bp, setBp] = React.useState<BreakpointKey>('base');
    const bpRef = React.useRef(bp);
    const onBpRef = React.useRef(onBreakpointChange);
    React.useLayoutEffect(() => {
      onBpRef.current = onBreakpointChange;
    });

    const flip = useFlip(inner, [colsKey], {
      enabled: animate,
      observeResize: false,
      getItems: (c) => Array.from(c.children).filter(isItem),
    });

    // Container width → breakpoint. The layout itself switches in CSS (container queries);
    // this only tells the cells to glide and keeps the guides in step.
    const bpsKey = `${bps.sm},${bps.md},${bps.lg}`;
    React.useLayoutEffect(() => {
      const el = outer.current;
      if (!el) return;
      const [sm = 480, md = 640, lg = 860] = bpsKey.split(',').map(Number);
      const check = (width: number, initial: boolean) => {
        const next = breakpointFor(width, { sm, md, lg });
        if (next !== bpRef.current) {
          bpRef.current = next;
          if (!initial) flip.play();
          setBp(next);
          onBpRef.current?.(next);
        } else {
          flip.capture();
        }
      };
      check(el.clientWidth, true);
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver((entries) => {
        const e = entries[entries.length - 1];
        if (!e) return;
        const w = e.contentBoxSize?.[0]?.inlineSize ?? e.contentRect.width;
        check(w, false);
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, [bpsKey, flip]);

    const vars: Record<string, string> = {
      ...responsiveVars('aui-grid-cols', columns, 12),
      ...responsiveVars('aui-grid-gap', gap, 'md' as StackGap, gapValue),
    };
    if (auto)
      vars['--aui-grid-min'] =
        typeof minChildWidth === 'number' ? `${minChildWidth}px` : minChildWidth;

    const ctx = React.useMemo<GridContextValue>(() => {
      if (colsKey.startsWith('auto:')) return { cols: null };
      const [base = 12, sm = base, md = sm, lg = md] = colsKey.split(',').map(Number);
      return { cols: { base, sm, md, lg } };
    }, [colsKey]);

    return (
      <GridContext.Provider value={ctx}>
        <div
          ref={composed}
          className={cn('aui-grid', custom && scope, className)}
          data-breakpoint={bp}
          style={{ ...vars, ...style } as React.CSSProperties}
          {...props}
        >
          {custom ? (
            <style>
              {containerRules(scope, 'aui-grid', bps, [
                { selector: ' > .aui-grid-in', vars: ['aui-grid-cols', 'aui-grid-gap'] },
                {
                  selector: ' > .aui-grid-in > .aui-grid-item',
                  vars: ['aui-gi-start', 'aui-gi-end'],
                },
              ])}
            </style>
          ) : null}
          <div ref={inner} className="aui-grid-in" data-auto={auto ? '' : undefined}>
            {showGuides && !auto ? (
              <div className="aui-grid-guides" aria-hidden="true">
                {Array.from({ length: cols[bp] }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
            ) : null}
            {children}
          </div>
        </div>
      </GridContext.Provider>
    );
  },
);
GridRoot.displayName = 'Grid';

export type GridSpan = number | 'full';

export interface GridItemProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Columns to span, `'full'` for the whole row, or one per breakpoint. Defaults to 1. */
  span?: Responsive<GridSpan>;
  /** Column line to start at (1-based), or one per breakpoint. Defaults to `auto`. */
  start?: Responsive<number | 'auto'>;
}

/** A cell of a `Grid` that spans columns, per breakpoint if you like. */
export const GridItem = React.forwardRef<HTMLDivElement, GridItemProps>(
  ({ span = 1, start = 'auto', className, style, ...props }, ref) => {
    const { cols } = React.useContext(GridContext);
    const spans = resolveResponsive<GridSpan>(span, 1);
    const starts = resolveResponsive<number | 'auto'>(start, 'auto');
    const vars: Record<string, string> = {};
    for (const k of breakpointKeys) {
      const s = spans[k];
      const max = cols ? cols[k] : Infinity;
      if (s === 'full' || s >= max) {
        vars[`--aui-gi-start-${k}`] = '1';
        vars[`--aui-gi-end-${k}`] = '-1';
      } else {
        vars[`--aui-gi-start-${k}`] = String(starts[k]);
        vars[`--aui-gi-end-${k}`] = `span ${Math.max(1, Math.round(s))}`;
      }
    }
    return (
      <div
        ref={ref}
        className={cn('aui-grid-item', className)}
        style={{ ...vars, ...style } as React.CSSProperties}
        {...props}
      />
    );
  },
);
GridItem.displayName = 'GridItem';

/**
 * A CSS grid of equal columns (or auto-fit cells). Breakpoints follow the grid's own width
 * (container queries), so the same grid works in a sidebar and a full page. Cells glide to
 * their new places when the columns change.
 */
export const Grid = Object.assign(GridRoot, { Item: GridItem });
