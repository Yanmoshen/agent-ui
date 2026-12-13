import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  SATISFACTION,
  SATISFACTION_SERIES,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { RadarChart, type RadarChartProps } from '../radar-chart';

const meta = {
  title: 'Charts/RadarChart',
  component: RadarChart,
  parameters: {
    docs: {
      description: {
        component:
          '雷达图：每个维度一条轴，每个系列一块低透明度的填充区域和描边，第一个系列为金箔描边带柔光；网格可选多边形或圆形，相间的环带有极淡的底色，刻度值沿第一条轴标注。`max` 可统一设置，也可按轴分别设置。入场时各系列依次从中心长出；悬停时最近的轴亮起虚线，各系列在该轴上的点出现金色圆环，提示框列出所有系列的数值。',
      },
    },
  },
  args: {
    data: SATISFACTION,
    x: '维度',
    series: SATISFACTION_SERIES,
    title: '客户满意度',
    description: '分',
    height: 300,
    max: 100,
    gridShape: 'polygon',
    levels: 5,
    bands: true,
    levelLabels: true,
    startAngle: 0,
    fillOpacity: 0.1,
    firstFillOpacity: 0.2,
    strokeWidth: 1.6,
    firstStrokeWidth: 2.2,
    markers: true,
    markerRadius: 2.6,
    axisLabelOffset: 12,
    axisFontSize: 11,
    foil: true,
    glow: true,
    glowWidth: 6,
    glowOpacity: 0.35,
    glowBlur: 3,
    growMs: 900,
    growDelay: 100,
    stagger: 140,
    ringRadius: 3.6,
    haloRadius: 7,
    ringWidth: 1.8,
    updateMs: 600,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    max: range(10, 200, 5),
    gridShape: { control: 'inline-radio', options: ['polygon', 'circle'] },
    levels: range(1, 10, 1),
    startAngle: range(-180, 180, 5),
    fillOpacity: range(0, 1, 0.02),
    firstFillOpacity: range(0, 1, 0.02),
    strokeWidth: range(0.5, 5, 0.1),
    firstStrokeWidth: range(0.5, 5, 0.1),
    markerRadius: range(0, 6, 0.2),
    axisLabelOffset: range(0, 30, 1),
    glowWidth: range(0, 14, 0.5),
    glowOpacity: range(0, 1, 0.05),
    glowBlur: range(0, 10, 0.5),
    growMs: range(0, 3000, 50),
    growDelay: range(0, 2000, 10),
    stagger: range(0, 500, 10),
    ringRadius: range(1, 8, 0.2),
    haloRadius: range(0, 14, 0.5),
    ringWidth: range(0.5, 4, 0.1),
  },
  render: (args) => (
    <ChartPlayground
      initial={SATISFACTION}
      next={(d) =>
        jitter(d, 0.12).map((r) => ({
          ...r,
          本季度: Math.min(100, r.本季度),
          上季度: Math.min(100, r.上季度),
          行业均值: Math.min(100, r.行业均值),
        }))
      }
    >
      {(rows, playKey) => <RadarChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<RadarChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const COMPETE = [
  { 维度: '营收（亿）', 本公司: 8.6, 竞品甲: 11.2 },
  { 维度: '毛利率（%）', 本公司: 46, 竞品甲: 38 },
  { 维度: '门店数', 本公司: 420, 竞品甲: 610 },
  { 维度: '复购率（%）', 本公司: 38, 竞品甲: 31 },
  { 维度: 'NPS', 本公司: 52, 竞品甲: 41 },
];

/** Circle grid, a max per axis (mixed units), one series. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <RadarChart
            title="满意度 · 圆形网格"
            description="分"
            data={SATISFACTION}
            x="维度"
            series={SATISFACTION_SERIES.slice(0, 2)}
            gridShape="circle"
            max={100}
            levels={4}
          />
          <RadarChart
            title="与竞品对比 · 各轴独立刻度"
            data={COMPETE}
            x="维度"
            series={[{ key: '本公司' }, { key: '竞品甲' }]}
            max={[15, 60, 800, 50, 70]}
            levels={4}
          />
          <RadarChart
            title="本季度满意度"
            description="分"
            data={SATISFACTION}
            x="维度"
            series={[{ key: '本季度' }]}
            max={100}
            markerRadius={3}
            firstFillOpacity={0.26}
          />
        </>
      )}
    </ChartExamples>
  ),
};
