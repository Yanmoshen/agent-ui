import { LineFamily, type LineFamilyProps } from './line-family';

export type LineChartProps = Omit<LineFamilyProps, 'mode'> & {
  /** Gold area fade under the first series. Default true. */
  area?: boolean;
};

const WITH_AREA = {
  kind: 'line',
  label: '折线图',
  areas: 'first',
  stacked: false,
  normalize: false,
} as const;
const NO_AREA = { ...WITH_AREA, areas: 'none' } as const;

/**
 * 折线图. Smooth, straight or step lines for one or more series; the first in gold foil
 * with a soft glow and a gold area fade. Lines draw in from the left when the chart first
 * comes into view; hover (or the arrow keys) shows a crosshair, gold ring markers and a
 * kraft-paper tooltip. Any number of points: the nearest one is found by bisection.
 */
export function LineChart({ area = true, ...props }: LineChartProps) {
  return <LineFamily {...props} mode={area ? WITH_AREA : NO_AREA} />;
}
