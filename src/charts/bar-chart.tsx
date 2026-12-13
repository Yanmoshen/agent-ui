import { BarFamily, type BarFamilyProps } from './bar-family';

export type BarChartProps = BarFamilyProps;

const MODE = {
  kind: 'bar',
  label: '柱状图',
  stacked: false,
  normalize: false,
  horizontal: false,
  sort: 'none',
} as const;

/**
 * 柱状图. One or more series as grouped columns with rounded tops and a thin sheen; the
 * columns rise one after another (with a tiny overshoot) when the chart first comes into
 * view. Hover dims the other categories; negative values hang below the zero line.
 */
export function BarChart(props: BarChartProps) {
  return <BarFamily {...props} mode={MODE} />;
}
