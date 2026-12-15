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

/** A rectangle with every corner rounded. */
export function roundRect(x: number, y: number, w: number, h: number, r: number) {
  if (w <= 0 || h <= 0) return '';
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + q} ${y}H${x + w - q}Q${x + w} ${y} ${x + w} ${y + q}V${y + h - q}Q${x + w} ${y + h} ${x + w - q} ${y + h}H${x + q}Q${x} ${y + h} ${x} ${y + h - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`;
}

export type PointSymbol = 'circle' | 'diamond' | 'square' | 'triangle' | 'cross';

/** Symbols in the order series take them. */
export const SYMBOLS: readonly PointSymbol[] = ['circle', 'diamond', 'triangle', 'square', 'cross'];

const n2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Path data for many marks of one shape: `M x y tail` for each, in whole units. Written as
 * bytes and decoded once: thousands of marks joined as strings cost several times as much to
 * build, and again when React and the browser first read the result.
 */
export class MarkWriter {
  private buf = new Uint8Array(1 << 12);
  private n = 0;
  private readonly tail: Uint8Array;
  constructor(tail: string) {
    this.tail = new TextEncoder().encode(tail);
  }
  add(x: number, y: number) {
    const { tail } = this;
    if (this.n + tail.length + 24 > this.buf.length) {
      const grown = new Uint8Array(this.buf.length * 2 + tail.length);
      grown.set(this.buf);
      this.buf = grown;
    }
    this.buf[this.n++] = 77; // M
    this.int(Math.round(x) | 0);
    this.buf[this.n++] = 32;
    this.int(Math.round(y) | 0);
    for (let i = 0; i < tail.length; i++) this.buf[this.n++] = tail[i]!;
  }
  private int(v: number) {
    const { buf } = this;
    let n = this.n;
    if (v < 0) {
      buf[n++] = 45;
      v = -v;
    }
    let end = n + 1;
    for (let p = 10; p <= v; p *= 10) end++;
    this.n = end;
    while (end > n) {
      const q = (v / 10) | 0;
      buf[--end] = 48 + v - q * 10;
      v = q;
    }
  }
  toString() {
    return new TextDecoder().decode(this.buf.subarray(0, this.n));
  }
}

/**
 * A symbol of about the area of a circle of radius `r`, centred on the current point and drawn
 * with relative commands only: it works after `M0 0` (one mark) and after each `M x y` of one
 * long path (thousands of marks).
 */
export function symbolPath(type: PointSymbol, r: number): string {
  const q = n2(r);
  switch (type) {
    case 'diamond': {
      const d = n2(r * 1.25);
      return `m0 ${-d}l${d} ${d}l${-d} ${d}l${-d} ${-d}z`;
    }
    case 'square': {
      const a = n2(r * 0.89);
      return `m${-a} ${-a}h${2 * a}v${2 * a}h${-2 * a}z`;
    }
    case 'triangle': {
      const a = n2(r * 1.35);
      const h = n2(r * 2.33);
      return `m0 ${n2(-h * 0.62)}l${a} ${h}h${-2 * a}z`;
    }
    case 'cross': {
      const a = n2(r * 0.36);
      const b = n2(r * 1.12);
      const c = n2(b - a);
      return `m${-a} ${-b}h${2 * a}v${c}h${c}v${2 * a}h${-c}v${c}h${-2 * a}v${-c}h${-c}v${-2 * a}h${c}z`;
    }
    default:
      return `m${-q} 0a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0z`;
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
  /** Grid lines at the category ticks too (two number axes; 'x' orientation). Default false. */
  catGrid?: boolean;
  /** Axis names: under the right end of the bottom axis, and above the left one ('x' orientation). */
  bottomTitle?: React.ReactNode;
  leftTitle?: React.ReactNode;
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
  catGrid = false,
  bottomTitle,
  leftTitle,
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
          {catGrid
            ? catTicks.map((t, i) => (
                <line
                  key={`cg${i}`}
                  className="aui-chart-gridline"
                  x1={left + t.pos}
                  x2={left + t.pos}
                  y1={top}
                  y2={top + ph}
                  strokeDasharray={gridDash}
                />
              ))
            : null}
          {leftTitle ? (
            <text className="aui-chart-axtitle" x={2} y={fontSize} style={fs}>
              {leftTitle}
            </text>
          ) : null}
          {bottomTitle ? (
            <text
              className="aui-chart-axtitle"
              x={left + pw}
              y={top + ph + labelGap + fontSize * 2 + 5}
              textAnchor="end"
              style={fs}
            >
              {bottomTitle}
            </text>
          ) : null}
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
  /** One soft sphere per colour (points, bubbles); `foil` gives the gold one. */
  orbs?: readonly string[];
}

/**
 * Gold foil gradients (`#id-foil` across, `#id-foilv` down), glow filter (`#id-glow`), fades
 * (`#id-fade-N`) and spheres (`#id-orb-N`).
 */
export function ChartDefs({ id, width, height, glowBlur = 3, fades = [], orbs = [] }: DefsProps) {
  return (
    <defs>
      <linearGradient id={`${id}-foil`} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" style={{ stopColor: 'var(--aui-chart-foil-0)' }} />
        <stop offset=".3" style={{ stopColor: 'var(--aui-chart-foil-1)' }} />
        <stop offset=".52" style={{ stopColor: 'var(--aui-chart-foil-2)' }} />
        <stop offset=".74" style={{ stopColor: 'var(--aui-chart-foil-3)' }} />
        <stop offset="1" style={{ stopColor: 'var(--aui-chart-foil-4)' }} />
      </linearGradient>
      <linearGradient id={`${id}-foilv`} x1="0" x2="0.18" y1="0" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--aui-chart-foil-1)' }} />
        <stop offset=".16" style={{ stopColor: 'var(--aui-chart-foil-0)' }} />
        <stop offset=".42" style={{ stopColor: 'var(--aui-chart-foil-1)' }} />
        <stop offset="1" style={{ stopColor: 'var(--aui-chart-foil-2)' }} />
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
      {orbs.map((c, i) => (
        <radialGradient key={`o${i}`} id={`${id}-orb-${i}`} cx=".36" cy=".3" r=".78">
          {c === 'foil' ? (
            <>
              <stop offset="0" style={{ stopColor: 'var(--aui-chart-foil-0)' }} />
              <stop offset=".42" style={{ stopColor: 'var(--aui-chart-foil-1)' }} />
              <stop offset="1" style={{ stopColor: 'var(--aui-chart-foil-2)' }} />
            </>
          ) : (
            <>
              <stop offset="0" style={{ stopColor: `color-mix(in oklab, ${c} 72%, #fff)` }} />
              <stop offset=".6" style={{ stopColor: c }} />
              <stop offset="1" style={{ stopColor: `color-mix(in oklab, ${c} 92%, #000)` }} />
            </>
          )}
        </radialGradient>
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

/** Ink for text on a filled mark: dark on gold and sand, paper on the deeper colours. */
export const inkOn = (color: string, gold: boolean) =>
  gold || color === 'var(--aui-chart-1)' || color === 'var(--aui-chart-5)' ? 'dark' : 'paper';
