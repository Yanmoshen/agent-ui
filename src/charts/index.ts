/*
 * agent-ui/charts — SVG charts on D3 modules (d3-scale, d3-shape, d3-array, d3-quadtree), a separate
 * entry so apps that never draw a chart do not ship them. Styles live in the main
 * stylesheet (agent-ui/styles.css or agent-ui/theme.css + charts.css).
 */

/* ---------- foundation ---------- */
export { CHART_PALETTE, PALETTE_SIZE, seriesColor } from './core/theme';
export {
  formatNumber,
  formatPercent,
  formatDate,
  granularityFor,
  tickFormatter,
  type Abbreviate,
  type DateGranularity,
  type NumberFormatOptions,
} from './core/format';
export {
  bandIndex,
  extentOf,
  linear,
  nearestIndex,
  valueDomain,
  valueTicks,
  xModel,
  type ValueDomainOptions,
  type XModel,
  type XModelOptions,
  type XTick,
  type XValue,
} from './core/scales';
export { stackValues, type Stacked } from './core/stack';
export { lerpTree, useTween, easeInOut, type NumTree } from './core/tween';
export {
  ChartContainer,
  ChartMessage,
  ChartSkeleton,
  DataTable,
  Legend,
  Swatch,
  useEntrance,
  useReducedMotion,
  useWidth,
  type ChartContainerProps,
  type EnterPhase,
  type LegendItem,
  type PlotContext,
} from './core/frame';
export {
  HoverLayer,
  TooltipBody,
  type HoverGeometry,
  type HoverLayerProps,
  type HoverMarker,
} from './core/hover';
export {
  Axes,
  ChartDefs,
  SYMBOLS,
  areaPath,
  barPath,
  linePath,
  roundRect,
  symbolPath,
  type AxesProps,
  type AxisTick,
  type Curve,
  type PlotRect,
  type PointSymbol,
} from './core/svg';
export { prepare, summarize, type Prepared, type PreparedSeries } from './core/data';
export type { ChartBaseProps, ChartMargin, Datum, SeriesSpec, ValueFormat } from './core/types';

/* ---------- phase 5 · batch 1: basic charts ---------- */
export { LineChart, type LineChartProps } from './line-chart';
export { AreaChart, type AreaChartProps } from './area-chart';
export { StackedAreaChart, type StackedAreaChartProps } from './stacked-area-chart';
export type { LineStyleProps } from './line-family';
export { BarChart, type BarChartProps } from './bar-chart';
export { StackedBarChart, type StackedBarChartProps } from './stacked-bar-chart';
export { HorizontalBarChart, type HorizontalBarChartProps } from './horizontal-bar-chart';
export type { BarStyleProps } from './bar-family';
export { ComboChart, type ComboChartProps, type ComboSeriesSpec } from './combo-chart';
export { Sparkline, SparkBar, type SparklineProps, type SparkBarProps } from './spark';

/* ---------- phase 5 · batch 2: round and share charts ---------- */
export {
  TAU,
  arcPath,
  arcBounds,
  axisAngle,
  equalAngles,
  gaugeAngle,
  inSpan,
  layoutLabels,
  mergeSmall,
  normAngle,
  pieAngles,
  polarPoint,
  polygonPath,
  radarPoints,
  roseRadius,
  spanAt,
  spreadColumn,
  toPolar,
  type ArcSpan,
  type LabelSpot,
  type PieItem,
  type PlacedLabel,
} from './core/polar';
export { PolarHover, type PolarHoverProps } from './core/polar-hover';
export type { ChartFrameProps } from './core/types';
export { PieChart, type PieChartProps } from './pie-chart';
export { DonutChart, type DonutChartProps } from './donut-chart';
export { RoseChart, type RoseChartProps } from './rose-chart';
export type {
  CenterProps,
  PieActive,
  PieLabelContent,
  PieStyleProps,
  RoseStyleProps,
} from './pie-family';
export { PolarBarChart, type PolarBarChartProps, type PolarBarStyleProps } from './polar-bar-chart';
export { RadarChart, type RadarChartProps, type RadarStyleProps } from './radar-chart';
export { GaugeChart, thresholdAt, type GaugeChartProps, type GaugeThreshold } from './gauge-chart';
export { LiquidFillChart, waveMask, type LiquidFillChartProps } from './liquid-fill-chart';

/* ---------- phase 5 · batch 3: distribution and flow charts ---------- */
export { HitHover, type HitHoverProps } from './core/hit-hover';
export { bubbleAt, pointIndex, type PointIndex } from './core/nearest';
export {
  levelOf,
  levelThresholds,
  rampAt,
  rampColor,
  rampDomain,
  rampGradient,
  rampInk,
} from './core/ramp';
export {
  binValues,
  boxStats,
  bubbleRadius,
  density,
  funnelSteps,
  linearFit,
  silverman,
  waterfallSteps,
  type BinOptions,
  type Bins,
  type BoxStats,
  type FunnelStep,
  type LinearFit,
  type WaterfallInput,
  type WaterfallStep,
} from './core/stats';
export {
  calendarLayout,
  monthLabels,
  toDay,
  weekdayIndex,
  type CalendarDay,
  type CalendarLayout,
  type CalendarMonth,
} from './core/calendar';
export { ScatterChart, type ScatterChartProps } from './scatter-chart';
export { BubbleChart, type BubbleChartProps } from './bubble-chart';
export type {
  BrushProps,
  PointFamilyProps,
  PointSeriesSpec,
  SizeProps,
  TrendProps,
} from './scatter-family';
export { HeatmapChart, type HeatmapChartProps } from './heatmap-chart';
export { CalendarHeatmap, type CalendarHeatmapProps } from './calendar-heatmap';
export { BoxPlotChart, type BoxPlotChartProps } from './box-plot-chart';
export { HistogramChart, type HistogramChartProps } from './histogram-chart';
export { FunnelChart, type FunnelChartProps } from './funnel-chart';
export { WaterfallChart, type WaterfallChartProps } from './waterfall-chart';
export { BulletChart, type BulletChartProps } from './bullet-chart';
