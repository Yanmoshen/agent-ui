import { BarFamily, type BarFamilyProps } from './bar-family';

export type StackedBarChartProps = BarFamilyProps & {
  /** 100% mode: every column fills the height (shares of its total). Default false. */
  normalize?: boolean;
};

const STACKED = {
  kind: 'stacked-bar',
  label: '堆叠柱状图',
  stacked: true,
  normalize: false,
  horizontal: false,
  sort: 'none',
} as const;
const NORMALIZED = { ...STACKED, label: '百分比堆叠柱状图', normalize: true } as const;

/**
 * 堆叠柱状图. Series stacked in one column per category, the top segment rounded with a
 * thin sheen and a hairline between segments; `normalize` shows shares of 100%. The tooltip
 * title carries the column's total.
 */
export function StackedBarChart({ normalize = false, ...props }: StackedBarChartProps) {
  return <BarFamily {...props} mode={normalize ? NORMALIZED : STACKED} />;
}
