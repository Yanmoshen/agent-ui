/*
 * HistogramChart: raw values counted into adjoining bins (core/stats.ts), in foil gold. The
 * columns rise from left to right; an optional density curve draws itself over them and a
 * dashed line marks the mean or median. Hover opens the veil over exactly one bin.
 */
import * as React from 'react';
import { makeFormat, toNumber, useLateProps } from './core/data';
import { formatPercent, tickFormatter } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import { HoverLayer, TooltipBody, type HoverGeometry } from './core/hover';
import { linear, valueDomain, valueTicks } from './core/scales';
import { ascending, binValues, boxStats, density as kde, silverman, type Bins } from './core/stats';
import { Axes, barPath, ChartDefs, labelWidth, linePath, safeId } from './core/svg';
import { useTween } from './core/tween';
import {
  frameProps,
  textTitle,
  type ChartFrameProps,
  type ChartMargin,
  type Datum,
  type ValueFormat,
} from './core/types';

export interface HistogramChartProps extends ChartFrameProps {
  /** Raw values, or rows with the value in `valueKey`. */
  data: readonly (number | Datum)[];
  valueKey?: string;
  /** Name of what is measured, for the bottom axis and tooltip (客单价). */
  valueName?: string;
  /** Name of what is counted (订单数). Default 数量. */
  countName?: string;

  /** About how many bins, on round edges. Default: from the data (Freedman–Diaconis). */
  bins?: number;
  /** Exact bin width (overrides `bins`). */
  binWidth?: number;
  /** Exact cut points (overrides both). */
  thresholds?: readonly number[];
  /** Column heights: how many, or what share of all. Default `count`. */
  mode?: 'count' | 'percent';

  /** Format of the measured values (`valueFormat` is for the counts). */
  xFormat?: ValueFormat;
  tickCount?: number;
  xTickCount?: number;
  yMax?: number;
  margin?: Partial<ChartMargin>;
  grid?: boolean;
  gridDash?: string;
  axisFontSize?: number;
  axisTitles?: boolean;

  /** Column colour. Default: gold foil. */
  color?: string;
  /** Gap between the columns and their corner radius, px. Default 1.5 / 3. */
  barGap?: number;
  barRadius?: number;
  /** Light line along each top, px and opacity. Default 2 / 0.45. */
  sheenHeight?: number;
  sheenOpacity?: number;
  /** Count above each column (where it fits). Default false. */
  valueLabels?: boolean;
  labelFontSize?: number;

  /** Density curve (Gaussian kernel), scaled to the columns. Default false. */
  density?: boolean;
  /** Its smoothing, in units of the values. Default: Silverman's rule. */
  bandwidth?: number;
  densityColor?: string;
  densityWidth?: number;
  /** Opacity of the fill under it. Default 0.14. */
  densityFill?: number;
  /** Dashed line at the mean or the median. Default none. */
  reference?: 'mean' | 'median' | 'none';

  riseMs?: number;
  riseDelay?: number;
  /** Delay from one column to the next, ms. Default 34. */
  stagger?: number;
  overshoot?: number;
  /** Length of the curve's draw-in, ms. Default 1000. */
  drawMs?: number;
  dim?: boolean;
  tooltipPrerenderLimit?: number;
}

/** Above this many values, new data is counted in a low-priority render. */
const HEAVY = 400;
/** Samples along the density curve. */
const CURVE = 72;

/**
 * 直方图. The distribution of raw values: round bins by count, width or your own cut points,
 * an optional density curve, and a line at the mean or median.
 */
export function HistogramChart(latest: HistogramChartProps) {
  const props = useLateProps(latest, latest.data.length > HEAVY);
  const { data, valueKey = 'value', bins, binWidth, title, mode = 'count' } = props;
  const values = React.useMemo(
    // in order once, for the bins, quartiles and bandwidth alike
    () => ascending(data.map((d) => (typeof d === 'number' ? d : toNumber(d[valueKey])))),
    [data, valueKey],
  );
  const cut = props.thresholds?.join(',');
  const binned = React.useMemo(
    () =>
      binValues(values, {
        bins,
        binWidth,
        thresholds: cut ? cut.split(',').map(Number) : undefined,
      }),
    [values, bins, binWidth, cut],
  );
  const fy = React.useMemo(() => makeFormat(props.valueFormat), [props.valueFormat]);
  const fx = React.useMemo(() => makeFormat(props.xFormat), [props.xFormat]);
  const { edges, counts, total } = binned;
  const countName = props.countName ?? '数量';
  const table = props.dataTable
    ? {
        caption: textTitle(title) ?? '直方图',
        columns: [props.valueName ?? '区间', countName, '占比'],
        rows: counts.map((c, i) => [
          `${fx(edges[i]!)} – ${fx(edges[i + 1]!)}`,
          fy(c),
          formatPercent(c / total),
        ]),
      }
    : null;
  const items: LegendItem[] = [
    {
      key: 'count',
      name: mode === 'percent' ? `${countName}占比` : countName,
      color: props.color ?? 'var(--aui-chart-1)',
      shape: 'block',
    },
  ];
  if (props.density)
    items.push({
      key: 'density',
      name: '密度曲线',
      color: props.densityColor ?? 'var(--aui-chart-3)',
      shape: 'line',
    });
  return (
    <ChartContainer
      {...frameProps(props)}
      kind="histogram"
      height={props.height ?? 250}
      empty={total === 0}
      table={table}
      legend={(props.legend ?? props.density) ? items : null}
    >
      {(ctx) => <HistPlot {...props} ctx={ctx} values={values} binned={binned} fx={fx} fy={fy} />}
    </ChartContainer>
  );
}

function HistPlot({
  ctx,
  values,
  binned,
  fx,
  fy,
  valueName,
  countName = '数量',
  mode = 'count',
  tickCount = 5,
  xTickCount,
  yMax,
  margin,
  grid = true,
  gridDash = '2 4',
  axisFontSize = 10.5,
  axisTitles = true,
  color,
  barGap = 1.5,
  barRadius = 3,
  sheenHeight = 2,
  sheenOpacity = 0.45,
  valueLabels = false,
  labelFontSize = 10.5,
  density = false,
  bandwidth,
  densityColor = 'var(--aui-chart-3)',
  densityWidth = 2.2,
  densityFill = 0.14,
  reference = 'none',
  riseMs = 700,
  riseDelay = 120,
  stagger = 34,
  overshoot = 1.04,
  drawMs = 1000,
  dim = true,
  tooltip = true,
  tooltipPrerenderLimit = 60,
  updateMs = 600,
  xFormat,
  valueFormat,
  ariaLabel,
  title,
  onActiveChange,
}: HistogramChartProps & {
  ctx: PlotContext;
  values: number[];
  binned: Bins;
  fx: (v: number) => string;
  fy: (v: number) => string;
}) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const { edges, counts, total } = binned;
  const n = counts.length;
  const lo = edges[0] ?? 0;
  const hi = edges[n] ?? 1;
  const share = mode === 'percent';

  const stats = React.useMemo(() => boxStats(values), [values]);
  const target = React.useMemo(() => {
    const h = counts.map((c) => (share ? c / total : c));
    // the curve is scaled by an average bin's area, so it sits on the columns
    const wide = (hi - lo) / Math.max(1, n);
    const at = Array.from({ length: CURVE }, (_, i) => lo + ((hi - lo) * i) / (CURVE - 1));
    const k = (share ? 1 : total) * wide;
    const c = density ? kde(values, at, bandwidth ?? silverman(values)).map((v) => v * k) : [];
    return {
      h,
      c,
      d: valueDomain([h, c], { tickCount, max: yMax }),
      ref: reference === 'none' || !stats ? NaN : reference === 'mean' ? stats.mean : stats.median,
    };
  }, [
    counts,
    total,
    share,
    values,
    density,
    bandwidth,
    lo,
    hi,
    n,
    tickCount,
    yMax,
    reference,
    stats,
  ]);
  const shown = useTween(target, updateMs, motion);

  const yTicks = React.useMemo(() => valueTicks(target.d, tickCount), [target.d, tickCount]);
  const yFmt = share
    ? (v: number) => formatPercent(v, 0)
    : typeof valueFormat === 'function'
      ? valueFormat
      : tickFormatter(yTicks, valueFormat);
  const yLabels = yTicks.map(yFmt);
  const m = {
    top: margin?.top ?? (axisTitles ? axisFontSize + 12 : 14),
    right: margin?.right ?? 14,
    bottom: margin?.bottom ?? (axisTitles && valueName ? 30 + axisFontSize : 26),
    left: margin?.left ?? Math.max(24, labelWidth(yLabels, axisFontSize) + 10),
  };
  const pw = Math.max(10, width - m.left - m.right);
  const ph = Math.max(10, height - m.top - m.bottom);
  const plot = { left: m.left, top: m.top, width: pw, height: ph };
  const sx = linear([lo, hi], [0, pw]);
  const sy = linear(shown.d as [number, number], [ph, 0]);
  const still = linear(target.d, [ph, 0]);
  const xTicks = valueTicks([lo, hi], xTickCount ?? Math.max(3, Math.min(10, Math.round(pw / 70))));
  const xFmt = typeof xFormat === 'function' ? xFormat : tickFormatter(xTicks, xFormat);
  const pxEdges = edges.map(sx);

  const panelFor = React.useCallback(
    (i: number) => {
      const c = counts[i] ?? 0;
      const upTo = counts.slice(0, i + 1).reduce((a, b) => a + b, 0);
      return (
        <TooltipBody
          title={`${valueName ? `${valueName} ` : ''}${fx(edges[i]!)} – ${fx(edges[i + 1]!)}`}
          rows={[
            {
              key: 'c',
              name: countName,
              color: color ?? 'var(--aui-chart-1)',
              shape: 'block',
              value: fy(c),
            },
            { key: 'p', name: '占比', value: formatPercent(c / total) },
            { key: 'u', name: '累计', value: formatPercent(upTo / total) },
          ]}
        />
      );
    },
    [counts, edges, total, valueName, countName, color, fx, fy],
  );
  const panels = React.useMemo(
    () => (n <= tooltipPrerenderLimit ? Array.from({ length: n }, (_, i) => panelFor(i)) : null),
    [n, tooltipPrerenderLimit, panelFor],
  );
  const hover: HoverGeometry = {
    width,
    height,
    plot,
    orientation: 'x',
    positions: counts.map((_, i) => (pxEdges[i]! + pxEdges[i + 1]!) / 2),
    edges: pxEdges,
    band: dim ? 1 : 0,
    crosshair: false,
    markers: [],
    anchor: target.h.map(still),
  };
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    const top = counts.indexOf(Math.max(...counts));
    return (
      `${textTitle(title) ? `${textTitle(title)}，` : ''}直方图，${valueName ? `${valueName}，` : ''}${total} 个值分为 ${n} 个区间。` +
      `最多的区间是 ${fx(edges[top]!)} 至 ${fx(edges[top + 1]!)}（${fy(counts[top]!)}，${formatPercent(counts[top]! / total)}）` +
      `${stats ? `；中位数 ${fx(stats.median)}，均值 ${fx(Math.round(stats.mean * 100) / 100)}` : ''}。`
    );
  }, [ariaLabel, title, valueName, counts, edges, total, n, fx, fy, stats]);

  const base = m.top + ph;
  const fill = color ?? `url(#${id}-foilv)`;
  const curveX = shown.c.map((_, i) => m.left + (pw * i) / (CURVE - 1));
  const curve = density
    ? linePath(
        curveX,
        shown.c.map((v) => m.top + sy(v)),
      )
    : '';
  const refX = m.left + sx(shown.ref);
  const refText = Number.isFinite(target.ref)
    ? `${reference === 'mean' ? '均值' : '中位数'} ${fx(Math.round(target.ref * 10) / 10)}`
    : '';
  const refFlip = refX + labelWidth([refText], axisFontSize) + 10 > width;
  const settled = riseDelay + n * stagger + riseMs;

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <Axes
          width={width}
          height={height}
          plot={plot}
          orientation="x"
          valueTicks={yTicks.map((t, i) => ({ pos: still(t), label: yLabels[i]! }))}
          catTicks={xTicks.map((t) => ({ pos: sx(t), label: xFmt(t) }))}
          baseline={ph}
          grid={grid}
          gridDash={gridDash}
          fontSize={axisFontSize}
          leftTitle={axisTitles ? (share ? `${countName}占比` : countName) : undefined}
          bottomTitle={axisTitles ? valueName : undefined}
        >
          <ChartDefs
            id={id}
            width={width}
            height={height}
            fades={[[densityColor, densityFill * 2] as const]}
          />
        </Axes>
        <svg
          className="aui-chart-marks"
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
          {counts.map((c, i) => {
            const x0 = m.left + pxEdges[i]! + barGap / 2;
            const w = pxEdges[i + 1]! - pxEdges[i]! - barGap;
            const top = m.top + sy(shown.h[i] ?? 0);
            const h = base - top;
            const text = valueLabels && c > 0 ? (share ? formatPercent(c / total) : fy(c)) : '';
            return (
              <g
                key={i}
                className="aui-chart-col aui-chart-anim"
                style={{ '--i': i, transformOrigin: `0px ${base}px` } as React.CSSProperties}
              >
                <path d={barPath(x0, top, w, h, barRadius, 'top')} fill={fill} />
                {sheenHeight > 0 && h > sheenHeight + 3 && w > 5 ? (
                  <rect
                    className="aui-chart-sheen"
                    x={x0 + 1.5}
                    y={top + 1.2}
                    width={w - 3}
                    height={sheenHeight}
                    rx={1}
                    opacity={sheenOpacity}
                  />
                ) : null}
                {text && labelWidth([text], labelFontSize) <= w + barGap ? (
                  <text
                    className="aui-chart-value"
                    x={x0 + w / 2}
                    y={top - 5}
                    textAnchor="middle"
                    style={{ fontSize: labelFontSize }}
                  >
                    {text}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
        {curve ? (
          <div
            className="aui-chart-series"
            style={
              {
                '--dur': `${drawMs}ms`,
                '--delay': `${Math.round(settled * 0.55)}ms`,
              } as React.CSSProperties
            }
          >
            <div className="aui-chart-curtain aui-chart-anim">
              <div className="aui-chart-curtain-in aui-chart-anim">
                <svg width={width} height={height}>
                  <path
                    d={`${curve}L${m.left + pw} ${base}L${m.left} ${base}Z`}
                    fill={`url(#${id}-fade-0)`}
                  />
                  <path
                    d={curve}
                    fill="none"
                    stroke={densityColor}
                    strokeWidth={densityWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        ) : null}
        {refText ? (
          <svg
            className="aui-chart-marks aui-chart-lfade aui-chart-anim"
            width={width}
            height={height}
            style={{ '--after': `${Math.round(settled * 0.8)}ms` } as React.CSSProperties}
          >
            <line className="aui-chart-refline" x1={refX} x2={refX} y1={m.top - 4} y2={base} />
            <text
              className="aui-chart-halo aui-chart-reftext"
              x={refX + (refFlip ? -6 : 6)}
              y={m.top + 5}
              textAnchor={refFlip ? 'end' : 'start'}
              style={{ fontSize: axisFontSize }}
            >
              {refText}
            </text>
          </svg>
        ) : null}
      </div>
      <HoverLayer
        geometry={hover}
        panels={panels}
        renderPanel={panelFor}
        tooltip={tooltip}
        label={`${textTitle(title) ?? '直方图'}：用方向键逐个区间查看`}
        onActiveChange={onActiveChange}
      />
    </>
  );
}
