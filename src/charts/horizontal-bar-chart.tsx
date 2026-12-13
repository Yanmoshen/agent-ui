import { BarFamily, type BarFamilyProps } from './bar-family';

export type HorizontalBarChartProps = BarFamilyProps & {
  /** Sort the rows by the first series. Default `none` (data order). */
  sort?: 'none' | 'asc' | 'desc';
};

const base = {
  kind: 'horizontal-bar',
  label: '横向条形图',
  stacked: false,
  normalize: false,
  horizontal: true,
} as const;
const MODES = {
  none: { ...base, sort: 'none' },
  asc: { ...base, sort: 'asc' },
  desc: { ...base, sort: 'desc' },
} as const;

/**
 * 横向条形图. Categories down the left, bars growing to the right with value labels at
 * their ends (`valueLabels`, default on); `sort` orders them by value. Rows are 34 px
 * apart unless `height` is given.
 */
export function HorizontalBarChart({ sort = 'none', ...props }: HorizontalBarChartProps) {
  return <BarFamily {...props} mode={MODES[sort]} />;
}
