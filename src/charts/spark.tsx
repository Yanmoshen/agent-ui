/*
 * 迷你趋势线 Sparkline and 迷你柱状 SparkBar: small inline charts for KPI tiles, tables and
 * text. No axes or card; they share the entrance gate, data tween, hover tooltip and
 * keyboard support of the big charts.
 */
import * as React from 'react';
import { cn } from '../lib/cn';
import { makeFormat } from './core/data';
import { useEntrance } from './core/frame';
import { HoverLayer, TooltipBody, type HoverGeometry } from './core/hover';
import { extentOf, linear } from './core/scales';
import { areaPath, barPath, ChartDefs, linePath, safeId, type Curve } from './core/svg';
import { useTween } from './core/tween';
import type { ValueFormat } from './core/types';

interface SparkBaseProps {
  /** The numbers, oldest first. */
  data: readonly number[];
  /** A label per number for the tooltip (e.g. dates). */
  labels?: readonly string[];
  /** Size in px. Default 120 × 32. */
  width?: number;
  height?: number;
  /** Colour. Default: gold (the line in gold foil). */
  color?: string;
  /** Value format for tooltip and summary. */
  valueFormat?: ValueFormat;
  /** Hover / keyboard tooltip. Default true. */
  tooltip?: boolean;
  /** Accessible summary. Default: generated (first, last, high, low). */
  ariaLabel?: string;
  /** Name in the tooltip. Default 数值. */
  name?: string;
  animate?: boolean;
  playKey?: React.Key;
  /** Length of a data update, ms. Default 500. */
  updateMs?: number;
  className?: string;
  style?: React.CSSProperties;
}

export interface SparklineProps extends SparkBaseProps {
  /** Line shape. Default smooth. */
  curve?: Curve;
  /** Line width, px. Default 1.6. */
  strokeWidth?: number;
  /** Soft fade under the line. Default true. */
  area?: boolean;
  /** Top opacity of the fade. Default 0.28. */
  areaOpacity?: number;
  /** Dot on the last point. Default true. */
  lastDot?: boolean;
  /** Dot radius, px. Default 2.4. */
  dotRadius?: number;
  /** Mark the highest and lowest points. Default false. */
  minMax?: boolean;
  /** Colours of the high and low marks. Default gold / wine. */
  maxColor?: string;
  minColor?: string;
  /** Space inside the edges for dots and the stroke, px. Default 3. */
  padding?: number;
  /** Draw-in length, ms. Default 900. */
  drawMs?: number;
}

function sparkSummary(kind: string, data: readonly number[], fmt: (v: number) => string) {
  const vals = data.filter(Number.isFinite);
  if (!vals.length) return `${kind}：暂无数据`;
  const [lo, hi] = extentOf([vals]);
  const first = vals[0]!;
  const last = vals[vals.length - 1]!;
  const trend = last > first ? '上升' : last < first ? '下降' : '持平';
  return `${kind}，${vals.length} 个值，从 ${fmt(first)} 到 ${fmt(last)}，整体${trend}；最高 ${fmt(hi)}，最低 ${fmt(lo)}。`;
}

/** 迷你趋势线: an inline trend line with a last-point dot and optional high / low marks. */
export function Sparkline({
  data,
  labels,
  width = 120,
  height = 32,
  color,
  valueFormat,
  tooltip = true,
  ariaLabel,
  name = '数值',
  animate = true,
  playKey,
  updateMs = 500,
  className,
  style,
  curve = 'smooth',
  strokeWidth = 1.6,
  area = true,
  areaOpacity = 0.28,
  lastDot = true,
  dotRadius = 2.4,
  minMax = false,
  maxColor,
  minColor = 'var(--aui-chart-3)',
  padding = 3,
  drawMs = 900,
}: SparklineProps) {
  const rootRef = React.useRef<HTMLSpanElement>(null);
  const { phase, motion } = useEntrance(rootRef, animate, playKey);
  const id = safeId(React.useId());
  const fmt = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);
  const target = React.useMemo(() => ({ v: [...data], d: extentOf([data]) }), [data]);
  const shown = useTween(target, updateMs, motion);
  const vals = shown.v as number[];
  const n = vals.length;
  const c = color ?? 'var(--aui-chart-1)';
  const stroke = color ? color : `url(#${id}-foil)`;
  const plot = {
    left: padding,
    top: padding,
    width: width - padding * 2,
    height: height - padding * 2,
  };
  const [d0, d1] = shown.d as [number, number];
  const y = linear(d0 === d1 ? [d0 - 1, d1 + 1] : [d0, d1], [plot.height, 0]);
  const xs = vals.map((_, i) => (n > 1 ? (i / (n - 1)) * plot.width : plot.width / 2));
  const ys = vals.map((v) => (Number.isFinite(v) ? y(v) : NaN));
  const base = ys.map(() => plot.height);
  let hi = -1;
  let lo = -1;
  data.forEach((v, i) => {
    if (!Number.isFinite(v)) return;
    if (hi < 0 || v > data[hi]!) hi = i;
    if (lo < 0 || v < data[lo]!) lo = i;
  });
  const last = (() => {
    for (let i = n - 1; i >= 0; i--) if (Number.isFinite(ys[i]!)) return i;
    return -1;
  })();
  const panels = React.useMemo(
    () =>
      data.length <= 60
        ? data.map((v, i) => (
            <TooltipBody
              key={i}
              title={labels?.[i] ?? `第 ${i + 1} 项`}
              rows={[{ key: 'v', name, color: c, shape: 'line', value: fmt(v) }]}
            />
          ))
        : null,
    [data, labels, name, c, fmt],
  );
  const hover: HoverGeometry = {
    width,
    height,
    plot,
    orientation: 'x',
    positions: xs,
    band: 0,
    crosshair: true,
    markers: [{ color: c, ys }],
    anchor: ys.map((v) => (Number.isFinite(v) ? v : plot.height / 2)),
  };
  return (
    <span
      ref={rootRef}
      className={cn('aui-chart aui-chart-spark', className)}
      data-chart="sparkline"
      data-enter={phase}
      style={{ width, height, ...style }}
    >
      <span
        className="aui-chart-surface"
        role="img"
        aria-label={ariaLabel ?? sparkSummary('迷你趋势线', data, fmt)}
      >
        <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
          <ChartDefs id={id} width={width} height={height} fades={[[c, areaOpacity]]} />
        </svg>
        <span className="aui-chart-marks">
          <span
            className="aui-chart-series"
            style={{ '--delay': '0ms', '--dur': `${drawMs}ms` } as React.CSSProperties}
          >
            <span className="aui-chart-curtain aui-chart-anim">
              <span className="aui-chart-curtain-in aui-chart-anim">
                <svg width={width} height={height}>
                  <g transform={`translate(${plot.left} ${plot.top})`}>
                    {area ? (
                      <path d={areaPath(xs, base, ys, curve)} fill={`url(#${id}-fade-0)`} />
                    ) : null}
                    <path
                      d={linePath(xs, ys, curve)}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {minMax && hi >= 0 && lo >= 0 && hi !== lo ? (
                      <>
                        <circle cx={xs[hi]} cy={ys[hi]} r={dotRadius * 0.85} fill={maxColor ?? c} />
                        <circle cx={xs[lo]} cy={ys[lo]} r={dotRadius * 0.85} fill={minColor} />
                      </>
                    ) : null}
                    {lastDot && last >= 0 ? (
                      <>
                        <circle
                          cx={xs[last]}
                          cy={ys[last]}
                          r={dotRadius * 2.2}
                          fill={c}
                          opacity={0.18}
                        />
                        <circle
                          className="aui-chart-marker"
                          cx={xs[last]}
                          cy={ys[last]}
                          r={dotRadius}
                          stroke={c}
                          strokeWidth={1.5}
                        />
                      </>
                    ) : null}
                  </g>
                </svg>
              </span>
            </span>
          </span>
        </span>
      </span>
      {tooltip ? (
        <HoverLayer
          geometry={hover}
          panels={panels}
          renderPanel={(i) => (
            <TooltipBody
              title={labels?.[i] ?? `第 ${i + 1} 项`}
              rows={[{ key: 'v', name, color: c, shape: 'line', value: fmt(data[i] ?? NaN) }]}
            />
          )}
          label="迷你趋势线：用方向键逐个查看数据"
          ringRadius={2.8}
          haloRadius={5.5}
          ringWidth={1.5}
          tooltipOffset={10}
        />
      ) : null}
    </span>
  );
}

export interface SparkBarProps extends SparkBaseProps {
  /** Gap between bars, px. Default 2. */
  gap?: number;
  /** Corner radius, px. Default 1.5. */
  radius?: number;
  /** The bar drawn at full strength: the last, the highest, or none. Default last. */
  highlight?: 'last' | 'max' | 'none';
  /** Opacity of the other bars. Default 0.42. */
  mutedOpacity?: number;
  /** Colour of negative bars. Default wine. */
  negativeColor?: string;
  /** Rise length and per-bar stagger, ms. Default 600 / 28. */
  riseMs?: number;
  stagger?: number;
  /** Peak of the rise before it settles. Default 1.04. */
  overshoot?: number;
}

/** 迷你柱状: a row of tiny columns, the last (or highest) one in full gold. */
export function SparkBar({
  data,
  labels,
  width = 120,
  height = 32,
  color,
  valueFormat,
  tooltip = true,
  ariaLabel,
  name = '数值',
  animate = true,
  playKey,
  updateMs = 500,
  className,
  style,
  gap = 2,
  radius = 1.5,
  highlight = 'last',
  mutedOpacity = 0.42,
  negativeColor = 'var(--aui-chart-3)',
  riseMs = 600,
  stagger = 28,
  overshoot = 1.04,
}: SparkBarProps) {
  const rootRef = React.useRef<HTMLSpanElement>(null);
  const { phase, motion } = useEntrance(rootRef, animate, playKey);
  const fmt = React.useMemo(() => makeFormat(valueFormat), [valueFormat]);
  const target = React.useMemo(() => {
    const [lo, hi] = extentOf([data]);
    return { v: [...data], d: [Math.min(0, lo), Math.max(0, hi)] };
  }, [data]);
  const shown = useTween(target, updateMs, motion);
  const vals = shown.v as number[];
  const n = Math.max(1, vals.length);
  const c = color ?? 'var(--aui-chart-1)';
  const plot = { left: 0, top: 1, width, height: height - 2 };
  const [d0, d1] = shown.d as [number, number];
  const y = linear(d0 === d1 ? [0, 1] : [d0, d1], [plot.height, 0]);
  const base = plot.top + y(0);
  const step = width / n;
  const bw = Math.max(1, step - gap);
  let hiIdx = -1;
  data.forEach((v, i) => {
    if (Number.isFinite(v) && (hiIdx < 0 || v > data[hiIdx]!)) hiIdx = i;
  });
  const strong = highlight === 'last' ? data.length - 1 : highlight === 'max' ? hiIdx : -1;
  const positions = vals.map((_, i) => step * i + step / 2);
  const panels = React.useMemo(
    () =>
      data.length <= 60
        ? data.map((v, i) => (
            <TooltipBody
              key={i}
              title={labels?.[i] ?? `第 ${i + 1} 项`}
              rows={[
                { key: 'v', name, color: v < 0 ? negativeColor : c, shape: 'block', value: fmt(v) },
              ]}
            />
          ))
        : null,
    [data, labels, name, c, fmt, negativeColor],
  );
  const hover: HoverGeometry = {
    width,
    height,
    plot,
    orientation: 'x',
    positions,
    band: step,
    crosshair: false,
    markers: [],
    anchor: vals.map((v) => Math.min(y(v), y(0))),
  };
  return (
    <span
      ref={rootRef}
      className={cn('aui-chart aui-chart-spark', className)}
      data-chart="sparkbar"
      data-enter={phase}
      style={{ width, height, ...style }}
    >
      <span
        className="aui-chart-surface"
        role="img"
        aria-label={ariaLabel ?? sparkSummary('迷你柱状图', data, fmt)}
      >
        <svg
          className="aui-chart-marks aui-chart-bars"
          width={width}
          height={height}
          aria-hidden="true"
          style={
            {
              '--dur': `${riseMs}ms`,
              '--delay': '0ms',
              '--stagger': `${stagger}ms`,
              '--over': overshoot,
            } as React.CSSProperties
          }
        >
          {vals.map((v, i) => {
            if (!Number.isFinite(v)) return null;
            const yy = plot.top + y(v);
            const up = yy <= base;
            const h = Math.max(v === 0 ? 0 : 1, Math.abs(base - yy));
            return (
              <g
                key={i}
                className="aui-chart-col aui-chart-anim"
                style={{ '--i': i, transformOrigin: `0px ${base}px` } as React.CSSProperties}
              >
                <path
                  d={barPath(
                    step * i + gap / 2,
                    up ? base - h : base,
                    bw,
                    h,
                    radius,
                    up ? 'top' : 'bottom',
                  )}
                  fill={(data[i] ?? 0) < 0 ? negativeColor : c}
                  fillOpacity={i === strong || strong < 0 ? 1 : mutedOpacity}
                />
              </g>
            );
          })}
        </svg>
      </span>
      {tooltip ? (
        <HoverLayer
          geometry={hover}
          panels={panels}
          renderPanel={(i) => (
            <TooltipBody
              title={labels?.[i] ?? `第 ${i + 1} 项`}
              rows={[{ key: 'v', name, color: c, shape: 'block', value: fmt(data[i] ?? NaN) }]}
            />
          )}
          label="迷你柱状图：用方向键逐个查看数据"
          tooltipOffset={10}
        />
      ) : null}
    </span>
  );
}
