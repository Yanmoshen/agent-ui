import { PointFamily, type PointFamilyProps, type SizeProps } from './scatter-family';

export interface BubbleChartProps extends PointFamilyProps, SizeProps {}

/**
 * 气泡图. A scatter with a third value as the bubble's area (radius on a square-root scale).
 * Large bubbles are drawn first so small ones stay on top, and bubbles with room carry their
 * name and value. Hover dims everything outside the bubble under the pointer.
 */
export function BubbleChart(props: BubbleChartProps) {
  return <PointFamily {...props} mode="bubble" />;
}
