import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  AD_CHANNELS,
  ChartExamples,
  ChartPlayground,
  REGIONS,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { BubbleChart, type BubbleChartProps } from '../bubble-chart';

const meta = {
  title: 'Charts/BubbleChart',
  component: BubbleChart,
  parameters: {
    docs: {
      description: {
        component:
          '气泡图：在散点上用面积表示第三个数值（半径按平方根换算）。大的先画、小的在上面，放得下的气泡写名称和数值，图例行给出两个参考大小。悬停时只留下指针下的气泡，其余压暗；更新数据时位置和大小一起过渡。',
      },
    },
  },
  args: {
    data: AD_CHANNELS,
    x: '获客成本',
    y: '转化率',
    size: '成交额',
    groupKey: '类型',
    labelKey: '渠道',
    title: '投放渠道效率',
    xTitle: '获客成本（元）',
    yTitle: '转化率（%）',
    sizeTitle: '成交额（万元）',
    height: 340,
    maxRadius: 38,
    minRadius: 5,
    labels: true,
    sizeLabels: true,
    labelFontSize: 11.5,
    sizeLegend: true,
    pointOpacity: 0.86,
    rimWidth: 1.5,
    foil: true,
    glow: true,
    glowOpacity: 0.2,
    glowBlur: 4,
    dim: true,
    hoverRadius: 8,
    popMs: 460,
    popDelay: 120,
    popSpread: 620,
    overshoot: 1.08,
    axisTitles: true,
    grid: true,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    maxRadius: range(10, 80, 1),
    minRadius: range(0, 20, 0.5),
    labelFontSize: range(8, 16, 0.5),
    pointOpacity: range(0.1, 1, 0.02),
    rimWidth: range(0, 4, 0.1),
    glowOpacity: range(0, 1, 0.02),
    glowBlur: range(0, 12, 0.5),
    hoverRadius: range(0, 40, 1),
    popMs: range(0, 2000, 20),
    popDelay: range(0, 2000, 10),
    popSpread: range(0, 3000, 20),
    overshoot: range(1, 1.5, 0.01),
  },
  render: (args) => (
    <ChartPlayground initial={AD_CHANNELS} next={() => jitter(AD_CHANNELS, 0.24)}>
      {(rows, playKey) => <BubbleChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<BubbleChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** One series without a legend; many small bubbles without labels. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <BubbleChart
            title="地区营收、增速与门店数"
            data={REGIONS.map((r, i) => ({
              地区: r.地区,
              营收: r.营收,
              增速: Math.round((r.营收 / r.去年 - 1) * 1000) / 10,
              门店数: [128, 96, 84, 61, 52, 33, 38][i],
            }))}
            x="营收"
            y="增速"
            size="门店数"
            labelKey="地区"
            xTitle="营收（万元）"
            yTitle="同比（%）"
            maxRadius={34}
            height={280}
          />
          <BubbleChart
            title="商品毛利与销量 · 小气泡"
            data={Array.from({ length: 42 }, (_, i) => ({
              商品: `SKU-${1001 + i}`,
              品类: ['护肤', '彩妆', '香氛'][i % 3],
              毛利率: 28 + ((i * 17) % 40),
              月销: 200 + ((i * 331) % 2600),
              库存: 40 + ((i * 97) % 900),
            }))}
            x="毛利率"
            y="月销"
            size="库存"
            groupKey="品类"
            labelKey="商品"
            xTitle="毛利率（%）"
            yTitle="月销量（件）"
            sizeTitle="库存（件）"
            maxRadius={18}
            labels={false}
            height={280}
          />
        </>
      )}
    </ChartExamples>
  ),
};
