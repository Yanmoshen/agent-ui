import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  nextSeed,
  range,
  storeSales,
} from '../../showcase/chart-kit';
import { BoxPlotChart, type BoxPlotChartProps } from '../box-plot-chart';

const data = storeSales();
const last = storeSales(40);

const meta = {
  title: 'Charts/BoxPlotChart',
  component: BoxPlotChart,
  parameters: {
    docs: {
      description: {
        component:
          '箱线图：直接传原始数值，组件算出四分位、须线（1.5 倍四分位距）和异常值；也可以传现成的统计量。箱体从中位线向两端展开，异常值随后浮现；菱形是均值。悬停列出五个数和异常值个数，其余类别压暗。支持多系列和横向。',
      },
    },
  },
  args: {
    data,
    x: '城市',
    series: [{ key: '日销售额' }],
    title: '门店日销售额分布',
    description: '万元 · 每城 60 店',
    height: 280,
    horizontal: false,
    whiskerRange: 1.5,
    maxBoxWidth: 46,
    bandPadding: 0.42,
    boxGap: 6,
    boxRadius: 4,
    strokeWidth: 1.4,
    medianWidth: 2.4,
    whiskerWidth: 1.3,
    capWidth: 0.46,
    showMean: true,
    showOutliers: true,
    outlierRadius: 2.8,
    valueLabels: false,
    foil: true,
    riseMs: 720,
    riseDelay: 120,
    stagger: 90,
    overshoot: 1.05,
    dim: true,
    animate: true,
    tooltip: true,
  },
  argTypes: {
    ...baseArgTypes,
    fillOpacity: { control: 'object' },
    whiskerRange: range(0, 4, 0.1),
    maxBoxWidth: range(6, 120, 1),
    bandPadding: range(0, 0.9, 0.02),
    boxGap: range(0, 24, 1),
    boxRadius: range(0, 16, 0.5),
    strokeWidth: range(0.5, 4, 0.1),
    medianWidth: range(0.5, 6, 0.1),
    whiskerWidth: range(0.5, 4, 0.1),
    capWidth: range(0, 1, 0.02),
    outlierRadius: range(1, 8, 0.1),
    labelFontSize: range(8, 16, 0.5),
    riseMs: range(0, 3000, 50),
    riseDelay: range(0, 2000, 10),
    stagger: range(0, 400, 5),
    overshoot: range(1, 1.3, 0.01),
  },
  render: (args) => (
    <ChartPlayground initial={data} next={() => storeSales(nextSeed())}>
      {(rows, playKey) => <BoxPlotChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<BoxPlotChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** This year against last year, lying boxes from given statistics. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <BoxPlotChart
            title="日销售额 · 今年与去年"
            description="万元"
            data={data
              .slice(0, 5)
              .map((r, i) => ({ 城市: r.城市, 今年: r.日销售额, 去年: last[i]!.日销售额 }))}
            x="城市"
            series={[{ key: '今年' }, { key: '去年', color: 'var(--aui-chart-4)' }]}
          />
          <BoxPlotChart
            title="配送时长 · 横向，传统计量"
            description="小时"
            data={[
              {
                线路: '同城',
                时长: { min: 2, q1: 3.5, median: 4.6, q3: 6.2, max: 9, outliers: [14] },
              },
              {
                线路: '省内',
                时长: { min: 8, q1: 14, median: 19, q3: 25, max: 36, outliers: [46, 49] },
              },
              { 线路: '跨省', 时长: { min: 22, q1: 33, median: 41, q3: 50, max: 68, mean: 43 } },
              { 线路: '偏远', 时长: { min: 48, q1: 60, median: 71, q3: 84, max: 102, mean: 73 } },
            ]}
            x="线路"
            series={[{ key: '时长' }]}
            horizontal
            valueLabels
          />
        </>
      )}
    </ChartExamples>
  ),
};
