import { PieFamily, type PieFamilyProps, type PieMode } from './pie-family';

export type DonutChartProps = Omit<PieFamilyProps, 'roseMode' | 'roseRings'>;

const MODE: PieMode = {
  kind: 'donut',
  label: '环形图',
  defaults: {
    innerRadius: 0.64,
    gap: 2.5,
    cornerRadius: 4,
    labels: 'none',
    labelContent: 'percent',
    otherThreshold: 0,
  },
};

/**
 * Donut chart: a ring of slices around a centre that shows the total and, on hover, the
 * hovered slice (or `centerContent`). `startAngle` / `endAngle` make a half or partial ring.
 */
export function DonutChart(props: DonutChartProps) {
  return <PieFamily {...props} mode={MODE} />;
}
