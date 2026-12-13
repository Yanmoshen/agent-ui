/*
 * Shared SVG pieces: the axes and dashed grid, the defs (gold foil gradient, soft glow,
 * area fades) and the path builders for lines, areas and bars (d3-shape).
 */
import {
  area as d3area,
  curveLinear,
  curveMonotoneX,
  curveMonotoneY,
  curveStepAfter,
  line as d3line,
} from 'd3-shape';
import type * as React from 'react';

export type Curve = 'smooth' | 'straight' | 'step';

const curveOf = (c: Curve, vertical = false) =>
  c === 'smooth'
    ? vertical
      ? curveMonotoneY
      : curveMonotoneX
    : c === 'step'
      ? curveStepAfter
      : curveLinear;

/** Path through (xs[i], ys[i]); gaps where y is not a number. */
export function linePath(xs: readonly number[], ys: readonly number[], curve: Curve = 'smooth') {
  const idx = xs.map((_, i) => i);
  return (
    d3line<number>()
      .defined((i) => Number.isFinite(ys[i]!))
      .x((i) => xs[i]!)
      .y((i) => ys[i]!)
      .curve(curveOf(curve))(idx) ?? ''
  );
}

/** Area between y0s and y1s along xs. */
export function areaPath(
  xs: readonly number[],
  y0s: readonly number[],
  y1s: readonly number[],
  curve: Curve = 'smooth',
) {
  const idx = xs.map((_, i) => i);
  return (
    d3area<number>()
      .defined((i) => Number.isFinite(y1s[i]!) && Number.isFinite(y0s[i]!))
      .x((i) => xs[i]!)
      .y0((i) => y0s[i]!)
      .y1((i) => y1s[i]!)
      .curve(curveOf(curve))(idx) ?? ''
  );
}

/**
 * A bar from (x, y) of size w × h with rounded corners at its far end: the top for a
 * column growing up (`end` 'top'), the bottom for one growing down, the right end for a
 * horizontal bar ('right') or the left for a negative one ('left').
 */
export function barPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  end: 'top' | 'bottom' | 'right' | 'left' | 'none',
) {
  if (w <= 0 || h <= 0) return '';
  const rr =
    end === 'none'
      ? 0
      : Math.max(
          0,
          Math.min(r, end === 'top' || end === 'bottom' ? Math.min(w / 2, h) : Math.min(h / 2, w)),
        );
  if (rr === 0) return `M${x} ${y}h${w}v${h}h${-w}Z`;
  switch (end) {
    case 'top':
      return `M${x} ${y + h}V${y + rr}Q${x} ${y} ${x + rr} ${y}H${x + w - rr}Q${x + w} ${y} ${x + w} ${y + rr}V${y + h}Z`;
    case 'bottom':
      return `M${x} ${y}V${y + h - rr}Q${x} ${y + h} ${x + rr} ${y + h}H${x + w - rr}Q${x + w} ${y + h} ${x + w} ${y + h - rr}V${y}Z`;
    case 'right':
      return `M${x} ${y}H${x + w - rr}Q${x + w} ${y} ${x + w} ${y + rr}V${y + h - rr}Q${x + w} ${y + h} ${x + w - rr} ${y + h}H${x}Z`;
    default:
      return `M${x + w} ${y}H${x + rr}Q${x} ${y} ${x} ${y + rr}V${y + h - rr}Q${x} ${y + h} ${x + rr} ${y + h}H${x + w}Z`;
  }
}

/** A DOM-safe id from React.useId. */
export const safeId = (id: string) => `aui-ch${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

export interface PlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface AxisTick {
  pos: number;
  label: string;
}

export interface AxesProps {
  width: number;
  height: number;
  plot: PlotRect;
  /** 'x': categories along x, values up the left (and right) side; 'y': the other way. */
  orientation: 'x' | 'y';
  /** Value ticks, positions in plot space (y for 'x' orientation, x for 'y'). */
  valueTicks: readonly AxisTick[];
  /** Ticks of a second value axis on the right ('x' orientation only). */
  rightTicks?: readonly AxisTick[] | null;
  /** Category / time ticks, positions in plot space. */
  catTicks: readonly AxisTick[];
  /** Position of the value 0 line (drawn solid). */
  baseline?: number;
  grid?: boolean;
  gridDash?: string;
  fontSize?: number;
  /** Gap between labels and the plot, px. */
  labelGap?: number;
  children?: React.ReactNode;
}

/** Grid and axis labels, in one SVG under the marks (the defs live here too). */
export function Axes({
  width,
  height,
  plot,
  orientation,
  valueTicks,
  rightTicks,
  catTicks,
  baseline,
  grid = true,
  gridDash = '2 4',
  fontSize = 10.5,
  labelGap = 6,
  children,
}: AxesProps) {
  const { left, top, width: pw, height: ph } = plot;
  const fs = { fontSize };
  const near = (a: number, b: number | undefined) => b !== undefined && Math.abs(a - b) < 0.5;
  return (
    <svg className="aui-chart-axes" width={width} height={height} aria-hidden="true">
      {children}
      {orientation === 'x' ? (
        <g className="aui-chart-ax">
          {grid
            ? valueTicks.map((t, i) => (
                <line
                  key={`g${i}`}
                  className="aui-chart-gridline"
                  x1={left}
                  x2={left + pw}
                  y1={top + t.pos}
                  y2={top + t.pos}
                  strokeDasharray={near(t.pos, baseline) ? undefined : gridDash}
                />
              ))
            : null}
          {valueTicks.map((t, i) => (
            <text
              key={`v${i}`}
              x={left - labelGap}
              y={top + t.pos}
              dy="0.34em"
              textAnchor="end"
              style={fs}
            >
              {t.label}
            </text>
          ))}
          {rightTicks?.map((t, i) => (
            <text
              key={`r${i}`}
              x={left + pw + labelGap}
              y={top + t.pos}
              dy="0.34em"
              textAnchor="start"
              style={fs}
            >
              {t.label}
            </text>
          ))}
          {catTicks.map((t, i) => (
            <text
              key={`c${i}`}
              x={left + t.pos}
              y={top + ph + labelGap + fontSize}
              textAnchor="middle"
              style={fs}
            >
              {t.label}
            </text>
          ))}
        </g>
      ) : (
        <g className="aui-chart-ax">
          {grid
            ? valueTicks.map((t, i) => (
                <line
                  key={`g${i}`}
                  className="aui-chart-gridline"
                  y1={top}
                  y2={top + ph}
                  x1={left + t.pos}
                  x2={left + t.pos}
                  strokeDasharray={near(t.pos, baseline) ? undefined : gridDash}
                />
              ))
            : null}
          {valueTicks.map((t, i) => (
            <text
              key={`v${i}`}
              x={left + t.pos}
              y={top + ph + labelGap + fontSize}
              textAnchor="middle"
              style={fs}
            >
              {t.label}
            </text>
          ))}
          {catTicks.map((t, i) => (
            <text
              key={`c${i}`}
              x={left - labelGap - 2}
              y={top + t.pos}
              dy="0.34em"
              textAnchor="end"
              style={fs}
            >
              {t.label}
            </text>
          ))}
        </g>
      )}
    </svg>
  );
}

export interface DefsProps {
  id: string;
  width: number;
  height: number;
  /** Blur of the gold line's glow (stdDeviation, px). */
  glowBlur?: number;
  /** One vertical fade per colour: [colour, top opacity]. */
  fades?: readonly (readonly [string, number])[];
  /** Fade direction: down for columns / lines, right-to-left for horizontal bars. */
}

/** Gold foil gradient (`#id-foil`), glow filter (`#id-glow`) and fades (`#id-fade-N`). */
export function ChartDefs({ id, width, height, glowBlur = 3, fades = [] }: DefsProps) {
  return (
    <defs>
      <linearGradient id={`${id}-foil`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" style={{ stopColor: 'var(--aui-chart-foil-0)' }} />
        <stop offset=".3" style={{ stopColor: 'var(--aui-chart-foil-1)' }} />
        <stop offset=".52" style={{ stopColor: 'var(--aui-chart-foil-2)' }} />
        <stop offset=".74" style={{ stopColor: 'var(--aui-chart-foil-3)' }} />
        <stop offset="1" style={{ stopColor: 'var(--aui-chart-foil-4)' }} />
      </linearGradient>
      <filter
        id={`${id}-glow`}
        filterUnits="userSpaceOnUse"
        x={-20}
        y={-20}
        width={width + 40}
        height={height + 40}
      >
        <feGaussianBlur stdDeviation={glowBlur} />
      </filter>
      {fades.map(([c, o], i) => (
        <linearGradient key={i} id={`${id}-fade-${i}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: c, stopOpacity: o }} />
          <stop offset="1" style={{ stopColor: c, stopOpacity: 0 }} />
        </linearGradient>
      ))}
    </defs>
  );
}

/** Width the value-axis labels need, estimated from their length (no measuring). */
export function labelWidth(labels: readonly string[], fontSize = 10.5) {
  let w = 0;
  for (const l of labels) {
    let u = 0;
    for (const ch of l) u += ch.charCodeAt(0) > 0x2e80 ? 1 : 0.58;
    w = Math.max(w, u * fontSize);
  }
  return Math.ceil(w);
}
