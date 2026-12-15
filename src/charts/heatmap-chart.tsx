/*
 * HeatmapChart: a grid of rounded cells, one per pair of categories, coloured along the
 * paper-to-gold ramp. The colour belongs to the value (see core/ramp.ts): cells are flat
 * colours on a fixed domain. Cells appear in a diagonal sweep (one mask on the cell layer);
 * hover keeps the cell's row and column clear, veils the four corners around them, rings the
 * cell and moves a pointer along the colour legend, all by transforms.
 */
import * as React from 'react';
import { makeFormat, toNumber } from './core/data';
import { ChartContainer, type PlotContext } from './core/frame';
import { HitHover } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { rampAt, rampColor, rampDomain, rampGradient, rampInk } from './core/ramp';
import { Axes, labelWidth } from './core/svg';
import { sameTree, useTween } from './core/tween';
import {
  frameProps,
  textTitle,
  type ChartFrameProps,
  type ChartMargin,
  type Datum,
} from './core/types';

export interface HeatmapChartProps extends ChartFrameProps {
  /** One row per cell. */
  data: readonly Datum[];
  /** Fields holding the column category, the row category and the value. Default `x`, `y`, `value`. */
  x?: string;
  y?: string;
  valueKey?: string;
  /** Order of the columns and rows. Default: as they first appear. */
  xs?: readonly string[];
  ys?: readonly string[];
  /** Name of the value in the tooltip. Default: `valueKey`. */
  valueName?: string;

  /** Values at the two ends of the ramp. Default: 0 to a round number above the largest value. */
  domain?: readonly [number, number];
  /** Own colour stops instead of the paper-to-gold ramp, low to high. */
  colors?: readonly string[];
  /** Corner radius and gap of the cells, px. Default 4 / 3. */
  cellRadius?: number;
  cellGap?: number;
  /** Row height the default `height` is built from, px. Default 30. */
  rowHeight?: number;
  /** Numbers in the cells (where they fit). Default false. */
  valueLabels?: boolean;
  labelFontSize?: number;
  axisFontSize?: number;
  margin?: Partial<ChartMargin>;

  /** Width of the colour legend's bar, px. Default 120. */
  legendWidth?: number;
  /** Length of the diagonal sweep and its delay, ms. Default 950 / 80. */
  sweepMs?: number;
  sweepDelay?: number;
  /** Keep only the hovered row and column clear. Default true. */
  highlight?: boolean;
  /** Up to this many cells every tooltip is rendered once; above, one is filled per cell. Default 60. */
  tooltipPrerenderLimit?: number;
}

interface Grid {
  cols: string[];
  rows: string[];
  /** Row-major values, NaN where there is none. */
  v: number[];
}

/** Sorts the rows into a grid; a repeated pair keeps its last value. */
function toGrid(
  data: readonly Datum[],
  x: string,
  y: string,
  valueKey: string,
  xs?: readonly string[],
  ys?: readonly string[],
): Grid {
  const cols = xs ? [...xs] : [...new Set(data.map((d) => String(d[x] ?? '')))];
  const rows = ys ? [...ys] : [...new Set(data.map((d) => String(d[y] ?? '')))];
  const ci = new Map(cols.map((c, i) => [c, i]));
  const ri = new Map(rows.map((r, i) => [r, i]));
  const v = new Array<number>(cols.length * rows.length).fill(NaN);
  for (const d of data) {
    const c = ci.get(String(d[x] ?? ''));
    const r = ri.get(String(d[y] ?? ''));
    if (c !== undefined && r !== undefined) v[r * cols.length + c] = toNumber(d[valueKey]);
  }
  return { cols, rows, v };
}

/**
 * 热力图. Category × category: rounded cells with small gaps on a paper-to-gold ramp (dark
 * theme: ink to bright gold), a colour legend, optional numbers in the cells, and the hovered
 * row and column kept clear while the rest steps back.
 */
export function HeatmapChart(props: HeatmapChartProps) {
  const {
    data,
    x = 'x',
    y = 'y',
    valueKey = 'value',
    xs,
    ys,
    title,
    legend = true,
    rowHeight = 30,
    legendWidth = 120,
    colors,
  } = props;
  const grid = React.useMemo(
    () => toGrid(data, x, y, valueKey, xs, ys),
    [data, x, y, valueKey, xs, ys],
  );
  const format = React.useMemo(() => makeFormat(props.valueFormat), [props.valueFormat]);
  const d0 = props.domain?.[0];
  const d1 = props.domain?.[1];
  const domain = React.useMemo(
    () => rampDomain(grid.v, d0 !== undefined && d1 !== undefined ? [d0, d1] : undefined),
    [grid, d0, d1],
  );
  const markRef = React.useRef<HTMLSpanElement>(null);
  const table = props.dataTable
    ? {
        caption: textTitle(title) ?? '热力图',
        columns: ['', ...grid.cols],
        rows: grid.rows.map((r, j) => [
          r,
          ...grid.cols.map((_, i) => format(grid.v[j * grid.cols.length + i]!)),
        ]),
      }
    : null;
  return (
    <ChartContainer
      {...frameProps(props)}
      kind="heatmap"
      height={props.height ?? Math.max(120, grid.rows.length * rowHeight + 28)}
      empty={!grid.v.some(Number.isFinite)}
      table={table}
      legendExtra={
        legend ? (
          <span className="aui-chart-legend-extra">
            <span>{format(domain[0])}</span>
            <span
              className="aui-chart-rampbar"
              style={{ width: legendWidth, background: rampGradient(colors) }}
            >
              <span ref={markRef} className="aui-chart-rampmark" />
            </span>
            <span>{format(domain[1])}</span>
          </span>
        ) : null
      }
    >
      {(ctx) => (
        <HeatPlot
          {...props}
          ctx={ctx}
          grid={grid}
          domain={domain}
          format={format}
          markRef={markRef}
        />
      )}
    </ChartContainer>
  );
}

/** One cell; it only re-renders when its colour (a rounded ramp position) changes. */
const Cell = React.memo(function Cell({
  x,
  y,
  w,
  h,
  r,
  fill,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  fill: string;
}) {
  return <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />;
});

const r2 = (v: number) => Math.round(v * 100) / 100;

function HeatPlot({
  ctx,
  grid,
  domain,
  format,
  markRef,
  colors,
  cellRadius = 4,
  cellGap = 3,
  valueLabels = false,
  labelFontSize = 11,
  axisFontSize = 10.5,
  margin,
  valueKey = 'value',
  valueName,
  legendWidth = 120,
  sweepMs = 950,
  sweepDelay = 80,
  highlight = true,
  tooltip = true,
  tooltipPrerenderLimit = 60,
  updateMs = 600,
  ariaLabel,
  title,
  onActiveChange,
}: HeatmapChartProps & {
  ctx: PlotContext;
  grid: Grid;
  domain: [number, number];
  format: (v: number) => string;
  markRef: React.RefObject<HTMLSpanElement | null>;
}) {
  const { width, height, motion } = ctx;
  const { cols, rows, v } = grid;
  const nc = cols.length;
  const nr = rows.length;
  // the ramp position eases, so a cell passes through the colours between old and new
  const target = React.useMemo(
    () => v.map((x) => (Number.isFinite(x) ? rampAt(x, domain) : NaN)),
    [v, domain],
  );
  const shown = useTween(target, updateMs, motion);
  const moving = !sameTree(shown, target);

  const m = {
    top: margin?.top ?? 4,
    right: margin?.right ?? 4,
    bottom: margin?.bottom ?? 22,
    left: margin?.left ?? labelWidth(rows, axisFontSize + 0.5) + 12,
  };
  const pw = Math.max(10, width - m.left - m.right);
  const ph = Math.max(10, height - m.top - m.bottom);
  const plot = { left: m.left, top: m.top, width: pw, height: ph };
  const sw = pw / Math.max(1, nc);
  const sh = ph / Math.max(1, nr);
  const gap = Math.min(cellGap, sw * 0.5, sh * 0.5);
  const cw = sw - gap;
  const ch = sh - gap;
  const every = Math.max(1, Math.ceil((labelWidth(cols, axisFontSize) + 6) / sw));

  const hoverRef = React.useRef<HTMLSpanElement>(null);
  const ringRef = React.useRef<HTMLSpanElement>(null);
  const veilsRef = React.useRef<HTMLSpanElement>(null);
  const now = React.useRef({ nc, nr, sw, sh, plot, target, legendWidth });
  React.useLayoutEffect(() => {
    now.current = { nc, nr, sw, sh, plot, target, legendWidth };
  });
  const hit = React.useCallback((px: number, py: number) => {
    const g = now.current;
    const c = Math.floor((px - g.plot.left) / g.sw);
    const r = Math.floor((py - g.plot.top) / g.sh);
    return c < 0 || r < 0 || c >= g.nc || r >= g.nr ? -1 : r * g.nc + c;
  }, []);
  const anchor = React.useCallback((i: number): [number, number] => {
    const g = now.current;
    return [
      g.plot.left + ((i % g.nc) + 0.5) * g.sw,
      g.plot.top + (Math.floor(i / g.nc) + 0.5) * g.sh,
    ];
  }, []);
  const onStep = React.useCallback((i: number, key: string) => {
    const g = now.current;
    const last = g.nc * g.nr - 1;
    if (i < 0)
      return key.startsWith('Arrow') || key === 'Home' ? 0 : key === 'End' ? last : undefined;
    const c = i % g.nc;
    switch (key) {
      case 'ArrowRight':
        return c < g.nc - 1 ? i + 1 : i;
      case 'ArrowLeft':
        return c > 0 ? i - 1 : i;
      case 'ArrowDown':
        return i + g.nc <= last ? i + g.nc : i;
      case 'ArrowUp':
        return i - g.nc >= 0 ? i - g.nc : i;
      case 'Home':
        return i - c;
      case 'End':
        return i - c + g.nc - 1;
      default:
        return undefined;
    }
  }, []);
  const onActive = React.useCallback(
    (i: number) => {
      const el = hoverRef.current;
      const mark = markRef.current;
      if (i < 0) {
        el?.classList.remove('is-active');
        mark?.classList.remove('is-on');
        return;
      }
      const g = now.current;
      const c = i % g.nc;
      const r = Math.floor(i / g.nc);
      if (ringRef.current)
        ringRef.current.style.transform = `translate3d(${r2(c * g.sw)}px,${r2(r * g.sh)}px,0)`;
      const veils = veilsRef.current?.children;
      if (veils) {
        const x0 = c / g.nc;
        const x1 = 1 - (c + 1) / g.nc;
        const y0 = r / g.nr;
        const y1 = 1 - (r + 1) / g.nr;
        const s = [
          [x0, y0],
          [x1, y0],
          [x0, y1],
          [x1, y1],
        ];
        s.forEach(([a, b], k) => {
          (veils[k] as HTMLElement).style.transform = `scale(${a},${b})`;
        });
      }
      const t = g.target[i]!;
      if (mark) {
        mark.classList.toggle('is-on', Number.isFinite(t));
        if (Number.isFinite(t))
          mark.style.transform = `translate3d(${r2(t * g.legendWidth)}px,0,0)`;
      }
      el?.classList.add('is-active');
    },
    [markRef],
  );

  const name = valueName ?? valueKey;
  const panelFor = React.useCallback(
    (i: number) => {
      const x = v[i]!;
      return (
        <TooltipBody
          title={`${rows[Math.floor(i / nc)] ?? ''} · ${cols[i % nc] ?? ''}`}
          rows={[
            {
              key: 'v',
              name,
              color: Number.isFinite(x)
                ? rampColor(rampAt(x, domain), colors)
                : 'var(--aui-chart-seq-empty)',
              shape: 'block',
              value: Number.isFinite(x) ? format(x) : '无数据',
            },
          ]}
        />
      );
    },
    [v, rows, cols, nc, name, domain, colors, format],
  );
  const panels = React.useMemo(
    () =>
      nc * nr <= tooltipPrerenderLimit
        ? Array.from({ length: nc * nr }, (_, i) => panelFor(i))
        : null,
    [nc, nr, tooltipPrerenderLimit, panelFor],
  );

  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    let hi = -1;
    let lo = -1;
    v.forEach((x, i) => {
      if (!Number.isFinite(x)) return;
      if (hi < 0 || x > v[hi]!) hi = i;
      if (lo < 0 || x < v[lo]!) lo = i;
    });
    const at = (i: number) => `${rows[Math.floor(i / nc)]} ${cols[i % nc]}`;
    return (
      `${textTitle(title) ? `${textTitle(title)}，` : ''}热力图，${nr} 行 ${nc} 列。` +
      `最高 ${format(v[hi] ?? NaN)}（${at(hi)}），最低 ${format(v[lo] ?? NaN)}（${at(lo)}）。`
    );
  }, [ariaLabel, title, v, rows, cols, nc, nr, format]);

  const labelled =
    valueLabels && ch >= labelFontSize + 3
      ? v.map((x) => {
          const s = Number.isFinite(x) ? format(x) : '';
          return labelWidth([s], labelFontSize) <= cw - 4 ? s : '';
        })
      : null;

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <Axes
          width={width}
          height={height}
          plot={plot}
          orientation="x"
          grid={false}
          valueTicks={rows.map((label, i) => ({ pos: (i + 0.5) * sh - gap / 2, label }))}
          catTicks={cols.flatMap((label, i) =>
            i % every ? [] : [{ pos: (i + 0.5) * sw - gap / 2, label }],
          )}
          fontSize={axisFontSize}
          labelGap={5}
        />
        <div
          className="aui-chart-diag aui-chart-anim"
          style={
            {
              left: m.left,
              top: m.top,
              width: pw,
              height: ph,
              '--dur': `${sweepMs}ms`,
              '--delay': `${sweepDelay}ms`,
            } as React.CSSProperties
          }
        >
          <svg width={pw} height={ph}>
            {Array.from({ length: nc * nr }, (_, i) => {
              const t = shown[i] ?? NaN;
              // coarser steps while easing: fewer cells restyle per frame
              const fill = Number.isFinite(target[i]!)
                ? rampColor(moving ? Math.round(t * 60) / 60 : t, colors)
                : 'var(--aui-chart-seq-empty)';
              return (
                <Cell
                  key={i}
                  x={r2((i % nc) * sw)}
                  y={r2(Math.floor(i / nc) * sh)}
                  w={r2(cw)}
                  h={r2(ch)}
                  r={cellRadius}
                  fill={fill}
                />
              );
            })}
            {labelled
              ? labelled.map((s, i) =>
                  s ? (
                    <text
                      key={i}
                      className="aui-chart-celltext"
                      x={r2((i % nc) * sw + cw / 2)}
                      y={r2(Math.floor(i / nc) * sh + ch / 2)}
                      dy="0.35em"
                      textAnchor="middle"
                      fill={colors ? 'var(--aui-chart-ink)' : rampInk(target[i]!)}
                      style={{ fontSize: labelFontSize }}
                    >
                      {s}
                    </text>
                  ) : null,
                )
              : null}
          </svg>
        </div>
      </div>
      <span
        ref={hoverRef}
        className="aui-chart-hover"
        aria-hidden="true"
        style={{ left: m.left, top: m.top, width: pw, height: ph }}
      >
        {highlight ? (
          <span ref={veilsRef}>
            {['0 0', '100% 0', '0 100%', '100% 100%'].map((o) => (
              <span key={o} className="aui-chart-veil" style={{ transformOrigin: o }} />
            ))}
          </span>
        ) : null}
        <span
          ref={ringRef}
          className="aui-chart-cellring"
          style={{ width: r2(cw), height: r2(ch), borderRadius: cellRadius }}
        />
      </span>
      <HitHover
        width={width}
        height={height}
        hit={hit}
        count={nc * nr}
        anchor={anchor}
        panels={panels}
        renderPanel={panelFor}
        onStep={onStep}
        onActive={onActive}
        onActiveChange={onActiveChange}
        tooltip={tooltip}
        label={`${textTitle(title) ?? '热力图'}：用方向键逐格查看数据`}
      />
    </>
  );
}
