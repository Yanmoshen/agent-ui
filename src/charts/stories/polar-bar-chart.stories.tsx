import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  MONTHLY_ORDERS,
  ORDER_SERIES,
  REGIONS,
  SATISFACTION,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { PolarBarChart, type PolarBarChartProps } from '../polar-bar-chart';

const meta = {
  title: 'Charts/PolarBarChart',
  component: PolarBarChart,
  parameters: {
    docs: {
      description: {
        component:
          '极坐标柱状图：类别沿圆周排开，柱子从中心小圆向外伸出，长度表示数值；多个系列可并排或堆叠（`stacked`）。虚线圆环标出刻度，数值沿起始方向标注，类别名环绕在外。入场时各类别的柱子依次从中心绽开；悬停时一块扇形遮罩转到当前类别，其余类别被压暗（只改变换，柱子本身不重绘）。',
      },
    },
  },
  args: {
    data: MONTHLY_ORDERS,
    x: '月份',
    series: ORDER_SERIES,
    title: '月度订单 · 渠道堆叠',
    description: '千单',
    height: 320,
    stacked: true,
    innerRadius: 0.2,
    startAngle: 0,
    endAngle: 360,
    bandPadding: 0.22,
    barGap: 1.5,
    segmentGap: 1.5,
    cornerRadius: 3,
    angleLabels: true,
    angleLabelOffset: 10,
    radialLabels: true,
    spokes: true,
    grid: true,
    tickCount: 4,
    axisFontSize: 10.5,
    foil: true,
    glow: true,
    glowBlur: 3,
    growMs: 760,
    growDelay: 120,
    stagger: 45,
    overshoot: 1.03,
    dim: true,
    updateMs: 600,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    innerRadius: range(0, 0.8, 0.01),
    startAngle: range(-180, 180, 5),
    endAngle: range(30, 360, 5),
    bandPadding: range(0, 0.9, 0.02),
    barGap: range(0, 8, 0.5),
    segmentGap: range(0, 8, 0.5),
    cornerRadius: range(0, 12, 0.5),
    angleLabelOffset: range(0, 30, 1),
    glowBlur: range(0, 10, 0.5),
    growMs: range(0, 3000, 50),
    growDelay: range(0, 2000, 10),
    stagger: range(0, 300, 5),
    overshoot: range(1, 1.3, 0.01),
  },
  render: (args) => (
    <ChartPlayground initial={MONTHLY_ORDERS} next={(d) => jitter(d, 0.3)}>
      {(rows, playKey) => <PolarBarChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<PolarBarChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Grouped by region, a 270° radial layout, one series of scores. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <PolarBarChart
            title="各地区营收 · 今年与去年"
            description="万元"
            data={REGIONS}
            x="地区"
            series={[
              { key: '营收', name: '今年' },
              { key: '去年', color: 'var(--aui-chart-5)' },
            ]}
            valueFormat={{ abbreviate: 'auto' }}
            height={300}
          />
          <PolarBarChart
            title="线上月度订单 · 270°"
            description="千单"
            data={MONTHLY_ORDERS}
            x="月份"
            series={[{ key: '线上' }]}
            startAngle={-135}
            endAngle={135}
            innerRadius={0.32}
            height={300}
          />
          <PolarBarChart
            title="满意度得分"
            description="分"
            data={SATISFACTION}
            x="维度"
            series={[{ key: '本季度' }]}
            yMax={100}
            tickCount={5}
            bandPadding={0.12}
            height={300}
          />
        </>
      )}
    </ChartExamples>
  ),
};
