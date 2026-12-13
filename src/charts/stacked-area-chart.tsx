import { LineFamily, type LineFamilyProps } from './line-family';

export type StackedAreaChartProps = Omit<LineFamilyProps, 'mode'> & {
  /** 100% mode: each x value's stack fills the height (shares of its total). Default false. */
  normalize?: boolean;
};

const STACKED = {
  kind: 'stacked-area',
  label: '堆叠面积图',
  areas: 'all',
  stacked: true,
  normalize: false,
} as const;
const NORMALIZED = { ...STACKED, label: '百分比堆叠面积图', normalize: true } as const;

/**
 * 堆叠面积图. Series stacked on each other (negative values stack down from zero); with
 * `normalize` every column shows shares of 100%. Hiding a series through the legend lets
 * the others settle onto the gap.
 */
export function StackedAreaChart({ normalize = false, ...props }: StackedAreaChartProps) {
  return (
    <LineFamily markers="none" glow={false} {...props} mode={normalize ? NORMALIZED : STACKED} />
  );
}
