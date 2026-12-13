/*
 * The shared plot behind BarChart (grouped), StackedBarChart and HorizontalBarChart.
 * Bars are SVG paths with rounded far ends and a thin top sheen; each category's group
 * rises (or grows sideways) with a stagger and a tiny overshoot when the chart first comes
 * into view. Hover dims the other categories with an HTML veil moved by transforms (the
 * bars themselves never restyle while hovering), and shows the kraft-paper tooltip.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { isEmpty, makeFormat, prepare, summarize, useHiddenSeries } from './core/data';
import { formatPercent, tickFormatter } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import { HoverLayer, TooltipBody, type HoverGeometry } from './core/hover';
import { linear, valueDomain, valueTicks, xModel } from './core/scales';
import { stackValues } from './core/stack';
import { Axes, barPath, ChartDefs, labelWidth, safeId } from './core/svg';
import { useTween } from './core/tween';
import type { ChartBaseProps } from './core/types';

export interface BarStyleProps {
  /** Corner radius at the bar's far end, px. Default 4. */
  barRadius?: number;
  /** Share of each category's step left empty between groups (0–0.9). */
  bandPadding?: number;
  /** Gap between the bars of one group, px. Default 3. */
  barGap?: number;
  /** Gap between stacked segments, px. Default 1.2. */
  segmentGap?: number;
  /** Largest bar thickness, px. Default 56. */
  maxBarWidth?: number;
  /** Thin light line along the top of each column. Default true. */
  sheen?: boolean;
  /** Sheen height (px) and opacity. Default 2 / 0.35. */
  sheenHeight?: number;
  sheenOpacity?: number;
  /** Rise length, first delay and per-category stagger, ms. Default 750 / 120 / 90. */
  riseMs?: number;
  riseDelay?: number;
  stagger?: number;
  /** Peak of the rise before it settles (1 = none). Default 1.04. */
  overshoot?: number;
  /** Dim the other categories while hovering. Default true. */
  dim?: boolean;
  /** Numbers at the bar ends (horizontal bars: default on). */
  valueLabels?: boolean;
  /** Size of those numbers, px. Default 11. */
  labelFontSize?: number;
}

export type BarFamilyProps = ChartBaseProps & BarStyleProps;

export interface BarMode {
  kind: string;
  label: string;
  stacked: boolean;
  normalize: boolean;
  horizontal: boolean;
  sort: 'none' | 'asc' | 'desc';
}

type Prepared = ReturnType<typeof prepare>;

export function BarFamily(props: BarFamilyProps & { mode: BarMode }) {
  const {
    data,
    x = 'x',
    series,
    title,
    description,
    card = true,
    width,
    legend,
    loading,
    error,
    onRetry,
    emptyText,
    dataTable = false,
    animate = true,
    playKey,
    className,
    style,
    valueFormat,
    xFormat,
    mode,
  } = props;
  const sorted = React.useMemo(() => {
    if (mode.sort === 'none' || !series[0]) return data;
    const k = series[0].key;
    const num = (d: Record<string, unknown>) => Number(d[k]) || 0;
    return [...data].sort((a, b) => (mode.sort === 'asc' ? num(a) - num(b) : num(b) - num(a)));
  }, [data, series, mode.sort]);
  const prepared = React.useMemo(() => prepare(sorted, x, series), [sorted, x, series]);
  const keys = React.useMemo(() => prepared.series.map((s) => s.key), [prepared]);
  const [hidden, toggle] = useHiddenSeries(keys);
  const format = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);
  const labels = React.useMemo(
    () => prepared.xs.map((v, i) => (xFormat ? xFormat(v, i) : String(v))),
    [prepared, xFormat],
  );
  const height =
    props.height ?? (mode.horizontal ? Math.max(160, prepared.xs.length * 34 + 30) : 240);
  const legendItems: LegendItem[] | null =
    (legend ?? prepared.series.length > 1)
      ? prepared.series.map((s) => ({
          key: s.key,
          name: s.name,
          color: s.color,
          shape: 'block',
          hidden: hidden.has(s.key),
        }))
      : null;
  const table = dataTable
    ? {
        caption: typeof title === 'string' ? title : mode.label,
        columns: ['', ...prepared.series.map((s) => s.name)],
        rows: labels.map((l, i) => [l, ...prepared.values.map((r) => format(r[i] ?? NaN))]),
      }
    : null;
  return (
    <ChartContainer
      kind={mode.kind}
      title={title}
      description={description}
      card={card}
      height={height}
      width={width}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={isEmpty(prepared.values)}
      emptyText={emptyText}
      legend={legendItems}
      onToggleSeries={toggle}
      table={table}
      animate={animate}
      playKey={playKey}
      className={className}
      style={style}
    >
      {(ctx) => (
        <BarPlot
          {...props}
          ctx={ctx}
          prepared={prepared}
          labels={labels}
          hidden={hidden}
          format={format}
        />
      )}
    </ChartContainer>
  );
}

export interface BarBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BarRect {
  key: string;
  series: number;
  d: string;
  color: string;
  /** The bar's box, surface space. */
  box: BarBox;
  /** Sheen line along the bar's far end, or null. */
  sheen: BarBox | null;
}

/**
 * Grouped bars of one category, surface space. `weights` (0–1, eased) let a hidden
 * series' slot close smoothly. Vertical bars: `c` is the band's centre x; horizontal: y.
 */
export function groupedBars(opts: {
  values: readonly number[];
  weights: readonly number[];
  colors: readonly string[];
  keys: readonly string[];
  c: number;
  band: number;
  gap: number;
  maxWidth: number;
  scale: (v: number) => number;
  base: number;
  radius: number;
  horizontal: boolean;
  sheen: number;
}): BarRect[] {
  const { values, weights, colors, keys, c, band, gap, maxWidth, scale, base, radius } = opts;
  const { horizontal, sheen } = opts;
  const W = weights.reduce((a, b) => a + b, 0);
  if (W <= 0.001) return [];
  const unit = Math.min(maxWidth, Math.max(1, (band - gap * Math.max(0, W - 1)) / W));
  const total = unit * W + gap * Math.max(0, W - 1);
  let at = c - total / 2;
  const out: BarRect[] = [];
  values.forEach((v, k) => {
    const w = weights[k] ?? 0;
    const thick = unit * w;
    if (w > 0.001 && Number.isFinite(v)) {
      const end = scale(v);
      if (!horizontal) {
        const top = Math.min(end, base);
        const h = Math.abs(base - end);
        const up = end <= base;
        out.push({
          key: keys[k]!,
          series: k,
          d: barPath(at, top, thick, h, radius, up ? 'top' : 'bottom'),
          color: colors[k]!,
          box: { x: at, y: top, w: thick, h },
          sheen:
            sheen > 0 && up && h > sheen + 2 && thick > 4
              ? { x: at + 1.5, y: top + 1.2, w: thick - 3, h: sheen }
              : null,
        });
      } else {
        const left = Math.min(end, base);
        const len = Math.abs(end - base);
        const right = end >= base;
        out.push({
          key: keys[k]!,
          series: k,
          d: barPath(left, at, len, thick, radius, right ? 'right' : 'left'),
          color: colors[k]!,
          box: { x: left, y: at, w: len, h: thick },
          sheen:
            sheen > 0 && right && len > sheen + 2 && thick > 4
              ? { x: left + len - sheen - 1.2, y: at + 1.5, w: sheen, h: thick - 3 }
              : null,
        });
      }
    }
    at += thick + gap * Math.min(1, w);
  });
  return out;
}

/** One stacked column (or row): segments with a hairline gap, the outer end rounded. */
export function stackedBars(opts: {
  y0: readonly number[];
  y1: readonly number[];
  colors: readonly string[];
  keys: readonly string[];
  start: number;
  thick: number;
  scale: (v: number) => number;
  base: number;
  radius: number;
  gap: number;
  horizontal: boolean;
  total: number;
  sheen: number;
}): BarRect[] {
  const { y0, y1, colors, keys, start, thick, scale, base, radius, gap, horizontal } = opts;
  let topK = -1;
  let botK = -1;
  y0.forEach((a, k) => {
    const b = y1[k]!;
    if (b - a > 1e-9) {
      if (a >= 0) topK = k;
      else if (botK < 0) botK = k;
    }
  });
  const out: BarRect[] = [];
  y0.forEach((a, k) => {
    const b = y1[k]!;
    if (!(b - a > 1e-9)) return;
    const positive = a >= 0;
    const isEnd = positive ? k === topK : k === botK;
    const p0 = scale(a);
    const p1 = scale(b);
    const lo = Math.min(p0, p1);
    const len = Math.abs(p1 - p0) - (isEnd ? 0 : gap);
    if (len <= 0) return;
    let box: BarBox;
    let end: 'top' | 'bottom' | 'right' | 'left' | 'none' = 'none';
    if (!horizontal) {
      // the gap goes on the side away from zero
      box = { x: start, y: positive ? lo + (isEnd ? 0 : gap) : lo, w: thick, h: len };
      if (isEnd) end = positive ? 'top' : 'bottom';
    } else {
      box = { x: positive ? lo : lo + (isEnd ? 0 : gap), y: start, w: len, h: thick };
      if (isEnd) end = positive ? 'right' : 'left';
    }
    out.push({
      key: keys[k]!,
      series: k,
      d: barPath(box.x, box.y, box.w, box.h, radius, end),
      color: colors[k]!,
      box,
      sheen: null,
    });
  });
  // sheen along the far end of the whole column
  if (opts.sheen > 0 && opts.total > 0 && !horizontal) {
    const yt = scale(opts.total);
    if (base - yt > opts.sheen + 2 && thick > 4)
      out.push({
        key: '__sheen',
        series: -1,
        d: '',
        color: '',
        box: { x: start, y: yt, w: thick, h: 0 },
        sheen: { x: start + 1.5, y: yt + 1.2, w: thick - 3, h: opts.sheen },
      });
  }
  return out;
}

function BarPlot({
  ctx,
  prepared,
  labels,
  hidden,
  format,
  mode,
  margin,
  tickCount = 5,
  grid = true,
  gridDash = '2 4',
  axisFontSize = 10.5,
  yMin,
  yMax,
  barRadius = 4,
  bandPadding,
  barGap = 3,
  segmentGap = 1.2,
  maxBarWidth = 56,
  sheen = true,
  sheenHeight = 2,
  sheenOpacity = 0.35,
  riseMs = 750,
  riseDelay = 120,
  stagger = 90,
  overshoot = 1.04,
  dim = true,
  valueLabels,
  labelFontSize = 11,
  tooltip = true,
  tooltipPrerenderLimit = 60,
  updateMs = 600,
  ariaLabel,
  title,
  valueFormat,
  onActiveChange,
}: BarFamilyProps & {
  mode: BarMode;
  ctx: PlotContext;
  prepared: Prepared;
  labels: string[];
  hidden: ReadonlySet<string>;
  format: (v: number) => string;
}) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const { series, values, xs } = prepared;
  const n = xs.length;
  const H = mode.horizontal;
  const showLabels = valueLabels ?? H;

  const target = React.useMemo(() => {
    const w = series.map((s) => (hidden.has(s.key) ? 0 : 1));
    let d: [number, number];
    if (mode.normalize) d = [0, 1];
    else if (mode.stacked) {
      const st = stackValues(values, { weights: w });
      d = valueDomain([...st.y1, ...st.y0], { tickCount, min: yMin, max: yMax });
    } else
      d = valueDomain(
        values.filter((_, k) => w[k]),
        { tickCount, min: yMin, max: yMax },
      );
    return { v: values, w, d };
  }, [values, series, hidden, mode, tickCount, yMin, yMax]);
  const shown = useTween(target, updateMs, motion);

  const ticks = React.useMemo(() => valueTicks(target.d, tickCount), [target.d, tickCount]);
  const tickFmt = React.useMemo(
    () =>
      mode.normalize
        ? (v: number) => formatPercent(v, 0)
        : typeof valueFormat === 'function'
          ? valueFormat
          : tickFormatter(ticks, valueFormat),
    [ticks, mode.normalize, valueFormat],
  );
  const tickLabels = ticks.map(tickFmt);
  const valueLabelRoom =
    showLabels && H ? labelWidth(values.flat().map(format), labelFontSize) + 10 : 0;
  const m = {
    top: margin?.top ?? (showLabels && !H ? 20 : 12),
    right: margin?.right ?? (H ? Math.max(14, valueLabelRoom) : 10),
    bottom: margin?.bottom ?? 26,
    left:
      margin?.left ??
      (H
        ? Math.max(28, labelWidth(labels, axisFontSize + 1) + 14)
        : Math.max(24, labelWidth(tickLabels, axisFontSize) + 10)),
  };
  const pl = m.left;
  const pt = m.top;
  const pw = Math.max(10, width - m.left - m.right);
  const ph = Math.max(10, height - m.top - m.bottom);
  const plot = { left: pl, top: pt, width: pw, height: ph };
  const catLen = H ? ph : pw;
  const pad = bandPadding ?? (mode.stacked ? 0.46 : H ? 0.36 : 0.3);
  const xm = React.useMemo(
    () =>
      xModel(xs, catLen, {
        layout: 'band',
        paddingInner: pad,
        paddingOuter: pad / 2,
        format: (_, i) => labels[i] ?? '',
      }),
    [xs, catLen, pad, labels],
  );
  // horizontal bars label every category (each has its own row)
  const catTicks = React.useMemo(
    () => (H ? xm.positions.map((p, i) => ({ pos: p, label: labels[i] ?? '' })) : xm.ticks),
    [xm, labels, H],
  );
  const d = shown.d as [number, number];
  const vscale = H ? linear(d, [0, pw]) : linear(d, [ph, 0]);
  const base0 = vscale(Math.max(d[0], Math.min(0, d[1])));
  const offV = H ? pl : pt;
  const offC = H ? pt : pl;

  // cheap (tens of bars) and only recomputed on data frames and resizes, not on hover
  const groups = (() => {
    const vals = shown.v as number[][];
    const w = shown.w as number[];
    const dd = shown.d as [number, number];
    const vs = H ? linear(dd, [0, pw]) : linear(dd, [ph, 0]);
    const abs = (v: number) => offV + vs(v);
    const absBase = offV + vs(Math.max(dd[0], Math.min(0, dd[1])));
    const colors = series.map((s) => s.color);
    const keys = series.map((s) => s.key);
    if (!mode.stacked) {
      return xm.positions.map((p, i) =>
        groupedBars({
          values: vals.map((r) => r[i] ?? NaN),
          weights: w,
          colors,
          keys,
          c: offC + p,
          band: xm.bandwidth,
          gap: barGap,
          maxWidth: maxBarWidth,
          scale: abs,
          base: absBase,
          radius: barRadius,
          horizontal: H,
          sheen: sheen ? sheenHeight : 0,
        }),
      );
    }
    const st = stackValues(vals, { weights: w, normalize: mode.normalize });
    const thick = Math.min(maxBarWidth, xm.bandwidth);
    return xm.positions.map((p, i) =>
      stackedBars({
        y0: st.y0.map((r) => r[i] ?? 0),
        y1: st.y1.map((r) => r[i] ?? 0),
        colors,
        keys,
        start: offC + p - thick / 2,
        thick,
        scale: abs,
        base: absBase,
        radius: barRadius,
        gap: segmentGap,
        horizontal: H,
        total: st.totals[i] ?? 0,
        sheen: sheen ? sheenHeight : 0,
      }),
    );
  })();
  const absBase = offV + base0;

  // tooltip (from the real values, not the eased ones)
  const sums = React.useMemo(() => stackValues(values, { weights: target.w }), [values, target.w]);
  const panelFor = React.useCallback(
    (i: number) => {
      const rows = series
        .filter((s) => !hidden.has(s.key))
        .map((s) => {
          const v = values[s.index]![i] ?? NaN;
          return {
            key: s.key,
            name: s.name,
            color: s.color,
            shape: 'block' as const,
            value: mode.normalize
              ? `${formatPercent(v / (sums.sums[i] || 1))} · ${format(v)}`
              : format(v),
          };
        });
      const t = mode.stacked ? `${labels[i]} · 合计 ${format(sums.totals[i] ?? 0)}` : labels[i];
      return <TooltipBody title={t} rows={rows} />;
    },
    [series, hidden, values, mode, sums, labels, format],
  );
  const panels = React.useMemo(
    () => (n <= tooltipPrerenderLimit ? Array.from({ length: n }, (_, i) => panelFor(i)) : null),
    [n, tooltipPrerenderLimit, panelFor],
  );

  // the tooltip points at the far end of each group (plot space)
  const anchor = groups.map((g) => {
    let best = H ? -Infinity : Infinity;
    for (const r of g) {
      if (!r.d) continue;
      best = H ? Math.max(best, r.box.x + r.box.w) : Math.min(best, r.box.y);
    }
    return Number.isFinite(best) ? best - offV : base0;
  });
  const hover: HoverGeometry = {
    width,
    height,
    plot,
    orientation: H ? 'y' : 'x',
    positions: xm.positions,
    band: dim ? xm.bandwidth + (xm.step - xm.bandwidth) * 0.5 : 0,
    crosshair: false,
    markers: [],
    anchor,
  };
  const summary =
    ariaLabel ??
    summarize(
      mode.label,
      typeof title === 'string' ? title : undefined,
      labels,
      series,
      values,
      format,
    );

  const valueTickObjs = ticks
    .map((t, i) => ({ pos: vscale(t), label: tickLabels[i]! }))
    .filter((t) => t.pos >= -1 && t.pos <= (H ? pw : ph) + 1);

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <Axes
          width={width}
          height={height}
          plot={plot}
          orientation={H ? 'y' : 'x'}
          valueTicks={valueTickObjs}
          catTicks={catTicks}
          baseline={base0}
          grid={grid}
          gridDash={gridDash}
          fontSize={H ? axisFontSize + 1 : axisFontSize}
        >
          <ChartDefs id={id} width={width} height={height} />
        </Axes>
        <svg
          className="aui-chart-marks aui-chart-bars"
          width={width}
          height={height}
          style={
            {
              '--dur': `${riseMs}ms`,
              '--delay': `${riseDelay}ms`,
              '--stagger': `${stagger}ms`,
              '--over': overshoot,
            } as React.CSSProperties
          }
        >
          {groups.map((g, i) => (
            <BarGroup
              key={i}
              index={i}
              bars={g}
              horizontal={H}
              base={absBase}
              sheenOpacity={sheenOpacity}
            >
              {showLabels
                ? valueLabelsFor(g, i, H, values, hidden, format, mode, sums.totals, labelFontSize)
                : null}
            </BarGroup>
          ))}
        </svg>
      </div>
      <HoverLayer
        geometry={hover}
        panels={panels}
        renderPanel={panelFor}
        tooltip={tooltip}
        label={`${typeof title === 'string' ? title : mode.label}：用方向键逐个查看数据`}
        onActiveChange={onActiveChange}
      />
    </>
  );
}

/** One category's bars: the group that rises (or grows sideways) on entrance. */
export function BarGroup({
  index,
  bars,
  horizontal,
  base,
  sheenOpacity,
  children,
}: {
  index: number;
  bars: readonly BarRect[];
  horizontal: boolean;
  base: number;
  sheenOpacity: number;
  children?: React.ReactNode;
}) {
  return (
    <g
      className={cn('aui-chart-col aui-chart-anim', horizontal && 'is-h')}
      style={
        {
          '--i': index,
          transformOrigin: horizontal ? `${base}px 0px` : `0px ${base}px`,
        } as React.CSSProperties
      }
    >
      {bars.map((r) => (r.d ? <path key={r.key} d={r.d} fill={r.color} /> : null))}
      {bars.map((r) =>
        r.sheen ? (
          <rect
            key={`s${r.key}`}
            className="aui-chart-sheen"
            x={r.sheen.x}
            y={r.sheen.y}
            width={Math.max(0, r.sheen.w)}
            height={Math.max(0, r.sheen.h)}
            rx={1}
            opacity={sheenOpacity}
          />
        ) : null,
      )}
      {children}
    </g>
  );
}

/** Numbers at the bar ends (horizontal: after each bar; vertical: above it). */
function valueLabelsFor(
  g: readonly BarRect[],
  i: number,
  H: boolean,
  values: readonly (readonly number[])[],
  hidden: ReadonlySet<string>,
  format: (v: number) => string,
  mode: BarMode,
  totals: readonly number[],
  fontSize: number,
) {
  const label = (key: string, text: string, box: BarBox, neg: boolean) =>
    H ? (
      <text
        key={`l${key}`}
        className="aui-chart-value"
        x={neg ? box.x - 6 : box.x + box.w + 6}
        y={box.y + box.h / 2}
        dy="0.34em"
        textAnchor={neg ? 'end' : 'start'}
        style={{ fontSize }}
      >
        {text}
      </text>
    ) : (
      <text
        key={`l${key}`}
        className="aui-chart-value"
        x={box.x + box.w / 2}
        y={neg ? box.y + box.h + fontSize + 3 : box.y - 5}
        textAnchor="middle"
        style={{ fontSize }}
      >
        {text}
      </text>
    );
  if (mode.stacked) {
    const bars = g.filter((r) => r.d);
    if (!bars.length) return null;
    const x0 = Math.min(...bars.map((r) => r.box.x));
    const y0 = Math.min(...bars.map((r) => r.box.y));
    const x1 = Math.max(...bars.map((r) => r.box.x + r.box.w));
    const y1 = Math.max(...bars.map((r) => r.box.y + r.box.h));
    const text = mode.normalize ? '100%' : format(totals[i] ?? 0);
    return label('total', text, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, false);
  }
  return g.map((r) => {
    if (!r.d || hidden.has(r.key)) return null;
    const v = values[r.series]?.[i] ?? NaN;
    if (!Number.isFinite(v)) return null;
    return label(r.key, format(v), r.box, v < 0);
  });
}
