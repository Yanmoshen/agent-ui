/*
 * The shared plot behind ScatterChart and BubbleChart: two number axes, one row per point,
 * series from a group field. Up to `popLimit` points are drawn one by one and pop in left to
 * right; above it the points go into a few long paths on their own layers (a 10,000-point
 * cloud is then a dozen DOM nodes), which fade in one after another.
 *
 * Hover finds the nearest point in two dimensions with a quadtree over the pixel positions
 * (one listener, built over the first moves after a change), and moves a dashed cross and a ring
 * by transforms; bubbles dim everything outside the hovered circle. With `brush`, dragging a
 * rectangle zooms both axes to it.
 */
import * as React from 'react';
import { makeFormat, toNumber, useHiddenSeries, useLateProps } from './core/data';
import { tickFormatter } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import { HitHover } from './core/hit-hover';
import { TooltipBody } from './core/hover';
import { bubbleAt, pointIndex, type PointIndex } from './core/nearest';
import { extentOf, linear, valueDomain, valueTicks } from './core/scales';
import { bubbleRadius, linearFit } from './core/stats';
import {
  Axes,
  ChartDefs,
  inkOn,
  labelWidth,
  MarkWriter,
  safeId,
  symbolPath,
  SYMBOLS,
  type PointSymbol,
} from './core/svg';
import { seriesColor } from './core/theme';
import { useTween } from './core/tween';
import {
  frameProps,
  textTitle,
  type ChartFrameProps,
  type ChartMargin,
  type Datum,
  type ValueFormat,
} from './core/types';

export interface PointSeriesSpec {
  /** Value of the group field this series collects. */
  key: string;
  name?: string;
  color?: string;
  /** Default: circle, diamond, triangle, square, cross in turn (bubbles: always circles). */
  symbol?: PointSymbol;
}

export interface PointFamilyProps extends ChartFrameProps {
  /** One row per point. */
  data: readonly Datum[];
  /** Fields holding each point's position. Default `x` and `y`. */
  x?: string;
  y?: string;
  /** Field that sorts the points into series. Default: one series. */
  groupKey?: string;
  /** Names, colours and symbols per group, in legend order. Default: the groups as they come. */
  series?: readonly PointSeriesSpec[];
  /** Field naming a point, for its tooltip (and the label on a bubble). */
  labelKey?: string;

  /** Axis names, on the axes and in the tooltip. Default: the field names. */
  xTitle?: string;
  yTitle?: string;
  /** Draw the axis names. Default true. */
  axisTitles?: boolean;
  /** Format of x values (`valueFormat` is for y). */
  xFormat?: ValueFormat;
  /** Fixed axis ends. Default: round numbers around the data. */
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  /** About how many ticks. Default 5 up the side, one per 90 px along the bottom. */
  tickCount?: number;
  xTickCount?: number;
  margin?: Partial<ChartMargin>;
  grid?: boolean;
  gridDash?: string;
  axisFontSize?: number;

  /** Opacity of the points. Default 0.9 (clouds above `popLimit` 0.55, bubbles 0.86). */
  pointOpacity?: number;
  /** Paper-coloured rim that keeps overlapping points apart, px. Default 1 (bubbles 1.5). */
  rimWidth?: number;
  /** Gold foil for the first series. Default true. */
  foil?: boolean;
  /** Soft light under the gold points (bubbles: a soft shadow). Default true. */
  glow?: boolean;
  glowOpacity?: number;
  glowBlur?: number;

  /** Up to this many points each pops in on its own; above, they fade in as a cloud. Default 250. */
  popLimit?: number;
  /** Pop length, first delay, and the time from the first to the last point, ms. Default 460 / 120 / 620. */
  popMs?: number;
  popDelay?: number;
  popSpread?: number;
  /** Peak of the pop before it settles (1 = none). Default 1.22 (bubbles 1.08). */
  overshoot?: number;

  /** Dashed cross through the hovered point. Default true. */
  crosshair?: boolean;
  /** How far from a point the pointer still finds it, px. Default 36 (bubbles 8). */
  hoverRadius?: number;
  /** Up to this many points every tooltip is rendered once; above, one is filled per point. Default 60. */
  tooltipPrerenderLimit?: number;
}

export interface TrendProps {
  /** Least-squares line: one per series (true or `each`) or one through all points (`all`). Default false. */
  trend?: boolean | 'each' | 'all';
  trendWidth?: number;
  trendDash?: string;
  /** R² at the end of each line. Default true. */
  trendLabel?: boolean;
  /** Draw-in length, ms. Default 900. */
  trendMs?: number;
}

export interface BrushProps {
  /** Drag a rectangle to zoom into it; a button zooms back out. Default false. */
  brush?: boolean;
  /** Text of the button. Default 还原. */
  resetText?: string;
  /** Called with the zoomed x and y ranges, or null when zoomed out. */
  onZoomChange?: (
    zoom: { x: readonly [number, number]; y: readonly [number, number] } | null,
  ) => void;
}

export interface SizeProps {
  /** Field holding each bubble's size value. Default `size`. */
  size?: string;
  /** Its name and format in the tooltip. Default: the field name; `valueFormat`'s plain digits. */
  sizeTitle?: string;
  sizeFormat?: ValueFormat;
  /** Radius of the largest bubble (others by the square root of their value), px. Default 34. */
  maxRadius?: number;
  /** Smallest radius drawn, px. Default 4. */
  minRadius?: number;
  /** Value the largest radius stands for. Default: the largest in the data. */
  sizeMax?: number;
  /** Names on the bubbles they fit in. Default true. */
  labels?: boolean;
  /** The size value under the name, where there is room. Default true. */
  sizeLabels?: boolean;
  labelFontSize?: number;
  /** Two sample bubbles with their values in the legend row. Default true. */
  sizeLegend?: boolean;
  /** Dim everything outside the hovered bubble. Default true. */
  dim?: boolean;
}

type Mode = 'scatter' | 'bubble';
type FamilyProps = PointFamilyProps &
  TrendProps &
  BrushProps &
  SizeProps & { mode: Mode; pointRadius?: number };

interface PointSeries {
  key: string;
  name: string;
  color: string;
  symbol: PointSymbol;
}

interface Model {
  n: number;
  xs: number[];
  ys: number[];
  zs: number[];
  /** Series of each point, -1 for a group that is not listed. */
  gs: number[];
  series: PointSeries[];
}

function prepareModel(p: FamilyProps): Model {
  const { data, x = 'x', y = 'y', size = 'size', groupKey, mode } = p;
  const at = new Map<string, number>();
  const specs: PointSeriesSpec[] = [];
  const add = (s: PointSeriesSpec) => {
    at.set(s.key, specs.length);
    specs.push(s);
  };
  p.series?.forEach(add);
  const gs = data.map((d) => {
    if (!groupKey) return 0;
    const g = String(d[groupKey] ?? '');
    if (!at.has(g) && !p.series) add({ key: g });
    return at.get(g) ?? -1;
  });
  if (!specs.length) add({ key: 'all', name: p.yTitle ?? y });
  return {
    n: data.length,
    xs: data.map((d) => toNumber(d[x])),
    ys: data.map((d) => toNumber(d[y])),
    zs: mode === 'bubble' ? data.map((d) => toNumber(d[size])) : [],
    gs,
    series: specs.map((s, i) => ({
      key: s.key,
      name: s.name ?? s.key,
      color: s.color ?? seriesColor(i),
      symbol: mode === 'bubble' ? 'circle' : (s.symbol ?? SYMBOLS[i % SYMBOLS.length]!),
    })),
  };
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const KIND = { scatter: '散点图', bubble: '气泡图' } as const;
/** Rank of each value in ascending order (clouds fade in by layer and need none). */
function rankOf(xs: readonly number[], cloud: boolean): number[] {
  const out = new Array<number>(xs.length).fill(0);
  if (cloud) return out;
  xs.map((_, i) => i)
    .sort((a, b) => xs[a]! - xs[b]!)
    .forEach((i, r) => (out[i] = r));
  return out;
}
/** Default of `popLimit`. */
const POP_LIMIT = 250;
/** Layers a cloud fades in with. */
const WAVES = 10;

export function PointFamily(latest: FamilyProps) {
  const props = useLateProps(latest, latest.data.length > (latest.popLimit ?? POP_LIMIT));
  const { data, x = 'x', y = 'y', size = 'size', mode, legend, title, labelKey } = props;
  const { groupKey, series, yTitle } = props;
  const model = React.useMemo(
    () => prepareModel({ data, x, y, size, groupKey, series, yTitle, mode }),
    [data, x, y, size, groupKey, series, yTitle, mode],
  );
  const keys = React.useMemo(() => model.series.map((s) => s.key), [model]);
  const [hidden, toggle] = useHiddenSeries(keys);
  const fx = React.useMemo(() => makeFormat(props.xFormat), [props.xFormat]);
  const fy = React.useMemo(() => makeFormat(props.valueFormat), [props.valueFormat]);
  const fz = React.useMemo(() => makeFormat(props.sizeFormat), [props.sizeFormat]);
  const names = {
    x: props.xTitle ?? x,
    y: props.yTitle ?? y,
    z: props.sizeTitle ?? size,
  };
  const items: LegendItem[] | null =
    (legend ?? model.series.length > 1)
      ? model.series.map((s, i) => ({
          key: s.key,
          name: s.name,
          color: s.color,
          shape: 'block',
          symbol: s.symbol,
          gold: i === 0 && props.foil !== false,
          hidden: hidden.has(s.key),
        }))
      : null;
  const zMax = props.sizeMax ?? extentOf([model.zs])[1];
  const maxRadius = props.maxRadius ?? 34;
  const extra =
    mode === 'bubble' && (props.sizeLegend ?? true) && zMax > 0 ? (
      <SizeLegend
        title={names.z}
        items={[0.25, 1].map((f) => ({ r: maxRadius * Math.sqrt(f), label: fz(zMax * f) }))}
      />
    ) : null;
  const table = props.dataTable
    ? {
        caption: textTitle(title) ?? KIND[mode],
        columns: ['', names.x, names.y, ...(mode === 'bubble' ? [names.z] : [])],
        rows: data.map((d, i) => [
          labelKey
            ? String(d[labelKey] ?? '')
            : (model.series[model.gs[i]!]?.name ?? String(i + 1)),
          fx(model.xs[i]!),
          fy(model.ys[i]!),
          ...(mode === 'bubble' ? [fz(model.zs[i]!)] : []),
        ]),
      }
    : null;
  return (
    <ChartContainer
      {...frameProps(props)}
      kind={mode}
      height={props.height ?? (mode === 'bubble' ? 320 : 280)}
      empty={!model.xs.some((v, i) => Number.isFinite(v) && Number.isFinite(model.ys[i]!))}
      legend={items}
      onToggleSeries={toggle}
      legendExtra={extra}
      table={table}
    >
      {(ctx) => (
        <PointPlot
          {...props}
          ctx={ctx}
          model={model}
          hidden={hidden}
          names={names}
          fx={fx}
          fy={fy}
          fz={fz}
          zMax={zMax}
        />
      )}
    </ChartContainer>
  );
}

/** Nested sample bubbles with their values. */
function SizeLegend({
  title,
  items,
}: {
  title: string;
  items: readonly { r: number; label: string }[];
}) {
  // drawn at a third of the size, so the row stays one line high
  const k = 1 / 3;
  return (
    <span className="aui-chart-legend-extra">
      <span>{title}</span>
      {items.map((it, i) => {
        const d = Math.max(4, 2 * it.r * k);
        return (
          <span key={i} className="aui-chart-sizekey">
            <i style={{ width: d, height: d }} />
            {it.label}
          </span>
        );
      })}
    </span>
  );
}

const Dot = React.memo(function Dot({
  d,
  fill,
  i,
  rim,
}: {
  d: string;
  fill: string;
  i: number;
  rim: number;
}) {
  return (
    <path
      className="aui-chart-dot aui-chart-anim"
      d={d}
      fill={fill}
      strokeWidth={rim}
      style={{ '--i': i } as React.CSSProperties}
    />
  );
});

/**
 * The points above `popLimit`: WAVES layers, each taking every tenth point, so overlapping
 * points fall in different layers and their opacity adds up (the dense parts read darker).
 * The path data goes straight to the DOM. While the points move, half of the layers are
 * redrawn per frame, the ones waiting longest first, and the rest catch up when they stop:
 * 10,000 points then keep moving on a slow machine without a long task.
 */
const Cloud = React.memo(function Cloud({
  pos,
  gs,
  off,
  series,
  pointRadius,
  opacity,
  width,
  height,
  popMs,
  popDelay,
  popSpread,
}: {
  pos: { X: readonly number[]; Y: readonly number[] };
  gs: readonly number[];
  off: readonly boolean[];
  series: readonly PointSeries[];
  pointRadius: number;
  opacity: number;
  width: number;
  height: number;
  popMs: number;
  popDelay: number;
  popSpread: number;
}) {
  const rootRef = React.useRef<HTMLSpanElement>(null);
  /** Layers behind the latest positions, longest waiting first; null before the first draw. */
  const stale = React.useRef<number[] | null>(null);
  React.useLayoutEffect(() => {
    const layers = rootRef.current?.children;
    if (!layers) return;
    const all = Array.from({ length: WAVES }, (_, w) => w);
    const { X, Y } = pos;
    const draw = (waves: readonly number[]) => {
      for (const w of waves) {
        // whole tenths of a pixel, scaled back by the group: short, fast to build and parse
        const paths = series.map(
          (s) =>
            new MarkWriter(s.symbol === 'circle' ? 'h1' : symbolPath(s.symbol, pointRadius * 10)),
        );
        for (let i = w; i < X.length; i += WAVES) {
          const g = gs[i]!;
          if (g < 0 || off[g] || !Number.isFinite(X[i]!) || !Number.isFinite(Y[i]!)) continue;
          paths[g]!.add(X[i]! * 10, Y[i]! * 10);
        }
        layers[w]
          ?.querySelectorAll('path')
          .forEach((el) => el.setAttribute('d', String(paths[Number(el.dataset.g)] ?? '')));
      }
    };
    const was = stale.current;
    const queue = was ? [...was, ...all.filter((w) => !was.includes(w))] : all;
    draw(was ? queue.splice(0, WAVES / 2) : queue.splice(0));
    stale.current = queue;
    if (!queue.length) return;
    // no newer positions within a few frames: the points have stopped, draw the rest
    const timer = setTimeout(() => draw(queue.splice(0)), 40);
    return () => clearTimeout(timer);
  }, [pos, gs, off, series, pointRadius]);
  return (
    <span ref={rootRef} style={{ display: 'contents' }}>
      {Array.from({ length: WAVES }, (_, j) => (
        <svg
          key={j}
          className="aui-chart-marks aui-chart-puff aui-chart-anim"
          width={width}
          height={height}
          style={
            {
              '--dur': `${popMs}ms`,
              '--delay': `${popDelay + (j * popSpread) / WAVES}ms`,
            } as React.CSSProperties
          }
        >
          {/* the first series last, on top */}
          <g transform="scale(.1)">
            {series
              .map((s, g) =>
                s.symbol === 'circle' ? (
                  <path
                    key={g}
                    data-g={g}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={pointRadius * 20}
                    strokeLinecap="round"
                    opacity={opacity}
                  />
                ) : (
                  <path key={g} data-g={g} fill={s.color} opacity={opacity} />
                ),
              )
              .reverse()}
          </g>
        </svg>
      ))}
    </span>
  );
});

function PointPlot(
  props: FamilyProps & {
    ctx: PlotContext;
    model: Model;
    hidden: ReadonlySet<string>;
    names: { x: string; y: string; z: string };
    fx: (v: number) => string;
    fy: (v: number) => string;
    fz: (v: number) => string;
    zMax: number;
  },
) {
  const { ctx, model, hidden, names, fx, fy, fz, zMax, mode, data, labelKey } = props;
  const bubble = mode === 'bubble';
  const {
    axisTitles = true,
    xMin,
    xMax,
    yMin,
    yMax,
    tickCount = 5,
    margin,
    grid = true,
    gridDash = '2 4',
    axisFontSize = 10.5,
    pointRadius = 4.6,
    foil = true,
    glow = true,
    glowOpacity = bubble ? 0.2 : 0.4,
    glowBlur = bubble ? 4 : 3,
    popLimit = POP_LIMIT,
    popMs = 460,
    popDelay = 120,
    popSpread = 620,
    overshoot = bubble ? 1.08 : 1.22,
    crosshair = true,
    hoverRadius = bubble ? 8 : 36,
    tooltipPrerenderLimit = 60,
    trend = false,
    trendWidth = 1.8,
    trendDash = '6 5',
    trendLabel = true,
    trendMs = 900,
    brush = false,
    resetText = '还原',
    onZoomChange,
    maxRadius = 34,
    minRadius = 4,
    labels = true,
    sizeLabels = true,
    labelFontSize = 11.5,
    dim = true,
    tooltip = true,
    updateMs = 600,
    onActiveChange,
  } = props;
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const { series, n, xs, ys, zs, gs } = model;
  const cloud = n > popLimit;
  const opacity = props.pointOpacity ?? (cloud ? 0.55 : bubble ? 0.86 : 0.9);
  const rim = props.rimWidth ?? (bubble ? 1.5 : 1);
  const [zoom, setZoom] = React.useState<{ x: [number, number]; y: [number, number] } | null>(null);
  const off = React.useMemo(() => series.map((s) => hidden.has(s.key)), [series, hidden]);

  // ---- target state (data space), eased on change ----
  const trendMode = trend === true ? 'each' : trend;
  const fits = React.useMemo(() => {
    if (!trendMode || bubble) return [];
    const pick = (keep: (g: number) => boolean) => {
      const fit = linearFit(
        xs.map((v, i) => (keep(gs[i]!) ? v : NaN)),
        ys,
      );
      return fit;
    };
    return trendMode === 'all'
      ? [{ k: -1, fit: pick((g) => g >= 0 && !off[g]) }]
      : series.map((_, k) => ({ k, fit: pick((g) => g === k) }));
  }, [trendMode, bubble, xs, ys, gs, off, series]);

  const target = React.useMemo(() => {
    const w = off.map((o) => (o ? 0 : 1));
    let dx: [number, number];
    let dy: [number, number];
    if (zoom) {
      dx = zoom.x;
      dy = zoom.y;
    } else {
      const seen = (vs: readonly number[]) => vs.filter((_, i) => gs[i]! >= 0 && !off[gs[i]!]);
      const fit = (vs: readonly number[], px: number, count: number, lo?: number, hi?: number) => {
        let rows: readonly number[] = seen(vs);
        if (bubble && rows.length) {
          // room for whole bubbles at the edges
          const [a, b] = extentOf([rows]);
          const f = Math.min(0.3, maxRadius / Math.max(80, px));
          const pad = ((b - a || Math.abs(a) || 1) * f) / (1 - 2 * f);
          rows = [a >= 0 ? Math.max(0, a - pad) : a - pad, b + pad];
        }
        return valueDomain([rows], { includeZero: false, tickCount: count, min: lo, max: hi });
      };
      dx = fit(xs, width - 60, 6, xMin, xMax);
      dy = fit(ys, height - 50, tickCount, yMin, yMax);
    }
    return {
      x: xs,
      y: ys,
      r: bubble ? zs.map((v) => bubbleRadius(v, zMax, maxRadius, minRadius)) : [],
      w,
      dx,
      dy,
      t: fits.map(({ fit }) =>
        fit
          ? [
              fit.from,
              fit.slope * fit.from + fit.intercept,
              fit.to,
              fit.slope * fit.to + fit.intercept,
            ]
          : [NaN, NaN, NaN, NaN],
      ),
    };
  }, [
    off,
    zoom,
    xs,
    ys,
    zs,
    gs,
    bubble,
    zMax,
    maxRadius,
    minRadius,
    width,
    height,
    tickCount,
    xMin,
    xMax,
    yMin,
    yMax,
    fits,
  ]);
  const shown = useTween(target, updateMs, motion);

  // ---- layout ----
  const xCount = props.xTickCount ?? Math.max(3, Math.min(8, Math.round((width - 60) / 90)));
  const yTicks = React.useMemo(() => valueTicks(target.dy, tickCount), [target.dy, tickCount]);
  const xTicks = React.useMemo(() => valueTicks(target.dx, xCount), [target.dx, xCount]);
  const yFmt =
    typeof props.valueFormat === 'function'
      ? props.valueFormat
      : tickFormatter(yTicks, props.valueFormat);
  const xFmt =
    typeof props.xFormat === 'function' ? props.xFormat : tickFormatter(xTicks, props.xFormat);
  const yLabels = yTicks.map(yFmt);
  const m = {
    top: margin?.top ?? (axisTitles ? axisFontSize + 12 : 12),
    right: margin?.right ?? 16,
    bottom: margin?.bottom ?? (axisTitles ? 30 + axisFontSize : 26),
    left: margin?.left ?? Math.max(24, labelWidth(yLabels, axisFontSize) + 10),
  };
  const pl = m.left;
  const pt = m.top;
  const pw = Math.max(10, width - m.left - m.right);
  const ph = Math.max(10, height - m.top - m.bottom);
  const plot = { left: pl, top: pt, width: pw, height: ph };
  const [dx0, dx1] = shown.dx as [number, number];
  const [dy0, dy1] = shown.dy as [number, number];

  /** Points on screen, surface space (NaN: hidden, missing or outside the zoom). */
  const pos = React.useMemo(() => {
    const sx = linear([dx0, dx1], [pl, pl + pw]);
    const sy = linear([dy0, dy1], [pt + ph, pt]);
    const X = new Array<number>(n);
    const Y = new Array<number>(n);
    const e = 1;
    for (let i = 0; i < n; i++) {
      const px = sx(shown.x[i] ?? NaN);
      const py = sy(shown.y[i] ?? NaN);
      const inside = px >= pl - e && px <= pl + pw + e && py >= pt - e && py <= pt + ph + e;
      X[i] = inside ? px : NaN;
      Y[i] = py;
    }
    return { X, Y };
  }, [shown.x, shown.y, dx0, dx1, dy0, dy1, pl, pt, pw, ph, n]);

  // ---- hover ----
  const hoverRef = React.useRef<HTMLSpanElement>(null);
  const vRef = React.useRef<HTMLSpanElement>(null);
  const hRef = React.useRef<HTMLSpanElement>(null);
  const ringRef = React.useRef<HTMLSpanElement>(null);
  const holesRef = React.useRef<HTMLSpanElement>(null);
  const brushRef = React.useRef<HTMLSpanElement>(null);
  const activeRef = React.useRef(-1);
  const radii = shown.r;
  // hidden series cannot be hovered while (or after) they shrink away
  const hitRadii = radii.map((v, i) => (gs[i]! < 0 || off[gs[i]!] ? 0 : v));
  const now = React.useRef({ pos, hitRadii, plot, target, off, model, hoverRadius });
  React.useLayoutEffect(() => {
    now.current = { pos, hitRadii, plot, target, off, model, hoverRadius };
  });
  /** The quadtree over the final positions, rebuilt over the first moves after they change. */
  const tree = React.useRef<{ of: unknown; w: number; h: number; index: PointIndex } | null>(null);
  const hit = React.useCallback(
    (x: number, y: number) => {
      const c = now.current;
      const p = c.plot;
      if (bubble) return bubbleAt(x, y, c.pos.X, c.pos.Y, c.hitRadii, c.hoverRadius);
      let t = tree.current;
      if (!t || t.of !== c.target || t.w !== p.width || t.h !== p.height) {
        const sx = linear(c.target.dx, [0, p.width]);
        const sy = linear(c.target.dy, [p.height, 0]);
        const X = c.target.x.map(sx);
        const Y = c.target.y.map(sy);
        const index = pointIndex(X, Y, (i) => {
          const g = c.model.gs[i]!;
          return (
            g < 0 ||
            !!c.off[g] ||
            X[i]! < -1 ||
            X[i]! > p.width + 1 ||
            Y[i]! < -1 ||
            Y[i]! > p.height + 1
          );
        });
        t = tree.current = { of: c.target, w: p.width, h: p.height, index };
      }
      return t.index.find(x - p.left, y - p.top, c.hoverRadius);
    },
    [bubble],
  );
  const anchor = React.useCallback((i: number): [number, number] => {
    const { X, Y } = now.current.pos;
    return [Number.isFinite(X[i]!) ? X[i]! : 0, Y[i] ?? 0];
  }, []);
  const mark = React.useCallback((i: number) => {
    const el = hoverRef.current;
    if (!el) return;
    const c = now.current;
    const x = (c.pos.X[i] ?? NaN) - c.plot.left;
    const y = (c.pos.Y[i] ?? NaN) - c.plot.top;
    if (i < 0 || !Number.isFinite(x) || !Number.isFinite(y)) {
      el.classList.remove('is-active');
      return;
    }
    if (vRef.current) vRef.current.style.transform = `translate3d(${r1(x)}px,0,0)`;
    if (hRef.current) hRef.current.style.transform = `translate3d(0,${r1(y)}px,0)`;
    if (ringRef.current) {
      ringRef.current.style.transform = `translate3d(${r1(x)}px,${r1(y)}px,0)`;
      ringRef.current.style.setProperty('--c', c.model.series[c.model.gs[i]!]?.color ?? '');
    }
    el.classList.add('is-active');
  }, []);
  const onActive = React.useCallback(
    (i: number, prev: number) => {
      activeRef.current = i;
      const holes = holesRef.current?.children;
      if (holes) {
        // the last hole stays while the dimming fades out
        if (i >= 0 && prev >= 0) holes[prev]?.classList.remove('is-on');
        if (i >= 0) {
          for (const h of holesRef.current!.querySelectorAll('.is-on')) h.classList.remove('is-on');
          holes[i]?.classList.add('is-on');
        }
      }
      mark(i);
    },
    [mark],
  );
  // a visible ring follows the points while data or zoom ease
  React.useLayoutEffect(() => {
    if (activeRef.current >= 0) mark(activeRef.current);
  });

  /** Arrow keys walk the visible points from left to right. */
  const order = React.useRef<{ of: unknown; ids: number[]; rank: Map<number, number> } | null>(
    null,
  );
  const onStep = React.useCallback((i: number, key: string) => {
    const c = now.current;
    let o = order.current;
    if (!o || o.of !== c.target) {
      const ids: number[] = [];
      c.pos.X.forEach((v, j) => {
        const g = c.model.gs[j]!;
        if (Number.isFinite(v) && Number.isFinite(c.pos.Y[j]!) && g >= 0 && !c.off[g]) ids.push(j);
      });
      ids.sort((a, b) => c.pos.X[a]! - c.pos.X[b]! || a - b);
      o = order.current = { of: c.target, ids, rank: new Map(ids.map((j, r) => [j, r])) };
    }
    const last = o.ids.length - 1;
    if (last < 0) return undefined;
    const r = o.rank.get(i) ?? -1;
    const jump = Math.ceil(o.ids.length / 10);
    switch (key) {
      case 'ArrowRight':
      case 'ArrowDown':
        return o.ids[Math.min(last, r + 1)];
      case 'ArrowLeft':
      case 'ArrowUp':
        return o.ids[r < 0 ? last : Math.max(0, r - 1)];
      case 'Home':
        return o.ids[0];
      case 'End':
        return o.ids[last];
      case 'PageDown':
        return o.ids[Math.min(last, Math.max(0, r) + jump)];
      case 'PageUp':
        return o.ids[Math.max(0, r - jump)];
      default:
        return undefined;
    }
  }, []);
  const enabled = React.useCallback((i: number) => gs[i]! >= 0 && !off[gs[i]!], [gs, off]);

  // ---- brush ----
  const zoomTo = React.useCallback(
    (z: { x: [number, number]; y: [number, number] } | null) => {
      setZoom(z);
      onZoomChange?.(z);
    },
    [onZoomChange],
  );
  const onDrag = React.useCallback(
    (
      phase: 'move' | 'end' | 'cancel',
      from: readonly [number, number],
      to: readonly [number, number],
    ) => {
      const el = brushRef.current;
      const c = now.current;
      const p = c.plot;
      const cx = (v: number) => Math.max(0, Math.min(p.width, v - p.left));
      const cy = (v: number) => Math.max(0, Math.min(p.height, v - p.top));
      const [x0, x1] = [cx(Math.min(from[0], to[0])), cx(Math.max(from[0], to[0]))];
      const [y0, y1] = [cy(Math.min(from[1], to[1])), cy(Math.max(from[1], to[1]))];
      if (el) {
        el.style.visibility = phase === 'move' ? 'visible' : 'hidden';
        el.style.transform = `translate3d(${p.left + x0}px,${p.top + y0}px,0)`;
        el.style.width = `${x1 - x0}px`;
        el.style.height = `${y1 - y0}px`;
      }
      if (phase !== 'end' || x1 - x0 < 6 || y1 - y0 < 6) return;
      const ix = linear([0, p.width], c.target.dx);
      const iy = linear([p.height, 0], c.target.dy);
      zoomTo({ x: [ix(x0), ix(x1)], y: [iy(y1), iy(y0)] });
    },
    [zoomTo],
  );

  // ---- tooltip ----
  const panelFor = React.useCallback(
    (i: number) => {
      const s = series[gs[i]!];
      const label = labelKey ? String(data[i]?.[labelKey] ?? '') : '';
      const rows = [
        { key: 'x', name: names.x, value: fx(xs[i]!) },
        { key: 'y', name: names.y, value: fy(ys[i]!) },
        ...(bubble ? [{ key: 'z', name: names.z, value: fz(zs[i]!) }] : []),
      ];
      return (
        <TooltipBody
          title={
            <>
              <span
                className="aui-chart-swatch is-dot"
                style={{ '--c': s?.color } as React.CSSProperties}
              />
              {label && series.length > 1 ? `${label} · ${s?.name ?? ''}` : label || s?.name}
            </>
          }
          rows={rows}
        />
      );
    },
    // `names` is rebuilt each render from these

    [series, gs, data, labelKey, xs, ys, zs, fx, fy, fz, bubble, names.x, names.y, names.z],
  );
  const panels = React.useMemo(
    () => (n <= tooltipPrerenderLimit ? Array.from({ length: n }, (_, i) => panelFor(i)) : null),
    [n, tooltipPrerenderLimit, panelFor],
  );

  const summary = React.useMemo(() => {
    if (props.ariaLabel) return props.ariaLabel;
    const [a, b] = extentOf([xs]);
    const [c, d] = extentOf([ys]);
    const fit = linearFit(xs, ys);
    const head = `${textTitle(props.title) ? `${textTitle(props.title)}，` : ''}${KIND[mode]}`;
    const corr = fit ? `；相关系数 ${(Math.sign(fit.slope) * Math.sqrt(fit.r2)).toFixed(2)}` : '';
    return (
      `${head}，${series.length > 1 ? `${series.map((s) => s.name).join('、')}，` : ''}共 ${n} 个点。` +
      `${names.x} ${fx(a)} 至 ${fx(b)}，${names.y} ${fy(c)} 至 ${fy(d)}${corr}。`
    );
  }, [props.ariaLabel, props.title, xs, ys, mode, series, n, names.x, names.y, fx, fy]);

  // ---- drawing ----
  // Place of each point in the entrance, 0 … n-1 from left to right. Kept through data updates
  // and taken anew for the next entrance: a new delay on every finished animation would cost
  // a long style recalc each time the data changes, for nothing to be seen.
  const entrance = `${props.playKey ?? ''}|${n}|${cloud}`;
  const [ranked, setRanked] = React.useState(() => ({ entrance, ranks: rankOf(xs, cloud) }));
  if (ranked.entrance !== entrance) setRanked({ entrance, ranks: rankOf(xs, cloud) });
  const ranks = ranked.ranks;
  const gold = (k: number) => k === 0 && foil;
  const fillOf = (k: number) =>
    gold(k) || bubble ? `url(#${id}-orb-${k})` : (series[k]?.color ?? 'none');
  // gold last, on top; bubbles largest first whatever their series
  const drawOrder = React.useMemo(() => {
    if (cloud) return [];
    const ids = xs.map((_, i) => i).filter((i) => gs[i]! >= 0);
    return bubble
      ? ids.sort((a, b) => (target.r[b] ?? 0) - (target.r[a] ?? 0))
      : ids.sort((a, b) => gs[b]! - gs[a]! || a - b);
  }, [xs, gs, bubble, cloud, target.r]);
  const symbols = React.useMemo(
    () => series.map((s) => `M0 0${symbolPath(s.symbol, pointRadius)}`),
    [series, pointRadius],
  );

  const glowPath =
    glow && !cloud
      ? drawOrder
          .filter((i) => (bubble || gs[i] === 0) && Number.isFinite(pos.X[i]!))
          .map((i) => {
            const w = shown.w[gs[i]!] ?? 1;
            const r = (bubble ? (radii[i] ?? 0) : pointRadius * 1.15) * w;
            return r > 0.3 && Number.isFinite(pos.Y[i]!)
              ? `M${r1(pos.X[i]!)} ${r1(pos.Y[i]! + (bubble ? 4 : 1.5))}${symbolPath('circle', r)}`
              : '';
          })
          .join('')
      : '';
  const sx = linear([dx0, dx1], [pl, pl + pw]);
  const sy = linear([dy0, dy1], [pt + ph, pt]);
  const popStyle = {
    '--dur': `${popMs}ms`,
    '--delay': `${popDelay}ms`,
    '--stagger': `${(popSpread / Math.max(1, n - 1)).toFixed(2)}ms`,
    '--over': overshoot,
  } as React.CSSProperties;
  const settled = popDelay + popSpread + popMs;

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <Axes
          width={width}
          height={height}
          plot={plot}
          orientation="x"
          valueTicks={yTicks.map((t, i) => ({
            pos: linear(target.dy, [ph, 0])(t),
            label: yLabels[i]!,
          }))}
          catTicks={xTicks.map((t) => ({ pos: linear(target.dx, [0, pw])(t), label: xFmt(t) }))}
          baseline={ph}
          grid={grid}
          catGrid={grid}
          gridDash={gridDash}
          fontSize={axisFontSize}
          leftTitle={axisTitles ? names.y : undefined}
          bottomTitle={axisTitles ? names.x : undefined}
        >
          <ChartDefs
            id={id}
            width={width}
            height={height}
            glowBlur={glowBlur}
            orbs={series.map((s, k) => (gold(k) ? 'foil' : s.color))}
          />
        </Axes>
        {cloud ? (
          <Cloud
            pos={pos}
            gs={gs}
            off={off}
            series={series}
            pointRadius={pointRadius}
            opacity={opacity}
            width={width}
            height={height}
            popMs={popMs}
            popDelay={popDelay}
            popSpread={popSpread}
          />
        ) : null}
        {cloud ? null : (
          <svg className="aui-chart-marks" width={width} height={height} style={popStyle}>
            {glowPath ? (
              <path
                className="aui-chart-lfade aui-chart-anim"
                d={glowPath}
                fill={bubble ? 'var(--aui-chart-drop)' : 'var(--aui-chart-foil-1)'}
                opacity={glowOpacity}
                filter={`url(#${id}-glow)`}
                style={{ '--after': `${settled}ms` } as React.CSSProperties}
              />
            ) : null}
            <g className="aui-chart-dots" opacity={bubble ? undefined : opacity}>
              {drawOrder.map((i) => {
                const px = pos.X[i]!;
                const py = pos.Y[i]!;
                if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
                const k = gs[i]!;
                const w = shown.w[k] ?? 1;
                if (w < 0.01) return null;
                const at = `translate(${r1(px)} ${r1(py)})${w < 1 ? ` scale(${w.toFixed(3)})` : ''}`;
                if (!bubble)
                  return (
                    <g key={i} transform={at}>
                      <Dot d={symbols[k]!} fill={fillOf(k)} i={ranks[i]!} rim={rim} />
                    </g>
                  );
                const r = radii[i] ?? 0;
                const R = target.r[i] ?? 0;
                const name = labelKey && labels ? String(data[i]?.[labelKey] ?? '') : '';
                const fits = !!name && labelWidth([name], labelFontSize) <= 2 * R - 8;
                const value = fits && sizeLabels ? fz(zs[i]!) : '';
                const two =
                  !!value &&
                  R > labelFontSize * 1.9 &&
                  labelWidth([value], labelFontSize - 1) <= 1.75 * R;
                return (
                  <g key={i} transform={at}>
                    <g opacity={opacity}>
                      <Dot
                        d={`M0 0${symbolPath('circle', r)}`}
                        fill={fillOf(k)}
                        i={ranks[i]!}
                        rim={rim}
                      />
                    </g>
                    {fits ? (
                      <text
                        className="aui-chart-inlabel aui-chart-lfade aui-chart-anim"
                        data-ink={inkOn(series[k]!.color, gold(k))}
                        textAnchor="middle"
                        style={
                          {
                            fontSize: labelFontSize,
                            '--after': `${popDelay + (ranks[i]! * popSpread) / Math.max(1, n - 1) + popMs * 0.7}ms`,
                          } as React.CSSProperties
                        }
                      >
                        <tspan x={0} y={two ? -labelFontSize * 0.2 : labelFontSize * 0.35}>
                          {name}
                        </tspan>
                        {two ? (
                          <tspan
                            className="is-sub"
                            x={0}
                            y={labelFontSize * 1.05}
                            style={{ fontSize: labelFontSize - 1 }}
                          >
                            {value}
                          </tspan>
                        ) : null}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </g>
          </svg>
        )}
        {fits.length ? (
          <div
            className="aui-chart-series"
            style={
              { '--dur': `${trendMs}ms`, '--delay': `${settled - popMs}ms` } as React.CSSProperties
            }
          >
            <div className="aui-chart-curtain aui-chart-anim">
              <div className="aui-chart-curtain-in aui-chart-anim">
                <svg width={width} height={height}>
                  <clipPath id={`${id}-plot`}>
                    <rect x={pl} y={pt} width={pw} height={ph} />
                  </clipPath>
                  <g clipPath={`url(#${id}-plot)`}>
                    {fits.map(({ k, fit }, j) => {
                      const t = shown.t[j];
                      if (!fit || !t || !t.every(Number.isFinite)) return null;
                      const w = k < 0 ? 1 : (shown.w[k] ?? 1);
                      const color = k < 0 ? 'var(--aui-chart-axis)' : series[k]!.color;
                      const [x1, y1, x2, y2] = [sx(t[0]!), sy(t[1]!), sx(t[2]!), sy(t[3]!)];
                      return (
                        <g key={j} opacity={w}>
                          <line
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke={color}
                            strokeWidth={trendWidth}
                            strokeDasharray={trendDash}
                            strokeLinecap="round"
                          />
                          {trendLabel ? (
                            <text
                              className="aui-chart-halo aui-chart-trendlabel"
                              x={Math.min(x2, pl + pw) - 4}
                              y={Math.max(pt + 12, Math.min(pt + ph - 6, y2 - 8))}
                              textAnchor="end"
                              fill={color}
                              style={{ fontSize: axisFontSize }}
                            >
                              R² {fit.r2.toFixed(2)}
                            </text>
                          ) : null}
                        </g>
                      );
                    })}
                  </g>
                </svg>
              </div>
            </div>
          </div>
        ) : null}
      </div>
      <span
        ref={hoverRef}
        className="aui-chart-hover is-clip"
        aria-hidden="true"
        style={{ left: pl, top: pt, width: pw, height: ph }}
      >
        {bubble && dim ? (
          <span ref={holesRef}>
            {xs.map((_, i) => {
              const px = pos.X[i]! - pl;
              const py = pos.Y[i]! - pt;
              const r = (radii[i] ?? 0) + 2.5;
              return (
                <span
                  key={i}
                  className="aui-chart-hole"
                  style={
                    Number.isFinite(px) && Number.isFinite(py)
                      ? ({
                          left: r1(px - r),
                          top: r1(py - r),
                          width: r1(2 * r),
                          height: r1(2 * r),
                          '--c': series[gs[i]!]?.color,
                        } as React.CSSProperties)
                      : undefined
                  }
                />
              );
            })}
          </span>
        ) : null}
        {crosshair && !bubble ? (
          <>
            <span ref={vRef} className="aui-chart-cross" />
            <span ref={hRef} className="aui-chart-cross is-y" />
          </>
        ) : null}
        {bubble ? null : (
          <span
            ref={ringRef}
            className="aui-chart-ring"
            style={
              {
                '--r': `${Math.max(3.6, pointRadius + 0.6)}px`,
                '--halo': `${pointRadius + 6}px`,
                '--rw': '2px',
              } as React.CSSProperties
            }
          />
        )}
      </span>
      {brush ? <span ref={brushRef} className="aui-chart-brush" aria-hidden="true" /> : null}
      <HitHover
        width={width}
        height={height}
        hit={hit}
        count={n}
        anchor={anchor}
        enabled={enabled}
        panels={panels}
        renderPanel={panelFor}
        onStep={onStep}
        onDrag={brush ? onDrag : undefined}
        onActive={onActive}
        onActiveChange={onActiveChange}
        tooltip={tooltip}
        label={`${textTitle(props.title) ?? KIND[mode]}：用方向键逐个查看数据`}
      />
      {zoom ? (
        <button type="button" className="aui-chart-reset" onClick={() => zoomTo(null)}>
          {resetText}
        </button>
      ) : null}
    </>
  );
}
