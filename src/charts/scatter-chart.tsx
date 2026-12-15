import {
  PointFamily,
  type BrushProps,
  type PointFamilyProps,
  type TrendProps,
} from './scatter-family';

export interface ScatterChartProps extends PointFamilyProps, TrendProps, BrushProps {
  /** Radius of a point, px (other symbols take about the same area). Default 4.6. */
  pointRadius?: number;
}

/**
 * 散点图. One row per point on two number axes; `groupKey` sorts the points into series with
 * their own colour and symbol. The points pop in from left to right, hover finds the nearest
 * point in both directions (a quadtree: 10,000 points are fine), `trend` draws least-squares
 * lines with their R², and `brush` zooms into a dragged rectangle.
 */
export function ScatterChart(props: ScatterChartProps) {
  return <PointFamily {...props} mode="scatter" />;
}
