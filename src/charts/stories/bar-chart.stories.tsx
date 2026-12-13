import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CHANNELS,
  ChartExamples,
  ChartPlayground,
  MONTHLY,
  REGIONS,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { BarChart, type BarChartProps } from '../bar-chart';

const data = CHANNELS.map(({ 季度, 线上, 门店, 批发 }) => ({ 季度, 线上, 门店, 批发 }));
const SERIES = [{ key: '线上' }, { key: '门店' }, { key: '批发' }];

const meta = {
  title: 'Charts/BarChart',
  component: BarChart,
  parameters: {
    docs: {
      description: {
        component:
          '柱状图（分组）：每个类别一组柱子，圆角顶部带一道细高光；入场时各组依次升起，略微冲过头再落定。悬停时其他类别被压暗，提示框列出这一组的数值；负数从零线往下画。图例隐藏一个系列时，组内其余柱子平滑地分掉空出来的位置。',
      },
    },
  },
  args: {
    data,
    x: '季度',
    series: SERIES,
    title: '各季度渠道销售',
    description: '万元',
    height: 240,
    barRadius: 4,
    barGap: 3,
    bandPadding: 0.3,
    maxBarWidth: 56,
    sheen: true,
    sheenHeight: 2,
    sheenOpacity: 0.35,
    riseMs: 750,
    riseDelay: 120,
    stagger: 90,
    overshoot: 1.04,
    dim: true,
    valueLabels: false,
    labelFontSize: 11,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    barRadius: range(0, 16, 0.5),
    barGap: range(0, 16, 0.5),
    bandPadding: range(0, 0.9, 0.02),
    maxBarWidth: range(4, 120, 1),
    sheenHeight: range(0, 6, 0.5),
    sheenOpacity: range(0, 1, 0.05),
    riseMs: range(0, 3000, 50),
    riseDelay: range(0, 2000, 10),
    stagger: range(0, 400, 5),
    overshoot: range(1, 1.3, 0.01),
    labelFontSize: range(8, 16, 0.5),
  },
  render: (args) => (
    <ChartPlayground initial={data} next={(d) => jitter(d)}>
      {(rows, playKey) => <BarChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<BarChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Monthly profit with losses, year-on-year by region with value labels, one series. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <BarChart
            title="月度净利润（含亏损月）"
            description="万元"
            data={MONTHLY.map((r, i) => ({
              月份: r.月份,
              净利润: [-6, -2, 4, 9, 12, -3, 15, 18, 11, 20, 24, 29][i],
            }))}
            x="月份"
            series={[{ key: '净利润' }]}
          />
          <BarChart
            title="各地区营收 · 今年与去年"
            description="万元"
            data={REGIONS.slice(0, 5)}
            x="地区"
            series={[
              { key: '营收', name: '今年' },
              { key: '去年', color: 'var(--aui-chart-5)' },
            ]}
            valueFormat={{ abbreviate: 'auto' }}
          />
          <BarChart
            title="季度营收 · 数值标签"
            description="万元"
            data={[
              { 季度: '一季度', 营收: 135 },
              { 季度: '二季度', 营收: 175 },
              { 季度: '三季度', 营收: 207 },
              { 季度: '四季度', 营收: 253 },
            ]}
            x="季度"
            series={[{ key: '营收' }]}
            valueLabels
            maxBarWidth={44}
          />
        </>
      )}
    </ChartExamples>
  ),
};
