import { PieFamily, type PieFamilyProps, type PieMode } from './pie-family';

export type RoseChartProps = Omit<
  PieFamilyProps,
  'center' | 'centerLabel' | 'centerFontSize' | 'centerContent'
>;

const MODE: PieMode = {
  kind: 'rose',
  label: '玫瑰图',
  defaults: {
    innerRadius: 0.14,
    gap: 2,
    cornerRadius: 3,
    labels: 'outside',
    labelContent: 'name-value',
    otherThreshold: 0,
  },
};

/**
 * Rose chart (Nightingale): equal angles, each petal's radius from its value — by area
 * (`roseMode` 'area', the default, so a petal's size reads true) or by radius.
 */
export function RoseChart(props: RoseChartProps) {
  return <PieFamily {...props} mode={MODE} />;
}
