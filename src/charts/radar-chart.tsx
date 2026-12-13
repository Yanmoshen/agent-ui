/*
 * RadarChart: one axis per dimension around a centre, one filled polygon per series. The
 * grid is polygons or circles with faint alternate bands; the first series is outlined in
 * gold foil with a soft glow, the others in the muted palette with low-opacity fills.
 *
 * Each series sits in its own layer that grows out of the centre on entry (a transform on
 * the layer, staggered by series). Hover picks the nearest axis: a dashed spoke and gold
 * ring markers (HTML, moved by transforms) and the tooltip list every series' value there.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { isEmpty, makeFormat, prepare, sameSeries, useHiddenSeries, useStable } from './core/data';
import { tickFormatter } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import { TooltipBody } from './core/hover';
import {
  axisAngle,
  deg,
  normAngle,
  polarPoint,
  polygonPath,
  rad,
  radarPoints,
  TAU,
  toPolar,
} from './core/polar';
import { PolarHover } from './core/polar-hover';
import { valueDomain, valueTicks, type XValue } from './core/scales';
import { ChartDefs, labelWidth, safeId } from './core/svg';
import { useTween } from './core/tween';
import type { ChartFrameProps, Datum, SeriesSpec } from './core/types';

export interface RadarStyleProps {
  /** Outer value of every axis (one number), or one per axis. Default: a nice shared max. */
  max?: number | readonly number[];
  /** Grid shape. Default 'polygon'. */
  gridShape?: 'polygon' | 'circle';
  /** Grid levels. Default 5. */
  levels?: number;
  /** Faint fill on every other band of the grid. Default true. */
  bands?: boolean;
  /** Values of the levels along the first axis (shared max only). Default true. */
  levelLabels?: boolean;
  /** Where the first axis points, degrees clockwise from 12 o'clock. Default 0. */
  startAngle?: number;
  /** Fill opacity of the areas; the first series' fill. Default 0.1 / 0.2. */
  fillOpacity?: number;
  firstFillOpacity?: number;
  /** Outline width; the first series'. Default 1.6 / 2.2. */
  strokeWidth?: number;
  firstStrokeWidth?: number;
  /** Point markers and their radius, px. Default true / 2.6. */
  markers?: boolean;
  markerRadius?: number;
  /** Distance of the axis names from the outer ring, px. Default 12. */
  axisLabelOffset?: number;
  /** First series in gold foil, with a soft glow. Default true / true. */
  foil?: boolean;
  glow?: boolean;
  /** Glow width, opacity and blur. Default 6 / 0.35 / 3. */
  glowWidth?: number;
  glowOpacity?: number;
  glowBlur?: number;
  /** Growth length, first delay and per-series stagger, ms. Default 900 / 100 / 140. */
  growMs?: number;
  growDelay?: number;
  stagger?: number;
  /** Ring markers on hover: ring radius, halo radius, ring stroke, px. Default 3.6 / 7 / 1.8. */
  ringRadius?: number;
  haloRadius?: number;
  ringWidth?: number;
}

export interface RadarChartProps extends ChartFrameProps, RadarStyleProps {
  /** Rows of data, one per axis (dimension). */
  data: readonly Datum[];
  /** Field of each row holding the axis name. Default `x`. */
  x?: string;
  /** The series to draw. */
  series: readonly SeriesSpec[];
  /** Label of an axis. */
  xFormat?: (value: XValue, index: number) => string;
  /** Label size, px. Default 11. */
  axisFontSize?: number;
  /** Grid dash pattern (the outer ring is solid). Default `2 4`. */
  gridDash?: string;
}

export function RadarChart(props: RadarChartProps) {
  const {
    data,
    x = 'x',
    series,
    title,
    description,
    card = true,
    height = 280,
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
  } = props;
  const stableSeries = useStable(series, sameSeries);
  const prepared = React.useMemo(() => prepare(data, x, stableSeries), [data, x, stableSeries]);
  const keys = React.useMemo(() => prepared.series.map((s) => s.key), [prepared]);
  const [hidden, toggle] = useHiddenSeries(keys);
  const format = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);
  const labels = React.useMemo(
    () => prepared.xs.map((v, i) => (xFormat ? xFormat(v, i) : String(v))),
    [prepared, xFormat],
  );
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
        caption: typeof title === 'string' ? title : '雷达图',
        columns: ['', ...prepared.series.map((s) => s.name)],
        rows: labels.map((l, i) => [l, ...prepared.values.map((r) => format(r[i] ?? NaN))]),
      }
    : null;
  return (
    <ChartContainer
      kind="radar"
      title={title}
      description={description}
      card={card}
      height={height}
      width={width}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={isEmpty(prepared.values) || labels.length < 3}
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
        <RadarPlot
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

function RadarPlot({
  ctx,
  prepared,
  labels,
  hidden,
  format,
  max,
  gridShape = 'polygon',
  levels = 5,
  bands = true,
  levelLabels = true,
  startAngle = 0,
  fillOpacity = 0.1,
  firstFillOpacity = 0.2,
  strokeWidth = 1.6,
  firstStrokeWidth = 2.2,
  markers = true,
  markerRadius = 2.6,
  axisLabelOffset = 12,
  foil = true,
  glow = true,
  glowWidth = 6,
  glowOpacity = 0.35,
  glowBlur = 3,
  growMs = 900,
  growDelay = 100,
  stagger = 140,
  ringRadius = 3.6,
  haloRadius = 7,
  ringWidth = 1.8,
  axisFontSize = 11,
  gridDash = '2 4',
  tooltip = true,
  updateMs = 600,
  ariaLabel,
  title,
  valueFormat,
  onActiveChange,
}: RadarChartProps & {
  ctx: PlotContext;
  prepared: ReturnType<typeof prepare>;
  labels: string[];
  hidden: ReadonlySet<string>;
  format: (v: number) => string;
}) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const { series, values } = prepared;
  const n = labels.length;
  const start = rad(startAngle);
  const L = Math.max(1, Math.round(levels));

  // per-axis outer values: given, or one nice max over the visible series
  const target = React.useMemo(() => {
    const vis = values.filter((_, k) => !hidden.has(series[k]!.key));
    const shared = valueDomain(vis.length ? vis : values, { tickCount: L })[1];
    const m = labels.map((_, i) =>
      typeof max === 'number' ? max : Array.isArray(max) ? (max[i] ?? shared) : shared,
    );
    return { v: values, m };
  }, [values, hidden, series, labels, max, L]);
  const shown = useTween(target, updateMs, motion);
  const sharedMax = typeof max === 'number' || !Array.isArray(max);
  const levelValues = React.useMemo(
    () => Array.from({ length: L }, (_, k) => ((target.m[0] ?? 1) * (k + 1)) / L),
    [target.m, L],
  );
  const tickFmt = React.useMemo(
    () =>
      typeof valueFormat === 'function'
        ? valueFormat
        : tickFormatter(valueTicks([0, target.m[0] ?? 1], L), valueFormat),
    [valueFormat, target.m, L],
  );

  // room for the axis names
  const lw = labelWidth(labels, axisFontSize) + axisLabelOffset + 6;
  const lh = axisFontSize + axisLabelOffset + 4;
  const R = Math.max(20, Math.min(width / 2 - lw, height / 2 - lh));
  const cx = width / 2;
  const cy = height / 2;
  const angles = labels.map((_, i) => axisAngle(i, n, start));
  const ring = (r: number) =>
    gridShape === 'circle'
      ? `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx} ${cy + r}A${r} ${r} 0 1 1 ${cx} ${cy - r}Z`
      : polygonPath(angles.map((a) => polarPoint(cx, cy, r, a)));

  const pts = (shown.v as number[][]).map((r) =>
    radarPoints(r, shown.m as number[], cx, cy, R, start),
  );
  const finalPts = target.v.map((r) => radarPoints(r, target.m, cx, cy, R, start));

  // hover: nearest axis; rings at each series' point on it, a spoke along it
  const geom = React.useRef({ cx, cy, R, n, start, finalPts, hidden, series });
  React.useLayoutEffect(() => {
    geom.current = { cx, cy, R, n, start, finalPts, hidden, series };
  });
  const hoverRef = React.useRef<HTMLSpanElement>(null);
  const spokeRef = React.useRef<HTMLSpanElement>(null);
  const ringsRef = React.useRef<HTMLSpanElement>(null);
  const hit = React.useCallback((x: number, y: number) => {
    const g = geom.current;
    const p = toPolar(x, y, g.cx, g.cy);
    if (p.radius > g.R + 24) return -1;
    return Math.round(normAngle(p.angle - g.start) / (TAU / g.n)) % g.n;
  }, []);
  const anchor = React.useCallback((i: number) => {
    const g = geom.current;
    const k = g.series.findIndex((s) => !g.hidden.has(s.key));
    return g.finalPts[Math.max(0, k)]?.[i] ?? ([g.cx, g.cy] as [number, number]);
  }, []);
  const onActive = React.useCallback((i: number) => {
    const g = geom.current;
    if (i < 0) {
      hoverRef.current?.classList.remove('is-active');
      return;
    }
    if (spokeRef.current)
      spokeRef.current.style.transform = `rotate(${deg(axisAngle(i, g.n, g.start)).toFixed(2)}deg)`;
    const rings = ringsRef.current?.children;
    if (rings)
      g.series.forEach((s, k) => {
        const el = rings[k] as HTMLElement | undefined;
        const p = g.finalPts[k]?.[i];
        if (!el || !p) return;
        el.style.transform = `translate3d(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px,0)`;
        el.style.opacity = g.hidden.has(s.key) ? '0' : '';
      });
    hoverRef.current?.classList.add('is-active');
  }, []);

  const panels = React.useMemo(
    () =>
      labels.map((l, i) => (
        <TooltipBody
          title={l}
          rows={series
            .filter((s) => !hidden.has(s.key))
            .map((s) => ({
              key: s.key,
              name: s.name,
              color: s.color,
              shape: 'line' as const,
              value: format(values[s.index]![i] ?? NaN),
            }))}
        />
      )),
    [labels, series, hidden, values, format],
  );

  const summary =
    ariaLabel ??
    `${typeof title === 'string' ? `${title}，` : ''}雷达图，${labels.length} 个维度（${labels.join('、')}），${series
      .map((s) => {
        const row = values[s.index] ?? [];
        let hi = -1;
        let lo = -1;
        row.forEach((v, i) => {
          if (!Number.isFinite(v)) return;
          if (hi < 0 || v > row[hi]!) hi = i;
          if (lo < 0 || v < row[lo]!) lo = i;
        });
        return hi < 0
          ? `${s.name}无数据`
          : `${s.name}最高 ${format(row[hi]!)}（${labels[hi]}），最低 ${format(row[lo]!)}（${labels[lo]}）`;
      })
      .join('；')}。`;
  const gold = (k: number) => k === 0 && foil;
  const fs = { fontSize: axisFontSize };

  return (
    <>
      <div className="aui-chart-surface aui-chart-polar" role="img" aria-label={summary}>
        <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
          <ChartDefs id={id} width={width} height={height} glowBlur={glowBlur} />
          <g className="aui-chart-ax">
            {bands
              ? Array.from({ length: L }, (_, k) =>
                  (L - k) % 2 === 1 ? (
                    <path
                      key={`b${k}`}
                      className="aui-chart-band"
                      fillRule="evenodd"
                      d={`${ring((R * (k + 1)) / L)}${k > 0 ? ring((R * k) / L) : ''}`}
                    />
                  ) : null,
                )
              : null}
            {Array.from({ length: L }, (_, k) => (
              <path
                key={`l${k}`}
                className="aui-chart-gridline is-round"
                d={ring((R * (k + 1)) / L)}
                strokeDasharray={k === L - 1 ? undefined : gridDash}
              />
            ))}
            {angles.map((a, i) => {
              const [x2, y2] = polarPoint(cx, cy, R, a);
              return (
                <line key={`s${i}`} className="aui-chart-spoke" x1={cx} y1={cy} x2={x2} y2={y2} />
              );
            })}
            {labels.map((l, i) => {
              const a = angles[i]!;
              const [x, y] = polarPoint(cx, cy, R + axisLabelOffset, a);
              const s = Math.sin(a);
              const c = Math.cos(a);
              return (
                <text
                  key={`a${i}`}
                  className="aui-chart-axname"
                  x={x}
                  y={y}
                  dy={c > 0.5 ? '0' : c < -0.5 ? '0.72em' : '0.34em'}
                  textAnchor={s > 0.2 ? 'start' : s < -0.2 ? 'end' : 'middle'}
                  style={fs}
                >
                  {l}
                </text>
              );
            })}
          </g>
        </svg>
        {series.map((s, k) => {
          const p = pts[k] ?? [];
          const d = polygonPath(p);
          return (
            <svg
              key={s.key}
              className={cn(
                'aui-chart-series aui-chart-radar aui-chart-anim',
                hidden.has(s.key) && 'is-hidden',
              )}
              width={width}
              height={height}
              aria-hidden="true"
              style={
                {
                  '--i': k,
                  '--dur': `${growMs}ms`,
                  '--delay': `${growDelay}ms`,
                  '--stagger': `${stagger}ms`,
                  transformOrigin: `${cx}px ${cy}px`,
                } as React.CSSProperties
              }
            >
              <path
                d={d}
                fill={s.color}
                fillOpacity={k === 0 ? firstFillOpacity : fillOpacity}
                stroke="none"
              />
              {gold(k) && glow ? (
                <path
                  d={d}
                  fill="none"
                  stroke={`url(#${id}-foil)`}
                  strokeWidth={glowWidth}
                  opacity={glowOpacity}
                  filter={`url(#${id}-glow)`}
                  strokeLinejoin="round"
                />
              ) : null}
              <path
                d={d}
                fill="none"
                stroke={gold(k) ? `url(#${id}-foil)` : s.color}
                strokeWidth={k === 0 ? firstStrokeWidth : strokeWidth}
                strokeLinejoin="round"
              />
              {markers
                ? p.map((q, i) => (
                    <circle
                      key={i}
                      className="aui-chart-marker"
                      cx={q[0]}
                      cy={q[1]}
                      r={markerRadius}
                      style={{ stroke: s.color }}
                    />
                  ))
                : null}
            </svg>
          );
        })}
        {sharedMax && levelLabels ? (
          <svg
            className="aui-chart-axes aui-chart-rlabels"
            width={width}
            height={height}
            aria-hidden="true"
          >
            <g className="aui-chart-ax">
              {levelValues.map((v, k) => {
                const [x, y] = polarPoint(cx, cy, (R * (k + 1)) / L, start);
                return (
                  <text
                    key={k}
                    className="aui-chart-halo"
                    x={x + 4}
                    y={y}
                    dy="0.9em"
                    style={{ fontSize: axisFontSize - 1.5 }}
                  >
                    {tickFmt(v)}
                  </text>
                );
              })}
            </g>
          </svg>
        ) : null}
        <span
          ref={hoverRef}
          className="aui-chart-hover"
          aria-hidden="true"
          style={{ left: 0, top: 0, width, height }}
        >
          <span
            ref={spokeRef}
            className="aui-chart-pspoke"
            style={{ left: cx, top: cy - R, height: R }}
          />
          <span ref={ringsRef}>
            {series.map((s) => (
              <span
                key={s.key}
                className="aui-chart-ring"
                style={
                  {
                    '--c': s.color,
                    '--r': `${ringRadius}px`,
                    '--halo': `${haloRadius}px`,
                    '--rw': `${ringWidth}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </span>
        </span>
      </div>
      <PolarHover
        width={width}
        height={height}
        hit={hit}
        count={n}
        anchor={anchor}
        panels={panels}
        tooltip={tooltip}
        label={`${typeof title === 'string' ? title : '雷达图'}：用方向键逐个查看各维度`}
        onActive={onActive}
        onActiveChange={onActiveChange}
      />
    </>
  );
}
