/*
 * 柱线组合 ComboChart: grouped columns on the left value axis and lines on the right one
 * (dual Y), sharing the category axis. Columns rise like BarChart, lines draw in after
 * them; hover dims the other categories, rings the line points and shows one tooltip.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { BarGroup, groupedBars, type BarStyleProps } from './bar-family';
import { isEmpty, makeFormat, prepare, summarize, useHiddenSeries } from './core/data';
import { tickFormatter } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import { HoverLayer, TooltipBody, type HoverGeometry } from './core/hover';
import { linear, valueDomain, valueTicks, xModel } from './core/scales';
import { Axes, ChartDefs, labelWidth, linePath, safeId, type Curve } from './core/svg';
import { useTween } from './core/tween';
import type { ChartBaseProps, SeriesSpec, ValueFormat } from './core/types';

export interface ComboSeriesSpec extends SeriesSpec {
  /** Columns or a line. */
  type: 'bar' | 'line';
  /** Value axis. Default: bars left, lines right. */
  axis?: 'left' | 'right';
}

export type ComboChartProps = Omit<ChartBaseProps, 'series'> &
  BarStyleProps & {
    series: readonly ComboSeriesSpec[];
    /** Format of the right axis and its series (e.g. a percentage). */
    rightFormat?: ValueFormat;
    /** Fixed right-axis ends. */
    rightMin?: number;
    rightMax?: number;
    /** Line shape. Default smooth. */
    curve?: Curve;
    /** Line width, px. Default 2.2. */
    lineWidth?: number;
    /** Marker radius on each line point, px (0 for none). Default 3. */
    markerRadius?: number;
    /** Line draw-in length and its delay after the columns start, ms. Default 1000 / 300. */
    drawMs?: number;
    drawDelay?: number;
  };

export function ComboChart(props: ComboChartProps) {
  const {
    data,
    x = 'x',
    series,
    title,
    description,
    card = true,
    height = 260,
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
    rightFormat,
    xFormat,
  } = props;
  const prepared = React.useMemo(() => prepare(data, x, series), [data, x, series]);
  const keys = React.useMemo(() => prepared.series.map((s) => s.key), [prepared]);
  const [hidden, toggle] = useHiddenSeries(keys);
  const fmtL = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);
  const fmtR = React.useMemo(
    () => makeFormat(rightFormat ?? valueFormat),
    [rightFormat, valueFormat],
  );
  const labels = React.useMemo(
    () => prepared.xs.map((v, i) => (xFormat ? xFormat(v, i) : String(v))),
    [prepared, xFormat],
  );
  const legendItems: LegendItem[] | null =
    (legend ?? true)
      ? prepared.series.map((s, k) => ({
          key: s.key,
          name: s.name,
          color: s.color,
          shape: series[k]!.type === 'bar' ? 'block' : 'line',
          hidden: hidden.has(s.key),
        }))
      : null;
  const fmtOf = (k: number) => (axisOf(series[k]!) === 'right' ? fmtR : fmtL);
  const table = dataTable
    ? {
        caption: typeof title === 'string' ? title : '柱线组合图',
        columns: ['', ...prepared.series.map((s) => s.name)],
        rows: labels.map((l, i) => [l, ...prepared.values.map((r, k) => fmtOf(k)(r[i] ?? NaN))]),
      }
    : null;
  return (
    <ChartContainer
      kind="combo"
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
        <ComboPlot
          {...props}
          ctx={ctx}
          prepared={prepared}
          labels={labels}
          hidden={hidden}
          fmtL={fmtL}
          fmtR={fmtR}
        />
      )}
    </ChartContainer>
  );
}

const axisOf = (s: ComboSeriesSpec) => s.axis ?? (s.type === 'bar' ? 'left' : 'right');

function ComboPlot({
  ctx,
  prepared,
  labels,
  hidden,
  fmtL,
  fmtR,
  series: specs,
  margin,
  tickCount = 5,
  grid = true,
  gridDash = '2 4',
  axisFontSize = 10.5,
  yMin,
  yMax,
  rightMin,
  rightMax,
  barRadius = 4,
  bandPadding = 0.34,
  barGap = 3,
  maxBarWidth = 48,
  sheen = true,
  sheenHeight = 2,
  sheenOpacity = 0.35,
  riseMs = 750,
  riseDelay = 120,
  stagger = 90,
  overshoot = 1.04,
  dim = true,
  curve = 'smooth',
  lineWidth = 2.2,
  markerRadius = 3,
  drawMs = 1000,
  drawDelay = 300,
  tooltip = true,
  tooltipPrerenderLimit = 60,
  updateMs = 600,
  ariaLabel,
  title,
  valueFormat,
  rightFormat,
  onActiveChange,
}: ComboChartProps & {
  ctx: PlotContext;
  prepared: ReturnType<typeof prepare>;
  labels: string[];
  hidden: ReadonlySet<string>;
  fmtL: (v: number) => string;
  fmtR: (v: number) => string;
}) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const { series, values, xs } = prepared;
  const n = xs.length;
  const isBar = (k: number) => specs[k]!.type === 'bar';
  const isRight = (k: number) => axisOf(specs[k]!) === 'right';

  const target = React.useMemo(() => {
    const w = series.map((s) => (hidden.has(s.key) ? 0 : 1));
    const left = values.filter((_, k) => w[k] && !isRight(k));
    const right = values.filter((_, k) => w[k] && isRight(k));
    return {
      v: values,
      w,
      l: valueDomain(left.length ? left : [[0]], { tickCount, min: yMin, max: yMax }),
      r: valueDomain(right.length ? right : [[0]], { tickCount, min: rightMin, max: rightMax }),
    };
    // isRight reads specs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, series, hidden, specs, tickCount, yMin, yMax, rightMin, rightMax]);
  const shown = useTween(target, updateMs, motion);

  const ticksL = React.useMemo(() => valueTicks(target.l, tickCount), [target.l, tickCount]);
  const ticksR = React.useMemo(() => valueTicks(target.r, tickCount), [target.r, tickCount]);
  const hasRight = specs.some((s) => axisOf(s) === 'right');
  const hasLeft = specs.some((s) => axisOf(s) === 'left');
  const fL = React.useMemo(
    () => (typeof valueFormat === 'function' ? valueFormat : tickFormatter(ticksL, valueFormat)),
    [ticksL, valueFormat],
  );
  const fR = React.useMemo(() => {
    const f = rightFormat ?? valueFormat;
    return typeof f === 'function' ? f : tickFormatter(ticksR, f);
  }, [ticksR, rightFormat, valueFormat]);
  const labL = ticksL.map(fL);
  const labR = ticksR.map(fR);
  const m = {
    top: margin?.top ?? 14,
    right: margin?.right ?? (hasRight ? labelWidth(labR, axisFontSize) + 12 : 10),
    bottom: margin?.bottom ?? 26,
    left: margin?.left ?? (hasLeft ? Math.max(24, labelWidth(labL, axisFontSize) + 10) : 10),
  };
  const plot = {
    left: m.left,
    top: m.top,
    width: Math.max(10, width - m.left - m.right),
    height: Math.max(10, height - m.top - m.bottom),
  };
  const xm = React.useMemo(
    () =>
      xModel(xs, plot.width, {
        layout: 'band',
        paddingInner: bandPadding,
        paddingOuter: bandPadding / 2,
        format: (_, i) => labels[i] ?? '',
      }),
    [xs, plot.width, bandPadding, labels],
  );
  const yl = linear(shown.l as [number, number], [plot.height, 0]);
  const yr = linear(shown.r as [number, number], [plot.height, 0]);
  const baseL = yl(Math.max(shown.l[0]!, Math.min(0, shown.l[1]!)));
  const absBase = plot.top + baseL;

  const barKeys = series.filter((_, k) => isBar(k));
  const groups = React.useMemo(() => {
    const vals = shown.v as number[][];
    const w = shown.w as number[];
    const dl = shown.l as [number, number];
    const ys = linear(dl, [plot.height, 0]);
    const b = plot.top + ys(Math.max(dl[0], Math.min(0, dl[1])));
    const idx = series.map((_, k) => k).filter((k) => specs[k]!.type === 'bar');
    return xm.positions.map((p, i) =>
      groupedBars({
        values: idx.map((k) => vals[k]![i] ?? NaN),
        weights: idx.map((k) => w[k] ?? 0),
        colors: idx.map((k) => series[k]!.color),
        keys: idx.map((k) => series[k]!.key),
        c: plot.left + p,
        band: xm.bandwidth,
        gap: barGap,
        maxWidth: maxBarWidth,
        scale: (v) => plot.top + ys(v),
        base: b,
        radius: barRadius,
        horizontal: false,
        sheen: sheen ? sheenHeight : 0,
      }),
    );
  }, [
    shown,
    xm,
    series,
    specs,
    plot.height,
    plot.top,
    plot.left,
    barGap,
    maxBarWidth,
    barRadius,
    sheen,
    sheenHeight,
  ]);

  const lineYs = series.map((_, k) => {
    if (isBar(k)) return [];
    const s = isRight(k) ? yr : yl;
    return (shown.v as number[][])[k]!.map((v) => (Number.isFinite(v) ? s(v) : NaN));
  });

  const panelFor = React.useCallback(
    (i: number) => (
      <TooltipBody
        title={labels[i]}
        rows={series
          .filter((s) => !hidden.has(s.key))
          .map((s) => ({
            key: s.key,
            name: s.name,
            color: s.color,
            shape: specs[s.index]!.type === 'bar' ? ('block' as const) : ('line' as const),
            value: (axisOf(specs[s.index]!) === 'right' ? fmtR : fmtL)(values[s.index]![i] ?? NaN),
          }))}
      />
    ),
    [labels, series, hidden, specs, values, fmtL, fmtR],
  );
  const panels = React.useMemo(
    () => (n <= tooltipPrerenderLimit ? Array.from({ length: n }, (_, i) => panelFor(i)) : null),
    [n, tooltipPrerenderLimit, panelFor],
  );
  const anchor = xm.positions.map((_, i) => {
    let top = Infinity;
    for (const r of groups[i] ?? []) if (r.d) top = Math.min(top, r.box.y - plot.top);
    series.forEach((s, k) => {
      if (isBar(k) || hidden.has(s.key)) return;
      const v = lineYs[k]![i]!;
      if (Number.isFinite(v)) top = Math.min(top, v);
    });
    return Number.isFinite(top) ? top : baseL;
  });
  const hover: HoverGeometry = {
    width,
    height,
    plot,
    orientation: 'x',
    positions: xm.positions,
    band: dim ? xm.bandwidth + (xm.step - xm.bandwidth) * 0.5 : 0,
    crosshair: false,
    markers: series
      .map((s, k) => ({ color: s.color, ys: lineYs[k]!, hidden: hidden.has(s.key), bar: isBar(k) }))
      .filter((mk) => !mk.bar),
    anchor,
  };
  const summary =
    ariaLabel ??
    summarize(
      '柱线组合图',
      typeof title === 'string' ? title : undefined,
      labels,
      series,
      values,
      fmtL,
    );

  const inPlot = (p: number) => p >= -1 && p <= plot.height + 1;
  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <Axes
          width={width}
          height={height}
          plot={plot}
          orientation="x"
          valueTicks={
            hasLeft
              ? ticksL.map((t, i) => ({ pos: yl(t), label: labL[i]! })).filter((t) => inPlot(t.pos))
              : []
          }
          rightTicks={
            hasRight
              ? ticksR.map((t, i) => ({ pos: yr(t), label: labR[i]! })).filter((t) => inPlot(t.pos))
              : null
          }
          catTicks={xm.ticks}
          baseline={baseL}
          grid={grid}
          gridDash={gridDash}
          fontSize={axisFontSize}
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
          {barKeys.length
            ? groups.map((g, i) => (
                <BarGroup
                  key={i}
                  index={i}
                  bars={g}
                  horizontal={false}
                  base={absBase}
                  sheenOpacity={sheenOpacity}
                />
              ))
            : null}
        </svg>
        <div className="aui-chart-marks">
          {series.map((s, k) => {
            if (isBar(k)) return null;
            const ys = lineYs[k]!;
            const gold = k === 0;
            return (
              <div
                key={s.key}
                className={cn('aui-chart-series', hidden.has(s.key) && 'is-hidden')}
                style={
                  {
                    '--delay': `${riseDelay + drawDelay + k * stagger}ms`,
                    '--dur': `${drawMs}ms`,
                  } as React.CSSProperties
                }
              >
                <div className="aui-chart-curtain aui-chart-anim">
                  <div className="aui-chart-curtain-in aui-chart-anim">
                    <svg width={width} height={height}>
                      <g transform={`translate(${plot.left} ${plot.top})`}>
                        <path
                          d={linePath(xm.positions, ys, curve)}
                          fill="none"
                          stroke={gold ? `url(#${id}-foil)` : s.color}
                          strokeWidth={lineWidth}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {markerRadius > 0
                          ? ys.map((yy, i) =>
                              Number.isFinite(yy) ? (
                                <circle
                                  key={i}
                                  className="aui-chart-marker"
                                  cx={xm.positions[i]}
                                  cy={yy}
                                  r={markerRadius}
                                  stroke={s.color}
                                />
                              ) : null,
                            )
                          : null}
                      </g>
                    </svg>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <HoverLayer
        geometry={hover}
        panels={panels}
        renderPanel={panelFor}
        tooltip={tooltip}
        label={`${typeof title === 'string' ? title : '柱线组合图'}：用方向键逐个查看数据`}
        onActiveChange={onActiveChange}
      />
    </>
  );
}
