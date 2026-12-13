/*
 * The shared plot behind LineChart, AreaChart and StackedAreaChart: series as SVG paths
 * on a point (category), time or number x axis; the first series in gold foil with a soft
 * glow (and, for lines, a gold area fade). Each series sits in its own layer, revealed
 * left to right by a transform "curtain" (compositor only); hover, tooltip and keyboard
 * come from HoverLayer; data and legend changes ease through useTween.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import {
  isEmpty,
  makeFormat,
  prepare,
  sameSeries,
  sameXs,
  summarize,
  useHiddenSeries,
  useStable,
} from './core/data';
import { formatPercent, tickFormatter } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import { HoverLayer, TooltipBody, type HoverGeometry } from './core/hover';
import { linear, valueDomain, valueTicks, xModel, type XValue } from './core/scales';
import { stackValues } from './core/stack';
import { decimate } from './core/decimate';
import { areaPath, Axes, ChartDefs, labelWidth, linePath, safeId, type Curve } from './core/svg';
import { useTween } from './core/tween';
import type { ChartBaseProps } from './core/types';

export interface LineStyleProps {
  /** Line shape. Default `smooth` (monotone, never overshoots the data). */
  curve?: Curve;
  /** Point markers: none, the last point of each series, or every point (≤ 200 points). Default `end`. */
  markers?: 'none' | 'end' | 'all';
  /** Marker radius, px. Default 3.2. */
  markerRadius?: number;
  /** Stroke width of the first (gold) series, px. Default 2.6. */
  primaryWidth?: number;
  /** Stroke width of the other series, px. Default 1.8. */
  strokeWidth?: number;
  /** Draw the first series with the gold foil gradient. Default true. */
  foil?: boolean;
  /** Soft glow under the first series. Default true. */
  glow?: boolean;
  /** Glow stroke width, px. Default 6. */
  glowWidth?: number;
  /** Glow opacity. Default 0.35. */
  glowOpacity?: number;
  /** Glow blur (stdDeviation), px. Default 3. */
  glowBlur?: number;
  /** Top opacity of the area fade. Default 0.32. */
  areaOpacity?: number;
  /** Line draw-in length, ms. Default 1100. */
  drawMs?: number;
  /** Delay between series, ms. Default 90. */
  stagger?: number;
  /** Area fade-in delay and length, ms (LineChart's gold area). Default 600 / 700. */
  areaDelay?: number;
  areaMs?: number;
  /** Ring markers on hover: ring radius, halo radius, ring stroke, px. Default 3.6 / 7 / 1.8. */
  ringRadius?: number;
  haloRadius?: number;
  ringWidth?: number;
}

export type LineFamilyProps = ChartBaseProps & LineStyleProps;

interface Mode {
  kind: string;
  label: string;
  /** Which series get an area: none, the first (gold fade), or all. */
  areas: 'none' | 'first' | 'all';
  stacked: boolean;
  normalize: boolean;
}

const MAX_MARKERS = 200;

export function LineFamily(props: LineFamilyProps & { mode: Mode }) {
  const {
    data,
    x = 'x',
    series,
    title,
    description,
    card = true,
    height = 240,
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
    mode,
  } = props;
  const stableSeries = useStable(series, sameSeries);
  const prepared = React.useMemo(() => prepare(data, x, stableSeries), [data, x, stableSeries]);
  const keys = React.useMemo(() => prepared.series.map((s) => s.key), [prepared]);
  const [hidden, toggle] = useHiddenSeries(keys);
  const format = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);
  // labels on demand: a 5,000-point line needs only the hovered one and a few for the summary
  const xFormat = props.xFormat;
  const labelAt = React.useCallback(
    (i: number) => xLabel(prepared.xs[i] ?? '', i, xFormat),
    [prepared, xFormat],
  );
  const empty = isEmpty(prepared.values);
  const shape = mode.areas === 'all' ? 'block' : 'line';
  const legendItems: LegendItem[] | null =
    (legend ?? prepared.series.length > 1)
      ? prepared.series.map((s) => ({
          key: s.key,
          name: s.name,
          color: s.color,
          shape,
          hidden: hidden.has(s.key),
        }))
      : null;
  const table = dataTable
    ? {
        caption: typeof title === 'string' ? title : mode.label,
        columns: ['', ...prepared.series.map((s) => s.name)],
        rows: prepared.xs.map((_, i) => [
          labelAt(i),
          ...prepared.values.map((r) => format(r[i] ?? NaN)),
        ]),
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
      empty={empty}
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
        <LinePlot
          {...props}
          ctx={ctx}
          prepared={prepared}
          labelAt={labelAt}
          hidden={hidden}
          format={format}
        />
      )}
    </ChartContainer>
  );
}

function xLabel(v: XValue, i: number, f?: (v: XValue, i: number) => string) {
  if (f) return f(v, i);
  if (v instanceof Date) return `${v.getMonth() + 1}月${v.getDate()}日`;
  return String(v);
}

function LinePlot({
  ctx,
  prepared,
  labelAt,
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
  xFormat,
  curve = 'smooth',
  markers = 'end',
  markerRadius = 3.2,
  primaryWidth = 2.6,
  strokeWidth = 1.8,
  foil = true,
  glow = true,
  glowWidth = 6,
  glowOpacity = 0.35,
  glowBlur = 3,
  areaOpacity = 0.32,
  drawMs = 1100,
  stagger = 90,
  areaDelay = 600,
  areaMs = 700,
  ringRadius = 3.6,
  haloRadius = 7,
  ringWidth = 1.8,
  tooltip = true,
  tooltipPrerenderLimit = 60,
  updateMs = 600,
  ariaLabel,
  title,
  valueFormat,
  onActiveChange,
}: LineFamilyProps & {
  mode: Mode;
  ctx: PlotContext;
  prepared: ReturnType<typeof prepare>;
  labelAt: (index: number) => string;
  hidden: ReadonlySet<string>;
  format: (v: number) => string;
}) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const { values } = prepared;
  const series = useStable(prepared.series, sameSeries);
  // new rows with the same x values (a data update) keep the axis and its positions
  const xs = useStable(prepared.xs, sameXs);
  const n = xs.length;

  // ---- target state (data space), eased on change ----
  const target = React.useMemo(() => {
    const w = series.map((s) => (hidden.has(s.key) ? 0 : 1));
    let d: [number, number];
    if (mode.normalize) d = [0, 1];
    else if (mode.stacked) {
      const st = stackValues(values, { weights: w });
      d = valueDomain([...st.y1, ...st.y0], { tickCount, min: yMin, max: yMax });
    } else {
      const vis = values.filter((_, k) => w[k]);
      d = valueDomain(vis, {
        tickCount,
        min: yMin,
        max: yMax,
        includeZero: mode.areas !== 'none',
      });
    }
    return { v: values, w, d };
  }, [values, series, hidden, mode, tickCount, yMin, yMax]);
  const shown = useTween(target, updateMs, motion);

  // ---- layout ----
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
  const m = {
    top: margin?.top ?? 12,
    right: margin?.right ?? 14,
    bottom: margin?.bottom ?? 26,
    left: margin?.left ?? Math.max(24, labelWidth(tickLabels, axisFontSize) + 10),
  };
  const plot = {
    left: m.left,
    top: m.top,
    width: Math.max(10, width - m.left - m.right),
    height: Math.max(10, height - m.top - m.bottom),
  };
  // positions do not depend on the label format (an inline xFormat must not recompute them)
  const xm = React.useMemo(() => xModel(xs, plot.width, { layout: 'point' }), [xs, plot.width]);
  // xFormat labels categories (and tooltips); time and number axes keep their own tick labels
  const xTicks = React.useMemo(
    () =>
      xFormat && xm.kind === 'point'
        ? xModel(xs, plot.width, { layout: 'point', format: xFormat }).ticks
        : xm.ticks,
    [xm, xs, plot.width, xFormat],
  );
  const pos = xm.positions;
  const y = linear(shown.d as [number, number], [plot.height, 0]);
  const baseline = y(Math.max(shown.d[0]!, Math.min(0, shown.d[1]!)));

  // ---- geometry per series (plot space) ----
  const geo = React.useMemo(() => {
    const vals = shown.v as number[][];
    const w = shown.w as number[];
    if (mode.stacked) {
      const st = stackValues(vals, { weights: w, normalize: mode.normalize });
      return series.map((_, k) => ({
        top: st.y1[k]!.map(y),
        bottom: st.y0[k]!.map(y),
        raw: vals[k]!,
      }));
    }
    return series.map((_, k) => ({
      top: vals[k]!.map((v) => (Number.isFinite(v) ? y(v) : NaN)),
      bottom: vals[k]!.map(() => baseline),
      raw: vals[k]!,
    }));
    // y is derived from shown.d and plot.height
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, series, mode, plot.height, baseline]);

  // ---- tooltip panels (from the real values, not the eased ones) ----
  const totals = React.useMemo(
    () => (mode.stacked ? stackValues(values, { weights: target.w }).sums : null),
    [mode.stacked, values, target.w],
  );
  const panelFor = React.useCallback(
    (i: number) => {
      const rows = series
        .filter((s) => !hidden.has(s.key))
        .map((s) => {
          const v = values[s.index]![i] ?? NaN;
          const share = mode.normalize && totals ? v / (totals[i] || 1) : NaN;
          return {
            key: s.key,
            name: s.name,
            color: s.color,
            shape: (mode.areas === 'all' ? 'block' : 'line') as 'block' | 'line',
            value: mode.normalize ? `${formatPercent(share)} · ${format(v)}` : format(v),
          };
        });
      const t =
        mode.stacked && totals ? `${labelAt(i)} · 合计 ${format(totals[i] ?? 0)}` : labelAt(i);
      return <TooltipBody title={t} rows={rows} />;
    },
    [series, hidden, values, mode, totals, labelAt, format],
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
    positions: pos,
    band: 0,
    crosshair: true,
    markers: series.map((s, k) => ({
      color: s.color,
      ys: geo[k]!.top,
      hidden: hidden.has(s.key),
    })),
    anchor: pos.map((_, i) => {
      let top = Infinity;
      series.forEach((s, k) => {
        if (hidden.has(s.key)) return;
        const v = geo[k]!.top[i]!;
        if (Number.isFinite(v) && v < top) top = v;
      });
      return Number.isFinite(top) ? top : plot.height / 2;
    }),
  };

  const summary = React.useMemo(
    () =>
      ariaLabel ??
      summarize(
        mode.label,
        typeof title === 'string' ? title : undefined,
        labelAt,
        series,
        values,
        format,
      ),
    [ariaLabel, mode.label, title, labelAt, series, values, format],
  );

  const fades = series.map(
    (s, k) =>
      [
        s.color,
        mode.stacked ? (k === 0 ? 0.62 : 0.5) : k === 0 ? areaOpacity : areaOpacity * 0.62,
      ] as const,
  );
  const goldFoil = (k: number) => k === 0 && foil;
  const strokeOf = (k: number) => (goldFoil(k) ? `url(#${id}-foil)` : series[k]!.color);
  const showAll = markers === 'all' && n <= MAX_MARKERS;
  // dense data: draw the min / max envelope per pixel (hover still uses every point)
  const dense = n > plot.width * 1.5;
  const drawCurve: Curve = dense ? 'straight' : curve;
  const paths = React.useMemo(
    () =>
      geo.map((g, k) => {
        let p = { x: pos, top: g.top, bottom: g.bottom };
        if (dense) {
          const idx = decimate(pos, g.top);
          p = {
            x: idx.map((i) => pos[i]!),
            top: idx.map((i) => g.top[i]!),
            bottom: idx.map((i) => g.bottom[i]!),
          };
        }
        return {
          ...p,
          line: linePath(p.x, p.top, drawCurve),
          area:
            mode.areas === 'all' || (mode.areas === 'first' && k === 0)
              ? areaPath(p.x, p.bottom, p.top, drawCurve)
              : '',
        };
      }),
    [geo, pos, dense, drawCurve, mode.areas],
  );

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <Axes
          width={width}
          height={height}
          plot={plot}
          orientation="x"
          valueTicks={ticks
            .map((t, i) => ({ pos: y(t), label: tickLabels[i]! }))
            .filter((t) => t.pos >= -1 && t.pos <= plot.height + 1)}
          catTicks={xTicks}
          baseline={baseline}
          grid={grid}
          gridDash={gridDash}
          fontSize={axisFontSize}
        >
          <ChartDefs id={id} width={width} height={height} glowBlur={glowBlur} fades={fades} />
        </Axes>
        <div className="aui-chart-marks">
          {mode.areas === 'first' && series[0] ? (
            <div
              className={cn('aui-chart-series', hidden.has(series[0].key) && 'is-hidden')}
              style={{ '--delay': `${areaDelay}ms`, '--dur': `${areaMs}ms` } as React.CSSProperties}
            >
              <div className="aui-chart-fade aui-chart-anim">
                <svg width={width} height={height}>
                  <path
                    transform={`translate(${plot.left} ${plot.top})`}
                    d={paths[0]!.area}
                    fill={`url(#${id}-fade-0)`}
                  />
                </svg>
              </div>
            </div>
          ) : null}
          {series.map((s, k) => {
            const g = geo[k]!;
            const p = paths[k]!;
            const line = p.line;
            const last = lastFinite(g.top);
            return (
              <div
                key={s.key}
                className={cn('aui-chart-series', hidden.has(s.key) && 'is-hidden')}
                style={
                  { '--delay': `${k * stagger}ms`, '--dur': `${drawMs}ms` } as React.CSSProperties
                }
              >
                <div className="aui-chart-curtain aui-chart-anim">
                  <div className="aui-chart-curtain-in aui-chart-anim">
                    <svg width={width} height={height}>
                      <g transform={`translate(${plot.left} ${plot.top})`}>
                        {mode.areas === 'all' ? (
                          <path d={p.area} fill={`url(#${id}-fade-${k})`} />
                        ) : null}
                        {k === 0 && glow && !dense ? (
                          <path
                            d={line}
                            fill="none"
                            stroke={strokeOf(0)}
                            strokeWidth={glowWidth}
                            opacity={glowOpacity}
                            filter={`url(#${id}-glow)`}
                          />
                        ) : null}
                        <path
                          d={line}
                          fill="none"
                          stroke={strokeOf(k)}
                          strokeWidth={k === 0 ? primaryWidth : strokeWidth}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {showAll ? (
                          g.top.map((yy, i) =>
                            Number.isFinite(yy) ? (
                              <circle
                                key={i}
                                className="aui-chart-marker"
                                cx={pos[i]}
                                cy={yy}
                                r={markerRadius}
                                stroke={s.color}
                              />
                            ) : null,
                          )
                        ) : markers === 'end' && last >= 0 ? (
                          <circle
                            className="aui-chart-marker"
                            cx={pos[last]}
                            cy={g.top[last]}
                            r={markerRadius}
                            stroke={s.color}
                          />
                        ) : null}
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
        label={`${typeof title === 'string' ? title : mode.label}：用方向键逐个查看数据`}
        ringRadius={ringRadius}
        haloRadius={haloRadius}
        ringWidth={ringWidth}
        onActiveChange={onActiveChange}
      />
    </>
  );
}

function lastFinite(a: readonly number[]) {
  for (let i = a.length - 1; i >= 0; i--) if (Number.isFinite(a[i]!)) return i;
  return -1;
}
