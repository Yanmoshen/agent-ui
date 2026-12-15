/*
 * BoxPlotChart: one box per category and series, from raw values (quartiles and Tukey
 * whiskers computed here) or from given statistics. Each box opens out of its median when the
 * chart comes into view, its outliers follow; hover dims the other categories with the shared
 * veil and lists the five numbers.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { makeFormat, useHiddenSeries } from './core/data';
import { tickFormatter } from './core/format';
import { ChartContainer, type LegendItem, type PlotContext } from './core/frame';
import { HoverLayer, TooltipBody, type HoverGeometry } from './core/hover';
import { linear, valueDomain, valueTicks, xModel } from './core/scales';
import { boxStats, type BoxStats } from './core/stats';
import { Axes, labelWidth, roundRect, safeId } from './core/svg';
import { seriesColor } from './core/theme';
import { useTween } from './core/tween';
import { frameProps, textTitle, type ChartBaseProps } from './core/types';

export interface BoxPlotChartProps extends ChartBaseProps {
  /** Boxes lie along the rows instead of standing up. Default false. */
  horizontal?: boolean;
  /**
   * Whiskers reach the furthest value within this many interquartile ranges of the box and
   * the rest are outliers; 0 runs them to the minimum and maximum. Default 1.5.
   */
  whiskerRange?: number;
  /** Largest box thickness, px. Default 46. */
  maxBoxWidth?: number;
  /** Share of each category's step left empty (0–0.9). Default 0.42. */
  bandPadding?: number;
  /** Gap between the boxes of one category, px. Default 6. */
  boxGap?: number;
  boxRadius?: number;
  /** Outline, median line and whiskers, px. Default 1.4 / 2.4 / 1.3. */
  strokeWidth?: number;
  medianWidth?: number;
  whiskerWidth?: number;
  /** Whisker caps as a share of the box's thickness. Default 0.46. */
  capWidth?: number;
  /** Opacity of the box's fill, top and bottom. Default 0.62 / 0.22. */
  fillOpacity?: readonly [number, number];
  /** Gold foil outline and fill for the first series. Default true. */
  foil?: boolean;
  /** Small diamond at the mean. Default true. */
  showMean?: boolean;
  /** Draw the outliers. Default true. */
  showOutliers?: boolean;
  outlierRadius?: number;
  /** Median at the end of each box. Default false. */
  valueLabels?: boolean;
  labelFontSize?: number;
  /** Opening length, first delay and stagger, ms. Default 720 / 120 / 90. */
  riseMs?: number;
  riseDelay?: number;
  stagger?: number;
  overshoot?: number;
  /** Dim the other categories while hovering. Default true. */
  dim?: boolean;
}

type Full = Required<BoxStats> & { count: number };

const isStats = (v: unknown): v is BoxStats =>
  !!v && typeof v === 'object' && !Array.isArray(v) && 'q1' in v && 'median' in v && 'q3' in v;

/** A cell of the data: raw values, or statistics with the missing parts filled in. */
export function readBox(v: unknown, whiskerRange: number): Full | null {
  if (Array.isArray(v)) return boxStats(v.map(Number), whiskerRange);
  if (!isStats(v)) return null;
  return {
    min: v.min,
    q1: v.q1,
    median: v.median,
    q3: v.q3,
    max: v.max,
    mean: v.mean ?? NaN,
    outliers: v.outliers ?? [],
    count: NaN,
  };
}

/**
 * 箱线图. Quartile boxes with whiskers and outliers, per category and series, standing or
 * lying. A row's series field holds either the raw values (an array of numbers) or ready
 * statistics `{ min, q1, median, q3, max, outliers?, mean? }`.
 */
export function BoxPlotChart(props: BoxPlotChartProps) {
  const {
    data,
    x = 'x',
    series: specs,
    horizontal = false,
    whiskerRange = 1.5,
    legend,
    title,
    xFormat,
  } = props;
  const series = React.useMemo(
    () =>
      specs.map((s, i) => ({
        key: s.key,
        name: s.name ?? s.key,
        color: s.color ?? seriesColor(i),
      })),
    [specs],
  );
  const boxes = React.useMemo(
    () => specs.map((s) => data.map((d) => readBox(d[s.key], whiskerRange))),
    [data, specs, whiskerRange],
  );
  const labels = React.useMemo(
    () => data.map((d, i) => (xFormat ? xFormat(d[x] as string, i) : String(d[x] ?? ''))),
    [data, x, xFormat],
  );
  const keys = React.useMemo(() => series.map((s) => s.key), [series]);
  const [hidden, toggle] = useHiddenSeries(keys);
  const format = React.useMemo(() => makeFormat(props.valueFormat), [props.valueFormat]);
  const items: LegendItem[] | null =
    (legend ?? series.length > 1)
      ? series.map((s) => ({
          key: s.key,
          name: s.name,
          color: s.color,
          shape: 'block',
          hidden: hidden.has(s.key),
        }))
      : null;
  const table = props.dataTable
    ? {
        caption: textTitle(title) ?? '箱线图',
        columns: [
          '',
          ...series.flatMap((s) =>
            ['最小', '下四分位', '中位数', '上四分位', '最大'].map((n) =>
              series.length > 1 ? `${s.name}${n}` : n,
            ),
          ),
        ],
        rows: labels.map((l, i) => [
          l,
          ...boxes.flatMap((b) => {
            const s = b[i];
            return [s?.min, s?.q1, s?.median, s?.q3, s?.max].map((v) => format(v ?? NaN));
          }),
        ]),
      }
    : null;
  return (
    <ChartContainer
      {...frameProps(props)}
      kind="boxplot"
      height={props.height ?? (horizontal ? Math.max(180, data.length * 46 + 30) : 260)}
      empty={!boxes.some((r) => r.some(Boolean))}
      legend={items}
      onToggleSeries={toggle}
      table={table}
    >
      {(ctx) => (
        <BoxPlot
          {...props}
          ctx={ctx}
          shownSeries={series}
          boxes={boxes}
          labels={labels}
          hidden={hidden}
          format={format}
        />
      )}
    </ChartContainer>
  );
}

const NUMS = ['min', 'q1', 'median', 'q3', 'max', 'mean'] as const;

function BoxPlot({
  ctx,
  shownSeries: series,
  boxes,
  labels,
  hidden,
  format,
  horizontal: H = false,
  margin,
  tickCount = 5,
  grid = true,
  gridDash = '2 4',
  axisFontSize = 10.5,
  yMin,
  yMax,
  maxBoxWidth = 46,
  bandPadding = 0.42,
  boxGap = 6,
  boxRadius = 4,
  strokeWidth = 1.4,
  medianWidth = 2.4,
  whiskerWidth = 1.3,
  capWidth = 0.46,
  fillOpacity = [0.62, 0.22],
  foil = true,
  showMean = true,
  showOutliers = true,
  outlierRadius = 2.8,
  valueLabels = false,
  labelFontSize = 11,
  riseMs = 720,
  riseDelay = 120,
  stagger = 90,
  overshoot = 1.05,
  dim = true,
  tooltip = true,
  tooltipPrerenderLimit = 60,
  updateMs = 600,
  ariaLabel,
  title,
  valueFormat,
  onActiveChange,
}: BoxPlotChartProps & {
  ctx: PlotContext;
  shownSeries: { key: string; name: string; color: string }[];
  boxes: (Full | null)[][];
  labels: string[];
  hidden: ReadonlySet<string>;
  format: (v: number) => string;
}) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const n = labels.length;
  const target = React.useMemo(() => {
    const w = series.map((s) => (hidden.has(s.key) ? 0 : 1));
    const seen = boxes
      .filter((_, k) => w[k])
      .flatMap((r) =>
        r.flatMap((b) => (b ? [[b.min, b.max, ...(showOutliers ? b.outliers : [])]] : [])),
      );
    return {
      b: boxes.map((r) => r.map((b) => NUMS.map((k) => (b ? b[k] : NaN)))),
      o: boxes.map((r) => r.map((b) => (b && showOutliers ? [...b.outliers] : []))),
      w,
      d: valueDomain(seen, { includeZero: false, tickCount, min: yMin, max: yMax }),
    };
  }, [boxes, series, hidden, showOutliers, tickCount, yMin, yMax]);
  const shown = useTween(target, updateMs, motion);
  const ticks = React.useMemo(() => valueTicks(target.d, tickCount), [target.d, tickCount]);
  const tickFmt =
    typeof valueFormat === 'function' ? valueFormat : tickFormatter(ticks, valueFormat);
  const tickLabels = ticks.map(tickFmt);
  const m = {
    top: margin?.top ?? 12,
    right: margin?.right ?? (H ? 18 : 10),
    bottom: margin?.bottom ?? 26,
    left:
      margin?.left ??
      (H
        ? Math.max(28, labelWidth(labels, axisFontSize + 1) + 14)
        : Math.max(24, labelWidth(tickLabels, axisFontSize) + 10)),
  };
  const pw = Math.max(10, width - m.left - m.right);
  const ph = Math.max(10, height - m.top - m.bottom);
  const plot = { left: m.left, top: m.top, width: pw, height: ph };
  const xm = React.useMemo(
    () =>
      xModel(labels, H ? ph : pw, {
        layout: 'band',
        paddingInner: bandPadding,
        paddingOuter: bandPadding / 2,
      }),
    [labels, H, ph, pw, bandPadding],
  );
  const catTicks = H ? xm.positions.map((p, i) => ({ pos: p, label: labels[i] ?? '' })) : xm.ticks;
  const range: [number, number] = H ? [m.left, m.left + pw] : [m.top + ph, m.top];
  const scale = linear(shown.d as [number, number], range);
  const still = linear(target.d, H ? [0, pw] : [ph, 0]);
  const offC = H ? m.top : m.left;

  // a hidden series' slot closes and the others share the space
  const w: number[] = shown.w;
  const W = w.reduce((a, b) => a + b, 0);
  const unit = Math.min(
    maxBoxWidth,
    Math.max(2, (xm.bandwidth - boxGap * Math.max(0, W - 1)) / Math.max(1e-3, W)),
  );
  const total = unit * W + boxGap * Math.max(0, W - 1);
  const slots = w.map((k, i) => {
    const before = w.slice(0, i).reduce((a, b) => a + unit * b + boxGap * Math.min(1, b), 0);
    return { at: before - total / 2, thick: unit * k };
  });

  const panelFor = React.useCallback(
    (i: number) => {
      const list = series
        .map((s, k) => ({ s, b: boxes[k]?.[i] }))
        .filter(({ s, b }) => b && !hidden.has(s.key));
      if (list.length === 1) {
        const { s, b } = list[0]!;
        const rows = [
          { key: 'max', name: '最大值', value: format(b!.max) },
          { key: 'q3', name: '上四分位', value: format(b!.q3) },
          { key: 'median', name: '中位数', value: format(b!.median), color: s.color },
          { key: 'q1', name: '下四分位', value: format(b!.q1) },
          { key: 'min', name: '最小值', value: format(b!.min) },
        ];
        if (Number.isFinite(b!.mean))
          rows.push({ key: 'mean', name: '均值', value: format(Math.round(b!.mean * 100) / 100) });
        if (b!.outliers.length)
          rows.push({ key: 'out', name: '异常值', value: `${b!.outliers.length} 个` });
        return (
          <TooltipBody
            title={Number.isFinite(b!.count) ? `${labels[i]} · ${b!.count} 个样本` : labels[i]}
            rows={rows}
          />
        );
      }
      return (
        <TooltipBody
          title={
            <>
              {labels[i]} <span className="aui-chart-tip-note">中位数（四分位区间）</span>
            </>
          }
          rows={list.map(({ s, b }) => ({
            key: s.key,
            name: s.name,
            color: s.color,
            shape: 'block',
            value: `${format(b!.median)}（${format(b!.q1)} – ${format(b!.q3)}）`,
          }))}
        />
      );
    },
    [series, boxes, hidden, labels, format],
  );
  const panels = React.useMemo(
    () => (n <= tooltipPrerenderLimit ? Array.from({ length: n }, (_, i) => panelFor(i)) : null),
    [n, tooltipPrerenderLimit, panelFor],
  );
  const hover: HoverGeometry = {
    width,
    height,
    plot,
    orientation: H ? 'y' : 'x',
    positions: xm.positions,
    band: dim ? xm.bandwidth + (xm.step - xm.bandwidth) * 0.5 : 0,
    crosshair: false,
    markers: [],
    anchor: labels.map((_, i) => {
      const tops = boxes.flatMap((r, k) => (r[i] && target.w[k] ? [r[i].max] : []));
      return tops.length ? still(Math.max(...tops)) : H ? pw / 2 : ph / 2;
    }),
  };

  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    const parts = series.slice(0, 4).map((s, k) => {
      const meds = labels.flatMap((l, i) => {
        const b = boxes[k]?.[i];
        return b ? [`${l} ${format(b.median)}`] : [];
      });
      return `${series.length > 1 ? s.name : ''}中位数：${meds.slice(0, 8).join('、')}`;
    });
    return `${textTitle(title) ? `${textTitle(title)}，` : ''}箱线图，共 ${n} 组。${parts.join('；')}。`;
  }, [ariaLabel, title, series, labels, boxes, n, format]);

  const at = (c: number, v: number) => (H ? `${v} ${c}` : `${c} ${v}`);
  const ns = series.length;

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <Axes
          width={width}
          height={height}
          plot={plot}
          orientation={H ? 'y' : 'x'}
          valueTicks={ticks.map((t, i) => ({ pos: still(t), label: tickLabels[i]! }))}
          catTicks={catTicks}
          baseline={H ? 0 : ph}
          grid={grid}
          gridDash={gridDash}
          fontSize={H ? axisFontSize + 1 : axisFontSize}
        >
          <defs>
            {series.map((s, k) => (
              <linearGradient
                key={k}
                id={`${id}-box-${k}`}
                x1={H ? 1 : 0}
                x2="0"
                y1="0"
                y2={H ? 0 : 1}
              >
                <stop
                  offset="0"
                  style={{
                    stopColor: k === 0 && foil ? 'var(--aui-chart-foil-0)' : s.color,
                    stopOpacity:
                      k === 0 && foil ? Math.min(1, fillOpacity[0] + 0.3) : fillOpacity[0],
                  }}
                />
                <stop offset="1" style={{ stopColor: s.color, stopOpacity: fillOpacity[1] }} />
              </linearGradient>
            ))}
          </defs>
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
          {labels.map((_, i) =>
            series.map((s, k) => {
              const nums = shown.b[k]?.[i];
              const slot = slots[k];
              if (!nums || !slot || slot.thick < 0.5 || !Number.isFinite(nums[2]!)) return null;
              const [lo, q1, md, q3, hi, mean] = nums.map(
                (v) => Math.round(scale(v) * 10) / 10,
              ) as [number, number, number, number, number, number];
              const c0 = offC + (xm.positions[i] ?? 0) + slot.at;
              const c = c0 + slot.thick / 2;
              const cap = (slot.thick * capWidth) / 2;
              const a = Math.min(q1, q3);
              const len = Math.max(1, Math.abs(q3 - q1));
              const box = H
                ? roundRect(a, c0, len, slot.thick, boxRadius)
                : roundRect(c0, a, slot.thick, len, boxRadius);
              const order = i * ns + k;
              const after = riseDelay + (i + (k / ns) * 0.8) * stagger + riseMs * 0.8;
              const b = boxes[k]?.[i];
              const label = valueLabels && b ? format(b.median) : '';
              return (
                <React.Fragment key={order}>
                  <g
                    className={cn('aui-chart-col aui-chart-anim', H && 'is-h')}
                    style={
                      {
                        '--i': i + (k / ns) * 0.8,
                        transformOrigin: H ? `${md}px 0px` : `0px ${md}px`,
                      } as React.CSSProperties
                    }
                  >
                    <path
                      className="aui-chart-whisker"
                      d={
                        `M${at(c, hi)}L${at(c, q3)}M${at(c, q1)}L${at(c, lo)}` +
                        `M${at(c - cap, hi)}L${at(c + cap, hi)}M${at(c - cap, lo)}L${at(c + cap, lo)}`
                      }
                      stroke={s.color}
                      strokeWidth={whiskerWidth}
                    />
                    <path d={box} fill="var(--aui-chart-ring)" />
                    <path
                      d={box}
                      fill={`url(#${id}-box-${k})`}
                      stroke={s.color}
                      strokeWidth={strokeWidth}
                    />
                    <path
                      className="aui-chart-median"
                      d={`M${at(c0 + 1, md)}L${at(c0 + slot.thick - 1, md)}`}
                      stroke={k === 0 && foil ? 'var(--aui-chart-foil-4)' : s.color}
                      strokeWidth={medianWidth}
                    />
                  </g>
                  <g
                    className="aui-chart-lfade aui-chart-anim"
                    style={{ '--after': `${Math.round(after)}ms` } as React.CSSProperties}
                  >
                    {showMean && Number.isFinite(mean) ? (
                      <path
                        className="aui-chart-mean"
                        d={`M${at(c, mean)}m0 -3.4l3.4 3.4l-3.4 3.4l-3.4 -3.4z`}
                        stroke={s.color}
                      />
                    ) : null}
                    {shown.o[k]?.[i]?.map((v, j) => {
                      const p = Math.round(scale(v) * 10) / 10;
                      return (
                        <circle
                          key={j}
                          className="aui-chart-outlier"
                          cx={H ? p : c}
                          cy={H ? c : p}
                          r={outlierRadius}
                          stroke={s.color}
                        />
                      );
                    })}
                    {label ? (
                      <text
                        className="aui-chart-value aui-chart-halo"
                        x={H ? md : c0 + slot.thick + 4}
                        y={H ? c0 - 4 : md}
                        dy={H ? undefined : '0.34em'}
                        textAnchor={H ? 'middle' : 'start'}
                        style={{ fontSize: labelFontSize }}
                      >
                        {label}
                      </text>
                    ) : null}
                  </g>
                </React.Fragment>
              );
            }),
          )}
        </svg>
      </div>
      <HoverLayer
        geometry={hover}
        panels={panels}
        renderPanel={panelFor}
        tooltip={tooltip}
        label={`${textTitle(title) ?? '箱线图'}：用方向键逐组查看数据`}
        onActiveChange={onActiveChange}
      />
    </>
  );
}
