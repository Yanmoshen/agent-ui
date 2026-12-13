import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  CHANNELS,
  ChartExamples,
  ChartPlayground,
  MARGIN,
  baseArgTypes,
  jitter,
  range,
} from '../../showcase/chart-kit';
import { formatPercent } from '../core/format';
import { ComboChart, type ComboChartProps } from '../combo-chart';

const pct = (v: number) => formatPercent(v, 0);

const meta = {
  title: 'Charts/ComboChart',
  component: ComboChart,
  parameters: {
    docs: {
      description: {
        component:
          '柱线组合图：柱子用左边的数值轴，折线用右边的（双 Y 轴），共用类别轴。入场时柱子先依次升起，折线随后从左往右画出；悬停压暗其他类别、在折线点上套金色圆环，提示框把柱和线的数值放在一起（右轴可以用百分比等自己的格式）。',
      },
    },
  },
  args: {
    data: MARGIN,
    x: '月份',
    series: [
      { key: '营收', type: 'bar' },
      { key: '成本', type: 'bar' },
      { key: '毛利率', type: 'line', axis: 'right' },
    ],
    title: '月度营收、成本与毛利率',
    description: '万元 / %',
    rightFormat: pct,
    height: 260,
    curve: 'smooth',
    lineWidth: 2.2,
    markerRadius: 3,
    barRadius: 4,
    barGap: 2,
    bandPadding: 0.34,
    maxBarWidth: 48,
    riseMs: 750,
    stagger: 60,
    drawMs: 1000,
    drawDelay: 300,
    overshoot: 1.04,
    dim: true,
    animate: true,
    tooltip: true,
    legend: true,
  },
  argTypes: {
    ...baseArgTypes,
    rightFormat: { control: false },
    curve: { control: 'inline-radio', options: ['smooth', 'straight', 'step'] },
    lineWidth: range(0.5, 6, 0.1),
    markerRadius: range(0, 8, 0.2),
    barRadius: range(0, 16, 0.5),
    barGap: range(0, 16, 0.5),
    bandPadding: range(0, 0.9, 0.02),
    maxBarWidth: range(4, 120, 1),
    riseMs: range(0, 3000, 50),
    stagger: range(0, 400, 5),
    drawMs: range(0, 4000, 50),
    drawDelay: range(0, 3000, 50),
    overshoot: range(1, 1.3, 0.01),
  },
  render: (args) => (
    <ChartPlayground
      initial={MARGIN}
      next={(d) =>
        jitter(d, 0.18, ['毛利率']).map((r) => ({
          ...r,
          毛利率: Math.round((1 - r.成本 / r.营收) * 1000) / 1000,
        }))
      }
    >
      {(rows, playKey) => <ComboChart {...args} data={rows} playKey={playKey} />}
    </ChartPlayground>
  ),
} satisfies Meta<ComboChartProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Sales and growth rate per quarter; orders with a conversion line. */
export const Examples: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <ChartExamples>
      {() => (
        <>
          <ComboChart
            title="线上销售与环比增速"
            description="万元 / %"
            data={CHANNELS.map((r, i) => ({
              季度: r.季度,
              线上: r.线上,
              环比: i === 0 ? 0 : r.线上 / CHANNELS[i - 1]!.线上 - 1,
            }))}
            x="季度"
            series={[
              { key: '线上', type: 'bar' },
              { key: '环比', type: 'line', color: 'var(--aui-chart-3)' },
            ]}
            rightFormat={(v) => formatPercent(v, 0)}
          />
          <ComboChart
            title="订单量与转化率"
            description="单 / %"
            data={['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map((日, i) => ({
              日,
              订单: [820, 760, 910, 880, 1240, 1610, 1480][i],
              转化率: [0.031, 0.029, 0.034, 0.033, 0.041, 0.052, 0.047][i],
            }))}
            x="日"
            series={[
              { key: '订单', type: 'bar', color: 'var(--aui-chart-4)' },
              { key: '转化率', type: 'line', color: 'var(--aui-chart-1)' },
            ]}
            rightFormat={(v) => formatPercent(v, 1)}
            curve="straight"
          />
        </>
      )}
    </ChartExamples>
  ),
};
