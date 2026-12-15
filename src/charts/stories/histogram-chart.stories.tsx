import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  nextSeed,
  orderValues,
  range,
  storeRepeat,
} from '../../showcase/chart-kit';
import { HistogramChart, type HistogramChartProps } from '../histogram-chart';

const data = orderValues();

const meta = {
  title: 'Charts/HistogramChart',
  component: HistogramChart,
  parameters: {
    docs: {
      description: {
        component:
          '直方图：传原始数值，按区间个数、区间宽度或自定义分界点分组，边界落在整数上。金箔柱子从左到右升起，可以叠加密度曲线，并用虚线标出均值或中位数。悬停给出区间、数量、占比和累计占比。',
      },
    },
  },
  args: {
    data,
    valueName: '客单价（元）',
    countName: '订单数',
    title: '订单客单价分布',
    description: '1,200 单',
    height: 280,
    bins: 24,
    mode: 'count',
    density: true,
    densityWidth: 2.2,
    densityFill: 0.14,
    reference: 'median',
    barGap: 1.5,
    barRadius: 3,
    sheenHeight: 2,
    sheenOpacity: 0.45,
    valueLabels: false,
    axisTitles: true,
    riseMs: 700,
    riseDelay: 120,
    stagger: 34,
    overshoot: 1.04,
    drawMs: 1000,
    dim: true,
    animate: true,
    tooltip: true,
  },
  argTypes: {
    ...baseArgTypes,
    thresholds: { control: 'object' },
    mode: { control: 'inline-radio', options: ['count', 'percent'] },
    reference: { control: 'inline-radio', options: ['none', 'mean', 'median'] },
    bins: range(2, 60, 1),
    binWidth: range(0, 100, 5),
    bandwidth: range(0, 80, 1),
    densityWidth: range(0.5, 6, 0.1),
    densityFill: range(0, 0.6, 0.02),
    barGap: range(0, 12, 0.5),
    barRadius: range(0, 12, 0.5),
    sheenHeight: range(0, 6, 0.5),
    sheenOpacity: range(0, 1, 0.05),
    labelFontSize: range(8, 16, 0.5),
    riseMs: range(0, 3000, 50),
    riseDelay: range(0, 2000, 10),
    stagger: range(0, 200, 2),
    overshoot: range(1, 1.3, 0.01),
    drawMs: range(0, 4000, 50),
  },
  render: (args) => (
    <ChartPlayground initial={data} next={() => orderValues(1200, nextSeed())}>
      {(rows, playKey) => <HistogramChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<HistogramChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Own cut points of uneven width, shares with labels in another colour. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <HistogramChart
            title="订单金额档位 · 自定义分界"
            data={data}
            valueName="金额（元）"
            countName="订单数"
            thresholds={[0, 50, 100, 150, 200, 300, 400]}
            valueLabels
          />
          <HistogramChart
            title="门店复购率 · 占比"
            data={storeRepeat()}
            valueKey="复购率"
            valueName="复购率（%）"
            countName="门店"
            binWidth={4}
            mode="percent"
            valueLabels
            color="var(--aui-chart-2)"
            reference="mean"
          />
        </>
      )}
    </ChartExamples>
  ),
};
