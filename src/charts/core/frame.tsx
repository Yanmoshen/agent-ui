/*
 * ChartContainer: the card, title, measured plot area, states (loading skeleton, empty,
 * error), legend, accessible summary and hidden data table, and the entrance gate.
 *
 * Size: a ResizeObserver measures the plot area's content box once per resize (no layout
 * reads of its own); a fixed `width` skips it. Entrance: the marks carry CSS animations
 * that stay paused (on their first keyframe) until the chart first scrolls into view; a
 * new `playKey` rewinds those animations in place (no DOM is rebuilt). Reduced motion or `animate={false}`
 * turns the animations off, so the final chart shows at once.
 */
import * as React from 'react';
import { cn } from '../../lib/cn';
import { symbolPath, type PointSymbol } from './svg';
import { seriesColor } from './theme';

/* ---------- measuring ---------- */

/** Width of `ref`'s content box, from a ResizeObserver (or `fixed` when given). */
export function useWidth(ref: React.RefObject<HTMLElement | null>, fixed?: number) {
  const [w, setW] = React.useState(0);
  React.useEffect(() => {
    if (fixed !== undefined) return;
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const e = entries[entries.length - 1];
      if (!e) return;
      const box = e.contentBoxSize?.[0];
      const width = Math.floor(box ? box.inlineSize : e.contentRect.width);
      setW((prev) => (prev === width ? prev : width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, fixed]);
  return fixed ?? w;
}

/* ---------- motion ---------- */

const REDUCED = '(prefers-reduced-motion: reduce)';

export function useReducedMotion() {
  const [reduced, setReduced] = React.useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(REDUCED).matches,
  );
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(REDUCED);
    const on = () => setReduced(mql.matches);
    mql.addEventListener?.('change', on);
    return () => mql.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

export type EnterPhase = 'wait' | 'play' | 'off';

/**
 * The entrance phase: `wait` until the element is first in view, then `play`; `off` with
 * reduced motion or `animate` false. `round` changes with `playKey`, to remount the marks.
 */
export function useEntrance(
  ref: React.RefObject<Element | null>,
  animate: boolean,
  playKey: React.Key | undefined,
) {
  const reduced = useReducedMotion();
  const [seen, setSeen] = React.useState(() => typeof IntersectionObserver === 'undefined');
  const [round, setRound] = React.useState(0);
  const [lastKey, setLastKey] = React.useState(playKey);
  if (playKey !== lastKey) {
    setLastKey(playKey);
    setRound((r) => r + 1);
  }
  React.useEffect(() => {
    if (seen) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setSeen(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  // replay: rewind the marks' entrance animations in place (no new DOM, no new SVG)
  React.useEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (round === 0 || !el || typeof el.getAnimations !== 'function') return;
    for (const a of el.getAnimations({ subtree: true })) {
      const name = (a as Animation & { animationName?: string }).animationName;
      if (!name?.startsWith('aui-chart-') || name === 'aui-chart-shimmer') continue;
      // through idle: setting a finished animation back to 0 directly queues a start and an end
      // event for each mark, hundreds in one frame, and React hears every one of them
      a.cancel();
      a.play();
    }
  }, [round, ref]);
  const phase: EnterPhase = !animate || reduced ? 'off' : seen ? 'play' : 'wait';
  return { phase, round, motion: animate && !reduced };
}

/* ---------- legend ---------- */

export interface LegendItem {
  key: string;
  name: string;
  color: string;
  /** Swatch: a short line (line series) or a small rounded block (bars, areas). */
  shape: 'line' | 'block';
  /** Draw this point symbol instead of the swatch (scatter). */
  symbol?: PointSymbol;
  /** Gold foil symbol. */
  gold?: boolean;
  hidden?: boolean;
}

function LegendMark({ item }: { item: LegendItem }) {
  if (!item.symbol) return <Swatch color={item.color} shape={item.shape} />;
  return (
    <svg
      aria-hidden="true"
      className={cn('aui-chart-symbol', item.gold && 'is-gold')}
      width={12}
      height={12}
      viewBox="-6 -6 12 12"
      style={{ '--c': item.color } as React.CSSProperties}
    >
      <path d={`M0 0${symbolPath(item.symbol, 4.2)}`} />
    </svg>
  );
}

export function Swatch({ color, shape }: { color: string; shape: 'line' | 'block' }) {
  return (
    <span
      aria-hidden="true"
      className={cn('aui-chart-swatch', shape === 'line' && 'is-line')}
      style={{ '--c': color } as React.CSSProperties}
    />
  );
}

export function Legend({
  items,
  onToggle,
  extra,
}: {
  items: readonly LegendItem[];
  /** Without it the entries are plain text (nothing to hide). */
  onToggle?: (key: string) => void;
  /** At the end of the row: a colour bar, bubble sizes. */
  extra?: React.ReactNode;
}) {
  if (!onToggle)
    return (
      <div className="aui-chart-legend" role="group" aria-label="图例">
        {items.map((it) => (
          <span key={it.key} className="aui-chart-legend-item is-static">
            <LegendMark item={it} />
            {it.name}
          </span>
        ))}
        {extra}
      </div>
    );
  return (
    <div className="aui-chart-legend" role="group" aria-label="图例">
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          className="aui-chart-legend-item"
          aria-pressed={!it.hidden}
          data-hidden={it.hidden ? '' : undefined}
          onClick={() => onToggle(it.key)}
          title={it.hidden ? `显示 ${it.name}` : `隐藏 ${it.name}`}
        >
          <LegendMark item={it} />
          {it.name}
        </button>
      ))}
      {extra}
    </div>
  );
}

/* ---------- states ---------- */

export function ChartSkeleton({ height, bars = 9 }: { height: number; bars?: number }) {
  const hs = [0.42, 0.66, 0.52, 0.8, 0.6, 0.9, 0.7, 0.56, 0.84, 0.48, 0.74, 0.62];
  return (
    <div className="aui-chart-skeleton" style={{ height }} role="status" aria-label="图表加载中">
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} style={{ height: `${(hs[i % hs.length] ?? 0.5) * 100}%` }} />
      ))}
    </div>
  );
}

export function ChartMessage({
  height,
  tone,
  children,
  onRetry,
}: {
  height: number;
  tone: 'empty' | 'error';
  children: React.ReactNode;
  onRetry?: () => void;
}) {
  return (
    <div
      className="aui-chart-message"
      data-tone={tone}
      style={{ height }}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <svg aria-hidden="true" viewBox="0 0 40 32" width="40" height="32">
        {tone === 'error' ? (
          <>
            <path
              d="M20 4 37 29H3Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M20 13v8M20 24.5v.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path d="M4 28h32" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <rect x="8" y="17" width="5" height="9" rx="1.5" fill="currentColor" opacity=".35" />
            <rect x="17.5" y="11" width="5" height="15" rx="1.5" fill="currentColor" opacity=".5" />
            <rect x="27" y="20" width="5" height="6" rx="1.5" fill="currentColor" opacity=".35" />
          </>
        )}
      </svg>
      <span>{children}</span>
      {tone === 'error' && onRetry ? (
        <button type="button" className="aui-chart-retry" onClick={onRetry}>
          重试
        </button>
      ) : null}
    </div>
  );
}

/* ---------- data table ---------- */

export function DataTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: readonly string[];
  rows: readonly (readonly string[])[];
}) {
  return (
    <table className="aui-chart-sr">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {columns.map((c, i) => (
            <th key={i} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) =>
              j === 0 ? (
                <th key={j} scope="row">
                  {c}
                </th>
              ) : (
                <td key={j}>{c}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ---------- container ---------- */

export interface ChartContainerProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Optional controls or breadcrumb placed in the card header/top bar. */
  toolbar?: React.ReactNode;
  card?: boolean;
  /** Height of the plot area, or a function of its measured width. */
  height: number | ((width: number) => number);
  width?: number;
  loading?: boolean;
  error?: React.ReactNode;
  onRetry?: () => void;
  empty?: boolean;
  emptyText?: React.ReactNode;
  legend?: readonly LegendItem[] | null;
  onToggleSeries?: (key: string) => void;
  /** At the end of the legend row (a colour bar, bubble sizes). */
  legendExtra?: React.ReactNode;
  /** Visually hidden table (caption, header row, rows of text). */
  table?: {
    caption: string;
    columns: readonly string[];
    rows: readonly (readonly string[])[];
  } | null;
  animate?: boolean;
  playKey?: React.Key;
  className?: string;
  style?: React.CSSProperties;
  /** Chart kind for the root's data attribute (styling hooks, tests). */
  kind: string;
  /** Draws the plot for the measured width. */
  children: (ctx: PlotContext) => React.ReactNode;
}

export interface PlotContext {
  width: number;
  height: number;
  phase: EnterPhase;
  /** Counts entrance replays (the container rewinds the marks' animations itself). */
  round: number;
  /** Motion allowed (tweens on). */
  motion: boolean;
}

/** The chart's card and frame; the chart draws inside `children(ctx)`. */
export function ChartContainer({
  title,
  description,
  toolbar,
  card = true,
  height: heightProp,
  width,
  loading,
  error,
  onRetry,
  empty,
  emptyText = '暂无数据',
  legend,
  onToggleSeries,
  legendExtra,
  table,
  animate = true,
  playKey,
  className,
  style,
  kind,
  children,
}: ChartContainerProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const w = useWidth(bodyRef, width);
  const height = typeof heightProp === 'function' ? Math.round(heightProp(w || 600)) : heightProp;
  const { phase, round, motion } = useEntrance(rootRef, animate, playKey);
  const state = loading ? 'loading' : error ? 'error' : empty ? 'empty' : 'ready';
  return (
    <div
      ref={rootRef}
      className={cn('aui-chart', card && 'aui-chart-card', className)}
      data-chart={kind}
      data-enter={phase}
      data-state={state}
      style={style}
    >
      {title || description || toolbar ? (
        <div className="aui-chart-head">
          {title ? <h3 className="aui-chart-title">{title}</h3> : null}
          {description ? <span className="aui-chart-desc">{description}</span> : null}
          {toolbar ? <div className="aui-chart-toolbar">{toolbar}</div> : null}
        </div>
      ) : null}
      <div ref={bodyRef} className="aui-chart-body" style={{ height, width }}>
        {state === 'loading' ? (
          <ChartSkeleton height={height} />
        ) : state === 'error' ? (
          <ChartMessage height={height} tone="error" onRetry={onRetry}>
            {error}
          </ChartMessage>
        ) : state === 'empty' ? (
          <ChartMessage height={height} tone="empty">
            {emptyText}
          </ChartMessage>
        ) : w > 0 ? (
          children({ width: w, height, phase, round, motion })
        ) : null}
      </div>
      {(legend?.length || legendExtra) && state === 'ready' ? (
        <Legend items={legend ?? []} onToggle={onToggleSeries} extra={legendExtra} />
      ) : null}
      {table && state === 'ready' ? <DataTable {...table} /> : null}
    </div>
  );
}

export { seriesColor };
