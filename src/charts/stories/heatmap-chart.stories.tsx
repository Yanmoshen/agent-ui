import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  baseArgTypes,
  footfall,
  nextSeed,
  range,
} from '../../showcase/chart-kit';
import { HeatmapChart, type HeatmapChartProps } from '../heatmap-chart';

const data = footfall();

const meta = {
  title: 'Charts/HeatmapChart',
  component: HeatmapChart,
  parameters: {
    docs: {
      description: {
        component:
          '热力图：类别 × 类别的圆角格子，留细缝。颜色从宣纸白到深金箔（暗色主题是墨色到亮金），由数值和固定量程决定，不会随当前数据拉伸；传 domain 固定量程。入场沿对角线扫过；悬停时当前行和列保持清晰，其余压暗，色条上的小箭头指出数值位置。聚焦后用四个方向键移动。',
      },
    },
  },
  args: {
    data,
    x: '时段',
    y: '星期',
    valueKey: '客流',
    valueName: '客流（人次）',
    title: '门店客流 · 星期与时段',
    description: '人次',
    domain: [0, 600],
    cellRadius: 4,
    cellGap: 3,
    rowHeight: 30,
    height: 240,
    valueLabels: false,
    labelFontSize: 11,
    legendWidth: 120,
    highlight: true,
    sweepMs: 950,
    sweepDelay: 80,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    domain: { control: 'object' },
    cellRadius: range(0, 16, 0.5),
    cellGap: range(0, 12, 0.5),
    rowHeight: range(14, 60, 1),
    labelFontSize: range(8, 16, 0.5),
    legendWidth: range(40, 260, 5),
    sweepMs: range(0, 4000, 50),
    sweepDelay: range(0, 2000, 10),
  },
  render: (args) => (
    <ChartPlayground initial={data} next={() => footfall(nextSeed())}>
      {(rows, playKey) => <HeatmapChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<HeatmapChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Numbers in the cells, gaps in the data, own colour stops. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <HeatmapChart
            title="品类 × 地区毛利率 · 带数值"
            description="%"
            data={['护肤', '彩妆', '香氛', '个护', '礼盒'].flatMap((品类, r) =>
              ['华东', '华南', '华北', '西南', '华中'].map((地区, c) => ({
                品类,
                地区,
                毛利率: r === 3 && c === 4 ? null : 18 + ((r * 13 + c * 19 + r * c * 5) % 44),
              })),
            )}
            x="地区"
            y="品类"
            valueKey="毛利率"
            domain={[0, 60]}
            valueLabels
            rowHeight={38}
          />
          <HeatmapChart
            title="客服工单 · 自定义色带"
            description="单"
            data={footfall(8).map((r) => ({ ...r, 工单: Math.round(r.客流 / 9) }))}
            x="时段"
            y="星期"
            valueKey="工单"
            colors={['var(--aui-chart-track)', 'var(--aui-chart-2)']}
            cellRadius={2}
            cellGap={2}
          />
        </>
      )}
    </ChartExamples>
  ),
};
