import { LineFamily, type LineFamilyProps } from './line-family';

export type AreaChartProps = Omit<LineFamilyProps, 'mode'>;

const MODE = {
  kind: 'area',
  label: '面积图',
  areas: 'all',
  stacked: false,
  normalize: false,
} as const;

/** 面积图. Every series as a line over a soft fade of its colour; the first in gold foil. */
export function AreaChart(props: AreaChartProps) {
  return <LineFamily markers="none" {...props} mode={MODE} />;
}
