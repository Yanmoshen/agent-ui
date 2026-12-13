import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  REGIONS,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { HorizontalBarChart, type HorizontalBarChartProps } from '../horizontal-bar-chart';

const meta = {
  title: 'Charts/HorizontalBarChart',
  component: HorizontalBarChart,
  parameters: {
    docs: {
      description: {
        component:
          '横向条形图：类别在左边一行一个，条形向右伸展，末端标数值；sort 按数值排序（升序/降序）。入场时条形依次向右长出来，悬停压暗其他行。适合排行榜和类别名较长的对比。',
      },
    },
  },
  args: {
    data: REGIONS,
    x: '地区',
    series: [{ key: '营收' }],
    title: '各地区营收排行',
    description: '万元',
    sort: 'desc',
    valueLabels: true,
    labelFontSize: 11,
    barRadius: 4,
    bandPadding: 0.36,
    maxBarWidth: 56,
    riseMs: 750,
    riseDelay: 120,
    stagger: 70,
    overshoot: 1.04,
    dim: true,
    animate: true,
    tooltip: true,
  },
  argTypes: {
    ...baseArgTypes,
    height: range(120, 600, 10),
    sort: { control: 'inline-radio', options: ['none', 'asc', 'desc'] },
    labelFontSize: range(8, 16, 0.5),
    barRadius: range(0, 16, 0.5),
    bandPadding: range(0, 0.9, 0.02),
    maxBarWidth: range(4, 120, 1),
    riseMs: range(0, 3000, 50),
    riseDelay: range(0, 2000, 10),
    stagger: range(0, 400, 5),
    overshoot: range(1, 1.3, 0.01),
  },
  render: (args) => (
    <ChartPlayground initial={REGIONS} next={(d) => jitter(d, 0.35)}>
      {(rows, playKey) => <HorizontalBarChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<HorizontalBarChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Product ranking, two years per region, a change chart with negatives. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <HorizontalBarChart
            title="热销商品 Top 6"
            description="件"
            data={[
              { 商品: '桂花乌龙礼盒', 销量: 12840 },
              { 商品: '手工金箔信笺', 销量: 9620 },
              { 商品: '白瓷盖碗', 销量: 7310 },
              { 商品: '秋日限定香薰', 销量: 6980 },
              { 商品: '黄铜书签', 销量: 4420 },
              { 商品: '竹编茶席', 销量: 3150 },
            ]}
            x="商品"
            series={[{ key: '销量' }]}
            sort="desc"
            valueFormat={{ abbreviate: 'auto' }}
          />
          <HorizontalBarChart
            title="各地区营收 · 今年与去年"
            description="万元"
            data={REGIONS.slice(0, 5)}
            x="地区"
            series={[
              { key: '营收', name: '今年' },
              { key: '去年', color: 'var(--aui-chart-5)' },
            ]}
            legend
          />
          <HorizontalBarChart
            title="各地区同比增减"
            description="万元"
            data={REGIONS.map((r) => ({ 地区: r.地区, 增减: r.营收 - r.去年 }))}
            x="地区"
            series={[{ key: '增减', color: 'var(--aui-chart-2)' }]}
            sort="desc"
            valueFormat={{ signed: true }}
          />
        </>
      )}
    </ChartExamples>
  ),
};
