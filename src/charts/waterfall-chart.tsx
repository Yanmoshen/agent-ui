/*
 * WaterfallChart: how a total is built up from increases and decreases. Each column hangs
 * between two running totals (core/stats.ts) and a dashed connector carries the level across
 * to the next one. The columns build in order, each growing from where the last one ended;
 * totals are foil gold, increases and decreases the muted ink green and wine.
 */
import * as React from 'react';
import { makeFormat, toNumber } from './core/data';
import { formatNumber, tickFormatter } from './core/format';
import { ChartContainer, type PlotContext } from './core/frame';
import { HoverLayer, TooltipBody, type HoverGeometry } from './core/hover';
import { linear, valueDomain, valueTicks, xModel } from './core/scales';
import { waterfallSteps, type WaterfallStep } from './core/stats';
import { Axes, barPath, ChartDefs, labelWidth, safeId } from './core/svg';
import { useTween } from './core/tween';
import {
  frameProps,
  textTitle,
  type ChartFrameProps,
  type ChartMargin,
  type Datum,
} from './core/types';

export interface WaterfallChartProps extends ChartFrameProps {
  /**
   * One row per column: a change, or a total (`totalKey` true). A total with a value sets the
   * level (上年利润), one without shows the running total (本年利润).
   */
  data: readonly Datum[];
  nameKey?: string;
  valueKey?: string;
  totalKey?: string;
  /** Adds a last total column with this name. */
  finalTotal?: string;

  /** Colours and legend names of the three kinds. Totals default to gold foil. */
  upColor?: string;
  downColor?: string;
  totalColor?: string;
  upName?: string;
  downName?: string;
  totalName?: string;

  /** Connector lines between the columns. Default true. */
  connectors?: boolean;
  connectorDash?: string;
  /** Numbers at the columns: changes with their sign, totals plain. Default true. */
  valueLabels?: boolean;
  labelFontSize?: number;
  barRadius?: number;
  /** Share of each step left empty (0–0.9). Default 0.34. */
  bandPadding?: number;
  maxBarWidth?: number;
  sheen?: boolean;
  sheenOpacity?: number;

  /** Fixed axis ends: a `yMin` near the totals makes small changes readable. */
  yMin?: number;
  yMax?: number;
  tickCount?: number;
  grid?: boolean;
  gridDash?: string;
  axisFontSize?: number;
  margin?: Partial<ChartMargin>;

  /** Growth of one column, first delay, and delay from one to the next, ms. Default 480 / 120 / 130. */
  riseMs?: number;
  riseDelay?: number;
  stagger?: number;
  overshoot?: number;
  dim?: boolean;
  tooltipPrerenderLimit?: number;
}

const GOLD = 'var(--aui-chart-1)';

/**
 * 瀑布图. Increases, decreases and totals with dashed connectors and value labels; the columns
 * build one after another from left to right.
 */
export function WaterfallChart(props: WaterfallChartProps) {
  const {
    data,
    nameKey = 'name',
    valueKey = 'value',
    totalKey = 'total',
    finalTotal,
    title,
    legend = true,
  } = props;
  const model = React.useMemo(() => {
    const rows = data.map((d) => ({ value: toNumber(d[valueKey]), total: !!d[totalKey] }));
    const names = data.map((d) => String(d[nameKey] ?? ''));
    if (finalTotal) {
      rows.push({ value: NaN, total: true });
      names.push(finalTotal);
    }
    return { names, steps: waterfallSteps(rows) };
  }, [data, nameKey, valueKey, totalKey, finalTotal]);
  const format = React.useMemo(() => makeFormat(props.valueFormat), [props.valueFormat]);
  const signed = React.useMemo(() => {
    const f = props.valueFormat;
    return typeof f === 'function'
      ? (v: number) => (v > 0 ? `+${f(v)}` : f(v))
      : (v: number) => formatNumber(v, { ...f, signed: true });
  }, [props.valueFormat]);
  const table = props.dataTable
    ? {
        caption: textTitle(title) ?? '瀑布图',
        columns: ['', '变动', '累计'],
        rows: model.steps.map((s, i) => [
          model.names[i]!,
          s.kind === 'total' ? '—' : signed(s.delta),
          format(s.end),
        ]),
      }
    : null;
  const kinds = [
    { key: 'up', name: props.upName ?? '增加', color: props.upColor ?? 'var(--aui-chart-2)' },
    { key: 'down', name: props.downName ?? '减少', color: props.downColor ?? 'var(--aui-chart-3)' },
    { key: 'total', name: props.totalName ?? '合计', color: props.totalColor ?? GOLD },
  ];
  return (
    <ChartContainer
      {...frameProps(props)}
      kind="waterfall"
      height={props.height ?? 270}
      empty={!data.some((d) => Number.isFinite(toNumber(d[valueKey])))}
      table={table}
      legend={
        legend
          ? kinds
              .filter((k) => model.steps.some((s) => s.kind === k.key))
              .map((k) => ({ ...k, shape: 'block' as const }))
          : null
      }
    >
      {(ctx) => (
        <WaterPlot
          {...props}
          ctx={ctx}
          names={model.names}
          steps={model.steps}
          format={format}
          signed={signed}
        />
      )}
    </ChartContainer>
  );
}

function WaterPlot({
  ctx,
  names,
  steps,
  format,
  signed,
  upColor = 'var(--aui-chart-2)',
  downColor = 'var(--aui-chart-3)',
  totalColor,
  upName = '增加',
  downName = '减少',
  totalName = '合计',
  connectors = true,
  connectorDash = '3 3',
  valueLabels = true,
  labelFontSize = 11,
  barRadius = 4,
  bandPadding = 0.34,
  maxBarWidth = 60,
  sheen = true,
  sheenOpacity = 0.4,
  yMin,
  yMax,
  tickCount = 5,
  grid = true,
  gridDash = '2 4',
  axisFontSize = 10.5,
  margin,
  riseMs = 480,
  riseDelay = 120,
  stagger = 130,
  overshoot = 1.03,
  dim = true,
  tooltip = true,
  tooltipPrerenderLimit = 60,
  updateMs = 600,
  valueFormat,
  ariaLabel,
  title,
  onActiveChange,
}: WaterfallChartProps & {
  ctx: PlotContext;
  names: string[];
  steps: WaterfallStep[];
  format: (v: number) => string;
  signed: (v: number) => string;
}) {
  const { width, height, motion } = ctx;
  const id = safeId(React.useId());
  const n = steps.length;
  const target = React.useMemo(() => {
    const a = steps.map((s) => s.start);
    const b = steps.map((s) => s.end);
    return { a, b, d: valueDomain([a, b], { tickCount, min: yMin, max: yMax }) };
  }, [steps, tickCount, yMin, yMax]);
  const shown = useTween(target, updateMs, motion);
  const ticks = React.useMemo(() => valueTicks(target.d, tickCount), [target.d, tickCount]);
  const tickFmt =
    typeof valueFormat === 'function' ? valueFormat : tickFormatter(ticks, valueFormat);
  const tickLabels = ticks.map(tickFmt);
  const m = {
    top: margin?.top ?? (valueLabels ? 22 : 12),
    right: margin?.right ?? 10,
    bottom: margin?.bottom ?? 26,
    left: margin?.left ?? Math.max(24, labelWidth(tickLabels, axisFontSize) + 10),
  };
  const pw = Math.max(10, width - m.left - m.right);
  const ph = Math.max(10, height - m.top - m.bottom);
  const plot = { left: m.left, top: m.top, width: pw, height: ph };
  const xm = React.useMemo(
    () =>
      xModel(names, pw, {
        layout: 'band',
        paddingInner: bandPadding,
        paddingOuter: bandPadding / 2,
        charWidth: 10.5,
        labelGap: 4,
      }),
    [names, pw, bandPadding],
  );
  const bw = Math.min(maxBarWidth, xm.bandwidth);
  const dd = shown.d as [number, number];
  const raw = linear(dd, [m.top + ph, m.top]);
  // a fixed yMin cuts the totals off at the axis instead of drawing below it
  const y = (v: number) => raw(Math.max(dd[0], Math.min(dd[1], v)));
  const still = linear(target.d, [ph, 0]);
  const zero = still(Math.max(target.d[0], Math.min(0, target.d[1])));
  const floor = m.top + ph;

  const colorOf = (s: WaterfallStep) =>
    s.kind === 'up' ? upColor : s.kind === 'down' ? downColor : (totalColor ?? GOLD);
  const panelFor = React.useCallback(
    (i: number) => {
      const s = steps[i]!;
      const up = s.kind === 'up';
      return (
        <TooltipBody
          title={names[i]}
          rows={
            s.kind === 'total'
              ? [
                  {
                    key: 't',
                    name: totalName,
                    color: totalColor ?? GOLD,
                    shape: 'block',
                    value: format(s.end),
                  },
                ]
              : [
                  {
                    key: 'd',
                    name: up ? upName : downName,
                    color: up ? upColor : downColor,
                    shape: 'block',
                    value: signed(s.delta),
                  },
                  { key: 'e', name: '累计', value: format(s.end) },
                ]
          }
        />
      );
    },
    [steps, names, upName, downName, totalName, upColor, downColor, totalColor, format, signed],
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
    positions: xm.positions,
    band: dim ? xm.bandwidth + (xm.step - xm.bandwidth) * 0.5 : 0,
    crosshair: false,
    markers: [],
    anchor: steps.map((s) => Math.max(0, still(Math.max(s.start, s.end)))),
  };
  const summary = React.useMemo(() => {
    if (ariaLabel) return ariaLabel;
    const changes = steps.flatMap((s, i) =>
      s.kind === 'total' ? [] : [`${names[i]} ${signed(s.delta)}`],
    );
    const first = steps[0];
    return (
      `${textTitle(title) ? `${textTitle(title)}，` : ''}瀑布图，` +
      `${first?.kind === 'total' ? `从 ${names[0]} ${format(first.end)} ` : ''}到 ${names[n - 1]} ${format(steps[n - 1]?.end ?? NaN)}。` +
      `变动：${changes.slice(0, 10).join('、')}。`
    );
  }, [ariaLabel, title, steps, names, n, format, signed]);

  return (
    <>
      <div className="aui-chart-surface" role="img" aria-label={summary}>
        <Axes
          width={width}
          height={height}
          plot={plot}
          orientation="x"
          valueTicks={ticks.map((t, i) => ({ pos: still(t), label: tickLabels[i]! }))}
          catTicks={xm.ticks}
          baseline={zero}
          grid={grid}
          gridDash={gridDash}
          fontSize={axisFontSize}
        >
          <ChartDefs id={id} width={width} height={height} />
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
          {connectors
            ? steps.slice(0, -1).map((_, i) => {
                const level = y(shown.b[i] ?? 0);
                return (
                  <line
                    key={`c${i}`}
                    className="aui-chart-connector aui-chart-lfade aui-chart-anim"
                    x1={m.left + (xm.positions[i] ?? 0) + bw / 2}
                    x2={m.left + (xm.positions[i + 1] ?? 0) - bw / 2}
                    y1={level}
                    y2={level}
                    strokeDasharray={connectorDash}
                    style={
                      {
                        '--after': `${riseDelay + i * stagger + Math.round(riseMs * 0.6)}ms`,
                      } as React.CSSProperties
                    }
                  />
                );
              })
            : null}
          {steps.map((s, i) => {
            const pa = y(shown.a[i] ?? 0);
            const pb = y(shown.b[i] ?? 0);
            const top = Math.min(pa, pb);
            const h = Math.max(1, Math.abs(pa - pb));
            const x0 = m.left + (xm.positions[i] ?? 0) - bw / 2;
            const total = s.kind === 'total';
            const up = pb <= pa;
            // a decrease has its number under it, unless the axis is in the way
            const below = s.kind === 'down' && top + h + labelFontSize + 5 < floor;
            return (
              <g
                key={i}
                className="aui-chart-col aui-chart-anim"
                style={{ '--i': i, transformOrigin: `0px ${pa}px` } as React.CSSProperties}
              >
                <path
                  d={barPath(x0, top, bw, h, barRadius, up ? 'top' : 'bottom')}
                  fill={total && !totalColor ? `url(#${id}-foilv)` : colorOf(s)}
                />
                {sheen && up && h > 6 && bw > 6 ? (
                  <rect
                    className="aui-chart-sheen"
                    x={x0 + 1.5}
                    y={top + 1.2}
                    width={bw - 3}
                    height={2}
                    rx={1}
                    opacity={sheenOpacity}
                  />
                ) : null}
                {valueLabels ? (
                  <text
                    className="aui-chart-value aui-chart-halo"
                    x={x0 + bw / 2}
                    y={below ? top + h + labelFontSize + 3 : top - 6}
                    textAnchor="middle"
                    style={{ fontSize: labelFontSize }}
                  >
                    {total ? format(s.end) : signed(s.delta)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
      <HoverLayer
        geometry={hover}
        panels={panels}
        renderPanel={panelFor}
        tooltip={tooltip}
        label={`${textTitle(title) ?? '瀑布图'}：用方向键逐项查看数据`}
        onActiveChange={onActiveChange}
      />
    </>
  );
}
