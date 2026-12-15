import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ChartExamples,
  ChartPlayground,
  PROFIT_BRIDGE,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { WaterfallChart, type WaterfallChartProps } from '../waterfall-chart';

const meta = {
  title: 'Charts/WaterfallChart',
  component: WaterfallChart,
  parameters: {
    docs: {
      description: {
        component:
          '瀑布图：从期初到期末，一项项增减怎样累计成结果。合计是金箔，增加用墨绿、减少用酒红，虚线把上一根的终点接到下一根。柱子按顺序搭建，每根从上一根停下的位置长出来。标记 total 的行是合计：带数值时设定水平，不带时显示累计。',
      },
    },
  },
  args: {
    data: PROFIT_BRIDGE,
    finalTotal: '2026 利润',
    title: '净利润变动',
    description: '万元',
    height: 290,
    connectors: true,
    connectorDash: '3 3',
    valueLabels: true,
    labelFontSize: 11,
    barRadius: 4,
    bandPadding: 0.34,
    maxBarWidth: 60,
    sheen: true,
    sheenOpacity: 0.4,
    riseMs: 480,
    riseDelay: 120,
    stagger: 130,
    overshoot: 1.03,
    dim: true,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    labelFontSize: range(8, 16, 0.5),
    barRadius: range(0, 16, 0.5),
    bandPadding: range(0, 0.9, 0.02),
    maxBarWidth: range(6, 140, 1),
    sheenOpacity: range(0, 1, 0.05),
    riseMs: range(0, 2000, 20),
    riseDelay: range(0, 2000, 10),
    stagger: range(0, 500, 5),
    overshoot: range(1, 1.3, 0.01),
  },
  render: (args) => (
    <ChartPlayground initial={PROFIT_BRIDGE} next={() => jitter(PROFIT_BRIDGE, 0.45)}>
      {(rows, playKey) => <WaterfallChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<WaterfallChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** A cash flow with a subtotal and a dip below zero; an axis that starts near the totals. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <WaterfallChart
            title="现金流 · 带小计，跌破零"
            description="万元"
            data={[
              { name: '期初', value: 60, total: true },
              { name: '回款', value: 90 },
              { name: '采购', value: -130 },
              { name: '工资', value: -52 },
              { name: '经营小计', total: true },
              { name: '贷款', value: 120 },
              { name: '设备', value: -35 },
            ]}
            finalTotal="期末"
            downColor="var(--aui-chart-6)"
          />
          <WaterfallChart
            title="会员数变动 · 纵轴从 8,000 开始"
            data={[
              { name: '上月', value: 9120, total: true },
              { name: '新开通', value: 860 },
              { name: '召回', value: 240 },
              { name: '到期', value: -520 },
              { name: '退订', value: -180 },
            ]}
            finalTotal="本月"
            yMin={8000}
          />
        </>
      )}
    </ChartExamples>
  ),
};
