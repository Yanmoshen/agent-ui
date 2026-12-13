/*
 * PolarBarChart: one bar per category around a circle, its length from the value, out
 * from a small hub; grouped (series side by side within a category's angle) or stacked.
 * Dashed rings mark the value ticks, category names sit around the outside.
 *
 * Entrance: each category's bars bloom out from the centre one after another. Hover dims
 * every other category with one HTML veil (a conic gradient with a clear wedge) turned to
 * the hovered category by a transform, so the bars themselves never restyle.
 */
import * as React from 'react';
import {
  isEmpty,
  makeFormat,
  prepare,
  sameSeries,
  summarize,
  useHiddenSeries,
  useStable,
} from './core/data';
import { tickFormatter } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import { TooltipBody } from './core/hover';
import { arcBounds, arcPath, deg, normAngle, polarPoint, rad, toPolar } from './core/polar';
import { PolarHover } from './core/polar-hover';
import { linear, valueDomain, valueTicks } from './core/scales';
import { stackValues } from './core/stack';
import { ChartDefs, labelWidth, safeId } from './core/svg';
import { useTween } from './core/tween';
import type { ChartFrameProps, Datum, SeriesSpec } from './core/types';
import type { XValue } from './core/scales';

export interface PolarBarStyleProps {
  /** Stack the series (one bar per category) instead of setting them side by side. */
  stacked?: boolean;
  /** Hub size as a share of the radius. Default 0.2. */
  innerRadius?: number;
  /** Where the circle starts and ends, degrees clockwise from 12 o'clock. Default 0 / 360. */
  startAngle?: number;
  endAngle?: number;
  /** Share of each category's angle left empty (0–0.9). Default 0.22. */
  bandPadding?: number;
  /** Gap between side-by-side bars, px. Default 1.5. */
  barGap?: number;
  /** Gap between stacked segments, px. Default 1.5. */
  segmentGap?: number;
  /** Corner rounding at the bar's outer end, px. Default 3. */
  cornerRadius?: number;
  /** Category names around the circle. Default true. */
  angleLabels?: boolean;
  /** Distance of those names from the outer ring, px. Default 10. */
  angleLabelOffset?: number;
  /** Value numbers on the rings (along the start spoke). Default true. */
  radialLabels?: boolean;
  /** Faint radial lines between categories. Default true. */
  spokes?: boolean;
  /** First series in gold foil, with a soft glow. Default true / true. */
  foil?: boolean;
  glow?: boolean;
  /** Glow blur, px. Default 3. */
  glowBlur?: number;
  /** Bloom length, first delay and per-category stagger, ms. Default 760 / 120 / 45. */
  growMs?: number;
  growDelay?: number;
  stagger?: number;
  /** Peak of the bloom before it settles (1 = none). Default 1.03. */
  overshoot?: number;
  /** Dim the other categories while hovering. Default true. */
  dim?: boolean;
}

export interface PolarBarChartProps extends ChartFrameProps, PolarBarStyleProps {
  /** Rows of data, one per category. */
  data: readonly Datum[];
  /** Field of each row holding its category. Default `x`. */
  x?: string;
  /** The series to draw. */
  series: readonly SeriesSpec[];
  /** Label of a category. */
  xFormat?: (value: XValue, index: number) => string;
  /** About how many value rings. Default 4. */
  tickCount?: number;
  /** Fixed value at the outer ring. */
  yMax?: number;
  /** Dashed value rings. Default true. */
  grid?: boolean;
  /** Ring dash pattern. Default `2 4`. */
  gridDash?: string;
  /** Label size, px. Default 10.5. */
  axisFontSize?: number;
}

export function PolarBarChart(props: PolarBarChartProps) {
  const {
    data,
    x = 'x',
    series,
    title,
    description,
    card = true,
    height = 300,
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
        caption: typeof title === 'string' ? title : '极坐标柱状图',
        columns: ['', ...prepared.series.map((s) => s.name)],
        rows: labels.map((l, i) => [l, ...prepared.values.map((r) => format(r[i] ?? NaN))]),
      }
    : null;
  return (
    <ChartContainer
      kind="polar-bar"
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
        <PolarBarPlot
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

function PolarBarPlot({
  ctx,
  prepared,
  labels,
  hidden,
  format,
  stacked = false,
  innerRadius = 0.2,
  startAngle = 0,
  endAngle = 360,
  bandPadding = 0.22,
  barGap = 1.5,
  segmentGap = 1.5,
  cornerRadius = 3,
  angleLabels = true,
  angleLabelOffset = 10,
  radialLabels = true,
  spokes = true,
  foil = true,
  glow = true,
  glowBlur = 3,
  growMs = 760,
  growDelay = 120,
  stagger = 45,
  overshoot = 1.03,
  dim = true,
  tickCount = 4,
  yMax,
  grid = true,
  gridDash = '2 4',
  axisFontSize = 10.5,
  tooltip = true,
  updateMs = 600,
  ariaLabel,
  title,
  valueFormat,
  onActiveChange,
}: PolarBarChartProps & {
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
  const a0 = rad(startAngle);
  const sweep = Math.max(0.05, Math.min(360, endAngle - startAngle)) * (Math.PI / 180);
  const step = sweep / Math.max(1, n);
  const band = step * (1 - Math.max(0, Math.min(0.9, bandPadding)));

  const target = React.useMemo(() => {
    const w = series.map((s) => (hidden.has(s.key) ? 0 : 1));
    const d = stacked
      ? valueDomain([stackValues(values, { weights: w }).y1.flat()], { tickCount, max: yMax })
      : valueDomain(
          values.filter((_, k) => w[k]),
          { tickCount, max: yMax },
        );
    return { v: values, w, d: [Math.max(0, d[0]), d[1]] };
  }, [values, series, hidden, stacked, tickCount, yMax]);
  const shown = useTween(target, updateMs, motion);
  const ticks = React.useMemo(
    () => valueTicks(target.d as [number, number], tickCount).filter((t) => t >= 0),
    [target.d, tickCount],
  );
  const tickFmt = React.useMemo(
    () => (typeof valueFormat === 'function' ? valueFormat : tickFormatter(ticks, valueFormat)),
    [ticks, valueFormat],
  );

  // the circle: room for the category names all round
  const every = Math.max(1, Math.ceil(n / 24));
  const lw = angleLabels ? labelWidth(labels, axisFontSize) + angleLabelOffset + 4 : 6;
  const lh = angleLabels ? axisFontSize + angleLabelOffset + 4 : 6;
  const b = arcBounds(a0, a0 + sweep, 1);
  const R = Math.max(
    20,
    Math.min((width - 2 * lw) / (b.right - b.left), (height - 2 * lh) / (b.bottom - b.top)),
  );
  const cx = width / 2 - (R * (b.left + b.right)) / 2;
  const cy = height / 2 - (R * (b.top + b.bottom)) / 2;
  const r0 = R * Math.max(0, Math.min(0.8, innerRadius));
  const dd = shown.d as [number, number];
  const rs = linear(dd, [r0, R]);
  const rt = linear(target.d as [number, number], [r0, R]);

  const vals = shown.v as number[][];
  const w = shown.w as number[];
  const W = w.reduce((p, q) => p + q, 0);
  const st = stacked ? stackValues(vals, { weights: w }) : null;
  const groups = labels.map((_, i) => {
    const c = a0 + step * (i + 0.5);
    const bars: { key: string; k: number; d: string }[] = [];
    if (st) {
      let top = -1;
      st.y1.forEach((r, k) => {
        if ((r[i] ?? 0) - (st.y0[k]![i] ?? 0) > 1e-9) top = k;
      });
      st.y0.forEach((r, k) => {
        if (!series[k]) return;
        const lo = r[i] ?? 0;
        const hi = st.y1[k]![i] ?? 0;
        if (!(hi - lo > 1e-9)) return;
        const inner = rs(lo) + (lo > 0 ? segmentGap : 0);
        const outer = rs(hi);
        bars.push({
          key: series[k].key,
          k,
          d: arcPath(inner, outer, c - band / 2, c + band / 2, 0, k === top ? cornerRadius : 1),
        });
      });
    } else if (W > 0.001) {
      let at = c - band / 2;
      vals.forEach((r, k) => {
        const span = (band * (w[k] ?? 0)) / W;
        const v = r[i] ?? NaN;
        if (series[k] && span > 1e-4 && Number.isFinite(v) && v > 0)
          bars.push({
            key: series[k].key,
            k,
            d: arcPath(r0, rs(v), at, at + span, W > 1.001 ? barGap : 0, cornerRadius),
          });
        at += span;
      });
    }
    return { c, bars };
  });

  // where the tooltip points from the keyboard: the outer end of each category's bars
  const anchors = labels.map((_, i) => {
    const tops = stacked
      ? [values.reduce((s, r, k) => s + (target.w[k] ? Math.max(0, r[i] ?? 0) : 0), 0)]
      : values.map((r, k) => (target.w[k] ? (r[i] ?? 0) : 0));
    const top = Math.max(0, ...tops.filter(Number.isFinite));
    return polarPoint(cx, cy, top > 0 ? rt(top) : R * 0.6, a0 + step * (i + 0.5));
  });
  const glowPath = groups
    .flatMap((g) => g.bars.filter((r) => r.k === 0 && r.d).map((r) => r.d))
    .join('');
  const geom = React.useRef({ cx, cy, R, a0, step, n, sweep, anchors });
  React.useLayoutEffect(() => {
    geom.current = { cx, cy, R, a0, step, n, sweep, anchors };
  });
  const veilRef = React.useRef<HTMLSpanElement>(null);
  const hit = React.useCallback((x: number, y: number) => {
    const g = geom.current;
    const p = toPolar(x, y, g.cx, g.cy);
    if (p.radius > g.R + 8) return -1;
    const off = normAngle(p.angle - g.a0);
    if (off > g.sweep) return -1;
    return Math.min(g.n - 1, Math.floor(off / g.step));
  }, []);
  const anchor = React.useCallback(
    (i: number) => geom.current.anchors[i] ?? ([0, 0] as [number, number]),
    [],
  );
  const onActive = React.useCallback((i: number) => {
    const el = veilRef.current;
    if (!el) return;
    if (i < 0) {
      el.classList.remove('is-active');
      return;
    }
    const g = geom.current;
    el.style.transform = `rotate(${deg(g.a0 + g.step * (i + 0.5)).toFixed(2)}deg)`;
    el.classList.add('is-active');
  }, []);

  const panels = React.useMemo(
    () =>
      labels.map((l, i) => {
        const rows = series
          .filter((s) => !hidden.has(s.key))
          .map((s) => ({
            key: s.key,
            name: s.name,
            color: s.color,
            shape: 'block' as const,
            value: format(values[s.index]![i] ?? NaN),
          }));
        const sum = series.reduce(
          (a, s) => a + (hidden.has(s.key) ? 0 : Math.max(0, values[s.index]![i] ?? 0)),
          0,
        );
        return (
          <TooltipBody
            title={stacked && rows.length > 1 ? `${l} · 合计 ${format(sum)}` : l}
            rows={rows}
          />
        );
      }),
    [labels, series, hidden, values, format, stacked],
  );

  const summary =
    ariaLabel ??
    summarize(
      '极坐标柱状图',
      typeof title === 'string' ? title : undefined,
      labels,
      series,
      values,
      format,
    );
  const fs = { fontSize: axisFontSize };
  const gold = (k: number) => k === 0 && foil;
  const full = sweep >= Math.PI * 2 - 1e-6;
  const R2 = R + 3;

  return (
    <>
      <div className="aui-chart-surface aui-chart-polar" role="img" aria-label={summary}>
        <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
          <ChartDefs id={id} width={width} height={height} glowBlur={glowBlur} />
          <g className="aui-chart-ax">
            {spokes
              ? Array.from({ length: full ? n : n + 1 }, (_, i) => {
                  const a = a0 + step * i;
                  const [x1, y1] = polarPoint(cx, cy, r0, a);
                  const [x2, y2] = polarPoint(cx, cy, R, a);
                  return (
                    <line
                      key={`s${i}`}
                      className="aui-chart-spoke"
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                    />
                  );
                })
              : null}
            {grid
              ? ticks.map((t, i) => {
                  const r = rt(t);
                  if (r < r0 - 0.5 || r > R + 0.5) return null;
                  const base = i === 0;
                  return full ? (
                    <circle
                      key={`g${i}`}
                      className="aui-chart-gridline is-round"
                      cx={cx}
                      cy={cy}
                      r={r}
                      strokeDasharray={base ? undefined : gridDash}
                    />
                  ) : (
                    <path
                      key={`g${i}`}
                      className="aui-chart-gridline is-round"
                      d={arcStroke(cx, cy, r, a0, a0 + sweep)}
                      strokeDasharray={base ? undefined : gridDash}
                    />
                  );
                })
              : null}
            {angleLabels
              ? labels.map((l, i) => {
                  if (i % every) return null;
                  const a = a0 + step * (i + 0.5);
                  const [x, y] = polarPoint(cx, cy, R + angleLabelOffset, a);
                  const s = Math.sin(a);
                  const c = Math.cos(a);
                  return (
                    <text
                      key={`a${i}`}
                      x={x}
                      y={y}
                      dy={c > 0.5 ? '0' : c < -0.5 ? '0.72em' : '0.34em'}
                      textAnchor={s > 0.2 ? 'start' : s < -0.2 ? 'end' : 'middle'}
                      style={fs}
                    >
                      {l}
                    </text>
                  );
                })
              : null}
          </g>
        </svg>
        <svg
          className="aui-chart-marks aui-chart-pbars"
          width={width}
          height={height}
          aria-hidden="true"
          style={
            {
              '--dur': `${growMs}ms`,
              '--delay': `${growDelay}ms`,
              '--stagger': `${stagger}ms`,
              '--over': overshoot,
              '--after': `${growDelay + growMs * 0.7 + stagger * n}ms`,
            } as React.CSSProperties
          }
        >
          {/* one glow under all the gold bars: one blur region, faded in once they stand */}
          {glow && foil && glowPath ? (
            <path
              className="aui-chart-lfade aui-chart-anim"
              d={glowPath}
              transform={`translate(${cx} ${cy})`}
              fill={`url(#${id}-foil)`}
              opacity={0.35}
              filter={`url(#${id}-glow)`}
            />
          ) : null}
          {groups.map((g, i) => (
            <g
              key={i}
              className="aui-chart-pbar aui-chart-anim"
              style={{ '--i': i, transformOrigin: `${cx}px ${cy}px` } as React.CSSProperties}
            >
              <g transform={`translate(${cx} ${cy})`}>
                {g.bars.map((r) =>
                  r.d ? (
                    <path
                      key={r.key}
                      d={r.d}
                      fill={gold(r.k) ? `url(#${id}-foil)` : series[r.k]!.color}
                    />
                  ) : null,
                )}
              </g>
            </g>
          ))}
        </svg>
        {radialLabels ? (
          <svg
            className="aui-chart-axes aui-chart-rlabels"
            width={width}
            height={height}
            aria-hidden="true"
          >
            <g className="aui-chart-ax">
              {ticks.map((t, i) => {
                const r = rt(t);
                if (i === 0 || r > R + 0.5) return null;
                const [x, y] = polarPoint(cx, cy, r, a0);
                return (
                  <text
                    key={i}
                    className="aui-chart-halo"
                    x={x + 3}
                    y={y}
                    dy="-0.25em"
                    style={{ fontSize: axisFontSize - 1 }}
                  >
                    {tickFmt(t)}
                  </text>
                );
              })}
            </g>
          </svg>
        ) : null}
        {dim ? (
          <span
            ref={veilRef}
            className="aui-chart-pveil"
            aria-hidden="true"
            style={
              {
                left: cx - R2,
                top: cy - R2,
                width: R2 * 2,
                height: R2 * 2,
                '--half': `${deg(step / 2).toFixed(3)}deg`,
                '--band': `${deg(step).toFixed(3)}deg`,
              } as React.CSSProperties
            }
          />
        ) : null}
      </div>
      <PolarHover
        width={width}
        height={height}
        hit={hit}
        count={n}
        anchor={anchor}
        panels={panels}
        tooltip={tooltip}
        label={`${typeof title === 'string' ? title : '极坐标柱状图'}：用方向键逐个查看数据`}
        onActive={onActive}
        onActiveChange={onActiveChange}
      />
    </>
  );
}

/** A circular arc stroke from a0 to a1 (radians, clockwise from the top). */
export function arcStroke(cx: number, cy: number, r: number, a0: number, a1: number) {
  const [x0, y0] = polarPoint(cx, cy, r, a0);
  const [x1, y1] = polarPoint(cx, cy, r, a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0} ${y0}A${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}
