import { PieFamily, type PieFamilyProps, type PieMode } from './pie-family';

export type PieChartProps = Omit<PieFamilyProps, 'roseMode' | 'roseRings'>;

const MODE: PieMode = {
  kind: 'pie',
  label: '饼图',
  defaults: {
    innerRadius: 0,
    gap: 2,
    cornerRadius: 3,
    labels: 'outside',
    labelContent: 'name-percent',
    otherThreshold: 0.03,
  },
};

/**
 * Pie chart: slices by share, the first in gold foil. Labels sit outside on leader lines
 * and never overlap (percent, value or name); slices under `otherThreshold` of the total
 * merge into one 其他 slice. Hover lifts a slice and dims the rest.
 */
export function PieChart(props: PieChartProps) {
  return <PieFamily {...props} mode={MODE} />;
}
