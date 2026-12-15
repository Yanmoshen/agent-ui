import type * as React from 'react';
import type { NumberFormatOptions } from './format';
import type { XValue } from './scales';

/** One series: which field of each row it reads, its name and (optionally) its colour. */
export interface SeriesSpec {
  /** Field of each data row holding this series' value. */
  key: string;
  /** Name in the legend, tooltip and summary. Default: the key. */
  name?: string;
  /** CSS colour. Default: the palette colour for its position (the first is gold foil). */
  color?: string;
}

export type Datum = Record<string, unknown>;

export type ValueFormat = NumberFormatOptions | ((value: number) => string);

export interface ChartMargin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Props every cartesian chart shares (all visual numbers have defaults). */
export interface ChartBaseProps {
  /** Rows of data, one per x value. */
  data: readonly Datum[];
  /** Field of each row holding its x value (category, number or Date). Default `x`. */
  x?: string;
  /** The series to draw. */
  series: readonly SeriesSpec[];

  /** Card title. */
  title?: React.ReactNode;
  /** A small line next to the title (a unit such as 万元). */
  description?: React.ReactNode;
  /** Draw the card (8px radius, layered soft shadows). Default true. */
  card?: boolean;
  /** Height of the plot area including axes, px. Default 240. */
  height?: number;
  /** Fixed width in px. Default: the container's width, measured on resize. */
  width?: number;
  /** Space around the plot; left/bottom default to what the axis labels need. */
  margin?: Partial<ChartMargin>;

  /** Legend under the chart; click a series to hide or show it. Default true with 2+ series. */
  legend?: boolean;
  /** Hover / keyboard tooltip. Default true. */
  tooltip?: boolean;
  /**
   * Up to this many points, every tooltip is rendered once and hover only switches
   * between them (no layout while hovering); above it one tooltip is filled per point.
   * Default 60.
   */
  tooltipPrerenderLimit?: number;
  /** Dashed horizontal grid. Default true. */
  grid?: boolean;
  /** Grid dash pattern (the base line is solid). Default `2 4`. */
  gridDash?: string;
  /** About how many value ticks. Default 5. */
  tickCount?: number;
  /** Axis label size, px. Default 10.5. */
  axisFontSize?: number;
  /** Value format for axis, tooltip and labels (options or a function). */
  valueFormat?: ValueFormat;
  /** Label of an x value in tooltips and on category axes (time and number axes keep their own tick labels). */
  xFormat?: (value: XValue, index: number) => string;
  /** Fixed value-axis ends. */
  yMin?: number;
  yMax?: number;

  /** Show a skeleton shimmer instead of the chart. */
  loading?: boolean;
  /** Show an error state with this message. */
  error?: React.ReactNode;
  /** Retry button in the error state. */
  onRetry?: () => void;
  /** Text of the empty state. Default 暂无数据. */
  emptyText?: React.ReactNode;

  /** Accessible summary. Default: generated from the data. */
  ariaLabel?: string;
  /** Render a visually hidden data table for screen readers. Default false. */
  dataTable?: boolean;

  /** Entrance and update motion. Default true (reduced motion always shows the final chart). */
  animate?: boolean;
  /** A new value replays the entrance. */
  playKey?: React.Key;
  /** Length of a data update, ms. Default 600. */
  updateMs?: number;
  /** Called with the active point index (-1 when none). */
  onActiveChange?: (index: number) => void;

  className?: string;
  style?: React.CSSProperties;
}

/**
 * Props every chart shares, cartesian or round: the card, states, legend, tooltip, motion
 * and accessibility (all visual numbers have defaults).
 */
export type ChartFrameProps = Pick<
  ChartBaseProps,
  | 'title'
  | 'description'
  | 'card'
  | 'height'
  | 'width'
  | 'legend'
  | 'tooltip'
  | 'valueFormat'
  | 'loading'
  | 'error'
  | 'onRetry'
  | 'emptyText'
  | 'ariaLabel'
  | 'dataTable'
  | 'animate'
  | 'playKey'
  | 'updateMs'
  | 'onActiveChange'
  | 'className'
  | 'style'
>;

/** The part of `ChartFrameProps` that goes straight to ChartContainer. */
export const frameProps = (p: ChartFrameProps) => ({
  title: p.title,
  description: p.description,
  card: p.card,
  width: p.width,
  loading: p.loading,
  error: p.error,
  onRetry: p.onRetry,
  emptyText: p.emptyText,
  animate: p.animate,
  playKey: p.playKey,
  className: p.className,
  style: p.style,
});

/** A plain-text title, for summaries and table captions. */
export const textTitle = (title: React.ReactNode) =>
  typeof title === 'string' && title ? title : undefined;
